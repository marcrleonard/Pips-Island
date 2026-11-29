// Chimes and voice playback.
// ---------- Audio ----------
let actx = null;
function chime(notes=[660,880], dur=0.12){
  try {
    actx = actx || new (window.AudioContext||window.webkitAudioContext)();
    notes.forEach((f,i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      const t0 = actx.currentTime + i*dur;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0+dur*1.8);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0+dur*2);
    });
  } catch(e){}
}
let voiceOn = true;
const voiceBtn = document.getElementById('voice');
voiceBtn.addEventListener('click', e => {
  e.stopPropagation(); voiceOn = !voiceOn;
  voiceBtn.classList.toggle('off', !voiceOn);
  voiceBtn.setAttribute('aria-label', voiceOn ? 'Read aloud on' : 'Read aloud off');
  if (!voiceOn) stopVoice(); else if (S.dialog) voiceLine(S.dialog.lines[S.dialog.i]);
});
// Voice lines. A recorded file is used when audio/manifest.json lists it (tools/voice_lines.py
// writes that list); otherwise the browser's built-in voice reads the line, pitched per speaker.
const AUDIO_FILES = new Set(AUDIO_MANIFEST.files || []);
const AUDIO_EXT = AUDIO_MANIFEST.ext || 'mp3';
const lineAudioPath = l => `audio/voice/${l.speaker}/${l.id}.${AUDIO_EXT}`;
// Recorded lines play through Web Audio, not <audio> elements. iPhones refuse to start an <audio> element
// outside a tap (a friend who starts talking as Pip walks up), which used to fall back to the robotic
// built-in voice; one audio context unlocked by the first tap plays everything after it.
const ac = () => actx = actx || new (window.AudioContext||window.webkitAudioContext)();
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch(e){}   // play even with the ringer switch off
['pointerdown','touchend','click','keydown'].forEach(ev => addEventListener(ev, () => {
  try { const a = ac(); if (a.state !== 'running') a.resume(); } catch(e){}
}, { capture: true, passive: true }));
// Recordings are downloaded once and kept compressed (all of them together are a few MB); each is decoded only
// when it is about to play, and only the most recent decodes are kept, so phones don't run out of memory.
const AUDIO_VERSIONS = AUDIO_MANIFEST.versions || {};
const voiceRaw = new Map(), voiceDec = new Map();
let voiceSrc = null, voiceTok = 0;
function fetchVoice(path){
  const url = AUDIO_VERSIONS[path] ? `${path}?v=${AUDIO_VERSIONS[path]}` : path;
  // The ?v= tag busts caches on GitHub Pages; some hosts (claude.ai previews) only serve the plain path, so retry without it.
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  if (!voiceRaw.has(path)) voiceRaw.set(path, get(url).catch(e => url === path ? Promise.reject(e) : get(path))
    .catch(e => { voiceRaw.delete(path); throw e; }));
  return voiceRaw.get(path);
}
function loadVoice(path){
  if (voiceDec.has(path)) return Promise.resolve(voiceDec.get(path));
  return fetchVoice(path)
    .then(b => new Promise((ok, no) => ac().decodeAudioData(b.slice(0), ok, no)))   // decoding consumes its buffer
    .then(buf => { voiceDec.set(path, buf); if (voiceDec.size > 24) voiceDec.delete(voiceDec.keys().next().value); return buf; });
}
// Once the game starts, download every recording in the background, a few at a time, so lines play straight away.
// Pip and Bramble talk the most, so theirs come first.
let voicesPreloading = false;
function preloadAllVoices(){
  if (voicesPreloading || !AUDIO_FILES.size) return; voicesPreloading = true;
  const first = p => /\/(pip|owl)\//.test(p) ? 0 : 1;
  const list = [...AUDIO_FILES].sort((a, b) => first(a) - first(b));
  let i = 0;
  const next = () => { if (i < list.length) fetchVoice(list[i++]).catch(() => {}).finally(next); };
  for (let k = 0; k < 4; k++) next();
}
function preloadVoices(lines){ for (const l of lines) if (l.id && AUDIO_FILES.has(lineAudioPath(l))) loadVoice(lineAudioPath(l)).catch(() => {}); }
function stopVoice(){
  voiceTok++;
  try { speechSynthesis.cancel(); } catch(e){}
  if (voiceSrc) { try { voiceSrc.stop(); } catch(e){} voiceSrc = null; }
}
function say(text, who){
  if (!voiceOn) return;
  try {
    stopVoice();
    const v = (CAST.speakers[who] || {}).voice || {};
    const u = new SpeechSynthesisUtterance(text);
    u.rate = v.rate || 0.88; u.pitch = v.pitch || 1;
    speechSynthesis.speak(u);
  } catch(e){}
}
function voiceLine(l){
  if (!voiceOn || !l) return;
  stopVoice();
  if (!(l.id && AUDIO_FILES.has(lineAudioPath(l)))) return say(l.text, l.speaker);
  const tok = voiceTok;
  loadVoice(lineAudioPath(l)).then(buf => {
    if (tok !== voiceTok || !voiceOn) return;
    const a = ac(); if (a.state !== 'running') a.resume();
    const src = a.createBufferSource(); src.buffer = buf; src.connect(a.destination); src.start(); voiceSrc = src;
  }).catch(() => { if (tok === voiceTok) say(l.text, l.speaker); });
}
