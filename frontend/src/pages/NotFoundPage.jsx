import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-6xl font-extrabold text-brand-600">404</h1>
      <p className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">Page or tool not found</p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">The URL you requested does not exist in Toolify.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/" className="btn-primary">Go Home</Link>
        <Link to="/tools" className="btn-secondary">Browse All 200 Tools</Link>
      </div>
    </div>
  );
}
