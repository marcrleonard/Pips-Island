// A single reusable wash of filtered noise, with short events on the audio clock.
// The musical phrase is the tune that the child learns from Fern.
const soundChoices={music:true,nature:true};
try{Object.assign(soundChoices,JSON.parse(localStorage.getItem('pips-island:sound')));}catch{}
let soundMix;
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
  const sc=S.scene, quiet=!running||S.finished||document.hidden||reader.open||recipe.open||!!S.trans;
  const cave=sc==='cave'||sc==='workshop'||sc==='echo';
  const surf=['cove','isle','strand','lagoon','moonwake','bluff','gannet'].includes(sc);
  const meadow=['island','downs','vale','highland','meadow','garden','treehouse'].includes(sc);
  const musicRoom=cave||sc==='hollow'||sc==='moonwake'||S.calfStart!=null||S.show||S.ending;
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
  if(soundChoices.music && !musicRoom && now>=m.beat){
    const pattern=SONG_ROUNDS[Math.floor(m.phrase/2)%2], i=m.phrase%2;
    const root=NOTES[pattern[0]]/4;
    softNote(m.music,now,root,root,3.4,.037);
    softNote(m.music,now+.48,root*1.5,root*1.5,2.6,.019);
    pattern.forEach((n,j)=>{
      const f=NOTES[n]/(i?2:1), t=now+.76*j;
      softNote(m.music,t,f,f,1.87,.031);
      softNote(m.music,t,f*2,f*2,.55,.006);
    });
    m.beat=now+(i?9.6:4.8);m.phrase++;
  }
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
