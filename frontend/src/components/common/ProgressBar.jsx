import React from 'react';
import { XCircle } from 'lucide-react';

export default function ProgressBar({ progress = 0, label = 'Processing...', onCancel }) {
  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-4 dark:border-brand-900 dark:bg-brand-950/30">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-800 dark:text-slate-200">{label}</span>
        <div className="flex items-center gap-3">
          <span className="font-semibold text-brand-700 dark:text-brand-300">{progress}%</span>
          {onCancel && (
            <button type="button" onClick={onCancel} className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-red-600 shadow-sm ring-1 ring-red-200 hover:bg-red-50">
              <XCircle className="h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="h-full rounded-full bg-brand-600 transition-all duration-200" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
      </div>
    </div>
  );
}
