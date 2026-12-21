/* MindWeave live fixes: language bar EN/ES/AR, external disclosure, dedupe cart */
(()=>{const langs=['ar','en','es'];
 const labels={ar:'العربية',en:'EN',es:'ES'};
 const dict={en:{'المتجر':'Store','المكتبة المجانية':'Free Library','المكتبة':'Library','المدونة':'Blog','السلة':'Cart','الرئيسية':'Home','تواصل معنا':'Contact','الأسئلة الشائعة':'FAQ','الخصوصية':'Privacy','الشروط':'Terms','دخول':'Login','إنشاء حساب':'Sign up','سلة التسوق':'Cart','متابعة التسوق':'Continue shopping','شراء الآن':'Add to cart','التفاصيل':'Details','مراجعة الطلب':'Review order'},
 es:{'المتجر':'Tienda','المكتبة المجانية':'Biblioteca gratuita','المكتبة':'Biblioteca','المدونة':'Blog','السلة':'Carrito','الرئيسية':'Inicio','تواصل معنا':'Contacto','الأسئلة الشائعة':'Preguntas frecuentes','الخصوصية':'Privacidad','الشروط':'Términos','دخول':'Entrar','إنشاء حساب':'Crear cuenta','سلة التسوق':'Carrito','متابعة التسوق':'Seguir comprando','شراء الآن':'Añadir al carrito','التفاصيل':'Detalles','مراجعة الطلب':'Revisar pedido'}};
 function apply(lang){if(!langs.includes(lang))lang='ar';localStorage.setItem('mw_lang',lang);document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  document.querySelectorAll('.mw-langbar button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  if(lang!=='ar'){const d=dict[lang];document.querySelectorAll('a,button,h1,h2,h3,span,p,label').forEach(el=>{if(el.children.length===0){const t=el.textContent.trim();if(d[t])el.textContent=d[t];}});}}
 const bar=document.createElement('div');bar.className='mw-langbar';bar.setAttribute('aria-label','Language');
 bar.innerHTML=langs.map(l=>`<button type="button" data-lang="${l}">${labels[l]}</button>`).join('');
 document.body.appendChild(bar);
 bar.addEventListener('click',e=>{const b=e.target.closest('button');if(b){apply(b.dataset.lang);if(b.dataset.lang!=='ar')location.reload();}});
 apply(localStorage.getItem('mw_lang')||document.documentElement.lang||'ar');
 // External Gumroad disclosure + safe rel
 document.querySelectorAll('a[href*="gumroad.com"]').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer';if(!a.dataset.mwExt){a.dataset.mwExt='1';a.title='External checkout on Gumroad — final price shown there';}});
 // Dedupe digital cart (quantity is always 1 per digital product)
 try{const c=JSON.parse(localStorage.getItem('mw_cart')||'[]');const seen=new Set(),out=[];for(const i of c){if(!seen.has(i.id)){seen.add(i.id);out.push({...i,quantity:1});}}localStorage.setItem('mw_cart',JSON.stringify(out));}catch(e){}
})();
