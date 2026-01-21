'use client';

import { LANGUAGE_COLOR_MAP, BOT_COLOR } from '@/types';

const LEGEND_ITEMS = [
  { lang: 'en', label: 'English', color: LANGUAGE_COLOR_MAP.en },
  { lang: 'ja', label: '日本語', color: LANGUAGE_COLOR_MAP.ja },
  { lang: 'zh', label: '中文', color: LANGUAGE_COLOR_MAP.zh },
  { lang: 'other', label: 'Other', color: LANGUAGE_COLOR_MAP.default },
  { lang: 'bot', label: '🤖 Bot', color: BOT_COLOR },
];

export default function Legend() {
  return (
    <div className="absolute top-4 left-4 bg-black/70 backdrop-blur-sm rounded-lg p-3 z-20">
      <h3 className="text-white text-sm font-semibold mb-2">Language</h3>
      <div className="space-y-1.5">
        {LEGEND_ITEMS.map((item) => (
          <div key={item.lang} className="flex items-center gap-2">
            <div
              className="w-4 h-4 rounded-full"
              style={{
                backgroundColor: item.color,
                boxShadow: `0 0 6px ${item.color}`,
              }}
            />
            <span className="text-white text-sm">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
