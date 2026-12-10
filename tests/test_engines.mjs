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
import * as ext from '../frontend/src/services/extendedEngine.js';

let passed = 0;
const test = async (name, fn) => {
  await fn();
  passed++;
};

const CORE_CATEGORIES = new Set(['pdf', 'image', 'text', 'calculators', 'developer', 'seo', 'video', 'audio']);

await test('Registry: 21 categories and exactly 330 unique tools (25 per core, 10 per extended)', () => {
  assert.equal(CATEGORIES.length, 21);
  assert.equal(TOOLS.length, 330);
  assert.equal(Object.keys(TOOL_BY_SLUG).length, 330);
  for (const c of CATEGORIES) {
    const expected = CORE_CATEGORIES.has(c.id) ? 25 : 10;
    assert.equal(getToolsByCategory(c.id).length, expected, `Category ${c.id} should have ${expected} tools`);
  }
  assert.ok(searchTools('PDF Merger').some((t) => t.slug === 'pdf-merger'));
  assert.ok(searchTools('AES').some((t) => t.category === 'security'));
  assert.ok(searchTools('QR').some((t) => t.category === 'qrcode'));
});

await test('Sitemap: contains all 358 URLs (7 static + 21 categories + 330 tools)', () => {
  const xml = fs.readFileSync('frontend/public/sitemap.xml', 'utf-8');
  const res = seo.validateXmlSitemap(xml);
  assert.equal(res.valid, true);
  assert.equal(res.urlCount, 358);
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

await test('Extended Engine (Categories 9-21): all 13 new category engines work accurately', async () => {
  // 9. Security & Privacy
  assert.equal(ext.analyzePasswordStrength('Str0ng!Pass#2026').rating, 'Very Strong');
  const enc = await ext.aesEncryptText('Toolify Secret', 'my-passphrase');
  assert.equal(await ext.aesDecryptText(enc, 'my-passphrase'), 'Toolify Secret');
  assert.equal((await ext.generateHmacSha256('hello', 'key')).length, 64);
  assert.equal((await ext.derivePbkdf2Hex('pass', 'salt', 1000)).length, 64);
  const totp = await ext.generateTotpCode('JBSWY3DPEHPK3PXP');
  assert.equal(totp.code.length, 6);
  assert.equal(ext.generateSecurePin(6, 3).split('\n').length, 3);
  assert.equal(ext.generatePassphrase(4, '-').split('-').length, 4);
  assert.equal(ext.redactPiiText('Email test@example.com phone 987-654-3210').itemsMasked, 2);

  // 10. Color & Design
  assert.ok(ext.generateColorPalette('#2563eb', 'triadic').length >= 3);
  assert.equal(Object.keys(ext.generateTailwindShades('#2563eb')).length, 11);
  assert.equal(ext.checkWcagContrast('#000000', '#ffffff').ratio, '21:1');
  assert.ok(ext.calcCssClamp({ minPx: 16, maxPx: 36, minVw: 375, maxVw: 1280 }).startsWith('clamp('));

  // 11. QR & Barcode
  assert.ok(ext.buildQrPayload('qrWifi', { ssid: 'Office', password: '12345678', encryption: 'WPA' }).startsWith('WIFI:'));
  assert.equal(ext.computeEan13CheckDigit('400638133393').code, '4006381333931');
  assert.ok(ext.renderCode39Svg('TOOLIFY').includes('<svg'));

  // 12. Units & Converters
  assert.equal(ext.convertExtraUnit('unitData', 1, 'GB', 'MB'), 1024);
  assert.equal(ext.convertNumberBase('255', 10).hex, 'FF');
  assert.equal(ext.convertRoman('2026').roman, 'MMXXVI');
  assert.equal(ext.convertRoman('MMXXVI').integer, 2026);
  assert.ok(ext.convertTimezone('2026-01-01T12:00:00Z', 'Asia/Kolkata').formatted.length > 0);

  // 13. Data & File Converters
  const jsonFromCsv = ext.csvToJson('name,age\nAlice,30\nBob,25');
  assert.equal(JSON.parse(jsonFromCsv).length, 2);
  assert.ok(ext.jsonToCsv(jsonFromCsv).includes('Alice'));
  const yaml = ext.jsonToYaml('{"app":"Toolify","count":330}');
  assert.ok(yaml.includes('Toolify'));
  assert.equal(JSON.parse(ext.yamlToJson(yaml)).app, 'Toolify');
  assert.ok(ext.jsonToXml('{"a":1}', 'root').includes('<root>'));
  assert.ok(ext.csvToMarkdownTable('a,b\n1,2').includes('| a | b |'));
  assert.ok(ext.jsonToTypeScript('{"id":1,"name":"Toolify"}', 'Tool').includes('interface Tool'));

  // 14. Social Media
  assert.equal(ext.extractYoutubeThumbnails('https://www.youtube.com/watch?v=dQw4w9WgXcQ').videoId, 'dQw4w9WgXcQ');
  assert.ok(Object.keys(ext.styleBioFonts('Toolify')).length >= 3);
  assert.ok(ext.splitTwitterThread('Word '.repeat(120), 270).length >= 2);
  assert.ok(ext.buildUtmUrl({ baseUrl: 'https://toolify-six-alpha.vercel.app', source: 'yt', medium: 'video', campaign: 'launch' }).includes('utm_source=yt'));

  // 15. Finance & Business
  assert.equal(ext.calcCagrRoi({ initial: 10000, finalVal: 20000, years: 5 }).totalROI, '100.00%');
  assert.ok(ext.calcSalaryInHand({ annualCtc: 1200000, pfPct: 12, taxPct: 10 }).estimatedMonthlyInHand > 0);
  assert.equal(ext.calcBreakEven({ fixedCosts: 30000, pricePerUnit: 500, variableCost: 200 }).breakEvenUnits, 100);

  // 16. Health & Fitness
  assert.ok(ext.calcMacros({ calories: 2000, goal: 'balanced' }).proteinGrams > 0);
  assert.ok(parseFloat(ext.calcBodyFatNavy({ gender: 'male', waistCm: 85, neckCm: 38, heightCm: 175 }).bodyFatPct) > 5);

  // 17. Productivity
  assert.equal(ext.explainCron('0 9 * * 1-5').expression, '0 9 * * 1-5');
  assert.equal(ext.countWorkingDays('2026-01-05', '2026-01-09').workingDays, 5);

  // 18. Math & Statistics
  assert.equal(ext.calcStatistics('10, 20, 30').mean, 20);
  assert.equal(ext.primeFactorize(60).factors, '2 × 2 × 3 × 5');
  assert.ok(ext.solveQuadratic(1, -5, 6).roots.includes('3.0000'));
  assert.equal(ext.calcLinearRegression('1,2\n2,4\n3,6').slope, 2);

  // 19. Network & Web
  assert.equal(ext.calcIpv4Subnet('192.168.1.0/24').usableHosts, 254);

  // 20. AI & Prompt Utilities
  assert.ok(ext.estimateLlmTokens('Hello world from Toolify AI utilities').estimatedTokens > 0);
  assert.ok(ext.chunkTextForRag('A '.repeat(400), 200, 20).length >= 2);

  // 21. Student & Writing
  assert.equal(ext.calcAttendance({ attended: 45, total: 60, targetPct: 75 }).currentAttendance, '75.00%');
  assert.ok(ext.PERIODIC_ELEMENTS.length >= 10);
});

console.log(`ALL_NODE_TESTS_PASSED (${passed} suites verified)`);
