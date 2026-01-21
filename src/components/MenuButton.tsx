'use client';

import { useStore } from '@/lib/store';

interface MenuButtonProps {
  onClick: () => void;
}

export default function MenuButton({ onClick }: MenuButtonProps) {
  const connectionStatus = useStore((state) => state.connectionStatus);
  const stats = useStore((state) => state.stats);

  // Connection status color
  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'bg-green-500';
      case 'connecting': return 'bg-yellow-500 animate-pulse';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <button
      onClick={onClick}
      className="fixed top-4 right-4 z-30 bg-black/70 backdrop-blur-sm rounded-full p-3 text-white hover:bg-black/90 transition-all group shadow-lg"
      aria-label="Open menu"
    >
      <div className="relative">
        {/* Hamburger icon */}
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>

        {/* Status indicator */}
        <div
          className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${getStatusColor()} border-2 border-black`}
        />

        {/* Edit count badge */}
        {stats.totalEditsLastMinute > 0 && (
          <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
            {stats.totalEditsLastMinute > 99 ? '99+' : stats.totalEditsLastMinute}
          </div>
        )}
      </div>
    </button>
  );
}
