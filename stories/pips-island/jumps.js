// Shortcuts behind the cog's "Jump to a place" button, for testing.
// Each row is [label, how to get there]. The day starts fresh first, with everything before it done.
//   to / from   arrive through the usual door, so the entry spot and welcome lines are the real ones
//   at          stand at [scene, x, y] instead
//   prep        set up progress that place expects, after the day has started
//   save        extra fields for restoreSave (evenings)
//   pass        Day 6 only: the rockfall is already cleared
// ---------- Jumps ----------
const finishQuests=(...ids)=>ids.forEach(id=>{ S.quests[id].state='done'; });
const sailedOver=()=>{ finishQuests('sail'); arriveBy({to:'isle'}); };
// The beacon is lit and the moon arch spotted. The boat comes in once Pip steps outside.
const archFound=()=>{
  sailedOver();
  S.home.beacon={dials:keeperCode.slice(),heard:[],bearing:1710,intro:true,read:true,lit:true,searching:true,found:true};
};
const boatMoored=()=>{ archFound(); S.home.beacon.boat=true; };
const bridgeMended=()=>{
  finishClimb();
  finishQuests('trail','bridge');
  S.seeds.forEach(s=>s.caught=false);
  S.quests.seeds.have=0;
  S.visitedHighland=true;
};
const atDoor={scene:'island',x:pipDoor.x+30,y:pipDoor.y-150};
const bedtimeJump=['Bedtime',{save:{later:true,night:atDoor}}];
const JUMPS=[
  [['Morning',{}],
    ['Digby’s burrow',{to:'cave'}],
    ['Pip’s house',{to:'home'}],
    ['Picnic',{save:{picnic:[]}}],
    ['Bedtime',{save:{picnic:[],night:atDoor}}]],
  [['Morning',{}],
    ['Post office',{to:'treehouse'}],
    ['Hazel’s kitchen',{to:'kitchen'}],
    ['Digby’s workshop',{to:'workshop',from:'cave'}],
    ['Seagrass Cove',{to:'cove',from:'cave'}],
    ['Shellstrand',{to:'strand',from:'cove'}],
    ['Turtle Lagoon',{to:'lagoon',from:'strand'}],
    bedtimeJump],
  [['Morning',{}],
    ['Puffin Isle',{sail:'isle'}],
    ['Nana’s house',{to:'nursery',from:'isle',prep:sailedOver}],
    ['Lighthouse',{to:'lighthouse',from:'isle',prep:sailedOver}],
    ['Keeper’s boat',{to:'isle',from:'lighthouse',prep:archFound}],
    ['Moonwake Cove',{to:'moonwake',from:'isle',prep:boatMoored}],
    bedtimeJump],
  [['Morning',{}],
    ['Highlands',{to:'highland'}],
    ['Cloud meadow',{at:['highland',PICNIC.x,PICNIC.y+150],prep:bridgeMended}],
    ['Echo Falls',{to:'echo',from:'highland'}],
    ['Starbell Hollow',{to:'meadow',from:'highland',prep:bridgeMended}],
    ['Blossom Lookout',{to:'hollow',from:'meadow',prep:bridgeMended}],
    ['Willow Garden',{to:'garden',from:'home'}],
    bedtimeJump],
  [['Morning',{}],
    ['The Deep',{to:'deep',from:'cove'}],
    bedtimeJump],
  [['Morning',{}],
    ['Rockfall',{at:['island',PASS_STOP.x+150,PASS_STOP.y]}],
    ['Heather Downs',{at:['downs',1400,700],pass:true}],
    ['Windmill',{to:'mill',from:'downs',pass:true}],
    ['Gear loft',{to:'loft',from:'mill',pass:true}],
    ['Gannet Point',{to:'gannet',from:'downs',pass:true}],
    ['Hidden Valley',{to:'vale',from:'downs',pass:true}],
    ['Sunset Bluff',{to:'bluff',from:'downs',pass:true}],
    ['Bluff picnic',{to:'bluff',from:'downs',pass:true,prep:()=>finishQuests('flour','brood','orchard')}],
    bedtimeJump],
];

function jumpTo(day,{to,from='island',at,sail:port,prep,save,pass},home,keep=null){
  home=JSON.parse(JSON.stringify(home || {beds:[0,0,0]}));
  delete home.pathClear; delete home.clearing;
  if (pass) Object.assign(home,{pathClear:true,clearing:{left:CLEAR_PILES.map(()=>0),seen:true}});
  restoreSave({day,home,progress:save?null:keep,...save});
  if (prep) prep();
  if (at){
    S.scene=at[0];
    Object.assign(S.player,{x:at[1],y:at[2]});
    unstickPlayer();
    cam.snap=true;
  }
  if (port) sail(port);
  if (to){ goTo(to); S.trans.from=from; }
  renderQuests();
  if (!to && !port && !at && !save) gameDelay(()=>speak(day===1?'pip.start':`pip.day${day}.start`),400);
}
