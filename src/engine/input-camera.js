// Tap, drag, keys, camera size.
// ---------- Input ----------
const keys = {};
addEventListener('keydown', e => {
  if (recipe.open || reader.open || library.open || S.climbing!=null || dayMenu.open || e.target.closest?.('button') || e.defaultPrevented) return;
  if (running && S.scene==='echo' && !S.dialog && !S.trans && (e.key===' '||e.key==='Enter')){
    const i=echoPools.findIndex(x=>d2(S.player.x,S.player.y,x,194)<45);
    if(i>=0){ e.preventDefault(); setGoal(echoPools[i],125); return; }
  }
  if (running && S.scene==='workshop' && !S.dialog && !S.trans && (e.key===' '||e.key==='Enter')){
    const {x,y}=S.player;
    if (y<219){ S.digTarget=null; setGoal(x,Math.min(y,190)); e.preventDefault(); return; }
  }
  if (running && S.scene==='nursery' && !S.dialog && !S.trans && !S.ending && (e.key===' '||e.key==='Enter')){
    if (startNearbyBath()) { e.preventDefault(); return; }
  }
  if (running && S.scene==='home' && !S.dialog && !S.trans && (e.key===' '||e.key==='Enter')){
    if (pickKeepsake()) { e.preventDefault(); return; }
  }
  if (S.dialog && (e.key===' '||e.key==='Enter')) {
    e.preventDefault();
    if (!answers.hidden) { if (!e.repeat) acceptButton.focus(); }
    else advance();
    return;
  }
  if (S.picnic && !S.picnic.bedtime && (e.key==='Enter'||e.key===' ')){
    e.preventDefault();if(!e.repeat)supperTap({x:supperX,y:supperY});return;
  }
  keys[e.key.toLowerCase()] = true;
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let dragging = false;
function toWorld(e){ const r = cvs.getBoundingClientRect(); return { x: cam.x + (e.clientX - r.left)/cam.z, y: cam.y + (e.clientY - r.top)/cam.z }; }
cvs.addEventListener('pointerdown', e => {
  if (S.dialog) { advance(); return; }
  if (S.picnic && !S.picnic.bedtime)return supperTap(toWorld(e));
  if (S.picnic?.bedtime && !S.trans && S.climbing==null){
    dragging=true;
    const p=toWorld(e);
    setGoal(p.x,p.y);
    lastRepath=performance.now();
    return;
  }
  if (S.ending || S.climbing!=null) return;
  dragging = true; const p = toWorld(e);
  touchScenery(p);
  for (const n of S.npcs) {
    if (n.scene !== S.scene) continue;
    // The branch and its hint bubble sit well away from the walkable trunk.
    const perch = n.perch && n.talkAt;
    const branch=perch && p.x>n.talkAt.x+14 && p.x<n.x+55 && p.y>n.y-85 && p.y<n.y+50;
    const envelope=mailFor(n.id) && d2(p.x,p.y,n.x,n.y-MARK_Y[n.id]-9)<28;
    if (!branch && !envelope && d2(p.x,p.y,n.x,n.y - (perch ? 25 : 0)) >= 50) continue;
    n.near = false;
    n.tapped = true;
    if (perch) {
      p.x = n.x-32;
      p.y = n.talkAt.y+17;
      break;
    }
    if (envelope) {
      p.x=n.x; p.y=n.y;
      break;
    }
  }
  setGoal(p.x, p.y); lastRepath = performance.now();
});
let lastRepath = 0;
cvs.addEventListener('pointermove', e => {
  if (!dragging || S.dialog || S.trans || (S.ending && !S.picnic?.bedtime)) return;
  const now = performance.now(); if (now - lastRepath < 120) return;
  lastRepath = now; const p = toWorld(e); setGoal(p.x, p.y);
});
addEventListener('pointerup', () => dragging = false);

// ---------- Camera ----------
const cam = { x:0, y:0, z:1, vw:0, vh:0, snap:true };
let DPR = 1;
function resize(){
  DPR = Math.min(window.devicePixelRatio||1, 2);
  cvs.width = innerWidth*DPR; cvs.height = innerHeight*DPR;
  cam.baseZ = Math.max(0.62, Math.min(1.35, Math.min(innerWidth, innerHeight)/640));
  if (!(typeof S !== 'undefined' && S && S.show)) cam.z = cam.baseZ;
  cam.vw = innerWidth/cam.z; cam.vh = innerHeight/cam.z;
}
addEventListener('resize', resize);

