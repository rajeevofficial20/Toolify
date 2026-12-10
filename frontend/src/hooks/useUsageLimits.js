import { useState, useCallback } from 'react';

const DAILY_FREE_HEAVY_LIMIT = 50;

export function useUsageLimits() {
  const todayKey = `toolify_usage_${new Date().toISOString().slice(0, 10)}`;
  const [count, setCount] = useState(() => {
    try { return Number(localStorage.getItem(todayKey) || 0); } catch { return 0; }
  });

  const recordUsage = useCallback(() => {
    setCount((prev) => {
      const next = prev + 1;
      try { localStorage.setItem(todayKey, String(next)); } catch { /* ignore */ }
      return next;
    });
  }, [todayKey]);

  return {
    usedToday: count,
    dailyLimit: DAILY_FREE_HEAVY_LIMIT,
    remaining: Math.max(0, DAILY_FREE_HEAVY_LIMIT - count),
    recordUsage,
  };
}
