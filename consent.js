/* Analytics consent — NO popup/banner on load.
   Cloudflare Web Analytics is cookieless (no cookies, no fingerprinting,
   aggregate counts only) and is injected automatically by Cloudflare at
   the zone level — do NOT add a beacon snippet here (would double count).
   Google Analytics stays OFF (not loaded, no analytics cookies) until the
   visitor explicitly agrees via the small "Privacy settings" footer link.
   Rejecting is one click and never blocks content. */
(function () {
  var script = document.currentScript;
  /* Favicon for every page that loads this shared script (homepage already
     declares it statically; skip then). Resolved against this script's own
     URL so campaign-assets/ pages (../consent.js) also reach /assets/.
     Independent of analytics consent below. */
  try {
    if (!document.querySelector('link[rel~="icon"]')) {
      var iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      iconLink.type = 'image/png';
      iconLink.href = script && script.src ? new URL('assets/favicon.png', script.src).href : '/assets/favicon.png';
      document.head.appendChild(iconLink);
    }
  } catch (e) {}
  var GA_ID = (script && script.getAttribute('data-ga-id')) || 'G-JPL2X4S8LJ';
  var KEY = 'analytics_consent_' + location.hostname;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied', wait_for_update: 500
  });
  var choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}
  // Migrate Fable's earlier key so a prior parent choice is honoured.
  if (!choice) { try { choice = localStorage.getItem('fable_ga_consent'); } catch (e) {} }
  function loadGA() {
    try { window['ga-disable-' + GA_ID] = false; } catch (e) {}
    if (window.__mwGaScriptLoaded) {
      // Script already in page (grant -> withdraw -> re-grant): only
      // re-enable consent, never inject/configure GA a second time.
      window.__analyticsLoaded = true;
      window.__mwGaConfigured = true;
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    if (window.__analyticsLoaded || window.__mwGaConfigured) {
      window.__analyticsLoaded = true;
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    window.__analyticsLoaded = true;
    window.__mwGaConfigured = true;
    window.__mwGaScriptLoaded = true;
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    var s = document.createElement('script');
    s.async = true;
    s.dataset.mindweaveGa = GA_ID;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, window.wnwGaConfig ? window.wnwGaConfig({ anonymize_ip: true }) : { anonymize_ip: true });
  }
  /* Withdrawal must stop GA that is ALREADY loaded in this page, not just
     prevent the next load: consent update to denied, the official
     ga-disable flag (blocks gtag hits even though the script stays in
     memory), our loaded flags cleared so no handler fires, and the _ga
     cookies deleted. Re-granting clears ga-disable and reloads. */
  function stopGA() {
    try { window['ga-disable-' + GA_ID] = true; } catch (e) {}
    try {
      window.gtag('consent', 'update', {
        ad_storage: 'denied', ad_user_data: 'denied',
        ad_personalization: 'denied', analytics_storage: 'denied'
      });
    } catch (e) {}
    window.__analyticsLoaded = false;
    window.__mwGaConfigured = false;
    try {
      var host = location.hostname;
      var domains = ['', host, '.' + host,
        '.' + host.split('.').slice(-2).join('.')];
      document.cookie.split(';').forEach(function (c) {
        var name = c.split('=')[0].trim();
        if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid') {
          domains.forEach(function (d) {
            document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
              + (d ? '; domain=' + d : '');
          });
        }
      });
    } catch (e) {}
  }
  window.mwStopAnalytics = stopGA;
  if (choice === 'granted') loadGA();
  else stopGA(); // denied/unset: pre-arm ga-disable in case anything loads GA
  /* Language: ?lang= wins (same rule as mw-live-fixes currentLang), then
     the stored choice, then the document language. FR included: without
     it the footer link/dialog fell through to English on French pages. */
  function lang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (['ar', 'en', 'es', 'fr'].indexOf(q) !== -1) return q;
    } catch (e) {}
    var saved = null;
    try { saved = localStorage.getItem('mw_lang'); } catch (e) {}
    if (['ar', 'en', 'es', 'fr'].indexOf(saved) !== -1) return saved;
    var doc = (document.documentElement.lang || 'ar').split('-')[0].toLowerCase();
    return ['ar', 'en', 'es', 'fr'].indexOf(doc) !== -1 ? doc : 'ar';
  }
  function isAr() { return lang().indexOf('ar') === 0; }
  function isEs() { return lang().indexOf('es') === 0; }
  function isFr() { return lang().indexOf('fr') === 0; }
  function openDialog() {
    if (document.getElementById('analytics-consent-dialog')) return;
    var ar = isAr();
    var d = document.createElement('div');
    d.id = 'analytics-consent-dialog';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', ar ? 'إعدادات قياس الزيارات' : isEs() ? 'Configuración de medición' : isFr() ? 'Paramètres de mesure' : 'Analytics settings');
    d.style.cssText = 'position:fixed;inset-inline:12px;bottom:' + ((window.innerWidth <= 768 || (window.innerWidth <= 1200 && window.matchMedia('(pointer:coarse)').matches)) ? '156px' : '12px') + ';z-index:10002;max-height:calc(100dvh - 176px);overflow:auto;max-width:520px;margin:auto;background:#1b1035;color:#fff;border:2px solid #7c3aed;border-radius:16px;padding:14px 16px;font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;box-shadow:0 8px 30px rgba(0,0,0,.45)';
    d.innerHTML = '<strong>' + (ar ? 'قياس الزيارات (اختياري)' : isEs() ? 'Medición de visitas (opcional)' : isFr() ? 'Mesure des visites (facultatif)' : 'Visit measurement (optional)') + '</strong> ' +
      (ar ? 'نستعمل Google Analytics لقياس الزيارات بشكل مجمّع فقط إذا وافقتم، وبلا موافقة لا يُحمَّل أبداً. عدّاد Cloudflare Web Analytics يعمل بدون كوكيز وبدون تتبع فردي لأعداد مجمّعة فقط. الرفض لا يحجب أي محتوى. '
          : isEs() ? 'Usamos Google Analytics para contar visitas de forma agregada solo si aceptas; sin consentimiento nunca se carga. Cloudflare Web Analytics cuenta visitas agregadas sin cookies ni seguimiento individual. Rechazar nunca bloquea el contenido. '
          : isFr() ? 'Nous utilisons Google Analytics pour compter les visites de façon agrégée uniquement si vous acceptez ; sans consentement, il n’est jamais chargé. Cloudflare Web Analytics compte les visites agrégées sans cookies ni suivi individuel. Refuser ne bloque jamais le contenu. '
          : 'We use Google Analytics for aggregate visit counts only if you agree; without consent it is never loaded. Cloudflare Web Analytics counts aggregate visits cookielessly, with no individual tracking. Refusing never blocks content. ') +
      '<div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap">' +
      '<button id="analytics-consent-yes" style="flex:1;min-height:44px;border:0;border-radius:12px;background:#7c3aed;color:#fff;font-size:16px;cursor:pointer">' + (ar ? 'أوافق' : isEs() ? 'Acepto' : isFr() ? 'J’accepte' : 'I agree') + '</button>' +
      '<button id="analytics-consent-no" style="flex:1;min-height:44px;border:2px solid #fff;border-radius:12px;background:transparent;color:#fff;font-size:16px;cursor:pointer">' + (ar ? 'لا، شكراً' : isEs() ? 'No, gracias' : isFr() ? 'Non merci' : 'No thanks') + '</button></div>';
    document.body.appendChild(d);
    document.getElementById('analytics-consent-yes').onclick = function () {
      try { localStorage.setItem(KEY, 'granted'); } catch (e) {}
      d.remove(); loadGA();
    };
    document.getElementById('analytics-consent-no').onclick = function () {
      try { localStorage.setItem(KEY, 'denied'); } catch (e) {}
      try { localStorage.removeItem('fable_ga_consent'); } catch (e) {}
      stopGA(); // withdrawal: stop GA now, in this page, not next visit
      d.remove();
    };
  }
  window.openAnalyticsConsent = openDialog;
  function addSettingsLink() {
    if (document.getElementById('analytics-consent-link')) return;
    var ar = isAr();
    var a = document.createElement('a');
    a.id = 'analytics-consent-link';
    a.href = '#analytics-consent';
    a.textContent = ar ? 'إعدادات الخصوصية والقياس' : isEs() ? 'Privacidad y medición' : isFr() ? 'Confidentialité et mesure' : 'Privacy & analytics settings';
    a.style.cssText = 'display:inline-block;margin:8px;font-size:13px;opacity:.85;text-decoration:underline;cursor:pointer';
    a.onclick = function (ev) { ev.preventDefault(); openDialog(); };
    var host = document.querySelector('footer') || document.body;
    host.appendChild(a);
    if (location.hash === '#analytics-consent') openDialog();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addSettingsLink);
  else addSettingsLink();
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    var current = null;
    try { current = localStorage.getItem(KEY); } catch (err) {}
    if (!a || current !== 'granted' || !window.__analyticsLoaded || typeof window.gtag !== 'function') return;
    var h = a.href || '';
    /* External purchase/checkout/sample clicks are measured once, in
       analytics.js (purchase_click/product_click/begin_checkout/
       free_sample_click/checkout_click). Firing them here too duplicated
       every Gumroad/free-sample/PayPal click in GA4. */
    /* Internal CTA measurement without UTM: a UTM on a same-site link starts
       a new GA4 campaign session and overwrites the real acquisition source,
       so internal links carry data-cta and fire an event instead. */
    var cta = a.getAttribute && a.getAttribute('data-cta');
    if (cta) {
      try {
        var u = new URL(h, location.href);
        if (u.origin === location.origin) {
          window.gtag('event', 'internal_cta_click', {
            cta: String(cta).slice(0, 80),
            link_url: u.pathname,
            page_path: location.pathname
          });
        }
      } catch (err) {}
    }
  }, true);
})();

/* GA measurement standard 2026-12-22: one qualified lead event.
   qualify_lead and newsletter_signup fire ONLY after a consented email
   signup is stored successfully by the server (subscribe_to_newsletter
   or /api/subscribe). They never fire on click/submit attempt, and no
   email address is ever sent as an event parameter. Fable additionally
   requires the parents-only checkbox in its form before that request is sent.
   Internal QA: open any page once with ?ga_internal=1 (and ?ga_internal=0
   to clear); GA config then carries traffic_type=internal for the GA4
   Internal Traffic data filter. UTM values are captured for the session
   and attached to the lead event without any email/PII. */
(function () {
  var PLATFORM = 'mindweave';
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('ga_internal') === '1') localStorage.setItem('wnw_internal_traffic', '1');
    if (q.get('ga_internal') === '0') localStorage.removeItem('wnw_internal_traffic');
    var utm = {};
    ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function (k) {
      var v = q.get(k); if (v) utm[k] = String(v).toLowerCase().slice(0, 100);
    });
    /* First-touch only, and never from an internal link: overwriting the
       landing campaign with utm_medium=internal made qualify_lead report
       "homepage/internal" instead of the real source that brought the lead. */
    if (Object.keys(utm).length && utm.utm_medium !== 'internal' &&
        !sessionStorage.getItem('wnw_utm')) {
      sessionStorage.setItem('wnw_utm', JSON.stringify(utm));
    }
    /* Safety net for templates that still emit UTMs on same-site links:
       strip them before any click so GA4 keeps the original session source.
       External links (Gumroad, sister platforms) keep their UTMs. */
    var stripInternalUtm = function () {
      document.querySelectorAll('a[href*="utm_"]').forEach(function (a) {
        try {
          var u = new URL(a.getAttribute('href'), location.href);
          if (u.origin !== location.origin) return;
          ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']
            .forEach(function (k) { u.searchParams.delete(k); });
          a.setAttribute('href', u.pathname + u.search + u.hash);
        } catch (err) {}
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', stripInternalUtm);
    } else { stripInternalUtm(); }
  } catch (e) {}
  window.wnwInternalTraffic = function () {
    try { return localStorage.getItem('wnw_internal_traffic') === '1' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname); }
    catch (e) { return false; }
  };
  window.wnwGaConfig = function (extra) {
    var cfg = extra || {};
    if (window.wnwInternalTraffic()) cfg.traffic_type = 'internal';
    try { if (new URLSearchParams(location.search).get('ga_debug') === '1') cfg.debug_mode = true; } catch (e) {}
    return cfg;
  };
  var lastLeadAt = 0;
  window.wnwQualifyLead = function (leadType, qualification) {
    var now = Date.now();
    if (now - lastLeadAt < 30000) return false;
    if (typeof window.gtag !== 'function') return false;
    var consent = null;
    try { consent = localStorage.getItem('analytics_consent_' + location.hostname) || localStorage.getItem('neo_measurement_consent') || localStorage.getItem('fable_ga_consent'); } catch (e) {}
    if (consent !== 'granted') return false; // withdrawn consent stops lead events too
    lastLeadAt = now;
    var utm = {};
    try { utm = JSON.parse(sessionStorage.getItem('wnw_utm') || '{}'); } catch (e) {}
    var params = Object.assign({}, utm, {
      platform: PLATFORM,
      lead_type: leadType || 'email_signup',
      qualification: qualification || 'successful_consented_signup',
      page_path: location.pathname,
      transport_type: 'beacon'
    });
    if (window.wnwInternalTraffic()) params.traffic_type = 'internal';
    window.gtag('event', 'generate_lead', params);
    window.gtag('event', 'qualify_lead', params);
    window.gtag('event', 'newsletter_signup', params);
    return true;
  };
  if (!window.__wnwLeadFetchWrapped && typeof window.fetch === 'function') {
    window.__wnwLeadFetchWrapped = true;
    var originalFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = '';
      try { url = typeof input === 'string' ? input : (input && input.url) || ''; } catch (e) {}
      var isLead = /subscribe_to_newsletter|\/api\/subscribe(?:\?|$)/.test(url);
      return originalFetch(input, init).then(function (response) {
        if (isLead && response && response.ok) {
          window.wnwQualifyLead('email_signup', PLATFORM === 'fable' ? 'parent_confirmed_consented_signup' : 'successful_consented_signup');
        }
        return response;
      });
    };
  }
})();
