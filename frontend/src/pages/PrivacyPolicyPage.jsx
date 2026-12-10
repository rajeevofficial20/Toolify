import React from 'react';
import { useSEO } from '../hooks/useSEO';
import Breadcrumbs from '../components/common/Breadcrumbs';

export default function PrivacyPolicyPage() {
  useSEO({ title: 'Privacy Policy | Toolify', description: 'Toolify Privacy Policy explaining local client-side processing, temporary file cleanup, and localStorage usage.', canonicalPath: '/privacy-policy' });
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Breadcrumbs items={[{ label: 'Privacy Policy' }]} />
      <div className="card p-8 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Privacy Policy</h1>
        <p><strong>Client-Side Processing:</strong> The vast majority of Toolify tools process your files entirely inside your browser memory. Files are never uploaded to external servers without your explicit action.</p>
        <p><strong>Optional Backend Tools:</strong> When you explicitly invoke an optional server-side feature (such as live HTTP redirect inspection or AES-256 PDF encryption via your deployed backend), temporary files are deleted immediately after the response is returned.</p>
        <p><strong>Local Storage:</strong> Toolify stores your bookmarked favorites, recently used tools, and dark-mode preference locally in your browser via <code>localStorage</code>.</p>
      </div>
    </article>
  );
}
