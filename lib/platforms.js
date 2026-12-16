// Platforms dimension: the tool manages YouTube, Facebook Pages, Instagram,
// X/Twitter and TikTok — not YouTube only. Official APIs/tokens only, no
// fake engagement, no rule-breaking automation, no password storage. Tokens
// are stored locally encrypted like API keys.

const PLATFORMS = [
  { id: 'youtube', name: 'YouTube', icon: '▶', audienceLabel: 'Subscribers',
    formats: ['Long video', 'Community post'],
    rules: 'Long-form first. AI/altered-content disclosure ON. No reused or mass-produced content. If Shorts are banned on one of your channels, tick "Shorts banned on this account" on its card and the planner will block them there.' },
  { id: 'facebook', name: 'Facebook Page', icon: 'f', audienceLabel: 'Followers',
    formats: ['Long video', 'Reel', 'Post'],
    rules: 'Pages only, official Meta tools/API. Value-first posts in groups, disclose when the video is yours. No engagement bait, no fake likes/followers.' },
  { id: 'instagram', name: 'Instagram', icon: '◎', audienceLabel: 'Followers',
    formats: ['Reel', 'Post', 'Story'],
    rules: 'Reels are the discovery engine; keep them on separate clip accounts, never as a substitute for long-form. No bought followers, no follow/unfollow automation.' },
  { id: 'x', name: 'X / Twitter', icon: '𝕏', audienceLabel: 'Followers',
    formats: ['Post / thread', 'Short clip'],
    rules: 'Threads and clips that point to the long video. Official X API only; no mass-mention or spam automation.' },
  { id: 'tiktok', name: 'TikTok', icon: '♪', audienceLabel: 'Followers',
    formats: ['Short-form clip', 'Long video'],
    rules: 'Separate clipping accounts only (campaign rules checked first, incl. audience clauses). Official TikTok API; no fake views or engagement.' }
];

const PLATFORM_IDS = PLATFORMS.map((p) => p.id);
const getPlatform = (id) => PLATFORMS.find((p) => p.id === id) || PLATFORMS[0];

// Per-account Shorts rule: an account with shortsBanned=true (set on its
// Dashboard card) never receives a planned YouTube Short. TikTok/Reels clip
// accounts are separate and unaffected. Existing user data is never changed
// by upgrades — the flag defaults to off until the owner ticks it.
function crossPostWarning({ platform, format, channelId, channel }) {
  const banned = !!(channel && channel.shortsBanned);
  if (platform === 'youtube' && /short/i.test(format || '') && banned) {
    return 'BLOCKED by your own rule: Shorts are banned on this account. Use a separate TikTok/Reels clip account instead.';
  }
  if (platform === 'youtube' && /short/i.test(format || '') && !channelId && !channel) {
    return 'Careful: if Shorts are banned on the target YouTube channel, tick "Shorts banned on this account" on its card first. Only plan Shorts on accounts where they are allowed.';
  }
  return '';
}

const CROSSPOST_STATUSES = ['Planned', 'Draft', 'Ready', 'Posted', 'Skipped'];

module.exports = { PLATFORMS, PLATFORM_IDS, getPlatform, crossPostWarning, CROSSPOST_STATUSES };
