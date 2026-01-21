// Wikipedia Edit Event Types
export type EditType = 'new' | 'edit';
export type EditSizeCategory = 'new' | 'major' | 'minor';
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface WikipediaEditEvent {
  id: string;
  wiki: string;           // e.g., "enwiki", "jawiki", "zhwiki"
  title: string;          // Article title
  type: EditType;         // "new" | "edit"
  user: string;           // Editor name
  timestamp: number;      // Unix timestamp
  lengthOld: number;      // Bytes before change
  lengthNew: number;      // Bytes after change
  minor: boolean;         // Minor edit flag
  bot: boolean;           // Is bot edit
  comment: string;        // Edit comment/summary
  serverUrl: string;      // e.g., "https://en.wikipedia.org"
}

export interface GeoPosition {
  lat: number;
  lng: number;
}

export interface EditEventWithMeta extends WikipediaEditEvent {
  position: GeoPosition;
  color: string;
  size: number;
  createdAt: number;
}

// Globe Visualization Types
export interface PointData {
  id: string;
  lat: number;
  lng: number;
  altitude: number;       // 0.0 - 1.0
  color: string;          // hex color
  radius: number;         // Point size
}

export interface LabelData {
  id: string;
  lat: number;
  lng: number;
  text: string;
  color: string;
  size: number;
}

export interface GlobeProps {
  points: PointData[];
  labels: LabelData[];
  autoRotate: boolean;
  onGlobeReady?: () => void;
}

// Globe camera reference for 3D to 2D projection
export interface GlobeCamera {
  getScreenPosition: (lat: number, lng: number, altitude: number) => { x: number; y: number; visible: boolean } | null;
}

// Statistics Types
export interface StatsData {
  totalEditsLastMinute: number;
  editsByLanguage: Record<string, number>;
  recentTitles: string[];
  botEdits: number;           // Number of bot edits in last minute
  humanEdits: number;         // Number of human edits in last minute
  mostActiveLanguage: string; // Language with most edits
  editHistory: number[];      // Edit counts per 10-second intervals (last 5 mins)
  milestones: Milestone[];    // Recent milestones
}

export interface Milestone {
  id: string;
  type: 'count' | 'newArticle' | 'majorEdit';
  message: string;
  timestamp: number;
}

// Filter Types
export interface FilterState {
  languages: string[];      // Empty array = all languages
  keyword: string;          // Empty string = no filter
  hideBots: boolean;        // Hide bot edits
}

// Language to Color Mapping
export const LANGUAGE_COLOR_MAP: Record<string, string> = {
  en: '#3B82F6',  // Blue
  ja: '#EF4444',  // Red
  zh: '#EAB308',  // Yellow
  default: '#FFFFFF'  // White
};

// Bot edit color (purple/muted)
export const BOT_COLOR = '#A855F7';  // Purple

// Language to Coordinates Mapping
export const LANGUAGE_COORDINATES: Record<string, GeoPosition> = {
  en: { lat: 37.7749, lng: -122.4194 },  // San Francisco
  ja: { lat: 35.6762, lng: 139.6503 },   // Tokyo
  zh: { lat: 39.9042, lng: 116.4074 },   // Beijing
  de: { lat: 52.5200, lng: 13.4050 },    // Berlin
  fr: { lat: 48.8566, lng: 2.3522 },     // Paris
  es: { lat: 40.4168, lng: -3.7038 },    // Madrid
  pt: { lat: -23.5505, lng: -46.6333 },  // Sao Paulo
  ru: { lat: 55.7558, lng: 37.6173 },    // Moscow
  it: { lat: 41.9028, lng: 12.4964 },    // Rome
  ko: { lat: 37.5665, lng: 126.9780 },   // Seoul
  ar: { lat: 24.7136, lng: 46.6753 },    // Riyadh
  hi: { lat: 28.6139, lng: 77.2090 },    // New Delhi
  nl: { lat: 52.3676, lng: 4.9041 },     // Amsterdam
  pl: { lat: 52.2297, lng: 21.0122 },    // Warsaw
  sv: { lat: 59.3293, lng: 18.0686 },    // Stockholm
  vi: { lat: 21.0285, lng: 105.8542 },   // Hanoi
  uk: { lat: 50.4501, lng: 30.5234 },    // Kyiv
  cs: { lat: 50.0755, lng: 14.4378 },    // Prague
  id: { lat: -6.2088, lng: 106.8456 },   // Jakarta
  th: { lat: 13.7563, lng: 100.5018 },   // Bangkok
};

// Edit Size Mapping
export const EDIT_SIZE_MAP: Record<EditSizeCategory, number> = {
  new: 1.0,       // New article: Large
  major: 0.7,     // Major update: Medium
  minor: 0.4      // Minor edit: Small
};

// Raw Event Stream Data from Wikipedia
export interface RawEventStreamData {
  $schema: string;
  meta: {
    uri: string;
    request_id: string;
    id: string;
    dt: string;
    domain: string;
    stream: string;
  };
  id: number;
  type: 'edit' | 'new' | 'log' | 'categorize';
  namespace: number;
  title: string;
  comment: string;
  timestamp: number;
  user: string;
  bot: boolean;
  minor: boolean;
  length?: {
    old: number;
    new: number;
  };
  revision?: {
    old: number;
    new: number;
  };
  server_url: string;
  server_name: string;
  server_script_path: string;
  wiki: string;
  parsedcomment?: string;
}
