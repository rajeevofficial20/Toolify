import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Star, Shield } from 'lucide-react';
import { TOOL_BY_SLUG, getRelatedTools } from '../data/toolsRegistry';
import { CATEGORY_BY_ID } from '../data/categories';
import { useSEO } from '../hooks/useSEO';
import Breadcrumbs from '../components/common/Breadcrumbs';
import ToolWorkspace from '../components/tools/ToolWorkspace';
import ToolCard from '../components/common/ToolCard';
import AdSlot from '../components/common/AdSlot';
import NotFoundPage from './NotFoundPage';

export default function ToolPage({ favorites, onToggleFavorite, onRecordRecent }) {
  const { toolSlug } = useParams();
  const tool = TOOL_BY_SLUG[toolSlug];
  const category = tool ? CATEGORY_BY_ID[tool.category] : null;

  useEffect(() => {
    if (tool && onRecordRecent) onRecordRecent(tool.slug);
  }, [tool, onRecordRecent]);

  useSEO({
    title: tool?.seoTitle || 'Tool Not Found | Toolify',
    description: tool?.seoDescription || '',
    canonicalPath: tool ? `/tool/${tool.slug}` : '/',
    jsonLd: tool
      ? {
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: tool.name,
          applicationCategory: category?.name,
          operatingSystem: 'Web Browser',
          description: tool.shortDesc,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        }
      : null,
  });

  if (!tool) return <NotFoundPage />;
  const related = getRelatedTools(tool, 6);
  const isFav = favorites.includes(tool.slug);

  return (
    <div className="space-y-10">
      <Breadcrumbs items={[{ label: 'All Tools', to: '/tools' }, { label: category.name, to: `/category/${category.slug}` }, { label: tool.name }]} />

      <div className="card p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">{category.name}</span>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <Shield className="h-3 w-3" /> {tool.privacy === 'browser' ? '100% Browser Processing' : 'Browser + Optional Local Backend'}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">{tool.name}</h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{tool.shortDesc}</p>
          </div>
          <button type="button" onClick={() => onToggleFavorite(tool.slug)} className="btn-secondary">
            <Star className="h-4 w-4 text-amber-500" fill={isFav ? 'currentColor' : 'none'} /> {isFav ? 'Saved' : 'Bookmark'}
          </button>
        </div>

        <ToolWorkspace tool={tool} />
      </div>

      {/* Policy-compliant AdSlot placed well away from primary action buttons */}
      <AdSlot slot={`tool-${tool.category}-below-workspace`} />

      {/* Instructions & FAQs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">How to Use {tool.name}</h2>
          <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
            {tool.instructions.map((step, i) => <li key={i}>{step}</li>)}
          </ol>
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-4">
            {tool.faqs.map((f, i) => (
              <div key={i}>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{f.q}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Related Tools */}
      <section>
        <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">Related {category.name}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((r) => <ToolCard key={r.slug} tool={r} isFavorite={favorites.includes(r.slug)} onToggleFavorite={onToggleFavorite} />)}
        </div>
      </section>
    </div>
  );
}
