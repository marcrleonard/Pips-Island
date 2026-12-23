// A single reusable wash of filtered noise, with short events on the audio clock.
// The home island keeps the tune the child learns from Fern.
const soundChoices={music:true,nature:true};
try{Object.assign(soundChoices,JSON.parse(localStorage.getItem('pips-island:sound')));}catch{}
let soundMix;
function resetSoundChoices(){
  soundChoices.music=soundChoices.nature=true;
  try{localStorage.removeItem('pips-island:sound');}catch{}
  syncSoundControls();
}
function syncSoundControls(){
  for(const name of ['music','nature']){
    const b=document.getElementById(name);
    b.setAttribute('aria-pressed',soundChoices[name]);
    b.textContent=(name==='music'?'Music':'Island sounds')+(soundChoices[name]?' ✓':' off');
    b.onclick=()=>{
      soundChoices[name]=!soundChoices[name];
      try{localStorage.setItem('pips-island:sound',JSON.stringify(soundChoices));}catch{}
      syncSoundControls();
    };
  }
}
syncSoundControls();
function makeMix(a){
  const bus=()=>{const g=a.createGain();g.gain.value=0;g.connect(a.destination);return g;};
  const nature=bus(),music=bus(),noise=a.createBuffer(1,3*a.sampleRate,a.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const wind=a.createBufferSource(),filter=a.createBiquadFilter(),swell=a.createGain();
  wind.buffer=noise;wind.loop=true;filter.Q.value=.2;swell.gain.value=0;
  wind.connect(filter).connect(swell).connect(nature);wind.start();
  return {nature,music,noise,filter,swell,step:0,next:0,call:0,beat:0,phrase:0};
}
function softNote(bus,t,hz,end,length,volume){
  const o=actx.createOscillator(),g=actx.createGain();
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+length*.7);
  g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(volume,t+Math.min(.035,length*.17));
  g.gain.exponentialRampToValueAtTime(.00001,t+length);
  o.connect(g).connect(bus);o.start(t);o.stop(t+length+.02);
}
function footfall(t,freq,len,amp){
  const o=actx.createBufferSource(),f=actx.createBiquadFilter(),g=actx.createGain();
  o.buffer=soundMix.noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.72;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.009);
  g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(f).connect(g).connect(soundMix.nature);o.start(t,Math.random()*2,len);
}
function soundscape(){
  if(!actx || actx.state!=='running')return;
  if(!soundMix && (!running||document.hidden))return;
  const m=soundMix??=makeMix(actx),now=actx.currentTime;
  if(now<m.next)return;
  m.next=now+.065;
  const sc=S.scene, quiet=!running||S.finished||document.hidden||reader.open||(recipe.open && !clearingOpen)||!!S.trans;
  const cave=sc==='cave'||sc==='workshop'||sc==='echo';
  const surf=['cove','isle','strand','lagoon','moonwake','bluff','gannet'].includes(sc);
  const meadow=['island','downs','vale','highland','meadow','garden','treehouse'].includes(sc);
  const musicRoom=sc==='cave'||sc==='echo'||S.quests.song?.playing||sc==='hollow'||sc==='moonwake'||S.calfStart!=null||S.show||S.ending;
  const duck=S.dialog?.voiced && voiceOn;
  m.music.gain.setTargetAtTime(quiet||!soundChoices.music||musicRoom?0:duck?.22:1,now,.11);
  m.nature.gain.setTargetAtTime(quiet||!soundChoices.nature?0:duck?.32:1,now,.12);
  if(quiet)return;
  if(soundChoices.nature){
    const wave=(1+Math.sin(now*1.21+Math.sin(now*.38)))*.5;
    m.filter.frequency.setTargetAtTime(surf?520+wave*1000:sc==='deep'?155:415,now,.23);
    m.swell.gain.setTargetAtTime(surf?.03+.12*wave:sc==='deep'?.14:meadow?.031:cave?.021:0,now,.15);
    if(now>m.call && !S.dialog && !S.ending && !S.quests.song?.playing){
      m.call=now+3.7+Math.random()*5;
      if(meadow){
        const f=1830+Math.random()*480;
        softNote(m.nature,now,f,f*1.36,.145,.012);
        softNote(m.nature,now+.18,f*1.2,f*.81,.21,.009);
      }else if(cave && S.quests.song?.state!=='active'){
        const f=560+Math.random()*295;
        softNote(m.nature,now,f,1.9*f,.11,.031);
        softNote(m.nature,now+.16,f*1.8,f*1.79,.36,.007);
      }
    }
    if(S.player.moving && now>m.step && !S.ending){
      const wet=S.player.swim||sc==='deep';
      m.step=now+(wet?.44:.285);
      footfall(now,wet?1300:cave?450:310+Math.random()*90,wet?.33:.12,wet?.09:.12);
      if(wet)softNote(m.nature,now+.04,410,720,.14,.015);
      else if(!meadow&&!surf)softNote(m.nature,now,185,104,.09,.026);
    }
  }
  if(soundChoices.music && !musicRoom)scoreTick(m,now,sc);
}
// Original small ensembles. Each bar holds a low open chord and a melody
// in MIDI pitches. Zero leaves air, especially for the distant answering calls.
const islandScores={
  // Lamplight. Fingerpicked lute and a bowed low string, in six.
  hearth:{step:.41,pluck:[0,2,3,1,2,3],bars:[
    [[50,57,65,69],[0,0,69,72,74,0]], [[48,55,64,67],[76,0,74,72,0,0]],
    [[46,53,62,65],[69,0,65,67,69,0]], [[45,52,60,64],[64,0,0,0,0,0]],
    [[50,57,65,69],[0,65,69,74,0,76]], [[53,60,65,69],[77,0,76,72,0,69]],
    [[43,50,58,65],[67,0,69,70,0,67]], [[48,55,64,67],[64,0,0,0,0,0]],
    [[46,53,62,65],[65,0,69,72,0,74]], [[45,52,60,64],[76,0,72,69,0,64]],
    [[50,57,62,65],[62,0,0,65,0,64]], [[50,57,62,69],[62,0,0,0,0,0]]
  ]},
  // The mill road. A skipping reed tune with alternating bass and offbeats.
  downs:{step:.32,pluck:[0,-1,2,1,-1,3],bars:[
    [[48,55,64,67],[64,67,69,72,0,69]], [[53,60,65,69],[67,0,65,64,0,0]],
    [[50,57,62,65],[62,65,69,74,0,72]], [[43,50,59,62],[71,0,67,0,0,0]],
    [[45,52,60,64],[69,72,76,79,0,76]], [[53,60,65,69],[77,0,72,69,0,65]],
    [[43,50,59,62],[67,69,71,74,0,71]], [[48,55,64,67],[72,0,0,0,0,0]]
  ]},
  // Tide pools. Two short calls, then space for the waves.
  tide:{step:.56,pluck:[0,1,2,-1,3,-1],bars:[
    [[41,48,57,64],[0,0,72,76,0,79]], [[48,55,64,67],[76,0,72,0,0,0]],
    [[43,50,57,62],[0,67,69,74,0,0]], [[45,52,60,64],[72,0,0,0,0,0]],
    [[41,48,57,60],[0,0,69,72,0,76]], [[40,47,55,62],[74,0,71,67,0,0]],
    [[50,57,62,65],[65,69,72,74,0,69]], [[43,50,60,62],[67,0,0,0,0,0]]
  ]},
  // Above the clouds. Long airy phrases across an open fifth.
  heights:{step:.63,pluck:[0,-1,1,-1],bars:[
    [[43,50],[74,0,0,71]], [[45,52],[72,0,69,0]], [[40,47],[67,0,64,0]], [[48,55],[0,0,0,0]],
    [[43,50],[67,0,71,74]], [[50,57],[81,0,0,79]], [[48,55],[76,0,74,72]], [[43,50],[71,0,0,0]]
  ]},
  // Underwater. Slowly opening chords, with glassy suspended notes.
  deep:{step:.88,pluck:[0,-1,2,-1,-1],bars:[
    [[38,45,60],[0,69,0,0,64]], [[41,48,57],[65,0,0,0,0]],
    [[36,43,55],[0,64,0,67,0]], [[45,52,60],[69,0,0,0,0]],
    [[38,45,60],[0,0,72,74,0]], [[40,47,55],[71,0,0,0,0]],
    [[41,48,57],[0,69,0,67,0]], [[36,43,55],[64,0,0,0,0]]
  ]}
};
function locationScore(sc){
  if (['home','kitchen','treehouse','nursery','workshop','mill','loft','lighthouse'].includes(sc)) return 'hearth';
  if (['downs','vale','bluff'].includes(sc)) return 'downs';
  if (['highland','meadow'].includes(sc)) return 'heights';
  if (['isle','strand','lagoon','cove','gannet'].includes(sc)) return 'tide';
  return sc==='deep'?'deep':'fern';
}
function instrument(bus,t,pitch,len,vol,tone){
  const a=bus.context, o=a.createOscillator(), g=a.createGain();
  const harmonics={
    lute:[0,1,.48,.22,.12,.045,.032],bow:[0,1,.32,.22,.095,.04],
    reed:[0,1,.11,.24,.032,.05],air:[0,1,.12,.025],glass:[0,1,.045,.01,.12]
  }[tone];
  const waves=soundMix.waves??={};
  o.setPeriodicWave(waves[tone]??=a.createPeriodicWave(new Float32Array(harmonics.length),new Float32Array(harmonics)));
  o.frequency.value=440*2**((pitch-69)/12);
  const attack=tone==='lute'?.009:tone==='bow'?.53:tone==='glass'?.18:.085;
  const peak=t+Math.min(len*.3,attack);
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(vol,peak);
  if(tone!=='lute') g.gain.linearRampToValueAtTime(vol*.62,t+len*.64);
  g.gain.exponentialRampToValueAtTime(.00001,t+len);
  o.connect(g).connect(bus);o.start(t);o.stop(t+len+.01);
}
function playBar(bus,t,name,index){
  const {bars,step,pluck}=islandScores[name];
  const [chord,notes]=bars[index%bars.length], span=step*notes.length;
  const fluid=name==='deep'||name==='heights';
  if(name!=='downs') instrument(bus,t,chord[0],span*1.46,.018,'bow');
  pluck.forEach((k,i)=>{
    if(k<0)return;
    const start=t+i*step+(i%2?.014:0);
    instrument(bus,start,chord[k],fluid?3.7:2.25,i===0?.033:.024,fluid?'glass':'lute');
    if(name==='hearth') instrument(bus,start+.011,chord[k]+12,1.13,.007,'lute');
  });
  notes.forEach((n,i)=>{
    if(!n)return;
    let end=i+1;
    while(end<notes.length && !notes[end])end++;
    const start=t+step*i, voice=name==='deep'?'glass':name==='downs'?'reed':'air';
    instrument(bus,start,n,Math.min(end-i,3)*step*1.42,.022,voice);
    if(i===0 || fluid) instrument(bus,start+step*1.5,n,step*2,.004,'air');
  });
  return span;
}
function scoreTick(m,now,sc){
  const name=locationScore(sc);
  if(name!==m.score){
    // Fade the whole previous phrase, including already scheduled notes.
    if(m.part)m.part.gain.setTargetAtTime(0,now,.38);
    m.part=actx.createGain();m.part.connect(m.music);
    // Sustained tones carry further than Fern's short chimes.
    const level={fern:1,hearth:.68,downs:.73,tide:.72,heights:.4,deep:.45}[name];
    m.part.gain.setValueAtTime(m.score?0:level,now);
    m.part.gain.setTargetAtTime(level,now,.32);
    m.score=name;m.phrase=0;m.beat=now+.025;
  }
  if(now+.12<m.beat)return;
  const t=Math.max(now+.015,m.beat);
  if(name!=='fern'){
    m.beat=t+playBar(m.part,t,name,m.phrase++);
    return;
  }
  const pattern=SONG_ROUNDS[Math.floor(m.phrase/2)%2], i=m.phrase%2;
  const root=NOTES[pattern[0]]/4;
  softNote(m.part,t,root,root,3.4,.037);
  softNote(m.part,t+.48,root*1.5,root*1.5,2.6,.019);
  pattern.forEach((n,j)=>{
    const f=NOTES[n]/(i?2:1), at=t+.76*j;
    softNote(m.part,at,f,f,1.87,.031);
    softNote(m.part,at,f*2,f*2,.55,.006);
  });
  m.beat=t+(i?9.6:4.8);m.phrase++;
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && actx){
    actx.suspend().catch(()=>{});
  }else if(actx && running && !dayMenu.open)actx.resume().catch(()=>{});
});

// Touch sounds never take the tap away from walking or talking.
function touchScenery({x,y}){
  if(!soundMix || !soundChoices.nature || S.trans)return;
  const now=actx.currentTime;
  if(S.scene==='island' && tallDecos.some(d=>d2(x,y,d.x,d.y-15)<32)){
    for(let i=0;i<3;i++)footfall(now+i*.075,2450-i*380,.18,.048);
  }
  if(S.scene==='downs' && grazingSheep.some(([a,b])=>d2(a,b-23,x,y)<32)){
    const o=actx.createOscillator(),g=actx.createGain(),f=actx.createBiquadFilter();
    o.type='sawtooth';f.type='bandpass';f.frequency.value=1050;f.Q.value=2;
    for(let i=0;i<=14;i++){
      const u=i/14;
      o.frequency.linearRampToValueAtTime(243+62*Math.sin(4*u)+11*Math.cos(35*u),now+u*.61);
      g.gain.linearRampToValueAtTime(.115*Math.sin(u*Math.PI),now+u*.61);
    }
    o.connect(f).connect(g).connect(soundMix.nature);o.start();o.stop(now+.62);
  }
}
