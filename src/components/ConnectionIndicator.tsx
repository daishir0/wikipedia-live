'use client';

import { useStore } from '@/lib/store';

const STATUS_CONFIG = {
  connecting: {
    color: '#EAB308', // Yellow
    text: 'Connecting...',
    pulse: true,
  },
  connected: {
    color: '#22C55E', // Green
    text: 'Connected',
    pulse: false,
  },
  disconnected: {
    color: '#6B7280', // Gray
    text: 'Disconnected',
    pulse: false,
  },
  error: {
    color: '#EF4444', // Red
    text: 'Error - Reconnecting...',
    pulse: true,
  },
};

export default function ConnectionIndicator() {
  const connectionStatus = useStore((state) => state.connectionStatus);
  const config = STATUS_CONFIG[connectionStatus];

  return (
    <div className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-sm rounded-lg px-3 py-2 z-20 flex items-center gap-2">
      <div className="relative">
        <div
          className="w-3 h-3 rounded-full"
          style={{
            backgroundColor: config.color,
            boxShadow: `0 0 6px ${config.color}`,
          }}
        />
        {config.pulse && (
          <div
            className="absolute inset-0 w-3 h-3 rounded-full animate-ping"
            style={{
              backgroundColor: config.color,
              opacity: 0.5,
            }}
          />
        )}
      </div>
      <span className="text-white text-sm">{config.text}</span>
    </div>
  );
}
