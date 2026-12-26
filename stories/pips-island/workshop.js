// The fossil case, the rock in Pip's paws and every turn survive a new morning.
const finds=[
  {art:'ammonite',name:'Spiral shell',line:'shell',x:58,y:128,pieces:[1,3,2,3,1,2,2,3,1]},
  {art:'frond',name:'Fern print',line:'leaf',x:97,y:125,rubbing:true},
  {art:'fish-stone',name:'Fish skeleton',line:'fish',x:136,y:127},
];
const caseX=i=>576+i*70;
function inviteDig(next){
  offer('mole.shop.offer','Find fossils',()=>{
    S.home.dig.accepted=true;
    speak(next?'mole.shop.plan':'mole.shop.intro',next);
  });
}
function digStep(){
  const d=S.home.dig;
  if (!d?.held) return d?.display.length===3?'full':'intro';
  // Every find is carried from the rocks to the workbench before Pip works on it.
  const h=d.held, unfinished=h.rubbing || h.dust.length || (finds[h.i].pieces && h.turns.some(Boolean));
  if (!h.benched && unfinished) return 'carry';
  if (d.held.rubbing) return 'rub';
  if (d.held.dust.length) return 'brush';
  // Old saves also assigned rotations to intact finds. Only fractured finds need the bench.
  return finds[d.held.i].pieces && d.held.turns.some(Boolean)?'bench':'shelf';
}
function workshopHud(){
  const label={intro:'Find a fossil',carry:'Workbench',brush:'Brush the rock',rub:'Fern rubbing',bench:'Workbench',shelf:'Display shelf',full:'Fossils'};
  const step=digStep();
  return [['fossil',label[step],(S.home.dig?.display.length||0)+'/3',step==='full'?'done':'active']];
}
// The nearest rock Pip can work on: the one already in hand, or any not yet on display.
function nearestRock(x,y){
  const d=S.home.dig;
  const left=finds.filter((f,i)=>d?.held?d.held.i===i:!d?.display.includes(i));
  const rock=(left.length?left:finds).reduce((a,b)=>d2(x,y,a.x,a.y)<d2(x,y,b.x,b.y)?a:b);
  return {kind:'rock',i:finds.indexOf(rock),x:rock.x,y:179};
}
function workshopGoal(x,y){
  // Finding a new path to the same station keeps it chosen.
  if (S.digTarget && S.digTarget.x===x && S.digTarget.y===y) return [x,y];
  S.digTarget=null;
  if (y>222) return [x,y];
  let spot;
  if (x<171 && digStep()!=='full') spot=nearestRock(x,y);
  else if (x>532){
    const i=Math.max(0,Math.min(2,Math.round((x-576)/70)));
    spot={kind:'case',i,x:caseX(i),y:197};
  } else if (Math.abs(x-390)<104) spot={kind:'bench',x:377,y:198};
  if (!spot) return [x,y];
  S.digTarget=spot;
  return [spot.x,spot.y];
}
function startRock(d,i){
  const level=d.display.length;
  const f=finds[i];
  d.held={i,dust:[],turns:f.pieces?.slice() || []};
  if (f.rubbing) d.held.rubbing=Array(dustSide**2).fill(0);
  else if (!f.pieces) d.held.dust=Array.from({length:5+level*2},(_,i)=>i);
  renderQuests();
  return speak(f.pieces?'mole.shop.bench':'mole.shop.carry');
}
function updateWorkshop(){
  const p=S.player, d=S.home.dig, step=digStep();
  if (p.moving && !p.goal) S.digTarget=null; // Keyboard movement cancels a tapped station.
  let spot=S.digTarget;
  if (spot && d2(p.x,p.y,spot.x,spot.y)>20) spot=null;
  // Walking up to the sparkling rocks and stopping starts the dig too. After closing it,
  // Pip steps away before it opens by itself again.
  const byRocks=p.x<171 && p.y<216;
  if (!byRocks) S.atRocks=false;
  else if (!spot && !S.atRocks && !p.target && !p.moving && step==='intro') spot=nearestRock(p.x,p.y);
  // Walking up works too. Only trigger once on arrival, even if the child closes the puzzle.
  const atBench=Math.abs(p.x-384)<63 && p.y<215;
  if(!atBench) S.atBench=false;
  if(!spot && atBench && !S.atBench && ['carry','bench','brush','rub'].includes(step) && !p.goal && !p.moving)
    spot={kind:'bench'};
  // A walk up to the counter works anywhere along it. Let a targeted walk
  // reach its selected slot so the new fossil is in view when Pip arrives.
  if (step==='shelf' && !spot && !S.digTarget && p.x>532 && p.y<=222 &&
      (!p.moving || Math.abs(p.x-caseX(d.held.i))<20)) spot={kind:'case'};
  if (!spot) return;
  if(spot.kind==='bench') S.atBench=true;
  if (byRocks) S.atRocks=true;
  clearGoal();p.moving=false;S.digTarget=null;
  if (spot.kind==='rock' && step==='intro' && !d.display.includes(spot.i)){
    if (!d.accepted && !d.display.length) return inviteDig(()=>startRock(d,spot.i));
    return startRock(d,spot.i);
  }
  if (spot.kind==='bench' && ['carry','bench','brush','rub'].includes(step)){
    d.held.benched=true; saveNow();
    return openFossil();
  }
  if (spot.kind==='case'){
    if (step==='shelf'){
      const i=d.held.i;
      d.display.push(i); d.held=null; saveNow();
      renderQuests();chime([523,659,784,1047],.12);
      return speak(['mole.shop.'+finds[i].line,d.display.length===3 && 'mole.shop.full']);
    }
    if (d.display.includes(spot.i)) return speak('mole.shop.'+finds[spot.i].line);
    if (!d.display.length && step==='intro') return speak('mole.shop.empty');
  }
  speak('mole.shop.'+step);
}
// Keep the fragments recognisable even at carrying size. Use the same cuts
// as the puzzle, including four-piece puzzles already in progress.
function brokenShell(x,y,size,turns){
  const {rect:[sx,sy,w,h]}=STORY_ART.sprites.ammonite;
  const n=Math.sqrt(turns.length), side=size/n;
  ctx.save();
  ctx.translate(x,y-size/2);
  turns.forEach((turn,i)=>{
    const col=i%n,row=Math.floor(i/n);
    ctx.save();
    ctx.translate((col-(n-1)/2)*side,(row-(n-1)/2)*side);
    ctx.rotate(turn ? (i%2?-.15:.12) : 0);
    ctx.drawImage(storyAtlases.fossils.bmp,sx+w*col/n,sy+h*row/n,w/n,h/n,
      -.42*side,-.42*side,.84*side,.84*side);
    ctx.restore();
  });
  ctx.restore();
}
function drawWorkshop(t){
  const d=S.home.dig, step=digStep();
  paintStorySprite('dig-alcove',0,0);
  paintStorySprite('bench-mat',365,89);
  for (let i=0;i<finds.length;i++){
    const f=finds[i];
    if (d?.display.includes(i)){
      shadow(caseX(i),132,19,30);
      paintStorySprite(f.art,caseX(i),132);
      continue;
    }
    if (d?.held?.i===i) continue;
    shadow(f.x,f.y+19,18,26);
    if (f.pieces) brokenShell(f.x,f.y+20,41,f.pieces);
    else paintStorySprite(f.art,f.x,f.y+20,1,.8);
    if (step==='intro') sparkle(f.x,f.y-18,t+i);
  }
  if (step==='carry' || step==='bench') sparkle(384,97,t);
  if (step==='shelf') sparkle(caseX(d.held.i),116,t);
}
function openFossil(){
  dragging=false;
  for (const k in keys) keys[k]=false;
  cancelAnimationFrame(dustFrame);
  paintFossil();
  recipe.showModal();
  playConversationVoice('mole.shop.'+(digStep()==='bench'?'turn':digStep()));
}
const dustSpots=[[0,0],[-94,-79],[83,86],[86,-65],[-72,98],[7,-130],[-130,19],[132,5],[15,135]];
function fossilHint(){
  paintFossil(true);
  const step=digStep();
  playConversationVoice('mole.shop.'+(step==='bench'?'hint':step));
}
// Save a small opacity map, so even a half-brushed fossil survives a trip home.
// Each cell is eight brush-space pixels. The enlarged mask softens the edges.
const dustSide=54;
let dustLayer, dustMask, dustFrame=0;
function dustField(h){
  if(h.grit) return h.grit;
  // Only count dirt that is visible on the irregular outline of this stone.
  const mask=document.createElement('canvas');
  mask.width=mask.height=dustSide;
  const g=mask.getContext('2d'),{atlas,rect}=STORY_ART.sprites[finds[h.i].art];
  const k=423/(8*Math.max(rect[2],rect[3]));
  g.drawImage(storyAtlases[atlas].bmp,...rect,27-rect[2]*k/2,27-rect[3]*k/2,rect[2]*k,rect[3]*k);
  const pixels=g.getImageData(0,0,dustSide,dustSide).data;
  const grit=Array.from({length:dustSide**2},(_,i)=>{
    if(pixels[i*4+3]<100)return 0;
    const x=(i%dustSide-26.5)*8,y=(Math.floor(i/dustSide)-26.5)*8;
    const r=Math.min(...h.dust.map(j=>d2(x,y,...dustSpots[j])));
    return Math.round(255*Math.min(1,Math.max(0,(84-r+6*Math.sin(i*37))/25)));
  });
  h.covered=grit.reduce((sum,a)=>sum+a,0);
  return h.grit=grit;
}
function drawFossilDust(h,hint){
  const grit=dustField(h);
  if(!dustMask){
    dustMask=document.createElement('canvas');
    dustMask.width=dustMask.height=dustSide;
    dustLayer=document.createElement('canvas');
    dustLayer.width=dustLayer.height=648;
  }
  const g=dustMask.getContext('2d'), mask=g.createImageData(dustSide,dustSide);
  let total=0, thickest=0;
  grit.forEach((a,i)=>{
    mask.data[4*i+3]=a;
    total+=a;
    if(a>grit[thickest]) thickest=i;
  });
  g.putImageData(mask,0,0);
  const layer=dustLayer.getContext('2d');
  layer.globalCompositeOperation='copy';
  layer.drawImage(storyTerrain.workshop.can,40,826,480,480,0,0,648,648);
  layer.globalCompositeOperation='destination-in';
  layer.drawImage(dustMask,0,0,648,648);
  const {atlas,rect}=STORY_ART.sprites[finds[h.i].art];
  const k=635/Math.max(rect[2],rect[3]);
  layer.drawImage(storyAtlases[atlas].bmp,...rect,324-rect[2]*k/2,324-rect[3]*k/2,rect[2]*k,rect[3]*k);
  bench.drawImage(dustLayer,144,24,432,432);
  recipeLabel('Sweep your paw across the dirt',Math.min(100,Math.round((1-total/h.covered)*110))+'%');
  if(hint){
    bench.strokeStyle='#ffe9a2';bench.lineWidth=4;
    bench.beginPath();bench.arc(148+8*(thickest%dustSide),28+8*Math.floor(thickest/dustSide),27,0,Math.PI*2);bench.stroke();
  }
}
// Interpolate between events so a fast finger doesn't leave holes in the stroke.
function brushStroke(h,from,to){
  const grit=dustField(h), dist=d2(...from,...to);
  const radius=37-S.home.dig.display.length*4;
  if(dist<2)return;
  const count=Math.ceil(dist/9);
  for(let j=1;j<=count;j++){
    const x=from[0]+(to[0]-from[0])*j/count,y=from[1]+(to[1]-from[1])*j/count;
    const u=Math.round((x-148)/8),v=Math.round((y-28)/8);
    for(let row=Math.max(v-5,0);row<=Math.min(v+5,53);row++){
      for(let col=Math.max(u-5,0);col<=Math.min(u+5,53);col++){
        const i=col+row*dustSide,d=d2(x,y,148+col*8,28+row*8);
        if(d<radius) grit[i]=Math.round(grit[i]*Math.min(1,d/radius)**2);
      }
    }
  }
  const left=grit.reduce((sum,a)=>sum+a,0);
  if(left<h.covered*.095){
    cancelAnimationFrame(dustFrame);
    h.dust=[];delete h.grit;delete h.covered;delete h.drifts;
    chime([523,659,784],.12);
    renderQuests();
    if (digStep()==='bench'){
      leaveRecipe();speak('mole.shop.bench');return;
    }
    paintFossil();saveNow();playConversationVoice('mole.shop.shelf');
    return;
  }
  const drifts=h.drifts||0, threshold=drifts===0?.8:.47;
  if(drifts<(S.home.dig.display.length?2:1) && left<h.covered*threshold){
    h.drifts=drifts+1;
    settleDust(h,to);
  }
  paintFossil();
}
function settleDust(h,[x,y]){
  cancelAnimationFrame(dustFrame);
  const start=performance.now();
  function drift(now){
    if(!recipe.open || S.scene!=='workshop'||S.home.dig.held!==h || !h.grit)return;
    const t=Math.min(1,(now-start)/740);
    const cx=Math.max(265,Math.min(455,x))+36*t-18,cy=Math.max(145,Math.min(300,y))+t*32;
    if(t===1){
      // A finite wisp can settle on an exposed patch, never across the whole find.
      h.grit.forEach((a,i)=>{
        const d=d2(cx,cy,148+8*(i%dustSide),28+8*Math.floor(i/dustSide));
        if(d<48)h.grit[i]=Math.max(a,Math.round(145*(1-d/48)));
      });
    }
    paintFossil();
    if(t<1){
      bench.save();bench.globalAlpha=.55*Math.sin(t*Math.PI);
      postPicture('dust-3',cx,cy,123);bench.restore();
      dustFrame=requestAnimationFrame(drift);
    }
  }
  dustFrame=requestAnimationFrame(drift);
}
station.addEventListener('pointerdown',e=>{
  if(S.scene!=='workshop' || !e.isPrimary)return;
  const step=digStep();
  if(step!=='brush' && step!=='rub')return;
  const h=S.home.dig.held, r=station.getBoundingClientRect();
  e.preventDefault();
  const point=p=>[(p.clientX-r.left)*720/r.width,(p.clientY-r.top)*480/r.height];
  let last=point(e);
  const sweep=p=>{
    if(p.pointerId!==e.pointerId || !recipe.open || digStep()!==step)return;
    const next=point(p);
    if(d2(...last,...next)<2)return;
    if(step==='rub') rubFern(h,last,next);
    else brushStroke(h,last,next);
    last=next;
  };
  station.setPointerCapture(e.pointerId);
  station.addEventListener('pointermove',sweep);
  station.addEventListener('lostpointercapture',()=>{
    station.removeEventListener('pointermove',sweep);
    if(S.home.dig?.held===h)saveNow();
  },{once:true});
});
function paintFossil(hint=false){
  const h=S.home.dig.held, f=finds[h.i], a=STORY_ART.sprites[f.art], image=storyAtlases.fossils.bmp;
  station.querySelectorAll('button').forEach(b=>b.remove());
  bench.setTransform(1.5,0,0,1.5,0,0);
  const earth=storyTerrain.workshop.can;
  bench.drawImage(earth,90,766,900,600,0,0,720,480);
  bench.fillStyle='rgba(49,24,12,.48)';bench.fillRect(0,0,720,480);
  const step=digStep();
  if (step==='rub') return drawRubbing(h,hint);
  if (step==='brush'){
    postPicture(f.art,360,240,423);
    drawFossilDust(h,hint);
    return;
  }
  if (step==='shelf'){
    recipeLabel(f.name,'✓');
    postPicture(f.art,360,200,356);
    postButton('To the shelf',360,425,209,carryToShelf);
    return;
  }
  const [sx,sy,w,b]=a.rect, n=Math.sqrt(h.turns.length), side=405/n;
  recipeLabel('Turn the pieces to fit',h.turns.filter(t=>!t).length+'/'+h.turns.length);
  postPicture(f.art,86,235,132);
  h.turns.forEach((turn,i)=>{
    const col=i%n,row=Math.floor(i/n),x=213+(col+.5)*side,y=37+(row+.5)*side;
    bench.save();bench.translate(x,y);
    bench.fillStyle='#463126';bench.fillRect(-side/2,-side/2,side,side);
    bench.rotate(turn*Math.PI/2);
    bench.drawImage(image,sx+w*col/n,sy+b*row/n,w/n,b/n,-side/2,-side/2,side,side);
    bench.strokeStyle=hint && i===h.turns.findIndex(Boolean)?'#ffdf69':turn?'#dcb07a':'#86b879';
    bench.lineWidth=4;bench.strokeRect(-side/2+2,-side/2+2,side-4,side-4);bench.restore();
    if (turn) recipeButton(x,y,side,side,'Turn piece '+(i+1),()=>{
      h.turns[i]=(turn+1)%4;
      chime(h.turns[i]?[392]:[659,880],.08);
      paintFossil();
      if (digStep()==='shelf'){renderQuests();saveNow();playConversationVoice('mole.shop.shelf');}
    });
  });
}

// Separate the golden fern from its slate once. Only the leaf counts toward
// the rubbing, so the child can follow its shape without colouring in a square.
let fernPrint;
function prepareFern(){
  if (fernPrint) return fernPrint;
  const make=size=>{
    const c=document.createElement('canvas');
    c.width=c.height=size;
    return c.getContext('2d');
  };
  const ink=make(590), mask=make(dustSide), reveal=make(590);
  const {atlas,rect}=STORY_ART.sprites.frond;
  ink.drawImage(storyAtlases[atlas].bmp,...rect,0,0,590,590);
  const image=ink.getImageData(0,0,590,590), p=image.data;
  for(let j=0;j<p.length;j+=4){
    const gold=Math.max(0,Math.min(1,(p[j]-p[j+2]-20)/60));
    p[j+3]*=gold;
    const shade=26+p[j+1]*.23;
    p[j]=shade+10;p[j+1]=shade;p[j+2]=shade-4;
  }
  ink.putImageData(image,0,0);
  mask.imageSmoothingQuality='high';
  mask.drawImage(ink.canvas,0,0,dustSide,dustSide);
  const cells=mask.getImageData(0,0,dustSide,dustSide), leaf=[];
  for(let i=0;i<dustSide**2;i++) if(cells.data[i*4+3]>45) leaf.push(i);
  return fernPrint={ink,mask,reveal,cells,leaf};
}
function rubFern(h,from,to){
  const n=Math.ceil(d2(...from,...to)/9);
  for(let j=1;j<=n;j++){
    const x=from[0]+(to[0]-from[0])*j/n,y=from[1]+(to[1]-from[1])*j/n;
    const u=Math.round((x-148)/8),v=Math.round((y-28)/8);
    for(let row=Math.max(v-4,0);row<=Math.min(v+4,53);row++){
      for(let col=Math.max(u-4,0);col<=Math.min(u+4,53);col++){
        const i=col+row*dustSide,dist=d2(x,y,148+col*8,28+row*8);
        if(dist<31) h.rubbing[i]=Math.min(255,h.rubbing[i]+Math.round((31-dist)*5));
      }
    }
  }
  paintFossil();
}
function drawRubbing(h,hint){
  const {ink,mask,reveal,cells,leaf}=prepareFern();
  const progress=leaf.reduce((sum,i)=>sum+h.rubbing[i],0)/(255*leaf.length);
  const done=progress>=.85;
  h.rubbing.forEach((a,i)=>cells.data[4*i+3]=done?255:a);
  mask.putImageData(cells,0,0);
  reveal.globalCompositeOperation='copy';
  reveal.drawImage(mask.canvas,0,0,590,590);
  reveal.globalCompositeOperation='source-in';
  reveal.drawImage(ink.canvas,0,0);
  bench.save();
  bench.fillStyle='rgba(255,235,185,.94)';
  bench.fillRect(119,10,482,460);
  bench.globalAlpha=hint?.48:.15;
  bench.drawImage(ink.canvas,144,24,432,432);
  bench.globalAlpha=1;
  bench.drawImage(reveal.canvas,144,24,432,432);
  bench.restore();
  recipeLabel('Rub along the fern',Math.min(100,Math.floor(progress*100/.85))+'%');
  if(done){
    delete h.rubbing;
    renderQuests();saveNow();chime([523,659,784],.12);
    playConversationVoice('mole.shop.shelf');
    postButton('To the shelf',360,438,209,carryToShelf);
  }
}
function carryToShelf(){
  leaveRecipe();
  setGoal(caseX(S.home.dig.held.i),116);
}
