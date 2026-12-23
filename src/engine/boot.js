// Main loop and start buttons.
// ---------- Loop ----------
let last = performance.now(), running = false, sceneLoad, sceneDay;
const loadingPanel = document.getElementById('loading');
const loadingLabel = document.getElementById('loading-label');
const loadingBar = document.getElementById('loading-progress');

function showSceneLoading(load){
  const waiting = load && load.done < load.total;
  loadingPanel.hidden = !waiting;
  if (!waiting) {
    loadingPanel.classList.remove('opening');
    return;
  }
  const label = 'Loading ' + sceneLabels[load.scene];
  if (loadingLabel.textContent !== label) loadingLabel.textContent = label;
  loadingBar.max = load.total;
  loadingBar.value = load.done;
}
function frame(now){
  const dt = Math.min(0.05, (now-last)/1000); last = now;
  soundscape();
  if (clearingOpen){ stepClearing(dt); draw(); requestAnimationFrame(frame); return; }
  if (dayMenu.open || reader.open || library.open || recipe.open) { requestAnimationFrame(frame); return; }
  if (running && (sceneDay !== S.day ||
      (sceneLoad?.scene !== S.scene && !(joinedLand(sceneLoad?.scene) && joinedLand(S.scene))))) {
    sceneLoad = S.trans?.swapped ? S.trans.load : prepareScene(S.scene);
    sceneDay = S.day;
  }
  if (running && pendingDialogue !== S && (S.trans || sceneLoad.done === sceneLoad.total)) {
    update(dt); autosave(dt);
    if (!S.trans) warmGrid(S.scene, 3);
  }
  const transition = S.trans;
  showSceneLoading(transition ? (!transition.swapped && transition.t >= (transition.half || 0.4) && transition.load)
                               : running && sceneLoad);
  draw();
  requestAnimationFrame(frame);
}

function begin(){
  const title = document.getElementById('title');
  if (!title.hidden) loadingPanel.classList.add('opening');
  title.hidden = true;
  running = true;
  chime([523,659,784],0.1);
}
const saved = readSave();
if (saved) {
  document.getElementById('start').textContent = 'Keep playing';
  document.getElementById('newgame').hidden = false;
}
document.getElementById('start').addEventListener('click', () => {
  if (!saved) resetSoundChoices();
  begin();
  // Testing shortcut: open the game with #day2 at the end of the link to start on Day 2
  if (location.hash === '#day2') { startDay2(); return; }
  if (location.hash === '#day3') { startDay3(); return; }
  if (location.hash === '#day4') { startDay4(); return; }
  if (location.hash === '#day6') { startDay6(); return; }
  if (location.hash === '#day5') { startDay5(); return; }
  if (saved) {
    restoreSave(saved);
    if(saved.picnic)return;
    if (saved.progress) gameDelay(() => speak('pip.welcome'), 400);
    else if (saved.day >= 2) gameDelay(() => speak(`pip.day${saved.day}.start`), 400);
    else gameDelay(() => speak('pip.start'), 400);
    return;
  }
  gameDelay(() => speak('pip.start'), 400);
});
document.getElementById('newgame').addEventListener('click', () => openDayMenu(1));
document.getElementById('wake').addEventListener('click', () => startDay(S.day + 1));
document.getElementById('again').addEventListener('click', () => openDayMenu(1));

resize(); init(); requestAnimationFrame(frame);
