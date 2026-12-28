/* MindWeave unified article template enhancer (2026-12-21).
   Applies ONE template to every article rendered by article.html
   (ai-* from content-data.json and legacy numeric ids) and to blog.html cards.
   Truthful metadata only: a publication time is shown only when the data
   actually contains one (publishedAt with a time part); date-only articles
   show the date only. Nothing is deleted; duplicate legacy articles are
   canonicalised to their ai-* twin, invalid ids get noindex. */
(function () {
  'use strict';
  var ORIGIN = 'https://mindweave.store';
  var FALLBACK_IMAGE = 'assets/og-image.png';
  var AR_MONTHS = { 'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'أغسطس': 8, 'اغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12 };
  var L = {
    ar: { toc: 'محتويات المقال', read: 'دقائق قراءة', published: 'نُشر في', by: 'بقلم', source: 'المصدر', sourceName: 'مدونة MindWeave', team: 'فريق MindWeave', whatsapp: 'واتساب', share: 'مشاركة', related: '📖 مقالات ذات صلة', notFound: 'المقال المطلوب غير موجود.', backBlog: 'تصفح جميع المقالات في المدونة', heroAlt: 'صورة المقال' },
    en: { toc: 'In this article', read: 'min read', published: 'Published', by: 'By', source: 'Source', sourceName: 'MindWeave Blog', team: 'MindWeave Team', whatsapp: 'WhatsApp', share: 'Share', related: '📖 Related articles', notFound: 'The requested article was not found.', backBlog: 'Browse all articles on the blog', heroAlt: 'Article image' },
    es: { toc: 'En este artículo', read: 'min de lectura', published: 'Publicado el', by: 'Por', source: 'Fuente', sourceName: 'Blog de MindWeave', team: 'Equipo MindWeave', whatsapp: 'WhatsApp', share: 'Compartir', related: '📖 Artículos relacionados', notFound: 'El artículo solicitado no existe.', backBlog: 'Ver todos los artículos del blog', heroAlt: 'Imagen del artículo' },
    fr: { toc: 'Dans cet article', read: 'min de lecture', published: 'Publié le', by: 'Par', source: 'Source', sourceName: 'Blog MindWeave', team: 'Équipe MindWeave', whatsapp: 'WhatsApp', share: 'Partager', related: '📖 Articles associés', notFound: "L'article demandé est introuvable.", backBlog: 'Parcourir tous les articles du blog', heroAlt: "Image de l'article" }
  };
  function lang() {
    var v = new URLSearchParams(location.search).get('lang');
    if (!L[v]) v = document.body && document.body.getAttribute('data-lang');
    if (!L[v]) { try { v = localStorage.getItem('mw_lang'); } catch (e) {} }
    return L[v] ? v : 'ar';
  }
  function pick(obj, lg) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[lg] || obj.en || obj.ar || '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* Parse a truthful date. Returns {iso:'YYYY-MM-DD', hasTime:bool, date:Date} or null. */
  function parseDate(value) {
    if (!value) return null;
    var s = String(value).trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
    if (m) {
      var hasTime = !!m[4];
      var d = hasTime ? new Date(s) : new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      if (isNaN(d)) return null;
      return { iso: m[1] + '-' + m[2] + '-' + m[3], hasTime: hasTime, date: d, raw: s };
    }
    m = s.match(/^(\d{1,2})\s+(\S+)\s+(\d{4})$/); /* Arabic: 15 مارس 2026 */
    if (m && AR_MONTHS[m[2]]) {
      var mm = String(AR_MONTHS[m[2]]).padStart(2, '0');
      var dd = String(+m[1]).padStart(2, '0');
      return { iso: m[3] + '-' + mm + '-' + dd, hasTime: false, date: new Date(Date.UTC(+m[3], AR_MONTHS[m[2]] - 1, +m[1])), raw: s };
    }
    var parsed = new Date(s); /* e.g. legacy "March 15, 2026" */
    if (!isNaN(parsed)) {
      var iso = parsed.getUTCFullYear() + '-' + String(parsed.getUTCMonth() + 1).padStart(2, '0') + '-' + String(parsed.getUTCDate()).padStart(2, '0');
      return { iso: iso, hasTime: false, date: parsed, raw: s };
    }
    return null;
  }
  function formatDate(parsed, lg) {
    if (!parsed) return '';
    var locale = { ar: 'ar-EG', en: 'en-GB', es: 'es-ES', fr: 'fr-FR' }[lg] || 'en-GB';
    try {
      var opts = { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' };
      if (parsed.hasTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; delete opts.timeZone; }
      return new Intl.DateTimeFormat(locale, opts).format(parsed.date);
    } catch (e) { return parsed.iso; }
  }
  function authorLabel(author, lg) {
    var a = pick(author, lg) || 'MindWeave Team';
    if (/mindweave team/i.test(a)) return L[lg].team;
    return a;
  }
  var dataPromise = null;
  function loadData() {
    if (!dataPromise) {
      dataPromise = fetch('content-data.json', { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    return dataPromise;
  }
  function setMeta(selector, attr, value) {
    var el = document.head.querySelector(selector);
    if (!el) { el = document.createElement('meta'); document.head.appendChild(el); }
    selector.replace(/\[([a-z-]+)="([^"]+)"\]/g, function (_, k, v) { el.setAttribute(k, v); return ''; });
    el.setAttribute(attr, value);
    return el;
  }
  function slugify(text, i) {
    var s = String(text || '').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
    return 'mw-h-' + (s ? s.slice(0, 60) : i);
  }

  function enhanceBlogCards(data, lg) {
    var grid = document.getElementById('blogGrid');
    if (!grid || !data || !Array.isArray(data.blog)) return;
    var cards = grid.querySelectorAll('.blog-card');
    if (!cards.length || cards.length !== data.blog.length) return;
    var sig = lg + '|' + cards.length;
    if (grid.dataset.mwEnhanced === sig) return;
    grid.dataset.mwEnhanced = sig;
    cards.forEach(function (card) {
      var link = card.querySelector('a[href*="article.html?id=ai-"]');
      var m = link && link.getAttribute('href').match(/id=ai-(\d+)/);
      var post = m ? data.blog.find(function (p) { return String(p.id) === m[1]; }) : null;
      if (!post) return;
      var meta = card.querySelector('.blog-meta');
      if (!meta || !post) return;
      var parsed = parseDate(post.publishedAt || post.publishedDate || post.date);
      var dateHtml = parsed
        ? '📅 <time datetime="' + esc(parsed.hasTime ? post.publishedAt : parsed.iso) + '">' + esc(formatDate(parsed, lg)) + '</time>'
        : '📅 ' + esc(pick(post.date, lg));
      var words = String((post.content && (post.content[lg] || post.content.ar || post.content.en)) || '').split(/\s+/).length;
      var mins = Math.max(2, Math.round(words / 160));
      meta.innerHTML = '<span>' + dateHtml + '</span><span>✍️ ' + esc(authorLabel(post.author, lg)) + '</span><span>⏱️ ' + mins + ' ' + esc(L[lg].read) + '</span>';
    });
  }

  function buildToc(lg) {
    var content = document.getElementById('articleContent');
    if (!content) return;
    document.querySelectorAll('#mwToc, .mw-toc').forEach(function (old) { old.remove(); });
    var headings = content.querySelectorAll('h2, h3');
    if (headings.length < 2) return;
    var items = [];
    headings.forEach(function (h, i) {
      if (!h.id) h.id = slugify(h.textContent, i + 1);
      items.push('<li' + (h.tagName === 'H3' ? ' class="mw-toc-sub"' : '') + '><a href="#' + esc(h.id) + '">' + esc(h.textContent.trim()) + '</a></li>');
    });
    var nav = document.createElement('nav');
    nav.id = 'mwToc';
    nav.className = 'mw-toc';
    nav.setAttribute('aria-label', L[lg].toc);
    nav.innerHTML = '<h2>' + esc(L[lg].toc) + '</h2><ol>' + items.join('') + '</ol>';
    content.parentNode.insertBefore(nav, content);
  }

  function buildHero(post, lg) {
    var wrap = document.querySelector('.article-image');
    if (!wrap) return;
    var title = pick(post && post.title, lg) || (document.getElementById('articleTitle') || {}).textContent || '';
    var img = (post && (post.image || post.heroImage)) || FALLBACK_IMAGE;
    var icon = (post && post.icon) || '🧠';
    wrap.innerHTML = '<figure class="mw-article-hero"><img src="' + esc(img) + '" alt="' + esc(title || L[lg].heroAlt) +
      '" loading="lazy" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMAGE + '\'">' +
      '<span class="mw-hero-icon" aria-hidden="true">' + esc(icon) + '</span></figure>';
  }

  function buildShare(canonical, lg) {
    var box = document.querySelector('.share-buttons');
    if (!box) return;
    box.querySelectorAll('.mw-share-extra').forEach(function (b) { b.remove(); });
    var title = (document.getElementById('articleTitle') || {}).textContent || document.title;
    var wa = document.createElement('button');
    wa.type = 'button';
    wa.className = 'share-btn mw-share-extra';
    wa.innerHTML = '💬 <span>' + esc(L[lg].whatsapp) + '</span>';
    wa.addEventListener('click', function () {
      window.open('https://wa.me/?text=' + encodeURIComponent(title + ' ' + canonical), '_blank', 'noopener,width=600,height=540');
    });
    box.appendChild(wa);
    if (navigator.share) {
      var native = document.createElement('button');
      native.type = 'button';
      native.className = 'share-btn mw-share-extra';
      native.innerHTML = '↗ <span>' + esc(L[lg].share) + '</span>';
      native.addEventListener('click', function () {
        navigator.share({ title: title, url: canonical }).catch(function () {});
      });
      box.appendChild(native);
    }
  }

  function buildRelated(data, currentKey, currentPost, lg) {
    var grid = document.getElementById('relatedGrid');
    if (!grid || !data || !Array.isArray(data.blog)) return;
    var heading = document.querySelector('.related-posts h3');
    if (heading) heading.textContent = L[lg].related;
    var cat = currentPost ? pick(currentPost.category, 'en') : '';
    var pool = data.blog.filter(function (p) { return 'ai-' + p.id !== currentKey; });
    pool.sort(function (a, b) {
      var sa = cat && pick(a.category, 'en') === cat ? 0 : 1;
      var sb = cat && pick(b.category, 'en') === cat ? 0 : 1;
      return sa - sb || b.id - a.id;
    });
    grid.innerHTML = pool.slice(0, 3).map(function (p) {
      var parsed = parseDate(p.publishedAt || p.publishedDate || p.date);
      var dateLabel = parsed ? formatDate(parsed, lg) : pick(p.date, lg);
      return '<a class="related-card" href="article.html?id=ai-' + p.id + '">' +
        '<div class="related-card-icon">' + esc(p.icon || '🧠') + '</div>' +
        '<h4>' + esc(pick(p.title, lg)) + '</h4>' +
        '<p>📅 ' + esc(dateLabel) + '</p></a>';
    }).join('');
  }

  function bodyLangs(post) {
    var c = post && post.content;
    if (c && typeof c === 'object') {
      var langs = ['ar', 'en', 'es', 'fr'].filter(function (l) { return c[l]; });
      if (langs.length) return langs;
    }
    return ['ar', 'en'];
  }
  function applyJsonLd(post, canonical, parsed, lg) {
    var old = document.getElementById('mwArticleLd');
    if (old) old.remove();
    if (!post) return;
    var ld = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: pick(post.title, lg),
      description: pick(post.excerpt, lg),
      inLanguage: bodyLangs(post).includes(lg) ? lg : (bodyLangs(post).includes('en') ? 'en' : bodyLangs(post)[0]),
      mainEntityOfPage: canonical,
      image: ORIGIN + '/' + ((post.image || post.heroImage || FALLBACK_IMAGE).replace(/^\//, '')),
      author: { '@type': 'Organization', name: authorLabel(post.author, lg) },
      publisher: { '@type': 'Organization', name: 'MindWeave' }
    };
    if (parsed) ld.datePublished = parsed.hasTime ? post.publishedAt : parsed.iso;
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.id = 'mwArticleLd';
    s.textContent = JSON.stringify(ld);
    document.head.appendChild(s);
  }

  var lastSignature = '';
  function enhanceArticle(data) {
    var titleEl = document.getElementById('articleTitle');
    if (!titleEl) return;
    var lg = lang();
    var id = new URLSearchParams(location.search).get('id') || '';
    var headingsSig = Array.prototype.map.call(
      document.querySelectorAll('#articleContent h2, #articleContent h3'),
      function (h) { return h.textContent.trim(); }).join('~');
    var signature = id + '|' + lg + '|' + titleEl.textContent + '|' + headingsSig;
    if (signature === lastSignature) return;

    var blog = (data && Array.isArray(data.blog)) ? data.blog : [];
    var post = null, canonical = ORIGIN + '/article.html', valid = false, duplicateOf = null;

    if (/^ai-\d+$/.test(id)) {
      post = blog.find(function (p) { return 'ai-' + p.id === id; }) || null;
      valid = !!post;
      canonical = ORIGIN + '/article.html?id=' + id;
    } else if (/^\d+$/.test(id)) {
      var legacy = (typeof blogPosts !== 'undefined' && Array.isArray(blogPosts))
        ? blogPosts.find(function (p) { return String(p.id) === id; }) : null;
      if (legacy) {
        valid = true;
        post = {
          title: legacy.title, excerpt: legacy.excerpt || legacy.title, category: legacy.category,
          icon: legacy.icon, date: legacy.date, author: 'MindWeave Team'
        };
        canonical = ORIGIN + '/article.html?id=' + id;
        var legacyEn = pick(legacy.title, 'en').trim().toLowerCase();
        var twin = blog.find(function (p) { return pick(p.title, 'en').trim().toLowerCase() === legacyEn; });
        if (twin) { duplicateOf = 'ai-' + twin.id; canonical = ORIGIN + '/article.html?id=' + duplicateOf; }
      }
    }

    /* Canonical/hreflang: claim only languages whose article BODY exists
       (ES/FR bodies exist for a minority of articles; the rest render the
       English body with a note, so they are not claimed as ES/FR). */
    var langs = valid && !duplicateOf ? bodyLangs(post) : [];
    var claimed = langs.includes(lg);
    var selfCanonical = claimed && lg !== 'ar' ? canonical + '&lang=' + lg : canonical;
    var link = document.head.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = valid ? selfCanonical : ORIGIN + '/blog';
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(function (el) { el.remove(); });
    if (valid && !duplicateOf && langs.length > 1) {
      langs.concat(['x-default']).forEach(function (l) {
        var a = document.createElement('link');
        a.rel = 'alternate'; a.hreflang = l;
        a.href = (l === 'ar' || l === 'x-default') ? canonical : canonical + '&lang=' + l;
        document.head.appendChild(a);
      });
    }
    canonical = selfCanonical;

    /* noindex only for invalid/duplicate-less unknown ids — never for real articles. */
    var robots = document.head.querySelector('meta[name="robots"]');
    if (!valid) {
      if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
      robots.content = 'noindex,follow';
      var content = document.getElementById('articleContent');
      if (content && id) {
        titleEl.textContent = L[lg].notFound;
        content.innerHTML = '<div class="mw-not-found"><p>' + esc(L[lg].notFound) + '</p><p><a href="/blog">' + esc(L[lg].backBlog) + '</a></p></div>';
      }
      lastSignature = signature;
      return;
    }
    if (robots && /noindex/i.test(robots.content)) robots.remove();

    var parsed = parseDate(post.publishedAt || post.publishedDate || pick(post.date, 'en') || post.date);
    var dateEl = document.getElementById('articleDate');
    if (dateEl && parsed) {
      dateEl.innerHTML = '📅 ' + esc(L[lg].published) + ' <time datetime="' +
        esc(parsed.hasTime ? post.publishedAt : parsed.iso) + '">' + esc(formatDate(parsed, lg)) + '</time>';
    }
    var authorEl = document.getElementById('articleAuthor');
    if (authorEl) authorEl.innerHTML = '✍️ ' + esc(L[lg].by) + ' ' + esc(authorLabel(post.author, lg));

    var header = document.querySelector('.article-header');
    var oldSource = document.getElementById('mwSourceLine');
    if (oldSource) oldSource.remove();
    if (header) {
      var src = document.createElement('p');
      src.id = 'mwSourceLine';
      src.className = 'mw-source-line';
      var sourceName = post.sourceUrl
        ? '<a href="' + esc(post.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(post.source || L[lg].sourceName) + '</a>'
        : esc(post.source || L[lg].sourceName);
      src.innerHTML = esc(L[lg].source) + ': ' + sourceName;
      header.appendChild(src);
    }

    buildHero(post, lg);
    buildToc(lg);
    buildShare(canonical, lg);
    buildRelated(data, /^ai-\d+$/.test(id) ? id : duplicateOf, post, lg);
    applyJsonLd(post, canonical, parsed, lg);

    setMeta('meta[property="og:image"]', 'content', ORIGIN + '/' + FALLBACK_IMAGE);
    setMeta('meta[name="twitter:image"]', 'content', ORIGIN + '/' + FALLBACK_IMAGE);
    setMeta('meta[property="og:url"]', 'content', canonical);
    if (parsed) setMeta('meta[property="article:published_time"]', 'content', parsed.hasTime ? post.publishedAt : parsed.iso);
    setMeta('meta[property="article:author"]', 'content', authorLabel(post.author, lg));

    lastSignature = signature;
  }

  function run() {
    loadData().then(function (data) {
      var lg = lang();
      enhanceBlogCards(data, lg);
      enhanceArticle(data);
    });
  }
  var timer = null;
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 120); }
  document.addEventListener('DOMContentLoaded', schedule);
  if (document.readyState !== 'loading') schedule();
  /* Re-apply after the page's own renderer / language switch updates the DOM. */
  new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      var t = mutations[i].target;
      if (t && (t.id === 'articleTitle' || t.id === 'articleContent' || t.id === 'blogGrid' || t === document.body)) { schedule(); return; }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-lang'] });
})();
