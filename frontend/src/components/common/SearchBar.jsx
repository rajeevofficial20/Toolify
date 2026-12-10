import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { searchTools } from '../../data/toolsRegistry';
import { CATEGORY_BY_ID } from '../../data/categories';

export default function SearchBar({ placeholder = 'Search 330+ tools across 21 categories (e.g. PDF Merger, MP4 to MP3, JSON)...', large = false }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef(null);
  const results = searchTools(query).slice(0, 8);

  useEffect(() => {
    const onDocClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSelect = (slug) => {
    setOpen(false);
    setQuery('');
    navigate(`/tool/${slug}`);
  };

  return (
    <div ref={ref} className="relative w-full">
      <div className="relative">
        <Search className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 ${large ? 'h-5 w-5' : 'h-4 w-4'}`} />
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results.length > 0) handleSelect(results[0].slug);
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={placeholder}
          aria-label="Search tools"
          className={`w-full rounded-xl border border-slate-300 bg-white pl-10 pr-9 text-slate-900 placeholder-slate-400 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${large ? 'py-3.5 text-base' : 'py-2 text-sm'}`}
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          {results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-slate-500">No tools matched &ldquo;{query}&rdquo;.</div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.map((t) => (
                <li key={t.slug}>
                  <button
                    type="button"
                    onClick={() => handleSelect(t.slug)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{t.name}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{t.shortDesc}</div>
                    </div>
                    <span className="shrink-0 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                      {CATEGORY_BY_ID[t.category]?.shortName}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
