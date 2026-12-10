import React from 'react';
import { useSEO } from '../hooks/useSEO';
import Breadcrumbs from '../components/common/Breadcrumbs';

export default function TermsPage() {
  useSEO({ title: 'Terms & Conditions | Toolify', description: 'Terms and conditions for using Toolify online utilities.', canonicalPath: '/terms' });
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Breadcrumbs items={[{ label: 'Terms & Conditions' }]} />
      <div className="card p-8 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Terms &amp; Conditions</h1>
        <p>By accessing Toolify, you agree to use these utilities only on files and URLs you own or have permission to process. All tools are provided &ldquo;as is&rdquo; without warranty of any kind.</p>
        <p>Always keep backups of original documents, media files, and data before transforming or compressing them.</p>
      </div>
    </article>
  );
}
