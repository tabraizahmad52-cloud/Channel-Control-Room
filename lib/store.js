// Local JSON data store. Everything stays on the owner's own computer.
const fs = require('fs');
const path = require('path');
const { seedData } = require('./seed');
const { normalizeSimpleSettings } = require('./simple');

function loadData(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.channels)) throw new Error('bad shape');
    data.settings = data.settings || { workFolder: '', logOpen: true };
    data.queue = data.queue || [];
    data.niches = data.niches || [];
    data.verdicts = data.verdicts || [];
    data.accounts = data.accounts || {};
    data.crossPosts = data.crossPosts || [];
    data.settings.activeAccountId = data.settings.activeAccountId || 'all';
    for (const c of data.channels) { c.platform = c.platform || 'youtube'; c.archived = !!c.archived; c.shortsBanned = !!c.shortsBanned; }
    for (const q of data.queue) { q.platform = q.platform || 'youtube'; q.masterRes = q.masterRes || '1920×1080/30fps'; q.uploadRes = q.uploadRes || ''; q.fileSize = q.fileSize || ''; q.qa = q.qa || {}; }
    for (const v of data.verdicts) v.platform = v.platform || 'youtube';
    for (const n of data.niches) n.platformFit = n.platformFit || ['youtube'];
    data.settings.lastAutomation = data.settings.lastAutomation || '';
    // v1.2.0 Simple Mode defaults (plain English first); user data untouched.
    normalizeSimpleSettings(data.settings, data.channels.length);
    data.settings.updateFeedUrl = data.settings.updateFeedUrl || 'https://github.com/tabraizahmad52-cloud/Channel-Control-Room/releases/latest/download/';
    // v1.1.0 upgrade: add the seeded scored niches once, never touch user data.
    if (!data.seedNichesV110) {
      const have = new Set(data.niches.map((n) => n.id));
      for (const n of seedData().niches) if (!have.has(n.id)) data.niches.push(n);
      data.seedNichesV110 = true;
      saveData(file, data);
    }
    return data;
  } catch (_) {
    const data = seedData();
    saveData(file, data);
    return data;
  }
}

function saveData(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function safeFileName(name) {
  return String(name || 'output').replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/\s+/g, '-').slice(0, 80) || 'output';
}

module.exports = { loadData, saveData, safeFileName };
