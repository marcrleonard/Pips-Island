// What Pip's Island remembers between visits. The engine (src/engine/save.js) stores it; this file decides
// what goes in and how to put it back. Only progress is saved: positions of moving things and effects are rebuilt.
// ---------- Save data ----------
const LAST_DAY = Math.max(...STORY.quests.map(q => q.day));

function saveSnapshot(){
  // A finished day saves as the start of the next one (the last day starts over from its morning).
  if(S.picnic){
    if(S.trans || S.climbing!=null)return null;
    const night=S.picnic.bedtime ? {scene:S.scene,x:S.player.x,y:S.player.y} : undefined;
    return {day:S.picnic.later?S.day:1,home:S.home,picnic:S.picnic.served,later:!!S.picnic.later,night,progress:null};
  }
  if (S.ending || S.finished) return { day: Math.min(S.day + 1, LAST_DAY), home:S.home, progress: null };
  // Skip busy moments (talking, scene fades, the light show, Fern playing her tune); the next calm moment saves.
  if (pendingDialogue === S || S.dialog || S.trans || S.show || (S.quests.song && S.quests.song.playing)) return null;
  const P = S.player, q = S.quests;
  const quests = {};
  for (const id in q) { const { input, playing, ...rest } = q[id]; quests[id] = rest; }
  return {
    day: S.day, home:S.home,
    progress: {
      scene: S.scene, visit:S.visit, baking: S.baking,
      player: { x: Math.round(P.x), y: Math.round(P.y), face: P.face },
      quests,
      flags: {
        metOwl: S.metOwl, hinted: [...S.hinted], early: { ...S.early },
        visitedCave: S.visitedCave, visitedCove: S.visitedCove, visitedHighland: !!S.visitedHighland, visitedDeep: !!S.visitedDeep,
        hasLantern: S.hasLantern, moleLantern: S.moleLantern, boat: S.boat, boatAt: S.boatAt || null, fed: !!S.fed,
        bridge: !!S.bridge, northWondered: !!S.northWondered, d4Bye: !!S.d4Bye,
      },
      world: {
        ducklings: S.ducklings.map(d => ({ state: d.state, x: Math.round(d.x), y: Math.round(d.y), a: d.a || 0 })),
        berries: S.bushes.map(b => b.berry),
        shellTaken: S.shell.taken,
        glowcaps: S.glowcaps.map(g => g.taken),
        lanterns: S.litOn.slice(),
        pools: S.pools.map(p => p.seen),
        wood: S.wood.map(w => w.state),
        tide: +S.tideT.toFixed(2),
        eels: (S.eels || []).map(e => e.caught),
        hlit: (S.hLanterns || []).map(L => L.lit),
        planks: (S.hPlanks || []).map(p => p.taken),
        seeds: (S.seeds || []).map(s => s.caught),
        pearls: (S.pearls || []).map(p => p.taken),
        jellies: (S.jellies || []).map(j => j.caught),
        anems: (S.anems || []).map(a => a.lit),
      },
      npcs: Object.fromEntries(S.npcs.map(n => {
        const at = n.walk || n;   // a friend mid-walk is saved where they were heading
        return [n.id, { x: Math.round(at.x), y: Math.round(at.y), scene: n.scene, digging: !!(n.digging || n.walk), hiding: n.hiding || null }];
      })),
    },
  };
}

function restoreSave(d){
  init();
  if (d.day >= 6) startDay6(true); else if (d.day >= 5) startDay5(true); else if (d.day >= 4) startDay4(true); else if (d.day >= 3) startDay3(true); else if (d.day >= 2) startDay2(true);
  if (d.home) S.home=d.home;
  // One-time side activities stay done on later mornings.
  if (S.home.baked && S.baking) S.baking.stage='done';
  if(d.later){
    for(const q of Object.values(S.quests))q.state='done';
    S.ending=1;
    S.picnic={served:[],last:null,playing:false,later:true};
    renderQuests();
    headHome(d.night);
    return;
  }
  if(d.picnic){
    for(const q of Object.values(S.quests))q.state='done';
    S.shell.taken=true;
    S.quests.glow.have=4;
    beginSupper(d.picnic,d.night);
    return;
  }
  const p = d.progress;
  if (!p) { renderQuests(); return; }
  const P = S.player, f = p.flags, w = p.world;
  for (const id in p.quests) S.quests[id] = { ...S.quests[id], ...p.quests[id] };
  S.metOwl = f.metOwl; S.hinted = new Set(f.hinted); S.early = f.early;
  S.visitedCave = f.visitedCave; S.visitedCove = f.visitedCove;
  S.hasLantern = f.hasLantern; S.moleLantern = f.moleLantern; S.boat = f.boat; S.boatAt = f.boatAt || S.boatAt; S.fed = !!f.fed;
  S.visitedHighland = !!f.visitedHighland; S.bridge = !!f.bridge; S.northWondered = !!f.northWondered; S.d4Bye = !!f.d4Bye;
  S.visitedDeep = !!f.visitedDeep;
  w.ducklings.forEach((s, i) => Object.assign(S.ducklings[i], s));
  w.berries.forEach((b, i) => { S.bushes[i].berry = b; });
  S.shell.taken = w.shellTaken;
  w.glowcaps.forEach((t, i) => { S.glowcaps[i].taken = t; });
  w.lanterns.forEach((on, i) => { S.litOn[i] = on; S.lit[i] = on ? 1 : 0; });
  S.lightT = S.lit.reduce((a, b) => a + b, 0) / S.lit.length;
  w.pools.forEach((seen, i) => { if (S.pools[i]) S.pools[i].seen = seen; });
  w.wood.forEach((st, i) => { if (S.wood[i]) S.wood[i].state = st; });
  S.tideT = w.tide;
  (w.eels || []).forEach((c, i) => { if (S.eels && S.eels[i]) S.eels[i].caught = c; });
  (w.hlit || []).forEach((on, i) => { if (S.hLanterns && S.hLanterns[i]) { S.hLanterns[i].lit = on; S.hLit[i] = on; } });
  (w.planks || []).forEach((tk, i) => { if (S.hPlanks && S.hPlanks[i]) S.hPlanks[i].taken = tk; });
  (w.seeds || []).forEach((c, i) => { if (S.seeds && S.seeds[i]) S.seeds[i].caught = c; });
  (w.pearls || []).forEach((tk, i) => { if (S.pearls && S.pearls[i]) S.pearls[i].taken = tk; });
  (w.jellies || []).forEach((c, i) => { if (S.jellies && S.jellies[i]) S.jellies[i].caught = c; });
  (w.anems || []).forEach((on, i) => { if (S.anems && S.anems[i]) S.anems[i].lit = on; });
  for (const n of S.npcs) {
    const s = p.npcs[n.id]; if (!s) continue;
    // Older saves placed Digby against the eastern wall.
    if (n.id==='mole' && s.scene==='cave' && s.x===930 && s.y===890 && !s.digging) continue;
    // Sailing used to pull the lantern quest giver out of the lagoon.
    if (n.id==='puffin' && d.day===5 && s.scene!=='deep') continue;
    if (n.id==='puffin' && s.scene==='isle' && s.x===668 && s.y===962) [n.x,n.y]=PUFF_SPOT.isle;
    else { n.x = s.x; n.y = s.y; }
    n.scene = s.scene; n.digging = s.digging; if ('hiding' in s) n.hiding = s.hiding;
  }
  if (d.day>=5) finishClimb();
  if (p.visit) S.visit=p.visit;
  if (S.day>=3){
    const nana=S.npcs.find(n=>n.id==='nana'), pebble=S.npcs.find(n=>n.id==='pebble');
    if (nana.scene==='isle' && nana.x===1180) Object.assign(nana,{x:1068,y:498});
    if (pebble.x===1250 && pebble.y===470) pebble.x=1290;
  }
  if (p.baking){
    S.baking=p.baking;
    if (S.baking.stage==='gather') nextIngredient();
  }
  if (p.scene==='kitchen') Object.assign(S.npcs.find(n=>n.id==='hog'),hazelInside);
  if (p.scene==='island') S.byRockfall=true;
  if (p.scene==='treehouse') S.atDesk=S.atShelf=true;
  S.scene = p.scene; P.x = p.player.x; P.y = p.player.y; P.face = p.player.face;
  if(d.day===6){
    if(inMill(S.scene))placeClover(S.scene);
    Object.assign(S.npcs.find(n=>n.id==='pony'),sorrelBank);
  }
  // A save from before the shelf repaint can be inside a widened pool.
  if (S.scene === 'cove' && inPool(P.x,P.y)) {
    const shore = {x:COVE_LADDER.x,y:COVE_LADDER.y+48};
    const route = findCovePath(shore.x,shore.y,P.x,P.y);
    const bank = route?.[route.length-1] ?? shore;
    P.x = bank.x; P.y = bank.y;
  }
  unstickPlayer();
  // Don't start a conversation or a scene change the moment the game opens.
  for (const n of S.npcs) n.near = n.scene === S.scene && d2(P.x, P.y, n.x, n.y + (n.perch ? 78 : 0)) < 120;
  S.doorArmed = S.shaftArmed = S.coveLadderArmed = S.ladder2Armed = false;
  cam.snap = true;
  for (const k in grids) delete grids[k];
  clearGround();
  renderQuests();
}
