'use client';

import { useEffect, useMemo, useState } from 'react';
import { useStore, extractLanguage } from '@/lib/store';
import { LANGUAGE_COLOR_MAP } from '@/types';

interface ShootingStar {
  id: string;
  title: string;
  color: string;
  startTime: number;
  startX: number;
  startY: number;
  isNew: boolean;
}

const ANIMATION_DURATION = 4000; // 4 seconds for full animation
const MAX_STARS = 15;

export default function ShootingStars() {
  const [stars, setStars] = useState<ShootingStar[]>([]);
  const [now, setNow] = useState(Date.now());
  const editEvents = useStore((state) => state.editEvents);

  // Update time for animation
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Add new stars when events arrive
  useEffect(() => {
    if (editEvents.length === 0) return;

    const latestEvent = editEvents[0];
    const lang = extractLanguage(latestEvent.wiki);
    const color = LANGUAGE_COLOR_MAP[lang] || LANGUAGE_COLOR_MAP.default;

    const newStar: ShootingStar = {
      id: latestEvent.id,
      title: latestEvent.title,
      color,
      startTime: Date.now(),
      startX: Math.random() * 30 + 70, // Start from right side (70-100%)
      startY: Math.random() * 60 + 10, // Random vertical position (10-70%)
      isNew: latestEvent.type === 'new',
    };

    setStars((prev) => {
      // Check if this star already exists
      if (prev.some((s) => s.id === newStar.id)) {
        return prev;
      }
      // Add new star and limit to MAX_STARS
      const updated = [newStar, ...prev].slice(0, MAX_STARS);
      return updated;
    });
  }, [editEvents]);

  // Clean up old stars
  useEffect(() => {
    const cleanup = setInterval(() => {
      const currentTime = Date.now();
      setStars((prev) =>
        prev.filter((star) => currentTime - star.startTime < ANIMATION_DURATION)
      );
    }, 500);

    return () => clearInterval(cleanup);
  }, []);

  // Calculate star positions and opacity
  const visibleStars = useMemo(() => {
    return stars.map((star) => {
      const elapsed = now - star.startTime;
      const progress = Math.min(elapsed / ANIMATION_DURATION, 1);

      // Move from right to left
      const x = star.startX - progress * 80; // Move 80% of screen width
      const y = star.startY + progress * 10; // Slight downward drift

      // Fade in at start, fade out at end
      let opacity = 1;
      if (progress < 0.1) {
        opacity = progress / 0.1; // Fade in
      } else if (progress > 0.7) {
        opacity = (1 - progress) / 0.3; // Fade out
      }

      return {
        ...star,
        x,
        y,
        opacity,
        progress,
      };
    }).filter((star) => star.opacity > 0);
  }, [stars, now]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-10">
      {visibleStars.map((star) => (
        <div
          key={star.id}
          className="absolute whitespace-nowrap"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            opacity: star.opacity,
            transform: 'translateX(-50%)',
            textShadow: `0 0 10px ${star.color}, 0 0 20px ${star.color}`,
          }}
        >
          {star.isNew && (
            <span
              className="mr-2 px-1 py-0.5 text-xs font-bold rounded"
              style={{
                backgroundColor: star.color,
                color: 'black',
              }}
            >
              NEW
            </span>
          )}
          <span
            className="text-lg font-medium"
            style={{ color: star.color }}
          >
            {star.title}
          </span>
          {/* Tail effect */}
          <div
            className="absolute top-1/2 -translate-y-1/2"
            style={{
              right: '100%',
              width: '60px',
              height: '2px',
              background: `linear-gradient(to left, ${star.color}, transparent)`,
              opacity: star.opacity * 0.5,
            }}
          />
        </div>
      ))}
    </div>
  );
}
