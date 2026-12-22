(() => {
  'use strict';

  const slots = Array.from(document.querySelectorAll('[data-cpagrip-offers]'));
  if (!slots.length || window.__cpagripOffersStarted) return;
  window.__cpagripOffersStarted = true;

  /* Dynamic: the homepage language selector switches without a reload, so
     re-read mw_lang on every render instead of capturing it at load. */
  function currentLang() {
    let saved = null;
    try { saved = localStorage.getItem('mw_lang'); } catch (e) { /* ignore */ }
    return (saved || document.body?.dataset.lang || document.documentElement.lang || 'ar').split('-')[0].toLowerCase();
  }
  const copy = {
    ar: { load: 'اعرض العروض المناسبة لبلدك', privacy: 'بالضغط، يرسل متصفحك طلبًا إلى CPAGrip مع بيانات تقنية مثل عنوان IP ونوع المتصفح لتحديد العروض المناسبة لموقعك. كما يُنشأ معرّف عشوائي غير شخصي لتسجيل الإحالات واحتساب التحويلات.', loading: 'جارٍ تحميل العروض…', empty: 'لا توجد عروض متاحة حاليًا لهذا الموقع الجغرافي.', error: 'تعذّر تحميل العروض. أعد تحميل الصفحة وحاول مرة أخرى.', action: 'اعرف تفاصيل العرض', note: 'العرض من جهة خارجية وقد يتطلب تسجيلًا أو إكمال خطوات. راجع الشروط قبل المتابعة.', completion: 'تم تسجيل تحويل لهذا العرض.', feedNote: "عناوين العروض وأوصافها تأتي من CPAGrip كما هي وقد تظهر بلغة المزود دون ترجمة؛ راجع شروط كل عرض قبل المتابعة." },
    en: { load: 'Show offers for my location', privacy: 'By clicking, your browser requests offers from CPAGrip. Technical data such as your IP address and browser type may be sent to match offers to your location. A random, non-personal ID is also created for referral attribution and conversion tracking.', loading: 'Loading offers…', empty: 'No offers are available for your location right now.', error: 'Offers could not be loaded. Reload the page and try again.', action: 'View offer details', note: 'Third-party offers may require registration or additional steps. Review the terms before continuing.', completion: 'A conversion has been recorded for this offer.', feedNote: "Offer titles and descriptions come from CPAGrip as-is and may appear in the provider's language without translation; check each offer's terms before continuing." },
    fr: { load: 'Afficher les offres pour ma région', privacy: 'En cliquant, votre navigateur demande des offres à CPAGrip. Des données techniques comme votre adresse IP et votre navigateur peuvent être envoyées pour adapter les offres à votre région. Un identifiant aléatoire et non personnel est également créé pour attribuer les recommandations et suivre les conversions.', loading: 'Chargement des offres…', empty: 'Aucune offre n’est disponible pour votre région actuellement.', error: 'Impossible de charger les offres. Rechargez la page et réessayez.', action: 'Voir les détails', note: 'Les offres de tiers peuvent nécessiter une inscription ou d’autres étapes. Consultez les conditions avant de continuer.', completion: 'Une conversion a été enregistrée pour cette offre.', feedNote: "Les titres et descriptions des offres proviennent de CPAGrip tels quels et peuvent apparaître dans la langue du fournisseur sans traduction ; consultez les conditions de chaque offre avant de continuer." },
    es: { load: 'Mostrar ofertas para mi ubicación', privacy: 'Al hacer clic, tu navegador solicita ofertas a CPAGrip. Se pueden enviar datos técnicos como tu IP y navegador para adaptar las ofertas a tu ubicación. También se crea un identificador aleatorio y no personal para atribuir referencias y registrar conversiones.', loading: 'Cargando ofertas…', empty: 'No hay ofertas disponibles para tu ubicación en este momento.', error: 'No se pudieron cargar las ofertas. Recarga la página e inténtalo de nuevo.', action: 'Ver detalles de la oferta', note: 'Las ofertas de terceros pueden requerir registro u otros pasos. Revisa las condiciones antes de continuar.', completion: 'Se ha registrado una conversión para esta oferta.', feedNote: "Los títulos y descripciones de las ofertas vienen de CPAGrip tal cual y pueden aparecer en el idioma del proveedor sin traducción; revisa las condiciones de cada oferta antes de continuar." }
  };
  let text = copy[currentLang()] || copy.ar;
  let lastPayload = null;
  let lastMessageKey = null;
  const callbackName = 'cpagripOffersFeedCallback';
  const registerEndpoint = 'https://www.neo-pulse-hub.it.com/api/cpagrip/register';
  const statusEndpoint = 'https://www.neo-pulse-hub.it.com/api/cpagrip/status';
  let requested = false;
  let resolved = false;
  let timer;
  let script;
  let trackingId;
  let registered = false;
  let offersRendered = false;
  let pollingStarted = false;

  function showMessage(message) {
    slots.forEach((slot) => {
      slot.setAttribute('aria-live', 'polite');
      slot.textContent = message;
    });
  }

  function showMessageKey(key) {
    lastMessageKey = key;
    lastPayload = null;
    showMessage(text[key]);
  }

  function makeTrackingId() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return `mw_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  }

  function registerTrackingId(id) {
    const url = new URL(registerEndpoint);
    url.searchParams.set('tracking_id', id);
    return fetch(url.toString(), { method: 'GET', cache: 'no-store', credentials: 'omit' })
      .then((response) => response.ok)
      .catch(() => false);
  }

  function safeOfferUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? url.href : null;
    } catch {
      return null;
    }
  }

  function addCompletionNotification() {
    slots.forEach((slot) => {
      const notification = document.createElement('div');
      notification.className = 'cpagrip-completion-notification';
      notification.setAttribute('role', 'status');
      notification.setAttribute('aria-live', 'polite');
      notification.setAttribute('aria-atomic', 'true');
      notification.dataset.cpagripCompletion = '1';
      notification.textContent = text.completion;
      slot.appendChild(notification);
    });
  }

  function sequenceOf(event) {
    const raw = event && (event.seq ?? event.sequence);
    const sequence = Number(raw);
    return Number.isFinite(sequence) && sequence >= 0 ? sequence : null;
  }

  function beginPolling() {
    if (pollingStarted || !registered || !offersRendered || !trackingId) return;
    pollingStarted = true;
    const deadline = Date.now() + 30 * 60 * 1000;
    let cursor = 0;

    const poll = () => {
      if (Date.now() >= deadline) return;
      const url = new URL(statusEndpoint);
      url.searchParams.set('tracking_id', trackingId);
      url.searchParams.set('after', String(cursor));
      fetch(url.toString(), { method: 'GET', cache: 'no-store', credentials: 'omit' })
        .then((response) => {
          if (!response.ok) throw new Error('Status request failed');
          return response.json();
        })
        .then((payload) => {
          const events = Array.isArray(payload?.events)
            ? payload.events
            : (payload?.event ? [payload.event] : (Array.isArray(payload) ? payload : []));
          const sequenced = events
            .map((event) => ({ event, sequence: sequenceOf(event) }))
            .filter((entry) => entry.sequence !== null && entry.sequence > cursor)
            .sort((a, b) => a.sequence - b.sequence);
          sequenced.forEach(({ sequence }) => {
            cursor = Math.max(cursor, sequence);
            addCompletionNotification();
          });
        })
        .catch(() => {})
        .finally(() => {
          if (Date.now() < deadline) window.setTimeout(poll, Math.min(5000, deadline - Date.now()));
        });
    };
    poll();
  }

  function renderOffers(payload) {
    text = copy[currentLang()] || copy.ar;
    if (!payload || !Array.isArray(payload.offers)) {
      showMessageKey('error');
      return;
    }
    const offers = payload.offers.filter((offer) => offer && safeOfferUrl(offer.offerlink));
    if (!offers.length) {
      showMessageKey('empty');
      return;
    }
    lastPayload = payload;
    lastMessageKey = null;
    slots.forEach((slot) => {
      const grid = document.createElement('div');
      grid.className = 'cpagrip-offer-grid';
      offers.forEach((offer) => {
        const card = document.createElement('article');
        card.className = 'cpagrip-offer-card';
        if (typeof offer.category === 'string' && offer.category.trim()) {
          const category = document.createElement('span');
          category.className = 'cpagrip-offer-category';
          category.textContent = offer.category.trim();
          card.appendChild(category);
        }
        const title = document.createElement('h3');
        title.textContent = typeof offer.title === 'string' && offer.title.trim() ? offer.title.trim() : text.action;
        card.appendChild(title);
        if (typeof offer.description === 'string' && offer.description.trim()) {
          const description = document.createElement('p');
          description.textContent = offer.description.trim();
          card.appendChild(description);
        }
        const note = document.createElement('p');
        note.className = 'cpagrip-offer-note';
        note.textContent = text.note;
        card.appendChild(note);
        const link = document.createElement('a');
        link.className = 'cpagrip-offer-action';
        link.href = safeOfferUrl(offer.offerlink);
        link.target = '_blank';
        link.rel = 'sponsored nofollow noopener noreferrer';
        link.textContent = text.action;
        card.appendChild(link);
        grid.appendChild(card);
      });
      const feedNote = document.createElement('p');
      feedNote.className = 'cpagrip-feed-note';
      feedNote.textContent = text.feedNote;
      slot.replaceChildren(feedNote, grid);
    });
    offersRendered = true;
    beginPolling();
  }

  function finish(payload, failed = false) {
    if (resolved) return;
    resolved = true;
    window.clearTimeout(timer);
    if (failed) showMessage(text.error);
    else renderOffers(payload);
    if (script) script.remove();
    try { delete window[callbackName]; } catch { window[callbackName] = undefined; }
  }

  function loadOffers() {
    if (requested) return;
    requested = true;
    showMessageKey('loading');
    trackingId = makeTrackingId();
    registerTrackingId(trackingId).then((success) => {
      registered = success;
      beginPolling();
    });
    window[callbackName] = (payload) => finish(payload);
    const feed = new URL('https://www.cpagrip.com/common/offer_feed_json.php');
    feed.searchParams.set('user_id', '2568755');
    feed.searchParams.set('pubkey', 'de3ee28d2973bb7822cd4bdd93acfa1e');
    feed.searchParams.set('callback', callbackName);
    feed.searchParams.set('tracking_id', trackingId);
    script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.src = feed.toString();
    script.onerror = () => finish(null, true);
    document.head.appendChild(script);
    timer = window.setTimeout(() => finish(null, true), 15000);
  }

  function refreshLanguage() {
    text = copy[currentLang()] || copy.ar;
    let hasButton = false;
    slots.forEach((slot) => {
      const button = slot.querySelector('[data-cpagrip-load]');
      const privacyNote = slot.querySelector('[data-cpagrip-privacy]');
      if (button) { hasButton = true; button.textContent = text.load; }
      if (privacyNote) privacyNote.textContent = text.privacy;
      slot.querySelectorAll('[data-cpagrip-completion]').forEach((n) => { n.textContent = text.completion; });
    });
    if (hasButton) return;
    if (lastPayload) {
      const hadCompletion = Boolean(document.querySelector('[data-cpagrip-completion]'));
      renderOffers(lastPayload);
      if (hadCompletion) addCompletionNotification();
    }
    else if (lastMessageKey) showMessage(text[lastMessageKey]);
  }

  slots.forEach((slot) => {
    const button = slot.querySelector('[data-cpagrip-load]');
    if (button) button.addEventListener('click', loadOffers, { once: true });
  });
  refreshLanguage();
  document.addEventListener('click', (e) => {
    if (e.target.closest('.lang-option')) setTimeout(refreshLanguage, 0);
  });
  document.addEventListener('mw:languagechange', () => setTimeout(refreshLanguage, 0));
  if (document.body) {
    new MutationObserver(() => refreshLanguage()).observe(document.body, {
      attributes: true, attributeFilter: ['data-lang']
    });
  }
  window.addEventListener('storage', (e) => { if (e.key === 'mw_lang') refreshLanguage(); });
})();
