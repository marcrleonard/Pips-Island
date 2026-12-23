// Shellstrand and Turtle Lagoon share an optional, persistent rescue.
// Coordinates follow the paintings. The main cove's tide never closes a route.
// The painted waterline. Sand ends just above it, so Pip stops where the foam begins.
const strandLine=x=>842-30*Math.cos(x/77);
const strandShore=()=>{const a=[];for(let x=1400;x>=190;x-=70)a.push([x,Math.round(strandLine(x)+6)]);return a;};
const strandSand=[[121,154],[209,146],[294,215],[526,260],[657,316],[915,320],[1170,259],[1240,268],[1330,278],[1425,286],[1425,296],[1327,418],[1190,506],[1115,586],[1290,691],[1454,665],...strandShore(),[98,643],[80,421],[182,304]];
const wreck=[[72,517],[254,419],[296,503],[398,578],[289,635],[105,660]];
const lagoonEdge=[[48,560],[127,380],[105,258],[321,173],[524,66],[1121,59],[1356,172],[1399,320],[1334,367],[1469,483],[1399,667],[1326,791],[1189,876],[950,932],[821,944],[795,996],[742,996],[716,940],[510,927],[252,861],[89,694]];
const hideouts=[[288,642],[856,333],[1292,684]];
const reefs=[[770,626],[350,321],[1180,348]];
const strandWalk=(x,y)=>inPoly(strandSand,x,y) && !inPoly(wreck,x,y);
const lagoonWalk=(x,y)=>inPoly(lagoonEdge,x,y);
function shoreDepth(x,y){
  const sea=S.scene==='lagoon';
  const line=sea?897-.00035*(x-770)**2:842-30*Math.cos(x/77);
  return Math.max(0,Math.min(1,(sea?line-y:y-line)/48));
}
const turtleLine=key=>'pip.cove.turtles.'+key;
function shoreHud(){
  const h=S.home.turtles, found=h?.found.length||0, free=h?.free.length||0;
  return S.scene==='strand' ? [['turtles',found===3?'Lagoon arch':'Hatchlings',found+'/3',found===3?'done':'active']]
    : [['turtles',free===3?'At sea':free===found?'Back to the beach':'Guide to sea',free+'/3',free===3?'done':'active']];
}
function shoreWelcome(){
  S.byReef=-1;
  const h=S.home.turtles??={found:[],free:[],routes:{}};
  if (!h.beach){h.beach=true;return speak(turtleLine('intro'));}
  if (S.scene==='lagoon' && !h.lagoon){
    if (!h.found.length) return speak(turtleLine('empty'));
    h.lagoon=true;speak(turtleLine('reef'));
  }
}
function shoreGoal(x,y){
  if (S.scene==='strand'){
    if (x<300 && y<242) return [172,181];
    if (x>1173 && y<301) return [1330,285];
    for (const [hx,hy] of hideouts) if (d2(x,y,hx,hy)<86){ S.byTracks=false; return [hx,hy]; }
  } else {
    if (y>924 && Math.abs(x-768)<117) return [768,974];
    for (const [rx,ry] of reefs) if (d2(x,y,rx,ry)<134){ S.byReef=-1;return [rx,ry]; }
  }
  return [x,y];
}
function updateShore(){
  const p=S.player,h=S.home.turtles;
  if (S.scene==='strand'){
    if (d2(p.x,p.y,172,181)<36) return goTo('cove');
    checkVisitDoor();
    if (S.trans) return;
    const i=hideouts.findIndex(([x,y],i)=>!h.found.includes(i) && d2(x,y,p.x,p.y)<64);
    if (i<0){ S.byTracks=false; return; }
    if (S.byTracks) return;
    const rescue=()=>{
      h.found.push(i);chime([659,784,988],.1);renderQuests();
      const next=hideouts.findIndex((_,j)=>!h.found.includes(j));
      speak([h.found.length===1 && turtleLine('found'),turtleLine(next<0?'arch':['boat','hill','log'][next])]);
    };
    S.byTracks=true;
    if (!h.found.length) offer(turtleLine('beach'),'Help the babies',rescue);
    else rescue();
    return;
  }
  if (p.y>949) return goTo('strand');
  const i=reefs.findIndex(([x,y])=>d2(p.x,p.y,x,y)<111);
  if (i>=0 && p.goal && d2(p.goal.x,p.goal.y,...reefs[i])>115) return;
  if (i===S.byReef) return;
  S.byReef=i;
  if (i<0 || h.free.includes(i)) return;
  if (h.free.length===h.found.length) return speak(turtleLine('back'));
  if (!h.free.length && !Object.keys(h.routes).length)
    return offer(turtleLine('offer'),'Guide them',()=>openReef(i));
  openReef(i);
}
// A slow tide: a wet-sand band and a line of foam slide up and down the beach.
// The shore Pip can walk on never moves, so no route closes.
function drawStrandTide(t){
  const o=11*Math.sin(t*.55), xs=[];
  for(let x=-20;x<=1560;x+=40)xs.push(x);
  const edge=(x,k)=>strandLine(x)+o+k+3*Math.sin(x/53+t*1.3);
  ctx.save();
  ctx.beginPath();ctx.moveTo(-20,1030);
  xs.forEach(x=>ctx.lineTo(x,edge(x,0)));
  ctx.lineTo(1560,1030);ctx.closePath();
  ctx.fillStyle='rgba(54,168,182,.30)';ctx.fill();
  ctx.beginPath();
  xs.forEach((x,i)=>{const y=edge(x,-10);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
  ctx.strokeStyle='rgba(255,255,255,'+(.42+.18*Math.sin(t*.55))+')';ctx.lineWidth=5;ctx.lineJoin='round';ctx.stroke();
  ctx.beginPath();
  xs.forEach((x,i)=>{const y=edge(x,-26);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
  ctx.strokeStyle='rgba(125,95,45,'+(.10+.06*Math.sin(t*.55))+')';ctx.lineWidth=14;ctx.stroke();
  ctx.restore();
}
function drawShore(t){
  drawStoryGround(S.scene,1536,1024,()=>{});
  if (S.scene==='strand') drawStrandTide(t);
  const h=S.home.turtles;
  if (!h) return;
  const p=S.player, beach=S.scene==='strand';
  if (beach){
    hideouts.forEach(([x,y],i)=>{
      if (h.found.includes(i)) return;
      const wiggle=Math.max(0,Math.sin(t*1.8+i*2))**8;
      groundContact(x,y,16,4,.38);
      paintStorySprite('hatchling',x,y-4*wiggle,i===2?-1:1,.84);
    });
  } else {
    reefs.forEach(([x,y],i)=>{
      if (h.free.includes(i)) return;
      for(let j=0;j<5;j++){
        const u=(t*.47+j*.2)%1;
        ctx.beginPath();ctx.arc(x+28*Math.sin(j*4+u),y-55*u,4+4*u,0,Math.PI*2);
        ctx.strokeStyle='rgba(245,255,255,'+(.94-u*.8)+')';ctx.lineWidth=2;ctx.stroke();
      }
    });
    for(const i of h.free){
      const [x,y]=reefs[i], u=Math.min(1,(t-(S.released?.[i]??-10))/4);
      const tx=x+(690+i*80-x)*u+Math.sin(3*t+i)*9;
      paintStorySprite('little-swimmer',tx,y+(100-y)*u+Math.cos(t*2+i)*9,1,1-.3*u,.16*Math.sin(t*3+i));
    }
  }
  for(let i=0;i<h.found.length-h.free.length;i++){
    const back=S.trail[Math.max(0,S.trail.length-1-(i+1)*13)];
    const x=back?.x??p.x-36*(i+1),y=back?.y??p.y;
    paintStorySprite('hatchling',x,y-12*shoreDepth(x,y)+2*Math.sin(t*5+i),back?.f||1,.83);
  }
  drawPipStyled(t);drawTargetRing();
}
// Each map is a four-neighbour swimming puzzle. Visiting a sea star lights it
// permanently so backtracking is always safe, including after closing the game.
const reefMaps=[
  ['..E..','.#.#.','..*..','.#S#.'],
  ['...E..','.*#.#.','.#..*.','...##.','.#.S..'],
  ['*..E#..','.#.##.*','.#...#.','...#...','.#S#.*.']
];
function reefCells(level){
  const rows=reefMaps[level], cols=rows[0].length, cells=rows.join('');
  const stars=[], size=Math.min(590/cols,420/rows.length);
  const at=i=>[360+(i%cols-(cols-1)/2)*size,240+(Math.floor(i/cols)-(rows.length-1)/2)*size];
  const around=i=>[i-cols,i+cols,i-1,i+1].filter(j=>cells[j] && cells[j]!=='#' && (Math.abs(i-j)!==1 || Math.floor(i/cols)===Math.floor(j/cols)));
  for(let i=0;i<cells.length;i++) if(cells[i]==='*') stars.push(i);
  return {cells,stars,at,around,size};
}
function openReef(i){
  const h=S.home.turtles;
  S.reef=i;
  // Assign difficulty on first visit, including reefs left half finished.
  if (!h.routes[i]){
    const level=h.free.length+Object.keys(h.routes).length;
    h.routes[i]={pos:reefMaps[level].join('').indexOf('S'),lit:[],level};
  }
  clearGoal(); dragging=false;
  for (const k in keys) keys[k]=false;
  paintReef();recipe.showModal();playConversationVoice(turtleLine('guide'));
}
function reefNext(r,board){
  const {cells,stars,around}=board;
  const goal=stars.find(i=>!r.lit.includes(i))??cells.indexOf('E');
  const queue=[goal],seen=new Set(queue);
  for(const i of queue) for(const j of around(i)){
    if (j===r.pos) return i;
    if (!seen.has(j)){seen.add(j);queue.push(j);}
  }
}
function reefHint(){
  paintReef(true);playConversationVoice(turtleLine('hint'));
}
function stepReef(i,b){
  const h=S.home.turtles,r=h.routes[S.reef];
  if (b.cells[i]==='*' && !r.lit.includes(i)){
    r.lit.push(i);chime([659,880,1047],.1);
  } else chime([392+i*7],.06);
  r.pos=i;
  if (b.cells[i]==='E' && r.lit.length===b.stars.length){
    h.free.push(S.reef); delete h.routes[S.reef];
    S.released??={};S.released[S.reef]=S.t;
    leaveRecipe();renderQuests();chime([523,659,784,1047],.15);
    speak(turtleLine(h.free.length===3?'done':h.free.length===h.found.length?'back':'more'));
  } else paintReef();
}
function paintReef(hint=false){
  const r=S.home.turtles.routes[S.reef], b=reefCells(r.level), next=hint?reefNext(r,b):-1;
  station.querySelectorAll('button').forEach(el=>el.remove());
  bench.setTransform(1.5,0,0,1.5,0,0);
  const {can,k}=storyTerrain.lagoon;
  bench.drawImage(can,0,0,1536*k,905*k,0,0,720,480);
  bench.fillStyle='rgba(0,67,85,.34)';bench.fillRect(0,0,720,480);
  const moves=b.around(r.pos), size=b.size;
  recipeLabel(r.lit.length===b.stars.length?'Swim to the blue opening':'Visit the sea stars',r.lit.length+'/'+b.stars.length);
  for(let i=0;i<b.cells.length;i++){
    const [x,y]=b.at(i), k=b.cells[i], active=moves.includes(i);
    if(k==='#'){postPicture('reef',x,y,size*.98);continue;}
    const radius=size*(active ? .4 : .32);
    disc(x,y,radius+3,i===next?'#ffcb32':active?'#fff9d3':'#abebe583');
    disc(x,y,radius,k==='E'?'#023b76':active?'#62dbd9':'#116975b8');
    if(k==='*' && !r.lit.includes(i)) postPicture('sea-star',x,y,size*.59);
    if(k==='*' && r.lit.includes(i)) postText('✓',x,y,size*.46,size,'#ffec97');
    if(k==='E') postText('↑',x,y,size*.55,size,'#fff');
    if(i===r.pos) postPicture('little-swimmer',x,y,size*.87);
    if(active) recipeButton(x,y,size,size,k==='E'?'Open sea':k==='*'?'Sea star':'Swim '+i,()=>stepReef(i,b));
  }
}
