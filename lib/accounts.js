// Account separation: every page/channel attaches separately.
// Each attached account is its own workspace: own queue, numbers, verdicts,
// notes and posting schedule. Data never mixes between accounts; the
// cross-post planner COPIES an idea into selected accounts as separate,
// independent queue items — never one shared item edited everywhere.

const { crossPostWarning } = require('./platforms');

function activeAccounts(channels) {
  return (channels || []).filter((c) => !c.archived);
}

function filterByAccount(items, activeAccountId) {
  if (!activeAccountId || activeAccountId === 'all') return items || [];
  return (items || []).filter((x) => x.channelId === activeAccountId);
}

// Copy one idea into each selected account as a separate queue item +
// cross-post record. Blocked combinations (Shorts on banned channels) are
// reported, never silently created. Returns { queueItems, crossPosts, blocked }.
function copyIdeaToAccounts({ idea, format, note, accountIds, channels, makeId }) {
  const queueItems = [];
  const crossPosts = [];
  const blocked = [];
  for (const accountId of accountIds || []) {
    const account = (channels || []).find((c) => c.id === accountId);
    if (!account || account.archived) { blocked.push({ accountId, reason: 'Account not found or archived.' }); continue; }
    const platform = account.platform || 'youtube';
    const warn = crossPostWarning({ platform, format, channelId: accountId, channel: account });
    if (warn.startsWith('BLOCKED')) { blocked.push({ accountId, reason: warn }); continue; }
    const qid = makeId();
    queueItems.push({
      id: qid, platform, channelId: accountId,
      title: idea, stage: 'Research', due: account.publicTime || '',
      note: [format ? `Format: ${format}.` : '', note || '', warn].filter(Boolean).join(' ')
    });
    crossPosts.push({
      id: makeId(), idea, platform, channelId: accountId, format,
      status: 'Planned', note: note || '', queueItemId: qid
    });
  }
  return { queueItems, crossPosts, blocked };
}

// Per-account backup payload: only that account's data, nothing else.
function accountBackup(data, accountId) {
  const account = (data.channels || []).find((c) => c.id === accountId) || null;
  return {
    kind: 'channel-control-room-account-backup',
    exportedAt: new Date().toISOString(),
    account,
    queue: (data.queue || []).filter((q) => q.channelId === accountId),
    verdicts: (data.verdicts || []).filter((v) => v.channelId === accountId),
    crossPosts: (data.crossPosts || []).filter((c) => c.channelId === accountId)
    // API keys/tokens are never included in any backup.
  };
}

module.exports = { activeAccounts, filterByAccount, copyIdeaToAccounts, accountBackup };
