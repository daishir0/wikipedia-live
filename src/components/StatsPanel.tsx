'use client';

import { useEffect, useState, useMemo } from 'react';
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
  const maxValue = Math.max(...data, 1);
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1 || 1)) * 100;
    const y = 100 - (value / maxValue) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="h-8 w-full">
      <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
        {/* Fill */}
        <polygon
          points={`0,100 ${points} 100,100`}
          fill={`${color}20`}
        />
        {/* Line */}
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

// Language label with color and highlight
function LanguageLabel({ lang, isActive }: { lang: string; isActive: boolean }) {
  const color = LANGUAGE_COLOR_MAP[lang] || LANGUAGE_COLOR_MAP.default;
  const labels: Record<string, string> = {
    en: 'EN',
    ja: 'JA',
    zh: 'ZH',
    de: 'DE',
    fr: 'FR',
    es: 'ES',
    ru: 'RU',
    pt: 'PT',
    it: 'IT',
  };

  return (
    <span
      className={`inline-block px-1.5 py-0.5 text-xs font-bold rounded transition-all ${
        isActive ? 'ring-2 ring-white ring-offset-1 ring-offset-black scale-110' : ''
      }`}
      style={{
        backgroundColor: color,
        color: lang === 'ja' || lang === 'zh' ? 'white' : 'black',
      }}
    >
      {labels[lang] || lang.toUpperCase()}
      {isActive && ' 🔥'}
    </span>
  );
}

// Milestone notification component
function MilestoneNotification({ message, type }: { message: string; type: string }) {
  const getBgColor = () => {
    switch (type) {
      case 'newArticle':
        return 'bg-green-500/20 border-green-500';
      case 'majorEdit':
        return 'bg-blue-500/20 border-blue-500';
      case 'count':
        return 'bg-yellow-500/20 border-yellow-500';
      default:
        return 'bg-gray-500/20 border-gray-500';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'newArticle':
        return '✨';
      case 'majorEdit':
        return '📈';
      case 'count':
        return '🎉';
      default:
        return '📌';
    }
  };

  return (
    <div
      className={`px-2 py-1 text-xs rounded border ${getBgColor()} animate-slide-in`}
    >
      <span className="mr-1">{getIcon()}</span>
      <span className="text-white">{message}</span>
    </div>
  );
}

export default function StatsPanel() {
  const stats = useStore((state) => state.stats);

  // Sort languages by count
  const sortedLanguages = useMemo(() => {
    return Object.entries(stats.editsByLanguage)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [stats.editsByLanguage]);

  // Calculate percentages for bot vs human
  const totalEdits = stats.botEdits + stats.humanEdits;
  const humanPercent = totalEdits > 0 ? Math.round((stats.humanEdits / totalEdits) * 100) : 0;
  const botPercent = totalEdits > 0 ? Math.round((stats.botEdits / totalEdits) * 100) : 0;

  return (
    <div className="absolute top-4 right-4 w-72 bg-black/70 backdrop-blur-sm rounded-lg p-4 z-20">
      {/* Total edits counter */}
      <div className="mb-4">
        <h3 className="text-white/60 text-xs uppercase tracking-wider mb-1">
          Edits / min
        </h3>
        <div className="text-white text-4xl font-bold tabular-nums">
          <AnimatedCounter value={stats.totalEditsLastMinute} />
        </div>
        {/* Mini graph */}
        {stats.editHistory.length > 1 && (
          <div className="mt-2">
            <MiniGraph data={stats.editHistory} color="#3B82F6" />
          </div>
        )}
      </div>

      {/* Bot vs Human breakdown */}
      <div className="mb-4">
        <h3 className="text-white/60 text-xs uppercase tracking-wider mb-2">
          Human vs Bot
        </h3>
        <div className="flex items-center gap-2 mb-1">
          <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 transition-all duration-500"
              style={{ width: `${humanPercent}%` }}
            />
          </div>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-green-400">👤 {stats.humanEdits} ({humanPercent}%)</span>
          <span style={{ color: BOT_COLOR }}>🤖 {stats.botEdits} ({botPercent}%)</span>
        </div>
      </div>

      {/* Language breakdown with most active highlight */}
      <div className="mb-4">
        <h3 className="text-white/60 text-xs uppercase tracking-wider mb-2">
          By Language
        </h3>
        <div className="space-y-1">
          {sortedLanguages.map(([lang, count]) => (
            <div key={lang} className="flex items-center justify-between">
              <LanguageLabel lang={lang} isActive={lang === stats.mostActiveLanguage} />
              <span className="text-white text-sm tabular-nums">{count}</span>
            </div>
          ))}
          {sortedLanguages.length === 0 && (
            <div className="text-white/40 text-sm">No data yet</div>
          )}
        </div>
      </div>

      {/* Milestones */}
      {stats.milestones.length > 0 && (
        <div className="mb-4">
          <h3 className="text-white/60 text-xs uppercase tracking-wider mb-2">
            Highlights
          </h3>
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {stats.milestones.map((milestone) => (
              <MilestoneNotification
                key={milestone.id}
                message={milestone.message}
                type={milestone.type}
              />
            ))}
          </div>
        </div>
      )}

      {/* Recent articles */}
      <div>
        <h3 className="text-white/60 text-xs uppercase tracking-wider mb-2">
          Recent Articles
        </h3>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {stats.recentTitles.map((title, index) => (
            <div
              key={`${title}-${index}`}
              className="text-white text-sm truncate animate-slide-in"
              style={{
                animationDelay: `${index * 50}ms`,
              }}
            >
              {title}
            </div>
          ))}
          {stats.recentTitles.length === 0 && (
            <div className="text-white/40 text-sm">No articles yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
