// The same picker is available before play, during conversations and on end cards.
const dayMenu = document.getElementById('day-menu');
const dayList = document.getElementById('days');
const menuHeading = document.getElementById('menu-heading');
const dayConfirm = document.getElementById('day-confirm');
const dayGo = document.getElementById('day-go');
const dayCancel = document.getElementById('day-cancel');
const jumpList = document.getElementById('jumps');
const jumpOpen = document.getElementById('jump-open');
let selectedDay;

function openDayMenu(day){
  dragging = false;
  for (const k in keys) keys[k] = false;
  const current = running ? S.day : saved?.day;
  dayList.replaceChildren();
  STORY.dayMenu.forEach(([label, icon, destinations], index) => {
    const n = index + 1, button = document.createElement('button');
    if (n === current) button.setAttribute('aria-current', 'true');
    button.innerHTML = `<span aria-hidden="true">${ICONS[icon]}</span><span><small>Day ${n}${n === current ? ' · Current' : ''}</small>${label}<span class="destinations">${destinations}</span></span>`;
    button.addEventListener('click', () => chooseDay(n));
    dayList.appendChild(button);
  });
  chooseDay(day);
  dayMenu.showModal();
  dayMenu.scrollTop = 0;
  if (actx) actx.suspend().catch(() => {});
}

function chooseDay(day){
  selectedDay = day;
  document.getElementById('sound-controls').hidden = !running || !!day;
  dayList.hidden = !!day;
  jumpOpen.hidden = !!day;
  jumpList.hidden = true;
  dayConfirm.hidden = !day;
  menuHeading.textContent = !day ? 'Choose a day' : day === 1 ? 'Start over?' : `Start Day ${day}?`;
  dayGo.textContent = day === 1 ? 'Start over' : `Start Day ${day}`;
  dayCancel.textContent = day ? 'Cancel' : running && !S.finished ? 'Keep playing' : 'Back';
  dayCancel.classList.toggle('ghost', !!day);
  if (dayMenu.open) dayCancel.focus();
}

function closeDayMenu(){
  dayMenu.close();
  // Closing a modal restores focus to its opener. Enter belongs to the game again.
  document.getElementById('gear').blur();
  if (actx) actx.resume().catch(() => {});
}
document.getElementById('gear').addEventListener('click', () => openDayMenu());
dayCancel.addEventListener('click', () => jumpList.hidden ? closeDayMenu() : chooseDay());
dayMenu.addEventListener('cancel', e => { e.preventDefault(); closeDayMenu(); });
dayMenu.addEventListener('click', e => { if (e.target === dayMenu) closeDayMenu(); });
// Clear away whatever was on screen before starting somewhere new.
function leaveGame(){
  stopVoice();
  closeDayMenu();
  dlg.hidden = true;
  document.getElementById('end').hidden = true;
  if (mapEl.classList.contains('big')) toggleMap();
  sceneLoad = undefined;
}
// The day menu's second level: key places on each day, for testing (JUMPS in the story's jumps.js).
function showJumps(){
  menuHeading.textContent = 'Jump to a place';
  document.getElementById('sound-controls').hidden = dayList.hidden = jumpOpen.hidden = true;
  jumpList.hidden = false;
  if (!jumpList.childElementCount) {
    const note = document.createElement('p');
    note.textContent = 'For testing. Missions you finished today stay done.';
    jumpList.append(note);
    JUMPS.forEach((places, index) => {
      const day = index + 1, title = document.createElement('h3'), row = document.createElement('div');
      title.textContent = `Day ${day}`;
      for (const [label, spot] of places) {
        const button = document.createElement('button');
        button.textContent = label;
        button.addEventListener('click', () => {
          const home = running ? S.home : saved?.home;
          // Jumping within today keeps the missions already done, and the jump is saved like normal play.
          const now = running ? (saveSnapshot() || readSave()) : saved;
          const keep = now?.day === day ? now.progress : null;
          leaveGame();
          saveHeld = false;
          jumpTo(day, spot, home, keep);
          resize();
          begin();
        });
        row.append(button);
      }
      jumpList.append(title, row);
    });
  }
  dayCancel.textContent = 'Back';
  dayMenu.scrollTop = 0;
}
jumpOpen.addEventListener('click', showJumps);
dayGo.addEventListener('click', () => {
  const replay = selectedDay === 1 && S.finished;
  leaveGame();
  const morning = { day: selectedDay, progress: null };
  if (selectedDay>1) morning.home=saveHeld ? readSave()?.home : running ? S.home : saved?.home;
  saveHeld = false;
  if (selectedDay === 1) resetSoundChoices();
  restoreSave(morning);
  resize();
  begin();
  saveNow(morning);
  const intro = replay ? 'pip.again' : S.day === 1 ? 'pip.start' : `pip.day${S.day}.start`;
  gameDelay(() => speak([intro, S.day===4 && !S.home.repaired && "pip.home.invite"]), 400);
});
