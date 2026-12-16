const STAGES = ['Research', 'Script', 'Voice', 'Visuals', 'Render', 'QA', 'Upload', 'Scheduled', 'Public', '48h Verdict'];
const CRITERIA = [
  ['demand', 'Demand', 'Are people already searching/watching this?'],
  ['competition', 'Competition gap', '5 = weak competitors, 1 = giants own it'],
  ['rpm', 'Money (RPM)', 'Advertiser value of this audience'],
  ['effort', 'Easy to produce', '5 = cheap/fast for us, 1 = heavy production'],
  ['safety', 'Policy safety', '5 = very safe, 1 = ban/claim risk']
];
const CHECKLIST = [
  'Competitor proof: 3+ channels in this niche with real views in the last 90 days',
  'One clear model channel whose packaging we can learn from (never copy titles/footage)',
  '2-3 test videos planned before the channel is created',
  'Pass bar written down BEFORE upload (views in 48h, impressions, CTR from Studio)',
  'Policy check: no reused/mass-produced content, AI disclosure ON, no fake claims',
  'Production cost per video fits our time and budget',
  'Decision date set: if the test fails, the channel stops — no endless hope'
];

let S = null; // { data, keys, providers, tasks }
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const channelName = (id) => (S.data.channels.find((c) => c.id === id) || {}).name || id;
const FALLBACK_PLATFORMS = [
  { id: 'youtube', name: 'YouTube', icon: '▶', audienceLabel: 'Subscribers', formats: ['Long video', 'Community post'], rules: 'Long-form first. Tick Shorts banned on accounts where Shorts are not allowed.' },
  { id: 'facebook', name: 'Facebook Page', icon: 'f', audienceLabel: 'Followers', formats: ['Long video', 'Reel', 'Post'], rules: 'Official Meta tools only. No fake engagement.' },
  { id: 'instagram', name: 'Instagram', icon: '◎', audienceLabel: 'Followers', formats: ['Reel', 'Post', 'Story'], rules: 'Separate clip accounts. No bought followers.' },
  { id: 'x', name: 'X / Twitter', icon: '𝕏', audienceLabel: 'Followers', formats: ['Post / thread', 'Short clip'], rules: 'Official X API only. No spam automation.' },
  { id: 'tiktok', name: 'TikTok', icon: '♪', audienceLabel: 'Followers', formats: ['Short-form clip', 'Long video'], rules: 'Separate clipping accounts; campaign rules first.' }
];
const platforms = () => (S && S.platforms && S.platforms.length ? S.platforms : FALLBACK_PLATFORMS);
const platformOf = (id) => platforms().find((p) => p.id === id) || platforms()[0];
function crossPostWarning(platform, format, channelId) {
  const ch = S && S.data ? S.data.channels.find((c) => c.id === channelId) : null;
  if (platform === 'youtube' && /short/i.test(format || '') && ch && ch.shortsBanned)
    return 'BLOCKED by your own rule: Shorts are banned on this account. Use a separate TikTok/Reels clip account instead.';
  if (platform === 'youtube' && /short/i.test(format || '') && !channelId)
    return 'Careful: if Shorts are banned on the target YouTube channel, tick "Shorts banned on this account" on its card first.';
  return '';
}

function scoreNiche(scores) {
  let total = 0; const clean = {};
  for (const [k] of CRITERIA) { clean[k] = Math.min(5, Math.max(1, Math.round(Number(scores[k]) || 1))); total += clean[k]; }
  const recommendation = clean.safety <= 1 ? 'REJECT' : (total >= 19 && clean.safety >= 3) ? 'TEST' : total >= 14 ? 'HOLD' : 'REJECT';
  return { scores: clean, total, recommendation };
}

async function persist() { await window.ccr.saveData(S.data); updateStatusBar(); }

const CHANGELOG = [
  { version: '1.2.0', date: 'December 2026', title: 'Simple Mode — easy tool, plain English', changes: [
    'The tool is simple now: first launch walks you through setup step by step (first channel, folder) in plain English.',
    'Home screen has only 3 big buttons: Today, Add a channel, Explore niches.',
    'Language: simple English by default; Roman Urdu is available as an option in Settings.',
    'Hard things (Automation, API keys, Quality Gate, Verdicts, Learn) now live under Advanced.',
    'Every screen starts with one plain line: what this screen is for.',
    'Everything else is unchanged — channels, videos, numbers and keys are untouched.' ] },
  { version: '1.2.0', date: 'December 2026', title: 'Professional polish + scored niche board', changes: [
    'New app icon, splash screen, header with version, and a status bar (work folder, connected accounts, last automation result).',
    'Consistent design system: sidebar navigation with active states and shortcut hints, toasts, confirmation dialogs, empty states with guidance, and tooltips on key controls.',
    'Keyboard shortcuts: Ctrl+1 to Ctrl+9 switch screens, Ctrl+L shows/hides the Process Log.',
    'Niche Research ships with example scored niches (Map documentary 19/25 TEST, Senior money 18/25 HOLD, Appliance error codes 15/25 HOLD, Boring history for sleep 13/25 REJECT) — each with evidence notes and sources, ready to edit or replace with your own research.',
    'About screen with version, purpose, safety boundary and this changelog.',
    'Quality Gate: locked standards screen (1080p master, upload resolution always plain, −16 LUFS, burned-in subtitles, sync/thumbnail/hook checks); QA checklist blocks Upload until complete, override needs a typed logged reason.',
    'Account separation: every attached account is its own workspace (own queue, numbers, verdicts, schedule, token); sidebar switcher + All-accounts overview; archive keeps history; per-account backup; cross-post copies are separate items per account.',
    'Platforms dimension: YouTube, Facebook Page, Instagram, X/Twitter and TikTok accounts in one registry, platform summary chips, cross-post planner (Shorts blocked on any account where you ban them), per-platform verdicts and niche platform-fit.',
    'Install once, update by version: proper Windows installer (choose install folder, desktop + Start Menu shortcuts, uninstaller) with built-in auto-update — new versions download in the background and ask before restarting. Your data and keys are never touched by updates.',
    'Existing installs upgrade in place: seeded niches are added once; channels, queue, verdicts and keys are untouched.' ] },
  { version: '1.0.0', date: 'December 2026', title: 'First release', changes: [
    'Dashboard with a clean starter: attach your own accounts, honest public numbers only — the app never invents private metrics.',
    'Accounts: one slot per provider for your own API keys, encrypted locally, test-connection built in.',
    'Queue board, automation runner with visible Process Log, niche scoring, 48h verdicts, Learn guide, work folder and backups.' ] }
];

function toast(message, level = 'ok') {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast ' + level;
  t.textContent = message;
  box.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, 4200);
}

function overrideDialog(q, missing) {
  return new Promise((resolve) => {
    $('#modal-title').textContent = 'Quality Gate — checklist incomplete';
    $('#modal-body').innerHTML = '';
    const p = document.createElement('p');
    p.textContent = `"${q.title}" cannot move to Upload yet. Missing: ${missing}. Complete the QA checklist in the Queue row, or type an override reason — it will be logged permanently.`;
    const input = document.createElement('input');
    input.placeholder = 'Override reason (required, logged)';
    input.style.marginTop = '12px';
    $('#modal-body').append(p, input);
    $('#modal-ok').textContent = 'Override + log reason';
    $('#modal-backdrop').classList.remove('hidden');
    input.focus();
    const done = (v) => { $('#modal-backdrop').classList.add('hidden'); $('#modal-ok').onclick = $('#modal-cancel').onclick = null; resolve(v); };
    $('#modal-ok').onclick = () => { const r = input.value.trim(); if (!r) { input.focus(); toast('Type the override reason first.', 'error'); return; } done(r); };
    $('#modal-cancel').onclick = () => done(null);
  });
}
function confirmDialog(title, body, okLabel = 'Yes, do it') {
  return new Promise((resolve) => {
    $('#modal-title').textContent = title;
    $('#modal-body').textContent = body;
    $('#modal-ok').textContent = okLabel;
    $('#modal-backdrop').classList.remove('hidden');
    const done = (v) => {
      $('#modal-backdrop').classList.add('hidden');
      $('#modal-ok').onclick = $('#modal-cancel').onclick = null;
      resolve(v);
    };
    $('#modal-ok').onclick = () => done(true);
    $('#modal-cancel').onclick = () => done(false);
    $('#modal-cancel').focus();
  });
}

const activeAccountId = () => (S.data.settings.activeAccountId || 'all');
const visibleAccounts = () => S.data.channels.filter((c) => !c.archived);
const inWorkspace = (items) => activeAccountId() === 'all' ? items : items.filter((x) => x.channelId === activeAccountId());
function refreshSwitcher() {
  const sel = $('#account-switcher');
  if (!sel || !S) return;
  const cur = activeAccountId();
  sel.innerHTML = `<option value="all">All accounts (overview)</option>` + platforms().map((p) => {
    const list = visibleAccounts().filter((c) => (c.platform || 'youtube') === p.id);
    return list.length ? `<optgroup label="${esc(p.icon)} ${esc(p.name)}">${list.map((c) => `<option value="${c.id}">${esc(c.name)} (${esc(c.handle || 'no handle')})</option>`).join('')}</optgroup>` : '';
  }).join('');
  sel.value = [...sel.options].some((o) => o.value === cur) ? cur : 'all';
  sel.onchange = async () => {
    S.data.settings.activeAccountId = sel.value;
    await persist();
    toast(sel.value === 'all' ? 'Overview: all accounts.' : `Workspace: ${channelName(sel.value)} only — its own queue, numbers and verdicts.`);
    showScreen(document.querySelector('#nav button.active').dataset.screen);
  };
}
const QA_ITEMS = () => (S.qaChecklist && S.qaChecklist.length ? S.qaChecklist : [
  { key: 'resolution', label: 'Resolution verified (master 1920×1080/30fps; upload resolution stated plainly)' },
  { key: 'sync', label: 'A/V sync verified on the rendered file' },
  { key: 'subtitles', label: 'Burned-in subtitles present and synced' },
  { key: 'thumbnail', label: 'Thumbnail readable at small/phone size, hero not cut' },
  { key: 'metadata', label: 'Title, description and tags set (tags within 500 characters)' },
  { key: 'disclosure', label: 'AI / altered-content disclosure ON' }
]);
const qaOf = (q) => { const qa = q.qa || {}; const done = QA_ITEMS().filter((c) => qa[c.key]).length;
  return { done, total: QA_ITEMS().length, complete: done === QA_ITEMS().length,
           missing: QA_ITEMS().filter((c) => !qa[c.key]).map((c) => c.label) }; };
function updateStatusBar() {
  if (!S || !S.data) return;
  const folder = S.data.settings.workFolder;
  $('#st-folder').textContent = '📁 Work folder: ' + (folder || 'not chosen — pick one in Settings');
  $('#st-folder').title = folder || 'No work folder chosen yet';
  const connected = S.keys ? Object.values(S.keys.providers).filter((p) => p.hasKey).length : 0;
  $('#st-accounts').textContent = `⚿ Accounts connected: ${connected} of ${S.providers ? S.providers.length : 8}`;
  $('#st-last').textContent = '▶ Last automation: ' + (S.data.settings.lastAutomation || 'none yet');
  $('#st-last').title = S.data.settings.lastAutomation || '';
}
async function refreshKeys() { const st = await window.ccr.getState(); S.keys = st.keys; }


// ---------- Simple Mode v1.2.0: plain English first, Roman Urdu optional ----------
const STRINGS = {
  ur: { home:'Home', channels:'Mere Channels', queue:'Videos ki List', niches:'Nayi Niche', advanced:'Advanced', settings:'Settings',
    today:'Aaj kya hai', todaySub:'Aaj konsi video jayegi aur kya baqi hai — aik nazar me dekho.',
    addChannel:'Channel add karo', addChannelSub:'Apna YouTube, Facebook, Instagram, TikTok ya X account yahan joro.',
    seeNiche:'Nayi niche dekho', seeNicheSub:'Naya channel banane se pehle dekho konsa topic chalega.',
    welcome:'Khush aamdeed!', welcomeSub:'Ye tool tumhare saare channels aik jagah sambhalta hai. Sirf 2 minute ka setup hai.',
    firstChannel:'Pehla channel add karo', channelName:'Channel ka naam', handle:'Handle (masalan @MeraChannel)',
    saveNext:'Save karo, aage badho', skip:'Abhi chhor do', back:'Peeche',
    chooseFolder:'Apna folder chuno', folderSub:'Videos aur files is folder me save hongi. Apni hard drive ka koi folder chuno.',
    folderPick:'Folder chuno', done:'Ho gaya!', doneSub:'Setup mukammal hai. Ab Home se shuru karo.', start:'Shuru karo',
    resumeSetup:'Setup pura karo', resumeSub:'Pehla channel aur folder reh gaya tha — yahan se pura karo.',
    language:'Zubaan / Language', simpleMode:'Simple Mode (asaan screen)',
    todayBoard:'Aaj ka board', noChannels:'Abhi koi channel add nahi hua.',
    goingPublic:'Public hone wali videos', inQueue:'List me videos', totalChannels:'Kul channels',
    settingsSub:'Folder, zubaan aur backup — bas yehi zaroori cheezein yahan hain.',
    queueSub:'Har video kis stage par hai, yahan dekho aur aage badhao.',
    nichesSub:'Naya topic score karke dekho ke channel banana chahiye ya nahi.',
    channelsSub:'Tumhare saare accounts yahan hain. Har account bilkul alag hai.',
    advancedSub:'Ye cheezein roz nahi chahiye hoti. Jab zaroorat ho, yahan se kholo.' },
  en: { home:'Home', channels:'My Channels', queue:'Video Queue', niches:'New Niches', advanced:'Advanced', settings:'Settings',
    today:'Today', todaySub:'Which videos go public and what is left — at a glance.',
    addChannel:'Add a channel', addChannelSub:'Attach your YouTube, Facebook, Instagram, TikTok or X account here.',
    seeNiche:'Explore niches', seeNicheSub:'Before creating a channel, check which topic can work.',
    welcome:'Welcome!', welcomeSub:'This tool manages all your channels in one place. Setup takes 2 minutes.',
    firstChannel:'Add your first channel', channelName:'Channel name', handle:'Handle (e.g. @MyChannel)',
    saveNext:'Save and continue', skip:'Skip for now', back:'Back',
    chooseFolder:'Choose your folder', folderSub:'Videos and files will be saved in this folder. Pick any folder on your hard drive.',
    folderPick:'Choose folder', done:'Done!', doneSub:'Setup is complete. Start from Home.', start:'Get started',
    resumeSetup:'Finish setup', resumeSub:'First channel and folder are still pending — finish here.',
    language:'Language / Zubaan', simpleMode:'Simple Mode (easy screens)',
    todayBoard:"Today's board", noChannels:'No channel added yet.',
    goingPublic:'Videos going public', inQueue:'Videos in queue', totalChannels:'Total channels',
    settingsSub:'Folder, language and backup — only the essentials live here.',
    queueSub:'See which stage each video is at, and move it forward.',
    nichesSub:'Score a new topic and decide if a channel is worth creating.',
    channelsSub:'All your accounts live here. Every account is fully separate.',
    advancedSub:'You do not need these every day. Open them here when required.' }
};
const SCREEN_HELP = {
  home:'What this screen is for: start the 3 main jobs here — today, add a channel, explore niches.',
  dashboard:'What this screen is for: all your channels and their numbers live here.',
  queue:'What this screen is for: see which stage each video is at, and move it forward.',
  niches:'What this screen is for: score a new topic first, then create the channel.',
  advanced:'What this screen is for: extra options you do not need every day are kept here.',
  settings:'What this screen is for: folder, language and backup are set here.',
  automation:'What this screen is for: AI script/research work happens here. (Advanced)',
  accounts:'What this screen is for: your own API keys go here. Never a password. (Advanced)',
  quality:'What this screen is for: the fixed video quality rules live here. (Advanced)',
  verdicts:'What this screen is for: pass/fail 48 hours after a video goes public. (Advanced)',
  learn:'What this screen is for: the guide to learn this tool. (Advanced)',
  about:'What this screen is for: app version and what is new. (Advanced)' };
const lang = () => (S && S.data && S.data.settings && S.data.settings.language === 'ur') ? 'ur' : 'en';
const t = (key) => (STRINGS[lang()] && STRINGS[lang()][key]) || STRINGS.en[key] || key;
const simpleOn = () => !(S && S.data && S.data.settings && S.data.settings.simpleMode === false);
const wizardState = () => {
  const w = (S.data.settings && S.data.settings.wizard) || {};
  return { step: Math.min(3, Math.max(0, Number(w.step) || 0)), done: !!w.done, skipped: !!w.skipped, platform: w.platform || 'youtube' };
};
async function setWizard(w) { S.data.settings.wizard = w; await persist(); }
function applyLanguage() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  const ur = $('#lang-ur'); const en = $('#lang-en');
  if (ur && en) { ur.classList.toggle('active', lang() === 'ur'); en.classList.toggle('active', lang() === 'en'); }
  const grp = $('#nav-advanced-group');
  if (grp) grp.classList.toggle('hidden', simpleOn());
  document.body.classList.toggle('simple-mode', simpleOn());
}
async function setLanguage(next) {
  S.data.settings.language = next === 'en' ? 'en' : 'ur';
  await persist(); applyLanguage();
  const cur = document.querySelector('#nav button.active');
  showScreen(cur ? cur.dataset.screen : 'home');
  if (!$('#wizard-backdrop').classList.contains('hidden')) renderWizard();
}
function helpBanner(screen) {
  const line = SCREEN_HELP[screen];
  if (!line) return;
  const el = $('#screen-' + screen);
  if (!el || el.querySelector('.help-line')) return;
  const div = document.createElement('div');
  div.className = 'help-line';
  div.innerHTML = `<span>${esc(line)}</span><button class="help-q" title="${esc(line)}" aria-label="Madad / Help">?</button>`;
  div.querySelector('.help-q').onclick = () => toast(line);
  el.prepend(div);
}

// ---------- First-run wizard (skippable, resumable) ----------
function renderWizard() {
  const w = wizardState();
  const box = $('#wizard');
  const dots = [0, 1, 2, 3].map((i) => `<span class="wiz-dot ${i === w.step ? 'on' : ''}"></span>`).join('');
  const langRow = `<div class="lang-toggle wiz-lang"><button id="wiz-ur" class="${lang() === 'ur' ? 'active' : ''}">Roman Urdu</button><button id="wiz-en" class="${lang() === 'en' ? 'active' : ''}">English</button></div>`;
  let body = '';
  if (w.step === 0) {
    body = `<div class="wiz-emoji">👋</div><h1>${esc(t('welcome'))}</h1><p class="wiz-sub">${esc(t('welcomeSub'))}</p>${langRow}
      <button class="btn wiz-big" id="wiz-next">${esc(t('start'))} →</button>`;
  } else if (w.step === 1) {
    body = `<h1>${esc(t('firstChannel'))}</h1><p class="wiz-sub">${esc(t('addChannelSub'))}</p>
      <div class="wiz-platforms">${platforms().map((p) => `<button class="wiz-platform ${w.platform === p.id ? 'on' : ''}" data-platform="${p.id}"><span class="wiz-p-ic">${esc(p.icon)}</span>${esc(p.name)}</button>`).join('')}</div>
      <label>${esc(t('channelName'))}</label><input id="wiz-name" class="wiz-input" placeholder="e.g. My Channel">
      <label>${esc(t('handle'))}</label><input id="wiz-handle" class="wiz-input" placeholder="@MyChannel">
      <button class="btn wiz-big" id="wiz-save-channel">${esc(t('saveNext'))} →</button>`;
  } else if (w.step === 2) {
    body = `<div class="wiz-emoji">📁</div><h1>${esc(t('chooseFolder'))}</h1><p class="wiz-sub">${esc(t('folderSub'))}</p>
      <div class="meta" id="wiz-folder-now">${esc(S.data.settings.workFolder || '—')}</div>
      <button class="btn wiz-big" id="wiz-folder">${esc(t('folderPick'))}</button>
      <button class="ghost wiz-big2" id="wiz-next">${esc(t('saveNext'))} →</button>`;
  } else {
    body = `<div class="wiz-emoji">✔</div><h1>${esc(t('done'))}</h1><p class="wiz-sub">${esc(t('doneSub'))}</p>
      <button class="btn wiz-big" id="wiz-finish">${esc(t('start'))} →</button>`;
  }
  box.innerHTML = `<div class="wiz-dots">${dots}</div>${body}
    <div class="wiz-foot">${w.step > 0 && w.step < 3 ? `<button class="ghost" id="wiz-back">← ${esc(t('back'))}</button>` : '<span></span>'}
    ${w.step < 3 ? `<button class="ghost" id="wiz-skip">${esc(t('skip'))}</button>` : '<span></span>'}</div>`;
  const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
  on('#wiz-ur', () => setLanguage('ur'));
  on('#wiz-en', () => setLanguage('en'));
  on('#wiz-skip', async () => { await setWizard({ ...w, skipped: true }); closeWizard(); showScreen('home'); });
  on('#wiz-back', async () => { await setWizard({ ...w, step: Math.max(0, w.step - 1) }); renderWizard(); });
  on('#wiz-next', async () => {
    const step = Math.min(3, w.step + 1);
    await setWizard({ ...w, step, done: step === 3, skipped: false });
    renderWizard();
  });
  box.querySelectorAll('.wiz-platform').forEach((b) => {
    b.onclick = async () => { await setWizard({ ...wizardState(), platform: b.dataset.platform }); renderWizard(); };
  });
  on('#wiz-save-channel', async () => {
    const name = $('#wiz-name').value.trim();
    if (!name) { toast(lang() === 'ur' ? 'Pehle channel ka naam likho.' : 'Type the channel name first.', 'error'); $('#wiz-name').focus(); return; }
    S.data.channels.push({ id: uid(), platform: wizardState().platform, name, handle: $('#wiz-handle').value.trim(),
      niche: '', status: 'Paused', videos: 0, views: 0, subs: 0, publicTime: '21:00 daily', shortsBanned: false,
      note: lang() === 'ur' ? 'Naya channel — setup se add hua.' : 'New channel — added in setup.' });
    await persist(); refreshSwitcher();
    toast(`${t('addChannel')}: ${name} ✔`);
    await setWizard({ ...wizardState(), step: 2, skipped: false });
    renderWizard();
  });
  on('#wiz-folder', async () => {
    const r = await window.ccr.chooseFolder();
    if (r && r.ok) { S.data.settings.workFolder = r.folder; await persist(); updateStatusBar(); renderWizard(); }
  });
  on('#wiz-finish', async () => { await setWizard({ ...wizardState(), step: 3, done: true, skipped: false }); closeWizard(); showScreen('home'); });
}
function openWizard() { $('#wizard-backdrop').classList.remove('hidden'); renderWizard(); }
function closeWizard() { $('#wizard-backdrop').classList.add('hidden'); }

// ---------- Simple Home: only 3 big actions ----------
function renderHome() {
  const el = $('#screen-home');
  const w = wizardState();
  const today = inWorkspace(S.data.queue).filter((q) => ['Scheduled', 'Public'].includes(q.stage));
  el.innerHTML = `<h1>${esc(t('home'))}</h1>
    ${(!w.done && w.skipped) ? `<div class="resume-banner"><div><b>${esc(t('resumeSetup'))}</b><div class="small">${esc(t('resumeSub'))}</div></div>
      <button class="btn" id="home-resume">${esc(t('resumeSetup'))} →</button></div>` : ''}
    <div class="home-actions">
      <button class="home-action" id="home-today"><span class="home-ic">☀</span><b>${esc(t('today'))}</b><span>${esc(t('todaySub'))}</span></button>
      <button class="home-action" id="home-add"><span class="home-ic">＋</span><b>${esc(t('addChannel'))}</b><span>${esc(t('addChannelSub'))}</span></button>
      <button class="home-action" id="home-niche"><span class="home-ic">◎</span><b>${esc(t('seeNiche'))}</b><span>${esc(t('seeNicheSub'))}</span></button>
    </div>
    <h2>${esc(t('todayBoard'))}</h2>
    <div class="grid">
      <div class="card"><div class="nums"><div><b>${visibleAccounts().length}</b><span>${esc(t('totalChannels'))}</span></div>
      <div><b>${S.data.queue.length}</b><span>${esc(t('inQueue'))}</span></div>
      <div><b>${today.length}</b><span>${esc(t('goingPublic'))}</span></div></div>
      ${visibleAccounts().length ? `<p class="note">${visibleAccounts().map((c) => `${esc(platformOf(c.platform || 'youtube').icon)} ${esc(c.name)}`).join(' · ')}</p>` : `<p class="note">${esc(t('noChannels'))}</p>`}
      </div>
      ${today.map((q) => `<div class="card"><h3>${esc(channelName(q.channelId))}</h3><p class="note">${esc(q.title)}</p><div class="meta"><span class="stage">${esc(q.stage)}</span> ${esc(q.due || '')}</div></div>`).join('')}
    </div>`;
  const resume = $('#home-resume');
  if (resume) resume.onclick = async () => { await setWizard({ ...wizardState(), skipped: false }); openWizard(); };
  $('#home-today').onclick = () => showScreen('dashboard');
  $('#home-add').onclick = () => { showScreen('dashboard'); setTimeout(() => { const n = $('#nc-name'); if (n) { n.scrollIntoView({ behavior: 'smooth', block: 'center' }); n.focus(); } }, 60); };
  $('#home-niche').onclick = () => showScreen('niches');
}

// ---------- Advanced hub ----------
function renderAdvanced() {
  const el = $('#screen-advanced');
  const items = [
    ['automation', '▶', 'Automation', 'AI se script / research ka kaam.'],
    ['accounts', '⚿', 'Accounts / API keys', 'Tumhari apni API keys yahan lagti hain.'],
    ['quality', '✓', 'Quality Gate', 'Video quality ke pakke rules.'],
    ['verdicts', '⚖', '48h Verdicts', 'Video pass ya fail — 48 ghante baad ka faisla.'],
    ['learn', '✎', 'Learn', 'Tool seekhne ki guide.'],
    ['about', 'ⓘ', 'About', 'Version aur kya naya aaya.']
  ];
  el.innerHTML = `<h1>${esc(t('advanced'))}</h1><p class="sub">${esc(t('advancedSub'))}</p>
    <div class="home-actions">${items.map(([screen, icon, title, sub]) =>
      `<button class="home-action adv-action" data-go="${screen}"><span class="home-ic">${icon}</span><b>${esc(title)}</b><span>${esc(sub)}</span></button>`).join('')}
    </div>`;
  el.querySelectorAll('.adv-action').forEach((b) => { b.onclick = () => showScreen(b.dataset.go); });
}

// ---------- Process log ----------
function addLog(entry) {
  const body = $('#logbody');
  const div = document.createElement('div');
  div.className = 'logline ' + entry.level;
  const t = new Date(entry.time).toLocaleTimeString('en-GB');
  div.innerHTML = `<span class="t">[${t}]</span> ${esc(entry.message)}`;
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
}
window.ccr.onLog(addLog);
if (window.ccr.onUpdateStatus) window.ccr.onUpdateStatus((st) => {
  const el = $('#st-last');
  if (st.state === 'downloading') el.textContent = `⬇ Downloading update${st.version ? ' v' + st.version : ''}${st.percent != null ? ' — ' + st.percent + '%' : '…'}`;
  else if (st.state === 'downloaded') { el.textContent = `✔ Update v${st.version} ready — restart to install`; toast(`Update v${st.version} downloaded. Restart when asked to finish.`, 'ok'); }
  else if (st.state === 'latest') toast('You are on the latest version.');
  else if (st.state === 'error') toast('Update check failed — see the Process Log.', 'error');
});
$('#log-clear').onclick = () => { $('#logbody').innerHTML = ''; };
$('#log-toggle').onclick = (e) => {
  document.body.classList.toggle('log-hidden');
  e.target.textContent = document.body.classList.contains('log-hidden') ? 'Show' : 'Hide';
};

// ---------- Navigation ----------
const screenTitle = (name) => ({ home: t('home'), dashboard: t('channels'), queue: t('queue'), niches: t('niches'), advanced: t('advanced'), settings: t('settings'),
  accounts: 'Accounts / API keys', automation: 'Automation', verdicts: '48h Verdicts', learn: 'Learn', quality: 'Quality Gate', about: 'About' }[name] || name);
function showScreen(name) {
  const ADVANCED = ['automation', 'accounts', 'quality', 'verdicts', 'learn', 'about'];
  document.querySelectorAll('#nav button').forEach((x) => x.classList.toggle('active',
    x.dataset.screen === name || (simpleOn() && x.dataset.screen === 'advanced' && ADVANCED.includes(name))));
  document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
  $('#screen-' + name).classList.remove('hidden');
  $('#top-screen').textContent = screenTitle(name);
  render(name);
}
document.querySelectorAll('#nav button').forEach((b) => { b.onclick = () => showScreen(b.dataset.screen); });
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const order = ['home', 'dashboard', 'queue', 'niches', 'advanced', 'settings', 'automation', 'accounts', 'quality'];
  if (e.key >= '1' && e.key <= '9') { e.preventDefault(); showScreen(order[Number(e.key) - 1]); }
  else if (e.key === '0') { e.preventDefault(); showScreen('about'); }
  else if (e.key.toLowerCase() === 'l') { e.preventDefault(); $('#log-toggle').click(); }
});

function render(screen) {
  ({ home: renderHome, advanced: renderAdvanced, dashboard: renderDashboard, accounts: renderAccounts, queue: renderQueue, automation: renderAutomation, niches: renderNiches, verdicts: renderVerdicts, learn: renderLearn, settings: renderSettings, quality: renderQuality, about: renderAbout }[screen] || renderHome)();
  helpBanner(screen);
}

// ---------- Dashboard ----------
function renderDashboard() {
  const el = $('#screen-dashboard');
  const today = inWorkspace(S.data.queue).filter((q) => ['Scheduled', 'Public'].includes(q.stage));
  const chips = platforms().map((p) => {
    const list = S.data.channels.filter((c) => (c.platform || 'youtube') === p.id);
    const aud = list.reduce((a, c) => a + (Number(c.subs) || 0), 0);
    return `<span class="stage" title="${esc(p.rules)}">${esc(p.icon)} ${esc(p.name)}: <b>${list.length}</b> account${list.length === 1 ? '' : 's'} · ${aud.toLocaleString()} ${esc(p.audienceLabel.toLowerCase())}</span>`;
  }).join(' ');
  el.innerHTML = `<h1>${esc(t('channels'))}</h1><p class="sub">${esc(t('channelsSub'))}</p>
    <div class="scorechips" style="margin:0 0 16px">${chips}</div>
    ${S.data.channels.length ? '' : '<div class="empty"><b>No accounts attached yet — clean starter.</b><br>Attach your first real account below (YouTube, Facebook Page, Instagram, X or TikTok). Each account gets its own workspace: queue, numbers, verdicts and schedule. Nothing here is pre-filled with anyone else data.</div>'}
    <p class="sub">Your real channels, public numbers only. Impressions, CTR and watch time live in YouTube Studio — this app never invents them. Edit any number and press Save on the card.</p>
    ${today.length ? `<h2>On air / going public</h2><div class="grid">${today.map((q) => `<div class="card"><h3>${esc(channelName(q.channelId))}</h3><p class="note">${esc(q.title)}</p><div class="meta"><span class="stage">${esc(q.stage)}</span> &nbsp;${esc(q.due || '')}</div></div>`).join('')}</div>` : ''}
    ${today.length ? '' : '<div class="empty"><b>Nothing on air right now.</b><br>When a queue item reaches Scheduled or Public it will appear here. Add videos on the Queue screen (Ctrl+3).</div>'}
    <h2>${activeAccountId() === 'all' ? 'Accounts by platform' : 'Account workspace: ' + esc(channelName(activeAccountId()))}</h2>
    ${platforms().map((p) => {
      const list = S.data.channels.filter((c) => (c.platform || 'youtube') === p.id && (activeAccountId() === 'all' || c.id === activeAccountId()));
      if (!list.length) return activeAccountId() === 'all' ? `<div class="platform-group"><h2 style="margin:0">${esc(p.icon)} ${esc(p.name)}</h2><span class="small">no account attached yet — attach one below, only if it really exists</span></div>` : '';
      const totAud = list.reduce((a, c) => a + (Number(c.subs) || 0), 0);
      const totViews = list.reduce((a, c) => a + (Number(c.views) || 0), 0);
      return `<div class="platform-group"><h2 style="margin:0">${esc(p.icon)} ${esc(p.name)}</h2><span class="small">${list.length} account(s) · ${totAud.toLocaleString()} ${esc(p.audienceLabel.toLowerCase())} · ${totViews.toLocaleString()} views</span></div>
      <div class="grid">${list.map((c) => `
      <div class="card ${c.status === 'Blocked' ? 'blocked' : ''}" data-ch="${c.id}">
        <h3>${esc(c.name)}<span class="badge ${esc(c.status)}">${esc(c.status)}</span></h3>
        <div class="meta">${esc(platformOf(c.platform || 'youtube').icon)} ${esc(platformOf(c.platform || 'youtube').name)}</div>
        <div class="handle">${esc(c.handle)} · ${esc(c.niche)}</div>
        <div class="nums">
          <div><b>${c.subs}</b><span>${esc(platformOf(c.platform || 'youtube').audienceLabel)}</span></div>
          <div><b>${Number(c.views).toLocaleString()}</b><span>Total views</span></div>
          <div><b>${c.videos}</b><span>Videos</span></div>
        </div>
        <div class="meta">Public time: <b>${esc(c.publicTime)}</b></div>
        <p class="note">${esc(c.note)}</p>
        <div class="row">
          <div><label>${esc(platformOf(c.platform || 'youtube').audienceLabel)}</label><input type="number" class="f-subs" value="${c.subs}"></div>
          <div><label>Total views</label><input type="number" class="f-views" value="${c.views}"></div>
          <div><label>Videos</label><input type="number" class="f-videos" value="${c.videos}"></div>
        </div>
        <label>Status</label>
        <select class="f-status">${['Active', 'Paused', 'Blocked'].map((s) => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <label>Note</label><textarea class="f-note">${esc(c.note)}</textarea>
        <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" class="f-shorts-banned" ${c.shortsBanned ? 'checked' : ''} style="width:auto"> Shorts banned on this account (planner blocks YouTube Shorts here)</label>
        <div class="row" style="margin-top:12px">
          <button class="btn save-ch" title="Save these numbers, status and note for this account only">Save</button>
          <button class="ghost backup-ch" title="Export a backup of ONLY this account (queue, verdicts, notes — never keys)">Backup</button>
          <button class="ghost archive-ch" title="Detach/archive this account. History is kept, nothing is deleted.">Archive</button>
        </div>
        <div class="tokenrow">
          <label>${esc(platformOf(c.platform || 'youtube').name)} token for THIS account (official API, never a password)</label>
          <div class="keystate">${S.keys.accountKeys && S.keys.accountKeys[c.id] && S.keys.accountKeys[c.id].hasKey ? `<span class="ok">Token saved:</span> ${esc(S.keys.accountKeys[c.id].masked)}` : '<span class="warn">No token saved for this account.</span>'}</div>
          <input type="password" class="f-token" placeholder="Paste this account token — encrypted locally" autocomplete="off">
          <div class="row" style="margin-top:10px">
            <button class="ghost save-token" title="Save this account token encrypted on this computer">Save token</button>
            <button class="ghost test-token" title="Test this account token against the official API">Test</button>
            ${S.keys.accountKeys && S.keys.accountKeys[c.id] && S.keys.accountKeys[c.id].hasKey ? '<button class="danger remove-token" title="Delete this account token">Remove</button>' : ''}
          </div>
        </div>
      </div>`).join('')}</div>`;
    }).join('')}
    ${S.data.channels.some((c) => c.archived) ? `<h2>Archived accounts</h2><div class="grid">${S.data.channels.filter((c) => c.archived).map((c) => `<div class="card archived" data-ch="${c.id}"><h3>${esc(c.name)}</h3><div class="handle">${esc(platformOf(c.platform || 'youtube').name)} · ${esc(c.handle)} · history kept, nothing deleted</div><div style="margin-top:12px"><button class="ghost unarchive-ch" title="Bring this account back into the switcher">Unarchive</button></div></div>`).join('')}</div>` : ''}
    <h2>Attach an account</h2>
    <div class="card">
      <p class="note">A new channel only earns its place after the niche scores well on the Niche Research board and 2-3 test videos have a written pass bar. Adding it here does not create it on YouTube — you create channels yourself in YouTube Studio.</p>
      <div class="row">
        <div><label>Platform</label><select id="nc-platform" title="Which platform this account lives on">${platforms().map((p) => `<option value="${p.id}">${esc(p.icon)} ${esc(p.name)}</option>`).join('')}</select></div>
        <div><label>Channel / account name</label><input id="nc-name" placeholder="e.g. New Channel"></div>
        <div><label>Handle</label><input id="nc-handle" placeholder="@Handle"></div>
        <div><label>Niche</label><input id="nc-niche" placeholder="What is it about?"></div>
        <div><label>Public time</label><input id="nc-time" placeholder="e.g. 21:00 daily"></div>
      </div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="nc-shorts-banned" style="width:auto"> Shorts banned on this account</label>
      <div style="margin-top:14px"><button class="btn" id="nc-add">Add channel</button></div>
    </div>`;
  el.querySelectorAll('.save-ch').forEach((btn) => {
    btn.onclick = async () => {
      const card = btn.closest('[data-ch]');
      const c = S.data.channels.find((x) => x.id === card.dataset.ch);
      c.subs = Number($('.f-subs', card).value) || 0;
      c.views = Number($('.f-views', card).value) || 0;
      c.videos = Number($('.f-videos', card).value) || 0;
      c.status = $('.f-status', card).value;
      c.note = $('.f-note', card).value;
      c.shortsBanned = !!($('.f-shorts-banned', card) && $('.f-shorts-banned', card).checked);
      await persist();
      addLog({ time: new Date().toISOString(), level: 'ok', message: `${c.name}: numbers saved (${c.subs} subs, ${c.views} views, ${c.videos} videos, ${c.status}).` });
      toast(`${c.name} saved — ${c.subs} subs, ${Number(c.views).toLocaleString()} views.`);
      renderDashboard();
    };
  });
  el.querySelectorAll('[data-ch]').forEach((card) => {
    const c = S.data.channels.find((x) => x.id === card.dataset.ch);
    if (!c) return;
    const providerId = { youtube: 'youtube', facebook: 'meta', instagram: 'meta', x: 'x', tiktok: 'tiktok' }[c.platform || 'youtube'];
    const arch = $('.archive-ch', card);
    if (arch) arch.onclick = async () => {
      if (!await confirmDialog('Archive this account?', `"${c.name}" will leave the switcher and overview. Its queue, numbers and verdicts are kept — nothing is deleted, and you can unarchive any time.`, 'Archive account')) return;
      c.archived = true;
      if (activeAccountId() === c.id) S.data.settings.activeAccountId = 'all';
      await persist(); refreshSwitcher(); toast(`Archived: ${c.name} (history kept).`, 'warn'); renderDashboard();
    };
    const un = $('.unarchive-ch', card);
    if (un) un.onclick = async () => { c.archived = false; await persist(); refreshSwitcher(); toast(`Back in the workspace: ${c.name}`); renderDashboard(); };
    const bk = $('.backup-ch', card);
    if (bk) bk.onclick = async () => { const r = await window.ccr.exportAccountBackup(c.id); if (r && r.ok) toast(`Backup saved for ${c.name} only.`); };
    const st = $('.save-token', card);
    if (st) st.onclick = async () => {
      const token = $('.f-token', card).value;
      if (!token.trim()) { toast('Paste the token first.', 'error'); return; }
      const r = await window.ccr.setKey(providerId, token, undefined, c.id);
      S.keys = r.keys; toast(`Token saved for ${c.name}. Press Test to prove it.`); renderDashboard();
    };
    const tt = $('.test-token', card);
    if (tt) tt.onclick = async () => {
      const r = await window.ccr.testKey(providerId, c.id);
      toast(r && r.ok ? `${c.name} token works.` : 'Token test failed — see Process Log.', r && r.ok ? 'ok' : 'error');
    };
    const rt = $('.remove-token', card);
    if (rt) rt.onclick = async () => {
      if (!await confirmDialog('Remove this account token?', `The token for "${c.name}" will be deleted from this computer. The account itself is untouched.`, 'Remove token')) return;
      const r = await window.ccr.removeKey(providerId, c.id); S.keys = r.keys; toast('Token removed.', 'warn'); renderDashboard();
    };
  });
  $('#nc-add').onclick = async () => {
    const name = $('#nc-name').value.trim();
    if (!name) { addLog({ time: new Date().toISOString(), level: 'error', message: 'Add channel: type a channel name first.' }); return; }
    S.data.channels.push({ id: uid(), platform: $('#nc-platform').value, name, handle: $('#nc-handle').value.trim(), niche: $('#nc-niche').value.trim(), status: 'Paused', videos: 0, views: 0, subs: 0, publicTime: $('#nc-time').value.trim() || '21:00 daily', shortsBanned: !!($('#nc-shorts-banned') && $('#nc-shorts-banned').checked), note: 'New channel — starts Paused until niche test passes.' });
    await persist();
    addLog({ time: new Date().toISOString(), level: 'ok', message: `Channel added: ${name} (Paused until its niche test passes).` });
    toast(`Account attached: ${name} (Paused until its niche test passes).`);
    refreshSwitcher();
    renderDashboard();
  };
}

// ---------- Accounts ----------
function renderAccounts() {
  const el = $('#screen-accounts');
  const enc = S.keys.encryptionAvailable
    ? '<span class="ok">Keys are encrypted with your Windows account (Electron safeStorage) and stored only on this computer.</span>'
    : '<span class="warn">Warning: OS encryption is unavailable, so keys are stored in a local file in the app data folder. Keep this computer private.</span>';
  el.innerHTML = `<h1>Accounts — your own API keys</h1>
    <p class="sub">One slot per provider, for your OWN real account — AI services plus platform tokens (Meta for Facebook/Instagram, X, TikTok). Tokens are labeled, encrypted locally, and sent only to that platform official API. Passwords are never stored. A key is only ever sent to that provider's official endpoint, and only when you press Test or Run. ${enc}</p>
    <div class="grid">
      <div class="card">
        <h3>Muse (via Muse app)</h3>
        <p class="note">Muse does not give you a personal API key to paste here — Muse already works for you inside the Muse app, where it builds videos, uploads and reports numbers. This desktop tool is for the services you hold keys for yourself. Nothing to add here, and never paste a Muse password anywhere.</p>
      </div>
      ${S.providers.map((p) => {
        const st = S.keys.providers[p.id] || {};
        const meta = S.data.accounts[p.id] || {};
        const last = meta.lastTest ? `<div class="keystate ${meta.lastTest.ok ? 'ok' : 'bad'}">Last test: ${meta.lastTest.ok ? 'Connected' : 'Failed — ' + esc(meta.lastTest.detail)} (${new Date(meta.lastTest.at).toLocaleString()})</div>` : '';
        return `<div class="card" data-prov="${p.id}">
          <h3>${esc(p.name)}</h3>
          <p class="note">${esc(p.keyHint)}</p>
          <p class="small">Get your key: <a data-url="${esc(p.keyUrl)}">${esc(p.keyUrl)}</a></p>
          <div class="keystate">${st.hasKey ? `<span class="ok">Key saved:</span> ${esc(st.masked)}` : '<span class="warn">No key saved yet.</span>'}</div>
          ${last}
          <label>${st.hasKey ? 'Replace key' : 'Paste your API key'}</label>
          <input type="password" class="f-key" placeholder="Paste key here — it stays on this computer" autocomplete="off">
          ${p.kind === 'llm' ? `<label>Model</label><input class="f-model" value="${esc(meta.model || p.defaultModel)}">` : ''}
          <div class="row" style="margin-top:14px">
            <button class="btn save-key" title="Save this key encrypted on this computer only">Save</button>
            <button class="ghost test-key" title="Make one lightweight call to the provider official endpoint to check the key">Test connection</button>
            ${st.hasKey ? '<button class="danger remove-key" title="Delete this key from this computer">Remove key</button>' : ''}
          </div>
        </div>`;
      }).join('')}
    </div>`;
  el.querySelectorAll('a[data-url]').forEach((a) => { a.onclick = () => window.ccr.openExternal(a.dataset.url); });
  el.querySelectorAll('[data-prov]').forEach((card) => {
    const pid = card.dataset.prov;
    $('.save-key', card).onclick = async () => {
      const key = $('.f-key', card).value;
      const modelEl = $('.f-model', card);
      if (!key.trim() && !modelEl) { addLog({ time: new Date().toISOString(), level: 'error', message: 'Paste a key first, then Save.' }); return; }
      const r = await window.ccr.setKey(pid, key, modelEl ? modelEl.value.trim() : undefined);
      S.keys = r.keys;
      toast('Saved. Now press Test connection to prove the key works.');
      updateStatusBar();
      renderAccounts();
    };
    $('.test-key', card).onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = 'Testing…';
      const tr = await window.ccr.testKey(pid);
      toast(tr && tr.ok ? 'Connection OK — your key works.' : 'Test failed — see the Process Log for the exact reason.', tr && tr.ok ? 'ok' : 'error');
      await refreshKeys();
      const st = await window.ccr.getState(); S.data = st.data;
      renderAccounts();
    };
    const rm = $('.remove-key', card);
    if (rm) rm.onclick = async () => {
      if (!await confirmDialog('Remove this API key?', 'The key will be deleted from this computer. Your account at the provider is not touched — you can paste the key again any time.', 'Remove key')) return;
      const r = await window.ccr.removeKey(pid); S.keys = r.keys;
      toast('API key removed from this computer.', 'warn');
      updateStatusBar();
      renderAccounts();
    };
  });
}

// ---------- Queue ----------
function renderQueue() {
  const el = $('#screen-queue');
  el.innerHTML = `<h1>${esc(t('queue'))}</h1><p class="sub">${esc(t('queueSub'))}</p>
    <p class="sub">Every video moves through the same stages: ${STAGES.join(' → ')}. Move an item only when that stage is truly done and checked.</p>
    ${inWorkspace(S.data.queue).length ? '' : '<div class="empty"><b>The queue is empty.</b><br>Add your first video below — give it a channel, a title and the stage it is really at.</div>'}
    <table><thead><tr><th>Platform</th><th>Channel</th><th>Video</th><th>Stage</th><th>Quality (never buried)</th><th>Due</th><th>Note</th><th>Move</th></tr></thead>
    <tbody>${inWorkspace(S.data.queue).map((q) => `<tr data-q="${q.id}">
      <td>${esc(platformOf(q.platform || 'youtube').icon)} ${esc(platformOf(q.platform || 'youtube').name)}</td>
      <td>${esc(channelName(q.channelId))}</td><td>${esc(q.title)}</td>
      <td><span class="stage">${esc(q.stage)}</span></td>
      <td class="small">Master: <b>${esc(q.masterRes || '1920×1080/30fps')}</b><br>Upload: <b>${esc(q.uploadRes || 'not stated yet')}</b>${q.fileSize ? `<br>Size: <b>${esc(q.fileSize)}</b>` : ''}<br>
      <span class="${qaOf(q).complete ? 'ok' : 'warn'}">QA ${qaOf(q).done}/${qaOf(q).total}${qaOf(q).complete ? ' ✔' : ''}</span>
      <details><summary style="cursor:pointer">QA checklist + quality fields</summary>
        ${QA_ITEMS().map((c) => `<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0"><input type="checkbox" class="qa-check" data-qa="${c.key}" ${q.qa && q.qa[c.key] ? 'checked' : ''} style="width:auto;margin-top:3px"> ${esc(c.label)}</label>`).join('')}
        <label>Master resolution</label><input class="q-master" value="${esc(q.masterRes || '1920×1080/30fps')}">
        <label>Upload resolution (plainly, e.g. 1080p / 720p + why)</label><input class="q-upload" value="${esc(q.uploadRes || '')}" placeholder="1080p upload copy">
        <label>File size</label><input class="q-size" value="${esc(q.fileSize || '')}" placeholder="e.g. 486 MB master / 118 MB upload">
        <button class="ghost save-quality" title="Save quality fields for this video" style="margin-top:10px">Save quality</button>
      </details></td>
      <td>${esc(q.due || '')}</td><td class="small">${esc(q.note || '')}</td>
      <td><div class="row" style="flex-wrap:nowrap">
        <button class="ghost back" title="Move one stage back">◀</button><button class="ghost fwd" title="Move one stage forward — only when the stage is truly done">▶</button><button class="danger del" title="Remove from queue">✕</button>
      </div></td></tr>`).join('') || '<tr><td colspan="8">Queue is empty. Add the first video below.</td></tr>'}
    </tbody></table>
    <h2>Add a video to the queue</h2>
    <div class="card"><div class="row">
      <div><label>Platform</label><select id="nq-platform">${platforms().map((p) => `<option value="${p.id}">${esc(p.icon)} ${esc(p.name)}</option>`).join('')}</select></div>
      <div><label>Channel / account</label><select id="nq-ch">${S.data.channels.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
      <div style="flex:2"><label>Video title / topic</label><input id="nq-title" placeholder="e.g. #61 Healthy Eyes — champion food + number"></div>
      <div><label>Stage</label><select id="nq-stage">${STAGES.map((s) => `<option>${s}</option>`).join('')}</select></div>
      <div><label>Due</label><input id="nq-due" placeholder="e.g. Friday 21:00"></div>
    </div>
    <label>Note</label><input id="nq-note" placeholder="Anything to remember">
    <div style="margin-top:14px"><button class="btn" id="nq-add">Add to queue</button></div></div>
    <h2>Cross-post planner</h2>
    <p class="sub">One content idea, planned per platform. Long video stays on YouTube; Reels/TikTok clips live on separate clip accounts. <b>Shorts are blocked on any account where you ban them</b> (tick it on the account card) — the planner refuses that combination.</p>
    ${(S.data.crossPosts || []).length ? `<table><thead><tr><th>Idea</th><th>Platform</th><th>Account</th><th>Format</th><th>Status</th><th>Note</th><th></th></tr></thead>
    <tbody>${S.data.crossPosts.map((cp) => `<tr data-cp="${cp.id}">
      <td>${esc(cp.idea)}</td>
      <td>${esc(platformOf(cp.platform).icon)} ${esc(platformOf(cp.platform).name)}</td>
      <td>${cp.channelId ? esc(channelName(cp.channelId)) : '<span class="warn">account not added yet</span>'}</td>
      <td><span class="stage">${esc(cp.format)}</span>${crossPostWarning(cp.platform, cp.format, cp.channelId) ? `<div class="bad small">${esc(crossPostWarning(cp.platform, cp.format, cp.channelId))}</div>` : ''}</td>
      <td><select class="cp-status" title="Planned post status">${['Planned', 'Draft', 'Ready', 'Posted', 'Skipped'].map((x) => `<option ${x === cp.status ? 'selected' : ''}>${x}</option>`).join('')}</select></td>
      <td class="small">${esc(cp.note || '')}</td>
      <td><button class="danger del-cp" title="Remove this planned post">✕</button></td></tr>`).join('')}
    </tbody></table>` : '<div class="empty"><b>No cross-posts planned yet.</b><br>Take one strong long video and plan its Facebook post, Reel and TikTok clip below — each on its own account.</div>'}
    <div class="card" style="margin-top:16px"><div class="row">
      <div style="flex:2"><label>Content idea</label><input id="cp-idea" placeholder="e.g. New video idea — hook + number"></div>
      <div><label>Platform</label><select id="cp-platform">${platforms().map((p) => `<option value="${p.id}">${esc(p.icon)} ${esc(p.name)}</option>`).join('')}</select></div>
      <div><label>Copy into accounts (each gets its own separate queue item)</label>
      <div class="scorechips">${visibleAccounts().map((c) => `<label style="display:inline-flex;gap:6px;align-items:center;margin:0"><input type="checkbox" class="cp-account" value="${c.id}" style="width:auto"> ${esc(platformOf(c.platform || 'youtube').icon)} ${esc(c.name)}</label>`).join('') || '<span class="small">No accounts attached yet.</span>'}</div></div>
      <div><label>Format</label><select id="cp-format">${['Long video', 'Reel', 'Short-form clip', 'Short (YouTube)', 'Post', 'Post / thread', 'Community post', 'Story'].map((f) => `<option>${f}</option>`).join('')}</select></div>
    </div>
    <label>Note</label><input id="cp-note" placeholder="Hook, caption angle, link target…">
    <div style="margin-top:14px"><button class="btn" id="cp-add" title="Add this planned post to the cross-post planner">Plan this post</button></div></div>`;
  el.querySelectorAll('[data-q]').forEach((row) => {
    const q = S.data.queue.find((x) => x.id === row.dataset.q);
    row.querySelectorAll('.qa-check').forEach((box) => {
      box.onchange = async () => { q.qa = q.qa || {}; q.qa[box.dataset.qa] = box.checked; await persist(); renderQueue(); };
    });
    const sq = $('.save-quality', row);
    if (sq) sq.onclick = async () => {
      q.masterRes = $('.q-master', row).value.trim();
      q.uploadRes = $('.q-upload', row).value.trim();
      q.fileSize = $('.q-size', row).value.trim();
      await persist(); toast(`Quality saved: master ${q.masterRes}, upload ${q.uploadRes || 'not stated'}.`); renderQueue();
    };
    const move = async (dir) => {
      const i = STAGES.indexOf(q.stage);
      const next = STAGES[Math.min(STAGES.length - 1, Math.max(0, i + dir))];
      if (next !== q.stage && STAGES.indexOf(next) >= STAGES.indexOf('Upload') && !qaOf(q).complete) {
        const missing = qaOf(q).missing.join('; ');
        const reason = await overrideDialog(q, missing);
        if (!reason) {
          toast(`Quality Gate blocked Upload: QA ${qaOf(q).done}/${qaOf(q).total} incomplete.`, 'error');
          addLog({ time: new Date().toISOString(), level: 'error', message: `Quality Gate BLOCKED "${q.title}" → ${next}. Missing: ${missing}` });
          return;
        }
        q.qaOverride = { reason, at: new Date().toISOString(), missing };
        addLog({ time: new Date().toISOString(), level: 'warn', message: `Quality Gate OVERRIDE for "${q.title}" → ${next}. Reason typed: "${reason}". Missing was: ${missing}` });
        toast('Override logged with your reason. Quality debt stays visible.', 'warn');
      }
      if (next !== q.stage) {
        addLog({ time: new Date().toISOString(), level: 'info', message: `Queue: "${q.title}" moved ${q.stage} → ${next}.` });
        q.stage = next; await persist(); renderQueue();
      }
    };
    $('.back', row).onclick = () => move(-1);
    $('.fwd', row).onclick = () => move(1);
    $('.del', row).onclick = async () => {
      if (!await confirmDialog('Remove from queue?', `"${q.title}" will be removed from the queue board. No video or file is deleted.`, 'Remove')) return;
      S.data.queue = S.data.queue.filter((x) => x.id !== q.id); await persist();
      toast('Removed from queue.', 'warn'); renderQueue();
    };
  });
  $('#nq-add').onclick = async () => {
    const title = $('#nq-title').value.trim();
    if (!title) { addLog({ time: new Date().toISOString(), level: 'error', message: 'Queue: type a video title/topic first.' }); return; }
    S.data.queue.push({ id: uid(), platform: $('#nq-platform').value, channelId: $('#nq-ch').value, title, stage: $('#nq-stage').value, due: $('#nq-due').value.trim(), note: $('#nq-note').value.trim() });
    await persist();
    addLog({ time: new Date().toISOString(), level: 'ok', message: `Queue: added "${title}".` });
    toast(`Added to queue: ${title}`);
    renderQueue();
  };
  el.querySelectorAll('[data-cp]').forEach((row) => {
    const cp = S.data.crossPosts.find((x) => x.id === row.dataset.cp);
    $('.cp-status', row).onchange = async (e) => { cp.status = e.target.value; await persist(); toast(`Cross-post ${cp.status}: ${platformOf(cp.platform).name} ${cp.format}`); };
    $('.del-cp', row).onclick = async () => {
      if (!await confirmDialog('Remove planned post?', `"${cp.idea}" on ${platformOf(cp.platform).name} will be removed from the planner.`, 'Remove')) return;
      S.data.crossPosts = S.data.crossPosts.filter((x) => x.id !== cp.id); await persist(); toast('Planned post removed.', 'warn'); renderQueue();
    };
  });
  const cpAdd = $('#cp-add');
  if (cpAdd) cpAdd.onclick = async () => {
    const idea = $('#cp-idea').value.trim();
    if (!idea) { toast('Type the content idea first.', 'error'); return; }
    const format = $('#cp-format').value;
    const selected = [...el.querySelectorAll('.cp-account:checked')].map((x) => x.value);
    S.data.crossPosts = S.data.crossPosts || [];
    if (!selected.length) {
      const platform = $('#cp-platform').value;
      const warn = crossPostWarning(platform, format, '');
      S.data.crossPosts.push({ id: uid(), idea, platform, channelId: '', format, status: 'Planned', note: $('#cp-note').value.trim() });
      await persist();
      toast(warn || `Planned (no account yet): ${platformOf(platform).name} ${format}`, warn ? 'warn' : 'ok');
      renderQueue();
      return;
    }
    let made = 0; const blocked = [];
    for (const accountId of selected) {
      const account = S.data.channels.find((c) => c.id === accountId);
      if (!account) continue;
      const platform = account.platform || 'youtube';
      const warn = crossPostWarning(platform, format, accountId);
      if (warn.startsWith('BLOCKED')) { blocked.push(`${account.name}: ${warn}`); continue; }
      const qid = uid();
      S.data.queue.push({ id: qid, platform, channelId: accountId, title: idea, stage: 'Research', due: account.publicTime || '', note: [`Format: ${format}.`, $('#cp-note').value.trim(), warn].filter(Boolean).join(' ') });
      S.data.crossPosts.push({ id: uid(), idea, platform, channelId: accountId, format, status: 'Planned', note: $('#cp-note').value.trim(), queueItemId: qid });
      made++;
    }
    await persist();
    blocked.forEach((b) => addLog({ time: new Date().toISOString(), level: 'error', message: b }));
    toast(made ? `Copied into ${made} account queue(s) as separate items.${blocked.length ? ' Blocked: ' + blocked.length + ' (see log).' : ''}` : 'Nothing copied — blocked by your Shorts rule (see log).', made ? 'ok' : 'error');
    renderQueue();
  };
}

// ---------- Automation ----------
function renderAutomation() {
  const el = $('#screen-automation');
  el.innerHTML = `<h1>Automation runner</h1>
    <p class="sub">Pick a queue item (or type a topic), a task and a provider. The app calls that provider's official API with your own key, shows every step in the Process Log below, and saves the output file into your work folder. No key = nothing runs, and the log tells you exactly what is missing.</p>
    <div class="card">
      <div class="row">
        <div style="flex:2"><label>Queue item</label><select id="au-item">
          <option value="">— type a topic instead —</option>
          ${inWorkspace(S.data.queue).map((q) => `<option value="${q.id}">${esc(channelName(q.channelId))}: ${esc(q.title)}</option>`).join('')}
        </select></div>
        <div style="flex:2"><label>Or topic / title</label><input id="au-topic" placeholder="e.g. Senior eye health foods niche"></div>
      </div>
      <div class="row">
        <div><label>Task</label><select id="au-task">${S.tasks.map((t) => `<option value="${t.id}">${esc(t.label)} (needs ${t.needs.join(' / ')})</option>`).join('')}</select></div>
        <div><label>Provider</label><select id="au-provider">${S.providers.map((p) => {
          const has = S.keys.providers[p.id] && S.keys.providers[p.id].hasKey;
          return `<option value="${p.id}">${esc(p.name)} — ${has ? 'key saved' : 'NO KEY'}</option>`;
        }).join('')}</select></div>
      </div>
      <div class="meta">Work folder: <b>${esc(S.data.settings.workFolder || 'not chosen yet — outputs go to the app data folder. Pick one in Settings.')}</b></div>
      <div style="margin-top:16px"><button class="btn" id="au-run" title="Run one official API call with your own key; every step appears in the Process Log">▶ Run</button>
      <button class="ghost" id="au-open">Open work folder</button></div>
      <p class="small" style="margin-top:12px">Honest limits: this runs one official API call per press, on your own account and its normal limits. It does not farm accounts, rotate proxies or bypass rate limits — that is what gets channels and accounts banned. AI output is always a draft: check every fact before anything is uploaded.</p>
    </div>`;
  $('#au-open').onclick = () => window.ccr.openFolder();
  $('#au-run').onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = 'Running… watch the Process Log';
    const taskLabel = $('#au-task').selectedOptions[0].textContent.split(' (needs')[0];
    const r = await window.ccr.runAutomation({
      queueItemId: $('#au-item').value,
      customTitle: $('#au-topic').value,
      taskId: $('#au-task').value,
      providerId: $('#au-provider').value
    });
    S.data.settings.lastAutomation = `${taskLabel} — ${r && r.ok ? 'saved ' + r.file : 'did not complete (see Process Log)'} · ${new Date().toLocaleString()}`;
    await persist();
    toast(r && r.ok ? 'Automation finished — output saved to your work folder.' : 'Automation did not complete — the Process Log says exactly why.', r && r.ok ? 'ok' : 'error');
    e.target.disabled = false; e.target.textContent = '▶ Run';
  };
}

// ---------- Niches ----------
function renderNiches() {
  const el = $('#screen-niches');
  const sorted = [...S.data.niches].sort((a, b) => b.total - a.total);
  el.innerHTML = `<h1>${esc(t('niches'))}</h1><p class="sub">${esc(t('nichesSub'))}</p>
    <p class="sub">Score every idea before a channel exists. 19+/25 with policy safety 3+ = TEST with 2-3 videos and a written pass bar. Safety 2 caps the verdict at HOLD; safety 1 = REJECT, whatever the total says. Scores are evidence-based estimates, never guarantees.</p>
    <div class="card">
      <label>Niche idea</label><input id="ni-name" placeholder="e.g. Senior home-safety fixes, explained simply">
      <label>Notes / competitor proof</label><textarea id="ni-notes" placeholder="Which channels already get views here? View counts, dates, what the evidence actually shows — and what it does not."></textarea>
      <label>Sources (one link per line)</label><textarea id="ni-sources" placeholder="https://…" style="min-height:44px"></textarea>
      <div class="scoregrid">${CRITERIA.map(([k, label, hint]) => `
        <div><label>${label} (1-5)</label>
        <select id="ni-${k}" title="${hint}">${[1, 2, 3, 4, 5].map((n) => `<option ${n === 3 ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <div class="small">${hint}</div></div>`).join('')}
      </div>
      <label>Platform fit — where does this niche belong?</label>
      <div class="scorechips">${platforms().map((p) => `<label style="display:inline-flex;gap:6px;align-items:center;margin:0"><input type="checkbox" class="ni-fit" value="${p.id}" ${p.id === 'youtube' ? 'checked' : ''} style="width:auto"> ${esc(p.icon)} ${esc(p.name)}</label>`).join('')}</div>
      <div style="margin-top:16px"><button class="btn" id="ni-add" title="Score this niche out of 25 and save it to the board">Score + save niche</button></div>
    </div>
    <h2>Scored niches (${sorted.length})</h2>
    ${sorted.length ? `<div class="grid">${sorted.map((n) => `
      <div class="card" data-n="${n.id}">
        <div class="niche-head">
          <span class="niche-total">${n.total}<span class="small">/25</span></span>
          <span class="rec-${n.recommendation}">${n.recommendation === 'TEST' ? 'TEST IT' : n.recommendation}</span>
          ${n.statusLabel ? `<span class="stage">${esc(n.statusLabel)}</span>` : ''}
        </div>
        <h3 style="margin-top:8px">${esc(n.name)}</h3>
        <div class="scorechips">${CRITERIA.map(([k, label]) => `<span>${label} <b>${n.scores[k]}</b></span>`).join('')}</div>
        <div class="scorechips">${(n.platformFit || ['youtube']).map((pid) => `<span title="Platform fit">${esc(platformOf(pid).icon)} ${esc(platformOf(pid).name)}</span>`).join('')}</div>
        <p class="note">${esc(n.notes || 'No evidence notes yet — add competitor proof before trusting this score.')}</p>
        ${(n.sources && n.sources.length) ? `<div class="sources">Sources:<br>${n.sources.map((u) => `<a data-url="${esc(u)}">${esc(u)}</a>`).join('<br>')}</div>` : ''}
        <div class="row" style="margin-top:14px;align-items:center">
          <span class="small">${n.at ? 'Scored ' + esc(String(n.at).slice(0, 10)) : ''}</span>
          <button class="danger del-n" title="Delete this niche from the board" style="margin-left:auto">Delete</button>
        </div>
      </div>`).join('')}</div>`
    : '<div class="empty"><b>No niches scored yet.</b><br>Score your first idea above. A niche earns a channel only after a TEST score, a deep-check of real competitors, and a written pass bar.</div>'}
    <h2>Before any new channel — the checklist</h2>
    <div class="card"><ul class="checklist">${CHECKLIST.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>`;
  el.querySelectorAll('a[data-url]').forEach((a) => { a.onclick = () => window.ccr.openExternal(a.dataset.url); });
  $('#ni-add').onclick = async () => {
    const name = $('#ni-name').value.trim();
    if (!name) { toast('Type the niche idea first.', 'error'); addLog({ time: new Date().toISOString(), level: 'error', message: 'Niche: type the niche idea first.' }); return; }
    const raw = {}; for (const [k] of CRITERIA) raw[k] = $('#ni-' + k).value;
    const { scores, total, recommendation } = scoreNiche(raw);
    const sources = $('#ni-sources').value.split('\n').map((x) => x.trim()).filter((x) => /^https:\/\//.test(x));
    const platformFit = [...el.querySelectorAll('.ni-fit:checked')].map((x) => x.value);
    S.data.niches.unshift({ id: uid(), name, platformFit: platformFit.length ? platformFit : ['youtube'], notes: $('#ni-notes').value.trim(), sources, scores, total, recommendation, at: new Date().toISOString() });
    await persist();
    addLog({ time: new Date().toISOString(), level: recommendation === 'TEST' ? 'ok' : recommendation === 'HOLD' ? 'warn' : 'error', message: `Niche scored: "${name}" = ${total}/25 → ${recommendation}.` });
    toast(`Niche scored: ${total}/25 → ${recommendation}`, recommendation === 'TEST' ? 'ok' : recommendation === 'HOLD' ? 'warn' : 'error');
    renderNiches();
  };
  el.querySelectorAll('[data-n]').forEach((card) => {
    $('.del-n', card).onclick = async () => {
      const n = S.data.niches.find((x) => x.id === card.dataset.n);
      if (!await confirmDialog('Delete this niche?', `"${n ? n.name : 'This niche'}" and its evidence notes will be removed from the board.`, 'Delete niche')) return;
      S.data.niches = S.data.niches.filter((x) => x.id !== card.dataset.n);
      await persist(); toast('Niche deleted.', 'warn'); renderNiches();
    };
  });
}

// ---------- Verdicts ----------
function renderVerdicts() {
  const el = $('#screen-verdicts');
  el.innerHTML = `<h1>48-hour Verdicts</h1>
    <p class="sub">Delivery is not success. A video passes or fails on its numbers 48 hours after going public, against the bar written before upload. Plain words, no comfort padding.</p>
    ${inWorkspace(S.data.verdicts).length ? '' : '<div class="empty"><b>No verdicts recorded yet.</b><br>48 hours after a video goes public, record its real views and a plain PASS or FAIL below.</div>'}
    <table><thead><tr><th>Platform</th><th>Channel</th><th>Video</th><th>Verdict date</th><th>Views (48h)</th><th>Verdict</th><th>Note</th><th></th></tr></thead>
    <tbody>${inWorkspace(S.data.verdicts).map((v) => `<tr data-v="${v.id}">
      <td>${esc(platformOf(v.platform || 'youtube').icon)} ${esc(platformOf(v.platform || 'youtube').name)}</td>
      <td>${esc(channelName(v.channelId))}</td><td>${esc(v.video)}</td><td>${esc(v.when)}</td>
      <td><b>${v.views48h}</b></td><td class="verdict-${v.verdict}">${v.verdict}</td><td class="small">${esc(v.note || '')}</td>
      <td><button class="danger del-v">✕</button></td></tr>`).join('') || '<tr><td colspan="8">No verdicts yet.</td></tr>'}
    </tbody></table>
    <h2>Record a verdict</h2>
    <div class="card"><div class="row">
      <div><label>Platform</label><select id="nv-platform">${platforms().map((p) => `<option value="${p.id}">${esc(p.icon)} ${esc(p.name)}</option>`).join('')}</select></div>
      <div><label>Channel / account</label><select id="nv-ch">${S.data.channels.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
      <div style="flex:2"><label>Video</label><input id="nv-video" placeholder="Video title"></div>
      <div><label>Date</label><input id="nv-when" placeholder="18 Dec 2026"></div>
      <div><label>Views at 48h</label><input id="nv-views" type="number" value="0"></div>
      <div><label>Verdict</label><select id="nv-verdict"><option>PASS</option><option>FAIL</option></select></div>
    </div>
    <label>Note — what did we learn?</label><input id="nv-note" placeholder="One honest line">
    <div style="margin-top:14px"><button class="btn" id="nv-add">Record verdict</button></div></div>`;
  el.querySelectorAll('[data-v]').forEach((row) => {
    $('.del-v', row).onclick = async () => {
      if (!await confirmDialog('Delete this verdict?', 'The 48h record will be removed. Honest records are how the channel learns — delete only mistakes.', 'Delete verdict')) return;
      S.data.verdicts = S.data.verdicts.filter((x) => x.id !== row.dataset.v); await persist();
      toast('Verdict deleted.', 'warn'); renderVerdicts();
    };
  });
  $('#nv-add').onclick = async () => {
    const video = $('#nv-video').value.trim();
    if (!video) { addLog({ time: new Date().toISOString(), level: 'error', message: 'Verdict: type the video name first.' }); return; }
    const v = { id: uid(), platform: $('#nv-platform').value, channelId: $('#nv-ch').value, video, when: $('#nv-when').value.trim(), views48h: Number($('#nv-views').value) || 0, verdict: $('#nv-verdict').value, note: $('#nv-note').value.trim() };
    S.data.verdicts.unshift(v);
    await persist();
    addLog({ time: new Date().toISOString(), level: v.verdict === 'PASS' ? 'ok' : 'error', message: `Verdict recorded: ${channelName(v.channelId)} "${video}" — ${v.views48h} views/48h → ${v.verdict}.` });
    toast(`Verdict recorded: ${v.views48h} views/48h → ${v.verdict}`, v.verdict === 'PASS' ? 'ok' : 'error');
    renderVerdicts();
  };
}

// ---------- Learn ----------
function renderLearn() {
  const el = $('#screen-learn');
  el.className = 'screen learn';
  el.innerHTML = `<h1>Learn — become the expert of your own tool</h1>
  <p class="sub">Read this once, then use the tool daily. Ten minutes a day with real numbers teaches more than any course.</p>
  <h2>What each screen does</h2>
  <ul>
    <li><b>Dashboard</b> — all your channels, real public numbers, status and public time. Update numbers from YouTube Studio; never guess impressions/CTR.</li>
    <li><b>Accounts</b> — one slot per service for your own API key. Save, then Test connection. Green means your key works. Keys are encrypted on this computer and only sent to that service itself.</li>
    <li><b>Queue</b> — every video's stage, Research to 48h Verdict. Move it forward only when the stage is truly finished and checked.</li>
    <li><b>Automation</b> — run one AI task (niche research, script draft, titles/thumbnails, SEO pack) through a provider you hold a key for. Watch the Process Log; the result is saved as a file in your work folder.</li>
    <li><b>Niche Research</b> — score ideas before building anything. TEST means 2-3 test videos with a pass bar written first.</li>
    <li><b>48h Verdicts</b> — pass/fail on real numbers, 48 hours after public. This board is where the truth lives.</li>
    <li><b>Settings</b> — your hard-drive work folder and backup export/import.</li>
    <li><b>About</b> — app version, what changed in each release, and the safety boundary.</li>
  </ul>
  <h2>Platforms — one tool, five homes</h2>
  <ul>${platforms().map((p) => `<li><b>${esc(p.icon)} ${esc(p.name)}</b> — formats: ${esc(p.formats.join(', '))}. ${esc(p.rules)}</li>`).join('')}</ul>
  <p>Accounts for every platform live on the Dashboard (Add channel/account, pick the platform). Other platforms start empty on purpose — add only accounts that really exist. Platform tokens (Meta, X, TikTok) go in Accounts, encrypted locally like API keys; passwords are never stored, anywhere, ever.</p>
  <h2>Keyboard shortcuts</h2>
  <ul>
    <li><b>Ctrl+1 … Ctrl+9</b> — jump between screens (Dashboard to About).</li>
    <li><b>Ctrl+L</b> — show or hide the Process Log.</li>
  </ul>
  <h2>How to get each API key (official pages only)</h2>
  <ul>${S.providers.map((p) => `<li><b>${esc(p.name)}</b> — <a data-url="${esc(p.keyUrl)}">${esc(p.keyUrl)}</a>. ${esc(p.keyHint)}</li>`).join('')}
  <li><b>Muse</b> — no key to paste. Muse works inside the Muse app; that is where builds, uploads and number reports happen.</li></ul>
  <h2>The daily routine</h2>
  <ul>
    <li><b>Morning:</b> numbers first. Check yesterday's videos, record any 48h verdict that is due, update Dashboard numbers.</li>
    <li><b>Then build:</b> move queue items forward; run automation tasks where a draft helps; check every AI fact yourself.</li>
    <li><b>Public time:</b> keep each account on its own fixed public time. Schedule early, verify the schedule in the platform, and post the pinned comment after it goes public.</li>
    <li><b>Weekly:</b> score 2-3 new niche ideas; kill what fails its test; double down only on what the numbers prove.</li>
  </ul>
  <h2>Rules that protect your channels</h2>
  <ul>
    <li>Your own real accounts only. No fake accounts, no proxy rotation, no cookie tricks, no bypassing rate limits — that is how accounts and channels get banned.</li>
    <li>Never share an API key or password with anyone, and never paste them into random websites. A key is like a bank card for that account.</li>
    <li>AI output is a draft. Check facts, claims and numbers before upload. Altered-content (AI) disclosure stays ON.</li>
    <li>One change at a time, judged on 48h numbers. Hope is not a strategy; the verdict board is.</li>
  </ul>`;
  el.querySelectorAll('a[data-url]').forEach((a) => { a.onclick = () => window.ccr.openExternal(a.dataset.url); });
}

// ---------- Settings ----------
function renderSettings() {
  const el = $('#screen-settings');
  el.innerHTML = `<h1>${esc(t('settings'))}</h1><p class="sub">${esc(t('settingsSub'))}</p>
    <p class="sub">Your hard drive, your data. Nothing leaves this computer except the API calls you start yourself.</p>
    <div class="card">
      <h3>${esc(t('language'))}</h3>
      <div class="lang-toggle"><button id="st-lang-ur" class="${lang() === 'ur' ? 'active' : ''}">Roman Urdu</button><button id="st-lang-en" class="${lang() === 'en' ? 'active' : ''}">English</button></div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:16px"><input type="checkbox" id="st-simple" ${simpleOn() ? 'checked' : ''} style="width:auto"> ${esc(t('simpleMode'))}</label>
      <div style="margin-top:14px"><button class="ghost" id="st-wizard">${esc(t('resumeSetup'))}</button></div>
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Work folder</h3>
      <p class="note">Automation outputs, downloads and upload staging go here. Pick a folder with plenty of space, for example <b>D:\\ChannelControlRoom</b>.</p>
      <div class="meta">Current: <b>${esc(S.data.settings.workFolder || 'not chosen yet')}</b></div>
      <div class="row" style="margin-top:14px">
        <button class="btn" id="st-choose">Choose folder…</button>
        <button class="ghost" id="st-open">Open folder</button>
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Backup</h3>
      <p class="note">Export saves channels, queue, niches and verdicts to one JSON file. API keys are never included — after importing on a new computer, paste your keys again in Accounts.</p>
      <div class="row" style="margin-top:10px">
        <button class="btn" id="st-export">Export backup</button>
        <button class="ghost" id="st-import">Import backup…</button>
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Updates — install once, update by version</h3>
      <p class="note">This app is installed once. New versions arrive as updates: the app checks on launch, downloads in the background (progress in the Process Log and status bar), and asks before restarting. Your channels, queue, verdicts and API keys are never touched by an update.</p>
      <div class="meta">Installed version: <b>v${esc(S.version || '1.2.0')}</b><br>
      <span class="${S.update && S.update.configured ? 'ok' : 'warn'}">${esc(S.update ? S.update.statusText : 'Update feed: not configured yet.')}</span></div>
      <label>Update feed URL (hosting folder with latest.yml + installer)</label>
      <input id="st-feed" value="${esc((S.update && S.update.feedUrl) || '')}" placeholder="${esc((S.update && S.update.placeholderFeedUrl) || 'https://updates.example.com/channel-control-room/')}">
      <p class="small">Update server: GitHub Releases (tabraizahmad52-cloud/Channel-Control-Room), public repo, no token in the app. Leave this URL as-is unless you move the update server.</p>
      <div class="row" style="margin-top:12px">
        <button class="btn" id="st-feed-save" title="Save the update feed URL on this computer">Save feed URL</button>
        <button class="ghost" id="st-check" title="Check the update feed now">Check for updates</button>
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Where data lives</h3>
      <p class="note">App data (channels, queue, niches, verdicts, encrypted keys) is stored in the Windows app-data folder for "Channel Control Room". Your work folder holds the output files you can see, copy and upload. Export a backup weekly and keep it with your masters.</p>
    </div>`;
  $('#st-lang-ur').onclick = () => setLanguage('ur');
  $('#st-lang-en').onclick = () => setLanguage('en');
  $('#st-simple').onchange = async (e) => { S.data.settings.simpleMode = e.target.checked; await persist(); applyLanguage(); toast(e.target.checked ? 'Simple Mode ON — asaan screen.' : 'Simple Mode OFF — saare options sidebar me.'); };
  $('#st-wizard').onclick = async () => { await setWizard({ ...wizardState(), skipped: false, done: false, step: 0 }); openWizard(); };
  $('#st-feed-save').onclick = async () => {
    const r = await window.ccr.setUpdateFeed($('#st-feed').value);
    S.update = r.update;
    toast(r.update.configured ? 'Update feed saved. Press Check for updates.' : 'Saved, but that is not a real feed URL yet — auto-update stays off.', r.update.configured ? 'ok' : 'warn');
    renderSettings();
  };
  $('#st-check').onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = 'Checking…';
    const r = await window.ccr.checkUpdates();
    if (r && r.reason === 'not-configured') toast('Update feed URL is not valid — check Settings.', 'warn');
    else if (r && !r.ok && r.reason !== 'busy') toast('Update check did not complete — see the Process Log.', 'error');
    e.target.disabled = false; e.target.textContent = 'Check for updates';
  };
  $('#st-choose').onclick = async () => {
    const r = await window.ccr.chooseFolder();
    if (r.ok) { S.data.settings.workFolder = r.folder; toast('Work folder set: ' + r.folder); updateStatusBar(); renderSettings(); }
  };
  $('#st-open').onclick = () => window.ccr.openFolder();
  $('#st-export').onclick = async () => { const r = await window.ccr.exportBackup(); if (r && r.ok) toast('Backup exported (API keys never included).'); };
  $('#st-import').onclick = async () => {
    if (!await confirmDialog('Import a backup?', 'Current channels, queue, niches and verdicts will be replaced by the backup file. API keys are not affected. Export a fresh backup first if you are unsure.', 'Choose backup file')) return;
    const r = await window.ccr.importBackup();
    if (r.ok) { S.data = r.data; toast('Backup imported.'); updateStatusBar(); renderSettings(); }
  };
}

// ---------- Quality Gate ----------
function renderQuality() {
  const el = $('#screen-quality');
  const standards = (S.qualityStandards && S.qualityStandards.length) ? S.qualityStandards : [];
  const items = inWorkspace(S.data.queue);
  el.innerHTML = `<h1>Quality Profile — locked standards</h1>
    <p class="sub">Quality must not differ: the same standards apply wherever the work happens — cloud backend or your PC. These are locked; a video that misses them does not pass the gate silently.</p>
    <div class="grid">${standards.map((x) => `<div class="card"><h3>${esc(x.label)}</h3><div class="niche-total" style="font-size:20px;color:var(--accent)">${esc(x.value)}</div><p class="note">${esc(x.detail)}</p></div>`).join('')}</div>
    <h2>QA gate status ${activeAccountId() === 'all' ? '(all accounts)' : '(' + esc(channelName(activeAccountId())) + ')'}</h2>
    ${items.length ? `<table><thead><tr><th>Video</th><th>Stage</th><th>Master</th><th>Upload resolution</th><th>Size</th><th>QA</th></tr></thead>
    <tbody>${items.map((q) => `<tr><td>${esc(q.title)}<div class="small">${esc(channelName(q.channelId))}</div></td>
      <td><span class="stage">${esc(q.stage)}</span></td><td>${esc(q.masterRes || '1920×1080/30fps')}</td>
      <td><b>${esc(q.uploadRes || 'not stated yet')}</b></td><td>${esc(q.fileSize || '—')}</td>
      <td class="${qaOf(q).complete ? 'ok' : 'warn'}"><b>${qaOf(q).done}/${qaOf(q).total}</b>${q.qaOverride ? `<div class="small">override: ${esc(q.qaOverride.reason)}</div>` : ''}</td></tr>`).join('')}
    </tbody></table>` : '<div class="empty"><b>No queue items in this workspace.</b><br>Add a video on the Queue screen; its master/upload resolution and QA checklist will show here.</div>'}
    <p class="sub" style="margin-top:16px">The gate: a queue item cannot move into <b>Upload</b> (or beyond) until its QA checklist is complete — resolution, sync, subtitles, thumbnail, metadata, AI disclosure. The only way past is a typed override reason, logged permanently in the Process Log and on the item.</p>`;
}

// ---------- About ----------
function renderAbout() {
  const el = $('#screen-about');
  const version = (S && S.version) || '1.2.0';
  el.innerHTML = `<h1>About Channel Control Room</h1>
    <p class="sub">Version <b>${esc(version)}</b> · Built for creators · Runs fully locally on this computer.</p>
    <div class="card">
      <h3>What this tool does</h3>
      <p class="note">One control room for your real channels and pages across platforms: honest public numbers, a stage-by-stage video queue, an automation runner that uses your own AI accounts through their official APIs with every step visible in the Process Log, evidence-scored niche research before any new channel exists, and a plain 48-hour pass/fail verdict board. Numbers first, hope last.</p>
      <h3 style="margin-top:18px">The boundary — read once</h3>
      <p class="note">Real accounts only, official API keys only, one slot per provider. This tool deliberately has <b>no</b> multi-account farming, <b>no</b> proxy rotation, <b>no</b> cookie extraction and <b>no</b> rate-limit bypass load-balancing. Those tricks get accounts and channels banned; this tool exists to build, not to gamble. API keys are encrypted on this computer and are only ever sent to their own provider when you press Test or Run. Backups never contain keys.</p>
      <h3 style="margin-top:18px">Updates</h3>
      <p class="note">New versions arrive through the built-in updater with a changelog entry for every release, so you always know what changed. Your data and keys are never touched by an update.</p>
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Software update</h3>
      <p class="note"><span class="${S.update && S.update.configured ? 'ok' : 'warn'}">${esc(S.update ? S.update.statusText : 'Update feed: not configured yet.')}</span></p>
      <div class="row" style="margin-top:10px">
        <button class="btn" id="ab-check" title="Check the update feed now">Check for updates</button>
        <button class="ghost" id="ab-settings" title="Open Settings to configure the update feed">Update settings</button>
      </div>
    </div>
    <h2>Changelog</h2>
    ${CHANGELOG.map((c) => `<div class="changelog-entry">
      <h3>v${esc(c.version)} — ${esc(c.title)}</h3>
      <div class="small">${esc(c.date)}</div>
      <ul>${c.changes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    </div>`).join('')}`;
  $('#ab-check').onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = 'Checking…';
    const r = await window.ccr.checkUpdates();
    if (r && r.reason === 'not-configured') toast('Update feed URL is not valid — check Settings.', 'warn');
    e.target.disabled = false; e.target.textContent = 'Check for updates';
  };
  $('#ab-settings').onclick = () => showScreen('settings');
}

// ---------- Boot ----------
(async () => {
  const bootStart = Date.now();
  S = await window.ccr.getState();
  const version = S.version || '1.2.0';
  $('#brand-version').textContent = 'v' + version;
  $('#top-version').textContent = 'v' + version;
  document.title = 'Channel Control Room v' + version;
  updateStatusBar();
  refreshSwitcher();
  applyLanguage();
  $('#lang-ur').onclick = () => setLanguage('ur');
  $('#lang-en').onclick = () => setLanguage('en');
  showScreen('home');
  const w = wizardState();
  if (!w.done && !w.skipped) openWizard();
  const wait = Math.max(0, 650 - (Date.now() - bootStart));
  setTimeout(() => $('#splash').classList.add('done'), wait);
})();
