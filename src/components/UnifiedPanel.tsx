'use client';

import { useState, useEffect, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { LANGUAGE_COLOR_MAP, BOT_COLOR } from '@/types';

// Animated counter component
function AnimatedCounter({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (displayValue === value) return;

    const diff = value - displayValue;
    const step = Math.max(1, Math.abs(diff) / 10);
    const direction = diff > 0 ? 1 : -1;

    const interval = setInterval(() => {
      setDisplayValue((prev) => {
        const next = prev + step * direction;
        if ((direction > 0 && next >= value) || (direction < 0 && next <= value)) {
          clearInterval(interval);
          return value;
        }
        return Math.round(next);
      });
    }, 50);

    return () => clearInterval(interval);
  }, [value, displayValue]);

  return <span>{displayValue}</span>;
}

// Mini sparkline graph
function MiniGraph({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;

  const maxValue = Math.max(...data, 1);
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1 || 1)) * 100;
    const y = 100 - (value / maxValue) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="h-8 w-full">
      <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
        <polygon points={`0,100 ${points} 100,100`} fill={`${color}20`} />
        <polyline points={points} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

// Language options for filter
const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'ja', label: '日本語' },
  { code: 'zh', label: '中文' },
];

// Legend items
const LEGEND_ITEMS = [
  { lang: 'en', label: 'English', color: LANGUAGE_COLOR_MAP.en },
  { lang: 'ja', label: '日本語', color: LANGUAGE_COLOR_MAP.ja },
  { lang: 'zh', label: '中文', color: LANGUAGE_COLOR_MAP.zh },
  { lang: 'other', label: 'Other', color: LANGUAGE_COLOR_MAP.default },
  { lang: 'bot', label: 'Bot', color: BOT_COLOR },
];

interface UnifiedPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function UnifiedPanel({ isOpen, onClose }: UnifiedPanelProps) {
  const [activeTab, setActiveTab] = useState<'stats' | 'filter'>('stats');
  const stats = useStore((state) => state.stats);
  const filter = useStore((state) => state.filter);
  const setFilter = useStore((state) => state.setFilter);
  const connectionStatus = useStore((state) => state.connectionStatus);

  // Sort languages by count
  const sortedLanguages = useMemo(() => {
    return Object.entries(stats.editsByLanguage)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [stats.editsByLanguage]);

  // Bot vs Human percentages
  const totalEdits = stats.botEdits + stats.humanEdits;
  const humanPercent = totalEdits > 0 ? Math.round((stats.humanEdits / totalEdits) * 100) : 0;

  // Filter handlers
  const handleLanguageToggle = (lang: string) => {
    const current = filter.languages;
    if (current.includes(lang)) {
      setFilter({ languages: current.filter((l) => l !== lang) });
    } else {
      setFilter({ languages: [...current, lang] });
    }
  };

  const handleBotToggle = () => {
    setFilter({ hideBots: !filter.hideBots });
  };

  const handleClearFilters = () => {
    setFilter({ languages: [], keyword: '', hideBots: false });
  };

  const hasFilters = filter.languages.length > 0 || filter.keyword !== '' || filter.hideBots;

  // Connection status color
  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'bg-green-500';
      case 'connecting': return 'bg-yellow-500 animate-pulse';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = () => {
    switch (connectionStatus) {
      case 'connected': return 'Connected';
      case 'connecting': return 'Connecting...';
      case 'error': return 'Error';
      default: return 'Disconnected';
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        data-testid="panel-backdrop"
        className={`fixed inset-0 bg-black/30 backdrop-blur-sm z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        data-testid="unified-panel"
        className={`fixed top-0 right-0 h-full w-80 max-w-[90vw] bg-gray-900/95 backdrop-blur-md z-50 transform transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <h2 className="text-white font-bold text-lg">Wikipedia Live</h2>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${getStatusColor()}`} />
              <span className="text-white/60 text-xs">{getStatusText()}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            data-testid="close-panel"
            className="text-white/60 hover:text-white p-1"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Main counter */}
        <div className="p-4 border-b border-gray-700">
          <div className="text-white/60 text-xs uppercase tracking-wider mb-1">Edits / min</div>
          <div className="text-white text-5xl font-bold tabular-nums">
            <AnimatedCounter value={stats.totalEditsLastMinute} />
          </div>
          <MiniGraph data={stats.editHistory} color="#3B82F6" />
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-700">
          <button
            onClick={() => setActiveTab('stats')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'stats'
                ? 'text-white border-b-2 border-blue-500'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Statistics
          </button>
          <button
            onClick={() => setActiveTab('filter')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'filter'
                ? 'text-white border-b-2 border-blue-500'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Filters
            {hasFilters && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-blue-500 rounded-full">
                {filter.languages.length + (filter.hideBots ? 1 : 0)}
              </span>
            )}
          </button>
        </div>

        {/* Tab content */}
        <div className="p-4 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 280px)' }}>
          {activeTab === 'stats' ? (
            <div className="space-y-4">
              {/* Human vs Bot */}
              <div>
                <div className="text-white/60 text-xs uppercase tracking-wider mb-2">Human vs Bot</div>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden mb-1">
                  <div
                    className="h-full bg-green-500 transition-all duration-500"
                    style={{ width: `${humanPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-green-400">👤 {stats.humanEdits}</span>
                  <span style={{ color: BOT_COLOR }}>🤖 {stats.botEdits}</span>
                </div>
              </div>

              {/* Language breakdown */}
              <div>
                <div className="text-white/60 text-xs uppercase tracking-wider mb-2">By Language</div>
                <div className="space-y-1.5">
                  {sortedLanguages.map(([lang, count]) => (
                    <div key={lang} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: LANGUAGE_COLOR_MAP[lang] || LANGUAGE_COLOR_MAP.default }}
                        />
                        <span className="text-white text-sm">{lang.toUpperCase()}</span>
                        {lang === stats.mostActiveLanguage && (
                          <span className="text-orange-400 text-xs">🔥</span>
                        )}
                      </div>
                      <span className="text-white/80 text-sm tabular-nums">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div>
                <div className="text-white/60 text-xs uppercase tracking-wider mb-2">Legend</div>
                <div className="grid grid-cols-2 gap-2">
                  {LEGEND_ITEMS.map((item) => (
                    <div key={item.lang} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color, boxShadow: `0 0 6px ${item.color}` }}
                      />
                      <span className="text-white/80 text-xs">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Milestones */}
              {stats.milestones.length > 0 && (
                <div>
                  <div className="text-white/60 text-xs uppercase tracking-wider mb-2">Highlights</div>
                  <div className="space-y-1">
                    {stats.milestones.slice(0, 3).map((m) => (
                      <div key={m.id} className="text-white/80 text-xs px-2 py-1 bg-white/5 rounded">
                        {m.type === 'newArticle' && '✨ '}
                        {m.type === 'majorEdit' && '📈 '}
                        {m.type === 'count' && '🎉 '}
                        {m.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent articles */}
              <div>
                <div className="text-white/60 text-xs uppercase tracking-wider mb-2">Recent Articles</div>
                <div className="space-y-1">
                  {stats.recentTitles.slice(0, 5).map((title, i) => (
                    <div key={`${title}-${i}`} className="text-white/70 text-sm truncate">
                      {title}
                    </div>
                  ))}
                  {stats.recentTitles.length === 0 && (
                    <div className="text-white/40 text-sm">No articles yet</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Language filter */}
              <div>
                <div className="text-white/60 text-xs uppercase tracking-wider mb-2">Languages</div>
                <div className="space-y-2">
                  {LANGUAGE_OPTIONS.map((option) => {
                    const color = LANGUAGE_COLOR_MAP[option.code] || LANGUAGE_COLOR_MAP.default;
                    const isSelected = filter.languages.includes(option.code);
                    return (
                      <label key={option.code} className="flex items-center gap-3 cursor-pointer" onClick={() => handleLanguageToggle(option.code)}>
                        <div
                          className="w-5 h-5 rounded border-2 flex items-center justify-center transition-colors"
                          style={{
                            borderColor: color,
                            backgroundColor: isSelected ? color : 'transparent',
                          }}
                        >
                          {isSelected && (
                            <svg className="w-3 h-3 text-black" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                        <span className="text-white">{option.label}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="text-white/40 text-xs mt-2">
                  {filter.languages.length === 0 ? 'Showing all languages' : `Showing ${filter.languages.length} language(s)`}
                </p>
              </div>

              {/* Bot filter */}
              <div>
                <div className="text-white/60 text-xs uppercase tracking-wider mb-2">Bot Edits</div>
                <label className="flex items-center gap-3 cursor-pointer" onClick={handleBotToggle}>
                  <div
                    className="w-5 h-5 rounded border-2 flex items-center justify-center transition-colors"
                    style={{
                      borderColor: BOT_COLOR,
                      backgroundColor: filter.hideBots ? BOT_COLOR : 'transparent',
                    }}
                  >
                    {filter.hideBots && (
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <span className="text-white">Hide bot edits</span>
                </label>
              </div>

              {/* Clear filters */}
              {hasFilters && (
                <button
                  onClick={handleClearFilters}
                  className="w-full py-2 text-sm text-white/60 hover:text-white border border-white/20 rounded-lg transition-colors"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
