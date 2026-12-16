const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { seedData, STAGES } = require('../lib/seed');
const { scoreNiche } = require('../lib/scoring');
const { PROVIDERS, buildChatRequest, parseChatResponse, buildSearchRequest, formatSearchResults, maskKey } = require('../lib/providers');
const { loadData, saveData, safeFileName } = require('../lib/store');

test('seed is a clean professional starter: no accounts, no personal data', () => {
  const d = seedData();
  assert.deepEqual(d.channels, []);
  assert.deepEqual(d.queue, []);
  assert.deepEqual(d.verdicts, []);
  assert.deepEqual(d.crossPosts, []);
  assert.equal(STAGES.length, 10);
  const blob = JSON.stringify(d);
  for (const personal of ['Prime' + 'Fit', 'Ra' + 'che', 'Label ' + 'Leak', 'Ancient ' + 'Echo', 'Claim' + 'Line', 'Digital ' + 'War']) { // names split so the guard itself ships no personal data
    assert.ok(!blob.includes(personal), personal);
  }
});

test('niche scoring: totals, bands, policy kill-switch', () => {
  assert.equal(scoreNiche({ demand: 5, competition: 5, rpm: 5, effort: 5, safety: 5 }).recommendation, 'TEST');
  assert.equal(scoreNiche({ demand: 5, competition: 5, rpm: 5, effort: 5, safety: 1 }).recommendation, 'REJECT');
  assert.equal(scoreNiche({ demand: 3, competition: 3, rpm: 3, effort: 3, safety: 3 }).total, 15);
  assert.equal(scoreNiche({ demand: 3, competition: 3, rpm: 3, effort: 3, safety: 3 }).recommendation, 'HOLD');
  assert.equal(scoreNiche({ demand: 1, competition: 1, rpm: 1, effort: 1, safety: 5 }).recommendation, 'REJECT');
  assert.equal(scoreNiche({ demand: 99 }).scores.demand, 5); // clamped
});

test('providers: one slot each, official endpoints, no proxy/farming surface', () => {
  const ids = PROVIDERS.map((p) => p.id);
  assert.deepEqual(ids, ['openai', 'anthropic', 'gemini', 'deepseek', 'elevenlabs', 'pexels', 'serper', 'youtube', 'meta', 'x', 'tiktok']);
  for (const p of PROVIDERS) {
    const req = p.test('TESTKEY123456');
    assert.ok(req.url.startsWith('https://'), p.id);
    assert.ok(!/proxy|cookie/i.test(JSON.stringify(req)), p.id);
  }
});

test('chat request builders + response parsers (mocked payloads)', () => {
  const oa = buildChatRequest('openai', 'k', '', 'hello');
  assert.equal(oa.url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(JSON.parse(oa.body).model, 'gpt-4o-mini');
  assert.equal(parseChatResponse('openai', { choices: [{ message: { content: 'hi' } }] }), 'hi');

  const an = buildChatRequest('anthropic', 'k', 'claude-x', 'hello');
  assert.equal(an.headers['x-api-key'], 'k');
  assert.equal(parseChatResponse('anthropic', { content: [{ type: 'text', text: 'a' }, { type: 'text', text: 'b' }] }), 'a\nb');

  const ge = buildChatRequest('gemini', 'k', '', 'hello');
  assert.ok(ge.url.includes('gemini-2.0-flash:generateContent'));
  assert.equal(parseChatResponse('gemini', { candidates: [{ content: { parts: [{ text: 'g' }] } }] }), 'g');

  const ds = buildChatRequest('deepseek', 'k', '', 'hello');
  assert.equal(ds.url, 'https://api.deepseek.com/chat/completions');

  assert.equal(buildChatRequest('pexels', 'k', '', 'x'), null); // not an LLM
  assert.equal(parseChatResponse('openai', { nope: true }), '');
});

test('search builder + formatter', () => {
  const req = buildSearchRequest('k', 'senior fitness youtube');
  assert.equal(req.headers['X-API-KEY'], 'k');
  const out = formatSearchResults({ organic: [{ title: 'T', link: 'https://x', snippet: 'S' }] });
  assert.ok(out.includes('1. T') && out.includes('https://x'));
  assert.equal(formatSearchResults({}), 'No organic results returned.');
});

test('store roundtrip + seed-on-missing + safe filenames + key masking', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ccr-'));
  const file = path.join(dir, 'data.json');
  const d = loadData(file); // missing -> clean starter seeded + saved
  assert.equal(d.channels.length, 0);
  d.channels.push({ id: 'mine', platform: 'youtube', name: 'My Channel', handle: '@mine', niche: 'Test', status: 'Active', videos: 3, views: 100, subs: 52, publicTime: '21:00 daily', note: '' });
  saveData(file, d);
  assert.equal(loadData(file).channels[0].subs, 52);
  assert.equal(safeFileName('a/b:c*d?e'), 'abcde');
  assert.equal(maskKey('sk-1234567890abcd'), 'sk-1••••••••abcd');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('v1.1.0: example scored niches ship with evidence + sources', () => {
  const d = seedData();
  assert.equal(d.niches.length, 4);
  const byId = Object.fromEntries(d.niches.map((n) => [n.id, n]));
  assert.deepEqual([byId['niche-map-documentary'].total, byId['niche-map-documentary'].recommendation], [19, 'TEST']);
  assert.deepEqual([byId['niche-senior-money'].total, byId['niche-senior-money'].recommendation], [18, 'HOLD']);
  assert.deepEqual([byId['niche-appliance-codes'].total, byId['niche-appliance-codes'].recommendation], [15, 'HOLD']);
  assert.deepEqual([byId['niche-boring-history'].total, byId['niche-boring-history'].recommendation], [13, 'REJECT']);
  for (const n of d.niches) {
    // stored total/recommendation must agree with the scoring engine
    const r = scoreNiche(n.scores);
    assert.equal(r.total, n.total, n.id);
    assert.equal(r.recommendation, n.recommendation, n.id);
    assert.ok(n.notes.length > 80, n.id + ' evidence notes');
    assert.ok(Array.isArray(n.sources) && n.sources.every((u) => u.startsWith('https://')), n.id + ' sources');
  }
  // safety 2 caps at HOLD, safety 1 rejects outright
  assert.equal(scoreNiche({ demand: 5, competition: 5, rpm: 5, effort: 5, safety: 2 }).recommendation, 'HOLD');
});

test('v1.1.0: version + changelog consistent; existing installs get niches once', () => {
  const { APP_VERSION, CHANGELOG } = require('../lib/meta');
  const pkg = require('../package.json');
  assert.equal(APP_VERSION, '1.2.0');
  assert.equal(pkg.version, APP_VERSION);
  assert.equal(CHANGELOG[0].version, '1.2.0');
  assert.ok(CHANGELOG.some((c) => c.version === '1.1.0'));
  assert.ok(CHANGELOG.some((c) => c.version === '1.0.0'));

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ccr-up-'));
  const file = path.join(dir, 'data.json');
  const old = seedData();
  old.niches = []; delete old.seedNichesV110;
  old.channels = [{ id: 'mine', platform: 'youtube', name: 'My Channel', handle: '@mine', niche: 'Test', status: 'Active', videos: 3, views: 100, subs: 99, publicTime: '21:00 daily', note: 'keep me', shortsBanned: true }];
  old.queue = [{ id: 'q1', platform: 'youtube', channelId: 'mine', title: 'Keep this video', stage: 'Render', due: '', note: '' }];
  saveData(file, old);
  const upgraded = loadData(file);
  assert.equal(upgraded.niches.length, 4);
  assert.equal(upgraded.channels[0].subs, 99); // user data untouched
  assert.equal(upgraded.channels[0].shortsBanned, true);
  assert.equal(upgraded.queue[0].title, 'Keep this video');
  upgraded.niches = upgraded.niches.slice(0, 1); // user deletes niches later
  saveData(file, upgraded);
  assert.equal(loadData(file).niches.length, 1); // not re-seeded
  fs.rmSync(dir, { recursive: true, force: true });
});

test('auto-update: feed config honesty + installer packaging', () => {
  const { PLACEHOLDER_FEED_URL, isFeedConfigured, normalizeFeedUrl, feedStatusText } = require('../lib/updates');
  assert.equal(isFeedConfigured(''), false);
  assert.equal(isFeedConfigured(PLACEHOLDER_FEED_URL), false);
  assert.equal(isFeedConfigured('https://example.com/feed/'), false);
  assert.equal(isFeedConfigured('http://insecure.example.org/'), false);
  assert.equal(isFeedConfigured('https://github.com/tabraiz/channel-control-room/releases/latest/download/'), true);
  assert.equal(normalizeFeedUrl('https://x.dev/feed'), 'https://x.dev/feed/');
  assert.ok(feedStatusText('').includes('GitHub Releases'));

  const pkg = require('../package.json');
  assert.equal(pkg.build.appId, 'com.tabraiz.channelcontrolroom');
  assert.equal(pkg.build.win.target[0].target, 'nsis');
  assert.equal(pkg.build.nsis.oneClick, false);
  assert.equal(pkg.build.nsis.allowToChangeInstallationDirectory, true);
  assert.equal(pkg.build.nsis.createDesktopShortcut, true);
  assert.equal(pkg.build.nsis.createStartMenuShortcut, true);
  assert.equal(pkg.build.nsis.deleteAppDataOnUninstall, false);
  assert.ok(pkg.dependencies['electron-updater']);
  assert.equal(seedData().settings.updateFeedUrl, 'https://github.com/tabraizahmad52-cloud/Channel-Control-Room/releases/latest/download/');
  assert.deepEqual(pkg.build.publish, [{ provider: 'github', owner: 'tabraizahmad52-cloud', repo: 'Channel-Control-Room' }]);
});

test('platforms dimension: registry, cross-post Shorts ban, niche fit', () => {
  const { PLATFORMS, PLATFORM_IDS, crossPostWarning } = require('../lib/platforms');
  assert.deepEqual(PLATFORM_IDS, ['youtube', 'facebook', 'instagram', 'x', 'tiktok']);
  assert.ok(PLATFORMS.every((p) => p.rules && p.formats.length));
  const d = seedData();
  assert.equal(d.channels.length, 0);
  assert.ok(d.niches.every((n) => Array.isArray(n.platformFit) && n.platformFit.length));
  const banned = { id: 'longform', platform: 'youtube', name: 'Long Form', shortsBanned: true };
  assert.ok(crossPostWarning({ platform: 'youtube', format: 'Short (YouTube)', channelId: 'longform', channel: banned }).startsWith('BLOCKED'));
  assert.equal(crossPostWarning({ platform: 'youtube', format: 'Short (YouTube)', channelId: 'other', channel: { id: 'other', shortsBanned: false } }), '');
  assert.equal(crossPostWarning({ platform: 'tiktok', format: 'Short-form clip', channelId: '' }), '');
  assert.equal(crossPostWarning({ platform: 'youtube', format: 'Long video', channelId: 'longform', channel: banned }), '');
});

test('account separation: filter, copy-into-accounts, per-account backup', () => {
  const { filterByAccount, copyIdeaToAccounts, accountBackup, activeAccounts } = require('../lib/accounts');
  const d = seedData();
  d.channels = [
    { id: 'longform', platform: 'youtube', name: 'Long Form', handle: '@longform', publicTime: '21:00 daily', shortsBanned: true },
    { id: 'tt1', platform: 'tiktok', name: 'Clip TT', handle: '@clip', publicTime: '19:00 daily' },
    { id: 'old1', platform: 'facebook', name: 'Old Page', archived: true }];
  d.queue = [
    { id: 'q1', platform: 'youtube', channelId: 'longform', title: 'Video one', stage: 'Render' },
    { id: 'q2', platform: 'youtube', channelId: 'longform', title: 'Video two', stage: 'Script' },
    { id: 'q3', platform: 'tiktok', channelId: 'tt1', title: 'Clip one', stage: 'Research' }];
  assert.equal(filterByAccount(d.queue, 'all').length, d.queue.length);
  assert.ok(filterByAccount(d.queue, 'longform').every((q) => q.channelId === 'longform'));
  assert.equal(filterByAccount(d.queue, 'longform').length, 2);
  let n = 0; const makeId = () => 'x' + (++n);
  const channels = d.channels;
  const r = copyIdeaToAccounts({ idea: 'Eyes video', format: 'Short-form clip', note: 'hook', accountIds: ['tt1', 'longform', 'old1'], channels, makeId });
  assert.equal(r.queueItems.length, 1); // TikTok copy made
  assert.equal(r.queueItems[0].channelId, 'tt1');
  assert.equal(r.crossPosts[0].queueItemId, r.queueItems[0].id);
  assert.equal(r.blocked.length, 2); // per-account Shorts ban + archived
  assert.ok(r.blocked.some((b) => b.reason.startsWith('BLOCKED')));
  const bk = accountBackup(d, 'longform');
  assert.equal(bk.account.id, 'longform');
  assert.ok(bk.queue.every((q) => q.channelId === 'longform'));
  assert.ok(!JSON.stringify(bk).toLowerCase().includes('apikey'));
  assert.ok(activeAccounts(channels).every((c) => !c.archived));
});

test('quality gate: standards locked, upload blocked until QA complete', () => {
  const { QUALITY_STANDARDS, QA_CHECKLIST, qaState, uploadGate } = require('../lib/quality');
  assert.ok(QUALITY_STANDARDS.some((x) => x.value.includes('1920×1080')));
  assert.ok(QUALITY_STANDARDS.some((x) => x.value.includes('−16 LUFS')));
  assert.equal(QA_CHECKLIST.length, 6);
  const item = { qa: { resolution: true, sync: true } };
  assert.deepEqual([qaState(item).done, qaState(item).complete], [2, false]);
  const blocked = uploadGate(item, 'Upload', STAGES);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.message.includes('Quality Gate'));
  assert.equal(uploadGate(item, 'QA', STAGES).allowed, true);
  const full = { qa: Object.fromEntries(QA_CHECKLIST.map((c) => [c.key, true])) };
  assert.equal(uploadGate(full, 'Scheduled', STAGES).allowed, true);
  const d = seedData();
  assert.deepEqual(d.queue, []); // clean starter ships no queue items
});

test('v1.2.0 Simple Mode: defaults, language toggle, wizard state, nav shape', () => {
  const { SIMPLE_NAV, ADVANCED_SCREENS, STRINGS, SCREEN_HELP, tr, defaultSimpleSettings, normalizeSimpleSettings, wizardNext } = require('../lib/simple');
  assert.deepEqual(SIMPLE_NAV, ['home', 'dashboard', 'queue', 'niches', 'advanced', 'settings']);
  assert.deepEqual(ADVANCED_SCREENS, ['automation', 'accounts', 'quality', 'verdicts', 'learn', 'about']);
  const d = seedData();
  assert.equal(d.settings.language, 'en'); // simple English default (Tabraiz correction 16 Dec)
  assert.equal(d.settings.simpleMode, true);
  assert.deepEqual(d.settings.wizard, { step: 0, done: false, skipped: false, platform: 'youtube' });
  assert.equal(tr('ur', 'addChannel'), 'Channel add karo');
  assert.equal(tr('en', 'addChannel'), 'Add a channel');
  assert.equal(tr('xx', 'today'), STRINGS.en.today); // unknown language falls back to English
  assert.equal(tr('en', 'today'), 'Today');
  assert.equal(tr('en', 'addChannel'), 'Add a channel');
  assert.equal(tr('en', 'seeNiche'), 'Explore niches');
  for (const screen of [...SIMPLE_NAV, ...ADVANCED_SCREENS]) assert.ok(SCREEN_HELP[screen].includes('What this screen is for'), screen);
  // wizard flow: welcome -> channel -> folder -> done; skip/resume/back
  let w = defaultSimpleSettings().wizard;
  w = wizardNext(w, 'next'); assert.equal(w.step, 1);
  w = wizardNext(w, 'next'); assert.equal(w.step, 2);
  w = wizardNext(w, 'back'); assert.equal(w.step, 1);
  w = wizardNext(w, 'skip'); assert.equal(w.skipped, true);
  w = wizardNext(w, 'resume'); assert.deepEqual([w.skipped, w.step], [false, 1]); // resumes where left off
  w = wizardNext(wizardNext(w, 'next'), 'next');
  assert.deepEqual([w.step, w.done], [3, true]);
  // migration: existing user with channels is not forced through wizard; data untouched
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ccr-simple-'));
  const file = path.join(dir, 'data.json');
  const old = seedData();
  delete old.settings.language; delete old.settings.simpleMode; delete old.settings.wizard;
  old.channels = [{ id: 'mine', platform: 'youtube', name: 'My Channel', handle: '@mine', niche: 'Test', status: 'Active', videos: 3, views: 100, subs: 77, publicTime: '21:00 daily', note: 'keep', shortsBanned: true }];
  saveData(file, old);
  const up = loadData(file);
  assert.equal(up.settings.language, 'en');
  assert.equal(up.settings.simpleMode, true);
  assert.equal(up.settings.wizard.done, true);
  assert.equal(up.channels[0].subs, 77);
  assert.equal(up.channels[0].shortsBanned, true);
  // chosen Roman Urdu + simple off survive reload (toggle remains an option)
  up.settings.language = 'ur'; up.settings.simpleMode = false;
  saveData(file, up);
  const again = loadData(file);
  assert.equal(again.settings.language, 'ur');
  assert.equal(again.settings.simpleMode, false);
  fs.rmSync(dir, { recursive: true, force: true });
  // renderer ships the simple home + wizard + advanced hub
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  assert.ok(html.includes('screen-home') && html.includes('screen-advanced') && html.includes('wizard-backdrop'));
  assert.ok(app.includes('renderHome') && app.includes('renderWizard') && app.includes('Explore niches'));
});
