import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES } from '../frontend/src/data/categories.js';
import { TOOLS } from '../frontend/src/data/toolsRegistry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteUrl = (process.env.VITE_SITE_URL || 'https://toolify.example.com').replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);

const staticPaths = ['/', '/tools', '/about', '/contact', '/privacy-policy', '/terms', '/disclaimer'];
const urls = [
  ...staticPaths.map((p) => ({ loc: `${siteUrl}${p}`, priority: p === '/' ? '1.0' : '0.7', changefreq: 'weekly' })),
  ...CATEGORIES.map((c) => ({ loc: `${siteUrl}/category/${c.slug}`, priority: '0.9', changefreq: 'weekly' })),
  ...TOOLS.map((t) => ({ loc: `${siteUrl}/tool/${t.slug}`, priority: '0.8', changefreq: 'monthly' })),
];

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`),
  '</urlset>',
  '',
].join('\n');

const outPath = path.resolve(__dirname, '../frontend/public/sitemap.xml');
fs.writeFileSync(outPath, xml, 'utf-8');
console.log(`Generated sitemap.xml with ${urls.length} URLs at ${outPath}`);
