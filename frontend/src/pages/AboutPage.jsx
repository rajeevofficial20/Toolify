import React from 'react';
import { useSEO } from '../hooks/useSEO';
import Breadcrumbs from '../components/common/Breadcrumbs';

export default function AboutPage() {
  useSEO({ title: 'About Toolify — Privacy-First Online Tools Platform', description: 'Learn about Toolify, our client-side processing architecture, and our mission to build 200+ genuinely functional utilities.', canonicalPath: '/about' });
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Breadcrumbs items={[{ label: 'About Us' }]} />
      <div className="card p-8 space-y-4">
        <h1 className="text-3xl font-extrabold">About Toolify</h1>
        <p className="text-slate-600 dark:text-slate-300">Toolify is a multi-purpose online tools platform offering 200 working utilities across 8 categories: PDF, Image, Text, Calculators, Developer, SEO, Video, and Audio.</p>
        <p className="text-slate-600 dark:text-slate-300">Unlike ad-heavy wrapper sites that upload private documents to remote servers, Toolify prioritizes local browser execution via HTML5 Canvas, Web Audio API, Web Crypto, pdf-lib, pdf.js, Tesseract.js, and FFmpeg.wasm.</p>
      </div>
    </article>
  );
}
