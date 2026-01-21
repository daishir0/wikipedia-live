import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import {
  WikipediaEditEvent,
  EditEventWithMeta,
  ConnectionStatus,
  FilterState,
  StatsData,
  GeoPosition,
  Milestone,
  GlobeCamera,
  LANGUAGE_COLOR_MAP,
  LANGUAGE_COORDINATES,
  EDIT_SIZE_MAP,
  EditSizeCategory,
  BOT_COLOR,
} from '@/types';

const MAX_EVENTS = 50;
const EVENT_TTL_MS = 5000; // 5 seconds (increased for better visibility)
const MILESTONE_TTL_MS = 5000; // 5 seconds for milestone display

// Extract language code from wiki name (e.g., "enwiki" -> "en")
function extractLanguage(wiki: string): string {
  const match = wiki.match(/^([a-z]+)wiki$/);
  return match ? match[1] : 'unknown';
}

// Get color for language (or bot color if bot edit)
function getColorForLanguage(wiki: string, isBot: boolean = false): string {
  if (isBot) {
    return BOT_COLOR;
  }
  const lang = extractLanguage(wiki);
  return LANGUAGE_COLOR_MAP[lang] || LANGUAGE_COLOR_MAP.default;
}

// Get coordinates for language with random offset
function getPositionForLanguage(wiki: string): GeoPosition {
  const lang = extractLanguage(wiki);
  const basePosition = LANGUAGE_COORDINATES[lang];

  if (basePosition) {
    // Add random offset (-5 to +5 degrees) to avoid overlapping
    return {
      lat: basePosition.lat + (Math.random() - 0.5) * 10,
      lng: basePosition.lng + (Math.random() - 0.5) * 10,
    };
  }

  // Random position for unknown languages
  return {
    lat: (Math.random() - 0.5) * 120, // -60 to 60
    lng: (Math.random() - 0.5) * 360, // -180 to 180
  };
}

// Determine edit size category
function getEditSizeCategory(event: WikipediaEditEvent): EditSizeCategory {
  if (event.type === 'new') {
    return 'new';
  }
  const diff = Math.abs(event.lengthNew - event.lengthOld);
  if (diff >= 500) {
    return 'major';
  }
  return 'minor';
}

// Get size for edit
function getSizeForEdit(event: WikipediaEditEvent): number {
  const category = getEditSizeCategory(event);
  return EDIT_SIZE_MAP[category];
}

// Generate milestone ID
function generateMilestoneId(): string {
  return `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

interface GlobalState {
  // Edit events
  editEvents: EditEventWithMeta[];
  addEditEvent: (event: WikipediaEditEvent) => void;
  removeExpiredEvents: () => void;
  clearEvents: () => void;

  // Selected event for popup
  selectedEvent: EditEventWithMeta | null;
  setSelectedEvent: (event: EditEventWithMeta | null) => void;

  // Statistics
  stats: StatsData;
  updateStats: () => void;
  addMilestone: (type: Milestone['type'], message: string) => void;

  // Filter
  filter: FilterState;
  setFilter: (filter: Partial<FilterState>) => void;

  // Connection status
  connectionStatus: ConnectionStatus;
  setConnectionStatus: (status: ConnectionStatus) => void;

  // Recent edits for stats (with timestamps)
  recentEditsForStats: { timestamp: number; wiki: string; title: string; bot: boolean; type: string; byteDiff: number }[];

  // Edit history for mini graph (counts per 10-second interval)
  editHistoryBuckets: { timestamp: number; count: number }[];

  // Total edits counter for milestones
  totalEditsEver: number;

  // Globe camera for 3D to 2D projection
  globeCamera: GlobeCamera | null;
  setGlobeCamera: (camera: GlobeCamera | null) => void;
}

export const useStore = create<GlobalState>()(
  immer((set, get) => ({
    // Initial state
    editEvents: [],
    selectedEvent: null,
    stats: {
      totalEditsLastMinute: 0,
      editsByLanguage: {},
      recentTitles: [],
      botEdits: 0,
      humanEdits: 0,
      mostActiveLanguage: '',
      editHistory: [],
      milestones: [],
    },
    filter: {
      languages: [],
      keyword: '',
      hideBots: false,
    },
    connectionStatus: 'disconnected',
    recentEditsForStats: [],
    editHistoryBuckets: [],
    totalEditsEver: 0,
    globeCamera: null,

    setGlobeCamera: (camera: GlobeCamera | null) => {
      set((draft) => {
        draft.globeCamera = camera;
      });
    },

    setSelectedEvent: (event: EditEventWithMeta | null) => {
      set((draft) => {
        draft.selectedEvent = event;
      });
    },

    addMilestone: (type: Milestone['type'], message: string) => {
      set((draft) => {
        const milestone: Milestone = {
          id: generateMilestoneId(),
          type,
          message,
          timestamp: Date.now(),
        };
        draft.stats.milestones.unshift(milestone);
        // Keep only last 5 milestones
        if (draft.stats.milestones.length > 5) {
          draft.stats.milestones = draft.stats.milestones.slice(0, 5);
        }
      });
    },

    addEditEvent: (event: WikipediaEditEvent) => {
      const now = Date.now();
      const state = get();
      const lang = extractLanguage(event.wiki);
      const byteDiff = event.lengthNew - event.lengthOld;

      // Check filter for display
      let shouldDisplay = true;

      // Language filter
      if (state.filter.languages.length > 0 && !state.filter.languages.includes(lang)) {
        shouldDisplay = false;
      }

      // Bot filter
      if (state.filter.hideBots && event.bot) {
        shouldDisplay = false;
      }

      // Always track for stats
      set((draft) => {
        draft.recentEditsForStats.push({
          timestamp: now,
          wiki: event.wiki,
          title: event.title,
          bot: event.bot,
          type: event.type,
          byteDiff,
        });
        // Keep only last minute
        const oneMinuteAgo = now - 60000;
        draft.recentEditsForStats = draft.recentEditsForStats.filter(
          (e) => e.timestamp > oneMinuteAgo
        );

        // Update edit history buckets (10-second intervals)
        const bucketTime = Math.floor(now / 10000) * 10000;
        const lastBucket = draft.editHistoryBuckets[draft.editHistoryBuckets.length - 1];
        if (lastBucket && lastBucket.timestamp === bucketTime) {
          lastBucket.count++;
        } else {
          draft.editHistoryBuckets.push({ timestamp: bucketTime, count: 1 });
        }
        // Keep only last 5 minutes (30 buckets)
        if (draft.editHistoryBuckets.length > 30) {
          draft.editHistoryBuckets = draft.editHistoryBuckets.slice(-30);
        }

        // Track total for milestones
        draft.totalEditsEver++;
      });

      // Check for milestones
      const newTotal = get().totalEditsEver;
      if (newTotal % 100 === 0) {
        get().addMilestone('count', `${newTotal}件の編集を記録！`);
      }
      if (event.type === 'new') {
        get().addMilestone('newArticle', `新規記事: ${event.title}`);
      }
      if (byteDiff >= 1000) {
        get().addMilestone('majorEdit', `大幅更新 (+${byteDiff}B): ${event.title}`);
      }

      if (!shouldDisplay) {
        get().updateStats();
        return;
      }

      const eventWithMeta: EditEventWithMeta = {
        ...event,
        position: getPositionForLanguage(event.wiki),
        color: getColorForLanguage(event.wiki, event.bot),
        size: getSizeForEdit(event),
        createdAt: now,
      };

      set((draft) => {
        // Add new event
        draft.editEvents.unshift(eventWithMeta);

        // Limit to MAX_EVENTS
        if (draft.editEvents.length > MAX_EVENTS) {
          draft.editEvents = draft.editEvents.slice(0, MAX_EVENTS);
        }
      });

      // Update stats
      get().updateStats();
    },

    removeExpiredEvents: () => {
      const now = Date.now();
      set((draft) => {
        draft.editEvents = draft.editEvents.filter(
          (event) => now - event.createdAt < EVENT_TTL_MS
        );

        // Also clean up old milestones
        draft.stats.milestones = draft.stats.milestones.filter(
          (m) => now - m.timestamp < MILESTONE_TTL_MS
        );
      });
    },

    clearEvents: () => {
      set((draft) => {
        draft.editEvents = [];
      });
    },

    updateStats: () => {
      const state = get();
      const now = Date.now();
      const oneMinuteAgo = now - 60000;

      // Filter recent edits to last minute
      const recentEdits = state.recentEditsForStats.filter(
        (e) => e.timestamp > oneMinuteAgo
      );

      // Count by language
      const editsByLanguage: Record<string, number> = {};
      let botEdits = 0;
      let humanEdits = 0;

      for (const edit of recentEdits) {
        const lang = extractLanguage(edit.wiki);
        editsByLanguage[lang] = (editsByLanguage[lang] || 0) + 1;
        if (edit.bot) {
          botEdits++;
        } else {
          humanEdits++;
        }
      }

      // Find most active language
      let mostActiveLanguage = '';
      let maxCount = 0;
      for (const [lang, count] of Object.entries(editsByLanguage)) {
        if (count > maxCount) {
          maxCount = count;
          mostActiveLanguage = lang;
        }
      }

      // Get recent titles (last 10, human edits only for interest)
      const recentTitles = recentEdits
        .filter((e) => !e.bot)
        .slice(-10)
        .reverse()
        .map((e) => e.title);

      // Build edit history array from buckets
      const editHistory = state.editHistoryBuckets.map((b) => b.count);

      set((draft) => {
        draft.stats = {
          ...draft.stats,
          totalEditsLastMinute: recentEdits.length,
          editsByLanguage,
          recentTitles,
          botEdits,
          humanEdits,
          mostActiveLanguage,
          editHistory,
        };
      });
    },

    setFilter: (filter: Partial<FilterState>) => {
      set((draft) => {
        draft.filter = { ...draft.filter, ...filter };
      });
    },

    setConnectionStatus: (status: ConnectionStatus) => {
      set((draft) => {
        draft.connectionStatus = status;
      });
    },
  }))
);

// Helper functions exported for use in components
export { extractLanguage, getColorForLanguage, getPositionForLanguage, getEditSizeCategory };
