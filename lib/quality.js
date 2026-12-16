// Quality Profile / Quality Gate: quality must not differ wherever work
// happens — cloud backend or the local PC. Upload resolution is always shown plainly;
// 720p only when a platform/file limit forces it, never hidden.

const QUALITY_STANDARDS = [
  { key: 'master', label: 'Master video', value: '1920×1080 / 30fps', detail: 'Every master is Full HD 1080p, 30fps, verified with ffprobe before delivery. The master is never crushed for size.' },
  { key: 'upload', label: 'Upload copy resolution', value: 'Always shown plainly', detail: '720p only when a platform/file limit forces it (e.g. the 128 MB browser upload limit on long videos) — and then it is stated up front in the delivery, never buried.' },
  { key: 'audio', label: 'Audio loudness', value: '−16 LUFS target', detail: 'True peak no higher than −1 dBTP, 48 kHz stereo, verified on the rendered file.' },
  { key: 'subtitles', label: 'Subtitles', value: 'Burned-in, exact script', detail: 'Burned into the video, synced to measured voiceover timing. No separate file the viewer must enable.' },
  { key: 'music', label: 'Background music', value: 'Copyright-safe, quiet', detail: 'Present under the voice, never competing with it.' },
  { key: 'sync', label: 'A/V sync', value: 'Checked on rendered file', detail: 'Visuals follow measured voiceover timing (0.5s tolerance), frame-sampled at 8-10 timestamps after render.' },
  { key: 'thumbnail', label: 'Thumbnail', value: 'Checked at small size', detail: 'Hero whole and identifiable at 320px, text readable on a phone, hero never cut by a strip.' },
  { key: 'hook', label: 'Hook', value: 'First 30 seconds', detail: 'Champion + number on screen in the hook; thumbnail promise delivered before 60 seconds; first ranked item before 90 seconds.' }
];

const QA_CHECKLIST = [
  { key: 'resolution', label: 'Resolution verified (master 1920×1080/30fps; upload resolution stated plainly)' },
  { key: 'sync', label: 'A/V sync verified on the rendered file' },
  { key: 'subtitles', label: 'Burned-in subtitles present and synced' },
  { key: 'thumbnail', label: 'Thumbnail readable at small/phone size, hero not cut' },
  { key: 'metadata', label: 'Title, description and tags set (tags within 500 characters)' },
  { key: 'disclosure', label: 'AI / altered-content disclosure ON' }
];

function qaState(item) {
  const qa = (item && item.qa) || {};
  const done = QA_CHECKLIST.filter((c) => qa[c.key]).length;
  return { done, total: QA_CHECKLIST.length, complete: done === QA_CHECKLIST.length,
           missing: QA_CHECKLIST.filter((c) => !qa[c.key]).map((c) => c.label) };
}

// Upload stage gate: moving INTO Upload (or beyond) needs a complete
// checklist, unless an override reason is typed — and the override is logged.
function uploadGate(item, targetStage, stages) {
  const uploadIdx = stages.indexOf('Upload');
  const targetIdx = stages.indexOf(targetStage);
  if (targetIdx < uploadIdx) return { allowed: true };
  const st = qaState(item);
  if (st.complete) return { allowed: true };
  return { allowed: false, missing: st.missing,
    message: `Quality Gate: QA checklist incomplete (${st.done}/${st.total}). Missing: ${st.missing.join('; ')}. Complete it, or override with a typed reason (logged).` };
}

module.exports = { QUALITY_STANDARDS, QA_CHECKLIST, qaState, uploadGate };
