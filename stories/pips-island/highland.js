// Day 4: "Above the Clouds" — the Cloudtop Highlands.
// A tall vertical scene the player climbs: misty pine switchbacks at the base, a gorge crossed by a rope
// bridge, and a cloud meadow crown at the top, above a sea of clouds. Reached from the island's North Path,
// which stays walled by mist on Days 1-3 and opens on Day 4 (the north wind clears it overnight).
//
// New friends, hosted by Willow the stag (who points Pip at one friend at a time, like Bramble / Captain Puff):
//   * Juniper the fawn  — relight 3 trail lanterns, which clears the low mist (quest 'trail').
//   * Pine the squirrel — gather 3 bridge planks, then the rope bridge drops and the crown opens (quest 'bridge').
//   * Lark the skylark   — catch 4 thistle seeds drifting on the wind up on the crown (quest 'seeds').
// ---------- Puffin... no: the Highlands ----------
const HW = 1700, HH = 2600;
// Explore the whole grassy slope. The rope bridge is the only crossing of the gorge.
const MOUNTAIN = smoothPts([
  [250,260],[430,210],[640,190],[860,195],[1070,220],[1250,280],[1360,440],[1430,700],
  [1470,1000],[1500,1360],[1520,1760],[1480,2120],[1360,2360],[1120,2470],[850,2500],
  [580,2470],[360,2360],[240,2120],[200,1760],[190,1360],[210,1000],[220,640],[220,420]]);
// Grassy crown cap (the open meadow at the top). Its top edge reaches the summit, so above the grass is sky.
const CROWN = smoothPts([[330,300],[470,212],[700,196],[930,206],[1130,258],[1300,470],[1335,700],[1285,900],
  [1080,992],[820,1002],[560,986],[360,900],[295,680],[300,470]]);
const GORGE = { y0: 1010, y1: 1170 };
// the walkable bridge span reaches a little past the gorge at both ends, so it connects cleanly to the crown
// above and the landing below (the drawn bridge still sags across the gorge itself)
const BRIDGE = { x0: 812, x1: 898, y0: GORGE.y0 - 40, y1: GORGE.y1 + 40 };
// The shallow stream runs down the east side of the Highlands and crosses the gorge.
const HIGHLAND_STREAM = { x: 1240, w: 64, lip: 980, y1: 2060 };
const streamX = y => HIGHLAND_STREAM.x + 10 * ((y - HIGHLAND_STREAM.lip) / (HIGHLAND_STREAM.y1 - HIGHLAND_STREAM.lip));   // drifts gently right down the slope
// The trail is a smooth winding curve (Catmull-Rom through control points): it meanders up the slope in flowing
// bends, running straight only through the gorge (the bridge). Everything else hangs off this one curve.
function catmullRom(pts, steps){
  const out = [], n = pts.length, P = i => pts[Math.max(0, Math.min(n-1, i))];
  for (let i=0;i<n-1;i++){ const p0=P(i-1), p1=P(i), p2=P(i+1), p3=P(i+2);
    for (let k=0;k<steps;k++){ const t=k/steps, t2=t*t, t3=t2*t;
      out.push([0.5*(2*p1[0] + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
                0.5*(2*p1[1] + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]); } }
  out.push(pts[n-1]); return out;
}
const TRAIL_CTRL = [[855,2440],[728,2290],[716,2096],[884,1958],[930,1766],[786,1620],[648,1468],[702,1300],
  [852,1198],[855,1066],[855,952],[792,792],[688,616],[760,484]];
const TRAIL = catmullRom(TRAIL_CTRL, 10);
const TRAIL_W = 60;                                       // how wide the walkable path is
const trailPt = f => TRAIL[Math.max(0, Math.min(TRAIL.length-1, Math.round(f*(TRAIL.length-1))))];
const TRAIL_LANDINGS = [[930,1766],[648,1468]];           // the two bends (flat dirt landings)
const H_CLEARINGS = [[855,2350,136],[930,1766,80],[648,1468,80],[855,1210,100]];
const H_LANTERNS = [[930,1766],[648,1468], trailPt(0.11)];   // two on the bends, one lower on the curve
// Wind caught one by the lower nook, one on the stream bank and one by the west pines.
const H_PLANKS = [[507,2198],[1156,1640],[433,1310]];
const SEED_SPOTS = [[560,560],[980,520],[760,760],[1140,680]];  // where thistle seeds drift on the crown
const CAIRN = { x: 1160, y: 452 };
// rocky outcrops that frame the path and wall the slope (off-path; decoration)
const H_ROCKS = [[585,2150,44],[1010,1960,48],[560,2330,30],[392,1560,38],[998,1452,42],[600,1214,34],
  [1050,1236,40],[468,760,34],[1138,740,30],[300,1240,34],[1120,1560,38]];
// pines dotted over the grassy slope, framing the trail — kept well clear of the stream channel
const H_PINES = [[300,2280,1.1],[460,2120,0.95],[250,1900,1],[560,1720,0.9],[300,1500,0.95],[380,1250,0.9],
  [300,900,0.8],[1080,2200,1],[1360,2000,0.9],[1110,1760,0.95],[1380,1500,0.85],[1050,1300,0.9],
  [1400,900,0.8],[1000,820,0.8],[640,2060,0.85]];
const H_THRIFT = [[420,620,1],[560,700,0.8],[700,560,0.9],[960,640,0.9],[1100,560,0.8],[840,860,1],
  [1180,820,0.8],[500,860,0.9],[1000,880,0.8],[680,400,0.8],[920,400,0.8]];
const HILL_ENTRY = { x: 855, y: 2360 };   // where Pip arrives when he climbs up
const HILL_EXIT = { x: 855, y: 2460 };    // walk to the base of the trail to climb back down to the island
const WILLOW_SPOT = { x: 792, y: 2318 };
const PICNIC = { x: 760, y: 560 };        // the crown picnic at the end of the day

const inGorge = (x,y) => y > GORGE.y0 && y < GORGE.y1;
const onBridge = (x,y) => x > BRIDGE.x0+8 && x < BRIDGE.x1-8 && y > BRIDGE.y0 && y < BRIDGE.y1;
const onTrailPath = (x,y) => { for (let i=0;i<TRAIL.length-1;i++) if (segD(x,y,TRAIL[i][0],TRAIL[i][1],TRAIL[i+1][0],TRAIL[i+1][1]) < TRAIL_W) return true; return false; };
const inClearing = (x,y) => H_CLEARINGS.some(([cx,cy,r]) => d2(x,y,cx,cy) < r);
// Burrow-mound nooks beside the path (drawn in the foliage bake, solid to walk into)
const H_NOOKS = [[1080,1690,0.9],[560,2150,1.05]];
// Only things that look solid block you: rocks, pines, the cairn, the burrow mounds. Open grass is walkable —
// the path is a guide, not a wall.
function highlandBlocked(x,y){
  if (d2(x,y,CAIRN.x,CAIRN.y) < 30) return true;
  for (const [rx,ry,r] of H_ROCKS) if (d2(x,y,rx,ry) < r*0.75) return true;
  for (const [px,py,s] of H_PINES) if (d2(x,y,px,py) < 18*s) return true;
  for (const [nx,ny,s] of H_NOOKS) if (d2(x,y,nx,ny) < 40*s) return true;
  return false;
}
function highlandWalkable(x,y){
  if (S.bridge && onBridge(x,y)) return true;
  if (inGorge(x,y)) return false;                                     // the gorge: only the bridge crosses it
  if (y<180 || y>HH-66) return false;
  if (!insidePoly(MOUNTAIN,x,y,16) && !(Math.abs(x-850)<365 && (y<360 || y>2250))) return false;
  if (y > HIGHLAND_STREAM.lip - 20 && y < HIGHLAND_STREAM.y1 && Math.abs(x - streamX(y)) < HIGHLAND_STREAM.w/2 + 12) return false;   // the stream
  return !highlandBlocked(x,y);
}

// lower mist clears as the trail lanterns are lit (0 lanterns -> thick, 3 -> clear)
const mistLevel = () => S.hLit ? 1 - S.hLit.filter(Boolean).length / 3 : 1;

function updateHighland(dt){
  const P = S.player, q = S.quests;
  // climb back down to the island
  const de = d2(P.x,P.y,HILL_EXIT.x,HILL_EXIT.y);
  if (de > 70) S.hExitArmed = true;
  if (S.hExitArmed && de < 34 && !S.dialog && !S.trans && !eveningLocked()) goTo('island');
  // relight trail lanterns by walking up to them
  for (const L of S.hLanterns) {
    if (!L.lit && d2(P.x,P.y,L.x,L.y) < 52 && !S.dialog) {
      L.lit = true; S.hLit[L.i] = true; q.trail.lit++; chime([784,988,1175],0.09); renderQuests();
      earlyFind('trail','juniper','pip.early.trail');
      pop(L.x, L.y-48, `${q.trail.lit} lantern${q.trail.lit===1?'':'s'} lit`);
      if (q.trail.lit===3 && q.trail.state!=='done') gameDelay(() => { if (!S.dialog && q.trail.state!=='done') speak(q.trail.state==='new' ? 'pip.trail.all.early' : 'pip.trail.all'); }, 600);
    }
  }
  // pick up bridge planks
  for (const pk of S.hPlanks) {
    if (!pk.taken && d2(P.x,P.y,pk.x,pk.y) < 50 && !S.dialog) {
      pk.taken = true; q.bridge.have++; chime([660,880],0.09); renderQuests();
      earlyFind('bridge','pine','pip.early.plank');
      pop(pk.x, pk.y-40, `${q.bridge.have} plank${q.bridge.have===1?'':'s'}`);
      if (q.bridge.have===3 && q.bridge.state!=='done') gameDelay(() => { if (!S.dialog && q.bridge.state!=='done') speak(q.bridge.state==='new' ? 'pip.plank.all.early' : 'pip.plank.all'); }, 600);
    }
  }
  // thistle seeds drift on the wind; catch one by being near it
  for (const sd of S.seeds) {
    if (sd.caught) continue;
    sd.a += dt * sd.sp;
    sd.px = sd.x + Math.cos(sd.a) * sd.rx + Math.sin(sd.a*0.7) * 14;
    sd.py = sd.y + Math.sin(sd.a*1.3) * sd.ry - (S.t*18 % 40 - 20) * 0.15;
    if (d2(P.x, P.y - 26, sd.px, sd.py) < 46 && !S.dialog) {
      sd.caught = true; q.seeds.have++; chime([988,1319,1568],0.08); renderQuests();
      earlyFind('seeds','lark','pip.early.seed');
      pop(sd.px, sd.py-24, `${q.seeds.have} seed${q.seeds.have===1?'':'s'}`);
      if (q.seeds.have===4 && q.seeds.state!=='done') gameDelay(() => { if (!S.dialog && q.seeds.state!=='done') speak(q.seeds.state==='new' ? 'pip.seeds.all.early' : 'pip.seeds.all'); }, 600);
    }
  }
  // friends that have somewhere to be amble there (the ending walk is driven by update.js's ending loop instead,
  // so don't double-step them here)
  if (!S.ending) S.npcs.forEach(n => { if (n.scene==='highland' && n.route) stepNpc(n, dt, 70); });
  S.sparks.forEach(p => { p.t += dt; p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 50*dt; });
  S.sparks = S.sparks.filter(p => p.t < p.life);
  if (S.bridgeDrop > 0) S.bridgeDrop = Math.max(0, S.bridgeDrop - dt);
}
function dropBridge(){
  if (S.bridge) return;
  S.bridge = true; S.bridgeDrop = 1.2;
  delete grids.highland;
  chime([392,523,659,784],0.14);
  pop((BRIDGE.x0+BRIDGE.x1)/2, BRIDGE.y0-10, 'The bridge drops!');
}

// ---------- Highland art ----------
function drawHighlandSky(){
  // sky-ground backdrop: golden near the crown, cooler toward the misty base. The surround beyond the world
  // reads from the top-left corner (see blitGround), so keep that a soft sky blue.
  const g = ctx.createLinearGradient(0,0,0,HH);
  g.addColorStop(0,'#bfe0ea'); g.addColorStop(0.16,'#d8ead0'); g.addColorStop(0.33,'#f1e6c4');
  g.addColorStop(0.5,'#e8ddc6'); g.addColorStop(0.72,'#cdd6d2'); g.addColorStop(0.9,'#c2d0cf'); g.addColorStop(1,'#bcccce');
  ctx.fillStyle = g; ctx.fillRect(0,0,HW,HH);
  // soft sun glow upper-left
  let rg = ctx.createRadialGradient(360,320,20,360,320,640); rg.addColorStop(0,'rgba(255,246,214,.7)'); rg.addColorStop(1,'rgba(255,246,214,0)');
  ctx.fillStyle = rg; ctx.fillRect(0,0,HW,1100);
  // far isles poking through the horizon of cloud, far below (the cove & Puffin Isle)
  const isle = (x,y,s,grassy) => { ctx.fillStyle='#9fb6b8'; polyPath(smoothPts([[x-150*s,y+12],[x-80*s,y-28*s],[x+10*s,y-42*s],[x+90*s,y-26*s],[x+150*s,y+12]])); ctx.fill();
    if (grassy) { ctx.fillStyle='#8fae86'; polyPath(smoothPts([[x-110*s,y-6],[x-30*s,y-30*s],[x+60*s,y-26*s],[x+110*s,y-2]])); ctx.fill(); } };
  isle(430,2360,0.8,1); isle(1250,2330,0.9,1); isle(760,2420,0.6,1);
  // a high cloud layer the summit rises into: distant peaks on the horizon, then soft cloud tops above the crown
  ctx.fillStyle='rgba(150,170,172,.45)';
  [[120,150,60],[1560,160,70],[1640,120,44]].forEach(([x,y,s]) => { ctx.beginPath(); ctx.moveTo(x-s,y+10); ctx.lineTo(x-s*0.3,y-s*0.5); ctx.lineTo(x+s*0.3,y-s*0.6); ctx.lineTo(x+s,y+10); ctx.closePath(); ctx.fill(); });
  const Rc = rng(203);
  for (let i=0;i<16;i++){ const x=Rc()*HW, y=96+(Rc()-0.5)*90, w=130+Rc()*170, h=w*0.3;
    ctx.fillStyle=`rgba(252,253,252,${0.5+Rc()*0.4})`; ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,Math.PI*2); ctx.fill(); }
  // the static part of the sea of clouds at the base
  const R = rng(88);
  for (let i=0;i<40;i++){ const x=R()*HW, y=2180+R()*420, w=100+R()*200, h=w*(0.32+R()*0.16);
    ctx.fillStyle = `rgba(${248},${250},${248},${0.6+R()*0.4})`; ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,Math.PI*2); ctx.fill(); }
}
// little roadside greenery, baked along the path edges
function hTuft(x,y){ ctx.strokeStyle='#6f9e55'; ctx.lineWidth=2.4; ctx.lineCap='round';
  for (let i=-2;i<=2;i++){ ctx.beginPath(); ctx.moveTo(x+i*3,y); ctx.lineTo(x+i*4,y-11-Math.abs(i)); ctx.stroke(); }
  ctx.strokeStyle='#86b064'; for (let i=-1;i<=1;i++){ ctx.beginPath(); ctx.moveTo(x+i*4,y); ctx.lineTo(x+i*5,y-8); ctx.stroke(); } }
function hFern(x,y){ ctx.strokeStyle=rng(Math.round(x+y))()>0.5?'#5f9150':'#6f9e55'; ctx.lineWidth=2.2; ctx.lineCap='round';
  for (let i=-2;i<=2;i++){ ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+i*7,y-11,x+i*13,y-8+Math.abs(i)*2); ctx.stroke(); } }
function hBloom(x,y){ const c=['#f6c6d0','#ffe08a','#d9c8f2','#fff6e8'][Math.floor(rng(Math.round(x*3+y))()*4)];
  ctx.strokeStyle='#6f9e55'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-9); ctx.stroke();
  for (let k=0;k<5;k++){ const a=k/5*Math.PI*2; circ(x+Math.cos(a)*3,y-9+Math.sin(a)*3,2.2,c); } circ(x,y-9,1.4,'#f4b85a'); }

// ---- lush, varied "cut-paper" plants, layered for depth (Puffin Rock-style overgrowth) ----
const H_GREENS = ['#5f8a4c','#6f9e55','#7fae5f','#4f7a5c','#6a9e78','#7aa860','#55836a'];
function plFan(x,y,s,c){ for (let i=-3;i<=3;i++){ ctx.save(); ctx.translate(x,y); ctx.rotate(i*0.23); ctx.fillStyle = i%2?c:lit(c,0.12);
  ctx.beginPath(); ctx.moveTo(-3.5*s,0); ctx.quadraticCurveTo(-2*s,-28*s,0,-47*s); ctx.quadraticCurveTo(2*s,-28*s,3.5*s,0); ctx.closePath(); ctx.fill(); ctx.restore(); } }
function plBush(x,y,s,c){ for (const [dx,dy,r] of [[-13,-7,15],[13,-7,15],[0,-18,18],[-5,-12,11],[9,-14,10]]) ell(x+dx*s,y+dy*s,r*s,r*0.9*s,c); ell(x-6*s,-18*s+y,9*s,6*s,lit(c,0.3)); }
function plBloom(x,y,s,c){ ctx.strokeStyle=lit(c,-0.3); ctx.lineWidth=1.8*s; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+2*s,y-24*s,x,y-44*s); ctx.stroke();
  const hx=x, hy=y-48*s; circ(hx,hy,8*s,'rgba(240,246,238,.45)'); ctx.strokeStyle='rgba(236,244,234,.85)'; ctx.lineWidth=1*s;
  for (let i=0;i<16;i++){ const a=i/16*Math.PI*2; ctx.beginPath(); ctx.moveTo(hx,hy); ctx.lineTo(hx+Math.cos(a)*9*s,hy+Math.sin(a)*9*s); ctx.stroke(); }
  for (let i=0;i<16;i++){ const a=i/16*Math.PI*2; circ(hx+Math.cos(a)*9*s,hy+Math.sin(a)*9*s,1.3*s,'#fbfdf8'); } }
function plThistle(x,y,s,c){
  if (paintStorySprite('thistle-plant',x,y,1,s)) return;
  ctx.strokeStyle=lit(c,-0.3); ctx.lineWidth=2.4*s; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-42*s); ctx.stroke();
  for (const i of [-1,1]){ ctx.beginPath(); ctx.moveTo(x,y-12*s); ctx.lineTo(x+i*15*s,y-18*s); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x,y-24*s); ctx.lineTo(x+i*11*s,y-32*s); ctx.stroke(); }
  ell(x,y-46*s,7*s,10*s,lit(c,0.15)); ctx.strokeStyle=lit(c,0.35); ctx.lineWidth=1.4*s;
  for (let i=-2;i<=2;i++){ ctx.beginPath(); ctx.moveTo(x+i*3*s,y-54*s); ctx.lineTo(x+i*4.5*s,y-61*s); ctx.stroke(); } circ(x,y-58*s,4*s,'#c98fc4'); }
function plSpike(x,y,s,c){ ctx.strokeStyle=c; ctx.lineWidth=4*s; ctx.lineCap='round'; for (let i=-3;i<=3;i++){ ctx.beginPath(); ctx.moveTo(x+i*4*s,y); ctx.quadraticCurveTo(x+i*5*s,y-32*s,x+i*7*s,y-56*s); ctx.stroke(); } }
function plFern(x,y,s,c){ ctx.strokeStyle=c; ctx.lineCap='round'; for (let i=-2;i<=2;i++){ if (!i) continue; ctx.lineWidth=3*s; ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+i*13*s,y-22*s,x+i*26*s,y-15*s); ctx.stroke();
  ctx.lineWidth=1.4*s; for (let k=1;k<=3;k++){ const t=k/4, px=x+i*26*s*t, py=y-22*s*Math.sin(t*1.9); ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px+i*7*s,py-7*s); ctx.stroke(); } } }
const PLANT_FNS = [plFan,plBush,plBloom,plThistle,plSpike,plFern];
// a grassy mound with little arched burrow holes — a nook along the path
function hNook(x,y,s){
  if (paintStorySprite('highland-nook',x,y,1,s)) return;
  ell(x,y+5,48*s,20*s,'rgba(38,56,34,.2)');
  ell(x,y,46*s,26*s,'#6f9e55'); ell(x-10*s,y-9*s,30*s,15*s,'#7fae5f'); ell(x+16*s,y-6*s,16*s,8*s,'#86b064');
  for (let i=-1;i<=1;i++){ const hx=x+i*22*s, hy=y+4*s; ctx.fillStyle='#2b211c'; ctx.beginPath(); ctx.moveTo(hx-9*s,hy); ctx.quadraticCurveTo(hx-9*s,hy-18*s,hx,hy-18*s); ctx.quadraticCurveTo(hx+9*s,hy-18*s,hx+9*s,hy); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,246,214,.12)'; ctx.beginPath(); ctx.ellipse(hx,hy-4*s,6*s,8*s,0,0,Math.PI*2); ctx.fill(); }
  ctx.strokeStyle='#5f9150'; ctx.lineWidth=2.4*s; ctx.lineCap='round'; for (let i=-3;i<=3;i++){ ctx.beginPath(); ctx.moveTo(x+i*9*s,y-16*s); ctx.lineTo(x+i*10*s,y-27*s); ctx.stroke(); } }
// Foliage grows in patches of a single type with open ground between (so the styles ease in and out instead of
// a different random plant every few pixels), depth-sorted so far patches are small/pale and near ones big/dark.
function drawHighlandFoliage(){
  const R = rng(808);
  const ok = (x,y,m) => insidePoly(MOUNTAIN,x,y,m) && !inGorge(x,y) && !(Math.abs(x-streamX(y)) < HIGHLAND_STREAM.w/2+40 && y>HIGHLAND_STREAM.lip-60);
  // scatter a modest number of patch centres, each one plant type and one colour
  const patches = [];
  for (let i=0;i<46;i++){
    const x = 190 + R()*1320, y = 280 + R()*2160;
    if (!ok(x,y,44)) continue;
    if (onTrailPath(x,y) || inClearing(x,y)) { if (R()<0.75) continue; }     // keep the path mostly clear
    if (insidePoly(CROWN,x,y,24) && R()<0.55) continue;                       // crown stays more open
    const type = Math.floor(R()*PLANT_FNS.length), green = H_GREENS[(type + (R()<0.5?0:3)) % H_GREENS.length];
    patches.push({ x, y, type, green, r: 34+R()*58, n: 3+Math.floor(R()*4) });
  }
  // grow each patch, collect plants, then draw back-to-front
  const plants = [];
  for (const p of patches) for (let k=0;k<p.n;k++){
    const a=R()*6.28, rr=Math.sqrt(R())*p.r, x=p.x+Math.cos(a)*rr, y=p.y+Math.sin(a)*rr*0.7;
    if (!ok(x,y,16) || onTrailPath(x,y)) continue;
    plants.push({ x, y, type:p.type, green:p.green });
  }
  plants.sort((a,b)=>a.y-b.y);
  for (const pl of plants){
    const depth = Math.max(0, Math.min(1, (pl.y-280)/2160)), s = 0.5 + depth*0.85 + R()*0.22;
    const c = depth > 0.58 ? mixHex(pl.green, '#2c4034', (depth-0.58)*0.7) : mixHex(pl.green, '#cfe0d4', (0.5-depth)*0.5);
    PLANT_FNS[pl.type](pl.x, pl.y, s, c);
  }
}
// The slope as overlapping rolling-hill bands that recede into haze (Old Man's Journey): each is a flat green
// plane with a lit crest and a soft shadow where the hill in front of it tucks over — far ones paler and cooler,
// near ones richer and warmer. Gives the terrain real stacked depth instead of one flat plane.
function drawHighlandHills(){
  const R = rng(441), N = 7;
  const crests = Array.from({length:N}, (_,i) => ({ cy: 1030 + i*238, amp: 26+R()*34, ph: R()*6.28, freq: 0.0034+R()*0.0024, amp2: 10+R()*16, ph2: R()*6.28 }));
  const crestY = (w,x) => w.cy + Math.sin(x*w.freq+w.ph)*w.amp + Math.sin(x*w.freq*2.4+w.ph2)*w.amp2;
  const trace = (w,dy=0) => { for (let x=-60;x<=HW+60;x+=22){ const y=crestY(w,x)+dy; x<-40?ctx.moveTo(x,y):ctx.lineTo(x,y); } };
  ctx.save(); polyPath(MOUNTAIN); ctx.clip();
  for (let i=0;i<N;i++){
    const w=crests[i], depth=i/(N-1);
    let c = mixHex('#a9cb8c','#5f8a45', depth);
    c = depth<0.5 ? mixHex(c,'#cfe0d6',(0.5-depth)*0.6) : mixHex(c,'#41603a',(depth-0.5)*0.5);
    ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(-60,HH+60); trace(w); ctx.lineTo(HW+60,HH+60); ctx.closePath(); ctx.fill();
    ctx.lineCap='round';
    ctx.strokeStyle='rgba(38,56,32,.14)'; ctx.lineWidth=28; ctx.beginPath(); trace(w,20); ctx.stroke();   // shade under the crest
    ctx.strokeStyle=lit(c,0.7); ctx.lineWidth=3.5; ctx.beginPath(); trace(w); ctx.stroke();                 // lit crest rim
  }
  ctx.restore();
}
function drawHighlandStatic(){
  drawHighlandSky();
  const L = LOOK.light;
  // the mountain is a grassy alpine slope (not bare rock): a sandy/rocky foot, then grass with rocky outcrops
  ctx.fillStyle = '#b7a98e'; polyPath(offsetPoly(MOUNTAIN, 16), 0, 10); ctx.fill();
  for (let i=10; i>0; i-=2) { ctx.fillStyle = mixHex('#8fb268','#5f8a45', i/10); polyPath(offsetPoly(MOUNTAIN, 2), 0, i); ctx.fill(); }
  ctx.fillStyle = C.grass; polyPath(MOUNTAIN); ctx.fill();
  drawHighlandHills();                         // overlapping rolling-hill bands (depth)
  ctx.save(); polyPath(MOUNTAIN); ctx.clip();
  const Rr = rng(31);
  // darker grass patches
  for (let i=0;i<70;i++){ const x=Rr()*HW, y=300+Rr()*2150, c = Rr()<0.5?'120,160,86':'150,175,100', rx=50+Rr()*80, ry=28+Rr()*44, rot=Rr()*3;
    ctx.save(); ctx.translate(x,y); ctx.rotate(rot); ctx.scale(1, ry/rx); const pg = ctx.createRadialGradient(0,0,rx*0.2,0,0,rx);
    pg.addColorStop(0,`rgba(${c},.3)`); pg.addColorStop(1,`rgba(${c},0)`); ctx.fillStyle=pg; ctx.beginPath(); ctx.arc(0,0,rx,0,Math.PI*2); ctx.fill(); ctx.restore(); }
  // fine grass blades over the whole slope
  ctx.lineCap='round';
  for (let i=0;i<7000;i++){ const x=Rr()*HW, y=240+Rr()*2240, l=5+Rr()*7, tt=Rr()*2-1;
    ctx.strokeStyle = lit(C.grass, tt*0.4); ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+(Rr()-0.5)*4, y-l); ctx.stroke(); }
  ctx.restore();

  // the grassy crown
  ctx.fillStyle = '#7aa35a'; polyPath(CROWN, 0, 14); ctx.fill();
  ctx.fillStyle = C.grass; polyPath(CROWN); ctx.fill();
  ctx.save(); polyPath(CROWN); ctx.clip();
  let rg = ctx.createRadialGradient(640,480,30,660,560,560); rg.addColorStop(0,'rgba(255,246,196,.4)'); rg.addColorStop(1,'rgba(255,246,196,0)'); ctx.fillStyle=rg; ctx.fillRect(280,220,1080,820);
  const Rg = rng(7); ctx.lineCap='round';
  for (let i=0;i<9000;i++){ const x=Rg()*HW, y=220+Rg()*800, l=5+Rg()*6, tt=Rg()*2-1; if (!inPoly(CROWN,x,y)) continue;
    ctx.strokeStyle = lit(C.grass, tt*0.45); ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+(Rg()-0.5)*4, y-l); ctx.stroke(); }
  ctx.restore();
  // crown rim: lit grass edge + tuft fringe
  ctx.strokeStyle = lit(C.grass, 0.9); ctx.lineWidth=2.5; polyPath(CROWN); ctx.stroke();
  ctx.strokeStyle='#86b064'; ctx.lineWidth=3;
  CROWN.forEach(([x,y],i) => { if (i%3===0){ ctx.beginPath(); ctx.moveTo(x,y+6); ctx.lineTo(x-4,y-8); ctx.moveTo(x+5,y+6); ctx.lineTo(x+8,y-5); ctx.stroke(); } });
  // baked thrift clusters on the crown (small; the pickable things stand out as entities elsewhere)
  for (const [x,y,s] of H_THRIFT) drawThrift(x,y,s);

  // the trail: a worn dirt path, a smooth curve carved into the slope (soft edges, dirt tones, gravel)
  ctx.lineJoin='round'; ctx.lineCap='round';
  const trail = (w,col,a=1) => { ctx.globalAlpha=a; ctx.strokeStyle=col; ctx.lineWidth=w;
    ctx.beginPath(); TRAIL.forEach(([x,y],i)=> i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke(); ctx.globalAlpha=1; };
  // flat dirt landings at the bends, so the turns read as resting places
  for (const [lx,ly] of TRAIL_LANDINGS) { ell(lx, ly+2, 48, 27, 'rgba(60,50,40,.22)'); ell(lx, ly, 42, 23, '#c3a878'); ell(lx-6, ly-4, 24, 12, '#d2bb8a'); }
  trail(46, 'rgba(60,50,40,.2)');      // soft recess
  trail(36, 'rgba(92,74,56,.5)');      // dirt shade
  trail(28, '#c3a878');                // dirt body
  trail(21, '#d2bb8a');                // lighter trodden dirt
  trail(7,  'rgba(255,246,214,.28)');  // worn centre
  // gravel flecks sampled along the curve (seeded so the bake stays stable)
  const Rt = rng(3140);
  for (let i=2;i<TRAIL.length-2;i++){ if (Rt()>0.5) continue; const [x,y]=TRAIL[i], ox=(Rt()-0.5)*20, oy=(Rt()-0.5)*12;
    ell(x+ox, y+oy, 2.4+Rt()*3, 1.8+Rt()*2, Rt()>0.5?'#b4a68e':'#9c9078'); }
  // line both edges of the curve with grass tufts, stones, ferns and the odd flower (normals from the curve)
  const Rf = rng(515);
  for (let i=1;i<TRAIL.length-1;i++){ const a=TRAIL[i-1], bq=TRAIL[i+1], dx=bq[0]-a[0], dy=bq[1]-a[1], len=Math.hypot(dx,dy)||1, nx=-dy/len, ny=dx/len;
    for (const side of [-1,1]){ if (Rf()>0.78) continue;
      const off = TRAIL_W - 6 + Rf()*18, x=TRAIL[i][0]+nx*off*side, y=TRAIL[i][1]+ny*off*side, k=Rf();
      if (inGorge(x,y)) continue;
      if (k<0.52) hTuft(x,y); else if (k<0.74) ell(x,y,3+Rf()*3,2.2+Rf()*2,Rf()>0.5?'#b0a890':'#9a927e'); else if (k<0.9) hFern(x,y); else hBloom(x,y); } }
  // a few tufts around the clearings too
  for (const [cx,cy,r] of H_CLEARINGS){ for (let a=0;a<Math.PI*2;a+=0.5){ if (Rf()>0.6) continue; const x=cx+Math.cos(a)*(r*0.7+Rf()*16), y=cy+Math.sin(a)*(r*0.5+Rf()*12); if (inGorge(x,y)) continue; Rf()<0.6?hTuft(x,y):hFern(x,y); } }
  // lush, layered overgrowth filling the slope and crowding the path's edges
  drawHighlandFoliage();

  // the gorge, seen from the south: the far wall's lit rock face drops into misty blue depth; the near edge is a
  // grassy lip hanging over it. Both edges wobble a little (inside the blocked band, so Pip never stands over air).
  const gx0 = 150, gx1 = 1560, Rgz = rng(808);
  const farE = [], nearE = [];
  for (let x=gx0; x<=gx1; x+=24){ farE.push([x, GORGE.y0 + 4 + Math.sin(x*0.021)*3 + Rgz()*3]); nearE.push([x, GORGE.y1 - 6 - Math.sin(x*0.017+1)*3 - Rgz()*3]); }
  const band = (top, bot, fill) => { ctx.beginPath(); top.forEach(([x,y],i)=> i?ctx.lineTo(x,y):ctx.moveTo(x,y)); [...bot].reverse().forEach(([x,y])=>ctx.lineTo(x,y)); ctx.closePath(); ctx.fillStyle=fill; ctx.fill(); };
  ctx.save(); polyPath(MOUNTAIN); ctx.clip();
  const gg = ctx.createLinearGradient(0,GORGE.y0,0,GORGE.y1); gg.addColorStop(0,'#9a8c7b'); gg.addColorStop(0.36,'#6e665d'); gg.addColorStop(0.6,'#7f97a0'); gg.addColorStop(1,'#b4c8cc');
  band(farE, nearE, gg);
  // rock strata on the far wall, catching the light
  for (let k=0;k<4;k++){ const yy = 16 + k*14; ctx.strokeStyle = `rgba(255,240,214,${0.22-k*0.045})`; ctx.lineWidth = 2;
    ctx.beginPath(); farE.forEach(([x,y],i)=>{ const v = y + yy + Math.sin(x*0.05+k*2)*3; i?ctx.lineTo(x,v):ctx.moveTo(x,v); }); ctx.stroke(); }
  for (let i=0;i<40;i++){ const x = gx0 + Rgz()*(gx1-gx0), y = GORGE.y0 + 14 + Rgz()*44;
    ctx.fillStyle = `rgba(40,34,30,${0.15+Rgz()*0.15})`; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+3,y+18+Rgz()*14); ctx.lineTo(x+6,y); ctx.fill(); }
  // soft mist pooled in the depths
  for (let i=0;i<14;i++){ const x = gx0 + Rgz()*(gx1-gx0), y = GORGE.y0 + 92 + Rgz()*36, w = 70 + Rgz()*90;
    ctx.save(); ctx.translate(x,y); ctx.scale(1,0.22); const mg = ctx.createRadialGradient(0,0,2,0,0,w);
    mg.addColorStop(0,'rgba(240,246,246,.75)'); mg.addColorStop(1,'rgba(226,236,238,0)'); ctx.fillStyle=mg; ctx.beginPath(); ctx.arc(0,0,w,0,Math.PI*2); ctx.fill(); ctx.restore(); }
  // the near lip: a grassy overhang with a shadow beneath it and grass hanging over the edge
  ctx.strokeStyle='rgba(30,36,40,.35)'; ctx.lineWidth=10; ctx.beginPath(); nearE.forEach(([x,y],i)=> i?ctx.lineTo(x,y-4):ctx.moveTo(x,y-4)); ctx.stroke();
  band(nearE, nearE.map(([x,y]) => [x, y+14]), '#5f8a45');
  ctx.strokeStyle='#86b064'; ctx.lineWidth=2.6; ctx.beginPath(); nearE.forEach(([x,y],i)=> i?ctx.lineTo(x,y+1):ctx.moveTo(x,y+1)); ctx.stroke();
  ctx.strokeStyle='#6f9e55'; ctx.lineWidth=2.2; ctx.lineCap='round';
  for (const [x,y] of nearE) for (let j=0;j<3;j++){ const bx = x + j*8 - 8; ctx.beginPath(); ctx.moveTo(bx, y+2); ctx.quadraticCurveTo(bx+2, y-6, bx+4+Rgz()*3, y-8-Rgz()*6); ctx.stroke(); }
  // the far rim: a lit grassy edge on top of the wall
  ctx.strokeStyle = lit(C.grass,0.5); ctx.lineWidth=4; ctx.beginPath(); farE.forEach(([x,y],i)=> i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke();
  ctx.restore();

  // the stream: a shaded shallow channel with a small source pool
  const w = HIGHLAND_STREAM.w;
  ctx.fillStyle = '#567e7a'; ctx.beginPath();
  ctx.moveTo(streamX(HIGHLAND_STREAM.lip)-w/2-7, HIGHLAND_STREAM.lip);
  for (let y=HIGHLAND_STREAM.lip; y<=HIGHLAND_STREAM.y1; y+=20) ctx.lineTo(streamX(y)-w/2-7, y);
  for (let y=HIGHLAND_STREAM.y1; y>=HIGHLAND_STREAM.lip; y-=20) ctx.lineTo(streamX(y)+w/2+7, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='#5f564b'; ctx.lineWidth=5; ctx.beginPath();
  for (let y=HIGHLAND_STREAM.lip; y<=HIGHLAND_STREAM.y1; y+=20) ctx.lineTo(streamX(y)-w/2-7, y); ctx.stroke();
  // the rock lip + a grassy brow where the stream goes over
  ell(HIGHLAND_STREAM.x, HIGHLAND_STREAM.lip+4, w/2+20, 15, '#8b8276');
  ctx.fillStyle=C.grass; ctx.beginPath(); ctx.ellipse(HIGHLAND_STREAM.x, HIGHLAND_STREAM.lip-6, w/2+24, 15, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle='#86b064'; ctx.lineWidth=2.5; for (let i=-2;i<=2;i++){ const bx=HIGHLAND_STREAM.x+i*16; ctx.beginPath(); ctx.moveTo(bx,HIGHLAND_STREAM.lip-8); ctx.lineTo(bx+2,HIGHLAND_STREAM.lip-20); ctx.stroke(); }
}
function drawHThrift(){}   // (thrift baked into ground; kept for clarity)
function drawHighlandStream(t){
  const {lip,y1} = HIGHLAND_STREAM;
  ctx.save();
  ctx.lineCap='round'; ctx.lineWidth=1.8; ctx.strokeStyle='#eff7e6';
  for (let i=0; i<15; i++){
    const phase=(t*0.09+i/15)%1;
    const y=lip+phase*(y1-lip);
    const x=streamX(y)+Math.sin(phase*34)*8+(i%3-1)*6;
    ctx.globalAlpha=0.27*Math.sin(phase*Math.PI)*(0.7+0.3*Math.sin(t*2+i));
    ctx.beginPath(); ctx.moveTo(x-7,y);
    ctx.quadraticCurveTo(x,y+2.5,x+7,y-0.5); ctx.stroke();
  }
  ctx.restore();
}
const mistSprite = i => 'mist-puff-'+(1+i%4);
// The rope bridge runs the way the path does: north-south across the gorge. Planks lie across it, ropes run
// down both sides, and a post stands at each corner. Its walkable strip (onBridge) is exactly the drawn deck.
function drawBridgeHighland(t){
  const x0 = BRIDGE.x0, x1 = BRIDGE.x1, top = GORGE.y0 - 14, bot = GORGE.y1 + 14, mid = (x0+x1)/2, cy = (top+bot)/2;
  if (artReady('rope-bridge')) {
    // the painted rope bridge spans the gorge; before it's mended only its four posts (top and bottom of the
    // painting) stand on the rims, with nothing between
    const sc = (bot - top + 44) / STORY_ART.sprites['rope-bridge'].draw[3];
    const bounce = S.bridgeDrop > 0 ? 1 + Math.sin(S.bridgeDrop*14)*0.03*S.bridgeDrop : 1;
    ctx.save();
    if (!S.bridge) { ctx.restore(); return; }   // nothing spans the gorge until Pine mends it
    ctx.translate(mid, cy); ctx.scale(1, bounce); ctx.translate(-mid, -cy);
    paintStorySprite('rope-bridge', mid, cy - 3*sc, 1, sc);
    ctx.restore();
    return;
  }
  const post = (px,py) => { ell(px, py+3, 7, 3, 'rgba(30,24,20,.35)'); ctx.fillStyle='#5e4636'; ctx.beginPath(); ctx.roundRect(px-4, py-30, 8, 32, 3); ctx.fill(); circ(px, py-30, 5, '#6e4f3a'); };
  for (const px of [x0, x1]) { post(px, top+6); post(px, bot+6); }
  if (!S.bridge) return;
  for (let y=top+6; y<bot-2; y+=13){ ctx.fillStyle = '#b8966c'; ctx.beginPath(); ctx.roundRect(x0+4, y, x1-x0-8, 10, 3); ctx.fill(); }
}
function drawHLantern(L,t){
  const on = L.lit, painted = paintStorySprite(on ? 'trail-lantern' : 'trail-lantern-unlit',L.x,L.y);
  if (!painted) {
    ctx.strokeStyle='#5e4636'; ctx.lineWidth=5; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(L.x,L.y); ctx.lineTo(L.x,L.y-46); ctx.lineTo(L.x+11,L.y-46); ctx.stroke();
    ctx.fillStyle = on ? '#ffe08a' : '#4a4038'; ctx.beginPath(); ctx.roundRect(L.x+4,L.y-42,15,18,3); ctx.fill();
    ctx.strokeStyle='#3a2a22'; ctx.lineWidth=2; ctx.strokeRect(L.x+4,L.y-42,15,18);
  }
  if (on) { if (!painted) circ(L.x+11,L.y-33,3.4,'#7ff0dc'); }
  else {
    sparkle(L.x+24,L.y-48,t*0.7+L.x);
    const k = (t*0.8 + L.x*0.01) % 1; ctx.strokeStyle=`rgba(255,224,138,${0.6*(1-k)})`; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.ellipse(L.x+11,L.y+2,12+k*22,(12+k*22)*0.4,0,0,Math.PI*2); ctx.stroke();
  }
}
function drawPlank(pk,t){
  if (pk.taken) return;
  ctx.save(); ctx.translate(pk.x, pk.y); ctx.rotate(pk.a);
  ell(2,5,26,5,'rgba(52,67,58,.2)');
  if (paintStorySprite('bridge-plank',0,0)) {
    ctx.restore();
    sparkle(pk.x+22,pk.y-16,t*0.8+pk.x);
    return;
  }
  ctx.fillStyle='#b89a72'; ctx.beginPath(); ctx.roundRect(-26,-6,52,12,5); ctx.fill();
  ctx.strokeStyle='#9a7c56'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.moveTo(-18,-2); ctx.lineTo(14,-2); ctx.moveTo(-10,3); ctx.lineTo(20,3); ctx.stroke();
  circ(8,-2,1.8,'#8a6c48');
  ctx.restore();
  sparkle(pk.x+22, pk.y-16, t*0.8 + pk.x);
}
function drawThrift(x,y,s){
  // sea-thrift: a cushion of grass with little pink pompom flowers (decor on the crown)
  const R = rng(Math.round(x*7+y));
  ctx.fillStyle = '#6f9e55'; ctx.beginPath(); ctx.ellipse(x, y, 30*s, 12*s, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#5f8a4c'; ctx.lineWidth = 1.6;
  for (let i=0;i<9;i++){ const px = x + (R()-0.5)*50*s, py = y - 10*s - R()*22*s;
    ctx.beginPath(); ctx.moveTo(px, py+4); ctx.lineTo(x + (px-x)*0.4, y); ctx.stroke();
    circ(px, py, 5*s, i%3 ? '#f2a3c4' : '#e886b0'); }
}
function drawSeed(sd,t){
  if (sd.caught) return;
  const x = sd.px, y = sd.py;
  if (paintStorySprite('thistle-seed',x,y,1,1,Math.sin(t*1.1+sd.i)*0.25)) return;
  ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.lineWidth=1.4; ctx.lineCap='round';
  for (let i=0;i<9;i++){ const a=i/9*Math.PI*2 + t*0.5; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+Math.cos(a)*8, y+Math.sin(a)*8); ctx.stroke(); }
  circ(x,y,2.4,'#efe3cf');
}
function drawCairn(){
  cached('h-cairn', CAIRN.x, CAIRN.y, [-30,-64,30,20], () => {
    if (paintStorySprite('cairn',CAIRN.x,CAIRN.y)) return;
    ell(CAIRN.x,CAIRN.y-6,26,16,'#a39a8a'); ell(CAIRN.x-2,CAIRN.y-22,20,13,'#b1a898'); ell(CAIRN.x,CAIRN.y-36,14,10,'#968d7f'); ell(CAIRN.x+1,CAIRN.y-48,9,7,'#a39a8a');
    circ(CAIRN.x-6,CAIRN.y-50,2,'#e2e0d6');
  }, { shadow:30, h:48, shy:12 });
}
function drawHPine(x,y,s,i){
  cached('h-pine'+i, x, y, [-50*s,-112*s,50*s,10*s], () => seatInGrass(x,y+3*s,16*s,0,()=>drawPine(x,y,s)), { shadow:26*s, shy:4, h:100*s });
}
function drawHRock(x,y,r,i){
  cached('h-rock'+i, x, y, [-r-2,-r*1.1,r+2,r*0.5+2], () => {
    if (paintStorySprite('mossy-rock',x,y,1,r/25)) return;
    const pts = slabPts(rng(400+i), x, y-r*0.3, r, r*0.7, 6);
    ctx.fillStyle='#857c70'; polyPath(pts,0,8); ctx.fill();
    ctx.fillStyle='#a39a8a'; polyPath(pts); ctx.fill();
    ctx.fillStyle='rgba(255,248,230,.18)'; ctx.beginPath(); ctx.moveTo(x-r*0.6,y-r*0.3); ctx.lineTo(x-r*0.1,y-r*0.9); ctx.lineTo(x+r*0.2,y-r*0.4); ctx.closePath(); ctx.fill();
  }, { shadow:r, shy:4, h:r*0.8 });
}

// ---------- the new friends ----------
function drawStag(n,t){
  const {x,y} = n;
  if (paintStorySprite('willow',x,y,n.face||1)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(n.face||1, 1);
  // legs
  ctx.strokeStyle='#a67f4f'; ctx.lineWidth=7; ctx.lineCap='round';
  [[-16],[-6],[8],[18]].forEach(([dx]) => { ctx.beginPath(); ctx.moveTo(dx,-34); ctx.lineTo(dx,0); ctx.stroke(); });
  ell(0,-46,32,20,'#b58a5a');            // body
  ell(-8,-44,17,12,'#e0c79e');           // belly
  // neck + head
  ctx.save(); ctx.translate(22,-52); ctx.rotate(-0.35);
  ctx.fillStyle='#b58a5a'; ctx.beginPath(); ctx.roundRect(-6,-26,16,34,8); ctx.fill(); ctx.restore();
  circ(30,-74,15,'#b58a5a'); ell(36,-71,8,6,'#efdcc0');
  // antlers
  ctx.strokeStyle='#d8c9a8'; ctx.lineWidth=4; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(24,-86); ctx.lineTo(16,-110); ctx.moveTo(20,-98); ctx.lineTo(8,-106);
  ctx.moveTo(36,-86); ctx.lineTo(44,-112); ctx.moveTo(40,-98); ctx.lineTo(52,-106); ctx.stroke();
  ell(22,-88,4,8,'#b58a5a'); ell(38,-88,4,8,'#b58a5a');   // ears
  if (blink(t,2.2)) { ctx.strokeStyle=C.ink; ctx.lineWidth=1.6; ctx.beginPath(); ctx.moveTo(31,-76); ctx.lineTo(37,-76); ctx.stroke(); }
  else { circ(33,-76,2.6,C.ink); circ(33.8,-76.8,0.8,'#fff'); }
  circ(41,-70,2.2,'#3b2a22');
  ctx.strokeStyle='rgba(52,67,58,.5)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(40,-68); ctx.lineTo(47,-69); ctx.stroke();
  ctx.restore();
}
function drawFawn(n,t){
  if (paintStorySprite('juniper',n.x,n.y,n.face||1)) return;
  const {x,y} = n;
  ctx.save(); ctx.translate(x, y); ctx.scale(n.face||1, 1);
  ctx.strokeStyle='#cb9f67'; ctx.lineWidth=5; ctx.lineCap='round';
  [[-11],[-4],[6],[13]].forEach(([dx]) => { ctx.beginPath(); ctx.moveTo(dx,-20); ctx.lineTo(dx,0); ctx.stroke(); });
  ell(0,-26,22,14,'#cb9f67'); ell(-5,-24,12,8,'#ead0a6');
  ctx.save(); ctx.translate(14,-32); ctx.rotate(-0.3); ctx.fillStyle='#cb9f67'; ctx.beginPath(); ctx.roundRect(-5,-16,12,22,6); ctx.fill(); ctx.restore();
  circ(22,-46,11,'#cb9f67'); ell(27,-44,6,5,'#f0ddba');
  // spots
  circ(-6,-30,2,'#eee0c6'); circ(4,-24,2,'#eee0c6'); circ(-12,-26,1.6,'#eee0c6'); circ(10,-30,1.6,'#eee0c6');
  // big ears
  ctx.save(); ctx.translate(17,-56); ctx.rotate(-0.3); ell(0,0,4.5,8,'#cb9f67'); ell(0,1,2,5,'#f2cfd6'); ctx.restore();
  ctx.save(); ctx.translate(28,-55); ctx.rotate(0.3); ell(0,0,4.5,8,'#cb9f67'); ell(0,1,2,5,'#f2cfd6'); ctx.restore();
  if (blink(t,2.6)) { ctx.strokeStyle=C.ink; ctx.lineWidth=1.4; ctx.beginPath(); ctx.moveTo(20,-48); ctx.lineTo(25,-48); ctx.stroke(); }
  else { circ(23,-48,2.8,C.ink); circ(23.8,-48.8,0.9,'#fff'); }
  circ(31,-42,2,'#3b2a22');
  ctx.restore();
}
function drawSquirrel(n,t){
  if (paintStorySprite('pine-squirrel',n.x,n.y,n.face||1)) return;
  const {x,y} = n;
  ctx.save(); ctx.translate(x, y); ctx.scale(n.face||1, 1);
  // big curled tail
  const sw = Math.sin(t*2)*0.1;
  ctx.save(); ctx.rotate(sw);
  ctx.fillStyle='#c25f36'; ctx.beginPath(); ctx.moveTo(-6,-8); ctx.quadraticCurveTo(-44,-26,-30,-62); ctx.quadraticCurveTo(-22,-74,-10,-66); ctx.quadraticCurveTo(-20,-54,-8,-20); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#d47a4e'; ctx.beginPath(); ctx.moveTo(-10,-16); ctx.quadraticCurveTo(-34,-30,-26,-58); ctx.quadraticCurveTo(-20,-66,-14,-60); ctx.quadraticCurveTo(-22,-48,-12,-24); ctx.closePath(); ctx.fill();
  ctx.restore();
  ell(2,0,6,4,'#8a4f2e'); ell(-6,0,6,4,'#8a4f2e');
  ell(0,-16,12,14,'#cf6b40'); ell(2,-13,7,9,'#f0e0cf');
  circ(6,-34,10,'#cf6b40');
  // ear tufts
  ctx.fillStyle='#c25f36'; ctx.beginPath(); ctx.moveTo(0,-44); ctx.lineTo(-2,-54); ctx.lineTo(4,-46); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(11,-44); ctx.lineTo(13,-54); ctx.lineTo(7,-46); ctx.closePath(); ctx.fill();
  ell(2,-40,3,5,'#cf6b40'); ell(10,-40,3,5,'#cf6b40');
  if (blink(t,3.1)) { ctx.strokeStyle=C.ink; ctx.lineWidth=1.4; ctx.beginPath(); ctx.moveTo(7,-36); ctx.lineTo(11,-36); ctx.stroke(); }
  else { circ(9,-36,2.4,C.ink); circ(9.8,-36.8,0.8,'#fff'); }
  circ(14,-31,1.8,'#3b2a22');
  ctx.restore();
}
function drawSkylark(n,t){
  if (paintStorySprite(n.gliding ? 'lark-gliding' : 'lark',n.x,n.y + (n.gliding ? 0 : 14),n.face||1)) return;
  const {x,y} = n;
  ctx.save(); ctx.translate(x, y - (n.gliding?16:0)); ctx.scale(n.face||1, 1);
  if (!n.gliding) { ell(-4,2,5,2.5,'#8a6c48'); ell(6,2,5,2.5,'#8a6c48'); }   // little legs when perched
  ell(0,-8,12,10,'#b79a6e'); ell(2,-6,7,6,'#efe3cf');
  // crest + head
  circ(8,-20,8,'#b79a6e');
  ctx.strokeStyle='#8a6c48'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(8,-28); ctx.lineTo(7,-34); ctx.moveTo(11,-27); ctx.lineTo(12,-33); ctx.stroke();
  ctx.fillStyle='#8a6c48'; ctx.beginPath(); ctx.moveTo(15,-20); ctx.lineTo(23,-18); ctx.lineTo(15,-16); ctx.fill();
  // wings
  const flap = n.gliding ? Math.sin(t*9)*8 : Math.sin(t*2)*2;
  ctx.fillStyle='#a88a5e'; ctx.beginPath(); ctx.moveTo(-2,-8); ctx.quadraticCurveTo(-18,-18-flap,-26,-10); ctx.quadraticCurveTo(-14,-4,-4,-4); ctx.fill();
  if (blink(t,2.4)) { ctx.strokeStyle=C.ink; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(8,-21); ctx.lineTo(11,-21); ctx.stroke(); }
  else { circ(10,-21,1.6,C.ink); circ(10.5,-21.6,0.6,'#fff'); }
  ctx.restore();
}
function drawHNpc(n,t){
  // a friend on the move waddles, pivoting on their feet (matches drawNpcStyled)
  const walk = fn => n.moving ? () => { ctx.save(); ctx.translate(n.x, n.y); ctx.rotate(Math.sin(n.walkT||0)*0.05); ctx.translate(-n.x, -n.y); fn(); ctx.restore(); } : fn;
  if (n.id==='stag' || n.id==='willow') return styled(n.x, n.y, [-54,-120,54,8], walk(() => drawStag(n,t)), { contact:true, shadow:30, h:70, key:'npc:willow', fps:12 });
  if (n.id==='juniper') return styled(n.x, n.y, [-32,-66,32,6], walk(() => drawFawn(n,t)), { contact:true, shadow:20, h:48, key:'npc:juniper', fps:12 });
  if (n.id==='pine') return styled(n.x, n.y, [-36,-60,36,6], walk(() => drawSquirrel(n,t)), { contact:true, shadow:14, h:40, key:'npc:pine', fps:12 });
  if (n.id==='lark') return styled(n.x, n.y, [-32,-56,32,10], () => drawSkylark(n,t), n.gliding ? { key:'npc:lark', fps:14 } : { contact:true, shadow:10, h:24, key:'npc:lark', fps:12 });
}

// The low trail mist: puffs that thin out as the lanterns are lit. Each puff is depth-sorted with the scene by
// its lower edge, so pines, rocks and friends behind it sink into the mist and anything in front stands clear.
const TRAIL_MIST = (() => { const R = rng(55), out = [];
  for (let i=0;i<26;i++){ const x=R()*HW, y=1300+R()*1100, scale=.65+R()*.72; out.push({ i, x, y, scale, alpha:.28+R()*.32 }); }
  return out; })();
const mistFoot = (y, scale) => y + 55*scale;   // where a puff meets the ground, for depth sorting
function trailMistEnts(t, ents){
  const m = mistLevel();
  if (!m || cam.y+cam.vh<1150 || !artReady('mist-puff-1')) return;
  const dx = Math.sin(t*.3)*20;
  for (const p of TRAIL_MIST) {
    const x = p.x + dx;
    if (!onScreen(x, p.y, [-200*p.scale,-100*p.scale,200*p.scale,100*p.scale])) continue;
    ents.push({ y: mistFoot(p.y, p.scale), f: () => { ctx.save(); ctx.globalAlpha = p.alpha*m; paintStorySprite(mistSprite(p.i), x, p.y, 1, p.scale); ctx.restore(); } });
  }
}
// The sea of clouds at the base of the climb: in front of everything, so the trail fades down into it.
// The drifting band and the two banks beside the way home overlap a lot, so they are painted together into
// one small low-resolution layer (soft clouds need no detail) and stamped once: far less work for the GPU.
const SEA_TOP = 2340, SEA_RES = 0.5;
const seaC = document.createElement('canvas'), seaX = seaC.getContext('2d');
function seaOfCloudEnts(t, ents){
  if (cam.y+cam.vh<=SEA_TOP || !artReady('mist-band')) return;
  ents.push({ y: HH, f: () => {
    const w = Math.ceil(HW*SEA_RES), h = Math.ceil((HH+120-SEA_TOP)*SEA_RES);
    if (seaC.width !== w || seaC.height !== h) { seaC.width = w; seaC.height = h; }
    const keep = ctx;
    seaX.setTransform(1,0,0,1,0,0); seaX.clearRect(0,0,w,h);
    seaX.setTransform(SEA_RES,0,0,SEA_RES,0,-SEA_TOP*SEA_RES);
    ctx = seaX;   // paintStorySprite draws into the shared ctx
    try {
      const drift=(t*11)%1200;
      for (let x=600-drift; x<HW+600; x+=1200) paintStorySprite('mist-band',x,HH-8);
      for (const side of [-1,1]) paintStorySprite(mistSprite(side+1),HW/2+side*475+Math.sin(t*.18)*26,2450,side);
    } finally { ctx = keep; }
    ctx.save(); ctx.globalAlpha=0.85;
    ctx.drawImage(seaC, 0, SEA_TOP, HW, h/SEA_RES);
    ctx.restore();
  }});
}

function drawHighland(t){
  drawStoryGround('highland', HW, HH, drawHighlandStatic);
  patchGround('highland', 330, 1190, 90, 56, [[233,1190]]);
  drawHighlandStream(t);
  drawBridgeHighland(t);
  cached('echo-falls',1202,1186,[-110,-146,110,21],()=>paintStorySprite('echo-falls',1202,1186));
  if (!S.home.echo) sparkle(1197,1146,t);
  const ents = [];
  H_NOOKS.forEach(([x,y,s],i) => ents.push({y, f:() => cached('highland-nook:'+i,x,y,[-52*s,-38*s,52*s,22*s],() => hNook(x,y,s))}));
  SEED_SPOTS.forEach(([x,y],i) => ents.push({y:y+18, f:() => cached('seed-thistle:'+i,x-24,y+18,[-24,-58,24,6],() => plThistle(x-24,y+18,0.8,'#6f9e55'))}));
  H_PINES.forEach(([x,y,s],i) => ents.push({y, f:() => faded(x,y,[-50*s,-104*s,50*s,6], () => drawHPine(x,y,s,i))}));
  H_ROCKS.forEach(([x,y,r],i) => ents.push({y, f:() => drawHRock(x,y,r,i)}));
  ents.push({y: CAIRN.y, f: drawCairn});
  ents.push({y:visits.meadow.y,f:()=>{ drawGardenGate(); if (hollowOpen() && !S.home.hollowSeen) sparkle(visits.meadow.x,visits.meadow.y-70,t); }});
  S.hLanterns.forEach(L => ents.push({y:L.y, f:() => drawHLantern(L,t)}));
  S.hPlanks.forEach(pk => { if (!pk.taken) ents.push({y:pk.y, f:() => styled(pk.x, pk.y, [-30,-24,34,12], () => drawPlank(pk,t), { key:'plank:'+pk.i, fps:10 })}); });
  S.npcs.forEach(n => { if (n.scene==='highland') ents.push({y:n.y, f:() => drawHNpc(n,t)}); });
  ents.push({y:S.player.y, f:() => drawPipStyled(t)});
  trailMistEnts(t, ents);
  seaOfCloudEnts(t, ents);
  ents.sort((a,b) => a.y-b.y).forEach(e => e.f());

  // thistle seeds drifting on the wind
  S.seeds.forEach(sd => drawSeed(sd,t));
  // sparkles for caught things
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for (const p of S.sparks) { if (p.scene!=='highland') continue; const a=1-p.t/p.life; circ(p.x,p.y,p.r*(0.6+a),`rgba(${p.c},${a*0.8})`); }
  ctx.restore();

  for (const gl of S.gulls) drawGull(gl,t);
  drawMarkers(t);
  drawPops();
  drawTargetRing();
}

function drawHighlandMap(t, w){
  const k = w / HW, u = 1/k, R = (w > 200 ? 5 : 4)*u;
  mctx.setTransform(DPR*k,0,0,DPR*k,0,0);
  mctx.fillStyle = '#cfe0e2'; mctx.fillRect(0,0,HW,HH);
  const poly = (pts, f) => { mctx.beginPath(); pts.forEach(([x,y],i) => i ? mctx.lineTo(x,y) : mctx.moveTo(x,y)); mctx.closePath(); mctx.fillStyle=f; mctx.fill(); };
  const c = (x,y,r,f) => { mctx.beginPath(); mctx.arc(x,y,r,0,Math.PI*2); mctx.fillStyle=f; mctx.fill(); };
  poly(MOUNTAIN, '#a79e8d'); poly(CROWN, C.grass);
  mctx.fillStyle='#241d18'; mctx.fillRect(190, GORGE.y0, 1330, GORGE.y1-GORGE.y0);
  if (S.bridge) { mctx.fillStyle='#b89a72'; mctx.fillRect(BRIDGE.x0, GORGE.y0, BRIDGE.x1-BRIDGE.x0, GORGE.y1-GORGE.y0); }
  mctx.strokeStyle='#e3d3a6'; mctx.lineWidth=30; mctx.lineCap='round'; mctx.lineJoin='round';
  mctx.beginPath(); TRAIL.forEach(([x,y],i)=> i?mctx.lineTo(x,y):mctx.moveTo(x,y)); mctx.stroke();
  S.hLanterns.forEach(L => c(L.x, L.y, R*0.7, L.lit ? '#ffe08a' : '#6b6456'));
  const NC = { willow:'#b58a5a', juniper:'#cb9f67', pine:'#cf6b40', lark:'#b79a6e' };
  S.npcs.forEach(n => {
    if (n.scene!=='highland') return;
    const mk = npcMarker(n);
    if (mk) { mctx.lineWidth=2*u; mctx.strokeStyle = mk==='ready' ? '#6f9e55' : '#e0904a'; mctx.beginPath(); mctx.arc(n.x, n.y, R+(2.5+Math.sin(t*4)*0.8)*u, 0, Math.PI*2); mctx.stroke(); }
    c(n.x, n.y, R, NC[n.id] || '#fff'); mctx.lineWidth=1.2*u; mctx.strokeStyle=C.ink; mctx.beginPath(); mctx.arc(n.x, n.y, R, 0, Math.PI*2); mctx.stroke();
  });
  mctx.lineWidth=1.5*u; mctx.strokeStyle='rgba(255,250,240,.9)';
  mctx.strokeRect(cam.x, cam.y, Math.min(cam.vw,HW), Math.min(cam.vh,HH));
  const P = S.player;
  c(P.x, P.y, R*1.6 + Math.sin(t*5)*u, 'rgba(244,184,90,.5)');
  c(P.x, P.y, R*1.05, '#f4b85a');
  mctx.lineWidth=1.2*u; mctx.strokeStyle=C.ink; mctx.beginPath(); mctx.arc(P.x, P.y, R*1.05, 0, Math.PI*2); mctx.stroke();
}

// ---------- Day 4 quest logic (Willow hosts, like Bramble / Captain Puff) ----------
function willowHint(){
  const q = S.quests;
  for (const f of friendsToday()) {
    if (q[f.id].state !== 'new') continue;
    if (f.id === 'seeds' && !S.bridge) continue;   // the crown isn't reachable until the bridge is down
    S.hinted.add(f.owner);
    return 'willow.hint.' + f.id;
  }
  return null;
}
function talkDay4(npc){
  const q = S.quests;
  if (npc.id === 'willow') {
    // Everyone helped: Willow points out the garden gate (it opens tomorrow) and sends Pip
    // down to Bramble's tree, where all the friends gather to say goodnight.
    if (allDone()) return S.d4Bye ? speak('willow.after.d4') :
      speak('willow.end', () => { S.d4Bye=true; chime([523,659,784,1046],0.14); saveNow(); }), true;
    const first = !S.metOwl; S.metOwl = true;
    const hint = willowHint();
    const busy = friendsToday().find(f => q[f.id].state === 'active');
    const ids = [];
    if (first) ids.push('willow.first'); else ids.push(hint ? 'willow.again.next' : 'willow.again.busy');
    if (hint) ids.push(hint); else if (busy) ids.push('willow.remind.' + busy.id);
    if (first) ids.push('willow.close.first'); else if (hint) ids.push('willow.close.next');
    return speak(ids), true;
  }
  if (npc.id === 'juniper') {
    const tr = q.trail;
    if (tr.state === 'done') return speak('juniper.after'), true;
    if (tr.lit >= 3) return speak(['juniper.thanks', goTell('juniper')], () => { tr.state='done'; chime([523,659,784,1046],0.12); pop(npc.x,npc.y-50,'Yay!'); }), true;
    if (tr.state === 'new') return speak(['juniper.ask.open', tr.lit ? `juniper.ask.already.${tr.lit}` : 'juniper.ask.need', 'juniper.ask.close'], () => { tr.state='active'; }), true;
    return speak(`juniper.progress.${tr.lit}`), true;
  }
  if (npc.id === 'pine') {
    const b = q.bridge;
    if (b.state === 'done') return speak('pine.after'), true;
    if (b.have >= 3) return speak(['pine.thanks', goTell('pine')], () => { b.state='done'; dropBridge(); }), true;
    if (b.state === 'new') return speak(['pine.ask.open', b.have ? `pine.ask.already.${b.have}` : 'pine.ask.need', 'pine.ask.close'], () => { b.state='active'; }), true;
    return speak(`pine.progress.${b.have}`), true;
  }
  if (npc.id === 'lark') {
    const s = q.seeds;
    if (s.state === 'done') return speak('lark.after'), true;
    if (s.have >= 4) return speak(['lark.thanks', goTell('lark')], () => { s.state='done'; chime([523,659,784,1046],0.12); pop(npc.x,npc.y-50,'Wheee!'); }), true;
    if (s.state === 'new') return speak(['lark.ask.open', s.have ? `lark.ask.already.${s.have}` : 'lark.ask.need', 'lark.ask.close'], () => { s.state='active'; S.hinted.add('lark'); }), true;
    return speak(`lark.progress.${s.have}`), true;
  }
  if (['duck','hog','crab','mouse','mole','seal','puffin','nana','pebble'].includes(npc.id)) return speak(`${npc.id}.d4`), true;
  return false;
}

// ---------- The island's North Path (the way up) ----------
function updateNorthPath(){
  const P = S.player, d = d2(P.x,P.y,NORTH_PATH.x,NORTH_PATH.y);
  const near = S.day >= 4 ? 32 : 72;   // the misty gate speaks up as soon as Pip comes close
  if (d > near + 50) S.northArmed = true;
  if (!S.northArmed || d >= near || S.dialog || eveningLocked() || S.trans) return;
  if (S.day >= 4) { goTo('highland'); return; }
  S.northArmed = false; pop(NORTH_PATH.x, NORTH_PATH.y-46, 'Too misty to climb today');
  if (!S.dialog && !S.northWondered) { S.northWondered = true; gameDelay(() => { if (!S.dialog) speak('pip.north.locked'); }, 350); }
}
// The trailhead on the island: a path that narrows as it climbs north between two grassy mounds, a signpost
// beside it, and beyond the gap either a wall of mist (Days 1-3) or the open trail (Day 4 on).
const NP_MOUNDS = [[-82,-20],[82,-20]];                 // offsets from NORTH_PATH
const NP_SIGN = { dx: 52, dy: 70 };
// Bake the bank once for both the island and its map. Keep the shoulders
// covered after the pass opens, with a clear gap above the trail.
function northBank(){
  const open=S.day>=4, key=S.day===6?'north-west':open?'north-open':'north-closed';
  if (GROUND[key]) return GROUND[key].can;
  if (!artReady('mist-puff-1')) return null;
  const can=document.createElement('canvas'), screen=ctx;
  can.width=W; can.height=540;
  ctx=can.getContext('2d');
  try {
    const R=rng(87);
    for (let x=0; x<=W+80; x+=118){
      const limit=northLimit(x);
      for (let y=limit-195; y>-150; y-=104){
        paintStorySprite(mistSprite(Math.floor(R()*4)),x+R()*32,y+R()*25,R()>.5?1:-1,1.48+R()*.42);
      }
    }
    if (open){
      const gap=ctx.createLinearGradient(NORTH_PATH.x-300,0,NORTH_PATH.x+300,0);
      gap.addColorStop(0,'transparent'); gap.addColorStop(.36,'black');
      gap.addColorStop(.64,'black'); gap.addColorStop(1,'transparent');
      ctx.globalCompositeOperation='destination-out';
      ctx.fillStyle=gap; ctx.fillRect(0,0,W,can.height);
      if (S.day===6){
        const inlet=ctx.createLinearGradient(0,0,380,0);
        inlet.addColorStop(0,'black');inlet.addColorStop(1,'transparent');
        ctx.fillStyle=inlet;ctx.fillRect(0,0,380,can.height);
      }
    }
  } finally { ctx=screen; }
  GROUND[key]={can};
  return can;
}
const NORTH_WISPS = [
  [1,-324,-4,1.07,-1,.55], [2,-116,-57,1.03,1,.43],
  [3,35,-58,1.04,-1,.46], [1,245,-65,1.23,1,.48],
  [2,407,-17,1.12,-1,.78], [1,605,6,.95,1,.46],
];
function drawNorthClouds(t, clouds){
  const {x,y} = NORTH_PATH;
  // Follow the northern headland with overlapping banks. The low wisps
  // reach the trailhead while the taller layer hides the shore behind it.
  if (cam.y > y+110) return;
  ctx.save();
  for (const [i,dx,dy,scale,face,alpha] of clouds) {
    const cx = x+dx+Math.sin(t*.18+dx*.014)*12;
    if (Math.abs(cx-cam.x-cam.vw/2) > cam.vw/2+200*scale) continue;
    ctx.globalAlpha = alpha;
    paintStorySprite(mistSprite(i),cx,y+dy,face,scale);
  }
  ctx.restore();
}
function drawNorthSign(){
  const sx = NORTH_PATH.x + NP_SIGN.dx, sy = NORTH_PATH.y + NP_SIGN.dy;
  cached('np-sign', sx, sy, [-14,-66,58,8], () => {
    ctx.fillStyle='#7d5d42'; ctx.beginPath(); ctx.roundRect(sx-3, sy-48, 7, 50, 3); ctx.fill();
    ctx.save(); ctx.translate(sx, sy-46); ctx.rotate(-0.08);
    ctx.fillStyle='#c9a77d'; ctx.beginPath(); ctx.moveTo(-8,-11); ctx.lineTo(40,-11); ctx.lineTo(50,-1); ctx.lineTo(40,9); ctx.lineTo(-8,9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#a5845e'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.fillStyle='#5e4636'; ctx.font='800 10px Grandstander, system-ui, sans-serif'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText('HIGH PATH', -4, -1);
    ctx.restore();
  }, { shadow: 8, h: 50 });
}
// Solid parts of the trailhead (the island's walkable test uses this)
const northPathBlocked = (x,y) => NP_MOUNDS.some(([dx,dy]) => d2(x,y,NORTH_PATH.x+dx,NORTH_PATH.y+dy-6) < 52) || d2(x,y,NORTH_PATH.x+NP_SIGN.dx,NORTH_PATH.y+NP_SIGN.dy) < 12;

// ---------- Day 4 setup ----------
function finishClimb(){
  S.bridge=true;
  S.hLit.fill(true);
  S.hLanterns.forEach(l=>l.lit=true);
  S.hPlanks.forEach(p=>p.taken=true);
  S.seeds.forEach(s=>s.caught=true);
  S.quests.trail.lit=S.quests.bridge.have=3;
  S.quests.seeds.have=4;
  delete grids.highland;
}
function startDay4(quiet){
  startDay3(true);
  Object.values(S.quests).forEach(q => { q.state = 'done'; });
  S.day = 4; S.visitedHighland = false;
  S.quests.trail = { state:'new', lit:0 };
  S.quests.bridge = { state:'new', have:0 };
  S.quests.seeds = { state:'new', have:0 };
  S.hinted = new Set(); S.metOwl = false; S.early = {};
  S.scene = 'island'; S.trans = null; cam.snap = true;
  S.player.x = 1150; S.player.y = 1000; S.player.face = 1; clearGoal(); S.trail = [];
  S.northArmed = false; S.hExitArmed = false;
  S.bridge = false; S.bridgeDrop = 0;
  S.hLit = [false,false,false];
  S.hLanterns = H_LANTERNS.map(([x,y],i) => ({ x, y, i, lit:false }));
  S.hPlanks = H_PLANKS.map(([x,y],i) => ({ x, y, i, a:(i%2?0.2:-0.25), taken:false }));
  S.seeds = SEED_SPOTS.map(([x,y],i) => ({ x, y, i, a:i*1.7, sp:0.5+i*0.12, rx:70+i*14, ry:40+(i%2)*20, px:x, py:y, caught:false }));
  // the new friends live on the highland
  S.npcs.push({ id:'willow', name:'Willow', x:WILLOW_SPOT.x, y:WILLOW_SPOT.y, near:false, scene:'highland' });
  const jp = trailPt(0.24);
  S.npcs.push({ id:'juniper', name:'Juniper', x:jp[0]-150, y:jp[1]+20, near:false, scene:'highland' });
  S.npcs.push({ id:'pine', name:'Pine', x:855, y:1238, near:false, scene:'highland' });
  S.npcs.push({ id:'lark', name:'Lark', x:900, y:600, near:false, scene:'highland', gliding:true });
  for (const k in grids) delete grids[k];
  clearGround(); renderQuests(); running = true;
  if (!quiet) gameDelay(() => speak(['pip.day4.start','pip.home.invite']), 400);
}
