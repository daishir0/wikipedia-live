'use client';

import { useEffect, useCallback } from 'react';
import { useStore, extractLanguage } from '@/lib/store';
import { LANGUAGE_COLOR_MAP, BOT_COLOR } from '@/types';

export default function EditDetailPopup() {
  const selectedEvent = useStore((state) => state.selectedEvent);
  const setSelectedEvent = useStore((state) => state.setSelectedEvent);

  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedEvent(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setSelectedEvent]);

  // Close on click outside
  const handleBackdropClick = useCallback(() => {
    setSelectedEvent(null);
  }, [setSelectedEvent]);

  if (!selectedEvent) return null;

  const lang = extractLanguage(selectedEvent.wiki);
  const color = selectedEvent.bot
    ? BOT_COLOR
    : (LANGUAGE_COLOR_MAP[lang] || LANGUAGE_COLOR_MAP.default);
  const byteDiff = selectedEvent.lengthNew - selectedEvent.lengthOld;
  const isIncrease = byteDiff >= 0;
  const articleUrl = `${selectedEvent.serverUrl}/wiki/${encodeURIComponent(selectedEvent.title)}`;

  // Format byte diff
  const formatBytes = (bytes: number): string => {
    const abs = Math.abs(bytes);
    if (abs >= 1000) {
      return `${(bytes / 1000).toFixed(1)}KB`;
    }
    return `${bytes}B`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClick}
    >
      <div
        className="bg-gray-900 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl border border-gray-700"
        onClick={(e) => e.stopPropagation()}
        style={{
          boxShadow: `0 0 30px ${color}40`,
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            {/* Type badges */}
            <div className="flex items-center gap-2 mb-2">
              {selectedEvent.type === 'new' && (
                <span
                  className="px-2 py-1 text-xs font-bold rounded"
                  style={{ backgroundColor: color, color: 'black' }}
                >
                  ✨ 新規記事
                </span>
              )}
              {selectedEvent.bot && (
                <span
                  className="px-2 py-1 text-xs font-bold rounded"
                  style={{ backgroundColor: BOT_COLOR, color: 'white' }}
                >
                  🤖 BOT
                </span>
              )}
              {Math.abs(byteDiff) >= 500 && selectedEvent.type !== 'new' && (
                <span
                  className={`px-2 py-1 text-xs font-bold rounded ${
                    isIncrease ? 'bg-green-600' : 'bg-red-600'
                  } text-white`}
                >
                  {isIncrease ? '📈' : '📉'} 大幅{isIncrease ? '追加' : '削除'}
                </span>
              )}
            </div>
            {/* Title */}
            <h2 className="text-xl font-bold text-white leading-tight">
              {selectedEvent.title}
            </h2>
          </div>
          {/* Close button */}
          <button
            onClick={() => setSelectedEvent(null)}
            className="text-gray-400 hover:text-white ml-4"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Language */}
          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-xs text-gray-400 uppercase mb-1">言語</div>
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: LANGUAGE_COLOR_MAP[lang] || LANGUAGE_COLOR_MAP.default }}
              />
              <span className="text-white font-medium">{lang.toUpperCase()}</span>
            </div>
          </div>

          {/* Byte change */}
          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-xs text-gray-400 uppercase mb-1">変更量</div>
            <div className={`font-bold ${isIncrease ? 'text-green-400' : 'text-red-400'}`}>
              {isIncrease ? '+' : ''}{formatBytes(byteDiff)}
            </div>
          </div>

          {/* Editor */}
          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-xs text-gray-400 uppercase mb-1">編集者</div>
            <div className="text-white font-medium truncate">
              {selectedEvent.user}
            </div>
          </div>

          {/* Size */}
          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-xs text-gray-400 uppercase mb-1">記事サイズ</div>
            <div className="text-white font-medium">
              {formatBytes(selectedEvent.lengthNew)}
            </div>
          </div>
        </div>

        {/* Comment */}
        {selectedEvent.comment && (
          <div className="bg-gray-800 rounded-lg p-3 mb-4">
            <div className="text-xs text-gray-400 uppercase mb-1">編集コメント</div>
            <div className="text-white text-sm">
              {selectedEvent.comment}
            </div>
          </div>
        )}

        {/* Link to Wikipedia */}
        <a
          href={articleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center py-3 rounded-lg font-medium transition-colors"
          style={{
            backgroundColor: color,
            color: selectedEvent.bot || ['ja', 'zh'].includes(lang) ? 'white' : 'black',
          }}
        >
          Wikipediaで記事を見る →
        </a>
      </div>
    </div>
  );
}
