import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

export default function Layout({ darkMode, onToggleDark, children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar darkMode={darkMode} onToggleDark={onToggleDark} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}
