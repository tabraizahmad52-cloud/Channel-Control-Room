// Clean professional starter seed — no accounts attached, no personal data.
// Attach your own real accounts on the Dashboard. The example niche entries
// below show how evidence-based scoring works; edit or delete them freely.
// Impressions / CTR / AVD are private Studio metrics and are never invented here.
const STAGES = ['Research', 'Script', 'Voice', 'Visuals', 'Render', 'QA', 'Upload', 'Scheduled', 'Public', '48h Verdict'];

function seedData() {
  return {
    version: 1,
    settings: { workFolder: '', logOpen: true, language: 'en', simpleMode: true, wizard: { step: 0, done: false, skipped: false, platform: 'youtube' }, lastAutomation: '', updateFeedUrl: 'https://github.com/tabraizahmad52-cloud/Channel-Control-Room/releases/latest/download/', activeAccountId: 'all' },
    seedNichesV110: true,
    channels: [],
    queue: [],
    niches: [
      { id: 'niche-map-documentary', platformFit: ['youtube', 'facebook'], name: 'Map animation — hidden places / geography documentary',
        scores: { demand: 5, competition: 4, rpm: 2, effort: 4, safety: 4 }, total: 19, recommendation: 'TEST',
        statusLabel: 'TEST — deep-check first',
        notes: 'Example evidence: in Geography & Maps, dozens of channels under 10K subscribers had a 5x+ breakout video in a recent 30-day window; winning videos run about 20 minutes, and small channels can still break out to hundreds of thousands of views. But estimated RPM is low (roughly $1-$3 per 1,000 views), so meaningful income needs very large monthly view volume: this is a volume game, not easy money. Test format: a 15-20 minute researched documentary, not Shorts. Next step: deep-check (10 competitor videos, 3 test titles/thumbnails, written pass bar) before any channel is created.',
        sources: ['https://tubemind.io/advanced/niches/geography-maps', 'https://returbe.com/blog/faceless-youtube-automation-2026'],
        at: '' },
      { id: 'niche-senior-money', platformFit: ['youtube', 'facebook'], name: 'Senior money — Social Security / Medicare plain-English',
        scores: { demand: 5, competition: 2, rpm: 5, effort: 4, safety: 2 }, total: 18, recommendation: 'HOLD',
        statusLabel: 'HOLD — verify every figure first',
        notes: 'Example evidence: demand is real (many "changes next year" videos each season), but the crowd forms fast. Modeled RPM for small retirement channels can look high ($18-$28 per 1,000 views in some models) — a model, not real earnings. Why hold: policy safety is low because one wrong benefit number misleads people; every figure must be verified from an official source, and the format must stay educational, never personal financial advice.',
        sources: ['https://www.youtube.com/watch?v=3_9tEBy_X5w', 'https://rpmpulse.app/channel/retirement-clues-earnings/'],
        at: '' },
      { id: 'niche-appliance-codes', platformFit: ['youtube', 'tiktok', 'instagram'], name: 'Appliance error codes — washer/fridge code explained',
        scores: { demand: 3, competition: 3, rpm: 3, effort: 3, safety: 3 }, total: 15, recommendation: 'HOLD',
        statusLabel: 'HOLD',
        notes: 'Example evidence: evergreen search demand, but large hands-on repair channels (hundreds of thousands of subscribers, thousands of videos) take most error-code views while new small channels often sit at a few hundred views. Competing against real repair footage is hard; diagrams alone build less trust.',
        sources: ['https://vidiq.com/youtube-stats/channel/@appliancevideo/'],
        at: '' },
      { id: 'niche-boring-history', platformFit: ['youtube'], name: 'Boring history for sleep',
        scores: { demand: 5, competition: 1, rpm: 3, effort: 2, safety: 2 }, total: 13, recommendation: 'REJECT',
        statusLabel: 'REJECT for now',
        notes: 'Example evidence: the category leaders sit at hundreds of thousands of subscribers and tens of millions of views, but small copy channels stay low even after hundreds of videos. Daily multi-hour videos are heavy production, and mass-produced/repetitive-content monetization risk is highest here.',
        sources: ['https://vidiq.com/youtube-stats/channel/@sleeplesshistorian/', 'https://tubegrade.com/@officialboringhistory'],
        at: '' }
    ],
    verdicts: [],
    crossPosts: [],
    accounts: {} // providerId -> { model, addedAt, lastTest } — keys live in the encrypted key store, never here
  };
}

module.exports = { STAGES, seedData };
