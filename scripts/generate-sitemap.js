#!/usr/bin/env node
/* Regenerate sitemap.xml from the real page inventory + content-data.json.
 * Article lastmod is the article's own publishedDate (truthful, not "today").
 * Page lastmod is the date passed as argv[2] or today (UTC) — pass the date
 * the pages actually changed. Run: node scripts/generate-sitemap.js 2026-12-21
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const origin = 'https://mindweave.store';
const pageDate = process.argv[2] || new Date().toISOString().slice(0, 10);
const data = JSON.parse(fs.readFileSync(path.join(root, 'content-data.json'), 'utf8'));

const pages = [
  ['/', 'weekly', '1.0'],
  ['/store.html', 'daily', '0.9'],
  ['/library.html', 'weekly', '0.8'],
  ['/prompt-lab.html', 'weekly', '0.8'],
  ['/ai-tools-finder.html', 'weekly', '0.8'],
  ['/creators.html', 'weekly', '0.8'],
  ['/blog.html', 'daily', '0.8'],
  ['/free-starter.html', 'weekly', '0.8'],
  ['/campaign-free-prompts.html', 'weekly', '0.7'],
  ['/about.html', 'monthly', '0.6'],
  ['/contact.html', 'monthly', '0.6'],
  ['/faq.html', 'monthly', '0.6'],
  ['/privacy.html', 'yearly', '0.4'],
  ['/terms.html', 'yearly', '0.4'],
  ['/campaign-assets/welcome-ar.html', 'weekly', '0.7'],
  ['/campaign-assets/welcome-en.html', 'weekly', '0.7'],
];

const urls = pages.map(([loc, freq, pri]) => ({ loc: origin + loc, lastmod: pageDate, freq, pri }));
for (const product of data.products || []) {
  urls.push({ loc: `${origin}/product.html?id=${product.id}`, lastmod: pageDate, freq: 'weekly', pri: '0.8' });
}
for (const post of data.blog || []) {
  urls.push({
    loc: `${origin}/article.html?id=ai-${post.id}`,
    lastmod: post.publishedDate || pageDate,
    freq: 'monthly',
    pri: '0.7',
  });
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(
    (u) =>
      `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.pri}</priority>\n  </url>`
  ),
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(path.join(root, 'sitemap.xml'), xml);
console.log(`sitemap.xml: ${urls.length} URLs`);
