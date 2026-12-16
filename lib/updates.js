// Auto-update feed logic (pure helpers, unit-tested).
// Install once, then update by version like normal software.
// The feed is a generic HTTPS folder holding latest.yml + the NSIS installer
// (GitHub Releases recommended — free). The placeholder below is clearly
// "not configured" and the app says so plainly.
// It never fakes an update and never crashes when the feed is unreachable.

const PLACEHOLDER_FEED_URL = 'https://updates.example.com/channel-control-room/';
const GITHUB_OWNER = 'tabraizahmad52-cloud';
const GITHUB_REPO = 'Channel-Control-Room';
const GITHUB_FEED_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest/download/`;

function isFeedConfigured(url) {
  const u = String(url || '').trim();
  if (!u) return false;
  if (u === PLACEHOLDER_FEED_URL) return false;
  if (/example\.(com|org|net)/i.test(u)) return false;
  return /^https:\/\/[^\s]+$/i.test(u);
}

function normalizeFeedUrl(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  return u.endsWith('/') ? u : u + '/';
}

function feedStatusText(url) {
  return isFeedConfigured(url)
    ? `Update feed configured: ${normalizeFeedUrl(url)}`
    : `Update feed: GitHub Releases (${GITHUB_OWNER}/${GITHUB_REPO}) — checks on launch and from Settings.`;
}

module.exports = { PLACEHOLDER_FEED_URL, GITHUB_OWNER, GITHUB_REPO, GITHUB_FEED_URL, isFeedConfigured, normalizeFeedUrl, feedStatusText };
