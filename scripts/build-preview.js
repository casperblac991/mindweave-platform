#!/usr/bin/env node
/* Build the Cloudflare preview static bundle into dist/.
 *
 * Why this exists: the Cloudflare dashboard build command used to copy only
 * root *.html/*.css/*.js/*.json + assets/, so sitemap.xml, robots.txt,
 * downloads/ (PDF/TXT library files), campaign-assets/ and
 * scripts/cpagrip-offers.* returned 404 on the preview while working in
 * production. Point the dashboard Build command at:
 *   node scripts/build-preview.js
 * Deploy command stays:
 *   npx wrangler deploy --name mindweave-platform-preview --assets ./dist --compatibility-date 2025-01-01
 * No DNS or custom-domain change is involved.
 *
 * Server/private files are never copied: worker.js, server.js, package*.json,
 * config.json, *.md, *.sql, *.py, migrations/, reports/, .env* and the
 * non-public scripts stay out of the bundle.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');

const ROOT_FILES = /\.(html|css|js|json|xml|txt)$/i;
const ROOT_EXCLUDE = new Set([
  'worker.js',
  'server.js',
  'package.json',
  'package-lock.json',
  'config.json',
  'requirements.txt',
]);
const DIRS = ['assets', 'downloads', 'campaign-assets'];
const EXTRA_FILES = ['scripts/cpagrip-offers.js', 'scripts/cpagrip-offers.css'];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

let copied = 0;
function copyFile(src, rel) {
  const dest = path.join(dist, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  copied += 1;
}

for (const name of fs.readdirSync(root)) {
  const src = path.join(root, name);
  if (!fs.statSync(src).isFile()) continue;
  if (name.startsWith('.')) continue;
  if (!ROOT_FILES.test(name) || ROOT_EXCLUDE.has(name)) continue;
  copyFile(src, name);
}

for (const dir of DIRS) {
  const srcDir = path.join(root, dir);
  if (!fs.existsSync(srcDir)) continue;
  const walk = (current, rel) => {
    for (const name of fs.readdirSync(current)) {
      const src = path.join(current, name);
      const relPath = path.join(rel, name);
      if (fs.statSync(src).isDirectory()) walk(src, relPath);
      else copyFile(src, relPath);
    }
  };
  walk(srcDir, dir);
}

for (const rel of EXTRA_FILES) {
  const src = path.join(root, rel);
  if (fs.existsSync(src)) copyFile(src, rel);
}


/* QA3 2026-12-21: /favicon.ico must be a direct 200 (browsers and crawlers
 * request it by name) and article/product titles must exist server-side.
 * The .ico is generated from the existing PNG icon (browsers accept the PNG
 * payload), and mw-meta.json carries per-article/product titles+descriptions
 * extracted from content-data.json for worker.js to inject into the HTML.
 * Regenerating both here means new articles/products are covered by the
 * next build with no manual list to maintain. */
const faviconSrc = path.join(root, 'assets', 'favicon.png');
if (fs.existsSync(faviconSrc)) {
  copyFile(faviconSrc, 'favicon.ico');
} else {
  console.error('build-preview: assets/favicon.png missing, cannot make favicon.ico');
  process.exit(1);
}
try {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'content-data.json'), 'utf8'));
  const clip = (v) => {
    const out = {};
    for (const lang of ['ar', 'en', 'es', 'fr']) {
      const s = v && typeof v === 'object' ? v[lang] : (lang === 'ar' ? v : '');
      if (s) out[lang] = String(s).trim().slice(0, 300);
    }
    return out;
  };
  const meta = { articles: {}, products: {} };
  for (const post of data.blog || []) {
    const bodyLangs = ['ar', 'en', 'es', 'fr'].filter(
      (lang) => post.content && typeof post.content === 'object' && post.content[lang]);
    const entry = { title: clip(post.title), desc: clip(post.excerpt), langs: bodyLangs.length ? bodyLangs : ['ar', 'en'] };
    meta.articles['ai-' + post.id] = entry;
  }
  for (const product of data.products || []) {
    meta.products[String(product.id)] = {
      title: clip(product.name), desc: clip(product.description),
      category: clip(product.category), image: product.image || '',
      langs: ['ar', 'en', 'es', 'fr'].filter(
        (lang) => product.name && typeof product.name === 'object' && product.name[lang]),
    };
  }
  fs.writeFileSync(path.join(dist, 'mw-meta.json'), JSON.stringify(meta));
  copied += 1;
  console.log(`build-preview: mw-meta.json articles=${(data.blog || []).length} products=${(data.products || []).length}`);
} catch (err) {
  console.error('build-preview: mw-meta.json generation failed:', err.message);
  process.exit(1);
}

const required = [
  'index.html',
  'sitemap.xml',
  'robots.txt',
  '404.html',
  'content-data.json',
  'favicon.ico',
  'mw-meta.json',
  'downloads/chatgpt-beginner-guide.pdf',
  'downloads/chatgpt-beginner-guide.txt',
  'campaign-assets/welcome-ar.html',
  'scripts/cpagrip-offers.js',
];
const missing = required.filter((rel) => !fs.existsSync(path.join(dist, rel)));
if (missing.length) {
  console.error('build-preview: missing required files:', missing.join(', '));
  process.exit(1);
}
for (const rel of ['worker.js', 'server.js', 'package.json', 'config.json']) {
  if (fs.existsSync(path.join(dist, rel))) {
    console.error('build-preview: private file leaked into dist:', rel);
    process.exit(1);
  }
}
console.log(`build-preview: copied ${copied} files to dist/`);
