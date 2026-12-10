import React, { useState } from 'react';
import { Copy, RotateCcw, Globe, AlertCircle } from 'lucide-react';
import * as seo from '../../services/seoEngine';
import * as dev from '../../services/devEngine';
import * as textEngine from '../../services/textEngine';
import { apiJson } from '../../services/apiClient';

export default function SeoToolUI({ tool }) {
  const [title, setTitle] = useState('Toolify — 200+ Free Online Tools');
  const [desc, setDesc] = useState('Process PDF, image, video, audio, text, and developer tasks directly in your browser.');
  const [url, setUrl] = useState('https://example.com/tool');
  const [image, setImage] = useState('https://example.com/og-image.png');
  const [keyword, setKeyword] = useState('online tools');
  const [textInput, setTextInput] = useState('');
  const [output, setOutput] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isBackendCapable = ['metaAnalyzer', 'canonicalCheck', 'brokenLinks', 'redirectCheck'].includes(tool.action);

  const run = async () => {
    setError('');
    setOutput('');
    setData(null);
    try {
      switch (tool.action) {
        case 'metaGenerator': setOutput(seo.generateMetaTags({ title, description: desc, canonical: url, ogImage: image, keywords: keyword })); break;
        case 'metaAnalyzer': setData(seo.analyzeHtmlMeta(textInput)); break;
        case 'metaDescCheck': setData(seo.checkMetaDescription(desc)); break;
        case 'pageTitleCheck': setData(seo.checkPageTitle(title, keyword)); break;
        case 'keywordDensity': setData(seo.analyzeKeywordDensity(textInput, false)); break;
        case 'wordDensity': setData(seo.analyzeKeywordDensity(textInput, true)); break;
        case 'robotsGenerator': setOutput(seo.generateRobotsTxt({ sitemap: `${url.replace(/\/$/, '')}/sitemap.xml` })); break;
        case 'sitemapGenerator': setOutput(seo.generateXmlSitemap(textInput || url)); break;
        case 'sitemapValidator': setData(seo.validateXmlSitemap(textInput)); break;
        case 'slugGenerator': setOutput(textEngine.textToSlug(title)); break;
        case 'serpPreview': setData({ titleCheck: seo.checkPageTitle(title), descCheck: seo.checkMetaDescription(desc) }); break;
        case 'ogGenerator': setOutput(seo.generateOpenGraph({ title, description: desc, url, image })); break;
        case 'twitterCard': setOutput(seo.generateTwitterCard({ title, description: desc, image })); break;
        case 'canonicalCheck': {
          const m = seo.analyzeHtmlMeta(textInput);
          setData({ canonical: m.canonical || 'No canonical <link rel="canonical"> found in HTML.' });
          break;
        }
        case 'headerAnalyzer':
        case 'headingStructure': setData(seo.analyzeHeadings(textInput)); break;
        case 'altTextCheck': setData(seo.analyzeImageAltText(textInput)); break;
        case 'seoUrlEncode': setOutput(dev.encodeURL(url, false)); break;
        case 'seoUrlDecode': setOutput(dev.decodeURL(url)); break;
        case 'schemaGenerator': setOutput(seo.generateSchemaMarkup('Article', { headline: title, description: desc, url })); break;
        case 'faqSchema': setOutput(seo.generateSchemaMarkup('FAQPage', { faqs: [{ q: title, a: desc }] })); break;
        case 'localBusinessSchema': setOutput(seo.generateSchemaMarkup('LocalBusiness', { name: title, url, phone: '+1-555-0100', city: 'New Delhi', country: 'IN' })); break;
        case 'contentAnalyzer': setData(seo.analyzeSeoContent(textInput, keyword)); break;
        case 'brokenLinks':
        case 'redirectCheck': {
          setLoading(true);
          const endpoint = tool.action === 'brokenLinks' ? '/api/seo/check-links' : '/api/seo/check-redirect';
          const res = await apiJson(endpoint, { url });
          setData(res);
          break;
        }
        default: break;
      }
    } catch (e) {
      setError(e.message || 'SEO analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveHtml = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await apiJson('/api/seo/fetch', { url });
      setTextInput(res.html || '');
      setData(seo.analyzeHtmlMeta(res.html || ''));
    } catch (e) {
      setError(`${e.message}. Start the optional Python backend (backend/app.py) for live cross-origin URL fetching, or paste the page HTML source below.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {isBackendCapable && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Browser CORS Transparency:</strong> Browsers block direct cross-origin requests to external websites. Live URL fetching routes through Toolify&apos;s optional Python backend (<code>backend/app.py</code>). When offline, paste HTML source directly—Toolify never simulates a website audit.
          </div>
        </div>
      )}

      {['metaGenerator', 'metaDescCheck', 'pageTitleCheck', 'serpPreview', 'ogGenerator', 'twitterCard', 'slugGenerator', 'schemaGenerator', 'faqSchema', 'localBusinessSchema', 'robotsGenerator', 'seoUrlEncode', 'seoUrlDecode', 'brokenLinks', 'redirectCheck', 'metaAnalyzer', 'canonicalCheck'].includes(tool.action) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="mb-1 block text-xs font-medium text-slate-600">{tool.action === 'faqSchema' ? 'Question' : 'Title / Name'}</label><input value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" /></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Target URL</label><input value={url} onChange={(e) => setUrl(e.target.value)} className="input-field" /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-xs font-medium text-slate-600">{tool.action === 'faqSchema' ? 'Answer' : 'Meta Description'}</label><textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} className="input-field" /></div>
          {['metaGenerator', 'ogGenerator', 'twitterCard'].includes(tool.action) && (
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Social Image URL</label><input value={image} onChange={(e) => setImage(e.target.value)} className="input-field" /></div>
          )}
          {['metaGenerator', 'pageTitleCheck', 'contentAnalyzer'].includes(tool.action) && (
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Focus Keyword</label><input value={keyword} onChange={(e) => setKeyword(e.target.value)} className="input-field" /></div>
          )}
        </div>
      )}

      {['metaAnalyzer', 'keywordDensity', 'wordDensity', 'sitemapGenerator', 'sitemapValidator', 'canonicalCheck', 'headerAnalyzer', 'headingStructure', 'altTextCheck', 'contentAnalyzer'].includes(tool.action) && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            {tool.action === 'sitemapGenerator' ? 'URLs (one per line)' : 'HTML Source / Content / XML'}
          </label>
          <textarea rows={7} value={textInput} onChange={(e) => setTextInput(e.target.value)} className="input-field font-mono text-sm" placeholder="Paste HTML source, XML sitemap, URLs, or article copy..." />
        </div>
      )}

      {tool.action === 'serpPreview' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">{url}</div>
          <div className="mt-1 truncate text-xl font-medium text-blue-700 dark:text-blue-400">{title || 'Page Title Preview'}</div>
          <div className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{desc || 'Meta description preview appears here...'}</div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={run} disabled={loading} className="btn-primary">{loading ? 'Analyzing...' : 'Run SEO Tool'}</button>
        {['metaAnalyzer', 'canonicalCheck'].includes(tool.action) && (
          <button type="button" onClick={fetchLiveHtml} disabled={loading} className="btn-secondary"><Globe className="h-4 w-4" /> Fetch Live URL via Backend</button>
        )}
        <button type="button" onClick={() => { setOutput(''); setData(null); setError(''); }} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {output && (
        <div className="space-y-2">
          <div className="flex justify-end">
            <button type="button" onClick={() => navigator.clipboard?.writeText(output)} className="btn-secondary py-1.5 text-xs"><Copy className="h-3.5 w-3.5" /> Copy Output</button>
          </div>
          <textarea rows={8} readOnly value={output} className="input-field bg-slate-50 font-mono text-xs dark:bg-slate-950" />
        </div>
      )}

      {data && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <pre className="overflow-auto font-mono text-xs text-slate-800 dark:text-slate-200">{JSON.stringify(data, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
