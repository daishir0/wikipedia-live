'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { LANGUAGE_COLOR_MAP, BOT_COLOR } from '@/types';

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'ja', label: '日本語' },
  { code: 'zh', label: '中文' },
];

export default function FilterPanel() {
  const [isExpanded, setIsExpanded] = useState(false);
  const filter = useStore((state) => state.filter);
  const setFilter = useStore((state) => state.setFilter);

  const handleLanguageToggle = (lang: string) => {
    const current = filter.languages;
    if (current.includes(lang)) {
      // Remove language
      setFilter({ languages: current.filter((l) => l !== lang) });
    } else {
      // Add language
      setFilter({ languages: [...current, lang] });
    }
  };

  const handleKeywordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilter({ keyword: e.target.value });
  };

  const handleBotToggle = () => {
    setFilter({ hideBots: !filter.hideBots });
  };

  const handleClearFilters = () => {
    setFilter({ languages: [], keyword: '', hideBots: false });
  };

  const hasFilters = filter.languages.length > 0 || filter.keyword !== '' || filter.hideBots;

  return (
    <div className="absolute bottom-4 right-4 z-20">
      {/* Collapsed state */}
      {!isExpanded && (
        <button
          onClick={() => setIsExpanded(true)}
          className="bg-black/70 backdrop-blur-sm rounded-lg px-4 py-2 text-white text-sm hover:bg-black/80 transition-colors flex items-center gap-2"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
            />
          </svg>
          Filter
          {hasFilters && (
            <span className="bg-blue-500 text-white text-xs px-1.5 rounded-full">
              {filter.languages.length + (filter.keyword ? 1 : 0)}
            </span>
          )}
        </button>
      )}

      {/* Expanded state */}
      {isExpanded && (
        <div className="bg-black/70 backdrop-blur-sm rounded-lg p-4 w-64">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-white text-sm font-semibold">Filters</h3>
            <button
              onClick={() => setIsExpanded(false)}
              className="text-white/60 hover:text-white"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Language filter */}
          <div className="mb-4">
            <label className="text-white/60 text-xs uppercase tracking-wider mb-2 block">
              Languages
            </label>
            <div className="space-y-2">
              {LANGUAGE_OPTIONS.map((option) => {
                const color =
                  LANGUAGE_COLOR_MAP[option.code] || LANGUAGE_COLOR_MAP.default;

                return (
                  <label
                    key={option.code}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={filter.languages.includes(option.code)}
                      onChange={() => handleLanguageToggle(option.code)}
                      className="sr-only"
                    />
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                        filter.languages.includes(option.code)
                          ? 'bg-opacity-100'
                          : 'bg-transparent'
                      }`}
                      style={{
                        borderColor: color,
                        backgroundColor: filter.languages.includes(option.code)
                          ? color
                          : 'transparent',
                      }}
                    >
                      {filter.languages.includes(option.code) && (
                        <svg
                          className="w-3 h-3 text-black"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                    <span className="text-white text-sm">{option.label}</span>
                  </label>
                );
              })}
            </div>
            <p className="text-white/40 text-xs mt-1">
              {filter.languages.length === 0
                ? 'Showing all languages'
                : `Showing ${filter.languages.length} language(s)`}
            </p>
          </div>

          {/* Keyword filter */}
          <div className="mb-4">
            <label className="text-white/60 text-xs uppercase tracking-wider mb-2 block">
              Keyword
            </label>
            <input
              type="text"
              value={filter.keyword}
              onChange={handleKeywordChange}
              placeholder="Filter by title..."
              className="w-full bg-white/10 text-white text-sm px-3 py-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none placeholder-white/40"
            />
          </div>

          {/* Bot filter */}
          <div className="mb-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filter.hideBots}
                onChange={handleBotToggle}
                className="sr-only"
              />
              <div
                className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors`}
                style={{
                  borderColor: BOT_COLOR,
                  backgroundColor: filter.hideBots ? BOT_COLOR : 'transparent',
                }}
              >
                {filter.hideBots && (
                  <svg
                    className="w-3 h-3 text-white"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </div>
              <span className="text-white text-sm">🤖 Hide bot edits</span>
            </label>
          </div>

          {/* Clear button */}
          {hasFilters && (
            <button
              onClick={handleClearFilters}
              className="w-full text-sm text-white/60 hover:text-white py-1 transition-colors"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
