// Each recipe is a fresh hunt. Keep partial matches and measures in S.baking
// so a child can leave the kitchen (or close the game) between any two taps.
const kitchenLabels={gather:'Pantry',honey:'Follow the bee',berries:'Blueberry bush',mix:'Blue bowl',stir:'Stir',bake:'Oven',done:'Blueberry pie'};
const beeRoute=[[514,1115],[437,1185],[505,1315]], berryPatch={x:620,y:1460};
const cupboard={x:480,y:187};
function inviteBaking(next){
  offer('hog.recipe.offer','Bake a pie',()=>{
    S.baking.accepted=true;
    speak(['hog.recipe.plan',next?'hog.recipe.match':bakingHint()],next);
  });
}
function bakingHint(){
  const stage=S.baking.stage;
  // The pie is a one-time treat: on later mornings Hazel just remembers it.
  if (stage==='done' && S.home.baked && S.home.baked<S.day) return 'hog.kitchen.again';
  return ['bake','done'].includes(stage)?'hog.kitchen.'+stage:'hog.recipe.'+stage;
}
function nextIngredient(){
  const b=S.baking;
  b.stage=!b.picked.includes('Flour')?'gather':!b.picked.includes('Honey')?'honey':
    !b.picked.includes('Blueberries')?'berries':'mix';
}
function getIngredient(name){
  const b=S.baking;
  b.picked.push(name);
  nextIngredient();
  chime([523,659,784],.11); renderQuests();
  speak(bakingHint());
}
const mixingBowl = {x:221,y:280}, oven = {x:93,y:216}, kitchenExit = {x:185,y:408};
const hazelInside = {x:112,y:313};
function kitchenWalkable(x,y){
  if (x<36 || x>564 || y>405 || (x<413 ? y<211 : y<166)) return false;
  if (x<143 && y<233-x*.18 || x>508 && y<228) return false;
  if (x>330 && x<417 && y<226) return false;
  if (Math.abs(x-mixingBowl.x)<58 && y>235 && y<289) return false;
  return true;
}
function kitchenGoal(x,y){
  if (Math.abs(x-221)<62 && y>175 && y<289) return [221,310];
  if (x<145 && y<218) return [93,239];
  if (Math.abs(x-185)<53 && y>382) return [185,400];
  if (x>397 && y<198) return [cupboard.x,cupboard.y];
  return [x,y];
}
function updateCottageDoor(){
  if (S.day<2 || S.trans || S.dialog || eveningLocked()) return;
  if (d2(S.player.x,S.player.y,house.x-16,house.y+48)<27) goTo('kitchen');
}
function enterKitchenDoor(scene){
  S.atRecipe=false;
  const inside=scene==='kitchen';
  Object.assign(S.player, inside ? {x:185,y:336} : {x:574,y:1090});
  const hazel=S.npcs.find(n=>n.id==='hog');
  Object.assign(hazel, {scene,near:false}, inside ? hazelInside : {x:700,y:1050});
  renderQuests();
}
function kitchenTargets(){
  const stage=S.baking.stage;
  if (stage==='gather') return [cupboard];
  if (stage==='honey' || stage==='berries') return [kitchenExit];
  if (stage==='mix' || stage==='stir') return [mixingBowl];
  return stage==='bake'?[oven]:[];
}
function updateKitchen(){
  if (S.dialog || S.trans || pendingDialogue===S) return;
  const b=S.baking, p=S.player;
  if (d2(p.x,p.y,kitchenExit.x,kitchenExit.y)<26) return goTo('island');
  const target=kitchenTargets()[0];
  if (!target || target===kitchenExit || d2(p.x,p.y,target.x,target.y)>42){
    S.atRecipe=false; return;
  }
  if (S.atRecipe) return;
  S.atRecipe=true;
  if (b.stage==='gather' && !b.accepted && !b.jars) return inviteBaking(openRecipe);
  if (target!==oven) return openRecipe();
  if (S.ovenAt!=null) return;
  // The pie leaves Pip's paws, bakes for a moment, and comes back out golden.
  S.ovenAt=S.t; chime([392,330],.1);
  gameDelay(()=>{
    S.ovenAt=null; b.stage='done'; S.pieHeld=true; S.home.baked=S.day;
    chime([523,659,784,1047],.1); renderQuests();
    speak('hog.kitchen.done',()=>{S.pieHeld=false;});
  },1600);
}
function bakingOutside(){
  return S.day>=2 && S.scene==='island' && ['honey','berries'].includes(S.baking.stage);
}
function foragePoint(){
  if (S.baking.stage==='berries') return berryPatch;
  const [x,y]=beeRoute[S.baking.stop||0];
  return {x,y};
}
function updateForaging(){
  if (!bakingOutside() || S.dialog || S.trans || S.ending) return;
  const b=S.baking, {x,y}=foragePoint();
  if (d2(S.player.x,S.player.y,x,y)>49){ S.atRecipe=false;return; }
  if (S.atRecipe) return;
  if (b.stage==='berries'){
    S.atRecipe=true; openRecipe(); return;
  }
  if (b.stop===beeRoute.length-1) return getIngredient('Honey');
  b.stop=(b.stop||0)+1;
  S.beeFlight=S.t;
  chime([587,784],.08);
}
function drawForaging(t,ents){
  const b=S.baking;
  if (b.stage==='berries'){
    const {x,y}=berryPatch;
    ents.push({y,f:()=>{
      cached('wild-berries',x,y,[-64,-112,64,6],()=>paintStorySprite('wild-berries',x,y),{shadow:43,h:72});
      sparkle(x+19,y-64,t);
    }});
    return;
  }
  const [hx,hy]=beeRoute[beeRoute.length-1];
  ents.push({y:hy,f:()=>cached('skep',hx,hy,[-45,-79,45,8],()=>paintStorySprite('skep',hx,hy),{shadow:30,h:58})});
  for (const [x,y] of beeRoute.slice(0,-1))
    ents.push({y,f:()=>paintStorySprite('sunflower',x,y,1,.68)});
  const i=b.stop||0, [x,y]=beeRoute[i], [sx,sy]=beeRoute[Math.max(0,i-1)];
  const u=Math.min(1,(t-(S.beeFlight??-2))/1.35);
  const bx=sx+(x-sx)*u+Math.sin(t*3)*10, by=sy+(y-sy)*u-61-32*Math.sin(Math.PI*u)+Math.cos(t*5)*5;
  ents.push({y:by+148,f:()=>{
    styled(bx,by,[-32,-32,32,32],()=>paintStorySprite('bee',bx,by,x<sx?-1:1,1,.13*Math.sin(t*9)),{key:'guide-bee',fps:12});
    if (u===1) sparkle(bx+17,by-14,t);
  }});
}
// Keep the furniture separate from the floor so Pip can pass behind it.
function drawKitchen(t){
  const b=S.baking;
  ctx.fillStyle='#382419'; ctx.fillRect(cam.x,cam.y,cam.vw,cam.vh);
  drawStoryGround('kitchen',600,450,()=>{
    ctx.fillStyle='#ba804c'; ctx.fillRect(0,0,600,450);
  });
  const hazel=S.npcs.find(n=>n.id==='hog');
  const ents=[
    {y:S.player.y,f:()=>drawPipStyled(t)},
    {y:hazel.y,f:()=>roomCharacter('hazel',hazel.x,hazel.y,hazel.face||1)},
    {y:277,f:()=>cached('worktable:'+b.stage+(S.pieHeld?'h':''),221,280,[-65,-104,65,15],()=>{
      paintStorySprite('kitchen-table',221,280);
      // The bowl is poured into the pie, which Pip carries to the oven and back.
      if (b.stage==='bake' || S.pieHeld) return;
      groundContact(221,226,20,6,.4);
      paintStorySprite(b.stage==='done'?'kitchen-pie':'kitchen-bowl',221,229);
    },{shadow:50,h:44,shy:-7})}
  ];
  if ((b.stage==='bake' && S.ovenAt==null) || S.pieHeld) ents.push({y:S.player.y+1,f:()=>
    paintStorySprite('kitchen-pie',S.player.x+12*(S.player.face||1),S.player.y-16,1,.5)});
  ents.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
  if (S.ovenAt!=null){
    const glow=.25+.15*Math.sin((S.t-S.ovenAt)*8);
    ell(oven.x+10,oven.y-58,46,34,'rgba(255,168,74,'+glow.toFixed(2)+')');
  }
  for (const p of kitchenTargets()) sparkle(p.x+17,p.y-(p===mixingBowl?87:p===oven?89:p===kitchenExit?14:79),t);
  drawPops(); drawTargetRing();
}
