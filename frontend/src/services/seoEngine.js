const STOP_WORDS = new Set(['the','and','for','that','this','with','you','are','from','have','was','were','your','not','but','can','will','all','any','our','out','about','into','than','then','them','they','their','been','has','had','its','more','also','very','just','what','when','how','why','who']);

export function generateMetaTags({ title = '', description = '', keywords = '', author = '', robots = 'index, follow', canonical = '', ogImage = '' }) {
  const esc = (s) => String(s || '').replace(/"/g, '&quot;');
  const lines = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    keywords ? `<meta name="keywords" content="${esc(keywords)}" />` : '',
    author ? `<meta name="author" content="${esc(author)}" />` : '',
    `<meta name="robots" content="${esc(robots)}" />`,
    `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    canonical ? `<link rel="canonical" href="${esc(canonical)}" />` : '',
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    canonical ? `<meta property="og:url" content="${esc(canonical)}" />` : '',
    ogImage ? `<meta property="og:image" content="${esc(ogImage)}" />` : '',
  ].filter(Boolean);
  return lines.join('\n');
}

export function analyzeHtmlMeta(html = '') {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const getMeta = (attr, val) => {
    const re = new RegExp(`<meta[^>]+${attr}=["']${val}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*${attr}=["']${val}["']`, 'i');
    const m = html.match(re);
    return m ? (m[1] || m[2] || '') : '';
  };
  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
  const title = titleMatch ? titleMatch[1].trim() : '';
  const description = getMeta('name', 'description');
  const robots = getMeta('name', 'robots');
  const viewport = getMeta('name', 'viewport');
  const ogTitle = getMeta('property', 'og:title');
  const ogDesc = getMeta('property', 'og:description');
  const canonical = canonicalMatch ? canonicalMatch[1] : '';
  return { title, titleLength: title.length, description, descriptionLength: description.length, robots, viewport, ogTitle, ogDesc, canonical };
}

export function checkMetaDescription(desc = '') {
  const len = desc.trim().length;
  const estPx = Math.round(len * 6.1);
  const status = len === 0 ? 'Missing' : len < 120 ? 'Too Short (aim for 120–160 chars)' : len <= 160 ? 'Optimal' : 'Too Long (likely truncated in Google SERPs)';
  return { length: len, estimatedPixels: estPx, status };
}

export function checkPageTitle(title = '', keyword = '') {
  const len = title.trim().length;
  const estPx = Math.round(len * 8.6);
  const status = len === 0 ? 'Missing' : len < 30 ? 'Short (aim for 50–60 chars)' : len <= 60 ? 'Optimal' : 'Long (may truncate around 580px)';
  const hasKeyword = keyword ? title.toLowerCase().includes(keyword.toLowerCase()) : null;
  return { length: len, estimatedPixels: estPx, status, hasKeyword };
}

export function analyzeKeywordDensity(text = '', includeStopWords = false) {
  const words = (text.toLowerCase().match(/[a-z0-9]+/g) || []);
  const total = words.length;
  const filtered = includeStopWords ? words : words.filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  const counts = {};
  for (const w of filtered) counts[w] = (counts[w] || 0) + 1;
  const oneWord = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([keyword, count]) => ({ keyword, count, density: total ? Number(((count / total) * 100).toFixed(2)) : 0 }));
  const biCounts = {};
  for (let i = 0; i < words.length - 1; i++) {
    const bg = `${words[i]} ${words[i + 1]}`;
    if (!STOP_WORDS.has(words[i]) || !STOP_WORDS.has(words[i + 1])) biCounts[bg] = (biCounts[bg] || 0) + 1;
  }
  const twoWord = Object.entries(biCounts)
    .filter(([, c]) => c > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([keyword, count]) => ({ keyword, count, density: total ? Number(((count / total) * 100).toFixed(2)) : 0 }));
  return { totalWords: total, uniqueWords: new Set(words).size, oneWord, twoWord };
}

export function generateRobotsTxt({ userAgent = '*', allow = ['/'], disallow = ['/admin/'], sitemap = '', crawlDelay = '' }) {
  const lines = [`User-agent: ${userAgent || '*'}`];
  (allow || []).filter(Boolean).forEach((p) => lines.push(`Allow: ${p}`));
  (disallow || []).filter(Boolean).forEach((p) => lines.push(`Disallow: ${p}`));
  if (crawlDelay) lines.push(`Crawl-delay: ${crawlDelay}`);
  if (sitemap) lines.push('', `Sitemap: ${sitemap}`);
  return lines.join('\n');
}

export function generateXmlSitemap(urlsText = '', changefreq = 'weekly', priority = '0.8') {
  const urls = urlsText.split(/\r?\n/).map((u) => u.trim()).filter((u) => /^https?:\/\//i.test(u));
  if (!urls.length) throw new Error('Enter at least one valid http:// or https:// URL.');
  const today = new Date().toISOString().slice(0, 10);
  const items = urls.map((u) => `  <url>\n    <loc>${u.replace(/&/g, '&amp;')}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>`;
}

export function validateXmlSitemap(xml = '') {
  const issues = [];
  if (!xml.includes('<urlset')) issues.push('Missing <urlset> root element.');
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/gi)].map((m) => m[1].trim());
  if (!locs.length) issues.push('No <loc> URLs found in sitemap.');
  const invalidUrls = locs.filter((u) => !/^https?:\/\//i.test(u));
  if (invalidUrls.length) issues.push(`${invalidUrls.length} URL(s) missing http/https protocol.`);
  return { valid: issues.length === 0, urlCount: locs.length, issues };
}

export function generateOpenGraph({ title = '', description = '', url = '', image = '', type = 'website', siteName = '' }) {
  return [
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    url ? `<meta property="og:url" content="${url}" />` : '',
    image ? `<meta property="og:image" content="${image}" />` : '',
    siteName ? `<meta property="og:site_name" content="${siteName}" />` : '',
  ].filter(Boolean).join('\n');
}

export function generateTwitterCard({ card = 'summary_large_image', title = '', description = '', image = '', site = '' }) {
  return [
    `<meta name="twitter:card" content="${card}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    image ? `<meta name="twitter:image" content="${image}" />` : '',
    site ? `<meta name="twitter:site" content="${site}" />` : '',
  ].filter(Boolean).join('\n');
}

export function analyzeHeadings(html = '') {
  const headings = [...html.matchAll(/<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => ({
    tag: m[1].toUpperCase(),
    level: Number(m[1][1]),
    text: m[2].replace(/<[^>]+>/g, '').trim(),
  }));
  const issues = [];
  const h1Count = headings.filter((h) => h.level === 1).length;
  if (h1Count === 0) issues.push('Missing H1 heading.');
  if (h1Count > 1) issues.push(`Multiple H1 headings detected (${h1Count}). Prefer a single H1.`);
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level - headings[i - 1].level > 1) {
      issues.push(`Skipped heading level: ${headings[i - 1].tag} -> ${headings[i].tag}`);
    }
  }
  return { headings, h1Count, issues };
}

export function analyzeImageAltText(html = '') {
  const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)].map((m, idx) => {
    const attrs = m[1];
    const src = (attrs.match(/src=["']([^"']*)["']/i) || [])[1] || '(no src)';
    const altMatch = attrs.match(/alt=["']([^"']*)["']/i);
    const alt = altMatch ? altMatch[1] : null;
    const status = alt === null ? 'Missing alt attribute' : alt.trim() === '' ? 'Empty alt (decorative)' : alt.length > 125 ? 'Too long (>125 chars)' : 'Good';
    return { index: idx + 1, src, alt: alt ?? '', status };
  });
  return { total: imgs.length, missing: imgs.filter((i) => i.status === 'Missing alt attribute').length, images: imgs };
}

export function generateSchemaMarkup(type = 'Article', fields = {}) {
  const base = { '@context': 'https://schema.org', '@type': type };
  if (type === 'FAQPage') {
    const items = (fields.faqs || []).filter((f) => f.q && f.a).map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    }));
    return JSON.stringify({ ...base, mainEntity: items }, null, 2);
  }
  if (type === 'LocalBusiness') {
    return JSON.stringify({
      ...base,
      name: fields.name || '',
      url: fields.url || '',
      telephone: fields.phone || '',
      address: {
        '@type': 'PostalAddress',
        streetAddress: fields.street || '',
        addressLocality: fields.city || '',
        addressCountry: fields.country || '',
      },
      openingHours: fields.hours || 'Mo-Fr 09:00-18:00',
    }, null, 2);
  }
  return JSON.stringify({ ...base, ...fields }, null, 2);
}

export function analyzeSeoContent(text = '', focusKeyword = '') {
  const words = (text.match(/[a-zA-Z0-9']+/g) || []);
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const countSyllables = (w) => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]{1,2}/g) || []).length);
  const syllables = words.reduce((a, w) => a + countSyllables(w), 0);
  const flesch = words.length && sentences.length
    ? Number((206.835 - 1.015 * (words.length / sentences.length) - 84.6 * (syllables / words.length)).toFixed(1))
    : 0;
  const kwCount = focusKeyword ? (text.toLowerCase().match(new RegExp(focusKeyword.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length : 0;
  const kwDensity = words.length && focusKeyword ? Number(((kwCount / words.length) * 100).toFixed(2)) : 0;
  return {
    wordCount: words.length,
    sentenceCount: sentences.length,
    fleschReadingEase: flesch,
    readabilityLevel: flesch >= 70 ? 'Easy to read' : flesch >= 50 ? 'Standard' : 'Complex / Academic',
    keywordCount: kwCount,
    keywordDensity: kwDensity,
  };
}
