'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useStore, extractLanguage } from '@/lib/store';
import { LANGUAGE_COLOR_MAP, BOT_COLOR, EditEventWithMeta } from '@/types';

interface FloatingTitle {
  id: string;
  title: string;
  color: string;
  startTime: number;
  // Geographic position (for 3D projection)
  lat: number;
  lng: number;
  altitude: number;
  // Random drift direction (in screen space)
  driftAngle: number;  // radians
  driftSpeed: number;  // pixels per second
  isNew: boolean;
  isMajor: boolean;
  isBot: boolean;
  byteDiff: number;
  event: EditEventWithMeta;
}

const ANIMATION_DURATION = 5000; // 5 seconds for full animation
const MAX_TITLES = 20;

export default function FloatingTitles() {
  const [titles, setTitles] = useState<FloatingTitle[]>([]);
  const [now, setNow] = useState(Date.now());
  const editEvents = useStore((state) => state.editEvents);
  const setSelectedEvent = useStore((state) => state.setSelectedEvent);
  const globeCamera = useStore((state) => state.globeCamera);

  // Update time for animation
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Add new titles when events arrive
  useEffect(() => {
    if (editEvents.length === 0) return;

    const latestEvent = editEvents[0];
    const lang = extractLanguage(latestEvent.wiki);
    const color = latestEvent.bot
      ? BOT_COLOR
      : (LANGUAGE_COLOR_MAP[lang] || LANGUAGE_COLOR_MAP.default);

    const byteDiff = latestEvent.lengthNew - latestEvent.lengthOld;

    const newTitle: FloatingTitle = {
      id: latestEvent.id,
      title: latestEvent.title,
      color,
      startTime: Date.now(),
      lat: latestEvent.position.lat,
      lng: latestEvent.position.lng,
      altitude: 0.15, // Slightly above globe surface
      // Random drift direction (full 360 degrees)
      driftAngle: Math.random() * Math.PI * 2,
      // Drift speed in pixels per second (30-80 pixels/sec)
      driftSpeed: 30 + Math.random() * 50,
      isNew: latestEvent.type === 'new',
      isMajor: byteDiff >= 500,
      isBot: latestEvent.bot,
      byteDiff,
      event: latestEvent,
    };

    setTitles((prev) => {
      // Check if this title already exists
      if (prev.some((t) => t.id === newTitle.id)) {
        return prev;
      }
      // Add new title and limit to MAX_TITLES
      const updated = [newTitle, ...prev].slice(0, MAX_TITLES);
      return updated;
    });
  }, [editEvents]);

  // Clean up old titles
  useEffect(() => {
    const cleanup = setInterval(() => {
      const currentTime = Date.now();
      setTitles((prev) =>
        prev.filter((title) => currentTime - title.startTime < ANIMATION_DURATION)
      );
    }, 500);

    return () => clearInterval(cleanup);
  }, []);

  // Handle title click
  const handleTitleClick = useCallback((event: EditEventWithMeta) => {
    setSelectedEvent(event);
  }, [setSelectedEvent]);

  // Calculate title positions using 3D projection
  const visibleTitles = useMemo(() => {
    if (!globeCamera) return [];

    return titles.map((title) => {
      const elapsed = now - title.startTime;
      const progress = Math.min(elapsed / ANIMATION_DURATION, 1);

      // Get screen position from 3D projection
      const screenPos = globeCamera.getScreenPosition(title.lat, title.lng, title.altitude);
      if (!screenPos) return null;

      // Calculate drift offset in pixels
      const driftDistance = progress * title.driftSpeed * (ANIMATION_DURATION / 1000);
      const driftX = Math.cos(title.driftAngle) * driftDistance;
      const driftY = Math.sin(title.driftAngle) * driftDistance;

      const x = screenPos.x + driftX;
      const y = screenPos.y + driftY;

      // Fade in at start, fade out at end
      let opacity = 1;
      if (progress < 0.1) {
        opacity = progress / 0.1; // Fade in
      } else if (progress > 0.6) {
        opacity = (1 - progress) / 0.4; // Fade out
      }

      // Hide if on the far side of the globe
      if (!screenPos.visible) {
        opacity *= 0.3; // Make very dim if behind
      }

      // Scale based on edit type
      let scale = 1;
      if (title.isNew) {
        scale = 1.3;
      } else if (title.isMajor) {
        scale = 1.15;
      } else if (title.isBot) {
        scale = 0.85;
      }

      return {
        ...title,
        x,
        y,
        opacity,
        progress,
        scale,
        visible: screenPos.visible,
      };
    }).filter((title): title is NonNullable<typeof title> => title !== null && title.opacity > 0.05);
  }, [titles, now, globeCamera]);

  // Don't render until globe camera is available
  if (!globeCamera) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-10">
      {visibleTitles.map((title) => (
        <div
          key={title.id}
          className="absolute whitespace-nowrap pointer-events-auto cursor-pointer hover:scale-110 transition-transform"
          onClick={() => handleTitleClick(title.event)}
          style={{
            left: `${title.x}px`,
            top: `${title.y}px`,
            opacity: title.opacity,
            transform: `translate(-50%, -50%) scale(${title.scale})`,
            textShadow: `0 0 10px ${title.color}, 0 0 20px ${title.color}, 0 0 30px ${title.color}`,
          }}
        >
          {/* Badge for NEW or MAJOR */}
          {title.isNew && (
            <span
              className="mr-2 px-1.5 py-0.5 text-xs font-bold rounded animate-pulse"
              style={{
                backgroundColor: title.color,
                color: 'black',
                boxShadow: `0 0 10px ${title.color}`,
              }}
            >
              ✨ NEW
            </span>
          )}
          {!title.isNew && title.isMajor && (
            <span
              className="mr-2 px-1.5 py-0.5 text-xs font-bold rounded"
              style={{
                backgroundColor: title.color,
                color: 'black',
              }}
            >
              +{title.byteDiff >= 1000 ? `${(title.byteDiff / 1000).toFixed(1)}K` : title.byteDiff}
            </span>
          )}
          {title.isBot && (
            <span
              className="mr-2 px-1 py-0.5 text-xs rounded opacity-70"
              style={{
                backgroundColor: 'rgba(168, 85, 247, 0.3)',
                color: BOT_COLOR,
              }}
            >
              BOT
            </span>
          )}
          <span
            className="text-lg font-medium"
            style={{ color: title.color }}
          >
            {title.title.length > 40 ? title.title.slice(0, 40) + '...' : title.title}
          </span>
        </div>
      ))}
    </div>
  );
}
