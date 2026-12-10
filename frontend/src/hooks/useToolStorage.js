import { useState, useEffect, useCallback } from 'react';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function useToolStorage() {
  const [favorites, setFavorites] = useState(() => readJson('toolify_favorites', []));
  const [recent, setRecent] = useState(() => readJson('toolify_recent', []));
  const [darkMode, setDarkMode] = useState(() => readJson('toolify_dark', false));

  useEffect(() => {
    try { localStorage.setItem('toolify_favorites', JSON.stringify(favorites)); } catch { /* ignore */ }
  }, [favorites]);

  useEffect(() => {
    try { localStorage.setItem('toolify_recent', JSON.stringify(recent)); } catch { /* ignore */ }
  }, [recent]);

  useEffect(() => {
    try { localStorage.setItem('toolify_dark', JSON.stringify(darkMode)); } catch { /* ignore */ }
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const toggleFavorite = useCallback((slug) => {
    setFavorites((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev]));
  }, []);

  const recordRecent = useCallback((slug) => {
    setRecent((prev) => [slug, ...prev.filter((s) => s !== slug)].slice(0, 12));
  }, []);

  return { favorites, recent, darkMode, setDarkMode, toggleFavorite, recordRecent };
}
