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
function json(req, obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) },
  });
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
  let body = {}; try { body = await req.json(); } catch {}
  const message = String(body.message || body.prompt || '').trim().slice(0, 1400);
  const language = LANGS.includes(body.language) ? body.language : 'ar';
  if (!message) return json(req, { error: 'INVALID_MESSAGE', message: 'اكتب سؤالك أولاً.' }, 400);
  const history = Array.isArray(body.history)
    ? body.history.slice(-6).map(e => ({ role: e?.role === 'assistant' ? 'assistant' : 'user', content: String(e?.content || '').slice(0, 1000) })).filter(e => e.content)
    : [];
  const system = `You are the MindWeave assistant. Reply in language code ${language}. Be helpful, concise, truthful. MindWeave pages: store.html (books via Gumroad, external checkout), library.html (free downloads), prompt-lab.html, blog.html. Never invent prices, ratings, sales or availability; direct payment is paused, Gumroad handles book checkout.`;
  const out = await chat(env, system, history, message, 500);
  if (out) return json(req, { answer: out.answer, model: out.model, fallback: false, latencyMs: Date.now() - t0 });
  return json(req, {
    answer: language === 'ar'
      ? 'المساعد الذكي غير متاح مؤقتاً. أقدر أوجهك: المتجر store.html، المكتبة المجانية library.html، Prompt Lab في prompt-lab.html، والمدونة blog.html.'
      : 'The AI assistant is temporarily unavailable. Try store.html, library.html, prompt-lab.html or blog.html.',
    fallback: true, latencyMs: Date.now() - t0,
  });
}
async function promptEnhance(req, env) {
  const t0 = Date.now();
  let body = {}; try { body = await req.json(); } catch {}
  const prompt = String(body.prompt || '').trim().slice(0, 2000);
  const language = LANGS.includes(body.language) ? body.language : 'ar';
  const targetModel = String(body.targetModel || 'general').slice(0, 60);
  if (!prompt) return json(req, { error: 'INVALID_PROMPT', message: 'اكتب الأمر أولاً.' }, 400);
  const system = `You are a prompt engineer. Rewrite the user's prompt into a clear, structured, ready-to-paste prompt for ${targetModel}, in language code ${language}. Output only the improved prompt, no explanation.`;
  const out = await chat(env, system, [], prompt, 700);
  if (out) return json(req, { answer: out.answer, targetModel, model: out.model, fallback: false, latencyMs: Date.now() - t0 });
  return json(req, { error: 'AI_UNAVAILABLE', message: 'خدمة تحسين الأمر غير متاحة حالياً.', fallback: true }, 503);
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
    return env.ASSETS.fetch(req);
  },
};
