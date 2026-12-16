// Simple Mode (v1.2.0) — plain words first. Simple English default; Roman Urdu is an optional toggle.
// Pure logic only: strings, navigation shape, wizard state. No data, no keys.
const SIMPLE_NAV = ['home', 'dashboard', 'queue', 'niches', 'advanced', 'settings'];
const ADVANCED_SCREENS = ['automation', 'accounts', 'quality', 'verdicts', 'learn', 'about'];

const STRINGS = {
  ur: {
    home: 'Home', channels: 'Mere Channels', queue: 'Videos ki List', niches: 'Nayi Niche',
    advanced: 'Advanced', settings: 'Settings',
    today: 'Aaj kya hai', todaySub: 'Aaj konsi video jayegi aur kya baqi hai — aik nazar me dekho.',
    addChannel: 'Channel add karo', addChannelSub: 'Apna YouTube, Facebook, Instagram, TikTok ya X account yahan joro.',
    seeNiche: 'Nayi niche dekho', seeNicheSub: 'Naya channel banane se pehle dekho konsa topic chalega.',
    welcome: 'Khush aamdeed!', welcomeSub: 'Ye tool tumhare saare channels aik jagah sambhalta hai. Sirf 2 minute ka setup hai.',
    firstChannel: 'Pehla channel add karo', channelName: 'Channel ka naam', handle: 'Handle (masalan @MeraChannel)',
    saveNext: 'Save karo, aage badho', skip: 'Abhi chhor do', back: 'Peeche',
    chooseFolder: 'Apna folder chuno', folderSub: 'Videos aur files is folder me save hongi. Apni hard drive ka koi folder chuno.',
    folderPick: 'Folder chuno', done: 'Ho gaya!', doneSub: 'Setup mukammal hai. Ab Home se shuru karo.',
    start: 'Shuru karo', resumeSetup: 'Setup pura karo', resumeSub: 'Pehla channel aur folder reh gaya tha — yahan se pura karo.',
    language: 'Zubaan / Language', simpleMode: 'Simple Mode (asaan screen)',
    todayBoard: 'Aaj ka board', noChannels: 'Abhi koi channel add nahi hua.',
    goingPublic: 'Public hone wali videos', inQueue: 'List me videos', totalChannels: 'Kul channels',
    settingsSub: 'Folder, zubaan aur backup — bas yehi zaroori cheezein yahan hain.',
    queueSub: 'Har video kis stage par hai, yahan dekho aur aage badhao.',
    nichesSub: 'Naya topic score karke dekho ke channel banana chahiye ya nahi.',
    channelsSub: 'Tumhare saare accounts yahan hain. Har account bilkul alag hai.',
    advancedSub: 'Ye cheezein roz nahi chahiye hoti. Jab zaroorat ho, yahan se kholo.'
  },
  en: {
    home: 'Home', channels: 'My Channels', queue: 'Video Queue', niches: 'New Niches',
    advanced: 'Advanced', settings: 'Settings',
    today: 'Today', todaySub: 'Which videos go public and what is left — at a glance.',
    addChannel: 'Add a channel', addChannelSub: 'Attach your YouTube, Facebook, Instagram, TikTok or X account here.',
    seeNiche: 'Explore niches', seeNicheSub: 'Before creating a channel, check which topic can work.',
    welcome: 'Welcome!', welcomeSub: 'This tool manages all your channels in one place. Setup takes 2 minutes.',
    firstChannel: 'Add your first channel', channelName: 'Channel name', handle: 'Handle (e.g. @MyChannel)',
    saveNext: 'Save and continue', skip: 'Skip for now', back: 'Back',
    chooseFolder: 'Choose your folder', folderSub: 'Videos and files will be saved in this folder. Pick any folder on your hard drive.',
    folderPick: 'Choose folder', done: 'Done!', doneSub: 'Setup is complete. Start from Home.',
    start: 'Get started', resumeSetup: 'Finish setup', resumeSub: 'First channel and folder are still pending — finish here.',
    language: 'Language / Zubaan', simpleMode: 'Simple Mode (easy screens)',
    todayBoard: "Today's board", noChannels: 'No channel added yet.',
    goingPublic: 'Videos going public', inQueue: 'Videos in queue', totalChannels: 'Total channels',
    settingsSub: 'Folder, language and backup — only the essentials live here.',
    queueSub: 'See which stage each video is at, and move it forward.',
    nichesSub: 'Score a new topic and decide if a channel is worth creating.',
    channelsSub: 'All your accounts live here. Every account is fully separate.',
    advancedSub: 'You do not need these every day. Open them here when required.'
  }
};

// One-line simple-English help for every screen.
const SCREEN_HELP = {
  home: 'What this screen is for: start the 3 main jobs here — today, add a channel, explore niches.',
  dashboard: 'What this screen is for: all your channels and their numbers live here.',
  queue: 'What this screen is for: see which stage each video is at, and move it forward.',
  niches: 'What this screen is for: score a new topic first, then create the channel.',
  advanced: 'What this screen is for: extra options you do not need every day are kept here.',
  settings: 'What this screen is for: folder, language and backup are set here.',
  automation: 'What this screen is for: AI script/research work happens here. (Advanced)',
  accounts: 'What this screen is for: your own API keys go here. Never a password. (Advanced)',
  quality: 'What this screen is for: the fixed video quality rules live here. (Advanced)',
  verdicts: 'What this screen is for: pass/fail 48 hours after a video goes public. (Advanced)',
  learn: 'What this screen is for: the guide to learn this tool. (Advanced)',
  about: 'What this screen is for: app version and what is new. (Advanced)'
};

function tr(lang, key) {
  const table = STRINGS[lang] || STRINGS.en;
  return table[key] || STRINGS.en[key] || key;
}

function defaultSimpleSettings() {
  return { language: 'en', simpleMode: true, wizard: { step: 0, done: false, skipped: false, platform: 'youtube' } };
}

// Fill in Simple Mode settings without touching user data.
// Existing users who already attached channels are not forced through the wizard.
function normalizeSimpleSettings(settings, channelCount) {
  const s = settings || {};
  if (s.language !== 'en' && s.language !== 'ur') s.language = 'en';
  if (typeof s.simpleMode !== 'boolean') s.simpleMode = true;
  const w = s.wizard && typeof s.wizard === 'object' ? s.wizard : {};
  s.wizard = {
    step: Math.min(3, Math.max(0, Number(w.step) || 0)),
    done: !!w.done,
    skipped: !!w.skipped,
    platform: typeof w.platform === 'string' && w.platform ? w.platform : 'youtube'
  };
  if (!s.wizard.done && !s.wizard.skipped && Number(channelCount) > 0 && w.step === undefined) {
    s.wizard.done = true; s.wizard.step = 3;
  }
  return s;
}

// Wizard transitions: 0 welcome -> 1 channel -> 2 folder -> 3 done.
function wizardNext(wizard, action) {
  const w = { step: 0, done: false, skipped: false, platform: 'youtube', ...(wizard || {}) };
  if (action === 'skip') { w.skipped = true; return w; }
  if (action === 'resume') { w.skipped = false; if (w.done) { w.done = false; w.step = 0; } return w; }
  if (action === 'back') { w.step = Math.max(0, w.step - 1); return w; }
  if (action === 'next') {
    w.skipped = false;
    w.step = Math.min(3, w.step + 1);
    if (w.step === 3) w.done = true;
    return w;
  }
  if (action === 'finish') { w.step = 3; w.done = true; w.skipped = false; return w; }
  return w;
}

module.exports = { SIMPLE_NAV, ADVANCED_SCREENS, STRINGS, SCREEN_HELP, tr, defaultSimpleSettings, normalizeSimpleSettings, wizardNext };
