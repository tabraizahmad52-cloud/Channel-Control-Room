// App identity + changelog. Version here must match package.json.
const APP_NAME = 'Channel Control Room';
const APP_VERSION = '1.1.0';

const CHANGELOG = [
  {
    version: '1.1.0',
    date: 'December 2026',
    title: 'Professional polish + scored niche board',
    changes: [
      'New app icon, splash screen, header with version, and a status bar (work folder, connected accounts, last automation result).',
      'Consistent design system: sidebar navigation with active states and shortcut hints, toasts, confirmation dialogs, empty states with guidance, and tooltips on key controls.',
      'Keyboard shortcuts: Ctrl+1 to Ctrl+9 switch screens, Ctrl+L shows/hides the Process Log.',
      'Niche Research ships with example scored niches (Map documentary 19/25 TEST, Senior money 18/25 HOLD, Appliance error codes 15/25 HOLD, Boring history for sleep 13/25 REJECT) — each with evidence notes and sources, ready to edit or replace with your own research.',
      'About screen with version, purpose, safety boundary and this changelog.',
      'Quality Gate: locked standards screen (1080p master, upload resolution always plain, −16 LUFS, burned-in subtitles, sync/thumbnail/hook checks); QA checklist blocks Upload until complete, override needs a typed logged reason.',
      'Account separation: every attached account (YouTube/Facebook/Instagram/X/TikTok) is its own workspace with own queue, numbers, verdicts, schedule and token; sidebar account switcher + All-accounts overview; archive without deleting history; per-account backup; cross-post planner copies ideas into selected accounts as separate items.',
      'Platforms dimension: YouTube, Facebook Page, Instagram, X/Twitter and TikTok accounts in one registry, platform summary chips, cross-post planner (Shorts blocked on any account where you ban them), per-platform verdicts and niche platform-fit.',
      'Install once, update by version: proper Windows installer (choose install folder, desktop + Start Menu shortcuts, uninstaller) with built-in auto-update — new versions download in the background and ask before restarting. Your data and keys are never touched by updates.',
      'Existing installs are upgraded in place: seeded niches are added once, your channels, queue, verdicts and keys are untouched.'
    ]
  },
  {
    version: '1.0.0',
    date: 'December 2026',
    title: 'First release',
    changes: [
      'Dashboard with a clean starter: attach your own accounts, honest public numbers only — the app never invents private metrics.',
      'Accounts: one slot per provider for your own API keys (OpenAI, Claude, Gemini, DeepSeek, ElevenLabs, Pexels, Serper, YouTube), encrypted locally, test-connection built in.',
      'Queue/workflow board (Research to 48h Verdict), automation runner with a visible Process Log, niche scoring, 48h verdict board, Learn guide, hard-drive work folder and backup export/import.'
    ]
  }
];

module.exports = { APP_NAME, APP_VERSION, CHANGELOG };
