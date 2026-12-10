import React from 'react';
import { useParams } from 'react-router-dom';
import { CATEGORY_BY_SLUG } from '../data/categories';
import { getToolsByCategory } from '../data/toolsRegistry';
import { useSEO } from '../hooks/useSEO';
import Breadcrumbs from '../components/common/Breadcrumbs';
import ToolCard from '../components/common/ToolCard';
import AdSlot from '../components/common/AdSlot';
import NotFoundPage from './NotFoundPage';

export default function CategoryPage({ favorites, onToggleFavorite }) {
  const { categorySlug } = useParams();
  const category = CATEGORY_BY_SLUG[categorySlug];

  useSEO({
    title: category?.seoTitle || 'Category Not Found | Toolify',
    description: category?.seoDescription || '',
    canonicalPath: category ? `/category/${category.slug}` : '/tools',
  });

  if (!category) return <NotFoundPage />;
  const tools = getToolsByCategory(category.id);

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: 'All Tools', to: '/tools' }, { label: category.name }]} />
      <header className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{tools.length} Working Tools</span>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">{category.name}</h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600 dark:text-slate-400">{category.description}</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((t) => <ToolCard key={t.slug} tool={t} isFavorite={favorites.includes(t.slug)} onToggleFavorite={onToggleFavorite} />)}
      </div>

      <AdSlot slot={`category-${category.id}-footer`} />
    </div>
  );
}
