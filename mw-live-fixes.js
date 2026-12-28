/* MindWeave thorough fixes 2026-12-21: AR/EN/ES for every visible string,
   hamburger menu (signup/login inside), section-order safety net,
   Gumroad external disclosure, digital-cart dedupe (id or object carts). */
(() => {
  'use strict';
  /* Language is dynamic: the homepage selector switches EN/ES/AR without a
     reload, so never capture it once at load (that was the ES leak: the
     observer kept re-applying the load-time language). */
  function currentLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (['ar', 'en', 'es', 'fr'].includes(q)) return q;
    } catch (e) { /* ignore */ }
    let saved = null;
    try { saved = localStorage.getItem('mw_lang'); } catch (e) { /* ignore */ }
    if (['ar', 'en', 'es', 'fr'].includes(saved)) return saved;
    const doc = (document.documentElement.lang || '').split('-')[0].toLowerCase();
    return ['ar', 'en', 'es', 'fr'].includes(doc) ? doc : 'ar';
  }
  let lang = currentLang();
  /* [Arabic source, English, Spanish] — exact visible text nodes. */
  const pairs = [
    ['الرئيسية','Home','Inicio'],['المتجر','Store','Tienda'],['المكتبة المجانية','Free Library','Biblioteca gratuita'],
    ['المكتبة','Library','Biblioteca'],['🎁 10 أوامر مجانية','🎁 10 Free Prompts','🎁 10 prompts gratis'],
    ['10 أوامر مجانية','10 Free Prompts','10 prompts gratis'],['برنامج المبدعين','Creator Program','Programa de creadores'],
    ['المدونة','Blog','Blog'],['السلة','Cart','Carrito'],['سلة التسوق','Cart','Carrito'],
    ['🚀 سجّل حساب مجاناً','🚀 Sign up free','🚀 Registro gratis'],['سجّل حساب مجاناً','Sign up free','Registro gratis'],
    ['🔐 دخول','🔐 Log in','🔐 Entrar'],['دخول','Log in','Entrar'],['إنشاء حساب','Create account','Crear cuenta'],
    ['تسجيل الدخول','Log in','Iniciar sesión'],['الاسم الكامل','Full name','Nombre completo'],
    ['البريد الإلكتروني','Email','Correo electrónico'],['كلمة المرور','Password','Contraseña'],
    ['ليس لديك حساب؟','No account yet?','¿Aún no tienes cuenta?'],['هل لديك حساب بالفعل؟','Already have an account?','¿Ya tienes una cuenta?'],
    ['تواصل معنا','Contact us','Contáctanos'],['الأسئلة الشائعة','FAQ','Preguntas frecuentes'],
    ['سياسة الخصوصية','Privacy Policy','Política de privacidad'],['الخصوصية','Privacy','Privacidad'],
    ['شروط الاستخدام','Terms of Use','Términos de uso'],['الشروط','Terms','Términos'],['من نحن','About','Nosotros'],
    ['المنصة','Platform','Plataforma'],['الدعم','Support','Soporte'],['قانوني','Legal','Legal'],
    ['إعدادات الخصوصية والقياس','Privacy & analytics settings','Privacidad y medición'],
    ['🎁 عروض MindWeave الواضحة','🎁 Clear MindWeave offers','🎁 Ofertas claras de MindWeave'],
    ['ابدأ مجاناً، وادفع فقط إذا اخترت منتجاً مدفوعاً. اسأل مساعد الذكاء الاصطناعي في أسفل الصفحة عن أي عرض أو سؤال.','Start free, and pay only if you choose a paid product. Ask the AI assistant at the bottom of the page about any offer or question.','Empieza gratis y paga solo si eliges un producto de pago. Pregunta al asistente de IA al final de la página sobre cualquier oferta o duda.'],
    ['مجاني','Free','Gratis'],['10 أوامر جاهزة + مكتبة تحميلات + Prompt Lab','10 ready prompts + download library + Prompt Lab','10 prompts listos + biblioteca de descargas + Prompt Lab'],
    ['احصل على المجاني','Get the free pack','Obtén el pack gratis'],['منتجات رقمية','Digital products','Productos digitales'],
    ['حزمة أوامر $19.99 · قالب Notion $29.99 · دليل هندسة الأوامر $14.99','Prompt bundle $19.99 · Notion template $29.99 · Prompt engineering guide $14.99','Pack de prompts $19.99 · Plantilla Notion $29.99 · Guía de ingeniería de prompts $14.99'],
    ['شاهد المتجر','See the store','Ver la tienda'],['اسأل الذكاء الاصطناعي','Ask the AI','Pregunta a la IA'],
    ['أسئلة عن العروض، الأسعار، أو تعلّم الأوامر — جواب فوري داخل الموقع','Questions about offers, prices, or learning prompts — answered inside the site','Dudas sobre ofertas, precios o cómo aprender prompts: respuesta dentro del sitio'],
    ['💬 اسأل المساعد','💬 Ask the assistant','💬 Pregunta al asistente'],
    ['عروض الشركاء أسفل الصفحة خارجية وقد تدفع عمولة للموقع عند إكمال إجراء مؤهل؛ راجع شروط كل عرض قبل المتابعة.','Partner offers below are external and may pay the site a commission for a qualifying action; check each offer’s terms before continuing.','Las ofertas de socios de abajo son externas y pueden pagar una comisión al sitio por una acción válida; revisa las condiciones de cada oferta antes de continuar.'],
    ['منتج رقمي','Digital products','Productos digitales'],['موارد مجانية للتحميل · Free Downloads','Free downloadable resources','Recursos gratuitos para descargar'],
    ['مقال عملي في المدونة · Blog Articles','Practical blog articles','Artículos prácticos del blog'],
    ['مساعد داخل الموقع','On-site assistant','Asistente en el sitio'],['دفع إلكتروني','Online payment','Pago en línea'],
    ['تحديثات مجانية','Free updates','Actualizaciones gratuitas'],['سياسة استرداد وفق الشروط','Refund policy in the terms','Reembolso según los términos'],
    ['توليد أمر','Generate','Generar'],['تحسين أمر','Improve','Mejorar'],['ترجمة','Translate','Traducir'],
    ['📝 وصف احتياجك','📝 Describe your need','📝 Describe tu necesidad'],['عام','General','General'],
    ['تسويق','Marketing','Marketing'],['تصميم','Design','Diseño'],['برمجة','Coding','Programación'],
    ['محتوى','Content','Contenido'],['أعمال','Business','Negocios'],
    ['⚡ توليد أمر احترافي','⚡ Generate a professional prompt','⚡ Generar un prompt profesional'],
    ['🤖 الأمر المُولَّد','🤖 Generated prompt','🤖 Prompt generado'],
    ['سيظهر الأمر المُولَّد هنا...','Your generated prompt will appear here...','Tu prompt generado aparecerá aquí...'],
    ['📋 نسخ','📋 Copy','📋 Copiar'],['💾 حفظ','💾 Save','💾 Guardar'],['💰 بيع في المتجر','💰 Sell in the store','💰 Vender en la tienda'],
    ['🛒 المتجر','🛒 Store','🛒 Tienda'],['منتجات','Featured','Productos'],['مميزة','products','destacados'],
    ['منتجات رقمية احترافية — تحميل فوري','Professional digital products, delivered after checkout as described on each product page','Productos digitales profesionales, entregados tras la compra según cada página de producto'],
    ['الكل','All','Todos'],['🧠 أوامر AI','🧠 AI Prompts','🧠 Prompts de IA'],['🎨 تصميم','🎨 Design','🎨 Diseño'],
    ['📊 Notion','📊 Notion','📊 Notion'],['📚 كتب','📚 Books','📚 Libros'],['💻 برمجة','💻 Coding','💻 Programación'],
    ['عرض جميع المنتجات →','View all products →','Ver todos los productos →'],
    ['عروض الشركاء · Partner Offers','Partner offers','Ofertas de socios'],
    ['عروض متاحة حسب موقعك','Offers available for your location','Ofertas disponibles según tu ubicación'],
    ['تُحمَّل العروض بحسب موقعك بعد الضغط على الزر. قد يحصل الموقع على عمولة عند إكمال إجراء مؤهل عبر أحد الروابط.','Offers load for your location after you tap the button. The site may earn a commission for a qualifying action through a link.','Las ofertas se cargan según tu ubicación al pulsar el botón. El sitio puede ganar una comisión por una acción válida a través de un enlace.'],
    ['العروض مقدمة من جهات خارجية وقد تتطلب تسجيلًا أو إكمال خطوات. راجع الشروط قبل المتابعة.','Offers come from external providers and may require sign-up or extra steps. Check the terms before continuing.','Las ofertas son de proveedores externos y pueden requerir registro o pasos extra. Revisa las condiciones antes de continuar.'],
    ['اعرض العروض المناسبة لبلدك','Show offers for my location','Mostrar ofertas para mi ubicación'],
    ['بالضغط، يرسل متصفحك طلبًا إلى CPAGrip مع بيانات تقنية مثل عنوان IP ونوع المتصفح لتحديد العروض المناسبة لموقعك. كما يُنشأ معرّف عشوائي غير شخصي لتسجيل الإحالات واحتساب التحويلات.','By clicking, your browser requests offers from CPAGrip. Technical data such as your IP address and browser type may be sent to match offers to your location. A random, non-personal ID is also created for referral attribution and conversion tracking.','Al hacer clic, tu navegador solicita ofertas a CPAGrip. Se pueden enviar datos técnicos como tu IP y navegador para adaptar las ofertas a tu ubicación. También se crea un identificador aleatorio y no personal para atribuir referencias y registrar conversiones.'],
    
    ['بالضغط، يرسل متصفحك طلبًا إلى CPAGrip مع بيانات تقنية مثل عنوان IP ونوع المتصفح لتحديد العروض المناسبة لموقعك.','By tapping, your browser sends a request to CPAGrip with technical data such as IP address and browser type to find offers for your location.','Al pulsar, tu navegador envía una solicitud a CPAGrip con datos técnicos como la IP y el tipo de navegador para encontrar ofertas para tu ubicación.'],
    ['✨ لماذا MindWeave؟','✨ Why MindWeave?','✨ ¿Por qué MindWeave?'],['ميزات','Practical features','Funciones prácticas'],
    ['لا تجدها','in one place','en un solo lugar'],['في أي مكان آخر','',''],
    ['جديد','New','Nuevo'],['اختبر وولّد أوامر احترافية مجاناً قبل الشراء','Test and generate professional prompts free before buying','Prueba y genera prompts profesionales gratis antes de comprar'],
    ['منتجات حقيقية','Real products','Productos reales'],
    ['منتجات رقمية تُسلَّم بعد إتمام الشراء وفق تفاصيل كل منتج','Digital products delivered after checkout, as described on each product page','Productos digitales entregados tras la compra, según cada página de producto'],
    ['بيع أوامرك وقوالبك وبرنامج المبدعين قيد الإعداد — تُحدد العمولة كتابةً قبل أي بيع','Sell your prompts and templates. The creator program is in preparation — commission is set in writing before any sale','Vende tus prompts y plantillas. El programa de creadores está en preparación: la comisión se fija por escrito antes de cualquier venta'],
    ['💰 برنامج المبدعين','💰 Creator Program','💰 Programa de creadores'],['حوّل إبداعك','Turn your creativity','Convierte tu creatividad'],
    ['إلى دخل','into income','en ingresos'],
    ['انضم إلى مجتمع المبدعين في MindWeave — بيع أوامرك، قوالبك، وأدواتك الرقمية والعمولة تُحدد في اتفاق مكتوب قبل الإطلاق.','Join the MindWeave creator community — sell your prompts, templates, and digital tools. Commission is set in a written agreement before launch.','Únete a la comunidad de creadores de MindWeave: vende tus prompts, plantillas y herramientas digitales. La comisión se fija en un acuerdo escrito antes del lanzamiento.'],
    ['قيد الإعداد','In preparation','En preparación'],['عمولة المبدع','Creator commission','Comisión del creador'],
    ['التسجيل كمبدع · Free Creator Signup','Free creator signup','Registro de creador gratis'],
    ['🔐 دخول · Login','🔐 Log in','🔐 Entrar'],['🚀 ابدأ مجاناً','🚀 Start free','🚀 Empieza gratis'],
    ['أنشئ حساب مبدع في أقل من دقيقة','Create a creator account in under a minute','Crea una cuenta de creador en menos de un minuto'],
    ['ارفع منتجك الرقمي','Upload your digital product','Sube tu producto digital'],
    ['أوامر AI، قوالب، كتب إلكترونية','AI prompts, templates, e-books','Prompts de IA, plantillas, libros electrónicos'],
    ['ابدأ الكسب','Start earning','Empieza a ganar'],
    ['لا بيع ولا عمولة قبل اتفاق مكتوب وإطلاق رسمي','No sale or commission before a written agreement and official launch','Sin venta ni comisión antes de un acuerdo escrito y el lanzamiento oficial'],
    ['احصل على','Get','Obtén'],['أوافق على استلام رسائل النشرة والتحديثات من MindWeave.','I agree to receive newsletter messages and updates from MindWeave.','Acepto recibir mensajes y novedades del boletín de MindWeave.'],
    ['أسئلة شائعة · Frequently Asked Questions','Frequently Asked Questions','Preguntas frecuentes'],
    ['إزاي أستلم المنتج؟ · How do I receive my product?','How do I receive my product?','¿Cómo recibo mi producto?'],
    ['تُسلَّم المنتجات الرقمية بعد إتمام الشراء وفق تفاصيل صفحة المنتج، وتواصل معنا من صفحة التواصل إن واجهت مشكلة في الاستلام. · Digital products are delivered after checkout as described on the product page; contact us if delivery fails.','Digital products are delivered after checkout as described on the product page; contact us if delivery fails.','Los productos digitales se entregan tras la compra según la página del producto; contáctanos si la entrega falla.'],
    ['أقدر أجرّب قبل الشراء؟ · Can I try before buying?','Can I try before buying?','¿Puedo probar antes de comprar?'],
    ['أيوه، Prompt Lab مجاني لاختبار أوامرك قبل الشراء. · Yes, the free Prompt Lab lets you test prompts before buying.','Yes, the free Prompt Lab lets you test prompts before buying.','Sí, Prompt Lab es gratis para probar tus prompts antes de comprar.'],
    ['فيه ضمان استرداد؟ · Money-back guarantee?','What is the refund policy?','¿Cuál es la política de reembolso?'],
    ['أيوه، سياسة استرداد وفق الشروط. · Yes, a 30-day money-back guarantee.','If a digital product is not delivered or has a technical defect, we repair or refund within 30 days, per the terms.','Si un producto digital no se entrega o tiene un defecto técnico, lo reparamos o reembolsamos en 30 días, según los términos.'],
    ['🛒 استكشف المتجر · Explore the Store','🛒 Explore the Store','🛒 Explorar la tienda'],
    ['اكتشف منصاتنا الأخرى · Explore our other platforms','Explore our other platforms','Explora nuestras otras plataformas'],
    ['🌙 Weaver — تفسير الأحلام بالذكاء الاصطناعي · AI Dream Interpretation','🌙 Weaver — AI Dream Interpretation','🌙 Weaver — Interpretación de sueños con IA'],
    ['⌚ NEO PULSE HUB — منتجات تقنية ذكية · Smart Tech Products','⌚ NEO PULSE HUB — Smart Tech Products','⌚ NEO PULSE HUB — Productos tecnológicos inteligentes'],
    ['📘 فيسبوك · Facebook','📘 Facebook','📘 Facebook'],['📸 إنستغرام · Instagram','📸 Instagram','📸 Instagram'],
    ['📱 امسح QR وافتح منصاتنا وحساباتنا مباشرة','📱 Scan a QR code to open our platforms and accounts','📱 Escanea un código QR para abrir nuestras plataformas y cuentas'],
    ['Scan a QR code — أو اضغط على أي بطاقة لفتح الرابط مباشرة · Weaver NEO MindWeave','Scan a QR code, or tap any card to open the link · Weaver NEO MindWeave','Escanea un código QR o toca cualquier tarjeta para abrir el enlace · Weaver NEO MindWeave'],
    ['🌙 تفسير الأحلام | 🛒 عروض تقنية | 🤖 أدوات AI | 📚 قصص أطفال عربية مجانية — Barcelona','🌙 Dream interpretation | 🛒 Tech offers | 🤖 AI tools | 📚 Free Arabic kids stories — Barcelona','🌙 Interpretación de sueños | 🛒 Ofertas tech | 🤖 Herramientas de IA | 📚 Cuentos infantiles árabes gratis — Barcelona'],
    ['فيسبوك','Facebook','Facebook'],['إنستغرام','Instagram','Instagram'],['يوتيوب','YouTube','YouTube'],
    ['🌐 منصاتنا الأربع — كل شيء في مكان واحد','🌐 Our four platforms — everything in one place','🌐 Nuestras cuatro plataformas, todo en un lugar'],
    ['ألعاب وسماعات وأجهزة ذكاء اصطناعي','Games, headphones & AI gadgets','Juegos, auriculares y gadgets de IA'],
    ['تفسير الأحلام','Dream interpretation','Interpretación de sueños'],['قصص الأطفال','Kids stories','Cuentos infantiles'],
    ['📚 Our Books · كتبنا','📚 Our Books','📚 Nuestros libros'],
    ['Practical English guides — AI, money, science, culture & politics · أدلة عملية بالإنجليزية','Practical English guides — AI, money, science, culture & politics','Guías prácticas en inglés: IA, dinero, ciencia, cultura y política'],
    ['دليل الذكاء الاصطناعي','AI guide','Guía de IA'],['المال والأعمال','Money & business','Dinero y negocios'],
    ['دليل العلوم','Science guide','Guía de ciencia'],['دليل الثقافة','Culture guide','Guía de cultura'],
    ['دليل السياسة','Politics guide','Guía de política'],['الفضاء ببساطة','Space, simply','El espacio, explicado fácil'],
    ['جسم الإنسان ببساطة','The human body, simply','El cuerpo humano, explicado fácil'],
    ['الأرض والمناخ ببساطة','Earth & climate, simply','La Tierra y el clima, explicado fácil'],
    ['الكيمياء ببساطة','Chemistry, simply','Química, explicado fácil'],['الفيزياء ببساطة','Physics, simply','Física, explicado fácil'],
    ['المحيطات ببساطة','Oceans, simply','Océanos, explicado fácil'],['الأحياء ببساطة','Biology, simply','Biología, explicado fácil'],
    ['الطاقة ببساطة','Energy, simply','Energía, explicado fácil'],['النباتات ببساطة','Plants, simply','Plantas, explicado fácil'],
    ['الحيوانات ببساطة','Animals, simply','Animales, explicado fácil'],
    ['كتب MindWeave على Gumroad','MindWeave books on Gumroad','Libros de MindWeave en Gumroad'],
    ['بحث في المقالات','Search articles','Buscar artículos'],
    ['التفاصيل','Details','Detalles'],['Details','Details','Detalles'],
    ['+ أضف للسلة','+ Add to cart','+ Añadir al carrito'],['+ Add to Cart','+ Add to cart','+ Añadir al carrito'],
    ['✓ تمت الإضافة','✓ Added','✓ Añadido'],['✓ Added','✓ Added','✓ Añadido'],
    ['لا توجد تقييمات','No ratings yet','Sin valoraciones aún'],['No ratings yet','No ratings yet','Sin valoraciones aún'],
    ['لا توجد منتجات في هذا التصنيف حالياً.','No products in this category yet.','Aún no hay productos en esta categoría.'],
    ['عرض الكل','Show all','Mostrar todo'],['اقرأ المزيد →','Read more →','Leer más →'],
    ['اقرأ المقال كاملاً ←','Read the full article →','Leer el artículo completo →'],
    ['Read the full article →','Read the full article →','Leer el artículo completo →'],
    ['نتيجتك الجاهزة للاستخدام','Your ready-to-use result','Tu resultado listo para usar'],
    ['سيظهر ملخص النتيجة هنا.','A summary of your result will appear here.','Aquí aparecerá un resumen de tu resultado.'],
    ['آمن كنص','Safe as text','Seguro como texto'],
    ['متابعة التسوق','Continue shopping','Seguir comprando'],['شراء الآن','Add to cart','Añadir al carrito'],
    ['مراجعة الطلب','Review order','Revisar pedido'],['إتمام الشراء','Checkout','Finalizar compra'],
    ['حذف','Remove','Eliminar'],['إزالة','Remove','Eliminar'],['المجموع','Total','Total'],
    ['جارٍ التحميل...','Loading...','Cargando...'],['جاري التحميل...','Loading...','Cargando...'],
    ['إذا لم يُسلَّم المنتج الرقمي أو كان به عيب تقني، نصلحه أو نسترد خلال 30 يوماً وفق الشروط. · If a digital product is not delivered or has a technical defect, we repair or refund within 30 days, per the terms.','If a digital product is not delivered or has a technical defect, we repair or refund within 30 days, per the terms.','Si un producto digital no se entrega o tiene un defecto técnico, lo reparamos o reembolsamos en 30 días, según los términos.'],
    ['🦊 AI Fable Forge — قصص الأطفال · Kids Stories','🦊 AI Fable Forge — Kids Stories','🦊 AI Fable Forge — Cuentos infantiles'],
    ['روابط خارجية: إتمام الشراء والدفع والاسترداد يتم على Gumroad، والسعر النهائي هو المعروض هناك. لا حاجة لحساب MindWeave للشراء من Gumroad.','External links: checkout, payment, and refunds happen on Gumroad, and the final price is the one shown there. No MindWeave account is needed to buy on Gumroad.','Enlaces externos: la compra, el pago y los reembolsos se hacen en Gumroad, y el precio final es el que se muestra allí. No necesitas cuenta de MindWeave para comprar en Gumroad.'],
    ['التفاصيل · Details','Details','Detalles'],
    ['🔒 دفع إلكتروني · ⚡ منتجات رقمية · ↩️ استرداد وفق الشروط','🔒 Online payment · ⚡ Digital products · ↩️ Refunds per terms','🔒 Pago en línea · ⚡ Productos digitales · ↩️ Reembolso según términos'],
    ['صمم، اختبر، وحسّن أوامرك باستخدام الذكاء الاصطناعي قبل استخدامها','Design, test, and improve your prompts with AI before using them','Diseña, prueba y mejora tus prompts con IA antes de usarlos'],
    ['ما المهمة التي تريد إنجازها؟','What task do you want to do?','¿Qué tarea quieres hacer?'],
    ['اختر مهمة أو اكتبها في المسودة','Choose a task or write it in the draft','Elige una tarea o escríbela en el borrador'],
    ['كتابة محتوى واضح','Write clear content','Escribir contenido claro'],
    ['خطة تسويقية عملية','Practical marketing plan','Plan de marketing práctico'],
    ['تلخيص وتحليل نص','Summarise and analyse text','Resumir y analizar texto'],
    ['تنظيم مشروع ومهام','Organise a project and tasks','Organizar un proyecto y tareas'],
    ['تحديد المهمة يقلل التخمين في النتيجة.','Naming the task reduces guesswork in the result.','Definir la tarea reduce las suposiciones en el resultado.'],
    ['اختيار','Select','Elegir'],['من الجمهور المستهدف؟','Who is the target audience?','¿Quién es la audiencia?'],
    ['اختياري، ولا يُرسل إلى التحليلات.','Optional, and not sent to analytics.','Opcional, y no se envía a analíticas.'],
    ['شكل الناتج','Output format','Formato de salida'],['نص منظم بعناوين','Structured text with headings','Texto estructurado con títulos'],
    ['قائمة خطوات عملية','Practical step list','Lista de pasos prácticos'],['جدول مختصر','Short table','Tabla breve'],
    ['JSON منظم','Structured JSON','JSON estructurado'],['قيود الجودة','Quality constraints','Restricciones de calidad'],
    ['اجعل القيد قابلًا للقياس قدر الإمكان.','Make each constraint measurable where possible.','Haz cada restricción medible cuando puedas.'],
    ['النموذج المستهدف','Target model','Modelo destino'],['اكتب مسودة الأمر الخاص بك','Write your prompt draft','Escribe el borrador de tu prompt'],
    ['لا ترسل كلمات مرور أو بيانات حساسة.','Do not send passwords or sensitive data.','No envíes contraseñas ni datos sensibles.'],
    ['حفظ المسودة على هذا الجهاز','Save draft on this device','Guardar borrador en este dispositivo'],
    ['مسح الحقول','Clear fields','Borrar campos'],['⚗️ حسّن الأمر الآن','⚗️ Improve my prompt now','⚗️ Mejorar mi prompt ahora'],
    ['الأمر المحسن (النتيجة)','Improved prompt (result)','Prompt mejorado (resultado)'],
    ['نسخ النتيجة','Copy result','Copiar resultado'],['إعادة التحسين','Improve again','Mejorar de nuevo'],
    ['حفظ النتيجة','Save result','Guardar resultado'],['مشاركة','Share','Compartir'],
    ['اكتب مسودتك واضغط «حسّن الأمر الآن» لتظهر النتيجة هنا','Write your draft and tap “Improve my prompt now” to see the result here','Escribe tu borrador y pulsa «Mejorar mi prompt ahora» para ver el resultado aquí'],
    ['الخصوصية واللغة','Privacy and language','Privacidad e idioma'],
    ['مسودتك تُحفظ محلياً في متصفحك فقط. لا تدخل كلمات مرور أو بيانات حساسة. يمكنك الكتابة بالعربية أو English أو Español؛ النتيجة تتبع لغة إدخالك قدر الإمكان. إذا كان الحقل فارغاً لن نولّد نتيجة وهمية.','Your draft is saved only locally in your browser. Do not enter passwords or sensitive data. You can write in Arabic, English, or Spanish; the result follows your input language where possible. If the field is empty we will not invent a fake result.','Tu borrador se guarda solo localmente en tu navegador. No introduzcas contraseñas ni datos sensibles. Puedes escribir en árabe, inglés o español; el resultado sigue el idioma de tu texto cuando es posible. Si el campo está vacío no inventaremos un resultado falso.'],
    ['راجع المنتجات قبل الدفع. الحساب اختياري — لا حاجة لتسجيل الدخول لعرض السلة. كل منتج رقمي بكمية واحدة فقط.','Review your products before checkout. An account is optional — no login is needed to view the cart. One copy per digital product.','Revisa tus productos antes de pagar. La cuenta es opcional: no necesitas iniciar sesión para ver el carrito. Una copia por producto digital.'],
    ['الإجمالي','Total','Total'],['مراجعة الطلب والدفع','Review order & checkout','Revisar pedido y pagar'],
    ['لن يتم خصم أي مبلغ قبل تفعيل مزود دفع حقيقي.','No amount will be charged before a real payment provider is activated.','No se cobrará nada antes de activar un proveedor de pago real.'],
    ['السلة فارغة حالياً','Your cart is empty','Tu carrito está vacío'],['اكتشف المنتجات','Explore products','Explorar productos'],
    ['منتج رقمي · كمية واحدة · التسليم بعد تأكيد الدفع','Digital product · one copy · delivered after payment confirmation','Producto digital · una copia · entrega tras confirmar el pago'],
    ['العودة للسلة','Back to cart','Volver al carrito'],['تحقق من المنتجات قبل الانتقال إلى الدفع.','Check your products before moving to payment.','Comprueba tus productos antes de pasar al pago.'],
    ['جارٍ التحقق من إعدادات الدفع الآمنة… الأسعار النهائية تُحسب على الخادم من كتالوج المنتجات، لا من متصفحك.','Checking secure payment settings… Final prices are calculated on the server from the product catalog, not from your browser.','Comprobando la configuración de pago seguro… Los precios finales se calculan en el servidor desde el catálogo, no desde tu navegador.'],
    ['الدفع المباشر هنا متوقف مؤقتاً حتى يكتمل تفعيل PayPal الحي والتحقق منه على الخادم، ولم يتم خصم أي مبلغ. يمكنك شراء كتبنا الرقمية الآن من','Direct payment here is paused until live PayPal activation and server verification are complete, and no amount was charged. You can buy our digital books now from','El pago directo aquí está en pausa hasta completar la activación de PayPal en vivo y la verificación en el servidor; no se ha cobrado nada. Puedes comprar nuestros libros digitales ahora en'],
    ['متجرنا على Gumroad','our Gumroad store','nuestra tienda de Gumroad'],['التواصل معنا','contact us','contáctanos'],['بخصوص أي منتج في سلتك.','about any product in your cart.','sobre cualquier producto de tu carrito.'],
    ['السلة فارغة. أضف منتجًا أولاً.','Your cart is empty. Add a product first.','Tu carrito está vacío. Añade primero un producto.'],
    ['السلة فارغة.','Your cart is empty.','Tu carrito está vacío.'],['اختر منتجًا أولًا','Choose a product first','Elige primero un producto'],
    ['تعذر التحقق من إعدادات الدفع حالياً، ولم يتم خصم أي مبلغ.','Payment settings could not be verified right now, and no amount was charged.','No se pudo verificar la configuración de pago ahora y no se ha cobrado nada.'],
    ['الدفع المباشر عبر PayPal متوقف مؤقتاً حتى يكتمل التفعيل الحي والتحقق على الخادم. لم يتم خصم أي مبلغ.','Direct PayPal payment is paused until live activation and server verification are complete. No amount was charged.','El pago directo con PayPal está en pausa hasta completar la activación en vivo y la verificación en el servidor. No se ha cobrado nada.'],
    ['يسعدنا سماع استفساراتك واقتراحاتك','We are glad to hear your questions and suggestions','Nos alegra recibir tus preguntas y sugerencias'],
    ['الرسالة','Message','Mensaje'],['تحقق وتجهيز الرسالة','Check & prepare message','Comprobar y preparar el mensaje'],
    ['أو تواصل مباشرة عبر','Or contact us directly via','O contáctanos directamente por'],
    ['نرد عبر البريد الذي تدخله. لا ترسل كلمات مرور أو بيانات دفع.','We reply to the email you enter. Do not send passwords or payment data.','Respondemos al correo que introduces. No envíes contraseñas ni datos de pago.'],
    ['أدخل اسماً من حرفين على الأقل.','Enter a name of at least two characters.','Introduce un nombre de al menos dos caracteres.'],
    ['أدخل بريداً إلكترونياً صحيحاً مثل example@mail.com.','Enter a valid email such as example@mail.com.','Introduce un correo válido, por ejemplo example@mail.com.'],
    ['اكتب رسالة من 10 أحرف على الأقل حتى نفهم طلبك.','Write a message of at least 10 characters so we understand your request.','Escribe un mensaje de al menos 10 caracteres para entender tu solicitud.'],
    ['راجع الحقول المعلّمة بالأحمر ثم حاول مرة أخرى.','Review the fields marked in red, then try again.','Revisa los campos marcados en rojo e inténtalo de nuevo.'],
    ['تم التحقق من بياناتك وحفظ نسخة من الرسالة على جهازك. لإرسالها فعلياً، انسخها وأرسلها عبر إنستغرام أو فيسبوك من الروابط أسفل النموذج، وسنرد على بريدك المذكور.','Your details were checked and a copy of the message was saved on your device. To actually send it, copy it and send it via Instagram or Facebook from the links below the form, and we will reply to your email.','Tus datos se comprobaron y se guardó una copia del mensaje en tu dispositivo. Para enviarlo de verdad, cópialo y envíalo por Instagram o Facebook desde los enlaces bajo el formulario; responderemos a tu correo.'],
    ['نسخ الرسالة','Copy message','Copiar mensaje'],['تم النسخ ✓','Copied ✓','Copiado ✓'],
    ['أنشئ حساب','Create account','Crear cuenta'],
    ['الحساب اختياري لتصفح المتجر والمكتبة والمدونة والسلة. تسجيل الدخول فقط لحسابك وطلباتك.','An account is optional for browsing the store, library, blog, and cart. Login is only for your account and orders.','La cuenta es opcional para explorar la tienda, la biblioteca, el blog y el carrito. El inicio de sesión es solo para tu cuenta y pedidos.'],
    ['يرجى إدخال بريد إلكتروني صحيح.','Please enter a valid email.','Introduce un correo válido.'],
    ['يرجى إدخال كلمة المرور.','Please enter your password.','Introduce tu contraseña.'],['جاري التحقق...','Checking...','Comprobando...'],
    ['تم إنشاء الحساب. تحقق من صندوق الوارد ومجلد الرسائل غير المرغوب فيها، ثم افتح رابط التفعيل قبل تسجيل الدخول.','Account created. Check your inbox and spam folder, then open the activation link before logging in.','Cuenta creada. Revisa tu bandeja de entrada y spam, y abre el enlace de activación antes de iniciar sesión.'],
    ['إنشاء حساب جديد','Create a new account','Crear una cuenta nueva'],
    ['أنشئ حسابك للوصول إلى لوحة التحكم وحفظ مشترياتك.','Create your account to access the dashboard and keep your purchases.','Crea tu cuenta para acceder al panel y guardar tus compras.'],
    ['اختر كلمة مرور قوية من 6 أحرف على الأقل. بعد نجاح إنشاء الحساب ستصل رسالة التفعيل إلى بريدك.','Choose a strong password of at least 6 characters. After signup, an activation email will arrive.','Elige una contraseña segura de al menos 6 caracteres. Tras registrarte llegará un correo de activación.'],
    ['إنشاء الحساب','Create account','Crear cuenta'],['لديك حساب بالفعل؟','Already have an account?','¿Ya tienes una cuenta?'],
    ['إنشاء الحساب اختياري للتصفح. لا نطلب بيانات دفع هنا.','Creating an account is optional for browsing. We do not ask for payment data here.','Crear una cuenta es opcional para explorar. Aquí no pedimos datos de pago.'],
    ['يرجى إدخال الاسم الكامل.','Please enter your full name.','Introduce tu nombre completo.'],
    ['يرجى إدخال بريد إلكتروني صحيح، من دون مسافات أو رموز زائدة.','Please enter a valid email, without spaces or extra symbols.','Introduce un correo válido, sin espacios ni símbolos extra.'],
    ['يجب أن تتكون كلمة المرور من 6 أحرف أو أكثر.','Password must be at least 6 characters.','La contraseña debe tener al menos 6 caracteres.'],
    ['جاري إنشاء الحساب...','Creating account...','Creando cuenta...'],['حدث خطأ غير متوقع. حاول مرة أخرى.','An unexpected error occurred. Try again.','Ocurrió un error inesperado. Inténtalo de nuevo.'],
    ['قدّم فكرتك','Submit your idea','Envía tu idea'],
    ['اختر ما يعكس أفضل خبراتك الآن. يمكن لفكرتك أن تكون منتجاً رقمياً، حزمة أوامر، مادة تعليمية، أو سير عمل عملياً.','Choose what best reflects your experience now. Your idea can be a digital product, a prompt pack, learning material, or a practical workflow.','Elige lo que mejor refleja tu experiencia ahora. Tu idea puede ser un producto digital, un pack de prompts, material educativo o un flujo de trabajo práctico.'],
    ['تخصصك الأساسي','Your main specialty','Tu especialidad principal'],['اختر التخصص','Choose specialty','Elige especialidad'],
    ['تصميم الأوامر','Prompt design','Diseño de prompts'],['الأتمتة ووكلاء الذكاء الاصطناعي','Automation & AI agents','Automatización y agentes de IA'],
    ['مرحلة جمهورك','Your audience stage','Etapa de tu audiencia'],['في البداية','Starting out','Empezando'],['ينمو باستمرار','Growing steadily','Creciendo'],['راسخ أو متخصص','Established or niche','Establecida o especializada'],
    ['لغة تقديم المنتج أولاً','First product language','Idioma inicial del producto'],
    ['رابط أعمالك أو ملفك','Portfolio or profile link','Enlace de portafolio o perfil'],['(اختياري)','(optional)','(opcional)'],
    ['فكرة المنتج والنتيجة التي سيحصل عليها العميل','Product idea and the result the customer will get','Idea de producto y resultado para el cliente'],
    ['إرسال طلب المبدع','Send creator application','Enviar solicitud de creador'],['جارٍ إرسال الطلب…','Sending application…','Enviando solicitud…'],
    ['لديك طلب قائم','You have an existing application','Ya tienes una solicitud'],
    ['لم ترسل طلباً بعد. املأ النموذج لبدء المراجعة.','You have not sent an application yet. Fill the form to start review.','Aún no has enviado una solicitud. Completa el formulario para iniciar la revisión.'],
    ['سجّل دخولك لعرض حالة طلبك أو لإرسال طلب جديد.','Log in to view your application status or send a new one.','Inicia sesión para ver el estado de tu solicitud o enviar una nueva.'],
    ['تم حفظ طلبك بشكل آمن. ستظهر أي ملاحظة أو تحديث في هذا القسم.','Your application was saved securely. Any note or update will appear in this section.','Tu solicitud se guardó de forma segura. Cualquier nota o actualización aparecerá aquí.'],
    ['يرجى تفعيل بريدك الإلكتروني قبل إرسال طلب المبدع.','Please verify your email before sending the creator application.','Verifica tu correo antes de enviar la solicitud de creador.'],
    ['اختر تخصصك واكتب فكرة واضحة من 30 حرفاً على الأقل.','Choose your specialty and write a clear idea of at least 30 characters.','Elige tu especialidad y escribe una idea clara de al menos 30 caracteres.'],
    ['أدخل رابط أعمال صحيحاً يبدأ بـ https:// أو اتركه فارغاً.','Enter a valid portfolio link starting with https:// or leave it empty.','Introduce un enlace válido que empiece por https:// o déjalo vacío.'],
    ['لديك طلب قائم بالفعل. ستظهر حالته في الجانب المقابل.','You already have an application. Its status will appear opposite.','Ya tienes una solicitud. Su estado aparecerá al lado.'],
    ['تعذر إرسال الطلب حالياً. حاول مرة أخرى بعد لحظات.','The application could not be sent right now. Try again in a moment.','No se pudo enviar la solicitud ahora. Inténtalo en un momento.'],
    ['تم إرسال طلبك بنجاح. يمكنك العودة إلى هذه الصفحة لمتابعة حالته.','Your application was sent successfully. Return to this page to follow its status.','Tu solicitud se envió correctamente. Vuelve a esta página para seguir su estado.'],
    ['تم استلام الطلب','Application received','Solicitud recibida'],['قيد المراجعة','Under review','En revisión'],['تم القبول','Approved','Aprobada'],['يحتاج إلى تعديل','Needs revision','Necesita cambios'],['لم يُقبل حالياً','Not accepted for now','No aceptada por ahora'],
    ['احصل على تحديثات وأمثلة جديدة','Get updates and new examples','Recibe novedades y ejemplos nuevos'],
    ['أضف بريدك بموافقتك لنرسل موارد عملية فقط.','Add your email with your consent; we send practical resources only.','Añade tu correo con tu consentimiento; enviamos solo recursos prácticos.'],
    ['أوافق على استلام موارد MindWeave ويمكنني إلغاء الاشتراك لاحقًا.','I agree to receive MindWeave resources and can unsubscribe later.','Acepto recibir recursos de MindWeave y puedo cancelar la suscripción después.'],
    ['أرسل لي الموارد الجديدة','Send me the new resources','Envíame los recursos nuevos'],
    ['الأوامر العشرة متاحة فوراً في هذه الصفحة دون بريد. البريد اختياري للتحديثات فقط ويمكن إلغاء الاشتراك.','The ten prompts are available right away on this page without email. Email is optional for updates only, and you can unsubscribe.','Los diez prompts están disponibles ahora en esta página sin correo. El correo es opcional solo para novedades y puedes cancelar.'],
    ['أرسل لك موارد عملية جديدة','Send me new practical resources','Envíame recursos prácticos nuevos'],
    ['أضف بريدك بموافقة واضحة. يمكنك إلغاء الاشتراك في أي وقت.','Add your email with clear consent. You can unsubscribe at any time.','Añade tu correo con consentimiento claro. Puedes cancelar en cualquier momento.'],
    ['أوافق على استلام موارد MindWeave التسويقية والتعليمية.','I agree to receive MindWeave marketing and educational resources.','Acepto recibir recursos de marketing y educativos de MindWeave.'],
    ['أرسل لي الموارد','Send me the resources','Envíame los recursos'],
    ['404 — الصفحة غير موجودة','404 — Page not found','404 — Página no encontrada'],
    ['الرابط الذي فتحته لا يقابل صفحة موجودة على MindWeave. ربما تغيّر عنوانها أو كُتب خطأ.','The link you opened does not match an existing MindWeave page. Its address may have changed or been typed incorrectly.','El enlace que abriste no coincide con una página existente de MindWeave. Puede haber cambiado o estar mal escrito.'],
    ['← العودة للمتجر','← Back to store','← Volver a la tienda'],['منتجات MindWeave الرقمية','MindWeave digital products','Productos digitales de MindWeave'],['كل المنتجات في المتجر','All products in the store','Todos los productos de la tienda'],
    ['مكتشف الأدوات','Tools Finder','Buscador de herramientas'],['موارد مجانية قابلة للتحميل مباشرة بصيغتي PDF ونص','Free resources downloadable directly as PDF and text','Recursos gratuitos para descargar en PDF y texto'],
    ['تم استرجاع مسودة محفوظة على هذا الجهاز.','A saved draft was restored on this device.','Se restauró un borrador guardado en este dispositivo.'],
    ['تم حفظ المسودة على هذا الجهاز.','Draft saved on this device.','Borrador guardado en este dispositivo.'],
    ['تعذر حفظ المسودة محليًا في هذا المتصفح.','The draft could not be saved locally in this browser.','No se pudo guardar el borrador localmente en este navegador.'],
    ['تم مسح الحقول والمسودة المحفوظة.','Fields and saved draft cleared.','Campos y borrador guardado borrados.'],
    ['اكتب مسودة الأمر أولاً.','Write your prompt draft first.','Escribe primero el borrador de tu prompt.'],
    ['تم إنشاء نسخة محلية في متصفحك لأن خدمة التحسين غير متاحة حالياً.','A local version was created in your browser because the improvement service is currently unavailable.','Se creó una versión local en tu navegador porque el servicio de mejora no está disponible ahora.'],
    ['النتيجة جاهزة محلياً. يمكنك نسخها أو تعديل المسودة.','Your result is ready locally. You can copy it or edit the draft.','Tu resultado está listo localmente. Puedes copiarlo o editar el borrador.'],
    ['تم تحسين الأمر بنجاح. يمكنك نسخه أو تعديل المسودة.','Prompt improved successfully. You can copy it or edit the draft.','Prompt mejorado correctamente. Puedes copiarlo o editar el borrador.'],
    ['تعذر الاتصال بخدمة التحسين. حاول مرة أخرى.','Could not connect to the improvement service. Try again.','No se pudo conectar con el servicio de mejora. Inténtalo de nuevo.'],
    ['تم حفظ النتيجة على هذا الجهاز.','Result saved on this device.','Resultado guardado en este dispositivo.'],
    ['تعذر حفظ النتيجة محليًا.','The result could not be saved locally.','No se pudo guardar el resultado localmente.'],
    ['تم نسخ النتيجة للمشاركة.','Result copied for sharing.','Resultado copiado para compartir.'],
    ['تم إلغاء المشاركة أو تعذر تنفيذها.','Sharing was cancelled or could not be completed.','Se canceló compartir o no se pudo completar.'],
    ['تعذر النسخ','Copy failed','No se pudo copiar'],
  ];
  const placeholders = [
    ['بحث...','Search...','Buscar...'],
    ['مثال: أريد أمر لإنشاء محتوى تسويقي لمتجر إلكتروني يبيع عطوراً فاخرة...','Example: I want a prompt to create marketing content for an online perfume store...','Ejemplo: quiero un prompt para crear contenido de marketing para una tienda de perfumes en línea...'],
    ['بريدك الإلكتروني...','Your email...','Tu correo electrónico...'],
    ['ابحث بالعنوان…','Search by title…','Buscar por título…'],
    ['مثال: أصحاب المشاريع الصغيرة','Example: small business owners','Ejemplo: dueños de pequeños negocios'],
    ['مثال: لغة عربية، مختصر، دون مبالغة','Example: clear language, brief, no hype','Ejemplo: lenguaje claro, breve, sin exagerar'],
    ['مثال: اكتب لي مقالاً عن فوائد القهوة...','Example: write me an article about the benefits of coffee...','Ejemplo: escríbeme un artículo sobre los beneficios del café...'],
    ['أدخل اسمك هنا','Enter your name','Introduce tu nombre'],['أدخل اسمك','Enter your name','Introduce tu nombre'],
    ['كيف يمكننا مساعدتك؟ اذكر تفاصيل الطلب إن وجد.','How can we help? Include order details if any.','¿Cómo podemos ayudarte? Incluye detalles del pedido si los hay.'],
    ['بريدك الإلكتروني','Your email','Tu correo electrónico']
  ];
  const extraPairs = [
    ['نَسِج العقول','Weaving Minds','Tejer mentes'],['بالذكاء الاصطناعي','with AI','con IA'],
    ['🌍 منصة عربية لأوامر ومنتجات الذكاء الاصطناعي','🌍 An Arabic platform for AI prompts and products','🌍 Plataforma árabe de prompts y productos de IA'],
    ['منصة عربية متكاملة لأوامر AI، القوالب الرقمية، والكتب الإلكترونية — مع Prompt Lab مجاني لاختبار أوامرك قبل الشراء','A complete Arabic platform for AI prompts, digital templates and e-books — with a free Prompt Lab to test prompts before buying','Plataforma árabe integral de prompts de IA, plantillas digitales y libros electrónicos, con Prompt Lab gratis para probar antes de comprar'],
    ['منصة عربية متكاملة لأوامر الذكاء الاصطناعي، القوالب الرقمية، والكتب الإلكترونية.','A complete Arabic platform for AI prompts, digital templates and e-books.','Plataforma árabe integral de prompts de IA, plantillas digitales y libros electrónicos.'],
    ['منصة عربية متكاملة للذكاء الاصطناعي','A complete Arabic AI platform','Plataforma árabe integral de IA'],
    ['🛒 استكشف المتجر','🛒 Explore the store','🛒 Explorar la tienda'],
    ['⚗️ جرّب Prompt Lab مجاناً','⚗️ Try Prompt Lab free','⚗️ Prueba Prompt Lab gratis'],
    ['🎁 احصل على 10 أوامر مجانية','🎁 Get 10 free prompts','🎁 Obtén 10 prompts gratis'],
    ['احصل على','Get','Obtén'],['10 أوامر مجانية','10 free prompts','10 prompts gratis'],
    ['اشترك في النشرة البريدية واحصل فوراً على مجموعة أوامر ChatGPT المختارة مجاناً','Subscribe to the newsletter and instantly get a curated free ChatGPT prompt pack','Suscríbete al boletín y obtén al instante un pack gratuito de prompts de ChatGPT'],
    ['احصل عليها →','Get it →','Obtener →'],['© 2026 MindWeave — منصة عربية للذكاء الاصطناعي 🧠','© 2026 MindWeave — Arabic AI platform 🧠','© 2026 MindWeave — Plataforma árabe de IA 🧠'],
    ['© 2026 MindWeave — جميع الحقوق محفوظة 🧠','© 2026 MindWeave — All rights reserved 🧠','© 2026 MindWeave — Todos los derechos reservados 🧠'],
    ['متجر المنتجات الرقمية','Digital products store','Tienda de productos digitales'],
    ['أدوات وأوامر ذكاء اصطناعي عملية لتسريع عملك','Practical AI tools and prompts to speed up your work','Herramientas y prompts de IA prácticos para trabajar más rápido'],
    ['أوامر AI','AI prompts','Prompts de IA'],['كتب إلكترونية','E-books','Libros electrónicos'],['🎁 المجاني','🎁 Free','🎁 Gratis'],
    ['حزمة أوامر ChatGPT الاحترافية','Professional ChatGPT Prompt Bundle','Pack profesional de prompts de ChatGPT'],
    ['قالب Notion لإدارة المشاريع بالذكاء الاصطناعي','AI Project Management Notion Template','Plantilla Notion de gestión de proyectos con IA'],
    ['دليل هندسة الأوامر (Prompt Engineering)','Prompt Engineering Guide','Guía de ingeniería de prompts'],
    ['التفاصيل · Details','Details','Detalles'],['التفاصيل','Details','Detalles'],
    ['كتب MindWeave على Gumroad','MindWeave books on Gumroad','Libros de MindWeave en Gumroad'],
    ['روابط خارجية: إتمام الشراء والدفع والاسترداد يتم على Gumroad، والسعر النهائي هو المعروض هناك. لا حاجة لحساب MindWeave لشراء الكتب.','External links: checkout, payment and refunds happen on Gumroad, and the final price is shown there. No MindWeave account is needed to buy the books.','Enlaces externos: la compra, el pago y los reembolsos se realizan en Gumroad, donde se muestra el precio final. No necesitas cuenta de MindWeave para comprar los libros.'],
    ['المكتبة المجانية | MindWeave','Free Library | MindWeave','Biblioteca gratuita | MindWeave'],
    ['دليل المبتدئين في ChatGPT','ChatGPT Beginner Guide','Guía de ChatGPT para principiantes'],
    ['كل ما تحتاجه للبدء في استخدام ChatGPT بفعالية.','Everything you need to start using ChatGPT effectively.','Todo lo que necesitas para empezar a usar ChatGPT con eficacia.'],
    ['أوامر Midjourney عملية','Practical Midjourney prompts','Prompts prácticos de Midjourney'],
    ['مجموعة من الأوامر الجاهزة لتوليد صور احترافية.','A set of ready prompts for professional images.','Un conjunto de prompts listos para imágenes profesionales.'],
    ['قالب Notion لتنظيم العمل','Notion Work Organization Template','Plantilla Notion para organizar el trabajo'],
    ['نظم مشاريعك وأفكارك باستخدام هذا القالب المجاني.','Organize your projects and ideas with this free template.','Organiza tus proyectos e ideas con esta plantilla gratuita.'],
    ['تحميل PDF مجاناً','Download free PDF','Descargar PDF gratis'],['نسخة نصية','Text version','Versión en texto'],
    ['الأسئلة الشائعة | MindWeave','FAQ | MindWeave','Preguntas frecuentes | MindWeave'],
    ['ما هي منصة MindWeave؟','What is MindWeave?','¿Qué es MindWeave?'],
    ['هي منصة عربية تقدم أوامر ذكاء اصطناعي (Prompts) جاهزة، قوالب رقمية، ودروس تعليمية لمساعدتك في استخدام أدوات الـ AI باحترافية.','It is an Arabic platform offering ready AI prompts, digital templates and lessons to help you use AI tools professionally.','Es una plataforma árabe con prompts de IA listos, plantillas digitales y lecciones para usar herramientas de IA con profesionalidad.'],
    ['كيف أحصل على المنتجات بعد الشراء؟','How do I receive products after buying?','¿Cómo recibo los productos tras la compra?'],
    ['تُسلَّم المنتجات الرقمية بعد إتمام الشراء وفق التفاصيل الموضحة في صفحة كل منتج. إن واجهت مشكلة في الاستلام، تواصل معنا من صفحة التواصل مع تفاصيل الطلب.','Digital products are delivered after checkout as described on each product page. If delivery fails, contact us with your order details.','Los productos digitales se entregan tras la compra según cada página de producto. Si falla la entrega, contáctanos con los detalles del pedido.'],
    ['هل يمكنني بيع منتجاتي الخاصة على المنصة؟','Can I sell my own products on the platform?','¿Puedo vender mis productos en la plataforma?'],
    ['يمكنك طلب الانضمام لبرنامج المبدعين لبيع أوامرك وقوالبك. البرنامج قيد الإعداد، وتُحدد العمولة والشروط في اتفاق مكتوب قبل أي بيع.','You can apply to the creator program to sell your prompts and templates. The program is in preparation; commission and terms are set in a written agreement before any sale.','Puedes solicitar unirte al programa de creadores para vender tus prompts y plantillas. Está en preparación; la comisión y las condiciones se fijan por escrito antes de cualquier venta.'],
    ['تواصل معنا | MindWeave','Contact us | MindWeave','Contáctanos | MindWeave'],
    ['إنستغرام @casperblac991','Instagram @casperblac991','Instagram @casperblac991'],
    ['العودة للأعلى','Back to top','Volver arriba'],['فتح قائمة المتجر','Open store menu','Abrir menú de la tienda'],
    ['رموز QR','QR codes','Códigos QR'],['📱 امسح QR وافتح منصاتنا وحساباتنا مباشرة','📱 Scan a QR code and open our platforms and accounts directly','📱 Escanea un código QR y abre nuestras plataformas y cuentas directamente'],
    ['Scan a QR code — أو اضغط على أي بطاقة لفتح الرابط مباشرة · Weaver NEO MindWeave','Scan a QR code — or tap any card to open the link directly · Weaver NEO MindWeave','Escanea un código QR o toca cualquier tarjeta para abrir el enlace · Weaver NEO MindWeave'],
    ['أسئلة شائعة · Frequently Asked Questions','Frequently Asked Questions','Preguntas frecuentes'],
    ['اكتشف منصاتنا الأخرى · Explore our other platforms','Explore our other platforms','Explora nuestras otras plataformas'],
    ['🌐 منصاتنا الأربع — كل شيء في مكان واحد','🌐 Our four platforms — everything in one place','🌐 Nuestras cuatro plataformas, todo en un lugar'],
    ['📚 Our Books · كتبنا','📚 Our Books','📚 Nuestros libros'],
    ['Practical English guides — AI, money, science, culture & politics · أدلة عملية بالإنجليزية','Practical English guides — AI, money, science, culture & politics','Guías prácticas en inglés: IA, dinero, ciencia, cultura y política'],
    ['لا توجد منتجات في هذا التصنيف حالياً.','No products in this category yet.','Aún no hay productos en esta categoría.'],
    ['عرض كل المنتجات','Show all products','Ver todos los productos'],
    ['منتج رقمي · كمية واحدة · التسليم بعد تأكيد الدفع · لا حاجة لحساب للتصفح','Digital product · one copy · delivery after payment confirmation · no account needed to browse','Producto digital · una copia · entrega tras confirmar el pago · sin cuenta para navegar'],
    ['ابحث في المنتجات…','Search products…','Buscar productos…'],['بحث المنتجات','Search products','Buscar productos'],
    ['لا نتائج مطابقة لبحثك. جرّب كلمة أخرى أو اعرض كل المنتجات.','No products match your search. Try another word or show all products.','Ningún producto coincide con tu búsqueda. Prueba otra palabra o ver todos.'],
    /* CPAGrip dynamic copy (exact strings from scripts/cpagrip-offers.js) */
    ['جارٍ تحميل العروض…','Loading offers…','Cargando ofertas…'],
    ['لا توجد عروض متاحة حاليًا لهذا الموقع الجغرافي.','No offers are available for your location right now.','No hay ofertas disponibles para tu ubicación en este momento.'],
    ['تعذّر تحميل العروض. أعد تحميل الصفحة وحاول مرة أخرى.','Offers could not be loaded. Reload the page and try again.','No se pudieron cargar las ofertas. Recarga la página e inténtalo de nuevo.'],
    ['اعرف تفاصيل العرض','View offer details','Ver detalles de la oferta'],
    ['العرض من جهة خارجية وقد يتطلب تسجيلًا أو إكمال خطوات. راجع الشروط قبل المتابعة.','Third-party offers may require registration or additional steps. Review the terms before continuing.','Las ofertas de terceros pueden requerir registro u otros pasos. Revisa las condiciones antes de continuar.'],
    ['تم تسجيل تحويل لهذا العرض.','A conversion has been recorded for this offer.','Se ha registrado una conversión para esta oferta.'],
    /* Assistant labels (exact strings from ai-assistant.js) */
    ['مساعد MindWeave','MindWeave Assistant','Asistente MindWeave'],
    ['اسأل عن العروض والأسعار والمنتجات — أو أي سؤال.','Ask about products, the library, or the creator program.','Pregunta sobre productos, la biblioteca o el programa de creadores.'],
    ['اكتب سؤالك…','Ask a question…','Escribe tu pregunta…'],['إرسال','Send','Enviar'],
    ['مسح المحادثة','Clear chat','Limpiar chat'],['إغلاق','Close','Cerrar'],
    ['شنو العروض المجانية؟','What are the free offers?','¿Cuáles son las ofertas gratuitas?'],
    ['كيفاش نشري وشنو الأسعار؟','How do I buy and what are the prices?','¿Cómo compro y cuáles son los precios?'],
    ['بغيت نتعلم هندسة الأوامر، منين نبدا؟','How do I start learning prompt engineering?','¿Cómo empiezo a aprender ingeniería de prompts?'],
    /* Consent footer/dialog (exact strings from consent.js) */
    ['قياس الزيارات (اختياري)','Visit measurement (optional)','Medición de visitas (opcional)'],
    ['أوافق','I agree','Acepto'],['لا، شكراً','No thanks','No, gracias'],
    ['نستعمل Google Analytics لقياس الزيارات بشكل مجمّع فقط إذا وافقتم، وبلا موافقة لا يُحمَّل أبداً. عدّاد Cloudflare Web Analytics يعمل بدون كوكيز وبدون تتبع فردي لأعداد مجمّعة فقط. الرفض لا يحجب أي محتوى.','We use Google Analytics for aggregate visit counts only if you agree; without consent it is never loaded. Cloudflare Web Analytics counts aggregate visits cookielessly, with no individual tracking. Refusing never blocks content.','Usamos Google Analytics para contar visitas de forma agregada solo si aceptas; sin consentimiento nunca se carga. Cloudflare Web Analytics cuenta visitas agregadas sin cookies ni seguimiento individual. Rechazar nunca bloquea el contenido.'],
    /* Core bottom link strip labels (worker CORE_LINKS) that had no pair,
       so an in-page ES->FR switch left them in Spanish. */
    ['البداية المجانية','Free Starter','Inicio gratuito'],
    ['أوامر عربية مجانية','Free Arabic Prompts','Prompts árabes gratuitos'],
    ['حاسبة جدوى AI','AI ROI Calculator','Calculadora ROI IA'],
    ['أوامر مجانية','Free Prompts','Prompts gratuitos'],
    ['باحث أدوات AI','AI Tools Finder','Buscador de herramientas IA'],
    /* Gumroad book section that was English-only */
    ['🧩 كتاب البحث عن الكلمات والسودوكو بخط كبير','🧩 Large Print Word Search + Sudoku','🧩 Sopa de letras y sudoku en letra grande'],
    ['120 صفحة · 90 لغزاً مع الحلول · درّب عقلك يومياً','120 pages · 90 puzzles with solutions · Train your brain daily','120 páginas · 90 puzles con soluciones · Entrena tu mente cada día'],
    ['احصل على الكتاب — $7.49','Get the book — $7.49','Obtén el libro — $7.49'],
    ['دليل الذكاء الاصطناعي','AI Guide','Guía de IA'],['المال والأعمال','Money & Business','Dinero y negocios'],
    ['دليل العلوم','Science Guide','Guía de ciencia'],['دليل الثقافة','Culture Guide','Guía de cultura'],
    ['دليل السياسة','Politics Guide','Guía de política'],
    ['الفضاء ببساطة','Space Explained Simply','El espacio, explicado fácil'],
    ['جسم الإنسان ببساطة','The Human Body Explained Simply','El cuerpo humano, explicado fácil'],
    ['الأرض والمناخ ببساطة','Earth and Climate Explained Simply','La Tierra y el clima, explicado fácil'],
    ['الكيمياء ببساطة','Chemistry Explained Simply','Química, explicado fácil'],
    ['الفيزياء ببساطة','Physics Explained Simply','Física, explicado fácil'],
    ['المحيطات ببساطة','Oceans Explained Simply','Océanos, explicado fácil'],
    ['الأحياء ببساطة','Biology Explained Simply','Biología, explicado fácil'],
    ['الطاقة ببساطة','Energy Explained Simply','Energía, explicado fácil'],
    ['النباتات ببساطة','Plants Explained Simply','Plantas, explicado fácil'],
    ['الحيوانات ببساطة','Animals Explained Simply','Animales, explicado fácil'],
    /* Privacy policy full text (privacy.html) + CPAGrip feed-language note */
    ["سياسة الخصوصية | MindWeave","Privacy Policy | MindWeave","Política de privacidad | MindWeave"],
    ["آخر تحديث: 22 ديسمبر 2026","Last updated: 22 December 2026","Última actualización: 22 de diciembre de 2026"],
    ["توضح هذه الصفحة بصدق ما البيانات التي تعالجها MindWeave فعلاً، وما الذي لا نجمعه، وأين تذهب بياناتك عند استخدام كل خدمة. تصفح المنصة لا يتطلب حساباً.","This page honestly explains what data MindWeave actually processes, what we do not collect, and where your data goes when you use each service. Browsing the platform does not require an account.","Esta página explica con honestidad qué datos procesa realmente MindWeave, qué no recopilamos y adónde van tus datos al usar cada servicio. Explorar la plataforma no requiere cuenta."],
    ["1. ما الذي نجمعه — وما لا نجمعه","1. What we collect — and what we do not","1. Qué recopilamos — y qué no"],
    ["لا نطلب بيانات دفع بالبطاقة على هذا الموقع ولا نخزنها. البيانات الشخصية التي قد نعالجها هي فقط ما ترسله أنت طوعاً: بريدك الإلكتروني عند الاشتراك في النشرة أو إنشاء حساب اختياري، واسمك وبريدك ورسالتك عند التواصل معنا، ونص ما تكتبه للمساعد الذكي أو Prompt Lab عند طلب إجابة.","We do not ask for or store card payment details on this site. The personal data we may process is only what you voluntarily send: your email when you subscribe to the newsletter or create an optional account, your name, email and message when you contact us, and the text you write to the AI assistant or Prompt Lab when you request an answer.","No pedimos ni almacenamos datos de pago con tarjeta en este sitio. Los datos personales que podemos procesar son solo los que envías voluntariamente: tu correo al suscribirte al boletín o crear una cuenta opcional, tu nombre, correo y mensaje al contactarnos, y el texto que escribes al asistente de IA o a Prompt Lab al pedir una respuesta."],
    ["2. قياس الزيارات — Google Analytics بموافقتك فقط","2. Visit measurement — Google Analytics only with your consent","2. Medición de visitas — Google Analytics solo con tu consentimiento"],
    ["Google Analytics متوقف افتراضياً: لا يُحمَّل ولا تُضبط ملفات قياس قبل موافقتك الصريحة من رابط «إعدادات الخصوصية والقياس» أسفل الصفحة. إذا وافقت، يقيس Google الزيارات بشكل مجمّع (الصفحات والنقرات على روابط الشراء) مع إخفاء عنوان IP. الرفض بنقرة واحدة ولا يمنع أي محتوى، ويمكنك تغيير اختيارك في أي وقت من نفس الرابط.","Google Analytics is off by default: it is not loaded and no measurement cookies are set before your explicit consent via the “Privacy & analytics settings” link at the bottom of the page. If you agree, Google measures visits in aggregate (pages and clicks on purchase links) with IP anonymisation. Refusing is one click, blocks no content, and you can change your choice at any time from the same link.","Google Analytics está desactivado por defecto: no se carga ni se guardan cookies de medición antes de tu consentimiento explícito desde el enlace «Privacidad y medición» al final de la página. Si aceptas, Google mide las visitas de forma agregada (páginas y clics en enlaces de compra) con la IP anonimizada. Rechazar es un clic, no bloquea ningún contenido y puedes cambiar tu elección en cualquier momento desde el mismo enlace."],
    ["3. النشرة والحسابات — Supabase","3. Newsletter and accounts — Supabase","3. Boletín y cuentas — Supabase"],
    ["الاشتراك في النشرة اختياري ويتطلب موافقتك الواضحة؛ يُحفظ بريدك في قاعدة بيانات Supabase لاستخدامه في إرسال موارد MindWeave فقط، ويمكنك إلغاء الاشتراك في أي وقت من رابط إلغاء الاشتراك. إنشاء الحساب اختياري أيضاً وتديره Supabase (البريد وكلمة المرور المشفرة لدى المزود، لا نراها ولا نخزنها بأنفسنا). لا نبيع بريدك ولا نشاركه للإعلانات.","Newsletter subscription is optional and requires your clear consent; your email is stored in a Supabase database and used only to send MindWeave resources, and you can unsubscribe at any time from the unsubscribe link. Creating an account is also optional and is managed by Supabase (your email and encrypted password are held by the provider; we do not see or store them ourselves). We do not sell your email or share it for advertising.","La suscripción al boletín es opcional y requiere tu consentimiento claro; tu correo se guarda en una base de datos de Supabase y se usa solo para enviar recursos de MindWeave, y puedes cancelar la suscripción en cualquier momento desde el enlace de baja. Crear una cuenta también es opcional y lo gestiona Supabase (tu correo y contraseña cifrada los guarda el proveedor; no los vemos ni los almacenamos nosotros). No vendemos tu correo ni lo compartimos para publicidad."],
    ["4. الشراء — Gumroad خارجي، وPayPal متوقف","4. Purchases — Gumroad is external, PayPal is stopped","4. Compras — Gumroad es externo y PayPal está detenido"],
    ["بيع الكتب والمنتجات الرقمية يتم على Gumroad: عند الضغط على رابط شراء تنتقل إلى موقع Gumroad الذي يعالج الدفع والتسليم والاسترداد وفق سياسته، والسعر النهائي هو المعروض هناك. الدفع المباشر عبر PayPal على هذا الموقع متوقف وغير مفعّل حالياً، فلا يتم خصم أي مبلغ من هنا. لا ترسل بيانات بطاقة أو دفع عبر نماذج التواصل أو المساعد.","Books and digital products are sold on Gumroad: when you tap a purchase link you move to Gumroad, which processes payment, delivery and refunds under its own policy, and the final price is the one shown there. Direct PayPal payment on this site is currently stopped and not live, so no amount is charged here. Never send card or payment details through the contact forms or the assistant.","Los libros y productos digitales se venden en Gumroad: al pulsar un enlace de compra pasas a Gumroad, que procesa el pago, la entrega y los reembolsos según su política, y el precio final es el que se muestra allí. El pago directo con PayPal en este sitio está detenido y no está activo, así que aquí no se cobra ningún importe. Nunca envíes datos de tarjeta o pago por los formularios de contacto ni por el asistente."],
    ["5. عروض الشركاء — CPAGrip","5. Partner offers — CPAGrip","5. Ofertas de socios — CPAGrip"],
    ["قسم عروض الشركاء لا يحمّل شيئاً قبل ضغطك زر عرض العروض. عند الضغط يرسل متصفحك طلباً إلى CPAGrip مع بيانات تقنية مثل عنوان IP ونوع المتصفح لاختيار عروض مناسبة لموقعك، ويُنشأ معرّف عشوائي غير شخصي لتسجيل الإحالات. عناوين العروض وأوصافها تأتي من CPAGrip كما هي وقد تظهر بلغة المزود دون ترجمة منا. إكمال أي عرض يتم لدى جهة خارجية وفق شروطها، وقد يحصل الموقع على عمولة عند إجراء مؤهل.","The partner-offers section loads nothing before you tap the show-offers button. When you tap it, your browser sends a request to CPAGrip with technical data such as your IP address and browser type to select offers for your location, and a random non-personal ID is created for referral attribution. Offer titles and descriptions come from CPAGrip as-is and may appear in the provider's language without translation by us. Completing any offer happens with a third party under its terms, and the site may earn a commission for a qualifying action.","La sección de ofertas de socios no carga nada antes de que pulses el botón para mostrar ofertas. Al pulsarlo, tu navegador envía una solicitud a CPAGrip con datos técnicos como tu IP y tipo de navegador para elegir ofertas según tu ubicación, y se crea un identificador aleatorio no personal para atribuir referencias. Los títulos y descripciones de las ofertas vienen de CPAGrip tal cual y pueden aparecer en el idioma del proveedor sin traducción nuestra. Completar cualquier oferta se hace con un tercero según sus condiciones, y el sitio puede ganar una comisión por una acción válida."],
    ["6. المساعد الذكي وPrompt Lab","6. AI assistant and Prompt Lab","6. Asistente de IA y Prompt Lab"],
    ["ما تكتبه للمساعد أو Prompt Lab يُرسل إلى مزود ذكاء اصطناعي خارجي فقط لتوليد الإجابة، مع آخر رسائل المحادثة الحالية ليفهم السياق. MindWeave لا تحفظ محادثتك بشكل دائم على خوادمها؛ تبقى في صفحتك الحالية وتختفي بإغلاقها أو مسحها. مسودة Prompt Lab تُحفظ محلياً في متصفحك فقط حتى تمسحها. لا تدخل كلمات مرور أو بيانات حساسة أو شخصية في المحادثة.","What you write to the assistant or Prompt Lab is sent to an external AI provider only to generate the answer, together with the latest messages of the current chat so it understands the context. MindWeave does not permanently store your chat on its servers; it stays in your current page and disappears when you close or clear it. Your Prompt Lab draft is saved only locally in your browser until you clear it. Do not enter passwords or sensitive or personal data in the chat.","Lo que escribes al asistente o a Prompt Lab se envía a un proveedor externo de IA solo para generar la respuesta, junto con los últimos mensajes de la conversación actual para que entienda el contexto. MindWeave no guarda tu conversación de forma permanente en sus servidores; permanece en tu página actual y desaparece al cerrarla o borrarla. Tu borrador de Prompt Lab se guarda solo localmente en tu navegador hasta que lo borres. No introduzcas contraseñas ni datos sensibles o personales en el chat."],
    ["7. نموذج التواصل","7. Contact form","7. Formulario de contacto"],
    ["نموذج التواصل يتحقق من رسالتك ويحفظ نسخة منها على جهازك فقط، ثم يطلب منك نسخها وإرسالها عبر إنستغرام أو فيسبوك؛ لا تُرسل الرسالة إلى خادم MindWeave من النموذج نفسه. عند مراسلتنا هناك نستخدم اسمك وبريدك للرد عليك فقط.","The contact form checks your message and saves a copy only on your device, then asks you to copy and send it via Instagram or Facebook; the form itself does not send the message to a MindWeave server. When you message us there, we use your name and email only to reply to you.","El formulario de contacto comprueba tu mensaje y guarda una copia solo en tu dispositivo, y luego te pide copiarlo y enviarlo por Instagram o Facebook; el formulario en sí no envía el mensaje a un servidor de MindWeave. Cuando nos escribes allí, usamos tu nombre y correo solo para responderte."],
    ["8. التخزين المحلي في متصفحك","8. Local storage in your browser","8. Almacenamiento local en tu navegador"],
    ["نستخدم تخزين متصفحك المحلي لأشياء عملية فقط: اختيار اللغة، اختيار موافقة القياس، سلة التسوق، ومسودة Prompt Lab ونسخة رسالة التواصل. مسح بيانات المتصفح يزيلها كلها. لا نستخدمها لتتبعك عبر مواقع أخرى.","We use your browser's local storage only for practical things: language choice, analytics-consent choice, shopping cart, Prompt Lab draft and the contact-message copy. Clearing your browser data removes all of it. We do not use it to track you across other sites.","Usamos el almacenamiento local de tu navegador solo para cosas prácticas: elección de idioma, elección de consentimiento de medición, carrito de compra, borrador de Prompt Lab y copia del mensaje de contacto. Borrar los datos del navegador lo elimina todo. No lo usamos para rastrearte en otros sitios."],
    ["9. حقوقك وطلب حذف بياناتك","9. Your rights and requesting deletion of your data","9. Tus derechos y solicitar la eliminación de tus datos"],
    ["يمكنك طلب معرفة بياناتك المحفوظة لدينا أو تصحيحها أو حذفها (بريد النشرة أو الحساب) عبر صفحة التواصل أو حساباتنا على إنستغرام وفيسبوك، وسننفذ الحذف من Supabase ونؤكده لك. إلغاء اشتراك النشرة متاح مباشرة من رابط إلغاء الاشتراك دون مراسلتنا. بيانات الشراء على Gumroad أو عروض CPAGrip تخضع لسياسات تلك الجهات وطلبات الحذف لديها.","You can request to know, correct or delete the data we hold about you (newsletter email or account) via the contact page or our Instagram and Facebook accounts, and we will delete it from Supabase and confirm to you. Unsubscribing from the newsletter is available directly from the unsubscribe link without contacting us. Purchase data on Gumroad or CPAGrip offers is subject to those providers' policies and deletion requests with them.","Puedes solicitar conocer, corregir o eliminar los datos que guardamos sobre ti (correo del boletín o cuenta) desde la página de contacto o nuestras cuentas de Instagram y Facebook, y los eliminaremos de Supabase y te lo confirmaremos. Cancelar la suscripción al boletín está disponible directamente desde el enlace de baja sin contactarnos. Los datos de compra en Gumroad o de ofertas de CPAGrip están sujetos a las políticas de esos proveedores y a las solicitudes de eliminación ante ellos."],
    ["10. الحماية والتغييرات","10. Protection and changes","10. Protección y cambios"],
    ["الموقع يعمل عبر HTTPS ونقيد الوصول إلى البيانات بمن يحتاجها لتشغيل المنصة. إذا تغيرت طريقة معالجتنا للبيانات سنحدّث هذه الصفحة وتاريخها أعلاه قبل تطبيق التغيير على بيانات جديدة.","The site runs over HTTPS and we restrict data access to those who need it to operate the platform. If how we process data changes, we will update this page and its date above before applying the change to new data.","El sitio funciona por HTTPS y restringimos el acceso a los datos a quienes lo necesitan para operar la plataforma. Si cambia cómo procesamos los datos, actualizaremos esta página y su fecha antes de aplicar el cambio a datos nuevos."],
    ["صفحة التواصل","Contact page","Página de contacto"],
    ["عناوين العروض وأوصافها تأتي من CPAGrip كما هي وقد تظهر بلغة المزود دون ترجمة؛ راجع شروط كل عرض قبل المتابعة.","Offer titles and descriptions come from CPAGrip as-is and may appear in the provider's language without translation; check each offer's terms before continuing.","Los títulos y descripciones de las ofertas vienen de CPAGrip tal cual y pueden aparecer en el idioma del proveedor sin traducción; revisa las condiciones de cada oferta antes de continuar."],
    ["الخطوة المدفوعة بعد العينة:","The paid step after the sample:","El paso de pago tras la muestra:"],
    ["AI Guide — دليل عملي بالإنجليزية، $7.49 على Gumroad","AI Guide — a practical guide in English, $7.49 on Gumroad","AI Guide: guía práctica en inglés, $7.49 en Gumroad"],
    ["(الدفع والتسليم عبر Gumroad)","(payment and delivery via Gumroad)","(pago y entrega vía Gumroad)"],
    ["مسار واحد واضح: جرّب مجاناً، ثم قرّر","One clear path: try it free, then decide","Un camino claro: pruébalo gratis y luego decide"],
    ["لا حساب ولا بطاقة للبدء. ادفع فقط إذا اخترت الدليل المدفوع بعد تجربة العينة.","No account and no card to start. Pay only if you choose the paid guide after trying the sample.","Sin cuenta ni tarjeta para empezar. Paga solo si eliges la guía de pago después de probar la muestra."],
    ["١ · العينة المجانية","1 · The free sample","1 · La muestra gratuita"],
    ["٢ · جرّبها بنفسك","2 · Try it yourself","2 · Pruébalo tú mismo"],
    ["٣ · الدليل المدفوع","3 · The paid guide","3 · La guía de pago"],
    ["10 أوامر عربية جاهزة للنسخ للمحتوى والتسويق والعمل والتعلّم","10 copy-ready Arabic prompts for content, marketing, work and learning","10 prompts en árabe listos para copiar para contenido, marketing, trabajo y aprendizaje"],
    ["حسّن أي أمر واختبره مجاناً في Prompt Lab قبل أي شراء","Improve any prompt and test it free in Prompt Lab before buying anything","Mejora cualquier prompt y pruébalo gratis en Prompt Lab antes de comprar"],
    ["افتح الأوامر العشرة","Open the ten prompts","Abre los diez prompts"],
    ["جرّب Prompt Lab","Try Prompt Lab","Prueba Prompt Lab"],
    ["AI Guide — دليل عملي بالإنجليزية عن الذكاء الاصطناعي · $7.49 · الدفع والتسليم عبر Gumroad","AI Guide — a practical English guide to AI · $7.49 · payment and delivery via Gumroad","AI Guide: guía práctica en inglés sobre IA · $7.49 · pago y entrega vía Gumroad"],
    ["اشترِ من Gumroad — $7.49","Buy on Gumroad — $7.49","Comprar en Gumroad — $7.49"],
    ["بقية الكتب والمنتجات وعروض الشركاء أسفل الصفحة؛ عروض الشركاء خارجية وقد تدفع عمولة للموقع عند إكمال إجراء مؤهل — راجع شروط كل عرض قبل المتابعة.","More books, products and partner offers are below; partner offers are external and may pay the site a commission for a qualifying action — check each offer’s terms before continuing.","Más libros, productos y ofertas de socios están abajo; las ofertas de socios son externas y pueden pagar una comisión al sitio por una acción válida: revisa las condiciones de cada oferta antes de continuar."],
    ["🎁 هديتك جاهزة هنا / Your gift is ready here:","🎁 Your gift is ready here:","🎁 Tu regalo está listo aquí:"],
    ["اختياري، بلا حساب. الهدية تظهر هنا فوراً. Optional, no account; the gift opens here instantly.","Optional, no account; the gift opens here instantly.","Opcional, sin cuenta; el regalo se abre aquí al instante."],
    ["إلغاء الاشتراك / Unsubscribe","Unsubscribe","Cancelar la suscripción"],
    ["للأولياء: عيّنة قصة وألغاز للأطفال","For parents: a free kids story & puzzles sample","Para padres: muestra gratuita de cuento y puzles para niños"],
    ["هدية مستقلة عن النشرة المهنية — افتحها مباشرة، دون بريد ودون حساب. · For parents: a free kids story & puzzles sample, separate from the newsletter — no email needed. · Para padres: muestra gratuita sin correo. · Pour les parents : échantillon gratuit sans e-mail.","A gift separate from the professional newsletter — open it directly, no email and no account needed.","Un regalo independiente del boletín profesional: ábrelo directamente, sin correo y sin cuenta."],
    ["عيّنة قصة وألغاز للأطفال — دون بريد","Kids story & puzzles sample — no email","Muestra de cuento y puzles para niños, sin correo"],
    ["الجيولوجيا ببساطة","Geology, simply","Geología, explicado fácil"],
    ["الطقس ببساطة","Weather, simply","El clima, explicado fácil"],
    ["دماغ الإنسان ببساطة","The human brain, simply","El cerebro humano, explicado fácil"],
    ["أعظم اختراعات العلم","Great inventions of science","Grandes inventos de la ciencia"],
    ["الضوء والصوت ببساطة","Light and sound, simply","Luz y sonido, explicado fácil"],
    ["الديناصورات ببساطة","Dinosaurs, simply","Dinosaurios, explicado fácil"],
    ["🧮 حاسبة جدوى الذكاء الاصطناعي — مجانية ودون حساب","🧮 Free AI ROI calculator — no account","🧮 Calculadora gratuita de rentabilidad de IA, sin cuenta"],
    ["· اختياري، بلا حساب / Optional, no account needed","· Optional, no account needed","· Opcional, sin cuenta"],
    ["🎁 10 أوامر عربية مجانية — بدون بريد","🎁 10 free Arabic prompts — no email","🎁 10 prompts gratis en árabe, sin correo"],
    ["مدونة MindWeave","MindWeave Blog","Blog MindWeave"],
    ["أحدث المقالات والدروس في عالم الذكاء الاصطناعي","The latest articles and tutorials from the world of AI","Los últimos artículos y tutoriales del mundo de la IA"],
    ["أدلة عملية:","Practical guides:","Guías prácticas:"],
    ["أدلة الكلمات المفتاحية","Keyword guides","Guías por palabra clave"],
    ["أفضل أدوات الذكاء الاصطناعي المجانية","Best free AI tools","Las mejores herramientas de IA gratuitas"],
    ["برومبتات جاهزة بالعربية","Ready-made prompts","Prompts listos para usar"],
    ["أدوات مجانية للطلاب","Free tools for students","Herramientas gratuitas para estudiantes"],
    ["ChatGPT أم Claude أم Gemini مجاناً؟","ChatGPT vs Claude vs Gemini, free?","¿ChatGPT, Claude o Gemini gratis?"],
    ["كيف تزيد تركيزك","How to improve your focus","Cómo mejorar tu concentración"],
    ["أفضل ذكاء اصطناعي للكتابة بالعربية","Best AI for Arabic writing","La mejor IA para escribir en árabe"],
    ["🎁 10 أوامر عربية مجانية للذكاء الاصطناعي","🎁 10 free Arabic AI prompts","🎁 10 prompts de IA gratuitos en árabe"],
    ["أوامر عملية جاهزة للنسخ للمحتوى والتسويق والعمل والتعلّم — دون حساب ودون بريد.","Practical copy-ready prompts for content, marketing, work and learning — no account, no email.","Prompts prácticos listos para copiar para contenido, marketing, trabajo y aprendizaje, sin cuenta ni correo."],
    ["انسخ الأوامر العشرة مجانًا ←","Copy the ten prompts free →","Copia los diez prompts gratis →"],
    ["حاسبة جدوى الذكاء الاصطناعي المجانية ←","Free AI ROI calculator →","Calculadora gratuita de rentabilidad de IA →"],
    ["حوّل الفكرة إلى أمر قابل للاستخدام","Turn the idea into a usable prompt","Convierte la idea en un prompt utilizable"],
    ["جرّب Prompt Lab مجانًا أو ابدأ من مجموعة الأوامر العملية.","Try Prompt Lab free or start from the practical prompt pack.","Prueba Prompt Lab gratis o empieza con el pack de prompts prácticos."],
    ["📖 مقالات ذات صلة","📖 Related articles","📖 Artículos relacionados"],
    ["منصة عالمية متكاملة لأوامر الذكاء الاصطناعي، القوالب الرقمية، وأدوات الإبداع.","A complete global platform for AI prompts, digital templates and creative tools.","Plataforma global integral de prompts de IA, plantillas digitales y herramientas creativas."],
    ["← العودة إلى المدونة","← Back to the blog","← Volver al blog"],
    ["فريق MindWeave","MindWeave Team","Equipo MindWeave"],
  ];
  /* Variant lookup: any of the AR/EN/ES forms maps to the full triple, so a
     node first rendered in English (CPAGrip, assistant, product cards) can
     still switch to Spanish/Arabic and back without a reload. */
  const byVariant = {};

  const frPairs = {
    'إعدادات الخصوصية والقياس':'Confidentialité et mesure',
    'قياس الزيارات (اختياري)':'Mesure des visites (facultatif)',
    'أوافق':'J’accepte','لا، شكراً':'Non merci',
    'نستعمل Google Analytics لقياس الزيارات بشكل مجمّع فقط إذا وافقتم، وبلا موافقة لا يُحمَّل أبداً. عدّاد Cloudflare Web Analytics يعمل بدون كوكيز وبدون تتبع فردي لأعداد مجمّعة فقط. الرفض لا يحجب أي محتوى.':'Nous utilisons Google Analytics pour compter les visites de façon agrégée uniquement si vous acceptez ; sans consentement, il n’est jamais chargé. Cloudflare Web Analytics compte les visites agrégées sans cookies ni suivi individuel. Refuser ne bloque jamais le contenu.',
    'البداية المجانية':'Départ gratuit','أوامر عربية مجانية':'Prompts arabes gratuits',
    'حاسبة جدوى AI':'Calculateur ROI IA','أوامر مجانية':'Prompts gratuits',
    'باحث أدوات AI':'Outils IA',
    'الرئيسية':'Accueil','المتجر':'Boutique','المكتبة المجانية':'Bibliothèque gratuite','المكتبة':'Bibliothèque',
    'المدونة':'Blog','السلة':'Panier','سلة التسوق':'Panier','سلة التسوق | MindWeave':'Panier | MindWeave','متابعة التسوق':'Continuer mes achats',
    'الإجمالي':'Total','مراجعة الطلب والدفع':'Vérifier la commande et payer',
    'لن يتم خصم أي مبلغ قبل تفعيل مزود دفع حقيقي.':'Aucun montant ne sera débité avant l’activation d’un vrai fournisseur de paiement.',
    'راجع المنتجات قبل الدفع. الحساب اختياري — لا حاجة لتسجيل الدخول لعرض السلة. كل منتج رقمي بكمية واحدة فقط.':'Vérifiez les produits avant de payer. Compte facultatif — aucune connexion requise pour voir le panier. Chaque produit numérique est en quantité unique.',
    'السلة فارغة حالياً':'Votre panier est vide','اكتشف المنتجات':'Découvrir les produits','حذف':'Retirer',
    'منتج رقمي · كمية واحدة · التسليم بعد تأكيد الدفع':'Produit numérique · quantité unique · livraison après confirmation du paiement',
    'تواصل معنا':'Contact','الأسئلة الشائعة':'FAQ','سياسة الخصوصية':'Politique de confidentialité','الخصوصية':'Confidentialité',
    'شروط الاستخدام':'Conditions d’utilisation','الشروط':'Conditions','من نحن':'À propos','المنصة':'Plateforme','الدعم':'Support','قانوني':'Juridique',
    'منتج رقمي':'Produits numériques','موارد مجانية للتحميل · Free Downloads':'Ressources gratuites à télécharger',
    'مقال عملي في المدونة · Blog Articles':'Articles pratiques du blog','مساعد داخل الموقع':'Assistant sur le site',
    'دفع إلكتروني':'Paiement en ligne','تحديثات مجانية':'Mises à jour gratuites','سياسة استرداد وفق الشروط':'Remboursement selon les conditions',
    'مسار واحد واضح: جرّب مجاناً، ثم قرّر':'Un parcours clair : essayez gratuitement, puis décidez',
    'لا حساب ولا بطاقة للبدء. ادفع فقط إذا اخترت الدليل المدفوع بعد تجربة العينة.':'Aucun compte ni carte pour commencer. Ne payez que si vous choisissez le guide payant après l’échantillon.',
    '١ · العينة المجانية':'1 · L’échantillon gratuit','٢ · جرّبها بنفسك':'2 · Essayez vous-même','٣ · الدليل المدفوع':'3 · Le guide payant',
    '10 أوامر عربية جاهزة للنسخ للمحتوى والتسويق والعمل والتعلّم':'10 prompts arabes prêts à copier pour le contenu, le marketing, le travail et l’apprentissage',
    'حسّن أي أمر واختبره مجاناً في Prompt Lab قبل أي شراء':'Améliorez un prompt et testez-le gratuitement dans Prompt Lab avant tout achat',
    'أسئلة شائعة · Frequently Asked Questions':'Questions fréquentes',
    '🔒 دفع إلكتروني · ⚡ منتجات رقمية · ↩️ استرداد وفق الشروط':'🔒 Paiement en ligne · ⚡ Produits numériques · ↩️ Remboursement selon les conditions',
    '🌐 منصاتنا الأربع — كل شيء في مكان واحد':'🌐 Nos quatre plateformes — tout au même endroit',
    '📱 امسح QR وافتح منصاتنا وحساباتنا مباشرة':'📱 Scannez un QR et ouvrez nos plateformes et comptes',
    '🎁 10 أوامر عربية مجانية — انسخ وجرّب فورًا':'🎁 10 prompts arabes gratuits — copiez et essayez tout de suite',
    'ابحث بالعنوان…':'Rechercher par titre…','بحث في المقالات':'Rechercher des articles',
    'اكتب سؤالك…':'Écrivez votre question…','Ask a question…':'Écrivez votre question…',
    'بريدك الإلكتروني (اختياري)':'Votre e-mail (facultatif)','العودة للأعلى':'Retour en haut',
    "🚀 سجّل حساب مجاناً":"🚀 Inscription gratuite",
    "سجّل حساب مجاناً":"Inscription gratuite",
    "🔐 دخول":"🔐 Connexion",
    "دخول":"Connexion",
    "إنشاء حساب":"Créer un compte",
    "تسجيل الدخول":"Connexion",
    "الاسم الكامل":"Nom complet",
    "البريد الإلكتروني":"E-mail",
    "كلمة المرور":"Mot de passe",
    "ليس لديك حساب؟":"Pas encore de compte ?",
    "هل لديك حساب بالفعل؟":"Vous avez déjà un compte ?",
    "🎁 10 أوامر مجانية":"🎁 10 prompts gratuits",
    "10 أوامر مجانية":"10 prompts gratuits",
    "برنامج المبدعين":"Programme créateurs",
    "تواصل معنا":"Contact",
    "نَسِج العقول":"Tisser des esprits",
    "بالذكاء الاصطناعي":"avec l’IA",
    "🌍 منصة عربية لأوامر ومنتجات الذكاء الاصطناعي":"🌍 Plateforme arabe de prompts et produits IA",
    "منصة عربية متكاملة لأوامر AI، القوالب الرقمية، والكتب الإلكترونية — مع Prompt Lab مجاني لاختبار أوامرك قبل الشراء":"Plateforme arabe complète de prompts IA, modèles numériques et livres électroniques — avec Prompt Lab gratuit pour tester avant d’acheter",
    "منصة عربية متكاملة لأوامر الذكاء الاصطناعي، القوالب الرقمية، والكتب الإلكترونية.":"Plateforme arabe complète de prompts IA, modèles numériques et livres électroniques.",
    "منصة عربية متكاملة للذكاء الاصطناعي":"Plateforme arabe complète d’IA",
    "🛒 استكشف المتجر":"🛒 Explorer la boutique",
    "⚗️ جرّب Prompt Lab مجاناً":"⚗️ Essayer Prompt Lab gratuitement",
    "🎁 احصل على 10 أوامر مجانية":"🎁 Obtenir 10 prompts gratuits",
    "اشترك في النشرة البريدية واحصل فوراً على مجموعة أوامر ChatGPT المختارة مجاناً":"Abonnez-vous à la newsletter et recevez aussitôt un pack gratuit de prompts ChatGPT",
    "احصل عليها →":"L’obtenir →",
    "© 2026 MindWeave — منصة عربية للذكاء الاصطناعي 🧠":"© 2026 MindWeave — Plateforme arabe d’IA 🧠",
    "© 2026 MindWeave — جميع الحقوق محفوظة 🧠":"© 2026 MindWeave — Tous droits réservés 🧠",
    "راسلنا:":"Écrivez-nous :",
    "🎁 عروض MindWeave الواضحة":"🎁 Offres MindWeave en toute clarté",
    "ابدأ مجاناً، وادفع فقط إذا اخترت منتجاً مدفوعاً. اسأل مساعد الذكاء الاصطناعي في أسفل الصفحة عن أي عرض أو سؤال.":"Commencez gratuitement et ne payez que si vous choisissez un produit payant. Demandez à l’assistant IA en bas de page pour toute offre ou question.",
    "مجاني":"Gratuit",
    "10 أوامر جاهزة + مكتبة تحميلات + Prompt Lab":"10 prompts prêts + bibliothèque de téléchargements + Prompt Lab",
    "احصل على المجاني":"Obtenir le pack gratuit",
    "منتجات رقمية":"Produits numériques",
    "حزمة أوامر $19.99 · قالب Notion $29.99 · دليل هندسة الأوامر $14.99":"Pack de prompts $19.99 · Modèle Notion $29.99 · Guide d’ingénierie de prompts $14.99",
    "شاهد المتجر":"Voir la boutique",
    "اسأل الذكاء الاصطناعي":"Demander à l’IA",
    "أسئلة عن العروض، الأسعار، أو تعلّم الأوامر — جواب فوري داخل الموقع":"Questions sur les offres, les prix ou l’apprentissage des prompts — réponse immédiate sur le site",
    "💬 اسأل المساعد":"💬 Demander à l’assistant",
    "عروض الشركاء أسفل الصفحة خارجية وقد تدفع عمولة للموقع عند إكمال إجراء مؤهل؛ راجع شروط كل عرض قبل المتابعة.":"Les offres partenaires ci-dessous sont externes et peuvent verser une commission au site pour une action valide ; vérifiez les conditions de chaque offre avant de continuer.",
    "موارد مجانية للتحميل":"Ressources gratuites à télécharger",
    "مقال عملي في المدونة":"Articles pratiques du blog",
    "دفع إلكتروني":"Paiement en ligne",
    "تحديثات مجانية":"Mises à jour gratuites",
    "سياسة استرداد وفق الشروط":"Remboursement selon les conditions",
    "🛒 المتجر":"🛒 Boutique",
    "منتجات":"Produits",
    "مميزة":"vedettes",
    "منتجات رقمية احترافية — تحميل فوري":"Produits numériques professionnels, livrés après l’achat selon chaque page produit",
    "الكل":"Tous",
    "🧠 أوامر AI":"🧠 Prompts IA",
    "🎨 تصميم":"🎨 Design",
    "📚 كتب":"📚 Livres",
    "💻 برمجة":"💻 Programmation",
    "عرض جميع المنتجات →":"Voir tous les produits →",
    "التفاصيل":"Détails",
    "التفاصيل · Details":"Détails",
    "+ أضف للسلة":"+ Ajouter au panier",
    "✓ تمت الإضافة":"✓ Ajouté",
    "لا توجد تقييمات":"Aucune évaluation",
    "اقرأ المزيد →":"Lire la suite →",
    "اقرأ المقال كاملاً ←":"Lire l’article complet →",
    "متجر المنتجات الرقمية":"Boutique de produits numériques",
    "أدوات وأوامر ذكاء اصطناعي عملية لتسريع عملك":"Outils et prompts IA pratiques pour travailler plus vite",
    "أوامر AI":"Prompts IA",
    "كتب إلكترونية":"Livres électroniques",
    "🎁 المجاني":"🎁 Gratuit",
    "حزمة أوامر ChatGPT الاحترافية":"Pack professionnel de prompts ChatGPT",
    "قالب Notion لإدارة المشاريع بالذكاء الاصطناعي":"Modèle Notion de gestion de projet avec IA",
    "دليل هندسة الأوامر (Prompt Engineering)":"Guide d’ingénierie de prompts",
    "بحث المنتجات":"Rechercher des produits",
    "ابحث في المنتجات…":"Rechercher des produits…",
    "عروض الشركاء · Partner Offers":"Offres partenaires",
    "عروض متاحة حسب موقعك":"Offres disponibles selon votre localisation",
    "تُحمَّل العروض بحسب موقعك بعد الضغط على الزر. قد يحصل الموقع على عمولة عند إكمال إجراء مؤهل عبر أحد الروابط.":"Les offres se chargent selon votre localisation après un clic sur le bouton. Le site peut recevoir une commission pour une action valide via un lien.",
    "العروض مقدمة من جهات خارجية وقد تتطلب تسجيلًا أو إكمال خطوات. راجع الشروط قبل المتابعة.":"Les offres viennent de fournisseurs externes et peuvent exiger une inscription ou des étapes supplémentaires. Vérifiez les conditions avant de continuer.",
    "عناوين العروض وأوصافها تأتي من CPAGrip كما هي وقد تظهر بلغة المزود دون ترجمة؛ راجع شروط كل عرض قبل المتابعة.":"Les titres et descriptions des offres viennent de CPAGrip tels quels et peuvent apparaître dans la langue du fournisseur sans traduction ; vérifiez les conditions de chaque offre avant de continuer.",
    "اعرض العروض المناسبة لبلدك":"Afficher les offres pour ma localisation",
    "بالضغط، يرسل متصفحك طلبًا إلى CPAGrip مع بيانات تقنية مثل عنوان IP ونوع المتصفح لتحديد العروض المناسبة لموقعك.":"En cliquant, votre navigateur envoie une demande à CPAGrip avec des données techniques comme votre adresse IP et votre navigateur pour trouver des offres adaptées à votre localisation.",
    "✨ لماذا MindWeave؟":"✨ Pourquoi MindWeave ?",
    "ميزات":"Fonctions pratiques",
    "لا تجدها":"en un seul endroit",
    "في أي مكان آخر":"",
    "جديد":"Nouveau",
    "اختبر وولّد أوامر احترافية مجاناً قبل الشراء":"Testez et générez des prompts professionnels gratuitement avant d’acheter",
    "منتجات حقيقية":"Produits réels",
    "منتجات رقمية تُسلَّم بعد إتمام الشراء وفق تفاصيل كل منتج":"Produits numériques livrés après l’achat, selon chaque page produit",
    "بيع أوامرك وقوالبك وبرنامج المبدعين قيد الإعداد — تُحدد العمولة كتابةً قبل أي بيع":"Vendez vos prompts et modèles. Le programme créateurs est en préparation — la commission est fixée par écrit avant toute vente",
    "💰 برنامج المبدعين":"💰 Programme créateurs",
    "حوّل إبداعك":"Transformez votre créativité",
    "إلى دخل":"en revenus",
    "انضم إلى مجتمع المبدعين في MindWeave — بيع أوامرك، قوالبك، وأدواتك الرقمية والعمولة تُحدد في اتفاق مكتوب قبل الإطلاق.":"Rejoignez la communauté de créateurs MindWeave — vendez vos prompts, modèles et outils numériques. La commission est fixée par écrit avant le lancement.",
    "قيد الإعداد":"En préparation",
    "عمولة المبدع":"Commission du créateur",
    "التسجيل كمبدع · Free Creator Signup":"Inscription créateur gratuite",
    "🔐 دخول · Login":"🔐 Connexion",
    "🚀 ابدأ مجاناً":"🚀 Commencer gratuitement",
    "أنشئ حساب مبدع في أقل من دقيقة":"Créez un compte créateur en moins d’une minute",
    "ارفع منتجك الرقمي":"Téléversez votre produit numérique",
    "أوامر AI، قوالب، كتب إلكترونية":"Prompts IA, modèles, livres électroniques",
    "ابدأ الكسب":"Commencez à gagner",
    "لا بيع ولا عمولة قبل اتفاق مكتوب وإطلاق رسمي":"Aucune vente ni commission avant un accord écrit et le lancement officiel",
    "أوافق على استلام رسائل النشرة والتحديثات من MindWeave.":"J’accepte de recevoir la newsletter et les nouveautés de MindWeave.",
    "إزاي أستلم المنتج؟ · How do I receive my product?":"Comment recevoir mon produit ?",
    "تُسلَّم المنتجات الرقمية بعد إتمام الشراء وفق تفاصيل صفحة المنتج، وتواصل معنا من صفحة التواصل إن واجهت مشكلة في الاستلام. · Digital products are delivered after checkout as described on the product page; contact us if delivery fails.":"Les produits numériques sont livrés après l’achat selon la page du produit ; contactez-nous si la livraison échoue.",
    "أقدر أجرّب قبل الشراء؟ · Can I try before buying?":"Puis-je essayer avant d’acheter ?",
    "أيوه، Prompt Lab مجاني لاختبار أوامرك قبل الشراء. · Yes, the free Prompt Lab lets you test prompts before buying.":"Oui, Prompt Lab est gratuit pour tester vos prompts avant d’acheter.",
    "فيه ضمان استرداد؟ · Money-back guarantee?":"Quelle est la politique de remboursement ?",
    "إذا لم يُسلَّم المنتج الرقمي أو كان به عيب تقني، نصلحه أو نسترد خلال 30 يوماً وفق الشروط. · If a digital product is not delivered or has a technical defect, we repair or refund within 30 days, per the terms.":"Si un produit numérique n’est pas livré ou présente un défaut technique, nous le réparons ou le remboursons sous 30 jours, selon les conditions.",
    "🛒 استكشف المتجر · Explore the Store":"🛒 Explorer la boutique",
    "اكتشف منصاتنا الأخرى · Explore our other platforms":"Découvrez nos autres plateformes",
    "ألعاب وسماعات وأجهزة ذكاء اصطناعي":"Jeux, casques et gadgets IA",
    "تفسير الأحلام":"Interprétation des rêves",
    "قصص الأطفال":"Histoires pour enfants",
    "📚 Our Books · كتبنا":"📚 Nos livres",
    "Practical English guides — AI, money, science, culture & politics · أدلة عملية بالإنجليزية":"Guides pratiques en anglais — IA, argent, science, culture et politique",
    "دليل الذكاء الاصطناعي":"Guide IA",
    "المال والأعمال":"Argent et affaires",
    "دليل العلوم":"Guide science",
    "دليل الثقافة":"Guide culture",
    "دليل السياسة":"Guide politique",
    "الفضاء ببساطة":"L’espace, expliqué simplement",
    "جسم الإنسان ببساطة":"Le corps humain, expliqué simplement",
    "الأرض والمناخ ببساطة":"La Terre et le climat, expliqué simplement",
    "الكيمياء ببساطة":"Chimie, expliqué simplement",
    "الفيزياء ببساطة":"Physique, expliqué simplement",
    "المحيطات ببساطة":"Océans, expliqué simplement",
    "الأحياء ببساطة":"Biologie, expliqué simplement",
    "الطاقة ببساطة":"Énergie, expliqué simplement",
    "النباتات ببساطة":"Plantes, expliqué simplement",
    "الحيوانات ببساطة":"Animaux, expliqué simplement",
    "كتب MindWeave على Gumroad":"Livres MindWeave sur Gumroad",
    "روابط خارجية: إتمام الشراء والدفع والاسترداد يتم على Gumroad، والسعر النهائي هو المعروض هناك. لا حاجة لحساب MindWeave للشراء من Gumroad.":"Liens externes : l’achat, le paiement et les remboursements se font sur Gumroad, où le prix final est affiché. Aucun compte MindWeave n’est requis pour acheter sur Gumroad.",
    "روابط خارجية: إتمام الشراء والدفع والاسترداد يتم على Gumroad، والسعر النهائي هو المعروض هناك. لا حاجة لحساب MindWeave لشراء الكتب.":"Liens externes : l’achat, le paiement et les remboursements se font sur Gumroad, où le prix final est affiché. Aucun compte MindWeave n’est requis pour acheter les livres.",
    "رموز QR":"Codes QR",
    "Scan a QR code — أو اضغط على أي بطاقة لفتح الرابط مباشرة · Weaver NEO MindWeave":"Scannez un QR code, ou touchez une carte pour ouvrir le lien · Weaver NEO MindWeave",
    "🌙 تفسير الأحلام | 🛒 عروض تقنية | 🤖 أدوات AI | 📚 قصص أطفال عربية مجانية — Barcelona":"🌙 Interprétation des rêves | 🛒 Offres tech | 🤖 Outils IA | 📚 Histoires pour enfants gratuites en arabe — Barcelone",
    "فيسبوك":"Facebook",
    "إنستغرام":"Instagram",
    "يوتيوب":"YouTube",
    "🎁 10 أوامر عربية مجانية — انسخ وجرّب فورًا":"🎁 10 prompts gratuits en arabe — copiez et essayez tout de suite",
    "سياسة الخصوصية":"Politique de confidentialité",
    "بحث...":"Rechercher...",
    "بريدك الإلكتروني...":"Votre e-mail...",
    "بريدك الإلكتروني":"Votre e-mail",
    "أدخل اسمك هنا":"Entrez votre nom",
    "أدخل اسمك":"Entrez votre nom",
    "الخطوة المدفوعة بعد العينة:":"L’étape payante après l’échantillon :",
    "AI Guide — دليل عملي بالإنجليزية، $7.49 على Gumroad":"AI Guide — guide pratique en anglais, $7.49 sur Gumroad",
    "(الدفع والتسليم عبر Gumroad)":"(paiement et livraison via Gumroad)",
    "افتح الأوامر العشرة":"Ouvrir les dix prompts",
    "جرّب Prompt Lab":"Essayer Prompt Lab",
    "AI Guide — دليل عملي بالإنجليزية عن الذكاء الاصطناعي · $7.49 · الدفع والتسليم عبر Gumroad":"AI Guide — guide pratique en anglais sur l’IA · $7.49 · paiement et livraison via Gumroad",
    "اشترِ من Gumroad — $7.49":"Acheter sur Gumroad — $7.49",
    "بقية الكتب والمنتجات وعروض الشركاء أسفل الصفحة؛ عروض الشركاء خارجية وقد تدفع عمولة للموقع عند إكمال إجراء مؤهل — راجع شروط كل عرض قبل المتابعة.":"D’autres livres, produits et offres partenaires sont ci-dessous ; les offres partenaires sont externes et peuvent verser une commission au site pour une action valide — vérifiez les conditions de chaque offre avant de continuer.",
    "🎁 هديتك جاهزة هنا / Your gift is ready here:":"🎁 Votre cadeau est prêt ici :",
    "اختياري، بلا حساب. الهدية تظهر هنا فوراً. Optional, no account; the gift opens here instantly.":"Facultatif, sans compte ; le cadeau s’ouvre ici immédiatement.",
    "إلغاء الاشتراك / Unsubscribe":"Se désinscrire",
    "للأولياء: عيّنة قصة وألغاز للأطفال":"Pour les parents : échantillon gratuit d’histoire et d’énigmes pour enfants",
    "هدية مستقلة عن النشرة المهنية — افتحها مباشرة، دون بريد ودون حساب. · For parents: a free kids story & puzzles sample, separate from the newsletter — no email needed. · Para padres: muestra gratuita sin correo. · Pour les parents : échantillon gratuit sans e-mail.":"Un cadeau indépendant de la newsletter professionnelle — ouvrez-le directement, sans e-mail et sans compte.",
    "عيّنة قصة وألغاز للأطفال — دون بريد":"Échantillon d’histoire et d’énigmes pour enfants — sans e-mail",
    "الجيولوجيا ببساطة":"Géologie, expliqué simplement",
    "الطقس ببساطة":"Météo, expliqué simplement",
    "دماغ الإنسان ببساطة":"Le cerveau humain, expliqué simplement",
    "أعظم اختراعات العلم":"Grandes inventions de la science",
    "الضوء والصوت ببساطة":"Lumière et son, expliqué simplement",
    "الديناصورات ببساطة":"Dinosaures, expliqué simplement",
    "🧮 حاسبة جدوى الذكاء الاصطناعي — مجانية ودون حساب":"🧮 Calculateur gratuit de rentabilité IA — sans compte",
    "· اختياري، بلا حساب / Optional, no account needed":"· Facultatif, sans compte",
    "🎁 10 أوامر عربية مجانية — بدون بريد":"🎁 10 prompts gratuits en arabe — sans e-mail",
    "مدونة MindWeave":"Blog MindWeave",
    "أحدث المقالات والدروس في عالم الذكاء الاصطناعي":"Les derniers articles et tutoriels du monde de l’IA",
    "أدلة عملية:":"Guides pratiques :",
    "أدلة الكلمات المفتاحية":"Guides par mot-clé",
    "أفضل أدوات الذكاء الاصطناعي المجانية":"Meilleurs outils d’IA gratuits",
    "برومبتات جاهزة بالعربية":"Prompts prêts à l’emploi",
    "أدوات مجانية للطلاب":"Outils gratuits pour étudiants",
    "ChatGPT أم Claude أم Gemini مجاناً؟":"ChatGPT, Claude ou Gemini gratuit ?",
    "كيف تزيد تركيزك":"Comment améliorer sa concentration",
    "أفضل ذكاء اصطناعي للكتابة بالعربية":"Meilleure IA pour écrire en arabe",
    "🎁 10 أوامر عربية مجانية للذكاء الاصطناعي":"🎁 10 prompts IA gratuits en arabe",
    "أوامر عملية جاهزة للنسخ للمحتوى والتسويق والعمل والتعلّم — دون حساب ودون بريد.":"Prompts pratiques prêts à copier pour le contenu, le marketing, le travail et l’apprentissage — sans compte ni e-mail.",
    "انسخ الأوامر العشرة مجانًا ←":"Copier les dix prompts gratuitement →",
    "حاسبة جدوى الذكاء الاصطناعي المجانية ←":"Calculateur gratuit de rentabilité IA →",
    "حوّل الفكرة إلى أمر قابل للاستخدام":"Transformez l’idée en prompt utilisable",
    "جرّب Prompt Lab مجانًا أو ابدأ من مجموعة الأوامر العملية.":"Essayez Prompt Lab gratuitement ou commencez par le pack de prompts pratiques.",
    "📖 مقالات ذات صلة":"📖 Articles liés",
    "منصة عالمية متكاملة لأوامر الذكاء الاصطناعي، القوالب الرقمية، وأدوات الإبداع.":"Plateforme mondiale complète de prompts IA, modèles numériques et outils créatifs.",
    "← العودة إلى المدونة":"← Retour au blog",
    "فريق MindWeave":"Équipe MindWeave",
    "أرسل لي الموارد":"Envoyez-moi les ressources",
    "إلغاء الاشتراك":"Se désinscrire",
    "افتح الهدية →":"Ouvrir mon cadeau →",
    "توليد أمر":"Générer",
    "تحسين أمر":"Améliorer",
    "ترجمة":"Traduire",
    "عام":"Général",
    "تسويق":"Marketing",
    "تصميم":"Design",
    "برمجة":"Programmation",
    "محتوى":"Contenu",
    "أعمال":"Affaires",
    "📝 وصف احتياجك":"📝 Décrivez votre besoin",
    "⚡ توليد أمر احترافي":"⚡ Générer un prompt professionnel",
    "🤖 الأمر المُولَّد":"🤖 Prompt généré",
    "سيظهر الأمر المُولَّد هنا...":"Votre prompt généré apparaîtra ici...",
    "📋 نسخ":"📋 Copier",
    "💾 حفظ":"💾 Sauvegarder",
    "💰 بيع في المتجر":"💰 Vendre en boutique",
  };
  pairs.concat(extraPairs, placeholders).forEach(([ar, en, es]) => {
    const entry = { ar, en, es, fr: frPairs[ar] || frPairs[en] || en };
    [ar, en, es, entry.fr].forEach((variant) => {
      if (variant && !byVariant[variant]) byVariant[variant] = entry;
    });
  });
  const originals = new WeakMap();
  let applying = false;
  /* Nodes rendered by scripts in the load language (not static bilingual
     markup): in Arabic mode these must become Arabic, not stay English. */
  const DYNAMIC_AR = '.mw-ai-panel,.mw-ai-toggle,[data-cpagrip-offers],#analytics-consent-link,#analytics-consent-dialog';

  function translateText(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || ['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE'].includes(p.tagName)) return NodeFilter.FILTER_REJECT;
        if (p.closest('.mw-ai-messages,.lang-dropdown,.mw-langbar')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!originals.has(node)) originals.set(node, node.nodeValue);
      const raw = originals.get(node);
      const entry = byVariant[raw.trim()] || byVariant[node.nodeValue.trim()];
      if (lang === 'ar') {
        /* Restore the exact original (Arabic source, or originally-English
           bilingual markup) instead of leaving EN/ES behind. */
        const dynamic = node.parentElement && node.parentElement.closest(DYNAMIC_AR);
        const target = dynamic && entry ? entry.ar : raw;
        if (node.nodeValue !== target) node.nodeValue = target;
        return;
      }
      if (!entry) return;
      const hit = entry[lang];
      if (hit === undefined) return;
      const cur = node.nodeValue;
      const lead = cur.match(/^\s*/)[0];
      const tail = cur.match(/\s*$/)[0];
      const next = hit === '' ? '' : lead + hit + tail;
      if (cur !== next) node.nodeValue = next;
    });
    if (document.title) {
      const entry = byVariant[document.title.trim()];
      if (entry && entry[lang] && document.title !== entry[lang]) document.title = entry[lang];
    }
    root.querySelectorAll && root.querySelectorAll('[title],[aria-label],[alt],[placeholder]').forEach((el) => {
      if (el.closest('.lang-dropdown,.mw-langbar')) return;
      ['title', 'aria-label', 'alt', 'placeholder'].forEach((attr) => {
        const cur = el.getAttribute(attr); if (!cur) return;
        const keyName = 'mwOrig' + attr.replace('-', '');
        if (!el.dataset[keyName]) el.dataset[keyName] = cur;
        const entry = byVariant[el.dataset[keyName].trim()] || byVariant[cur.trim()];
        if (lang === 'ar') {
          const target = el.closest(DYNAMIC_AR) && entry ? entry.ar : el.dataset[keyName];
          if (cur !== target) el.setAttribute(attr, target);
          return;
        }
        const hit = entry && entry[lang];
        if (hit && cur !== hit) el.setAttribute(attr, hit);
      });
    });
  }

  /* Bottom core link strip (worker CORE_LINKS, server-labelled in the
     load language): an in-page language switch must relabel it and
     repoint its ?lang= hrefs, or e.g. ES->FR left Spanish labels
     (Inicio gratuito, Creadores, Contacto...) linking to ?lang=es.
     Keyed by href, not text, so wording collisions with nav/footer
     strings (Contact us/Contáctanos, Creator Program) cannot leak in. */
  const CORE_LINK_LABELS = {
    '/': { ar: 'الرئيسية', en: 'Home', es: 'Inicio', fr: 'Accueil' },
    '/store': { ar: 'المتجر', en: 'Store', es: 'Tienda', fr: 'Boutique' },
    '/library': { ar: 'المكتبة المجانية', en: 'Free Library', es: 'Biblioteca gratuita', fr: 'Bibliothèque gratuite' },
    '/prompt-lab': { ar: 'Prompt Lab', en: 'Prompt Lab', es: 'Prompt Lab', fr: 'Prompt Lab' },
    '/ai-tools-finder': { ar: 'باحث أدوات AI', en: 'AI Tools Finder', es: 'Buscador de herramientas IA', fr: 'Outils IA' },
    '/blog': { ar: 'المدونة', en: 'Blog', es: 'Blog', fr: 'Blog' },
    '/free-starter': { ar: 'البداية المجانية', en: 'Free Starter', es: 'Inicio gratuito', fr: 'Départ gratuit' },
    '/free-arabic-prompts': { ar: 'أوامر عربية مجانية', en: 'Free Arabic Prompts', es: 'Prompts árabes gratuitos', fr: 'Prompts arabes gratuits' },
    '/ai-roi-calculator': { ar: 'حاسبة جدوى AI', en: 'AI ROI Calculator', es: 'Calculadora ROI IA', fr: 'Calculateur ROI IA' },
    '/campaign-free-prompts': { ar: 'أوامر مجانية', en: 'Free Prompts', es: 'Prompts gratuitos', fr: 'Prompts gratuits' },
    '/creators': { ar: 'برنامج المبدعين', en: 'Creators', es: 'Creadores', fr: 'Créateurs' },
    '/about': { ar: 'من نحن', en: 'About', es: 'Nosotros', fr: 'À propos' },
    '/contact': { ar: 'تواصل معنا', en: 'Contact', es: 'Contacto', fr: 'Contact' },
    '/faq': { ar: 'الأسئلة الشائعة', en: 'FAQ', es: 'Preguntas frecuentes', fr: 'FAQ' },
    '/privacy': { ar: 'الخصوصية', en: 'Privacy', es: 'Privacidad', fr: 'Confidentialité' },
    '/terms': { ar: 'الشروط', en: 'Terms', es: 'Términos', fr: 'Conditions' },
  };
  function fixCoreLinks() {
    document.querySelectorAll('[data-core-links] a[href]').forEach((a) => {
      try {
        const u = new URL(a.getAttribute('href'), location.href);
        const label = CORE_LINK_LABELS[u.pathname];
        if (!label) return;
        if (a.textContent.trim() !== label[lang]) a.textContent = label[lang];
        if (lang === 'ar') u.searchParams.delete('lang');
        else u.searchParams.set('lang', lang);
        const next = u.pathname + u.search + u.hash;
        if (a.getAttribute('href') !== next) a.setAttribute('href', next);
      } catch (e) { /* ignore */ }
    });
  }

  function applyLanguage() {
    lang = currentLang();
    if (document.documentElement.lang !== lang) document.documentElement.lang = lang;
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (document.documentElement.dir !== dir) document.documentElement.dir = dir;
    if (document.body && document.body.getAttribute('data-lang') !== lang) document.body.setAttribute('data-lang', lang);
    document.querySelectorAll('.mw-langbar button').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    const toggle = document.querySelector('.mw-menu-toggle');
    if (toggle) toggle.setAttribute('aria-label', { ar: 'فتح القائمة', en: 'Open menu', es: 'Abrir menú', fr: 'Ouvrir le menu' }[lang]);
    /* Canonical/og:locale follow the claimed hreflang alternate for this
       language only; pages without an alternate for it keep the Arabic
       canonical, so untranslated variants are never claimed as indexed
       translations. */
    try {
      const alt = document.querySelector('link[rel="alternate"][hreflang="' + lang + '"]');
      if (alt) {
        const canon = document.querySelector('link[rel="canonical"]');
        if (canon && canon.href !== alt.href) canon.href = alt.href;
        const ogUrl = document.querySelector('meta[property="og:url"]');
        if (ogUrl) ogUrl.setAttribute('content', alt.href);
      }
      const locales = { ar: 'ar_EG', en: 'en_US', es: 'es_ES', fr: 'fr_FR' };
      const ogLocale = document.querySelector('meta[property="og:locale"]');
      if (ogLocale && locales[lang]) ogLocale.setAttribute('content', locales[lang]);
    } catch (e) { /* ignore */ }
    applying = true;
    translateText(document.body);
    fixCoreLinks();
    applying = false;
    fixGumroad();
    syncCartBadge();
  }
  window.__mwApplyLanguage = applyLanguage;

  function makeLangBar() {
    const bar = document.createElement('div');
    bar.className = 'mw-langbar';
    bar.setAttribute('aria-label', 'Language / اللغة / Idioma / Langue');
    [['ar', 'العربية'], ['en', 'EN'], ['es', 'ES'], ['fr', 'FR']].forEach(([code, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.lang = code;
      b.textContent = label;
      b.setAttribute('aria-pressed', String(code === lang));
      b.addEventListener('click', () => {
        try { localStorage.setItem('mw_lang', code); } catch (e) { /* ignore */ }
        closeLangMenus(true);
        try {
          const u = new URL(location.href);
          if (code === 'ar') u.searchParams.delete('lang'); else u.searchParams.set('lang', code);
          location.href = u.pathname + u.search + u.hash;
        } catch (e) { location.reload(); }
      });
      bar.appendChild(b);
    });
    return bar;
  }

  /* Safety net: content sections must never sit after the footer. */
  function cartItemCount() {
    try {
      const cart = JSON.parse(localStorage.getItem('mw_cart') || '[]');
      if (!Array.isArray(cart)) return 0;
      const seen = new Set();
      let n = 0;
      cart.forEach((item) => {
        const id = item && typeof item === 'object' ? item.id : item;
        if (id === undefined || id === null || seen.has(String(id))) return;
        seen.add(String(id));
        n += 1;
      });
      return n;
    } catch (e) { return 0; }
  }
  function syncCartBadge() {
    /* Source of truth is the stored cart, not whatever number a page
       happened to render: pages without their own counter (and stale
       counters after add/remove/clear) showed a hidden or wrong badge.
       Hidden at 0 (a visible "0" reads as a broken counter); the cart
       link itself stays reachable. */
    const n = cartItemCount();
    document.querySelectorAll('#cartCount').forEach((el) => {
      if (el.textContent !== String(n)) el.textContent = String(n);
      el.classList.toggle('mw-cart-visible', n > 0);
      el.setAttribute('aria-label', { ar: 'عناصر السلة: ', en: 'Cart items: ', es: 'Artículos en el carrito: ', fr: 'Articles du panier : ' }[lang] + n);
    });
  }
  window.__mwSyncCartBadge = syncCartBadge;

  function closeLangMenus(closeMobile) {
    document.querySelectorAll('.lang-selector.active').forEach((s) => s.classList.remove('active'));
    const btn = document.getElementById('langBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (!closeMobile) return;
    document.querySelectorAll('.mw-mobile-menu.is-open, #mobileNav.is-open').forEach((m) => {
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
    document.querySelectorAll('.mw-menu-toggle, #menuToggle').forEach((t) =>
      t.setAttribute('aria-expanded', 'false'));
  }
  window.__mwCloseLangMenus = closeLangMenus;
  function syncLangMenuAria() {
    const sel = document.getElementById('langSelector');
    const btn = document.getElementById('langBtn');
    if (!btn) return;
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', String(Boolean(sel && sel.classList.contains('active'))));
    const menu = document.getElementById('langMenu');
    if (menu) { btn.setAttribute('aria-controls', 'langMenu'); menu.setAttribute('role', 'menu'); }
    document.querySelectorAll('.lang-option').forEach((o) => {
      o.setAttribute('role', 'menuitem');
      if (!o.hasAttribute('tabindex')) o.setAttribute('tabindex', '0');
    });
  }

  function fixSectionOrder() {
    /* Duplicate guard: keep the first copy of each promo/ecosystem block. */
    ['.faq-best-practice', '.cross-promo', '#qr-strip', '.mw-social',
     '.mw-ecosystem', '.mw-gumroad-book', '.mw-gumroad-books',
     '.sticky-mobile-cta'].forEach((sel) => {
      document.querySelectorAll(sel).forEach((sec, i) => { if (i > 0) sec.remove(); });
    });
    const footer = document.querySelector('footer');
    if (!footer) return;
    const movable = '.faq-best-practice,.cross-promo,#qr-strip,.mw-social,.mw-ecosystem,.mw-gumroad-book,.mw-gumroad-books';
    document.querySelectorAll(movable).forEach((sec) => {
      if (footer.compareDocumentPosition(sec) & Node.DOCUMENT_POSITION_FOLLOWING) {
        footer.parentNode.insertBefore(sec, footer);
      }
    });
  }

  function buildMenu() {
    const nav = document.querySelector('nav');
    if (!nav) {
      if (!document.querySelector('.mw-langbar') && document.body) {
        const bar = makeLangBar();
        bar.classList.add('mw-langbar-standalone');
        document.body.prepend(bar);
      }
      return;
    }
    if (nav.dataset.mwMenu) return;
    nav.dataset.mwMenu = '1';
    const holder = nav.querySelector('.nav-buttons') || nav;
    const nativeLang = document.getElementById('langBtn');
    const oldToggle = document.getElementById('langToggle');
    if (!nativeLang) {
      const bar = makeLangBar();
      if (oldToggle) { oldToggle.replaceWith(bar); } else { holder.appendChild(bar); }
    }
    let menu = document.getElementById('mobileNav');
    const hadMenu = Boolean(menu);
    let toggle = document.getElementById('menuToggle') || nav.querySelector('.menu-toggle');
    if (!menu) {
      menu = document.createElement('div');
      menu.className = 'mw-mobile-menu';
      menu.id = 'mwMobileMenu';
      menu.setAttribute('aria-hidden', 'true');
      const seen = new Set();
      nav.querySelectorAll('.nav-links a').forEach((a) => {
        const href = a.getAttribute('href');
        if (!href || seen.has(href)) return;
        seen.add(href);
        const link = document.createElement('a');
        link.href = href;
        link.textContent = a.textContent.trim();
        menu.appendChild(link);
      });
      if (!seen.size) {
        [['/','الرئيسية'],['/store','المتجر'],['/library','المكتبة المجانية'],
         ['/campaign-free-prompts','🎁 10 أوامر مجانية'],['/prompt-lab','Prompt Lab ✨'],
         ['/creators','برنامج المبدعين'],['/blog','المدونة']].forEach(([href, label]) => {
          const link = document.createElement('a');
          link.href = href;
          link.textContent = label;
          menu.appendChild(link);
        });
      }
      const signup = document.createElement('a');
      signup.href = '/signup';
      signup.className = 'mw-menu-signup';
      signup.textContent = '🚀 سجّل حساب مجاناً';
      const login = document.createElement('a');
      login.href = '/login';
      login.className = 'mw-menu-login';
      login.textContent = '🔐 دخول';
      menu.append(signup, login, makeLangBar());
      nav.after(menu);
    } else {
      menu.classList.add('mw-mobile-menu');
      if (!menu.querySelector('a[href="/signup"]')) {
        const signup = document.createElement('a');
        signup.href = '/signup';
        signup.className = 'mw-menu-signup';
        signup.textContent = '🚀 سجّل حساب مجاناً';
        const login = document.createElement('a');
        login.href = '/login';
        login.className = 'mw-menu-login';
        login.textContent = '🔐 دخول';
        menu.append(signup, login, makeLangBar());
      }
    }
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'mw-menu-toggle';
      toggle.textContent = '☰';
      holder.appendChild(toggle);
    } else {
      toggle.classList.add('mw-menu-toggle');
    }
    const menuLabel = { ar: 'فتح القائمة', en: 'Open menu', es: 'Abrir menú', fr: 'Ouvrir le menu' }[lang];
    toggle.setAttribute('aria-label', menuLabel);
    toggle.setAttribute('aria-expanded', 'false');
    if (!hadMenu) toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-hidden', String(!open));
    });
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        menu.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-hidden', 'true');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        menu.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function fixGumroad() {
    lang = currentLang();
    const title = {
      ar: 'شراء خارجي على Gumroad — السعر النهائي يظهر هناك',
      en: 'External checkout on Gumroad — final price shown there',
      es: 'Compra externa en Gumroad: el precio final se muestra allí',
      fr: 'Achat externe sur Gumroad — prix final affiché là-bas'
    }[lang];
    document.querySelectorAll('a[href*="gumroad.com"]').forEach((a) => {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      if (a.title !== title) a.title = title;
    });
  }

  function dedupeCart() {
    try {
      const cart = JSON.parse(localStorage.getItem('mw_cart') || '[]');
      if (!Array.isArray(cart)) return;
      const seen = new Set();
      const out = [];
      cart.forEach((item) => {
        const id = item && typeof item === 'object' ? item.id : item;
        if (id === undefined || id === null || seen.has(String(id))) return;
        seen.add(String(id));
        out.push(item && typeof item === 'object' ? Object.assign({}, item, { quantity: 1 }) : item);
      });
      localStorage.setItem('mw_cart', JSON.stringify(out));
    } catch (e) { /* storage optional */ }
  }

  function init() {
    fixSectionOrder();
    buildMenu();
    dedupeCart();
    applyLanguage();
    /* Re-apply for dynamically rendered products/blog/assistant/CPAGrip and
       for no-reload language switches (EN->ES->EN->AR). The observer must
       run in Arabic too, or switching away from Arabic leaks Arabic. */
    let timer = null;
    const schedule = () => {
      if (applying) return;
      clearTimeout(timer);
      timer = setTimeout(applyLanguage, 60);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['data-lang']
    });
    syncLangMenuAria();
    /* Capture phase: schedule the close before any page handler can
       stopPropagation() the bubble click; the deferred close runs after
       the page's own language handler, so the menu never stays open. */
    document.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('.lang-option')) {
        setTimeout(() => { closeLangMenus(true); applyLanguage(); }, 0);
      }
    }, true);
    document.addEventListener('click', (e) => {
      /* Bubble phase: the page's own .lang-option handler (which used to
         toggle the menu, reopening it when it was already closed) has
         already run, so closing here always wins. */
      if (e.target.closest('.lang-option')) {
        closeLangMenus(true);
        setTimeout(applyLanguage, 0);
        return;
      }
      if (e.target.closest('#langBtn')) { syncLangMenuAria(); return; }
      if (!e.target.closest('.lang-selector')) closeLangMenus();
      /* Navigation closes every menu before the next page paints. */
      if (e.target.closest('a[href]')) closeLangMenus(true);
      /* Add/remove buttons update storage in their own handler first. */
      setTimeout(syncCartBadge, 0);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLangMenus(true);
      const opt = e.target.closest && e.target.closest('.lang-option');
      if (opt && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); opt.click(); }
    });
    document.addEventListener('mw:languagechange', () => { closeLangMenus(true); setTimeout(applyLanguage, 0); });
    window.addEventListener('storage', (e) => {
      if (e.key === 'mw_lang') schedule();
      if (e.key === 'mw_cart') syncCartBadge();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
