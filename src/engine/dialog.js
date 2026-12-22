// Dialog box.
// ---------- Dialog ----------
const dlg = document.getElementById('dialog'), whoEl = document.getElementById('who'), lineEl = document.getElementById('line');
const itemEl = document.getElementById('item'), moreText = document.getElementById('moreText');
const answers=dlg.querySelector('.answers');
const [laterButton,acceptButton]=answers.children;
laterButton.onclick=()=>advance(false);
acceptButton.onclick=()=>advance(true);
let shownItem = null;
function renderMessageItem(item){
  itemEl.hidden = !item;
  if (item) {
    loadPictureAtlas(itemPictures[item.k]);
    itemEl.innerHTML = ITEM_ART[item.k] + (item.n ? '<span class="count">×'+item.n+'</span>' : '');
  }
}
function showLine(){
  const D = S.dialog, L = D.lines[D.i];
  lineEl.textContent = L.text;
  const key = L.item ? L.item.k + ':' + (L.item.n||'') : null;
  if (key !== shownItem) {
    shownItem = key;
    renderMessageItem(L.item);
  }
  const last = D.i === D.lines.length - 1;
  dlg.classList.toggle('last', last);
  answers.hidden=!(last && D.choice);
  moreText.parentElement.hidden=!answers.hidden;
  if (!answers.hidden) acceptButton.textContent=D.choice;
  moreText.textContent = D.voiced ? (last ? 'Tap to close' : 'Tap to continue') : 'Tap to retry';
  whoEl.textContent = speakerName(L.speaker);
  if (D.voiced) voiceLine(L);
}
const speakerName = id => (CAST.speakers[id] || {}).name ?? id;
// Lines are { id, speaker, text, item } objects from the story script.
function openDialog(lines, after, voiced = true, choice){
  if (!lines.length) { after && after(); return; }
  S.dialog = { id: lines[0].speaker, lines, i:0, after, voiced, choice };
  clearGoal(); shownItem = undefined; preloadVoices(lines);
  dlg.hidden = false; chime([520,700],0.08); showLine();
}
function advance(answer){
  const D = S.dialog; if (!D) return;
  // A tap to continue, including a second tap on the scenery, cannot say yes.
  if (D.choice && D.i===D.lines.length-1){
    if (typeof answer!=='boolean') return;
    if (!answer) D.after=null;
    if (answers.contains(document.activeElement)) document.activeElement.blur();
  }
  D.i++;
  if (D.i >= D.lines.length){ dlg.hidden = true; S.dialog = null; stopVoice(); D.after && D.after(); renderQuests(); return; }
  showLine();
}
// Hosted builds keep conversation text in scene bundles. The index also handles
// cross-scene dialogue, such as a friend on the island mentioning the cove.
const conversations = { ...EMBEDDED_DIALOGUE };
const dialogueLoads = new Map();
const hostedDialogue = Object.keys(DIALOGUE_INDEX).length > 0;
let pendingDialogue;
function loadSceneDialogue(scene){
  if (!hostedDialogue) return Promise.resolve();
  if (!dialogueLoads.has(scene)) {
    const load = fetch(`assets/dialogue-${scene}.json`).then(response => {
      if (!response.ok) throw new Error(`Dialogue for ${scene}: HTTP ${response.status}`);
      return response.json();
    }).then(chunk => Object.assign(conversations, chunk)).catch(error => {
      dialogueLoads.delete(scene);
      throw error;
    });
    dialogueLoads.set(scene, load);
  }
  return dialogueLoads.get(scene);
}
function dialogueScene(id){ return conversations[id] ? undefined : DIALOGUE_INDEX[id]; }
function convo(id){
  const c = conversations[id];
  if (!c) { console.warn('Missing conversation in script.json:', id); return []; }
  return c.lines.map(l => ({ ...l, speaker: l.speaker || c.speaker }));
}
function offer(ids, choice, accept){
  dragging=false;
  for (const k in keys) keys[k]=false;
  speak(ids,accept,choice);
}
function speak(ids, after, choice){
  const names = [].concat(S.mailLines||[],ids).filter(Boolean);
  if (pendingDialogue === S) return;
  const scenes = new Set(names.map(dialogueScene).filter(Boolean));
  const show = () => openDialog(names.flatMap(convo), after, true, choice);
  if (!scenes.size) { show(); return; }
  const state = pendingDialogue = S;
  clearGoal();
  Promise.all([...scenes].map(loadSceneDialogue)).then(() => {
    if (pendingDialogue === state) pendingDialogue = undefined;
    if (S === state) show();
  }).catch(error => {
    console.warn(error);
    if (pendingDialogue === state) pendingDialogue = undefined;
    if (S === state) openDialog([{ speaker: '', text: 'Couldn’t load this conversation.' }],
      () => speak(names, after, choice), false);
  });
}
function playConversationVoice(id){
  if (!voiceOn) return;
  const scene = dialogueScene(id);
  if (!scene) { voiceLine(convo(id)[0]); return; }
  const state = S, token = voiceTok;
  loadSceneDialogue(scene).then(() => {
    if (S === state && voiceTok === token) voiceLine(convo(id)[0]);
  }).catch(console.warn);
}
dlg.addEventListener('pointerdown', e => { e.stopPropagation(); if (!answers.contains(e.target)) advance(); });
