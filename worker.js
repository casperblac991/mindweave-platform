// MindWeave Cloudflare Worker: static assets + honest API backend.
// Secrets (Said pastes values in Cloudflare, never commit): GROQ_API_KEY
// Optional fallbacks: NVIDIA_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY,
// OPENAI_API_KEY (last). PayPal stays disabled until live activation:
// PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET / PAYPAL_ENV=live are NOT set,
// so /api/paypal/config reports enabled:false and no charge can happen.
const CORS = new Set([
  'https://mindweave.store', 'https://www.mindweave.store',
  'https://aidreamweaver.store', 'https://www.aidreamweaver.store',
  'https://aifableforge.site', 'https://www.aifableforge.site',
  'https://neo-pulse-hub.it.com', 'https://www.neo-pulse-hub.it.com',
]);
function cors(req) {
  const o = req.headers.get('Origin') || '';
  return CORS.has(o) ? {
    'Access-Control-Allow-Origin': o,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin',
  } : {};
}
function json(req, obj, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req), ...extraHeaders },
  });
}

/* --- AI abuse limits (2026-12-28) ---
   /api/assistant and /api/prompt/enhance share ONE per-IP bucket, so
   switching endpoints cannot bypass it: 20 requests / 10 minutes and
   60 requests / UTC day per IP, plus a global daily ceiling, all
   overridable by env vars. Production counters live in one SQLite-backed
   Durable Object (free plan), so limits are shared across isolates/colos
   instead of resetting per isolate. IPs are SHA-256 hashed before storage.
   The isolate-local Map below is only a local-dev fallback when the
   Durable Object binding is absent. Every POST attempt counts, including
   invalid ones. Oversized input is rejected (413), never truncated. */
const AI_RATE_LIMIT = 20;
const AI_RATE_WINDOW_MS = 10 * 60 * 1000;
const AI_DAILY_IP_CAP = 60;
const AI_DAILY_GLOBAL_CAP = 2000;
const AI_MAX_BODY_BYTES = 16384;
const aiBuckets = new Map();
let aiGlobalDay = '';
let aiGlobalCount = 0;
function aiClientIp(req) {
  const cf = req.headers.get('CF-Connecting-IP');
  if (cf) return cf.trim().slice(0, 64);
  const xff = req.headers.get('X-Forwarded-For');
  if (xff) return xff.split(',')[0].trim().slice(0, 64) || 'unknown';
  return 'unknown';
}
function aiLimits(env) {
  return {
    rateLimit: Number(env.AI_RATE_LIMIT) > 0 ? Number(env.AI_RATE_LIMIT) : AI_RATE_LIMIT,
    dailyIpCap: Number(env.AI_DAILY_IP_CAP) > 0 ? Number(env.AI_DAILY_IP_CAP) : AI_DAILY_IP_CAP,
    dailyGlobalCap: Number(env.AI_DAILY_GLOBAL_CAP) > 0 ? Number(env.AI_DAILY_GLOBAL_CAP) : AI_DAILY_GLOBAL_CAP,
  };
}
function aiLimitResponse(req, result, limits) {
  if (result.allowed) return null;
  if (result.reason === 'window') {
    return json(req, { error: 'RATE_LIMITED', message: 'تم تجاوز عدد الطلبات المسموح به مؤقتاً. انتظر قليلاً ثم حاول مرة أخرى.' },
      429, { 'Retry-After': String(result.retryAfter || 60), 'X-RateLimit-Limit': String(limits.rateLimit), 'X-RateLimit-Remaining': '0' });
  }
  return json(req, { error: 'DAILY_LIMIT', message: 'تم بلوغ الحد اليومي لاستعمال المساعد الذكي. حاول مرة أخرى غداً.' },
    429, { 'Retry-After': '3600', 'X-RateLimit-Limit': String(limits.dailyIpCap), 'X-RateLimit-Remaining': '0' });
}
function aiLimitLocal(req, env) {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const limits = aiLimits(env);
  if (aiGlobalDay !== day) { aiGlobalDay = day; aiGlobalCount = 0; }
  const ip = aiClientIp(req);
  let b = aiBuckets.get(ip);
  if (!b) { b = { windowStart: now, windowCount: 0, day, dayCount: 0 }; aiBuckets.set(ip, b); }
  if (now - b.windowStart >= AI_RATE_WINDOW_MS) { b.windowStart = now; b.windowCount = 0; }
  if (b.day !== day) { b.day = day; b.dayCount = 0; }
  if (aiBuckets.size > 5000) {
    for (const [k, v] of aiBuckets) {
      if (v.day !== day && now - v.windowStart >= AI_RATE_WINDOW_MS) aiBuckets.delete(k);
    }
  }
  const retryAfter = Math.max(1, Math.ceil((b.windowStart + AI_RATE_WINDOW_MS - now) / 1000));
  if (b.windowCount >= limits.rateLimit) return aiLimitResponse(req, { allowed: false, reason: 'window', retryAfter }, limits);
  if (b.dayCount >= limits.dailyIpCap || aiGlobalCount >= limits.dailyGlobalCap) return aiLimitResponse(req, { allowed: false, reason: 'daily' }, limits);
  b.windowCount += 1; b.dayCount += 1; aiGlobalCount += 1;
  return null;
}
export class AiRateLimiter {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS counters (
      key TEXT PRIMARY KEY, window_start INTEGER NOT NULL,
      window_count INTEGER NOT NULL, day TEXT NOT NULL, day_count INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS global_counter (
      day TEXT PRIMARY KEY, count INTEGER NOT NULL)`);
  }
  async fetch(req) {
    const input = await req.json();
    const now = Number(input.now) || Date.now();
    const day = new Date(now).toISOString().slice(0, 10);
    const key = String(input.key || 'unknown').slice(0, 128);
    const rateLimit = Number(input.rateLimit) || AI_RATE_LIMIT;
    const dailyIpCap = Number(input.dailyIpCap) || AI_DAILY_IP_CAP;
    const dailyGlobalCap = Number(input.dailyGlobalCap) || AI_DAILY_GLOBAL_CAP;
    let result;
    {
      // Durable Object requests run one at a time and every SQL call below
      // is synchronous, so the counter update is atomic without an explicit
      // BEGIN/COMMIT (which SQLite-backed DO storage rejects).
      this.sql.exec('DELETE FROM counters WHERE day <> ? AND window_start < ?', day, now - AI_RATE_WINDOW_MS);
      this.sql.exec('DELETE FROM global_counter WHERE day <> ?', day);
      let row = [...this.sql.exec('SELECT * FROM counters WHERE key = ?', key)][0];
      if (!row) {
        this.sql.exec('INSERT INTO counters VALUES (?, ?, 0, ?, 0)', key, now, day);
        row = { window_start: now, window_count: 0, day, day_count: 0 };
      }
      if (now - row.window_start >= AI_RATE_WINDOW_MS) { row.window_start = now; row.window_count = 0; }
      if (row.day !== day) { row.day = day; row.day_count = 0; }
      let global = [...this.sql.exec('SELECT count FROM global_counter WHERE day = ?', day)][0];
      if (!global) {
        this.sql.exec('INSERT INTO global_counter VALUES (?, 0)', day);
        global = { count: 0 };
      }
      if (row.window_count >= rateLimit) {
        result = { allowed: false, reason: 'window',
          retryAfter: Math.max(1, Math.ceil((row.window_start + AI_RATE_WINDOW_MS - now) / 1000)) };
      } else if (row.day_count >= dailyIpCap || global.count >= dailyGlobalCap) {
        result = { allowed: false, reason: 'daily' };
      } else {
        row.window_count += 1; row.day_count += 1; global.count += 1;
        result = { allowed: true };
      }
      this.sql.exec('UPDATE counters SET window_start=?, window_count=?, day=?, day_count=? WHERE key=?',
        row.window_start, row.window_count, row.day, row.day_count, key);
      this.sql.exec('UPDATE global_counter SET count=? WHERE day=?', global.count, day);
    }
    return Response.json(result);
  }
}
async function aiLimitCheck(req, env) {
  if (!env.AI_RATE_LIMITER) return aiLimitLocal(req, env);
  const limits = aiLimits(env);
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(aiClientIp(req)));
    const key = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const stub = env.AI_RATE_LIMITER.get(env.AI_RATE_LIMITER.idFromName('global'));
    const response = await stub.fetch('https://rate-limiter/check', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, now: Date.now(), ...limits }),
    });
    if (!response.ok) throw new Error('rate limiter unavailable');
    return aiLimitResponse(req, await response.json(), limits);
  } catch {
    return json(req, { error: 'AI_UNAVAILABLE', message: 'خدمة الذكاء الاصطناعي غير متاحة مؤقتاً. حاول مرة أخرى بعد قليل.' }, 503);
  }
}
async function readAiBody(req) {
  const declared = Number(req.headers.get('Content-Length') || 0);
  if (declared > AI_MAX_BODY_BYTES) return { error: 'too_large' };
  let text = '';
  try { text = await req.text(); } catch { return { error: 'invalid' }; }
  if (text.length > AI_MAX_BODY_BYTES) return { error: 'too_large' };
  try { return { body: JSON.parse(text || '{}') }; } catch { return { error: 'invalid' }; }
}
function aiBodyError(req, parsed) {
  return parsed.error === 'too_large'
    ? json(req, { error: 'INPUT_TOO_LONG', message: 'الطلب كبير جداً. قصّر النص وحاول مرة أخرى.' }, 413)
    : json(req, { error: 'INVALID_JSON', message: 'طلب غير صالح.' }, 400);
}
function providers(env) {
  const list = [];
  if (env.GROQ_API_KEY) list.push({ key: env.GROQ_API_KEY, base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-20b' });
  if (env.NVIDIA_API_KEY) list.push({ key: env.NVIDIA_API_KEY, base: 'https://integrate.api.nvidia.com/v1', model: env.AI_MODEL || 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning' });
  if (env.GEMINI_API_KEY) list.push({ key: env.GEMINI_API_KEY, base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash' });
  if (env.OPENROUTER_API_KEY) list.push({ key: env.OPENROUTER_API_KEY, base: 'https://openrouter.ai/api/v1', model: env.OPENROUTER_MODEL || 'openai/gpt-oss-20b:free' });
  if (env.OPENAI_API_KEY) list.push({ key: env.OPENAI_API_KEY, base: (env.OPENAI_API_BASE || 'https://api.openai.com/v1').replace(/\/$/, ''), model: 'gpt-4o-mini' });
  return list;
}
async function chat(env, system, history, message, maxTokens) {
  for (const p of providers(env)) {
    try {
      const r = await fetch(`${p.base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${p.key}` },
        body: JSON.stringify({
          model: p.model, max_tokens: maxTokens, temperature: 0.4,
          messages: [{ role: 'system', content: system }, ...history, { role: 'user', content: message }],
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (!r.ok) continue;
      const data = await r.json();
      const answer = data?.choices?.[0]?.message?.content?.trim();
      if (answer) return { answer, model: p.model };
    } catch { /* try next provider */ }
  }
  return null;
}
const LANGS = ['ar', 'en', 'es', 'fr'];
async function assistant(req, env) {
  const t0 = Date.now();
  const limited = await aiLimitCheck(req, env);
  if (limited) return limited;
  const parsed = await readAiBody(req);
  if (parsed.error) return aiBodyError(req, parsed);
  const body = parsed.body && typeof parsed.body === 'object' ? parsed.body : {};
  const rawMessage = typeof body.message === 'string' ? body.message
    : (typeof body.prompt === 'string' ? body.prompt : '');
  const message = rawMessage.trim();
  const language = LANGS.includes(body.language) ? body.language : 'ar';
  if (!message) return json(req, { error: 'INVALID_MESSAGE', message: 'اكتب سؤالك أولاً.' }, 400);
  if (message.length > 1400) return json(req, { error: 'INPUT_TOO_LONG', message: 'السؤال طويل جداً (الحد 1400 حرف). قصّره وحاول مرة أخرى.' }, 413);
  const rawHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
  if (rawHistory.some(e => typeof e?.content !== 'string' || e.content.length > 1000)
      || rawHistory.reduce((n, e) => n + String(e?.content || '').length, 0) > 4000) {
    return json(req, { error: 'INPUT_TOO_LONG', message: 'سجل المحادثة طويل جداً. ابدأ محادثة جديدة.' }, 413);
  }
  const history = rawHistory
    .map(e => ({ role: e?.role === 'assistant' ? 'assistant' : 'user', content: e.content.trim() }))
    .filter(e => e.content);
  const system = `You are the MindWeave assistant. Reply in language code ${language}. Be helpful, concise, truthful.
Verified catalogue (the only prices you may state, exactly as shown in the store): Professional ChatGPT Prompt Bundle $19.99; AI Project Management Notion Template $29.99; Prompt Engineering Guide $14.99; MindWeave books on Gumroad from $2.99 to $7.49, final price shown on Gumroad at checkout. Never invent any other price, discount, rating, sales figure or availability; if asked about a price not listed here, say the current price is shown in the store.
Direct payment is paused; Gumroad handles book checkout. Do not invent cart/checkout steps for paid products: point to the store page for product details and Gumroad links. Free: the library downloads and 10 free prompts.
Link format: always Markdown with a readable label in the reply language, e.g. [Store](/store), [Free Library](/library), [Prompt Lab](/prompt-lab), [Blog](/blog), [Cart](/cart). Never output a bare path like /store and never a .html path.`;
  const out = await chat(env, system, history, message, 500);
  if (out) return json(req, { answer: out.answer, model: out.model, fallback: false, latencyMs: Date.now() - t0 });
  return json(req, {
    answer: {
      ar: 'المساعد الذكي غير متاح مؤقتاً. أقدر أوجهك: [المتجر](/store)، [المكتبة المجانية](/library)، [Prompt Lab](/prompt-lab)، و[المدونة](/blog).',
      en: 'The AI assistant is temporarily unavailable. Try the [Store](/store), [Free Library](/library), [Prompt Lab](/prompt-lab) or [Blog](/blog).',
      es: 'El asistente de IA no está disponible temporalmente. Prueba la [tienda](/store), la [biblioteca gratuita](/library), [Prompt Lab](/prompt-lab) o el [blog](/blog).',
      fr: "L'assistant IA est temporairement indisponible. Essayez la [boutique](/store), la [bibliothèque gratuite](/library), [Prompt Lab](/prompt-lab) ou le [blog](/blog).",
    }[language] || 'The AI assistant is temporarily unavailable. Try the [Store](/store), [Free Library](/library), [Prompt Lab](/prompt-lab) or [Blog](/blog).',
    fallback: true, latencyMs: Date.now() - t0,
  });
}
async function promptEnhance(req, env) {
  const t0 = Date.now();
  const limited = await aiLimitCheck(req, env);
  if (limited) return limited;
  const parsed = await readAiBody(req);
  if (parsed.error) return aiBodyError(req, parsed);
  const body = parsed.body && typeof parsed.body === 'object' ? parsed.body : {};
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const language = LANGS.includes(body.language) ? body.language : 'ar';
  // Allowlist shape only: targetModel goes into the system prompt, so free
  // text here would be prompt injection into our own instructions.
  const targetModel = /^[a-z0-9][a-z0-9 ._-]{0,59}$/i.test(String(body.targetModel || ''))
    ? String(body.targetModel) : 'general';
  if (!prompt) return json(req, { error: 'INVALID_PROMPT', message: 'اكتب الأمر أولاً.' }, 400);
  if (prompt.length > 2000) return json(req, { error: 'INPUT_TOO_LONG', message: 'الأمر طويل جداً (الحد 2000 حرف). قصّره وحاول مرة أخرى.' }, 413);
  const system = `You are a prompt engineer. Rewrite the user's prompt into a clear, structured, ready-to-paste prompt for ${targetModel}, in language code ${language}. Output only the improved prompt, no explanation.`;
  const out = await chat(env, system, [], prompt, 700);
  if (out) return json(req, { answer: out.answer, targetModel, model: out.model, fallback: false, latencyMs: Date.now() - t0 });
  return json(req, { error: 'AI_UNAVAILABLE', message: 'خدمة تحسين الأمر غير متاحة حالياً.', fallback: true }, 503);
}

/* --- Server-side page meta (QA3 2026-12-21) ---
   Article/product <title>, meta description, OG/Twitter, canonical and the
   first <h1> are set by the Worker from dist/mw-meta.json (generated at
   build time from content-data.json by scripts/build-preview.js), so
   crawlers and no-JS visitors see the real title, not a generic JS-only
   placeholder. Unknown ids get an honest HTTP 404 (the page JS renders the
   same not-found message). If the meta file is unavailable we fall back to
   plain static assets rather than breaking the page. */
function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
let metaCache = null;
async function loadMeta(env, req) {
  if (metaCache) return metaCache;
  try {
    const r = await env.ASSETS.fetch(new Request(new URL('/mw-meta.json', req.url)));
    if (!r.ok) return null;
    metaCache = await r.json();
    return metaCache;
  } catch { return null; }
}
async function assetHtml(env, req, path) {
  let url = new URL(path, req.url);
  for (let i = 0; i < 3; i++) {
    const r = await env.ASSETS.fetch(new Request(url));
    if ([301, 302, 307, 308].includes(r.status)) {
      const loc = r.headers.get('Location');
      if (!loc) return null;
      url = new URL(loc, url);
      continue;
    }
    if (!r.ok) return null;
    return await r.text();
  }
  return null;
}
function pick(field, lang) {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field[lang] || field.ar || field.en || '';
}
function setMeta(html, id, value) {
  const re = new RegExp('(<meta[^>]*id="' + id + '"[^>]*content=")[^"]*(")');
  if (re.test(html)) return html.replace(re, '$1' + esc(value) + '$2');
  return html;
}

/* --- Keyword round 2026-12-27: server-side article body ---
   Article bodies lived only in content-data.json and were rendered by
   page JS, so crawlers/no-JS visitors saw the article list instead of
   the article (ai-32 defect: body missing in initial HTML, blog count
   flipping with cached data). The Worker now renders the real body,
   category, date and read time into the initial HTML, plus Article
   and FAQPage JSON-LD parsed from the body's own FAQ section. The
   page JS re-renders the same body, so nothing changes for visitors
   with JS except a correct first paint. Markdown rules mirror
   article.html getHtml, including tables and UTM query links. */
let contentCache = null;
async function loadContent(env, req) {
  if (contentCache) return contentCache;
  try {
    const r = await env.ASSETS.fetch(new Request(new URL('/content-data.json', req.url)));
    if (!r.ok) return null;
    contentCache = await r.json();
    return contentCache;
  } catch { return null; }
}
function mdInline(value) {
  return esc(value)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+|\.?\/[A-Za-z0-9._~!$&'()*+,;=:@%\/?#-]+)\)/g,
      (m, text, href) => {
        const internal = href.startsWith('/') || href.startsWith('./')
          || href.startsWith('https://mindweave.store');
        return internal ? '<a href="' + href + '">' + text + '</a>'
          : '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + text + '</a>';
      })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^\s*][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}
function mdToHtml(raw) {
  if (!raw) return '';
  const lines = String(raw).split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i].trim();
    if (text === '') continue;
    if (text.startsWith('|') && i + 1 < lines.length
        && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      const cells = (row) => row.trim().replace(/^\||\|$/g, '')
        .split('|').map((c) => mdInline(c.trim()));
      const head = cells(text); i += 2; const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(cells(lines[i])); i++;
      }
      i--;
      out.push('<div class="table-wrap"><table><thead><tr>'
        + head.map((c) => '<th>' + c + '</th>').join('')
        + '</tr></thead><tbody>'
        + rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('')
        + '</tbody></table></div>');
      continue;
    }
    if (text.startsWith('###')) { out.push('<h3>' + mdInline(text.replace(/^###\s*/, '')) + '</h3>'); continue; }
    if (text.startsWith('##')) { out.push('<h2>' + mdInline(text.replace(/^##\s*/, '')) + '</h2>'); continue; }
    if (text.startsWith('#')) { out.push('<h2>' + mdInline(text.replace(/^#+\s*/, '')) + '</h2>'); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(text)) { out.push('<hr>'); continue; }
    if (text.startsWith('> ')) {
      out.push('<blockquote style="margin-inline-start:1rem;padding-inline-start:.8rem;border-inline-start:3px solid rgba(0,212,255,.5)">'
        + mdInline(text.slice(2)) + '</blockquote>');
      continue;
    }
    if (text.startsWith('- ') || text.startsWith('* ') || text.startsWith('• ')) {
      out.push('<p style="margin-inline-start:1.2rem">• ' + mdInline(text.slice(2)) + '</p>');
      continue;
    }
    if (/^\d+\.\s/.test(text)) {
      out.push('<p style="margin-inline-start:1.2rem">' + mdInline(text) + '</p>');
      continue;
    }
    out.push('<p>' + mdInline(text) + '</p>');
  }
  return out.join('');
}
function faqJsonLd(raw) {
  if (!raw) return null;
  const lines = String(raw).split('\n');
  const items = [];
  let inFaq = false; let q = null; let a = [];
  const flush = () => {
    if (q && a.join(' ').trim()) {
      items.push({ '@type': 'Question', name: q,
        acceptedAnswer: { '@type': 'Answer',
          text: a.join(' ').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim() } });
    }
    q = null; a = [];
  };
  for (const line of lines) {
    const text = line.trim();
    if (/^##\s/.test(text)) {
      flush();
      inFaq = /أسئلة شائعة|FAQ|Preguntas frecuentes|Questions fréquentes/i.test(text);
      continue;
    }
    if (!inFaq) continue;
    if (/^###\s/.test(text)) { flush(); q = text.replace(/^###\s*/, ''); continue; }
    if (q && text) a.push(text.replace(/^[-•]\s*/, ''));
  }
  flush();
  return items.length
    ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items }
    : null;
}
async function articleBodyHtml(env, req, id, lang, canonical, name, desc) {
  const data = await loadContent(env, req);
  const num = Number(String(id || '').replace(/^ai-/, ''));
  const post = data && Array.isArray(data.blog)
    ? data.blog.find((b) => b.id === num) : null;
  if (!post || !post.content) return null;
  const bodyLang = post.content[lang] ? lang : (post.content.en ? 'en' : 'ar');
  const raw = post.content[bodyLang] || '';
  if (!raw) return null;
  let body = '';
  if ((lang === 'es' || lang === 'fr') && !post.content[lang]) {
    body += '<p class="mw-lang-note">' + (lang === 'es'
      ? 'ℹ️ El cuerpo de este artículo aún no está traducido al español; se muestra en inglés.'
      : "ℹ️ Le corps de cet article n'est pas encore traduit en français ; il est affiché en anglais.")
      + '</p>';
  }
  body += mdToHtml(raw);
  const words = String(post.content.ar || raw).split(/\s+/).length;
  const mins = Math.max(2, Math.round(words / 160));
  const readLabel = { ar: mins + ' دقائق قراءة', en: mins + ' min read',
    es: mins + ' min', fr: mins + ' min' }[lang] || (mins + ' min read');
  let dateLabel = '';
  if (post.publishedDate) {
    const loc = { ar: 'ar', en: 'en-GB', es: 'es-ES', fr: 'fr-FR' }[lang] || 'en-GB';
    dateLabel = new Intl.DateTimeFormat(loc,
      { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(post.publishedDate + 'T00:00:00Z'));
  }
  const ld = [{ '@context': 'https://schema.org', '@type': 'Article',
    headline: name, description: desc, inLanguage: bodyLang,
    datePublished: post.publishedDate || undefined,
    dateModified: post.updatedDate || post.publishedDate || undefined,
    author: { '@type': 'Organization', name: 'MindWeave Team' },
    publisher: { '@type': 'Organization', name: 'MindWeave' },
    mainEntityOfPage: canonical }];
  const faq = faqJsonLd(raw);
  if (faq) ld.push(faq);
  return { body, category: pick(post.category, lang), icon: post.icon || '',
    dateLabel, readLabel,
    jsonLd: ld.map((o) => '<script type="application/ld+json">'
      + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>').join('') };
}

async function pageWithMeta(kind, req, env) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  const langParam = url.searchParams.get('lang');
  const lang = ['ar', 'en', 'es', 'fr'].includes(langParam) ? langParam : 'ar';
  const meta = await loadMeta(env, req);
  if (!meta) return env.ASSETS.fetch(req);
  const table = kind === 'article' ? (meta.articles || {}) : (meta.products || {});
  // Bare product/article have no entry: the router 301s bare product
  // to /store, and bare article is an honest not-found (no duplicate
  // indexable template page canonicalising to itself).
  const entry = id !== null ? table[id] : null;
  const html = await assetHtml(env, req, kind === 'article' ? '/article' : '/product');
  if (!html) return env.ASSETS.fetch(req);
  const nf = {
    ar: kind === 'article'
      ? ['المقال المطلوب غير موجود', 'هذا الرابط لا يقابل مقالاً موجوداً في MindWeave. تصفح جميع المقالات في المدونة.']
      : ['المنتج غير موجود', 'هذا الرابط لا يقابل منتجاً موجوداً في MindWeave. تصفح كل المنتجات الرقمية في المتجر.'],
    en: kind === 'article'
      ? ['The requested article was not found', 'This link does not match an existing MindWeave article.']
      : ['Product not found', 'This link does not match an existing MindWeave product.'],
    es: kind === 'article'
      ? ['El artículo solicitado no existe', 'Este enlace no corresponde a un artículo de MindWeave.']
      : ['Producto no encontrado', 'Este enlace no corresponde a un producto de MindWeave.'],
    fr: kind === 'article'
      ? ['Article introuvable', 'Ce lien ne correspond à aucun article MindWeave.']
      : ['Produit introuvable', 'Ce lien ne correspond à aucun produit MindWeave.'],
  }[lang];
  const name = entry ? pick(entry.title, lang) : nf[0];
  const desc = entry ? pick(entry.desc, lang) : nf[1];
  const title = name + ' | MindWeave';
  /* International visibility, truthfully: claim a language only where the
     real content exists in it. entry.langs comes from build-preview.js
     (article BODY languages / product name languages). Most articles have
     no ES/FR body (the page renders the English body with a note), so
     ?lang=es/fr for them canonicalises to the Arabic original and gets no
     hreflang claim. Products are fully translated ar/en/es/fr. */
  const langs = entry && Array.isArray(entry.langs) && entry.langs.length
    ? entry.langs.filter((l) => ['ar', 'en', 'es', 'fr'].includes(l))
    : (kind === 'article' ? ['ar', 'en'] : ['ar', 'en', 'es', 'fr']);
  const claimed = !!entry && langs.includes(lang);
  const baseCanonical = 'https://mindweave.store/' + kind + '.html'
    + (entry && id !== null ? '?id=' + encodeURIComponent(id) : '');
  const langUrl = (l) => baseCanonical + (l === 'ar' ? '' : (baseCanonical.includes('?') ? '&' : '?') + 'lang=' + l);
  const canonical = claimed ? langUrl(lang) : baseCanonical;
  let out = html.replace(/<title>[^<]*<\/title>/, '<title>' + esc(title) + '</title>');
  out = setMeta(out, 'metaDescription', desc);
  out = setMeta(out, 'metaOgTitle', title);
  out = setMeta(out, 'metaOgDesc', desc);
  out = setMeta(out, 'metaTwTitle', title);
  out = setMeta(out, 'metaTwDesc', desc);
  if (!out.includes('property="og:title"')) {
    out = out.replace('</head>',
      '<meta property="og:type" content="' + (kind === 'article' ? 'article' : 'product') + '">'
      + '<meta property="og:title" id="metaOgTitle" content="' + esc(title) + '">'
      + '<meta property="og:description" id="metaOgDesc" content="' + esc(desc) + '">'
      + '<meta property="og:image" content="https://mindweave.store/assets/og-image.png">'
      + '<meta name="twitter:card" content="summary_large_image">'
      + '<meta name="twitter:title" id="metaTwTitle" content="' + esc(title) + '">'
      + '<meta name="twitter:description" id="metaTwDesc" content="' + esc(desc) + '">'
      + '</head>');
  }
  if (/<link rel="canonical" href="[^"]*">/.test(out)) {
    out = out.replace(/<link rel="canonical" href="[^"]*">/,
      '<link rel="canonical" href="' + esc(canonical) + '">');
  } else {
    out = out.replace('</head>', '<link rel="canonical" href="' + esc(canonical) + '"></head>');
  }
  /* hreflang alternates + og:locale + html lang/dir, server-side so
     crawlers see them without JS. Replaces any static alternates. */
  out = out.replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*/g, '');
  out = out.replace(/<meta property="og:locale(?::alternate)?" content="[^"]*">\s*/g, '');
  if (entry && langs.length > 1) {
    const locales = { ar: 'ar_EG', en: 'en_US', es: 'es_ES', fr: 'fr_FR' };
    const intlHead = langs.map((l) =>
      '<link rel="alternate" hreflang="' + l + '" href="' + esc(langUrl(l)) + '">').join('')
      + '<link rel="alternate" hreflang="x-default" href="' + esc(langUrl('ar')) + '">'
      + '<meta property="og:locale" content="' + locales[claimed ? lang : 'ar'] + '">'
      + langs.filter((l) => l !== (claimed ? lang : 'ar')).map((l) =>
        '<meta property="og:locale:alternate" content="' + locales[l] + '">').join('')
      + '<meta property="og:url" content="' + esc(canonical) + '">';
    out = out.replace('</head>', intlHead + '</head>');
  }
  out = out.replace(/<html lang="[^"]*"( dir="[^"]*")?>/,
    '<html lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">');
  out = out.replace(/<body data-lang="[^"]*">/, '<body data-lang="' + lang + '">');
  if (!entry && !out.includes('name="robots"')) {
    out = out.replace('</head>', '<meta name="robots" content="noindex,follow"></head>');
  }
  if (kind === 'article') {
    out = out.replace('<h1 id="articleTitle"></h1>',
      '<h1 id="articleTitle">' + esc(name) + '</h1>');
    if (entry) {
      const rendered = await articleBodyHtml(env, req, id,
        lang, canonical, name, desc);
      if (rendered) {
        out = out.replace(/<div class="article-content reveal" id="articleContent">[\s\S]*?<\/div>\s*<section class="article-cta/,
          '<div class="article-content reveal" id="articleContent">'
          + rendered.body + '</div>\n  <section class="article-cta');
        out = out.replace('<span class="article-category" id="articleCategory"></span>',
          '<span class="article-category" id="articleCategory">'
          + esc(rendered.category) + '</span>');
        out = out.replace('<span id="articleDate"></span>',
          '<span id="articleDate">📅 ' + esc(rendered.dateLabel) + '</span>');
        out = out.replace('<span id="articleReadTime"></span>',
          '<span id="articleReadTime">⏱️ ' + esc(rendered.readLabel) + '</span>');
        out = out.replace('<div id="articleIcon"></div>',
          '<div id="articleIcon">' + esc(rendered.icon) + '</div>');
        out = out.replace('</head>', rendered.jsonLd + '</head>');
      }
    }
  } else {
    out = out.replace('<h1>منتجات MindWeave الرقمية</h1>', '<h1>' + esc(name) + '</h1>');
    if (entry) {
      const image = entry.image ? 'https://mindweave.store' + entry.image : 'https://mindweave.store/assets/og-image.png';
      out = out.replace(/<meta property="og:image" content="[^"]*">/,
        '<meta property="og:image" content="' + esc(image) + '">');
      /* Product information only: direct payment is paused, so no Offer/
         Merchant listing, shipping or return policy is claimed. No review
         or rating is invented. */
      const productLd = { '@context': 'https://schema.org', '@type': 'Product',
        name, description: desc, image, sku: 'mindweave-product-' + id,
        category: pick(entry.category, lang),
        brand: { '@type': 'Brand', name: 'MindWeave' },
        inLanguage: lang, url: canonical };
      out = out.replace('</head>', '<script type="application/ld+json">'
        + JSON.stringify(productLd).replace(/</g, '\\u003c') + '</script></head>');
    }
  }
  if (entry) out = withCoreLinks(out, lang);
  out = withAssetVersion(out);
  return new Response(req.method === 'HEAD' ? null : out, {
    status: entry ? 200 : 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
async function favicon(req, env) {
  // Prefer the build-generated dist/favicon.ico; fall back to the PNG icon
  // bytes so /favicon.ico is a direct 200 either way (never a redirect).
  const direct = await env.ASSETS.fetch(req);
  if (direct.ok) return direct;
  const png = await env.ASSETS.fetch(new Request(new URL('/assets/favicon.png', req.url)));
  if (!png.ok) return direct;
  return new Response(req.method === 'HEAD' ? null : png.body, {
    status: 200,
    headers: { 'Content-Type': 'image/x-icon', 'Cache-Control': 'public, max-age=86400' },
  });
}


/* --- Indexing fix 2026-12-22 ---
   Search Console showed indexed 1 / not indexed 12, sitemap "Couldn't
   fetch" (last read 28 Oct, pre-Cloudflare), /mindweave/ + /mindweave/
   index.html blocked by the old robots.txt, 9 discovered-not-indexed.
   Causes fixed here, server-side so crawlers see them without JS:
   1. www and http served duplicate 200s -> 301 to https://mindweave.store.
   2. Legacy /mindweave/* (old subpath) 404/blocked -> 301 to /.
   3. Internal .html URLs 307'd to clean paths while canonicals/sitemap
      use clean paths -> 301 .html -> clean (article/product keep .html?id=
      as their canonical form).
   4. Static ?lang=en|es|fr pages listed in sitemap + hreflang but served
      Arabic HTML canonicalising to the bare URL (hreflang alternates must
      self-canonicalise, so Google ignored the claims and filed them as
      duplicates). Now claimed languages get self-canonical, matching
      hreflang set, html lang/dir, translated title/description/og:locale.
      Unclaimed languages canonicalise to the Arabic original, no claim.
   5. Utility pages get X-Robots-Tag: noindex (incl. /unsubscribe, which
      had no meta robots). They stay crawlable so Google can see noindex.
   6. /sitemap.xml and /robots.txt served with explicit content types. */
const STATIC_PAGES = {
  '/': { langs: ['ar', 'en', 'es', 'fr'],
    title: { en: 'MindWeave | Weaving Minds with AI', es: 'MindWeave | Tejiendo mentes con IA', fr: 'MindWeave | Tisser les esprits avec l\u2019IA' },
    desc: { en: 'MindWeave is an AI prompt and digital-products platform with a free Prompt Lab to test and improve prompts.', es: 'MindWeave es una plataforma de prompts de IA y productos digitales con un Prompt Lab gratuito para probar y mejorar prompts.', fr: 'MindWeave est une plateforme de prompts IA et de produits num\u00e9riques avec un Prompt Lab gratuit pour tester et am\u00e9liorer vos prompts.' } },
  '/store': { langs: ['ar', 'en', 'es'],
    title: { en: 'Store | MindWeave', es: 'Tienda | MindWeave' },
    desc: { en: 'The MindWeave store for digital products and AI prompts.', es: 'La tienda de MindWeave de productos digitales y prompts de IA.' } },
  '/library': { langs: ['ar', 'en', 'es'],
    title: { en: 'Free Library | MindWeave', es: 'Biblioteca gratuita | MindWeave' },
    desc: { en: 'Free resources and tools to help you on your AI journey.', es: 'Recursos y herramientas gratuitos para ayudarte en tu camino con la IA.' } },
  '/prompt-lab': { langs: ['ar', 'en', 'es'],
    title: { en: 'Prompt Lab | MindWeave', es: 'Prompt Lab | MindWeave' },
    desc: { en: 'MindWeave Prompt Lab: design and improve AI prompts in Arabic, English or Spanish, with a locally saved draft and a copy-ready result.', es: 'Prompt Lab de MindWeave: dise\u00f1a y mejora prompts de IA en \u00e1rabe, ingl\u00e9s o espa\u00f1ol, con borrador guardado localmente y resultado listo para copiar.' } },
  '/ai-tools-finder': { langs: ['ar', 'en'],
    title: { en: 'Free AI Tools Finder | MindWeave' },
    desc: { en: 'Pick your task, budget and skill level and get a short list of suitable AI tools with a ready-to-copy starter prompt.' } },
  '/blog': { langs: ['ar', 'en', 'es', 'fr'],
    title: { en: 'Blog | MindWeave', es: 'Blog | MindWeave', fr: 'Blog | MindWeave' },
    desc: { en: 'The latest articles and tutorials from the world of AI.', es: 'Los \u00faltimos art\u00edculos y tutoriales del mundo de la IA.', fr: 'Les derniers articles et tutoriels du monde de l\u2019IA.' } },
  '/contact': { langs: ['ar', 'en', 'es'],
    title: { en: 'Contact Us | MindWeave', es: 'Cont\u00e1ctanos | MindWeave' },
    desc: { en: 'Contact MindWeave about digital products, the library, Prompt Lab and the creators program. Never send passwords or payment details.', es: 'Contacta con MindWeave sobre productos digitales, la biblioteca, Prompt Lab y el programa de creadores. Nunca env\u00edes contrase\u00f1as ni datos de pago.' } },
  '/faq': { langs: ['ar', 'en', 'es'],
    title: { en: 'FAQ | MindWeave', es: 'Preguntas frecuentes | MindWeave' },
    desc: { en: 'MindWeave FAQ about the platform, digital product delivery after purchase, and the creators program in preparation.', es: 'Preguntas frecuentes de MindWeave sobre la plataforma, la entrega de productos digitales tras la compra y el programa de creadores en preparaci\u00f3n.' } },
  '/creators': { langs: ['ar'] },
  '/free-starter': { langs: ['ar'] },
  '/campaign-free-prompts': { langs: ['ar'] },
  '/free-arabic-prompts': { langs: ['ar'] },
  '/ai-roi-calculator': { langs: ['ar', 'en', 'es', 'fr'],
    title: { en: 'Free AI ROI Calculator for Small Businesses | MindWeave', es: 'Calculadora gratuita de rentabilidad de IA para pequeños negocios | MindWeave', fr: 'Calculateur gratuit de rentabilité IA pour petites entreprises | MindWeave' },
    desc: { en: 'Honest AI ROI range for one repeated task: cautious, middle and optimistic value after review time and tool costs, plus a free 7-day test plan. No account, no email.', es: 'Rango honesto de rentabilidad de IA para una tarea repetida: valor prudente, medio y optimista tras revisión y coste de herramientas, con plan gratuito de prueba de 7 días. Sin cuenta ni correo.', fr: 'Fourchette honnête de rentabilité IA pour une tâche répétée : valeurs prudente, moyenne et optimiste après relecture et coût des outils, avec plan de test gratuit de 7 jours. Sans compte ni e-mail.' } },
  '/about': { langs: ['ar'] },
  '/privacy': { langs: ['ar', 'en', 'es'],
    title: { en: 'Privacy Policy | MindWeave', es: 'Política de privacidad | MindWeave' },
    desc: { en: 'MindWeave privacy policy: Google Analytics only with your consent, Supabase for the optional newsletter and accounts, external Gumroad purchases, PayPal stopped, CPAGrip offers, and your right to request deletion.', es: 'Política de privacidad de MindWeave: Google Analytics solo con tu consentimiento, Supabase para el boletín y las cuentas opcionales, compras externas en Gumroad, PayPal detenido, ofertas de CPAGrip y tu derecho a solicitar la eliminación.' } },
  '/terms': { langs: ['ar'] },
};

/* --- Indexing fix 2026-12-25: crawlable core internal links ---
   Homepage HTML linked 13/15 core pages (missing /ai-tools-finder and
   /free-starter) and creators/contact/faq/privacy/terms/prompt-lab
   linked almost nowhere, so several core pages depended on the sitemap
   alone. Inject one server-side nav with every core page into static,
   article and product HTML (initial HTML, no JS needed), labelled in
   the page language. */
const CORE_LINKS = [
  ['/', { ar: 'الرئيسية', en: 'Home', es: 'Inicio', fr: 'Accueil' }],
  ['/store', { ar: 'المتجر', en: 'Store', es: 'Tienda', fr: 'Boutique' }],
  ['/library', { ar: 'المكتبة المجانية', en: 'Free Library', es: 'Biblioteca gratuita', fr: 'Bibliothèque gratuite' }],
  ['/prompt-lab', { ar: 'Prompt Lab', en: 'Prompt Lab', es: 'Prompt Lab', fr: 'Prompt Lab' }],
  ['/ai-tools-finder', { ar: 'باحث أدوات AI', en: 'AI Tools Finder', es: 'Buscador de herramientas IA', fr: 'Outils IA' }],
  ['/blog', { ar: 'المدونة', en: 'Blog', es: 'Blog', fr: 'Blog' }],
  ['/free-starter', { ar: 'البداية المجانية', en: 'Free Starter', es: 'Inicio gratuito', fr: 'Départ gratuit' }],
  ['/free-arabic-prompts', { ar: 'أوامر عربية مجانية', en: 'Free Arabic Prompts', es: 'Prompts árabes gratuitos', fr: 'Prompts arabes gratuits' }],
  ['/ai-roi-calculator', { ar: 'حاسبة جدوى AI', en: 'AI ROI Calculator', es: 'Calculadora ROI IA', fr: 'Calculateur ROI IA' }],
  ['/campaign-free-prompts', { ar: 'أوامر مجانية', en: 'Free Prompts', es: 'Prompts gratuitos', fr: 'Prompts gratuits' }],
  ['/creators', { ar: 'برنامج المبدعين', en: 'Creators', es: 'Creadores', fr: 'Créateurs' }],
  ['/about', { ar: 'من نحن', en: 'About', es: 'Nosotros', fr: 'À propos' }],
  ['/contact', { ar: 'تواصل معنا', en: 'Contact', es: 'Contacto', fr: 'Contact' }],
  ['/faq', { ar: 'الأسئلة الشائعة', en: 'FAQ', es: 'Preguntas frecuentes', fr: 'FAQ' }],
  ['/privacy', { ar: 'الخصوصية', en: 'Privacy', es: 'Privacidad', fr: 'Confidentialité' }],
  ['/terms', { ar: 'الشروط', en: 'Terms', es: 'Términos', fr: 'Conditions' }],
];
function withCoreLinks(html, lang) {
  if (html.includes('data-core-links')) return html;
  const links = CORE_LINKS.map(([href, label]) =>
    '<a href="' + href + (lang === 'ar' ? '' : '?lang=' + lang) + '">' + esc(label[lang] || label.en) + '</a>').join(' · ');
  /* NOT a <nav>: page CSS styles bare `nav` as the fixed top header, so a
     second nav overlapped the header and covered nav/language/cart. */
  const touchCss = '<style>@media (pointer:coarse) and (max-width:1200px){.blog-grid,.products-grid,.related-grid,.lab-grid,.workbench-grid,.footer-grid,.mw-path-grid{grid-template-columns:1fr!important;flex-direction:column}.nav-links{flex-wrap:wrap}}</style>';
  const nav = touchCss + '<footer data-core-links aria-label="MindWeave" '
    + 'style="position:static;max-width:1100px;margin:0 auto;padding:1rem;text-align:center;line-height:2">'
    + links + '</footer>';
  return html.includes('</body>') ? html.replace('</body>', nav + '</body>') : html + nav;
}
const NOINDEX_PATHS = new Set(['/login', '/signup', '/cart', '/checkout',
  '/dashboard', '/ai-ops', '/auth-callback', '/live_index', '/original-blog',
  '/unsubscribe', '/confirm', '/404']);
/* Final QA 2026-12-28: pages referenced mixed asset versions
   (mw-live-fixes.js?v=20261224a on most pages, v=20261228c on a few), so
   visitors could run stale menu/assistant code. Rewrite every known
   asset version to the current one server-side, on every HTML page. */
const ASSET_VERSION = '20261228f';
function withAssetVersion(html) {
  return html.replace(
    /(mw-live-fixes\.(?:js|css)|ai-assistant\.js|config\.js|consent\.js|analytics\.js|assets\/article-template\.(?:js|css))\?v=[A-Za-z0-9]+/g,
    '$1?v=' + ASSET_VERSION);
}
function redirect301(req, target) {
  return new Response(null, {
    status: 301,
    headers: { Location: target, 'Cache-Control': 'public, max-age=86400' },
  });
}
async function staticPage(req, env, path) {
  const page = STATIC_PAGES[path];
  const url = new URL(req.url);
  const langParam = url.searchParams.get('lang');
  const requested = ['ar', 'en', 'es', 'fr'].includes(langParam) ? langParam : 'ar';
  const claimed = page.langs.includes(requested);
  const lang = claimed ? requested : 'ar';
  const html = await assetHtml(env, req, path);
  if (!html) return env.ASSETS.fetch(req);
  const base = 'https://mindweave.store' + path;
  const langUrl = (l) => base + (l === 'ar' ? '' : '?lang=' + l);
  const canonical = langUrl(lang);
  let out = html;
  if (lang !== 'ar' && page.title && page.title[lang]) {
    out = out.replace(/<title>[^<]*<\/title>/, '<title>' + esc(page.title[lang]) + '</title>');
    out = out.replace(/(<meta property="og:title" content=")[^"]*(")/, '$1' + esc(page.title[lang]) + '$2');
    out = out.replace(/(<meta name="twitter:title" content=")[^"]*(")/, '$1' + esc(page.title[lang]) + '$2');
  }
  if (lang !== 'ar' && page.desc && page.desc[lang]) {
    out = out.replace(/(<meta name="description" content=")[^"]*(")/, '$1' + esc(page.desc[lang]) + '$2');
    out = out.replace(/(<meta property="og:description" content=")[^"]*(")/, '$1' + esc(page.desc[lang]) + '$2');
    out = out.replace(/(<meta name="twitter:description" content=")[^"]*(")/, '$1' + esc(page.desc[lang]) + '$2');
  }
  if (lang !== 'ar') {
    out = out.replace(/(<meta property="twitter:url" content=")[^"]*(")/, '$1' + esc(langUrl(lang)) + '$2');
    out = out.replace(/(<meta name="twitter:url" content=")[^"]*(")/, '$1' + esc(langUrl(lang)) + '$2');
  }
  if (/<link rel="canonical" href="[^"]*">/.test(out)) {
    out = out.replace(/<link rel="canonical" href="[^"]*">/,
      '<link rel="canonical" href="' + esc(canonical) + '">');
  } else {
    out = out.replace('</head>', '<link rel="canonical" href="' + esc(canonical) + '"></head>');
  }
  out = out.replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*/g, '');
  out = out.replace(/<meta property="og:locale(?::alternate)?" content="[^"]*">\s*/g, '');
  out = out.replace(/<meta property="og:url" content="[^"]*">\s*/g, '');
  const locales = { ar: 'ar_EG', en: 'en_US', es: 'es_ES', fr: 'fr_FR' };
  let head = '<meta property="og:url" content="' + esc(canonical) + '">'
    + '<meta property="og:locale" content="' + locales[lang] + '">';
  if (page.langs.length > 1) {
    head += page.langs.map((l) =>
      '<link rel="alternate" hreflang="' + l + '" href="' + esc(langUrl(l)) + '">').join('')
      + '<link rel="alternate" hreflang="x-default" href="' + esc(langUrl('ar')) + '">'
      + page.langs.filter((l) => l !== lang).map((l) =>
        '<meta property="og:locale:alternate" content="' + locales[l] + '">').join('');
  }
  out = out.replace('</head>', head + '</head>');
  out = out.replace(/<html lang="[^"]*"( dir="[^"]*")?>/,
    '<html lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">');
  out = out.replace(/<body\b([^>]*)>/, (_match, attrs) => {
    const cleanAttrs = attrs.replace(/\sdata-lang="[^"]*"/, '');
    return '<body' + cleanAttrs + ' data-lang="' + lang + '">';
  });
  if (path === '/' && lang !== 'ar') {
    const hero = {
      en: ['Weave Minds', 'With AI'],
      es: ['Tejer Mentes', 'Con IA'],
      fr: ['Tisser des Esprits', "Avec l'IA"],
    }[lang];
    out = out.replace('<span data-i18n="hero.title1">نَسِج العقول</span>',
      '<span data-i18n="hero.title1">' + esc(hero[0]) + '</span>');
    out = out.replace('<span class="gradient" data-i18n="hero.title2">بالذكاء الاصطناعي</span>',
      '<span class="gradient" data-i18n="hero.title2">' + esc(hero[1]) + '</span>');
  }
  const staticIntro = {
    '/store': {
      en: ['Digital Product Store', 'Practical AI tools and prompts to help you work faster.'],
      es: ['Tienda de productos digitales', 'Herramientas y prompts prácticos de IA para acelerar tu trabajo.'],
    },
    '/blog': {
      en: ['MindWeave Blog', 'The latest AI articles and tutorials.'],
      es: ['Blog de MindWeave', 'Los artículos y tutoriales más recientes sobre IA.'],
      fr: ['Blog MindWeave', 'Les derniers articles et tutoriels sur l’intelligence artificielle.'],
    },
  }[path]?.[lang];
  if (staticIntro) {
    const [title, subtitle] = staticIntro;
    const headingPattern = path === '/store'
      ? /(<h1 id="pageTitle"[^>]*>)[\s\S]*?(<\/h1>)/
      : /(<h1 data-i18n="blog\.title"[^>]*>)[\s\S]*?(<\/h1>)/;
    const subtitlePattern = path === '/store'
      ? /(<p id="pageSubtitle"[^>]*>)[\s\S]*?(<\/p>)/
      : /(<p data-i18n="blog\.subtitle"[^>]*>)[\s\S]*?(<\/p>)/;
    out = out.replace(headingPattern, (_match, open, close) => open + esc(title) + close);
    out = out.replace(subtitlePattern, (_match, open, close) => open + esc(subtitle) + close);
  }
  out = withAssetVersion(withCoreLinks(out, lang));
  return new Response(req.method === 'HEAD' ? null : out, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
async function noindexAsset(req, env) {
  const r = await env.ASSETS.fetch(req);
  const headers = new Headers(r.headers);
  headers.set('X-Robots-Tag', 'noindex, follow');
  const path = new URL(req.url).pathname;
  // /404 itself must not be a soft-200 duplicate of the error page.
  const status = path === '/404' ? 404 : r.status;
  if ((r.headers.get('Content-Type') || '').includes('text/html') && req.method !== 'HEAD') {
    headers.delete('Content-Length');
    headers.delete('ETag');
    return new Response(withAssetVersion(await r.text()), { status, headers });
  }
  return new Response(req.method === 'HEAD' ? null : r.body,
    { status, headers });
}
async function typedAsset(req, env, contentType) {
  const r = await env.ASSETS.fetch(req);
  if (!r.ok) return r;
  const headers = new Headers(r.headers);
  headers.set('Content-Type', contentType);
  headers.set('Cache-Control', 'public, max-age=3600');
  return new Response(req.method === 'HEAD' ? null : r.body,
    { status: 200, headers });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
      if (url.pathname === '/api/health') {
        return json(req, { status: 'ok', platform: 'mindweave', ai: providers(env).length > 0, paypal: false });
      }
      if (url.pathname === '/api/assistant' && req.method === 'POST') return assistant(req, env);
      if (url.pathname === '/api/prompt/enhance' && req.method === 'POST') return promptEnhance(req, env);
      if (url.pathname === '/api/paypal/config') {
        // Honest disabled state: no live PayPal activation, no charge possible.
        return json(req, { enabled: false, clientId: null, environment: 'disabled' });
      }
      if (url.pathname.startsWith('/api/paypal/')) {
        return json(req, { error: 'PAYPAL_DISABLED', message: 'الدفع المباشر متوقف مؤقتاً. لم يتم خصم أي مبلغ.' }, 503);
      }
      return json(req, { error: 'NOT_FOUND' }, 404);
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (['/worker.js', '/server.js', '/config.json', '/package.json', '/package-lock.json'].includes(url.pathname)) {
        return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
      }
      if (url.hostname === 'www.mindweave.store' || url.protocol === 'http:') {
        return redirect301(req,
          'https://mindweave.store' + url.pathname + url.search);
      }
      if (url.pathname === '/mindweave' || url.pathname.startsWith('/mindweave/')) {
        const rest = url.pathname.slice('/mindweave'.length)
          .replace(/\.html$/, '').replace(/^\/index$/, '/');
        const target = rest && (STATIC_PAGES[rest] || NOINDEX_PATHS.has(rest))
          ? rest : '/';
        return redirect301(req, 'https://mindweave.store' + target + url.search);
      }
      const htmlMatch = url.pathname.match(/^\/(?:([a-z0-9-]+)\/)?([a-z0-9-]+)\.html$/);
      if (htmlMatch && htmlMatch[2] !== 'article' && htmlMatch[2] !== 'product') {
        const clean = htmlMatch[2] === 'index' && !htmlMatch[1]
          ? '/' : '/' + (htmlMatch[1] ? htmlMatch[1] + '/' : '') + htmlMatch[2];
        return redirect301(req, 'https://mindweave.store' + clean + url.search);
      }
      if (url.pathname.length > 1 && url.pathname.endsWith('/')
          && STATIC_PAGES[url.pathname.slice(0, -1)]) {
        return redirect301(req,
          'https://mindweave.store' + url.pathname.slice(0, -1) + url.search);
      }
      if (url.pathname === '/sitemap.xml') {
        return typedAsset(req, env, 'application/xml; charset=utf-8');
      }
      if (url.pathname === '/robots.txt') {
        return typedAsset(req, env, 'text/plain; charset=utf-8');
      }
      if (STATIC_PAGES[url.pathname]) return staticPage(req, env, url.pathname);
      if (NOINDEX_PATHS.has(url.pathname)) return noindexAsset(req, env);
      if (url.pathname === '/favicon.ico') return favicon(req, env);
      if (url.pathname === '/article' || url.pathname === '/product') {
        return redirect301(req,
          'https://mindweave.store' + url.pathname + '.html' + url.search);
      }
      if (url.pathname === '/article.html') {
        const articleId = url.searchParams.get('id') || '';
        if (/^\d+$/.test(articleId)) {
          const target = new URL(url);
          target.searchParams.set('id', 'ai-' + articleId);
          return redirect301(req, target.toString());
        }
        return pageWithMeta('article', req, env);
      }
      if (url.pathname === '/product.html') {
        if (!url.searchParams.get('id')) {
          const lang = url.searchParams.get('lang');
          return redirect301(req, 'https://mindweave.store/store'
            + (['en', 'es'].includes(lang) ? '?lang=' + lang : ''));
        }
        return pageWithMeta('product', req, env);
      }
    }
    return env.ASSETS.fetch(req);
  },
};
