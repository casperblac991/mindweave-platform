(() => {
  'use strict';

  /* Dynamic: language can switch without a reload (homepage selector). */
  function currentLanguage() {
    try { const q = new URLSearchParams(location.search).get('lang'); if (['ar','en','es','fr'].includes(q)) return q; const v = localStorage.getItem('mw_lang'); if (['ar','en','es','fr'].includes(v)) return v; } catch (e) {}
    const doc = (document.documentElement.lang || 'ar').split('-')[0].toLowerCase();
    return ['ar','en','es','fr'].includes(doc) ? doc : 'ar';
  }
  let language = currentLanguage();
  const copyByLang = {
    ar: { title: 'مساعد MindWeave', subtitle: 'اسأل عن العروض والأسعار والمنتجات — أو أي سؤال.', placeholder: 'اكتب سؤالك…', send: 'إرسال', greeting: 'مرحباً! اسألني عن العروض المجانية والمدفوعة، الأسعار، أو أي سؤال عن تعلّم الذكاء الاصطناعي والأوامر.', loading: 'جارٍ التفكير…', unavailable: 'المساعد غير متاح مؤقتاً. تستطيع متابعة استكشاف المنصة بشكل طبيعي.', clear: 'مسح المحادثة', close: 'إغلاق', open: 'مساعد MindWeave' },
    en: { title: 'MindWeave Assistant', subtitle: 'Ask about products, the library, or the creator program.', placeholder: 'Ask a question…', send: 'Send', greeting: 'Hello! How can I help you explore MindWeave today?', loading: 'Thinking…', unavailable: 'The assistant is temporarily unavailable. You can keep exploring the platform normally.', clear: 'Clear chat', close: 'Close', open: 'MindWeave Assistant' },
    es: { title: 'Asistente MindWeave', subtitle: 'Pregunta sobre productos, la biblioteca o el programa de creadores.', placeholder: 'Escribe tu pregunta…', send: 'Enviar', greeting: '¡Hola! ¿Cómo puedo ayudarte a explorar MindWeave?', loading: 'Pensando…', unavailable: 'El asistente no está disponible temporalmente. Puedes seguir explorando la plataforma.', clear: 'Limpiar chat', close: 'Cerrar', open: 'Asistente MindWeave' },
    fr: { title: 'Assistant MindWeave', subtitle: 'Posez une question sur les produits, la bibliothèque ou le programme créateurs.', placeholder: 'Écrivez votre question…', send: 'Envoyer', greeting: 'Bonjour ! Comment puis-je vous aider à explorer MindWeave ?', loading: 'Réflexion…', unavailable: 'L’assistant est temporairement indisponible. Vous pouvez continuer à explorer la plateforme.', clear: 'Effacer', close: 'Fermer', open: 'Assistant MindWeave' },
  };
  let text = copyByLang[language] || copyByLang.en;
  const chipsByLang = {
    ar: ['شنو العروض المجانية؟', 'كيفاش نشري وشنو الأسعار؟', 'بغيت نتعلم هندسة الأوامر، منين نبدا؟'],
    en: ['What are the free offers?', 'How do I buy and what are the prices?', 'How do I start learning prompt engineering?'],
    es: ['¿Cuáles son las ofertas gratuitas?', '¿Cómo compro y cuáles son los precios?', '¿Cómo empiezo a aprender ingeniería de prompts?'],
    fr: ['Quelles sont les offres gratuites ?', 'Comment acheter et quels sont les prix ?', 'Comment débuter en ingénierie de prompts ?'],
  };
  const storageKey = () => `mindweave-ai-chat-v1-${language}`;
  let history = [];

  const style = document.createElement('style');
  style.textContent = `
    .mw-ai-toggle{position:fixed;z-index:9998;bottom:22px;inset-inline-end:22px;width:58px;height:58px;border:0;border-radius:50%;background:linear-gradient(135deg,#00d4ff,#7c3aed);color:#041018;box-shadow:0 14px 34px rgba(0,212,255,.28);font-size:24px;cursor:pointer}
    .mw-ai-panel{position:fixed;z-index:9999;bottom:92px;inset-inline-end:22px;width:min(390px,calc(100vw - 28px));height:min(560px,calc(100vh - 120px));display:none;flex-direction:column;overflow:hidden;background:#081322;color:#e8f4fd;border:1px solid rgba(0,212,255,.3);border-radius:20px;box-shadow:0 24px 64px rgba(0,0,0,.42);font-family:inherit;text-align:start}
    .mw-ai-panel.is-open{display:flex}.mw-ai-head{display:flex;align-items:flex-start;gap:10px;padding:16px;background:linear-gradient(135deg,rgba(0,212,255,.14),rgba(124,58,237,.17));border-bottom:1px solid rgba(0,212,255,.18)}.mw-ai-mark{display:grid;place-items:center;flex:0 0 auto;width:35px;height:35px;border-radius:11px;background:#00d4ff;color:#041018}.mw-ai-title{font-weight:900;font-size:15px}.mw-ai-subtitle{margin-top:2px;color:#a9c0d1;font-size:11px;line-height:1.45}.mw-ai-head-actions{display:flex;gap:5px;margin-inline-start:auto}.mw-ai-icon{width:29px;height:29px;padding:0;border:1px solid rgba(232,244,253,.22);border-radius:8px;background:transparent;color:#e8f4fd;cursor:pointer}.mw-ai-messages{display:flex;flex:1;flex-direction:column;gap:10px;overflow:auto;padding:14px}.mw-ai-message{max-width:86%;padding:10px 12px;border-radius:13px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;line-height:1.65}.mw-ai-message.assistant{align-self:flex-start;background:#102238;border:1px solid rgba(0,212,255,.12)}.mw-ai-message.user{align-self:flex-end;background:#00d4ff;color:#041018}.mw-ai-message.status{align-self:center;background:rgba(255,190,75,.1);color:#ffe4ab;font-size:12px}.mw-ai-chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px 0;background:#07101c}.mw-ai-chip{border:1px solid rgba(0,212,255,.4);background:rgba(0,212,255,.08);color:#e8f4fd;border-radius:999px;padding:6px 10px;font:inherit;font-size:12px;cursor:pointer}.mw-ai-form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(0,212,255,.16);background:#07101c}.mw-ai-input{min-width:0;flex:1;padding:10px 11px;border:1px solid rgba(0,212,255,.25);border-radius:10px;background:#0b1b2d;color:#e8f4fd;font:inherit;font-size:13px;outline:none}.mw-ai-input:focus{border-color:#00d4ff}.mw-ai-send{padding:9px 12px;border:0;border-radius:10px;background:#00d4ff;color:#041018;font:inherit;font-weight:800;cursor:pointer}.mw-ai-send:disabled,.mw-ai-input:disabled{opacity:.58;cursor:not-allowed}@media(max-width:520px){.mw-ai-toggle{bottom:16px;inset-inline-end:16px}.mw-ai-panel{bottom:82px;inset-inline-end:14px}}
  `;
  document.head.appendChild(style);

  const toggle = document.createElement('button');
  toggle.className = 'mw-ai-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-label', text.open);
  toggle.textContent = '✦';

  const panel = document.createElement('section');
  panel.className = 'mw-ai-panel';
  panel.setAttribute('aria-label', text.title);
  panel.innerHTML = `
    <div class="mw-ai-head"><div class="mw-ai-mark">✦</div><div><div class="mw-ai-title"></div><div class="mw-ai-subtitle"></div></div><div class="mw-ai-head-actions"><button class="mw-ai-icon mw-ai-clear" type="button" aria-label="${text.clear}">↺</button><button class="mw-ai-icon mw-ai-close" type="button" aria-label="${text.close}">×</button></div></div>
    <div class="mw-ai-messages" aria-live="polite"></div>
    <div class="mw-ai-chips">${chipsByLang[language].map((q) => `<button class="mw-ai-chip" type="button">${q}</button>`).join('')}</div>
    <form class="mw-ai-form"><input class="mw-ai-input" maxlength="1400" autocomplete="off"><button class="mw-ai-send" type="submit"></button></form>`;
  panel.querySelector('.mw-ai-title').textContent = text.title;
  panel.querySelector('.mw-ai-subtitle').textContent = text.subtitle;
  panel.querySelector('.mw-ai-input').placeholder = text.placeholder;
  panel.querySelector('.mw-ai-send').textContent = text.send;
  document.body.append(panel, toggle);

  const messages = panel.querySelector('.mw-ai-messages');
  const form = panel.querySelector('.mw-ai-form');
  const input = panel.querySelector('.mw-ai-input');
  const send = panel.querySelector('.mw-ai-send');

  function loadHistory() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey()) || '[]');
      history = Array.isArray(saved) ? saved.filter((item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string').slice(-12) : [];
    } catch { history = []; }
  }
  function saveHistory() {
    try { sessionStorage.setItem(storageKey(), JSON.stringify(history.slice(-12))); } catch { /* local storage is optional */ }
  }

  /* Assistant replies arrive as Markdown; render it instead of showing raw
     ## / ** / - markers. Escape first, then convert a safe subset. */
  function renderMarkdown(content) {
    const labels = {
      ar: { store: 'المتجر', library: 'المكتبة المجانية', 'prompt-lab': 'Prompt Lab', blog: 'المدونة', cart: 'السلة', 'free-arabic-prompts': '10 أوامر عربية مجانية', 'free-starter': '10 أوامر مجانية', 'ai-tools-finder': 'باحث أدوات AI', 'ai-roi-calculator': 'حاسبة جدوى AI', creators: 'برنامج المبدعين', terms: 'الشروط والاسترداد', contact: 'تواصل معنا', faq: 'الأسئلة الشائعة', login: 'تسجيل الدخول', signup: 'إنشاء حساب', about: 'من نحن', privacy: 'سياسة الخصوصية' },
      en: { store: 'Store', library: 'Free Library', 'prompt-lab': 'Prompt Lab', blog: 'Blog', cart: 'Cart', 'free-arabic-prompts': 'Free Arabic Prompts', 'free-starter': '10 Free Prompts', 'ai-tools-finder': 'AI Tools Finder', 'ai-roi-calculator': 'AI ROI Calculator', creators: 'Creator Program', terms: 'Terms & refunds', contact: 'Contact us', faq: 'FAQ', login: 'Log in', signup: 'Sign up', about: 'About', privacy: 'Privacy Policy' },
      es: { store: 'Tienda', library: 'Biblioteca gratuita', 'prompt-lab': 'Prompt Lab', blog: 'Blog', cart: 'Carrito', 'free-arabic-prompts': 'Prompts árabes gratis', 'free-starter': '10 prompts gratis', 'ai-tools-finder': 'Buscador de herramientas IA', 'ai-roi-calculator': 'Calculadora ROI IA', creators: 'Programa de creadores', terms: 'Términos y reembolsos', contact: 'Contacto', faq: 'Preguntas frecuentes', login: 'Entrar', signup: 'Registro', about: 'Nosotros', privacy: 'Privacidad' },
      fr: { store: 'Boutique', library: 'Bibliothèque gratuite', 'prompt-lab': 'Prompt Lab', blog: 'Blog', cart: 'Panier', 'free-arabic-prompts': 'Prompts arabes gratuits', 'free-starter': '10 prompts gratuits', 'ai-tools-finder': 'Outils IA', 'ai-roi-calculator': 'Calculateur ROI IA', creators: 'Programme créateurs', terms: 'Conditions et remboursements', contact: 'Contact', faq: 'FAQ', login: 'Connexion', signup: 'Inscription', about: 'À propos', privacy: 'Confidentialité' },
    }[language] || {};
    const withLang = (h) => (language !== 'ar' && !/[?&]lang=/.test(h))
      ? h + (h.includes('?') ? '&' : '?') + 'lang=' + language : h;
    const anchor = (href, label) => {
      const internal = href.startsWith('/') || /^[a-z-]+\.html/.test(href) || href.startsWith('https://mindweave.store');
      const h = internal ? withLang(href) : href;
      return internal
        ? '<a href="' + h + '" style="color:#00d4ff">' + label + '</a>'
        : '<a href="' + h + '" target="_blank" rel="noopener noreferrer" style="color:#00d4ff">' + label + '</a>';
    };
    const inline = (v) => {
      /* Protect finished anchors: the bare-path pass below used to match
         /store inside href="/store" and nest a second anchor, showing the
         raw path. Swap anchors for placeholders, restore at the end. */
      const saved = [];
      let s = v.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[A-Za-z0-9._~!$&'()*+,;=:@%\/?#-]*)\)/g,
        (m, text, href) => { saved.push(anchor(href, text)); return '\u0001' + (saved.length - 1) + '\u0002'; });
      s = s
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/__([^_]+)__/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^\s*][^*]*)\*/g, '$1<em>$2</em>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/(https:\/\/[^\s"'<]+|\/(?:prompt-lab|library|store|blog|cart|free-arabic-prompts|free-starter|ai-tools-finder|ai-roi-calculator|creators|terms|contact|faq|login|signup|about|privacy)(?:\?[^\s"'<]*)?|\b[a-z-]+\.html(?:\?[^\s"'<]*)?)/g,
          (m, href) => {
            const clean = href.replace(/[.,;:!?]+$/, '');
            const tail = href.slice(clean.length);
            const key = clean.replace(/^https:\/\/mindweave\.store/, '').replace(/^\//, '').replace(/\.html$/, '').split('?')[0];
            const label = labels[key] || (clean.startsWith('https://') ? clean.replace(/^https:\/\//, '') : key);
            saved.push(anchor(clean.startsWith('/') || clean.startsWith('https://') ? clean : '/' + clean.replace(/\.html(?=\?|$)/, ''), label));
            return '\u0001' + (saved.length - 1) + '\u0002' + tail;
          });
      return s.replace(/\u0001(\d+)\u0002/g, (m, i) => saved[+i]);
    };
    const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    let html = '', inList = false;
    String(content).split(/\n/).forEach((raw) => {
      const line = esc(raw).trim();
      const isItem = /^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line);
      if (isItem && !inList) { html += '<ul>'; inList = true; }
      if (!isItem && inList) { html += '</ul>'; inList = false; }
      if (!line) return;
      if (/^#{1,6}\s+/.test(line)) html += '<h4>' + inline(line.replace(/^#{1,6}\s+/, '')) + '</h4>';
      else if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) html += '<hr>';
      else if (/^&gt;\s?/.test(line)) html += '<blockquote>' + inline(line.replace(/^&gt;\s?/, '')) + '</blockquote>';
      else if (isItem) html += '<li>' + inline(line.replace(/^([- *•]|\d+[.)])\s+/, '')) + '</li>';
      else html += '<div>' + inline(line) + '</div>';
    });
    if (inList) html += '</ul>';
    return html;
  }
  function addMessage(role, content, extraClass = '') {
    const item = document.createElement('div');
    item.className = `mw-ai-message ${role}${extraClass ? ` ${extraClass}` : ''}`;
    item.innerHTML = renderMarkdown(content);
    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
    return item;
  }
  function renderHistory() {
    messages.replaceChildren();
    if (!history.length) addMessage('assistant', text.greeting);
    else history.forEach((item) => addMessage(item.role, item.content));
  }
  function setBusy(busy) { input.disabled = busy; send.disabled = busy; }

  toggle.addEventListener('click', () => { panel.classList.toggle('is-open'); if (panel.classList.contains('is-open')) input.focus(); });
  panel.querySelector('.mw-ai-close').addEventListener('click', () => panel.classList.remove('is-open'));
  panel.querySelector('.mw-ai-clear').addEventListener('click', () => { history = []; saveHistory(); renderHistory(); });

  panel.querySelectorAll('.mw-ai-chip').forEach((chip) => chip.addEventListener('click', () => { input.value = chip.textContent; form.requestSubmit(); }));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    applyLanguage();
    const question = input.value.trim();
    if (!question) return;
    input.value = '';
    addMessage('user', question);
    const priorHistory = history.slice(-6);
    history.push({ role: 'user', content: question });
    saveHistory();
    setBusy(true);
    const pending = addMessage('assistant', text.loading, 'status');
    try {
      const response = await fetch((window.ENV && window.ENV.ASSISTANT_ENDPOINT) || '/api/assistant', {
        method: 'POST',
        signal: AbortSignal.timeout(20000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: question, language, history: priorHistory }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.answer) throw new Error(data.message || text.unavailable);
      pending.remove();
      history.push({ role: 'assistant', content: data.answer });
      saveHistory();
      addMessage('assistant', data.answer);
    } catch (error) {
      // Client-side fallback: the bot always answers, even offline or when
      // the server AI is not configured.
      const local = window.MW_CONFIG && window.MW_CONFIG.localAssistantAnswer;
      const localNote = {
        ar: 'ملاحظة: هذا رد محلي احتياطي من متصفحك، ماشي ذكاء اصطناعي حقيقي — المساعد الذكي غير متاح الآن.\n\n',
        en: 'Note: this is a local fallback reply from your browser, not real AI — the AI assistant is unavailable right now.\n\n',
        es: 'Nota: esta es una respuesta local de reserva de tu navegador, no IA real: el asistente de IA no está disponible ahora.\n\n',
        fr: 'Note : ceci est une réponse locale de secours de votre navigateur, pas une vraie IA — l’assistant IA est indisponible pour le moment.\n\n',
      }[language] || '';
      const answer = localNote + (local ? local(question, language)
        : (language === 'ar'
          ? 'أقدر أوجهك داخل MindWeave: [المتجر](/store)، [المكتبة المجانية](/library)، [Prompt Lab](/prompt-lab)، و[المدونة](/blog).'
          : language === 'es'
          ? 'Puedo orientarte en MindWeave: [tienda](/store), [biblioteca gratuita](/library), [Prompt Lab](/prompt-lab) y [blog](/blog).'
          : language === 'fr'
          ? 'Je peux vous orienter dans MindWeave : [boutique](/store), [bibliothèque gratuite](/library), [Prompt Lab](/prompt-lab) et [blog](/blog).'
          : 'I can point you around MindWeave: [Store](/store), [Free Library](/library), [Prompt Lab](/prompt-lab), and [Blog](/blog).'));
      pending.remove();
      history.push({ role: 'assistant', content: answer });
      saveHistory();
      addMessage('assistant', answer);
    } finally { setBusy(false); input.focus(); }
  });

  function applyLanguage() {
    language = currentLanguage();
    text = copyByLang[language] || copyByLang.en;
    toggle.setAttribute('aria-label', text.open);
    panel.setAttribute('aria-label', text.title);
    panel.querySelector('.mw-ai-title').textContent = text.title;
    panel.querySelector('.mw-ai-subtitle').textContent = text.subtitle;
    panel.querySelector('.mw-ai-input').placeholder = text.placeholder;
    panel.querySelector('.mw-ai-send').textContent = text.send;
    panel.querySelector('.mw-ai-clear').setAttribute('aria-label', text.clear);
    panel.querySelector('.mw-ai-close').setAttribute('aria-label', text.close);
    panel.querySelectorAll('.mw-ai-chip').forEach((chip, i) => { chip.textContent = chipsByLang[language][i] || chip.textContent; });
    if (!history.length) renderHistory();
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('.lang-option')) setTimeout(applyLanguage, 0);
  });
  document.addEventListener('mw:languagechange', () => setTimeout(applyLanguage, 0));
  if (document.body) {
    new MutationObserver(() => applyLanguage()).observe(document.body, {
      attributes: true, attributeFilter: ['data-lang']
    });
  }
  window.addEventListener('storage', (e) => { if (e.key === 'mw_lang') applyLanguage(); });

  loadHistory();
  renderHistory();
})();
