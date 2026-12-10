import React from 'react';

/**
 * Policy-compliant Google AdSense container.
 * Renders nothing intrusive and never shows fake ads.
 * Configure VITE_ADSENSE_CLIENT_ID and VITE_ENABLE_ADS=true in .env after AdSense approval.
 */
export default function AdSlot({ slot = 'horizontal-banner', className = '' }) {
  const enabled = import.meta.env.VITE_ENABLE_ADS === 'true';
  const client = import.meta.env.VITE_ADSENSE_CLIENT_ID;

  if (!enabled || !client) {
    return (
      <div
        aria-label="Advertisement slot reserved"
        data-ad-slot={slot}
        className={`my-6 flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 ${className}`}
      >
        Sponsored placement reserved ({slot}) — configure VITE_ADSENSE_CLIENT_ID when approved
      </div>
    );
  }

  return (
    <div className={`my-6 overflow-hidden ${className}`}>
      <ins
        className="adsbygoogle block"
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
