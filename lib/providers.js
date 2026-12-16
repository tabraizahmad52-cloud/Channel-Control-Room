// Official API providers only. One key per provider slot — the user's OWN real
// account key, used only against that provider's official endpoint.
// No proxy rotation, no cookie extraction, no multi-account farming, no
// load-balancing to bypass rate limits. Those are deliberately not built.

const PROVIDERS = [
  {
    id: 'openai', name: 'OpenAI (ChatGPT)', kind: 'llm', defaultModel: 'gpt-4o-mini',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'Create a key at platform.openai.com → API keys. Needs billing credit on your OpenAI account.',
    test: (key) => ({ url: 'https://api.openai.com/v1/models', method: 'GET', headers: { Authorization: `Bearer ${key}` } })
  },
  {
    id: 'anthropic', name: 'Anthropic (Claude)', kind: 'llm', defaultModel: 'claude-3-5-sonnet-latest',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyHint: 'Create a key at console.anthropic.com → Settings → API keys. Needs credit on your Anthropic account.',
    test: (key) => ({ url: 'https://api.anthropic.com/v1/models', method: 'GET', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } })
  },
  {
    id: 'gemini', name: 'Google Gemini', kind: 'llm', defaultModel: 'gemini-2.0-flash',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'Create a key at aistudio.google.com → Get API key. A free tier exists with daily limits.',
    test: (key) => ({ url: 'https://generativelanguage.googleapis.com/v1beta/models', method: 'GET', headers: { 'x-goog-api-key': key } })
  },
  {
    id: 'deepseek', name: 'DeepSeek', kind: 'llm', defaultModel: 'deepseek-chat',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    keyHint: 'Create a key at platform.deepseek.com → API keys. Cheap per token; needs a small balance.',
    test: (key) => ({ url: 'https://api.deepseek.com/models', method: 'GET', headers: { Authorization: `Bearer ${key}` } })
  },
  {
    id: 'elevenlabs', name: 'ElevenLabs (Voice)', kind: 'voice', defaultModel: '',
    keyUrl: 'https://elevenlabs.io/app/settings/api-keys',
    keyHint: 'Key from elevenlabs.io → Settings → API keys. Used for voice work; text tasks run on an LLM provider.',
    test: (key) => ({ url: 'https://api.elevenlabs.io/v1/user', method: 'GET', headers: { 'xi-api-key': key } })
  },
  {
    id: 'pexels', name: 'Pexels (Stock video/photos)', kind: 'media', defaultModel: '',
    keyUrl: 'https://www.pexels.com/api/',
    keyHint: 'Free key from pexels.com/api. Used to search licensed stock B-roll.',
    test: (key) => ({ url: 'https://api.pexels.com/v1/curated?per_page=1', method: 'GET', headers: { Authorization: key } })
  },
  {
    id: 'serper', name: 'Serper (Google Search API)', kind: 'search', defaultModel: '',
    keyUrl: 'https://serper.dev/api-key',
    keyHint: 'Key from serper.dev. Powers niche/competitor search. Note: the connection test uses 1 search credit.',
    test: (key) => ({ url: 'https://google.serper.dev/search', method: 'POST', headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ q: 'youtube niche research', num: 1 }) })
  },
  {
    id: 'youtube', name: 'YouTube Data API', kind: 'data', defaultModel: '',
    keyUrl: 'https://console.cloud.google.com/apis/credentials',
    keyHint: 'API key from Google Cloud Console (enable "YouTube Data API v3"). Read-only public data. Uploading/managing your channel needs OAuth sign-in in YouTube Studio — this app never asks for your Google password.',
    test: (key) => ({ url: `https://www.googleapis.com/youtube/v3/videos?part=id&chart=mostPopular&maxResults=1&key=${encodeURIComponent(key)}`, method: 'GET', headers: {} })
  },
  {
    id: 'meta', name: 'Meta Graph API (Facebook Page + Instagram)', kind: 'token', defaultModel: '',
    keyUrl: 'https://developers.facebook.com/apps/',
    keyHint: 'Official Meta developer app → Graph API access token for YOUR OWN Facebook Page / Instagram account. Paste the token (never your Facebook password). Stored encrypted locally, sent only to graph.facebook.com.',
    test: (key) => ({ url: 'https://graph.facebook.com/v21.0/me?fields=id,name', method: 'GET', headers: { Authorization: `Bearer ${key}` } })
  },
  {
    id: 'x', name: 'X / Twitter API', kind: 'token', defaultModel: '',
    keyUrl: 'https://developer.x.com/en/portal/dashboard',
    keyHint: 'Official X developer portal → your app Bearer token. Read/plan only in this tool; no spam or mass-mention automation. Never your X password.',
    test: (key) => ({ url: 'https://api.twitter.com/2/users/me', method: 'GET', headers: { Authorization: `Bearer ${key}` } })
  },
  {
    id: 'tiktok', name: 'TikTok API', kind: 'token', defaultModel: '',
    keyUrl: 'https://developers.tiktok.com/',
    keyHint: 'Official TikTok for Developers app → access token for YOUR OWN account. Separate clipping accounts only; campaign rules first. Never your TikTok password.',
    test: (key) => ({ url: 'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name', method: 'GET', headers: { Authorization: `Bearer ${key}` } })
  }
];

function getProvider(id) { return PROVIDERS.find((p) => p.id === id) || null; }

// Build a chat/generation request for an LLM provider. Returns {url, method, headers, body}.
function buildChatRequest(providerId, key, model, prompt) {
  const m = model || (getProvider(providerId) || {}).defaultModel;
  switch (providerId) {
    case 'openai':
      return { url: 'https://api.openai.com/v1/chat/completions', method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: m, messages: [{ role: 'user', content: prompt }] }) };
    case 'deepseek':
      return { url: 'https://api.deepseek.com/chat/completions', method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: m, messages: [{ role: 'user', content: prompt }] }) };
    case 'anthropic':
      return { url: 'https://api.anthropic.com/v1/messages', method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: m, max_tokens: 4096, messages: [{ role: 'user', content: prompt }] }) };
    case 'gemini':
      return { url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
        method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) };
    default:
      return null;
  }
}

// Extract plain text from an LLM response JSON. Returns '' if shape is unexpected.
function parseChatResponse(providerId, json) {
  if (!json || typeof json !== 'object') return '';
  try {
    if (providerId === 'openai' || providerId === 'deepseek') {
      return json.choices[0].message.content || '';
    }
    if (providerId === 'anthropic') {
      return (json.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    }
    if (providerId === 'gemini') {
      return json.candidates[0].content.parts.map((p) => p.text || '').join('\n');
    }
  } catch (_) { return ''; }
  return '';
}

function buildSearchRequest(key, query) {
  return { url: 'https://google.serper.dev/search', method: 'POST',
    headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query, num: 10 }) };
}

function formatSearchResults(json) {
  const rows = (json && json.organic) || [];
  if (!rows.length) return 'No organic results returned.';
  return rows.map((r, i) => `${i + 1}. ${r.title}\n   ${r.link}\n   ${r.snippet || ''}`).join('\n\n');
}

const TASK_TYPES = [
  { id: 'niche-research', label: 'Niche research', needs: ['llm', 'search'],
    prompt: (item) => `You are a YouTube niche researcher. Research this topic for a new faceless long-form channel: "${item.title}".\n\nGive: 1) Who watches this and why, 2) 5 competitor channel types already doing it and their packaging pattern, 3) 10 video ideas with hook-first titles, 4) Risks (policy, claims, copyright), 5) A clear verdict: test it or not, and the pass bar for the first 3 test videos. Be honest, no hype, no income guarantees.` },
  { id: 'script-draft', label: 'Script draft', needs: ['llm'],
    prompt: (item) => `Write a long-form YouTube script draft for: "${item.title}".\n\nRules: hook in the first 30 seconds with the strongest promise/number, an open loop, first real payoff before 90 seconds, chapters with timestamps placeholders, retention teases between sections, honest claims only (no invented studies or numbers — mark anything that needs a source as [SOURCE NEEDED]), calm closing with one viewer question. Target spoken length about 22-28 minutes unless the topic clearly needs otherwise.` },
  { id: 'title-thumbnail', label: 'Title + thumbnail ideas', needs: ['llm'],
    prompt: (item) => `For this video: "${item.title}", give 10 hook-first title options (curiosity + specific number/detail, no clickbait lies, under 70 characters where possible) and 5 thumbnail concepts (2-4 giant words, one hero visual, readable at phone size, thumbnail must not repeat the title). Mark your top pick and say why in one line.` },
  { id: 'seo-pack', label: 'SEO pack', needs: ['llm'],
    prompt: (item) => `Create a YouTube SEO pack for: "${item.title}".\n\nSeparate sections: TITLE (one final pick), DESCRIPTION (short, hook first, under 5000 characters, no ">" character), CHAPTERS (timestamps), TAGS (comma separated, total under 500 characters), PINNED COMMENT (one viewer question + honest note). No invented facts or guarantees.` }
];

function maskKey(key) {
  if (!key) return '';
  if (key.length <= 8) return '••••';
  return key.slice(0, 4) + '••••••••' + key.slice(-4);
}

module.exports = { PROVIDERS, getProvider, buildChatRequest, parseChatResponse, buildSearchRequest, formatSearchResults, TASK_TYPES, maskKey };
