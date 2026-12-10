import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Zap, Layers, Lock, ArrowRight, FileText, Image, Type, Calculator, Code2, Search, Video, Music, Shield, Palette, QrCode, ArrowLeftRight, Database, Share2, Briefcase, HeartPulse, Clock, Sigma, Globe, Sparkles, GraduationCap } from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { TOOLS, TOOL_BY_SLUG, getToolsByCategory } from '../data/toolsRegistry';
import { useSEO } from '../hooks/useSEO';
import SearchBar from '../components/common/SearchBar';
import ToolCard from '../components/common/ToolCard';
import AdSlot from '../components/common/AdSlot';

const ICONS = { FileText, Image, Type, Calculator, Code2, Search, Video, Music, Shield, Palette, QrCode, ArrowLeftRight, Database, Share2, Briefcase, HeartPulse, Clock, Sigma, Globe, Sparkles, GraduationCap };

const HOME_FAQS = [
  { q: 'Are all 200+ tools on Toolify really free?', a: 'Yes. Every browser-based tool across all 8 categories is free to use with no account required.' },
  { q: 'Does Toolify upload my private files to external servers?', a: 'No. PDF, image, video, audio, text, calculator, and developer tools run locally inside your browser using WebAssembly, Web Audio, and Canvas APIs. Optional backend tools (such as live URL redirect checks or AES PDF encryption) always notify you before sending data.' },
  { q: 'How do video and audio tools work without installing software?', a: 'Toolify lazy-loads FFmpeg.wasm and uses the browser Web Audio API and MediaRecorder to process media directly on your device while showing real progress and letting you cancel at any time.' },
  { q: 'Can I save my favorite tools for quick access?', a: 'Yes. Click the star icon on any tool card to bookmark it in your browser localStorage, and view your recently used tools right from the homepage.' },
];

export default function HomePage({ favorites, recent, onToggleFavorite }) {
  useSEO({
    title: 'Toolify — 330+ Free Online Tools for PDF, Image, Video, Audio, Text, SEO & Developers',
    description: 'Access 200 genuinely functional online tools across 8 categories with fast, privacy-first browser processing.',
    canonicalPath: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Toolify',
      url: import.meta.env.VITE_SITE_URL || 'https://toolify.example.com',
      description: '200+ free browser-based online tools across 8 categories.',
    },
  });

  const popularTools = TOOLS.filter((t) => t.popular).slice(0, 8);
  const trendingTools = TOOLS.filter((t) => t.trending).slice(0, 8);
  const recentAddedTools = TOOLS.filter((t) => t.recent).slice(0, 8);
  const userRecentTools = recent.map((slug) => TOOL_BY_SLUG[slug]).filter(Boolean).slice(0, 4);

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:px-12 sm:py-16 dark:border-slate-800 dark:bg-slate-900">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
          330 Working Tools · 21 Categories · Privacy-First Browser Processing
        </span>
        <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          Every online utility you need, built to run right in your browser.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 dark:text-slate-400">
          Convert PDFs, compress images, edit video and audio with FFmpeg.wasm, format code, audit SEO, and run financial or scientific calculations—fast, free, and private.
        </p>
        <div className="mx-auto mt-8 max-w-2xl">
          <SearchBar large />
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/tools" className="btn-primary">Browse All 330 Tools <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/tool/ai-video-clip-generator" className="btn-secondary">Try Shorts Video Clipper</Link>
        </div>
      </section>

      {/* Recently Used by User */}
      {userRecentTools.length > 0 && (
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Recently Used by You</h2>
            <Link to="/tools" className="text-sm font-semibold text-brand-600 hover:underline">View all</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {userRecentTools.map((t) => <ToolCard key={t.slug} tool={t} isFavorite={favorites.includes(t.slug)} onToggleFavorite={onToggleFavorite} />)}
          </div>
        </section>
      )}

      {/* 8 Categories */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Browse by Category</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">21 focused categories packed with 330 working browser tools.</p>
          </div>
          <Link to="/tools" className="text-sm font-semibold text-brand-600 hover:underline">All 330 tools &rarr;</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((c) => {
            const Icon = ICONS[c.icon] || Layers;
            return (
              <Link key={c.id} to={`/category/${c.slug}`} className="card group p-5 transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-700">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-slate-900 group-hover:text-brand-600 dark:text-white">{c.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">{c.description}</p>
                <div className="mt-3 text-xs font-semibold text-brand-600">{getToolsByCategory(c.id).length} tools &rarr;</div>
              </Link>
            );
          })}
        </div>
      </section>

      <AdSlot slot="homepage-mid-banner" />

      {/* Popular Tools */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Popular Tools</h2>
          <Link to="/tools" className="text-sm font-semibold text-brand-600 hover:underline">Explore all</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popularTools.map((t) => <ToolCard key={t.slug} tool={t} isFavorite={favorites.includes(t.slug)} onToggleFavorite={onToggleFavorite} />)}
        </div>
      </section>

      {/* Trending Tools */}
      <section>
        <h2 className="mb-5 text-2xl font-bold text-slate-900 dark:text-white">Trending Tools</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trendingTools.map((t) => <ToolCard key={t.slug} tool={t} isFavorite={favorites.includes(t.slug)} onToggleFavorite={onToggleFavorite} />)}
        </div>
      </section>

      {/* Recently Added Tools */}
      <section>
        <h2 className="mb-5 text-2xl font-bold text-slate-900 dark:text-white">Recently Added Tools</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recentAddedTools.map((t) => <ToolCard key={t.slug} tool={t} isFavorite={favorites.includes(t.slug)} onToggleFavorite={onToggleFavorite} />)}
        </div>
      </section>

      {/* Why Choose Toolify */}
      <section className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Why Choose Toolify?</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [ShieldCheck, 'Privacy-First Local Engine', 'Files stay on your device using WebAssembly, Canvas, and Web Audio—never uploaded silently.'],
            [Zap, 'Fast & Lazy-Loaded', 'Heavy engines like FFmpeg.wasm and OCR load only when you open a tool that needs them.'],
            [Layers, '330 Real Utilities', 'Zero placeholder buttons or simulated results—every tool executes real processing logic.'],
            [Lock, 'Transparent Limitations', 'Clear file-size limits, codec diagnostics, and honest CORS explanations whenever applicable.'],
          ].map(([Icon, title, desc]) => (
            <div key={title}>
              <Icon className="h-6 w-6 text-brand-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section>
        <h2 className="mb-5 text-2xl font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {HOME_FAQS.map((f) => (
            <div key={f.q} className="card p-5">
              <h3 className="font-semibold text-slate-900 dark:text-white">{f.q}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
