import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Moon, Sun, Wrench } from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import SearchBar from '../common/SearchBar';
import InstallAppButton from '../common/InstallAppButton';

export default function Navbar({ darkMode, onToggleDark }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
              <Wrench className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">Toolify</span>
          </Link>

          <div className="hidden max-w-md flex-1 md:block">
            <SearchBar />
          </div>

          <nav className="hidden items-center gap-5 text-sm font-medium lg:flex">
            <NavLink to="/" className={({ isActive }) => isActive ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600 dark:text-slate-300'}>Home</NavLink>
            <NavLink to="/tools" className={({ isActive }) => isActive ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600 dark:text-slate-300'}>All Tools</NavLink>
            <NavLink to="/about" className={({ isActive }) => isActive ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600 dark:text-slate-300'}>About</NavLink>
            <NavLink to="/contact" className={({ isActive }) => isActive ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600 dark:text-slate-300'}>Contact</NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <InstallAppButton />
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle color theme"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-300"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Category sub-bar on desktop */}
        <div className="hidden items-center gap-1 overflow-x-auto border-t border-slate-100 py-2 lg:flex dark:border-slate-800/80">
          {CATEGORIES.map((c) => (
            <NavLink
              key={c.id}
              to={`/category/${c.slug}`}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`
              }
            >
              {c.name}
            </NavLink>
          ))}
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="mb-4"><SearchBar /></div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 font-medium hover:bg-slate-100 dark:hover:bg-slate-800">Home</Link>
            <Link to="/tools" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 font-medium hover:bg-slate-100 dark:hover:bg-slate-800">All Tools</Link>
            {CATEGORIES.map((c) => (
              <Link key={c.id} to={`/category/${c.slug}`} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                {c.name}
              </Link>
            ))}
            <Link to="/about" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300">About</Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300">Contact</Link>
          </div>
        </div>
      )}
    </header>
  );
}
