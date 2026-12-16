const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage } = require('electron');
const fs = require('fs');
const path = require('path');
const { loadData, saveData, safeFileName } = require('./lib/store');
const { APP_VERSION } = require('./lib/meta');
const { PLATFORMS } = require('./lib/platforms');
const { QUALITY_STANDARDS, QA_CHECKLIST } = require('./lib/quality');
const { accountBackup } = require('./lib/accounts');
const { PLACEHOLDER_FEED_URL, GITHUB_OWNER, GITHUB_REPO, GITHUB_FEED_URL, isFeedConfigured, normalizeFeedUrl, feedStatusText } = require('./lib/updates');
const { PROVIDERS, getProvider, buildChatRequest, parseChatResponse, buildSearchRequest, formatSearchResults, TASK_TYPES, maskKey } = require('./lib/providers');

let win = null;
let dataFile = null;
let keysFile = null;
let data = null;

function log(level, message) {
  const entry = { time: new Date().toISOString(), level, message };
  if (win && !win.isDestroyed()) win.webContents.send('process-log', entry);
  return entry;
}

// ---------- key store (local only, encrypted when the OS allows it) ----------
function readKeys() {
  try { return JSON.parse(fs.readFileSync(keysFile, 'utf8')); } catch (_) { return { encrypted: null, keys: {} }; }
}
function writeKeys(store) {
  fs.mkdirSync(path.dirname(keysFile), { recursive: true });
  fs.writeFileSync(keysFile, JSON.stringify(store, null, 2), 'utf8');
}
function encryptionAvailable() {
  try { return safeStorage.isEncryptionAvailable(); } catch (_) { return false; }
}
function setKey(providerId, key) {
  const store = readKeys();
  if (encryptionAvailable()) {
    store.keys[providerId] = safeStorage.encryptString(key).toString('base64');
    store.encrypted = true;
  } else {
    store.keys[providerId] = key;
    store.encrypted = false;
  }
  writeKeys(store);
}
function getKey(providerId) {
  const store = readKeys();
  const raw = store.keys[providerId];
  if (!raw) return null;
  if (store.encrypted) {
    try { return safeStorage.decryptString(Buffer.from(raw, 'base64')); } catch (_) { return null; }
  }
  return raw;
}
function removeKey(providerId) {
  const store = readKeys();
  delete store.keys[providerId];
  writeKeys(store);
}
const scopedKeyId = (providerId, accountId) => (accountId ? `${providerId}:${accountId}` : providerId);
function keyStatus() {
  const store = readKeys();
  const out = {};
  for (const p of PROVIDERS) {
    const k = getKey(p.id);
    out[p.id] = { hasKey: !!k, masked: k ? maskKey(k) : '' };
  }
  const accountKeys = {};
  for (const c of (data && data.channels) || []) {
    const providerId = { youtube: 'youtube', facebook: 'meta', instagram: 'meta', x: 'x', tiktok: 'tiktok' }[c.platform || 'youtube'];
    const k = getKey(scopedKeyId(providerId, c.id));
    accountKeys[c.id] = { providerId, hasKey: !!k, masked: k ? maskKey(k) : '' };
  }
  return { encrypted: store.encrypted, encryptionAvailable: encryptionAvailable(), providers: out, accountKeys };
}

// ---------- network helper ----------
async function doFetch(req, timeoutMs = 120000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body, signal: ctrl.signal });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) { /* plain text */ }
    return { status: res.status, ok: res.ok, json, text };
  } finally { clearTimeout(timer); }
}

function errorDetail(res) {
  const j = res.json;
  const msg = (j && ((j.error && (j.error.message || j.error.status)) || j.message)) || (res.text || '').slice(0, 200);
  return `HTTP ${res.status}${msg ? ' — ' + msg : ''}`;
}

// ---------- Auto-update (install once, update by version) ----------
// Data + keys live in userData and are never touched by updates.
let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch (_) { autoUpdater = null; }
let updateCheckInFlight = false;

function updateInfo() {
  const feedUrl = (data && data.settings && data.settings.updateFeedUrl) || GITHUB_FEED_URL;
  return {
    version: APP_VERSION,
    packaged: app.isPackaged,
    feedUrl,
    placeholderFeedUrl: PLACEHOLDER_FEED_URL,
    configured: isFeedConfigured(feedUrl) || feedUrl === GITHUB_FEED_URL,
    statusText: feedStatusText(feedUrl)
  };
}

function setupAutoUpdater() {
  if (!autoUpdater) return;
  autoUpdater.autoDownload = true;           // download in background, ask before restart
  autoUpdater.autoInstallOnAppQuit = false;  // never surprise-install
  autoUpdater.on('checking-for-update', () => log('info', 'Checking for updates…'));
  autoUpdater.on('update-available', (info) => {
    log('ok', `Update available: v${info.version} (you have v${APP_VERSION}). Downloading in the background — keep working.`);
    if (win && !win.isDestroyed()) win.webContents.send('update-status', { state: 'downloading', version: info.version });
  });
  autoUpdater.on('update-not-available', () => {
    log('ok', `You are on the latest version (v${APP_VERSION}).`);
    if (win && !win.isDestroyed()) win.webContents.send('update-status', { state: 'latest', version: APP_VERSION });
  });
  autoUpdater.on('download-progress', (p) => {
    const pct = Math.round(p.percent || 0);
    log('info', `Downloading update… ${pct}% (${Math.round((p.transferred || 0) / 1048576)} MB of ${Math.round((p.total || 0) / 1048576)} MB)`);
    if (win && !win.isDestroyed()) win.webContents.send('update-status', { state: 'downloading', percent: pct });
  });
  autoUpdater.on('update-downloaded', async (info) => {
    log('ok', `Update v${info.version} downloaded. Your channels, queue, verdicts and API keys stay exactly as they are.`);
    if (win && !win.isDestroyed()) win.webContents.send('update-status', { state: 'downloaded', version: info.version });
    const r = await dialog.showMessageBox(win, {
      type: 'info',
      title: 'Update ready',
      message: `Channel Control Room v${info.version} is ready to install.`,
      detail: 'Restart now to finish updating? Your data and API keys will not be touched. Choose Later and it will ask again next launch.',
      buttons: ['Restart and update', 'Later'],
      defaultId: 0, cancelId: 1
    });
    if (r.response === 0) {
      log('info', 'Restarting to install the update…');
      autoUpdater.quitAndInstall(false, true);
    } else {
      log('warn', 'Update postponed. Use Settings → Check for updates when you are ready.');
    }
  });
  autoUpdater.on('error', (err) => {
    log('error', `Update check failed: ${err.message}. The app keeps working normally — check the feed URL in Settings and your internet.`);
    if (win && !win.isDestroyed()) win.webContents.send('update-status', { state: 'error', detail: err.message });
  });
}

async function checkForUpdates(source) {
  const info = updateInfo();
  if (!app.isPackaged) {
    log('warn', 'Auto-update only runs in the installed app (this is a development run).');
    return { ok: false, reason: 'dev', ...info };
  }
  if (!autoUpdater) {
    log('error', 'Updater component is missing from this build. Reinstall the latest setup file.');
    return { ok: false, reason: 'no-updater', ...info };
  }
  if (!info.configured) {
    log('warn', 'Update feed URL is not valid. Fix it in Settings → Updates (GitHub Releases URL), then check again. Nothing was downloaded.');
    return { ok: false, reason: 'not-configured', ...info };
  }
  if (updateCheckInFlight) { log('info', 'An update check is already running…'); return { ok: false, reason: 'busy', ...info }; }
  updateCheckInFlight = true;
  try {
    autoUpdater.setFeedURL({ provider: 'github', owner: GITHUB_OWNER, repo: GITHUB_REPO }); // public repo, no token in app
    log('info', `Update check (${source}) against GitHub Releases ${GITHUB_OWNER}/${GITHUB_REPO}`);
    await autoUpdater.checkForUpdates();
    return { ok: true, ...info };
  } catch (err) {
    log('error', `Update check failed: ${err.message}. The app keeps working normally.`);
    return { ok: false, reason: 'error', detail: err.message, ...info };
  } finally { updateCheckInFlight = false; }
}

// ---------- IPC ----------
function registerIpc() {
  ipcMain.handle('get-state', () => ({ version: APP_VERSION, update: updateInfo(), data, keys: keyStatus(), platforms: PLATFORMS, qualityStandards: QUALITY_STANDARDS, qaChecklist: QA_CHECKLIST, providers: PROVIDERS.map(({ test, ...p }) => p), tasks: TASK_TYPES.map(({ prompt, ...t }) => t) }));

  ipcMain.handle('save-data', (_e, next) => {
    // Keys never travel inside data; accounts metadata only.
    data = next;
    saveData(dataFile, data);
    return { ok: true };
  });

  ipcMain.handle('set-key', (_e, providerId, key, model, accountId) => {
    const p = getProvider(providerId);
    if (!p) return { ok: false, error: 'Unknown provider' };
    if (key && key.trim()) {
      setKey(scopedKeyId(providerId, accountId), key.trim());
      data.accounts[providerId] = { ...(data.accounts[providerId] || {}), model: model || p.defaultModel, addedAt: new Date().toISOString() };
      log('ok', `${p.name}${accountId ? ' (account token)' : ''}: key/token saved locally (${maskKey(key.trim())}). It is stored only on this computer.`);
    } else if (model !== undefined) {
      data.accounts[providerId] = { ...(data.accounts[providerId] || {}), model };
      log('info', `${p.name}: model set to "${model}".`);
    }
    saveData(dataFile, data);
    return { ok: true, keys: keyStatus() };
  });

  ipcMain.handle('remove-key', (_e, providerId, accountId) => {
    const p = getProvider(providerId);
    removeKey(scopedKeyId(providerId, accountId));
    if (data.accounts[providerId]) delete data.accounts[providerId].lastTest;
    saveData(dataFile, data);
    log('warn', `${p ? p.name : providerId}: API key removed from this computer.`);
    return { ok: true, keys: keyStatus() };
  });

  ipcMain.handle('test-key', async (_e, providerId, accountId) => {
    const p = getProvider(providerId);
    if (!p) return { ok: false, error: 'Unknown provider' };
    const key = getKey(scopedKeyId(providerId, accountId)) || (accountId ? null : getKey(providerId));
    if (!key) {
      log('error', `${p.name}: no API key saved yet. Paste your own key from ${p.keyUrl} and press Save, then Test.`);
      return { ok: false, error: 'No key saved' };
    }
    log('info', `${p.name}: testing connection against the official endpoint…`);
    try {
      const res = await doFetch(p.test(key), 30000);
      const ok = res.ok;
      data.accounts[providerId] = { ...(data.accounts[providerId] || {}), lastTest: { at: new Date().toISOString(), ok, detail: ok ? 'Connected' : errorDetail(res) } };
      saveData(dataFile, data);
      log(ok ? 'ok' : 'error', ok ? `${p.name}: connection OK. Your key works.` : `${p.name}: test failed — ${errorDetail(res)}. Check the key and your account balance/credit.`);
      return { ok, detail: data.accounts[providerId].lastTest.detail };
    } catch (err) {
      log('error', `${p.name}: network error — ${err.message}. Check your internet connection.`);
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('choose-folder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], title: 'Choose your work folder (downloads / outputs / uploads staging)' });
    if (r.canceled || !r.filePaths[0]) return { ok: false };
    data.settings.workFolder = r.filePaths[0];
    saveData(dataFile, data);
    log('ok', `Work folder set: ${r.filePaths[0]} — automation outputs and downloads will be saved here.`);
    return { ok: true, folder: r.filePaths[0] };
  });

  ipcMain.handle('open-folder', async () => {
    const folder = data.settings.workFolder || path.join(app.getPath('userData'), 'outputs');
    fs.mkdirSync(folder, { recursive: true });
    const err = await shell.openPath(folder);
    return { ok: !err, folder, error: err || '' };
  });

  ipcMain.handle('open-external', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { ok: true }; });

  ipcMain.handle('export-backup', async () => {
    const r = await dialog.showSaveDialog(win, { title: 'Export backup (channels, queue, niches, verdicts — NOT API keys)', defaultPath: 'channel-control-room-backup.json' });
    if (r.canceled || !r.filePath) return { ok: false };
    fs.writeFileSync(r.filePath, JSON.stringify(data, null, 2), 'utf8');
    log('ok', `Backup exported: ${r.filePath} (API keys are never included in backups).`);
    return { ok: true, file: r.filePath };
  });

  ipcMain.handle('export-account-backup', async (_e, accountId) => {
    const payload = accountBackup(data, accountId);
    if (!payload.account) return { ok: false, error: 'Account not found' };
    const r = await dialog.showSaveDialog(win, { title: `Export backup for ${payload.account.name} (only this account, no keys)`, defaultPath: `${safeFileName(payload.account.name)}-backup.json` });
    if (r.canceled || !r.filePath) return { ok: false };
    fs.writeFileSync(r.filePath, JSON.stringify(payload, null, 2), 'utf8');
    log('ok', `Account backup exported: ${payload.account.name} → ${r.filePath} (only this account; keys/tokens never included).`);
    return { ok: true, file: r.filePath };
  });

  ipcMain.handle('import-backup', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON backup', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths[0]) return { ok: false };
    try {
      const imported = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
      if (!imported || !Array.isArray(imported.channels)) throw new Error('Not a Channel Control Room backup');
      data = imported;
      saveData(dataFile, data);
      log('ok', `Backup imported from ${r.filePaths[0]}.`);
      return { ok: true, data };
    } catch (err) {
      log('error', `Import failed: ${err.message}`);
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('check-updates', async () => checkForUpdates('manual'));

  ipcMain.handle('set-update-feed', (_e, url) => {
    data.settings.updateFeedUrl = normalizeFeedUrl(url);
    saveData(dataFile, data);
    const info = updateInfo();
    log(info.configured ? 'ok' : 'warn', info.statusText);
    return { ok: true, update: info };
  });

  ipcMain.handle('run-automation', async (_e, { queueItemId, customTitle, providerId, taskId }) => {
    const p = getProvider(providerId);
    const task = TASK_TYPES.find((t) => t.id === taskId);
    const item = (data.queue || []).find((q) => q.id === queueItemId);
    const title = (customTitle && customTitle.trim()) || (item && item.title) || '';
    if (!p || !task) { log('error', 'Automation: pick a provider and a task first.'); return { ok: false }; }
    if (!title) { log('error', 'Automation: pick a queue item or type a topic/title first.'); return { ok: false }; }
    if (!task.needs.includes(p.kind)) {
      log('error', `${p.name} cannot run "${task.label}". This task needs: ${task.needs.join(' or ')}. Pick a matching provider (an LLM like OpenAI/Claude/Gemini/DeepSeek${task.needs.includes('search') ? ', or Serper for search' : ''}).`);
      return { ok: false };
    }
    const key = getKey(providerId);
    if (!key) {
      log('error', `${p.name}: no API key saved, so "${task.label}" cannot run. Go to Accounts, paste your own key from ${p.keyUrl}, Save, then Test connection. Nothing was sent anywhere.`);
      return { ok: false, missingKey: true };
    }

    const started = Date.now();
    log('info', `▶ ${task.label} started — provider: ${p.name}, topic: "${title}"`);
    try {
      let output = '';
      if (p.kind === 'search') {
        const query = `${title} youtube channel niche competitors views`;
        log('info', `Searching Google via Serper: "${query}"`);
        const res = await doFetch(buildSearchRequest(key, query), 60000);
        if (!res.ok) { log('error', `Serper search failed — ${errorDetail(res)}`); return { ok: false }; }
        output = `# Niche search results\nTopic: ${title}\nQuery: ${query}\nDate: ${new Date().toISOString()}\n\n` + formatSearchResults(res.json);
        log('ok', `Search done: ${((res.json && res.json.organic) || []).length} results received.`);
      } else {
        const model = (data.accounts[providerId] && data.accounts[providerId].model) || p.defaultModel;
        const prompt = task.prompt({ title });
        log('info', `Sending prompt to ${p.name} (model: ${model}, prompt ${prompt.length} characters). Waiting for the answer…`);
        const res = await doFetch(buildChatRequest(providerId, key, model, prompt), 180000);
        if (!res.ok) { log('error', `${p.name} request failed — ${errorDetail(res)}. Check key, balance and model name in Accounts.`); return { ok: false }; }
        output = parseChatResponse(providerId, res.json);
        if (!output) { log('error', `${p.name} answered but the text could not be read. Raw response saved instead.`); output = JSON.stringify(res.json, null, 2); }
        else log('ok', `Answer received: ${output.length} characters in ${Math.round((Date.now() - started) / 1000)}s.`);
      }

      const folder = data.settings.workFolder || path.join(app.getPath('userData'), 'outputs');
      fs.mkdirSync(folder, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const file = path.join(folder, `${stamp}_${task.id}_${safeFileName(title)}.md`);
      fs.writeFileSync(file, output, 'utf8');
      log('ok', `✔ Saved to your folder: ${file}`);
      log('info', 'Next step: read it, check every fact yourself, then move the queue item to the next stage. AI output is a draft, never upload it unchecked.');
      return { ok: true, file, chars: output.length };
    } catch (err) {
      log('error', `Automation failed: ${err.message}. Nothing was saved. Check internet and try again.`);
      return { ok: false, error: err.message };
    }
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 980, minHeight: 640,
    backgroundColor: '#0f1115', title: 'Channel Control Room v' + APP_VERSION,
    icon: path.join(__dirname, 'renderer', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.on('did-finish-load', () => {
    log('info', 'Channel Control Room v' + APP_VERSION + ' ready. Everything runs locally on this computer; API keys are only sent to their own provider when you press Test or Run.');
    if (!data.settings.workFolder) log('warn', 'No work folder chosen yet. Go to Settings and pick a folder on your hard drive for outputs/downloads.');
    const ui = updateInfo();
    log(ui.configured ? 'info' : 'warn', ui.statusText);
    if (ui.configured && app.isPackaged) checkForUpdates('launch');
  });
}

app.whenReady().then(() => {
  dataFile = path.join(app.getPath('userData'), 'data.json');
  keysFile = path.join(app.getPath('userData'), 'keys.json');
  data = loadData(dataFile);
  setupAutoUpdater();
  registerIpc();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
