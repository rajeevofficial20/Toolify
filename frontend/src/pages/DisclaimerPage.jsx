import React from 'react';
import { useSEO } from '../hooks/useSEO';
import Breadcrumbs from '../components/common/Breadcrumbs';

export default function DisclaimerPage() {
  useSEO({ title: 'Disclaimer | Toolify', description: 'Toolify accuracy and calculation disclaimer.', canonicalPath: '/disclaimer' });
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Breadcrumbs items={[{ label: 'Disclaimer' }]} />
      <div className="card p-8 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Disclaimer</h1>
        <p>Financial, tax (GST), loan (EMI), investment (SIP/FD/RD), and health (BMI/BMR/Calorie) calculators are provided for informational and educational purposes only and do not constitute professional financial, tax, or medical advice.</p>
        <p>Currency exchange rates use public ECB reference data when online and clearly labeled fallback rates when offline.</p>
      </div>
    </article>
  );
}
