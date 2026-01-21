'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useStore } from '@/lib/store';
import { WikipediaEditEvent, RawEventStreamData } from '@/types';

const EVENTSTREAMS_URL = 'https://stream.wikimedia.org/v2/stream/recentchange';

// Exponential backoff settings
const INITIAL_RETRY_DELAY = 1000; // 1 second
const MAX_RETRY_DELAY = 30000; // 30 seconds
const BACKOFF_MULTIPLIER = 2;

export function useWikipediaStream() {
  const eventSourceRef = useRef<EventSource | null>(null);
  const retryDelayRef = useRef(INITIAL_RETRY_DELAY);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastEventIdRef = useRef<string | null>(null);

  const addEditEvent = useStore((state) => state.addEditEvent);
  const setConnectionStatus = useStore((state) => state.setConnectionStatus);
  const removeExpiredEvents = useStore((state) => state.removeExpiredEvents);

  // Start cleanup interval for expired events
  useEffect(() => {
    const interval = setInterval(() => {
      removeExpiredEvents();
    }, 500); // Check every 500ms

    return () => clearInterval(interval);
  }, [removeExpiredEvents]);

  const parseEvent = useCallback((data: RawEventStreamData): WikipediaEditEvent | null => {
    // Only process edit and new events
    if (data.type !== 'edit' && data.type !== 'new') {
      return null;
    }

    // Only process Wikipedia articles (namespace 0)
    if (data.namespace !== 0) {
      return null;
    }

    // Filter to only Wikipedia (not Wiktionary, Wikiquote, etc.)
    if (!data.wiki.endsWith('wiki') || data.wiki.includes('wiktionary') ||
        data.wiki.includes('wikiquote') || data.wiki.includes('wikisource') ||
        data.wiki.includes('wikinews') || data.wiki.includes('wikiversity') ||
        data.wiki.includes('wikibooks') || data.wiki.includes('wikivoyage') ||
        data.wiki.includes('commons') || data.wiki.includes('wikidata') ||
        data.wiki.includes('mediawiki') || data.wiki.includes('meta')) {
      return null;
    }

    return {
      id: data.meta.id,
      wiki: data.wiki,
      title: data.title,
      type: data.type === 'new' ? 'new' : 'edit',
      user: data.user,
      timestamp: data.timestamp,
      lengthOld: data.length?.old || 0,
      lengthNew: data.length?.new || 0,
      minor: data.minor || false,
      bot: data.bot || false,
      comment: data.comment || '',
      serverUrl: data.server_url || '',
    };
  }, []);

  const connect = useCallback(() => {
    // Clean up existing connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setConnectionStatus('connecting');

    // Build URL with Last-Event-ID if available
    let url = EVENTSTREAMS_URL;
    if (lastEventIdRef.current) {
      url = `${EVENTSTREAMS_URL}?since=${encodeURIComponent(lastEventIdRef.current)}`;
    }

    const eventSource = new EventSource(url);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      console.log('Wikipedia EventStreams connected');
      setConnectionStatus('connected');
      retryDelayRef.current = INITIAL_RETRY_DELAY; // Reset retry delay on successful connection
    };

    eventSource.onmessage = (event) => {
      try {
        const data: RawEventStreamData = JSON.parse(event.data);

        // Store last event ID for reconnection
        if (data.meta?.id) {
          lastEventIdRef.current = data.meta.id;
        }

        const editEvent = parseEvent(data);
        if (editEvent) {
          addEditEvent(editEvent);
        }
      } catch (error) {
        console.error('Error parsing event:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.error('EventSource error:', error);
      setConnectionStatus('error');
      eventSource.close();
      eventSourceRef.current = null;

      // Schedule reconnection with exponential backoff
      const delay = retryDelayRef.current;
      console.log(`Reconnecting in ${delay}ms...`);

      retryTimeoutRef.current = setTimeout(() => {
        retryDelayRef.current = Math.min(
          retryDelayRef.current * BACKOFF_MULTIPLIER,
          MAX_RETRY_DELAY
        );
        connect();
      }, delay);
    };
  }, [addEditEvent, setConnectionStatus, parseEvent]);

  const disconnect = useCallback(() => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setConnectionStatus('disconnected');
  }, [setConnectionStatus]);

  // Auto-connect on mount
  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    connect,
    disconnect,
    isConnected: useStore((state) => state.connectionStatus === 'connected'),
    connectionStatus: useStore((state) => state.connectionStatus),
  };
}
