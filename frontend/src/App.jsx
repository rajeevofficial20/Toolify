import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import { useToolStorage } from './hooks/useToolStorage';
import HomePage from './pages/HomePage';
import AllToolsPage from './pages/AllToolsPage';
import CategoryPage from './pages/CategoryPage';
import ToolPage from './pages/ToolPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsPage from './pages/TermsPage';
import DisclaimerPage from './pages/DisclaimerPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  const { favorites, recent, darkMode, setDarkMode, toggleFavorite, recordRecent } = useToolStorage();

  return (
    <Layout darkMode={darkMode} onToggleDark={() => setDarkMode((d) => !d)}>
      <Routes>
        <Route path="/" element={<HomePage favorites={favorites} recent={recent} onToggleFavorite={toggleFavorite} />} />
        <Route path="/tools" element={<AllToolsPage favorites={favorites} onToggleFavorite={toggleFavorite} />} />
        <Route path="/category/:categorySlug" element={<CategoryPage favorites={favorites} onToggleFavorite={toggleFavorite} />} />
        <Route path="/tool/:toolSlug" element={<ToolPage favorites={favorites} onToggleFavorite={toggleFavorite} onRecordRecent={recordRecent} />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/disclaimer" element={<DisclaimerPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
