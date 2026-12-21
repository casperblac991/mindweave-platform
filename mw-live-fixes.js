/* MindWeave thorough fixes 2026-12-21: AR/EN/ES for every visible string,
   hamburger menu (signup/login inside), section-order safety net,
   Gumroad external disclosure, digital-cart dedupe (id or object carts). */
(() => {
  'use strict';
  const saved = (() => { try { return localStorage.getItem('mw_lang'); } catch (e) { return null; } })();
  const lang = ['ar', 'en', 'es', 'fr'].includes(saved) ? saved : 'ar';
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
    ['اعرض العروض المناسبة لبلدك','Show offers for my country','Mostrar ofertas para mi país'],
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
    ['مسودتك تُحفظ محلياً في متصفحك فقط. لا تدخل كلمات مرور أو بيانات حساسة. يمكنك الكتابة بالعربية أو English أو Español؛ النتيجة تتبع لغة إدخالك قدر الإمكان. إذا كان الحقل فارغاً لن نولّد نتيجة وهمية.','Your draft is saved only locally in your browser. Do not enter passwords or sensitive data. You can write in Arabic, English, or Spanish; the result follows your input language where possible. If the field is empty we will not invent a fake result.','Tu borrador se guarda solo localmente en tu navegador. No introduzcas contraseñas ni datos sensibles. Puedes escribir en árabe, inglés o español; el resultado sigue el idioma de tu texto cuando es posible. Si el campo está vacío no inventaremos un resultado falso.']
  ];
  const placeholders = [
    ['بحث...','Search...','Buscar...'],
    ['مثال: أريد أمر لإنشاء محتوى تسويقي لمتجر إلكتروني يبيع عطوراً فاخرة...','Example: I want a prompt to create marketing content for an online perfume store...','Ejemplo: quiero un prompt para crear contenido de marketing para una tienda de perfumes en línea...'],
    ['بريدك الإلكتروني...','Your email...','Tu correo electrónico...'],
    ['ابحث بالعنوان…','Search by title…','Buscar por título…'],
    ['مثال: أصحاب المشاريع الصغيرة','Example: small business owners','Ejemplo: dueños de pequeños negocios'],
    ['مثال: لغة عربية، مختصر، دون مبالغة','Example: clear language, brief, no hype','Ejemplo: lenguaje claro, breve, sin exagerar'],
    ['مثال: اكتب لي مقالاً عن فوائد القهوة...','Example: write me an article about the benefits of coffee...','Ejemplo: escríbeme un artículo sobre los beneficios del café...']
  ];
  const table = {};
  pairs.concat(placeholders).forEach(([ar, en, es]) => { table[ar] = { en, es, fr: en }; });
  const originals = new WeakMap();
  let applying = false;

  function translateText(root) {
    if (lang === 'ar' || !root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || ['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE'].includes(p.tagName)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!originals.has(node)) originals.set(node, node.nodeValue);
      const raw = originals.get(node);
      const key = raw.trim();
      const hit = table[key] && table[key][lang];
      if (hit !== undefined && hit !== key) {
        const lead = raw.match(/^\s*/)[0];
        const tail = raw.match(/\s*$/)[0];
        node.nodeValue = hit === '' ? '' : lead + hit + tail;
      }
    });
    root.querySelectorAll && root.querySelectorAll('[placeholder]').forEach((el) => {
      if (!el.dataset.mwPh) el.dataset.mwPh = el.getAttribute('placeholder') || '';
      const hit = table[el.dataset.mwPh] && table[el.dataset.mwPh][lang];
      if (hit) el.setAttribute('placeholder', hit);
    });
  }

  function applyLanguage() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (document.body) document.body.setAttribute('data-lang', lang);
    document.querySelectorAll('.mw-langbar button').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    applying = true;
    translateText(document.body);
    applying = false;
  }

  function makeLangBar() {
    const bar = document.createElement('div');
    bar.className = 'mw-langbar';
    bar.setAttribute('aria-label', 'Language / اللغة / Idioma');
    [['ar', 'العربية'], ['en', 'EN'], ['es', 'ES']].forEach(([code, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.lang = code;
      b.textContent = label;
      b.setAttribute('aria-pressed', String(code === lang));
      b.addEventListener('click', () => {
        try { localStorage.setItem('mw_lang', code); } catch (e) { /* ignore */ }
        location.reload();
      });
      bar.appendChild(b);
    });
    return bar;
  }

  /* Safety net: content sections must never sit after the footer. */
  function fixSectionOrder() {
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
    if (!nav || nav.dataset.mwMenu) return;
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
        [['index.html','الرئيسية'],['store.html','المتجر'],['library.html','المكتبة المجانية'],
         ['campaign-free-prompts.html','🎁 10 أوامر مجانية'],['prompt-lab.html','Prompt Lab ✨'],
         ['creators.html','برنامج المبدعين'],['blog.html','المدونة']].forEach(([href, label]) => {
          const link = document.createElement('a');
          link.href = href;
          link.textContent = label;
          menu.appendChild(link);
        });
      }
      const signup = document.createElement('a');
      signup.href = 'signup.html';
      signup.className = 'mw-menu-signup';
      signup.textContent = '🚀 سجّل حساب مجاناً';
      const login = document.createElement('a');
      login.href = 'login.html';
      login.className = 'mw-menu-login';
      login.textContent = '🔐 دخول';
      menu.append(signup, login, makeLangBar());
      nav.after(menu);
    } else {
      menu.classList.add('mw-mobile-menu');
      if (!menu.querySelector('a[href="signup.html"]')) {
        const signup = document.createElement('a');
        signup.href = 'signup.html';
        signup.className = 'mw-menu-signup';
        signup.textContent = '🚀 سجّل حساب مجاناً';
        const login = document.createElement('a');
        login.href = 'login.html';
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
    const title = {
      ar: 'شراء خارجي على Gumroad — السعر النهائي يظهر هناك',
      en: 'External checkout on Gumroad — final price shown there',
      es: 'Compra externa en Gumroad: el precio final se muestra allí',
      fr: 'Achat externe sur Gumroad — prix final affiché là-bas'
    }[lang];
    document.querySelectorAll('a[href*="gumroad.com"]').forEach((a) => {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.title = title;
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
    fixGumroad();
    dedupeCart();
    applyLanguage();
    /* Re-apply for dynamically rendered products/blog/assistant/auth modal. */
    let timer = null;
    const observer = new MutationObserver(() => {
      if (applying || lang === 'ar') return;
      clearTimeout(timer);
      timer = setTimeout(() => { fixGumroad(); applyLanguage(); }, 120);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
