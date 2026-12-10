import React, { useState, useMemo } from 'react';
import { TOOLS } from '../data/toolsRegistry';
import { CATEGORIES } from '../data/categories';
import { useSEO } from '../hooks/useSEO';
import Breadcrumbs from '../components/common/Breadcrumbs';
import ToolCard from '../components/common/ToolCard';

export default function AllToolsPage({ favorites, onToggleFavorite }) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [query, setQuery] = useState('');
  const [onlyFavs, setOnlyFavs] = useState(false);

  useSEO({
    title: 'All 200+ Online Tools Directory | Toolify',
    description: 'Search and filter all 200 working online tools across PDF, Image, Text, Calculators, Developer, SEO, Video, and Audio categories.',
    canonicalPath: '/tools',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((t) => {
      if (selectedCat !== 'all' && t.category !== selectedCat) return false;
      if (onlyFavs && !favorites.includes(t.slug)) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.shortDesc.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [selectedCat, query, onlyFavs, favorites]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'All Tools' }]} />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">All Online Tools ({filtered.length})</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Filter by category, search by keyword, or view your bookmarked favorites.</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter tools..." className="input-field w-64" />
          <label className="flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={onlyFavs} onChange={(e) => setOnlyFavs(e.target.checked)} /> Favorites ({favorites.length})
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setSelectedCat('all')} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${selectedCat === 'all' ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
          All ({TOOLS.length})
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" onClick={() => setSelectedCat(c.id)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${selectedCat === c.id ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((t) => <ToolCard key={t.slug} tool={t} isFavorite={favorites.includes(t.slug)} onToggleFavorite={onToggleFavorite} />)}
      </div>
    </div>
  );
}
