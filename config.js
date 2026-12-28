/* MindWeave public client configuration.
   Only public values belong here: the Supabase anon key is designed for
   browser use and is already shipped in the pages. Never put service-role
   keys, AI provider keys, or any other secret in this file.
   Pages may set window.ENV before loading this file to override a value;
   anything missing falls back to the defaults below so the site (and its
   client-side bots) keeps working even if an inline ENV block is absent. */
(function () {
  'use strict';

  var defaults = {
    SUPABASE_URL: 'https://mtirzcuntupkuavmjtcv.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im10aXJ6Y3VudHVwa3Vhdm1qdGN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMDEwNjEsImV4cCI6MjA5Mjc3NzA2MX0.npI70eZJU5PB-Si0cST_iYJnRFzomn8tBx1IeVU7wHU',
    API_BASE: '',
    ASSISTANT_ENDPOINT: '/api/assistant',
    PROMPT_ENDPOINT: '/api/prompt/enhance',
    GA_MEASUREMENT_ID: 'G-JPL2X4S8LJ'
  };

  window.ENV = window.ENV || {};
  Object.keys(defaults).forEach(function (key) {
    if (!window.ENV[key]) window.ENV[key] = defaults[key];
  });

  function currentLang() {
    try {
      var saved = localStorage.getItem('mw_lang');
      if (saved === 'ar' || saved === 'en' || saved === 'es' || saved === 'fr') return saved;
    } catch (e) { /* storage optional */ }
    return 'ar';
  }

  function isArabic(text) {
    return /[\u0600-\u06FF]/.test(String(text || ''));
  }

  /* ---- Client-side bot fallbacks ---------------------------------------
     Used when /api/assistant or /api/prompt/enhance is unreachable or the
     server has no AI key configured, so the bots always answer instead of
     showing an error. Answers only point at things that exist on the site. */
  function localAssistantAnswer(question, lang) {
    var q = String(question || '').toLowerCase();
    if (lang === 'es') {
      return 'Puedo orientarte en MindWeave: [tienda](/store) con el pack de prompts ($19.99), la plantilla Notion ($29.99) y la guía de prompts ($14.99), además de libros en Gumroad desde $2.99 (precio final allí); [biblioteca gratuita](/library); [Prompt Lab](/prompt-lab) para mejorar prompts; y [blog](/blog). El reembolso se rige por los [términos](/terms) y el programa de creadores está en preparación, con comisión fijada por escrito antes de cualquier venta.';
    }
    if (lang === 'fr') {
      return 'Je peux vous orienter dans MindWeave : [boutique](/store) — pack de prompts ChatGPT $19.99, modèle Notion $29.99, guide de prompts $14.99, et livres Gumroad de $2.99 à $7.49 (prix final affiché là-bas) ; [bibliothèque gratuite](/library) ; [Prompt Lab](/prompt-lab) pour améliorer vos prompts ; et [blog](/blog). Les remboursements suivent les [conditions](/terms).';
    }
    var ar = lang === 'ar' || (lang !== 'en' && isArabic(question));
    function pick(a, e) { return ar ? a : e; }
    if (/سلام|مرحب|هاي|hello|hi\b|hey/.test(q)) {
      return pick(
        'مرحباً بك في MindWeave. أقدر أساعدك في: [المنتجات والأسعار](/store)، [الموارد المجانية القابلة للتحميل](/library)، [تحسين الأوامر](/prompt-lab)، أو [المقالات](/blog). ما الذي تبحث عنه؟',
        'Welcome to MindWeave. I can help with [products and prices](/store), [free downloadable resources](/library), [improving prompts](/prompt-lab), or [articles](/blog). What are you looking for?');
    }
    if (/سعر|أسعار|شراء|منتج|متجر|price|buy|product|store|cost/.test(q)) {
      return pick(
        'الأسعار المعروضة في [المتجر](/store): حزمة أوامر ChatGPT الاحترافية $19.99، قالب Notion لإدارة المشاريع $29.99، ودليل هندسة الأوامر $14.99، وكتب على Gumroad من $2.99 إلى $7.49 (السعر النهائي يظهر هناك عند الشراء). افتح صفحة أي منتج لقراءة تفاصيله قبل الشراء، وراجع [شروط الاسترداد](/terms).',
        'Prices shown in the [Store](/store): Professional ChatGPT Prompt Bundle $19.99, AI Project Management Notion Template $29.99, Prompt Engineering Guide $14.99, and Gumroad books from $2.99 to $7.49 (final price shown there at checkout). Open a product page for details before buying, and see [Terms & refunds](/terms).');
    }
    if (/مجاني|تحميل|مكتبة|free|download|library/.test(q)) {
      return pick(
        'في [المكتبة المجانية](/library) توجد ملفات قابلة للتحميل مباشرة بصيغتي PDF ونص: دليل المبتدئين في ChatGPT، أوامر Midjourney عملية، وقالب Notion لتنظيم العمل. وهناك أيضاً [10 أوامر مجانية](/free-starter).',
        'The [Free Library](/library) has direct PDF and text downloads: a ChatGPT beginner guide, practical Midjourney prompts, and a Notion workflow template. There are also [10 free prompts](/free-starter).');
    }
    if (/أمر|اوامر|prompt|lab|تحسين/.test(q)) {
      return pick(
        'جرّب [Prompt Lab](/prompt-lab): اكتب مسودة الأمر وحدد المهمة والجمهور وشكل الناتج، وستحصل على نسخة أوضح قابلة للنسخ. نصيحة سريعة: حدد الدور والسياق والقيود ومعيار جودة النتيجة.',
        'Try [Prompt Lab](/prompt-lab): paste a draft prompt, set the task, audience, and output format, and get a clearer version you can copy. Quick tip: specify the role, context, constraints, and what a good result looks like.');
    }
    if (/مبدع|بيع|عمولة|creator|sell|commission/.test(q)) {
      return pick(
        'برنامج المبدعين في [صفحة المبدعين](/creators) قيد الإعداد: يمكنك تقديم طلب لبيع أوامرك وقوالبك، وتُحدد العمولة والشروط في اتفاق مكتوب قبل أي بيع.',
        'The [Creator Program](/creators) is in preparation: you can apply to sell your prompts and templates, and commission and terms are set in a written agreement before any sale.');
    }
    if (/استرداد|refund|استرجاع/.test(q)) {
      return pick(
        'سياسة الاسترداد موضحة في [الشروط](/terms): إذا لم يُسلَّم المنتج الرقمي أو كان به عيب تقني، نصلحه أو نسترد خلال 30 يوماً وفق الشروط. تواصل معنا من [صفحة التواصل](/contact) مع تفاصيل الطلب.',
        'The refund policy is in [Terms & refunds](/terms): if a digital product is not delivered or has a technical defect, we repair or refund within 30 days, per the terms. Contact us via [Contact](/contact) with your order details.');
    }
    if (/تواصل|اتصال|دعم|contact|support|email|بريد/.test(q)) {
      return pick(
        'يمكنك مراسلتنا من [صفحة التواصل](/contact)، أو عبر إنستغرام @casperblac991 وفيسبوك (الروابط في أسفل الصفحة الرئيسية).',
        'You can reach us via [Contact](/contact), or on Instagram @casperblac991 and Facebook (links at the bottom of the home page).');
    }
    if (/مقال|مدونة|blog|article/.test(q)) {
      return pick(
        'المدونة في [صفحة المدونة](/blog) وفيها مقالات عملية عن أدوات الذكاء الاصطناعي وهندسة الأوامر والتسويق والبرمجة. افتح أي مقال لقراءة النص الكامل.',
        'The [Blog](/blog) has practical articles on AI tools, prompt engineering, marketing, and coding. Open any article to read the full text.');
    }
    if (/حساب|تسجيل|دخول|login|signup|sign up|account/.test(q)) {
      return pick(
        'إنشاء الحساب من [صفحة التسجيل](/signup) وتسجيل الدخول من [صفحة الدخول](/login). الحساب اختياري لتصفح المتجر والمكتبة والمدونة.',
        'Create an account at [Sign up](/signup) or sign in at [Log in](/login). An account is optional for browsing the store, library, and blog.');
    }
    return pick(
      'أقدر أوجهك داخل MindWeave: [المتجر](/store) للمنتجات، [المكتبة المجانية](/library) للتحميلات المجانية، [Prompt Lab](/prompt-lab) لتحسين الأوامر، و[المدونة](/blog) للمقالات. اكتب كلمة مثل «سعر» أو «مجاني» أو «أمر» وسأدلك مباشرة.',
      'I can point you around MindWeave: [Store](/store) for products, [Free Library](/library) for free downloads, [Prompt Lab](/prompt-lab) to improve prompts, and [Blog](/blog) for articles. Try asking about prices, free resources, or prompts.');
  }

  function localPromptEnhance(prompt, lang, options) {
    var text = String(prompt || '').trim();
    var ar = lang === 'ar' || (lang !== 'en' && isArabic(text));
    var opts = options || {};
    if (ar) {
      return [
        'تصرّف كخبير عملي في هذا المجال، وساعدني في تنفيذ المهمة التالية بدقة.',
        '',
        'المهمة: ' + text,
        opts.task ? 'نوع العمل: ' + opts.task : '',
        opts.audience ? 'الجمهور المستهدف: ' + opts.audience : 'الجمهور المستهدف: حدّده من سياق المهمة واذكره في بداية الناتج.',
        'شكل الناتج: ' + (opts.format || 'نص منظم بعناوين ونقاط واضحة'),
        opts.constraints ? 'قيود يجب الالتزام بها: ' + opts.constraints : 'قيود: لغة واضحة، دون مبالغة أو ادعاءات غير موثقة، وأمثلة عملية عند الحاجة.',
        '',
        'قبل الإجابة النهائية: تحقق من اكتمال المطلوب، واذكر أي افتراضات اعتمدت عليها، واختم بخطوة تالية واحدة قابلة للتنفيذ.'
      ].filter(Boolean).join('\n');
    }
    if (lang === 'es') {
      return [
        'Actúa como un experto práctico en este campo y ayúdame a completar la siguiente tarea con precisión.',
        '',
        'Tarea: ' + text,
        opts.task ? 'Tipo de trabajo: ' + opts.task : '',
        opts.audience ? 'Audiencia: ' + opts.audience : 'Audiencia: dedúcela del contexto e indícala al inicio.',
        'Formato de salida: ' + (opts.format || 'texto estructurado con títulos y puntos claros'),
        opts.constraints ? 'Restricciones: ' + opts.constraints : 'Restricciones: lenguaje claro, sin exagerar ni afirmaciones sin verificar, con ejemplos prácticos.',
        '',
        'Antes de la respuesta final: comprueba que todo está cubierto, indica tus suposiciones y termina con un paso siguiente concreto.'
      ].filter(Boolean).join('\n');
    }
    return [
      'Act as a practical expert in this field and help me complete the following task precisely.',
      '',
      'Task: ' + text,
      opts.task ? 'Work type: ' + opts.task : '',
      opts.audience ? 'Target audience: ' + opts.audience : 'Target audience: infer it from the task and state it at the start of the output.',
      'Output format: ' + (opts.format || 'structured text with clear headings and bullet points'),
      opts.constraints ? 'Constraints: ' + opts.constraints : 'Constraints: clear language, no hype or unverified claims, practical examples where useful.',
      '',
      'Before the final answer: check the request is fully covered, state any assumptions you made, and end with one concrete next step.'
    ].filter(Boolean).join('\n');
  }

  window.MW_CONFIG = {
    env: window.ENV,
    currentLang: currentLang,
    localAssistantAnswer: localAssistantAnswer,
    localPromptEnhance: localPromptEnhance
  };

  /* ---- Shared header fixes: logo order + mobile overlap ---------------- */
  var style = document.createElement('style');
  style.textContent = [
    'nav .logo, footer .logo { direction: ltr; unicode-bidi: isolate; white-space: nowrap; }',
    'nav .logo-icon { flex: 0 0 auto; }',
    '.mw-lang-toggle { background: rgba(255,255,255,.05); border: 1px solid rgba(0,212,255,.35); color: #E8F4FD; padding: .5rem .8rem; border-radius: 8px; cursor: pointer; font: inherit; font-weight: 700; white-space: nowrap; }',
    '@media (max-width: 1024px) {',
    '  body > nav { padding: 0 .75rem !important; gap: .5rem !important; height: 64px !important; min-height: 64px !important; }',
    '  body > nav .nav-links, body > nav .search-container { display: none !important; }',
    '  body > nav .logo { font-size: 1.12rem !important; min-width: 0; }',
    '  body > nav .logo-icon { width: 34px !important; height: 34px !important; font-size: 1rem !important; }',
    '  body > nav .nav-buttons { gap: .4rem !important; min-width: 0; flex-wrap: nowrap; }',
    '  body > nav .nav-buttons .btn-primary, body > nav .nav-buttons .btn-outline, body > nav #authButtons { display: none !important; }',
    '  body > nav .lang-btn, body > nav .cart-btn, body > nav .mw-lang-toggle { padding: .45rem .6rem !important; white-space: nowrap; }',
    '  body > nav #currentLangLabel { display: none; }',
    '}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(style);

  /* ---- Common translations + EN/AR toggle for pages without one -------- */
  var dict = {
    ar: {
      'nav.home': 'الرئيسية', 'nav.store': 'المتجر', 'nav.library': 'المكتبة المجانية',
      'nav.blog': 'المدونة', 'nav.creators': 'برنامج المبدعين', 'nav.cart': 'السلة',
      'nav.free': '🎁 10 أوامر مجانية', 'footer.desc': 'منصة عربية لأوامر الذكاء الاصطناعي والقوالب الرقمية والموارد العملية.',
      'footer.platform': 'المنصة', 'footer.support': 'الدعم', 'footer.legal': 'قانوني',
      'footer.contact': 'تواصل معنا', 'footer.faq': 'الأسئلة الشائعة',
      'footer.privacy': 'سياسة الخصوصية', 'footer.terms': 'شروط الاستخدام', 'footer.about': 'من نحن',
      'store.title': 'متجر المنتجات الرقمية', 'store.subtitle': 'أدوات وأوامر ذكاء اصطناعي عملية لتسريع عملك',
      'filter.all': 'الكل', 'filter.prompts': 'أوامر AI', 'filter.design': 'تصميم',
      'filter.notion': 'Notion', 'filter.ebooks': 'كتب إلكترونية',
      'library.title': 'المكتبة المجانية', 'library.subtitle': 'موارد مجانية قابلة للتحميل مباشرة بصيغتي PDF ونص',
      'blog.title': 'مدونة MindWeave', 'blog.subtitle': 'مقالات عملية في عالم الذكاء الاصطناعي'
    },
    en: {
      'nav.home': 'Home', 'nav.store': 'Store', 'nav.library': 'Free Library',
      'nav.blog': 'Blog', 'nav.creators': 'Creator Program', 'nav.cart': 'Cart',
      'nav.free': '🎁 10 Free Prompts', 'footer.desc': 'An Arabic platform for AI prompts, digital templates, and practical resources.',
      'footer.platform': 'Platform', 'footer.support': 'Support', 'footer.legal': 'Legal',
      'footer.contact': 'Contact us', 'footer.faq': 'FAQ',
      'footer.privacy': 'Privacy Policy', 'footer.terms': 'Terms of Use', 'footer.about': 'About',
      'store.title': 'Digital Products Store', 'store.subtitle': 'Practical AI tools and prompts to speed up your work',
      'filter.all': 'All', 'filter.prompts': 'AI Prompts', 'filter.design': 'Design',
      'filter.notion': 'Notion', 'filter.ebooks': 'E-books',
      'library.title': 'Free Library', 'library.subtitle': 'Free resources you can download directly as PDF or text',
      'blog.title': 'MindWeave Blog', 'blog.subtitle': 'Practical articles about AI'
    },
    es: {
      'nav.home': 'Inicio', 'nav.store': 'Tienda', 'nav.library': 'Biblioteca gratuita',
      'nav.blog': 'Blog', 'nav.creators': 'Programa de creadores', 'nav.cart': 'Carrito',
      'nav.free': '🎁 10 prompts gratis', 'footer.desc': 'Plataforma árabe de prompts de IA, plantillas digitales y recursos prácticos.',
      'footer.platform': 'Plataforma', 'footer.support': 'Soporte', 'footer.legal': 'Legal',
      'footer.contact': 'Contáctanos', 'footer.faq': 'Preguntas frecuentes',
      'footer.privacy': 'Política de privacidad', 'footer.terms': 'Términos de uso', 'footer.about': 'Nosotros',
      'store.title': 'Tienda de productos digitales', 'store.subtitle': 'Herramientas y prompts de IA prácticos para trabajar más rápido',
      'filter.all': 'Todos', 'filter.prompts': 'Prompts de IA', 'filter.design': 'Diseño',
      'filter.notion': 'Notion', 'filter.ebooks': 'Libros electrónicos',
      'library.title': 'Biblioteca gratuita', 'library.subtitle': 'Recursos gratuitos para descargar en PDF o texto',
      'blog.title': 'Blog de MindWeave', 'blog.subtitle': 'Artículos prácticos sobre IA'
    }
  };

  function applyCommonLanguage(lang) {
    var table = dict[lang] || dict.ar;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var value = table[el.getAttribute('data-i18n')];
      if (value) el.textContent = value;
    });
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (document.body) document.body.setAttribute('data-lang', lang);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var lang = currentLang();
    /* Pages with their own translator (index/article/store) keep control of
       their full text; common keys are still safe to apply everywhere. */
    if (lang === 'en' || lang === 'ar' || lang === 'es') applyCommonLanguage(lang);

    var nav = document.querySelector('nav');
    if (!nav) return;
    if (document.getElementById('langToggle') || document.getElementById('langBtn')) return;
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'mw-lang-toggle';
    toggle.id = 'langToggle';
    toggle.textContent = lang === 'ar' ? 'EN' : 'عربي';
    toggle.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    toggle.addEventListener('click', function () {
      var next = currentLang() === 'ar' ? 'en' : 'ar';
      try { localStorage.setItem('mw_lang', next); } catch (e) { /* ignore */ }
      window.location.reload();
    });
    var holder = nav.querySelector('.nav-buttons') || nav;
    holder.appendChild(toggle);
  });
})();
