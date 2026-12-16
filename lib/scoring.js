// Niche scoring: 5 criteria, each 1-5. Higher is better on every axis
// (policyRisk is scored as SAFETY: 5 = very safe, 1 = dangerous).
const CRITERIA = [
  { key: 'demand', label: 'Demand', hint: 'Are people already searching/watching this?' },
  { key: 'competition', label: 'Competition gap', hint: '5 = weak/sleepy competitors, 1 = giants own it' },
  { key: 'rpm', label: 'Money (RPM)', hint: 'Advertiser value of this audience' },
  { key: 'effort', label: 'Easy to produce', hint: '5 = cheap/fast for us, 1 = heavy production' },
  { key: 'safety', label: 'Policy safety', hint: '5 = very safe, 1 = ban/claim risk' }
];

function clampScore(v) {
  const n = Math.round(Number(v) || 0);
  return Math.min(5, Math.max(1, n));
}

function scoreNiche(scores) {
  const clean = {};
  let total = 0;
  for (const c of CRITERIA) { clean[c.key] = clampScore(scores && scores[c.key]); total += clean[c.key]; }
  let recommendation;
  if (clean.safety <= 1) recommendation = 'REJECT'; // dangerous policy risk kills it regardless of total; safety 2 caps at HOLD below
  else if (total >= 19 && clean.safety >= 3) recommendation = 'TEST';
  else if (total >= 14) recommendation = 'HOLD';
  else recommendation = 'REJECT';
  return { scores: clean, total, max: 25, recommendation };
}

const PRE_CHANNEL_CHECKLIST = [
  'Competitor proof: 3+ channels in this niche with real views in the last 90 days',
  'One clear model channel whose packaging we can learn from (never copy titles/footage)',
  '2-3 test videos planned before the channel is created',
  'Pass bar written down BEFORE upload (e.g. views in 48h, impressions, CTR from Studio)',
  'Policy check: no reused/mass-produced content, AI disclosure ON, no fake claims',
  'Production cost per video fits our time and budget',
  'Decision date set: if test fails, channel stops — no endless hope'
];

module.exports = { CRITERIA, clampScore, scoreNiche, PRE_CHANNEL_CHECKLIST };
