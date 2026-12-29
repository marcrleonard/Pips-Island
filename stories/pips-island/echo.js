// Echo Falls. A pool's note is fixed, but the four-note song belongs to Pip.
const echoPools=[108,390,650];
const echoColors=['#ffc45b','#65e8ea','#ff9389'];
const echoPitches=[392,494,587];
const echoNames=['Sun','Wave','Heart'];
const echoSymbols=['☀','≈','♥'];
// Signed runs describe a working cascade. Flipping a ledge changes the
// landing point of everything below it. Accept any route into the bowl.
const cascades=[[80,80],[90,-52,90],[-58,109,67,-62]];
const echoBook=()=>S.home.echo??={lit:[],slopes:[],draft:[]};
const echoLine=k=>'pip.highland.echo.'+k;
function echoHud(){
  const e=S.home.echo;
  return [['song',e?.lit.length===3?'My song':'Singing pools',e?.lit.length===3?(e.song?'✓':e.draft.length+'/4'):(e?.lit.length||0)+'/3',e?.song?'done':'active']];
}
function drawEcho(t){
  const e=S.home.echo;
  echoPools.forEach((x,i)=>{
    const y=[126,110,114][i],u=(t*.8+i*.37)%1;
    ctx.save();ctx.lineWidth=2;
    ctx.strokeStyle=echoColors[i];ctx.globalAlpha=1-u;
    ctx.beginPath();ctx.ellipse(x,y,4+u*48,2+u*12,0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
    if(e?.lit.includes(i)){
      ctx.save();ctx.fillStyle=echoColors[i];ctx.font='bold 22px Georgia';ctx.textAlign='center';
      ctx.fillText(echoSymbols[i],x,y+6);ctx.restore();
    }else sparkle(x,y-8,t+i);
  });
}
function updateEcho(){
  const P=S.player;
  let i=S.echoTarget;
  if (i==null && !recipe.open){
    // Walking up to a pool works too, once per approach.
    const near=echoPools.findIndex(x=>d2(P.x,P.y,x,194)<36);
    if (near<0){
      if (!echoPools.some(x=>d2(P.x,P.y,x,194)<80)) S.echoNear=null;
      return;
    }
    if (S.echoNear===near) return;
    i=near;
  }
  if (i==null || d2(P.x,P.y,echoPools[i],194)>36) return;
  S.echoNear=i;
  S.echoTarget=null;clearGoal();dragging=false;
  const e=echoBook();
  if(e.lit.length<3 && e.lit.includes(i)){
    chime([echoPitches[i]],.4);return;
  }
  if (!e.lit.length && !e.slopes.some(Boolean))
    return offer(echoLine('offer'),'Make music',()=>openPool(i,e));
  openPool(i,e);
}
function openPool(i,e){
  for(const k in keys) keys[k]=false;
  S.echoPool=i;
  if(e.lit.length===3){
    paintComposer();
    playConversationVoice(echoLine(e.song?'again':'make'));
  }else{
    // The first pool a child discovers always has the fewest controls.
    e.slopes[i]??=cascades[e.lit.length+e.slopes.filter(Boolean).length].map(n=>-n);
    paintCascade();playConversationVoice(echoLine('tilt'));
  }
  recipe.showModal();
}
function echoHint(){
  if(echoBook().lit.length===3) return playConversationVoice(echoLine('make'));
  if(!echoBook().slopes[S.echoPool]) return playConversationVoice(echoLine('more'));
  paintCascade(true);playConversationVoice(echoLine('help'));
}
function echoStroke(x,y,x2,y2,width,color){
  bench.beginPath();bench.strokeStyle=color;bench.lineWidth=width;bench.lineCap='round';
  bench.moveTo(x,y);bench.lineTo(x2,y2);bench.stroke();
}
function paintCascade(hint=false){
  stationBackground('echo-board');
  const e=echoBook(),pool=S.echoPool,steps=e.slopes[pool],goal=cascades[steps.length-2];
  const bowl=360+goal.reduce((a,b)=>a+b,0);
  recipeLabel('Tip the stones',''+(e.lit.length+1)+'/3');
  postPicture('echo-bowl',bowl,417,140);
  const suggested=hint?steps.findIndex((v,i)=>v!==goal[i]):-1;
  let x=360,y=22;
  for(let i=0;i<steps.length;i++){
    const a=x,b=86+i*275/steps.length,run=steps[i];
    echoStroke(a,y,a,b,9,'#2497bf');echoStroke(a-1,y,a-1,b,4,'#aaf7ff');
    for(let j=0;j<3;j++){
      const shift=(j-1)*16;
      disc(a+shift,b+12,14,i===suggested?'#ffd367':'#675643');
    }
    // A pivot stays put while the free end of the stone tips left or right.
    const radius=Math.abs(run);
    const start=a-run,end=a+run;
    echoStroke(start,b-13,end,b+24,24,i===suggested?'#ffc24b':'#46382d');
    echoStroke(start,b-15,end,b+22,17,'#998575');
    echoStroke(start,b-19,end,b+18,6,'#dac39d');
    echoStroke(a,b,end,b+18,6,'#90edff');
    disc(a,b+5,11,'#573a23');disc(a,b+4,8,'#efb75f');
    recipeButton(a,b,2*radius+28,67,'Tip stone '+(i+1),()=>{
      steps[i]*=-1;
      const landing=360+steps.reduce((a,b)=>a+b,0);
      if(Math.abs(landing-bowl)>42){
        chime([294+i*44],.12);paintCascade();return;
      }
      paintCascade();
      e.lit.push(pool);e.slopes[pool]=null;
      renderQuests();saveNow();
      chime([echoPitches[pool]/2,echoPitches[pool]],.22);
      station.querySelectorAll('button').forEach(el=>el.remove());
      const ready=e.lit.length===3;
      recipeLabel('The pool sings!',e.lit.length+'/3');
      postButton(ready?'Make a song':'Next pool',bowl>360?156:564,411,206,ready?()=>{
        paintComposer();playConversationVoice(echoLine('make'));
      }:leaveRecipe);
    });
    x=end;y=b+18;
  }
  echoStroke(x,y,x,404,8,'#67d2f3');echoStroke(x-1,y,x-1,404,3,'#d2fcff');
}
function paintComposer(){
  stationBackground('echo-board');
  const e=echoBook(),notes=e.draft;
  recipeLabel('Make your own song',notes.length+'/4');
  for(let i=0;i<4;i++){
    const x=216+i*96,n=notes[i];
    disc(x,92,33,'#fcdfa1');disc(x,92,29,n==null?'#124653':echoColors[n]);
    if(n!=null)postText(echoSymbols[n],x,92,31,58);
  }
  echoPools.forEach((_,i)=>{
    const x=164+i*196;
    postPicture('echo-bowl',x,245,171);
    disc(x,228,26,echoColors[i]);postText(echoSymbols[i],x,227,31,53);
    postText(echoNames[i],x,319,25,154,'#fff1cf');
    recipeButton(x,247,181,175,echoNames[i],()=>{
      if(notes.length===4) return;
      notes.push(i);chime([echoPitches[i]],.34);
      paintComposer();renderQuests();saveNow();
    });
  });
  if(notes.length){
    postButton('Try again',157,400,132,()=>{notes.pop();paintComposer();renderQuests();});
    postButton('Listen',343,400,142,()=>chime(notes.map(n=>echoPitches[n]),.43));
  }
  if(notes.length===4) postButton('Play my song',545,400,180,()=>{
    e.song=notes.slice();e.answered=false;S.calfNear=false;
    leaveRecipe();renderQuests();
    speak(echoLine('sent'),()=>chime(e.song.map(n=>echoPitches[n]),.43));
  });
}
// The calf echoes the same pitches with a soft scoop into each note.
// Use game time for the matching bubbles so they pause with the game.
const calfAt={x:984,y:365};
function updateCalf(){
  const e=S.home.echo;
  if(!e?.song || S.trans || S.dialog || S.ending) return;
  const d=d2(S.player.x,S.player.y,calfAt.x,calfAt.y);
  if(d>206) S.calfNear=false;
  if(d<149 && !S.calfNear){
    S.calfNear=true;S.calfStart=S.t;S.calfBeat=-1;
  }
  if(S.calfStart==null) return;
  const beat=Math.floor((S.t-S.calfStart)/.56);
  if(beat>=4){
    S.calfStart=null;
    if(!e.answered && d<295){
      e.answered=true;
      speak(S.home.beacon?.whales?'pip.deep.echo.whale':'pip.deep.echo.reply');
    }
  }else if(beat!==S.calfBeat){
    S.calfBeat=beat;
    try{
      const audio=ac(),at=audio.currentTime,o=audio.createOscillator(),g=audio.createGain(),f=echoPitches[e.song[beat]];
      o.frequency.setValueAtTime(f*.82,at);o.frequency.exponentialRampToValueAtTime(f,at+.12);
      g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.16,at+.1);
      g.gain.exponentialRampToValueAtTime(.0001,at+.64);
      o.connect(g).connect(audio.destination);o.start(at);o.stop(at+.67);
    }catch{}
  }
}
function drawCalf(t){
  const e=S.home.echo;
  if(!e?.song) return;
  const x=calfAt.x+Math.sin(t*.65)*21,y=calfAt.y+Math.sin(t*1.3)*9;
  paintStorySprite('echo-calf',x,y,1,1,.05*Math.sin(t*1.3));
  if(S.calfStart==null) return;
  ctx.save();ctx.textAlign='center';ctx.font='bold 21px Georgia';
  e.song.forEach((n,i)=>{
    const age=t-S.calfStart-i*.56;
    if(age<0) return;
    const bx=x-85+i*44,by=y-71-age*12;
    ctx.fillStyle=echoColors[n];ctx.beginPath();ctx.arc(bx,by,18,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#432b19';ctx.fillText(echoSymbols[n],bx,by+7);
  });
  ctx.restore();
}
