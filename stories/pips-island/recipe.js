// Each station has one painting and large touch targets. Redraw only on
// input so the main game and the camera can sleep while a puzzle is open.
const recipe=document.getElementById('recipe');
const station=recipe.querySelector('.station');
const bench=station.querySelector('canvas').getContext('2d');
const jarIcons=['wheat','bee','ripe'];
const scoops=['kitchen-flour','kitchen-honey','kitchen-berries'];
const portions=[2,1,4];
const berrySpots=[[101,92],[290,82],[459,91],[617,120],[186,224],[372,216],[536,246],[81,349],[264,383],[434,356],[620,404]];
let turned=[], recipeDone=false;
function shuffled(values){
  for (let i=values.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [values[i],values[j]]=[values[j],values[i]];
  }
  return values;
}
function openRecipe(){
  const b=S.baking, backdrop=stationArt();
  if (!storyAtlases[backdrop]?.bmp || !storyAtlases.baking?.bmp ||
      (backdrop==='bowl' && !storyAtlases.filling?.bmp)) return;
  clearGoal(); dragging=false;
  for (const k in keys) keys[k]=false;
  b.jars??=shuffled([0,0,1,1,2,2]);
  b.matches??=[];
  b.fruit??=shuffled([0,0,0,0,1,1,1,2,2,2,2]);
  b.ripe??=[];
  b.amounts??=[0,0,0];
  b.turns??=0;
  turned=[]; recipeDone=false;
  paintRecipe();
  recipe.showModal();
  if (!recipeDone) recipeHint();
}
function stationArt(){
  return S.baking.stage==='gather'?'pantry':S.baking.stage==='berries'?'leaves':'bowl';
}
function recipeHint(){
  const stage=S.baking.stage;
  playConversationVoice('hog.recipe.'+(stage==='gather'?'match':stage==='berries'?'pick':stage==='mix'?'measure':'stir'));
}
function leaveRecipe(){
  if(clearingOpen) closeClearing();
  if (S.scene==='nursery') stopPuffTune();
  postVoice=null;
  recipe.close(); stopVoice(); dragging=false;
  saveNow();
}
recipe.querySelector('.leave').onclick=leaveRecipe;
recipe.querySelector('.hint').onclick=()=>{
  if (clearingOpen) return clearHint();
  if (postVoice) return playConversationVoice(postVoice);
  if (isWest(S.scene)) return westHint();
  if (S.scene==='echo') return echoHint();
  if (S.scene==='lagoon' && !postVoice) return reefHint();
  if (S.scene==='workshop') return fossilHint();
  if (S.scene==='nursery') return puffHint();
  if (S.scene==='lighthouse' || S.scene==='moonwake') return towerHint();
  recipeHint();
};
recipe.addEventListener('cancel',e=>{e.preventDefault();leaveRecipe();});
function food(name,x,y,size,angle=0){
  const s=STORY_ART.sprites[name];
  bench.save(); bench.translate(x,y); bench.rotate(angle);
  bench.drawImage(storyAtlases[s.atlas].bmp,...s.rect,-size/2,-size/2,size,size);
  bench.restore();
}
// A drawn tick, centred on its point: a glyph's ✓ sits off-centre in most fonts.
function checkMark(x,y,size,color='#fff9e6'){
  const s=size/2;
  bench.save();bench.strokeStyle=color;bench.lineWidth=size*.17;bench.lineCap='round';bench.lineJoin='round';
  bench.beginPath();bench.moveTo(x-s*.6,y+s*.02);bench.lineTo(x-s*.15,y+s*.45);bench.lineTo(x+s*.62,y-s*.42);bench.stroke();
  bench.restore();
}
function disc(x,y,r,color){
  bench.fillStyle=color;
  bench.beginPath();bench.arc(x,y,r,0,Math.PI*2);bench.fill();
}
function recipeButton(x,y,w,h,label,action){
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label',label);
  Object.assign(button.style,{left:(x-w/2)/7.2+'%',top:(y-h/2)/4.8+'%',width:w/7.2+'%',height:h/4.8+'%'});
  button.onclick=action;
  station.appendChild(button);
  return button;
}
function recipeLabel(text,count){
  recipe.querySelector('.instruction').textContent=text;
  recipe.querySelector('.counter').textContent=count;
}
function stationBackground(art){
  for(const button of station.querySelectorAll('button')) button.remove();
  bench.setTransform(1.5,0,0,1.5,0,0); bench.imageSmoothingQuality='high';
  bench.drawImage(storyAtlases[art].bmp,0,0,720,480);
}
function paintRecipe(){
  stationBackground(stationArt());
  const b=S.baking;
  if (b.stage==='gather') paintJars(b);
  else if (b.stage==='berries') paintBerries(b);
  else paintMix(b);
  if (recipeDone){
    station.querySelectorAll('button').forEach(el=>el.remove());
    disc(645,410,50,'#405d35'); disc(645,406,47,'#92bc59');
    checkMark(645,406,52);
    recipeButton(645,409,120,120,'Take it with you',finishStation);
  }
  saveNow();
}
function finishStation(){
  leaveRecipe();
  const b=S.baking;
  if (b.stage==='gather') getIngredient('Flour');
  else if (b.stage==='berries') getIngredient('Blueberries');
  else { b.stage='bake'; renderQuests(); speak(bakingHint()); }
  saveNow();
}
function paintJars(b){
  recipeDone=b.matches.length===3;
  recipeLabel(recipeDone?'Flour for the pie!':'Find the pairs',b.matches.length+'/3');
  b.jars.forEach((kind,i)=>{
    const x=155+i%3*205, y=i<3?149:342, paired=b.matches.includes(kind);
    const visible=paired || turned.includes(i);
    if (visible){
      disc(x,y,70,'#592d15aa');disc(x,y,65,paired?'#dce9a7':'#fff2cf');
      food(jarIcons[kind],x,y,126);
    } else food('crock',x,y,178);
    if (paired) return;
    recipeButton(x,y,172,178,'Pantry jar '+(i+1),()=>{
      if (turned.length===2) turned=[];
      if (turned.includes(i)) return;
      turned.push(i);
      const match=turned.length===2 && b.jars[turned[0]]===kind;
      if (match){ b.matches.push(kind); turned=[]; }
      chime(match?[523,659,784]:[392+kind*55],.1);
      paintRecipe();
    });
  });
  if (recipeDone) food('kitchen-flour',360,242,188);
}
function paintBerries(b){
  recipeDone=b.ripe.length===4;
  recipeLabel(recipeDone?'A basket of berries!':'Pick the blue ones',b.ripe.length+'/4');
  berrySpots.forEach(([x,y],i)=>{
    if (b.ripe.includes(i)) return;
    const kind=b.fruit[i];
    food(['ripe','green-berry','pink-berry'][kind],x,y,142,i%2?.25:-.27);
    recipeButton(x,y,132,132,['Blue berry','Green berry','Pink berry'][kind],()=>{
      if (kind){
        recipeLabel('Let that one grow',b.ripe.length+'/4');
        playConversationVoice('hog.recipe.unripe');return;
      }
      b.ripe.push(i);chime([523+b.ripe.length*85]);paintRecipe();
    });
  });
  if (recipeDone) food('kitchen-berries',360,244,220);
}
function stirPoint(n){
  const a=n*Math.PI/3-Math.PI/2;
  return [360+129*Math.cos(a),240+129*Math.sin(a)];
}
function stir(){
  if (recipeDone) return;
  const b=S.baking;
  b.turns++; chime([392+b.turns*28],.055);
  paintRecipe();
}
// Sweeping past the next dot or tapping it works equally well.
station.addEventListener('pointermove',e=>{
  if (S.scene!=='kitchen' || !e.buttons || S.baking.stage!=='stir' || recipeDone) return;
  const r=station.getBoundingClientRect(), [x,y]=stirPoint(S.baking.turns);
  if (d2(x,y,(e.clientX-r.left)*720/r.width,(e.clientY-r.top)*480/r.height)<58) stir();
});
function paintMix(b){
  const mixing=b.stage==='stir', n=b.amounts.findIndex((v,i)=>v<portions[i]);
  const [flour,honey,berries]=b.amounts;
  if (flour) food('flour-scoop',360,240,138+flour*86);
  if (honey) food('honey-swirl',355,230,168);
  for(let j=0;j<berries;j++) food('ripe',316+j%2*92,188+Math.floor(j/2)*103,104);
  if (!mixing){
    recipeLabel(['Scoops of flour','Spoonful of honey','Blueberries'][n],b.amounts[n]+'/'+portions[n]);
    for(let i=0;i<3;i++){
      const y=89+i*149;
      disc(79,y,70,'#663719');disc(79,y,66,'#ffedc8');
      food(scoops[i],79,y,124);
      recipeButton(79,y,150,146,['Flour','Honey','Blueberries'][i],()=>{
        if (i!==n){ playConversationVoice('hog.recipe.'+['flour','honeySpoon','blue'][n]); return; }
        b.amounts[i]++; chime([523+b.amounts[i]*85]);
        if (b.amounts.every((v,k)=>v===portions[k])){ b.stage='stir';renderQuests();recipeHint(); }
        paintRecipe();
      });
    }
    disc(641,201,67,'#fff2ce');food(scoops[n],641,201,113);
    for(let j=0;j<portions[n];j++){
      const x=641+(j-(portions[n]-1)/2)*29;
      disc(x,292,13,'#58391d');disc(x,292,10,j<b.amounts[n]?'#90cc59':'#fff2ce');
    }
    return;
  }
  recipeDone=b.turns===12;
  recipeLabel(recipeDone?'Ready for the oven!':'Follow the spoon',Math.floor(b.turns/6)+'/2');
  bench.globalAlpha=b.turns/12;
  food('pie-filling',360,240,320,b.turns*Math.PI/6);
  bench.globalAlpha=1;
  for(let j=0;j<6;j++){
    const [x,y]=stirPoint(j);
    disc(x,y,11,j<b.turns%6?'#a3d16b':'#fff5d3');
  }
  const [x,y]=stirPoint(b.turns);
  if (!recipeDone){
    disc(x,y,41,'#ffe08c');food('spoon',x,y,102);
    recipeButton(x,y,116,116,'Stir',stir);
  }
}
