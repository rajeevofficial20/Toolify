import React from 'react';
import { Link } from 'react-router-dom';
import { Star, ArrowRight } from 'lucide-react';
import { CATEGORY_BY_ID } from '../../data/categories';

export default function ToolCard({ tool, isFavorite, onToggleFavorite }) {
  const cat = CATEGORY_BY_ID[tool.category];
  return (
    <div className="card group relative flex flex-col justify-between p-5 transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-700">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
            {cat?.name}
          </span>
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); onToggleFavorite(tool.slug); }}
              aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              className={`rounded-md p-1 transition ${isFavorite ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500 dark:text-slate-600'}`}
            >
              <Star className="h-4 w-4" fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
        <Link to={`/tool/${tool.slug}`} className="block">
          <h3 className="text-base font-semibold text-slate-900 transition group-hover:text-brand-600 dark:text-slate-100">
            {tool.name}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
            {tool.shortDesc}
          </p>
        </Link>
      </div>
      <Link
        to={`/tool/${tool.slug}`}
        className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
      >
        Open Tool <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
