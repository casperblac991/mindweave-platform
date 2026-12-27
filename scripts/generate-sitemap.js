#!/usr/bin/env node
/* Regenerate sitemap.xml from the real page inventory + content-data.json.
 * International visibility, truthfully: a ?lang= variant is listed (with
 * xhtml hreflang alternates) ONLY where real translated content exists.
 *  - Static pages: per PAGE_LANGS below (creators/about/privacy/terms/
 *    free-starter/campaign are Arabic-only: body not translated).
 *  - Articles: languages of the article BODY (most have ar/en only; the
 *    ES/FR title/excerpt alone is not claimed).
 *  - Products: ar/en/es/fr (name/description/benefits/sample translated).
 * Canonical URL form matches what Cloudflare serves without a redirect:
 * clean paths for static pages (/store, not /store.html which 307s),
 * .html?id= for article/product (Worker routes).
 * Article lastmod is the article's own publishedDate (truthful).
 * Page lastmod is argv[2] or today (UTC).
 * Run: node scripts/generate-sitemap.js 2026-12-22
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const origin = 'https://mindweave.store';
const pageDate = process.argv[2] || new Date().toISOString().slice(0, 10);
const data = JSON.parse(fs.readFileSync(path.join(root, 'content-data.json'), 'utf8'));

/* [clean path, changefreq, priority, claimed languages] */
const pages = [
  ['/', 'weekly', '1.0', ['ar', 'en', 'es', 'fr']],
  ['/store', 'daily', '0.9', ['ar', 'en', 'es']],
  ['/library', 'weekly', '0.8', ['ar', 'en', 'es']],
  ['/prompt-lab', 'weekly', '0.8', ['ar', 'en', 'es']],
  ['/ai-tools-finder', 'weekly', '0.8', ['ar', 'en']],
  ['/creators', 'weekly', '0.8', ['ar']],
  ['/blog', 'daily', '0.8', ['ar', 'en', 'es', 'fr']],
  ['/free-starter', 'weekly', '0.8', ['ar']],
  ['/free-arabic-prompts', 'weekly', '0.8', ['ar']],
  ['/ai-roi-calculator', 'weekly', '0.8', ['ar', 'en', 'es', 'fr']],
  ['/campaign-free-prompts', 'weekly', '0.7', ['ar']],
  ['/about', 'monthly', '0.6', ['ar']],
  ['/contact', 'monthly', '0.6', ['ar', 'en', 'es']],
  ['/faq', 'monthly', '0.6', ['ar', 'en', 'es']],
  ['/privacy', 'yearly', '0.4', ['ar', 'en', 'es']],
  ['/terms', 'yearly', '0.4', ['ar']],
];

const esc = (s) => s.replace(/&/g, '&amp;');
const langUrl = (base, lang) =>
  lang === 'ar' ? base : base + (base.includes('?') ? '&' : '?') + 'lang=' + lang;

/* One entry per claimed language variant, each carrying the full
 * alternate set (including itself and x-default) per Google's
 * sitemap hreflang guidelines. */
const entries = [];
function addVariants(base, langs, lastmod, freq, pri, urlForLang) {
  const make = urlForLang || ((lang) => langUrl(base, lang));
  for (const lang of langs) {
    entries.push({ loc: make(lang), langs, make, lastmod, freq, pri });
  }
}
for (const [p, freq, pri, langs] of pages) {
  addVariants(origin + p, langs, pageDate, freq, pri);
}
/* Welcome pages are separate real AR/EN documents. */
addVariants(null, ['ar', 'en'], pageDate, 'weekly', '0.7',
  (lang) => origin + '/campaign-assets/welcome-' + lang);
for (const product of data.products || []) {
  const langs = ['ar', 'en', 'es', 'fr'].filter(
    (l) => product.name && typeof product.name === 'object' && product.name[l]);
  addVariants(`${origin}/product.html?id=${product.id}`,
    langs.length ? langs : ['ar'], pageDate, 'weekly', '0.8');
}
for (const post of data.blog || []) {
  const langs = ['ar', 'en', 'es', 'fr'].filter(
    (l) => post.content && typeof post.content === 'object' && post.content[l]);
  addVariants(`${origin}/article.html?id=ai-${post.id}`,
    langs.length ? langs : ['ar'], post.updatedDate || post.publishedDate || pageDate, 'monthly', '0.7');
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
  '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...entries.map((e) => {
    const alts = e.langs.length > 1
      ? e.langs.map((l) =>
          `    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(e.make(l))}"/>`)
        .concat([`    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(e.make('ar'))}"/>`])
      : [];
    return [
      '  <url>',
      `    <loc>${esc(e.loc)}</loc>`,
      ...alts,
      `    <lastmod>${e.lastmod}</lastmod>`,
      `    <changefreq>${e.freq}</changefreq>`,
      `    <priority>${e.pri}</priority>`,
      '  </url>',
    ].join('\n');
  }),
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(path.join(root, 'sitemap.xml'), xml);
console.log(`sitemap.xml: ${entries.length} URLs`);
