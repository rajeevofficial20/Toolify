import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { CATEGORIES } from '../../data/categories';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Wrench className="h-4 w-4" />
              </div>
              <span className="text-lg font-extrabold text-slate-900 dark:text-white">Toolify</span>
            </Link>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              330+ fast, privacy-first online tools for PDF, Image, Text, Calculators, Developer, SEO, Video, and Audio workflows.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Categories</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {CATEGORIES.slice(0, 4).map((c) => (
                <li key={c.id}><Link to={`/category/${c.slug}`} className="hover:text-brand-600">{c.name}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">More Categories</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {CATEGORIES.slice(4, 10).map((c) => (
                <li key={c.id}><Link to={`/category/${c.slug}`} className="hover:text-brand-600">{c.name}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Company &amp; Legal</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/tools" className="hover:text-brand-600">All 330 Tools</Link></li>
              <li><Link to="/about" className="hover:text-brand-600">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-brand-600">Contact Us</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-brand-600">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-brand-600">Terms &amp; Conditions</Link></li>
              <li><Link to="/disclaimer" className="hover:text-brand-600">Disclaimer</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800">
          <p>&copy; {new Date().getFullYear()} Toolify. All rights reserved.</p>
          <p>Client-side processing first · Your private files stay on your device unless explicitly consented.</p>
        </div>
      </div>
    </footer>
  );
}
