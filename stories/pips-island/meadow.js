// Starbell Hollow. Trace the plateau, spring and landmarks in the painting's
// native coordinates, then scale once to the main island's walking distances.
const MEADOW_SCALE = W/1448;
const meadowPoint = ([x,y])=>[x*MEADOW_SCALE,y*MEADOW_SCALE];
const meadowEdge = smoothPts([
  [95,175],[137,94],[327,32],[492,133],[687,35],[834,24],[925,161],
  [1180,46],[1316,102],[1358,204],[1276,300],[1430,428],[1394,565],
  [1263,612],[1410,810],[1222,883],[1159,982],[946,902],[780,1016],
  [553,1003],[435,922],[270,1027],[118,879],[148,787],[20,739],[113,603],
  [4,481],[65,353],[153,293]
].map(meadowPoint),4);
const meadowPool = smoothPts([
  [816,317],[870,257],[949,253],[974,192],[1106,181],[1174,260],
  [1110,334],[1013,355],[894,390],[838,360]
].map(meadowPoint),4);
const bells = [[353,425],[965,382],[1039,788]].map(meadowPoint);
const meadowGate = {x:1138,y:1612};
const meadowProps = [];
function plantMeadow(kind,radius,locations){
  const [l,t,w,h]=STORY_ART.sprites[kind].draw;
  for (const [px,py,s=1,face=1] of locations){
    const [x,y]=meadowPoint([px,py]), left=(face===1?l:-l-w)*s;
    const box=[left,t*s,left+w*s,(t+h)*s];
    meadowProps.push({kind,x,y,s,face,box,r:radius*s});
  }
}
plantMeadow('old-cherry',44,[[379,384],[597,835,.82],[1180,302,.78]]);
plantMeadow('wild-cherry',20,[
  [644,117,.79],[750,85,.72,-1],[201,175,.88],[476,180,.9,-1],[782,188,.85],[231,493,.8,-1],[451,563],
  [111,715,.73],[347,823,.8],[540,949,.72,-1],[591,463,.82,-1],
  [795,612,.83],[900,894,1,-1],[1000,752,.91],[1128,535,.88,-1],
  [1257,734,.76],[1302,407,.65,-1],[743,930,.92]
]);
plantMeadow('hollow-birch',15,[
  [160,209],[295,154,.77],[523,194],[798,276,.94],[870,201,.78],
  [1215,163],[1267,209,.77],[736,381,.82],[79,472,.74],[224,550],
  [551,327,.82],[312,718],[272,779,.82],[193,866],[451,914,.76],
  [637,674],[825,771],[890,672,.7],[977,519],[1167,588,.88],
  [1240,529],[1197,806],[1103,907,.75],[790,955,.78],[495,708,.94]
]);
plantMeadow('azalea',19,[
  [645,129,.8],[743,102,.8],[252,182],[331,384],[438,399,.7],[191,385],[428,520],[308,577,.8],
  [526,276],[707,331],[803,261],[914,211],[1147,352],[1266,222,.78],
  [1201,580],[985,544],[869,613],[1040,742,.76],[968,809],[1138,863],
  [850,765],[835,926],[778,902,.78],[597,915],[554,848,.87],[378,830],
  [217,692],[205,876,.8],[605,612],[470,720],[778,540,.83]
]);
plantMeadow('daisy-rock',23,[
  [326,142],[210,357,.8],[462,446],[579,197],[705,288],[795,345,.8],
  [878,380],[1237,327,.78],[1245,364],[1361,495],[1031,552],
  [1258,801],[1100,843],[925,681,.7],[790,778],[441,884],[291,892],
  [527,630],[165,745],[120,548],[631,946],[761,952,.8]
]);
plantMeadow('log-seat',27,[[244,316],[835,401],[1090,635],[369,685],[743,865]]);
function meadowWalkable(x,y){
  if (S?.day===6 && onWestBank('meadow',x,y)) return false;
  if (y>H-65 || inPoly(meadowPool,x,y)) return false;
  if (!inPoly(meadowEdge,x,y) && !(y>1450 && Math.abs(x-meadowGate.x)<410)) return false;
  for(const p of meadowProps){
    if (Math.abs(x-p.x)<p.r && (x-p.x)**2+(y-p.y)**2<p.r*p.r) return false;
  }
  return true;
}
const bellNotes=[523,659,784];
function updateMeadow(){
  const P=S.player, v=S.visit;
  if (d2(P.x,P.y,meadowGate.x,meadowGate.y)<38) return goTo('highland');
  checkVisitDoor();
  if (S.trans) return;
  const i=bells.findIndex(([x,y])=>d2(P.x,P.y,x,y)<55);
  if (i===S.nearBell) return;
  S.nearBell=i;
  if (i<0) return;
  chime([bellNotes[i]],.22);
  if (v.bells.includes(i)) return;
  const remember=()=>{
    v.bells.push(i);
    renderQuests();
    if (v.bells.length===3) speak('pip.highland.listen');
  };
  if (!v.bells.length) offer('pip.highland.bells.offer','Find the bells',remember);
  else remember();
}
function drawMeadow(t){
  drawStoryGround('meadow',W,H,()=>{
    ctx.fillStyle='#dfe8ea'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle=C.grass; polyPath(meadowEdge); ctx.fill();
    ctx.fillStyle=C.pond; polyPath(meadowPool); ctx.fill();
  });
  const ents=[{y:S.player.y,f:()=>drawPipStyled(t)}];
  if(S.day===6) addWestGate(ents);
  meadowProps.forEach(({kind,x,y,s,face,box,r},i)=>{
    if (!onScreen(x,y,[box[0]-80,box[1],box[2]+180,box[3]+125])) return;
    ents.push({y,f:()=>faded(x,y,box,()=>cached('meadow:'+i,x,y,box,
      ()=>paintStorySprite(kind,x,y,face,s),{shadow:r*1.2,h:-box[1]*.88}))});
  });
  bells.forEach(([x,y],i)=>ents.push({y,f:()=>{
    const lit=S.visit.bells.includes(i);
    cached('bell-'+lit+i,x,y,[-37,-76,37,10],()=>paintStorySprite(lit?'bell-gold':'bell-blue',x,y,1,1.35),{shadow:19,h:40});
    sparkle(x+7,y-61,t+i);
  }}));
  ents.push({y:meadowGate.y,f:()=>drawGardenGate(meadowGate.x,meadowGate.y)});
  ents.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
  // Two small ripples echo the painted spring without redrawing its surface.
  if (onScreen(1710,470,[-80,-50,80,50])){
    ctx.save();
    for(let i=0;i<2;i++){
      const u=(t*.35+i*.5)%1;
      ctx.strokeStyle='rgba(255,253,205,'+(.44*(1-u))+')';
      ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.ellipse(1710,470,8+63*u,4+30*u,0,0,Math.PI*2); ctx.stroke();
    }
    ctx.restore();
  }
  // A handful of falling petals around each of the old flowering trees.
  for (const {x,y,s,kind} of meadowProps){
    if (kind!=='old-cherry'||!onScreen(x,y,[-155,-225,190,45])) continue;
    for(let i=0;i<12;i++){
      const u=(t*.15+i*.37)%1;
      const px=x+s*(Math.sin(i*7)*108+u*65+Math.sin(i+t)*12);
      const py=y+s*(u*177-145);
      ell(px,py,3,1.2+Math.sin(i+u*14),'rgba(255,199,182,'+Math.sin(u*Math.PI)+')');
    }
  }
  drawPops(); drawTargetRing();
}
