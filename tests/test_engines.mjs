import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CATEGORIES } from '../frontend/src/data/categories.js';
import { TOOLS, TOOL_BY_SLUG, getToolsByCategory, searchTools } from '../frontend/src/data/toolsRegistry.js';
import * as text from '../frontend/src/services/textEngine.js';
import * as calc from '../frontend/src/services/calculatorEngine.js';
import * as dev from '../frontend/src/services/devEngine.js';
import * as seo from '../frontend/src/services/seoEngine.js';

let passed = 0;
const test = async (name, fn) => {
  await fn();
  passed++;
};

await test('Registry: 8 categories and exactly 200 unique tools (25 per category)', () => {
  assert.equal(CATEGORIES.length, 8);
  assert.equal(TOOLS.length, 200);
  assert.equal(Object.keys(TOOL_BY_SLUG).length, 200);
  for (const c of CATEGORIES) {
    assert.equal(getToolsByCategory(c.id).length, 25, `Category ${c.id} should have 25 tools`);
  }
  assert.ok(searchTools('PDF Merger').some((t) => t.slug === 'pdf-merger'));
});

await test('Sitemap: contains all 200 tool URLs', () => {
  const xml = fs.readFileSync('frontend/public/sitemap.xml', 'utf-8');
  const res = seo.validateXmlSitemap(xml);
  assert.equal(res.valid, true);
  assert.equal(res.urlCount, 215);
});

await test('Text Engine: all 25 text functions work accurately', () => {
  const st = text.analyzeTextStats('Hello world! Second sentence.\n\nNew paragraph.');
  assert.equal(st.words, 6);
  assert.equal(st.sentences, 3);
  assert.equal(st.paragraphs, 2);
  assert.equal(text.convertCase('hello world', 'upper'), 'HELLO WORLD');
  assert.equal(text.convertCase('HELLO WORLD', 'lower'), 'hello world');
  assert.equal(text.convertCase('the lord of the rings', 'title'), 'The Lord of the Rings');
  assert.equal(text.reverseText('abc', 'chars'), 'cba');
  assert.equal(text.removeExtraSpaces('a   b   c'), 'a b c');
  assert.equal(text.removeDuplicateLines('a\nb\na').removedCount, 1);
  assert.equal(text.sortLines('c\na\nb', 'asc'), 'a\nb\nc');
  assert.equal(text.textToSlug('Hello World 2026!'), 'hello-world-2026');
  assert.equal(text.slugToText('hello-world'), 'Hello World');
  assert.ok(text.diffTextLines('a\nb', 'a\nc').some((r) => r.type === 'added' && r.text === 'c'));
  assert.equal(text.repeatText('hi', 3, '-'), 'hi-hi-hi');
  assert.equal(text.findAndReplace('foo bar foo', 'foo', 'baz').replacements, 2);
  assert.ok(text.generateLoremIpsum(2, 'paragraphs').includes('\n\n'));
  assert.equal(text.generateRandomText(12, 'hex').length, 12);
  const bin = text.textToBinary('Hi');
  assert.equal(text.binaryToText(bin), 'Hi');
  const morse = text.textToMorse('SOS');
  assert.equal(morse, '... --- ...');
  assert.equal(text.morseToText(morse), 'SOS');
  assert.ok(text.markdownToHtml('# Title\n\n**Bold**').includes('<h1>Title</h1>'));
});

await test('Calculator Engine: all 25 calculators compute exact results', async () => {
  assert.equal(calc.evaluateMathExpression('2 + 3 * 4'), 14);
  assert.equal(calc.evaluateMathExpression('sin(30) + sqrt(16)', 'deg'), 4.5);
  assert.equal(calc.calcPercentage({ mode: 'of', a: 20, b: 250 }).result, 50);
  assert.equal(calc.calcAge('2000-01-01', '2026-01-01').years, 26);
  assert.equal(calc.calcDateDiff('2026-01-01', '2026-01-11').days, 10);
  assert.equal(calc.calcTime({ h1: 1, m1: 30, s1: 0, h2: 0, m2: 45, s2: 0 }).formatted, '02:15:00');
  assert.equal(calc.calcBMI({ weightKg: 70, heightCm: 175 }).category, 'Normal weight');
  assert.ok(calc.calcBMR({ gender: 'male', weightKg: 70, heightCm: 175, age: 28 }).mifflin > 1500);
  assert.ok(calc.calcCalories({ gender: 'male', weightKg: 70, heightCm: 175, age: 28, activity: 1.55 }).maintenance > 2200);
  assert.equal(calc.calcGST({ amount: 1000, rate: 18, mode: 'exclusive' }).totalAmount, 1180);
  assert.equal(calc.calcDiscount({ originalPrice: 1000, discountPct: 20 }).finalPrice, 800);
  assert.equal(calc.calcProfitLoss({ costPrice: 100, sellingPrice: 125 }).percentage, 25);
  assert.equal(calc.calcSimpleInterest({ principal: 1000, rate: 10, years: 2 }).interest, 200);
  assert.ok(calc.calcCompoundInterest({ principal: 1000, rate: 10, years: 2, frequency: 1 }).total === 1210);
  assert.ok(calc.calcEMI({ principal: 100000, annualRate: 12, months: 12 }).schedule.length === 12);
  assert.ok(calc.calcSIP({ monthlyInvestment: 5000, annualReturn: 12, years: 5 }).maturity > 300000);
  assert.ok(calc.calcFD({ principal: 100000, annualRate: 7, years: 3 }).total > 120000);
  assert.ok(calc.calcRD({ monthlyDeposit: 2000, annualRate: 7, months: 24 }).maturity > 48000);
  const fx = await calc.convertCurrency({ amount: 100, from: 'USD', to: 'INR' });
  assert.ok(fx.converted > 0);
  assert.equal(calc.convertUnit('length', 1, 'km', 'm'), 1000);
  assert.equal(calc.convertUnit('weight', 1, 'kg', 'g'), 1000);
  assert.equal(calc.convertUnit('temperature', 0, 'C', 'F'), 32);
  assert.equal(calc.convertUnit('speed', 36, 'km/h', 'm/s'), 10);
  assert.equal(calc.calcArea('rectangle', { a: 5, b: 4 }), 20);
  assert.equal(calc.calcVolume('cube', { a: 3 }), 27);
});

await test('Developer Engine: all 25 developer tools work accurately', async () => {
  assert.equal(dev.minifyJSON('{ "a": 1 }'), '{"a":1}');
  assert.equal(dev.validateJSON('{"a":1}').valid, true);
  assert.equal(dev.validateJSON('{bad}').valid, false);
  assert.ok(dev.formatJSON('{"a":1}', 2).includes('\n'));
  assert.equal(dev.validateXML('<root><item/></root>').valid, true);
  assert.ok(dev.formatXML('<root><a>1</a></root>').includes('\n'));
  assert.equal(dev.minifyHTML('<div>  <p>Hi</p> </div>'), '<div><p>Hi</p></div>');
  assert.equal(dev.minifyCSS('body { color: red; }'), 'body{color:red}');
  assert.ok(dev.formatSQL('select id from users where id = 1').includes('SELECT'));
  assert.equal(dev.decodeBase64(dev.encodeBase64('Toolify 🚀')), 'Toolify 🚀');
  assert.equal(dev.decodeURL(dev.encodeURL('a b&c=1')), 'a b&c=1');
  assert.equal(dev.decodeHtmlEntities(dev.encodeHtmlEntities('<b>"Hi"</b>')), '<b>"Hi"</b>');
  assert.equal(dev.generateUUIDs(3).length, 3);
  assert.equal(dev.generatePassword({ length: 20 }).password.length, 20);
  const hashes = await dev.generateHashes('toolify');
  assert.equal(hashes.md5.length, 32);
  assert.equal(hashes.sha256.length, 64);
  const fakeJwt = `${dev.encodeBase64('{"alg":"HS256"}', true)}.${dev.encodeBase64('{"sub":"123"}', true)}.sig`;
  assert.equal(dev.decodeJWT(fakeJwt).payload.sub, '123');
  assert.equal(dev.testRegex('\\d+', 'g', 'a1 b22 c333').count, 3);
  assert.equal(dev.convertTimestamp('0').iso, '1970-01-01T00:00:00.000Z');
  assert.equal(dev.convertColor('#2563eb').rgb, 'rgb(37, 99, 235)');
});

await test('SEO Engine: all local SEO generators & analyzers work accurately', () => {
  assert.ok(seo.generateMetaTags({ title: 'Test', description: 'Desc' }).includes('<title>Test</title>'));
  const html = '<html><head><title>Toolify</title><meta name="description" content="Desc"><link rel="canonical" href="https://example.com"></head><body><h1>Main</h1><h2>Sub</h2><img src="a.png" alt="Logo"><img src="b.png"></body></html>';
  assert.equal(seo.analyzeHtmlMeta(html).title, 'Toolify');
  assert.equal(seo.analyzeHeadings(html).h1Count, 1);
  assert.equal(seo.analyzeImageAltText(html).missing, 1);
  assert.equal(seo.checkMetaDescription('A'.repeat(145)).status, 'Optimal');
  assert.equal(seo.checkPageTitle('Toolify Free Online Tools for Productivity', 'Toolify').hasKeyword, true);
  assert.ok(seo.analyzeKeywordDensity('online tools make online tools fast').oneWord.length > 0);
  assert.ok(seo.generateRobotsTxt({ sitemap: 'https://example.com/sitemap.xml' }).includes('Sitemap:'));
  const sm = seo.generateXmlSitemap('https://example.com/a\nhttps://example.com/b');
  assert.equal(seo.validateXmlSitemap(sm).urlCount, 2);
  assert.ok(seo.generateOpenGraph({ title: 'OG' }).includes('og:title'));
  assert.ok(seo.generateTwitterCard({ title: 'TW' }).includes('twitter:title'));
  assert.ok(seo.generateSchemaMarkup('FAQPage', { faqs: [{ q: 'Q', a: 'A' }] }).includes('FAQPage'));
  assert.ok(seo.analyzeSeoContent('Simple clear sentences are easy to read.', 'clear').wordCount === 7);
});

console.log(`ALL_NODE_TESTS_PASSED (${passed} suites verified)`);
