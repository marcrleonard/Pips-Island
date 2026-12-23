// Each morning brings a local letter, a letter for the day's new region,
// and a return note handed to Pip by the friend there. Only replies span days.
const postPlaces={
  wool:['Clover','west-wool','Heather Downs'],
  hog:['Hazel','hazel','Cottage'], duck:['Mama Duck','mama-duck','Pond'],
  crab:['Grandpa Crab','grandpa-crab','Beach'], mole:['Digby','digby','Burrow'],
  mouse:['Fern','fern','Burrow'], seal:['Pearl','pearl-seal','Seagrass Cove'],
  nana:['Nana Puff','nana-puff','Puffin Isle'], juniper:['Juniper','juniper','High Pass'],
  pine:['Pine','pine-squirrel','High Pass'], marina:['Marina','marina','The Deep'],
  willow:['Willow','willow','High Pass'], puffin:['Captain Puff','captain-puff','Boat'],
};
const postRoutes=[
  ['hog duck','mole crab','duck hog'],
  ['crab mole duck','seal duck mole','hog crab seal'],
  ['mouse seal mole','nana duck puffin','crab mole puffin'],
  ['duck nana seal puffin','juniper willow pine mole','mouse nana pine duck'],
  ['pine willow mole mouse','marina seal crab puffin','duck nana seal marina'],
  ['mole duck pine mouse','wool willow juniper nana','hog wool pine mole']
].map((row,d)=>row.map((entry,i)=>{
  const choices=entry.split(' ');
  return {id:d*3+i,day:d+1,i,to:choices[0],choices};
}));
const postOfficeOpen=()=>S.day>=2;
const repliesReady=()=>postOfficeOpen() && postRoutes.some(row=>row.some(l=>postState(l)===2));
const todayPost=()=>postRoutes[S.day-1];
const postState=l=>S.home.post?.[l.day]?.[l.i]||0;
const postId=(l,part)=>'owl.post.'+l.id+'.'+part;
const postArchive=()=>postRoutes.flat().filter(l=>postState(l)===2);
function routeOpen(){
  return [S.visitedCave,S.visitedCove,S.quests.sail?.state==='done',S.visitedHighland,S.visitedDeep,S.quests.flour?.visited][S.day-1];
}
function availablePost(l){
  return l.i===0 || (l.i===1 ? routeOpen() : postState(todayPost()[1])===2);
}
function mailFor(id){
  if (!postOfficeOpen() || !S.home.post?.[S.day]) return;
  return todayPost().find(l=>l.to===id && postState(l)===1);
}
function deliverPost(l){
  S.home.post[l.day][l.i]=2;
  chime([659,784,988],.12);
  const done=todayPost().every(a=>postState(a)===2);
  return [postId(l,'note'),postId(l,'answer'),l.i===1 && 'owl.post.reply',done && 'owl.post.done'];
}
function postHud(){
  if (!postOfficeOpen()) return;
  const bag=S.home.post?.[S.day];
  const home=S.scene==='home' && postArchive().length;
  if (S.ending) return;
  if (!home && (!bag || (smallScene(S.scene) && S.scene!=='treehouse'))) return;
  const done=bag?.filter(x=>x===2).length;
  const next=todayPost().find(l=>!postState(l) && availablePost(l));
  const delivery=todayPost().find(l=>postState(l)===1);
  const title=home?'Replies':next?'New mail':delivery?postPlaces[delivery.to][0]:done===3?'Delivered':'Satchel';
  const button=document.createElement('button');
  button.className='quest mail'+(!home && done===3?' done':'');
  button.innerHTML='<span class="dot">'+(ICONS.post||'✉')+'</span><span class="label">'+title+'</span>'+
    '<span class="n">'+(home?home:next?'!':done+'/3')+'</span>';
  button.onclick=()=>{button.blur();openPost(false,!!home);};
  document.getElementById('quests').append(button);
}
let postVoice=null;
async function openPost(start=false,archive=false){
  if (S.dialog || S.trans || S.ending || recipe.open || S.show || S.quests.song?.playing || S.climbing!=null || reader.open) return;
  // Day 1 is for the island, the burrow and the picnic. Bramble only hints at the post for now.
  if (!postOfficeOpen()) return start && S.scene==='treehouse' ? speak('owl.post.dream.desk') : undefined;
  if (archive && !repliesReady()) return;
  const state=S, scene=S.scene;
  clearGoal();dragging=false;
  for (const k in keys) keys[k]=false;
  try {
    await Promise.all([...sceneAtlases.treehouse.map(a=>loadStoryAtlas(a).ready),loadSceneDialogue('island')]);
  } catch (error) { console.warn('Could not load the post office',error); return; }
  if (state!==S || scene!==S.scene || S.dialog || S.trans || recipe.open || dayMenu.open || S.ending) return;
  if (scene==='island' && start && d2(S.player.x,S.player.y,mailbox.x,mailbox.y)>68) return;
  if (start && !S.home.post?.[S.day]) invitePost();
  else if (archive) paintPostArchive();
  else {
    const next=todayPost().find(l=>availablePost(l) && !postState(l));
    if (next) sortPost(next); else paintSatchel();
  }
  recipe.showModal();
}
function postText(text,x,y,size=25,width=510,color='#513321'){
  bench.fillStyle=color;bench.textAlign='center';bench.textBaseline='middle';
  bench.font='bold '+size+'px Georgia, serif';
  bench.fillText(text,x,y,width);
}
function postPicture(name,x,y,size){
  const hd=STORY_ART.sprites['close-'+name];
  const {atlas,rect}=storyAtlases[hd?.atlas]?.bmp ? hd : STORY_ART.sprites[name];
  const w=rect[2],h=rect[3],k=size/Math.max(w,h);
  bench.drawImage(storyAtlases[atlas].bmp,...rect,x-w*k/2,y-h*k/2,w*k,h*k);
}
function postPage(title,count,id,y=154){
  stationBackground('postdesk');
  recipeLabel(title,count);
  postVoice=id;
  const words=convo(id)[0].text.split(' '), lines=[''];
  bench.font='bold 26px Georgia, serif';
  for (const word of words){
    const last=lines.length-1, text=(lines[last]+' '+word).trim();
    if (bench.measureText(text).width>490) lines.push(word);
    else lines[last]=text;
  }
  lines.forEach((line,i)=>postText(line,360,y+(i-(lines.length-1)/2)*33,26));
  playConversationVoice(id);
}
function postButton(label,x,y,w,action){
  bench.fillStyle='#426348';bench.beginPath();bench.roundRect(x-w/2,y-24,w,48,24);bench.fill();
  postText(label,x,y,22,w-16,'#fff6da');
  recipeButton(x,y,w,55,label,action);
}
// Visiting the desk is free exploration. Only an explicit yes starts a route.
function invitePost(){
  postPage('Treetop Post','', 'owl.post.invite',253);
  postPicture('bramble',324,122,134);
  postPicture('letter',423,153,69);
  postButton('Maybe later',236,385,192,leaveRecipe);
  postButton('I’ll help!',466,385,206,()=>{
    S.home.post??={};
    S.home.post[S.day]=[0,0,0];
    renderQuests();saveNow();
    postPage('How to deliver a letter','', 'owl.post.explain',253);
    postPicture('letter',242,134,78);
    postPicture('bramble',360,127,112);
    postPicture('satchel',476,136,88);
    postButton('Hear the first clue',360,384,272,()=>sortPost(todayPost()[0]));
  });
}
function sortPost(l,choices=shuffled([...l.choices]),hint=false){
  const source=l.i===2?postPlaces[todayPost()[1].to][0]:'Bramble';
  postPage('Who gets this letter?', '',postId(l,hint?'hint':'clue'));
  postPicture('letter',254,80,54);
  postText('From '+source,394,80,22,210,'#95522d');
  const step=Math.min(185,526/choices.length);
  choices.forEach((id,i)=>{
    const x=360+step*(i-(choices.length-1)/2);
    const [name,art]=postPlaces[id];
    disc(x,266,55,'#bf8649');disc(x,266,52,hint && id===l.to?'#c5e297':'#fff3ce');
    postPicture(art,x,266,92);
    postText(name,x,340,21,step-7);
    recipeButton(x,284,step-5,150,name,()=>{
      if (id!==l.to) return sortPost(l,choices,true);
      chime([523,659,784],.1);
      showPost(l);
    });
  });
  postButton('Help me',243,394,154,()=>sortPost(l,choices,true));
  postButton('My letters',461,394,174,paintSatchel);
}
function showPost(l){
  const [name,art,place]=postPlaces[l.to];
  const packed=postState(l)===1;
  postPage(packed?'In your satchel':'A letter for '+name,'',postId(l,'note'),231);
  postPicture(art,360,118,105);
  postText(packed?'To '+name:'From '+(l.i===2?postPlaces[todayPost()[1].to][0]:'Bramble'),360,185,23);
  postText('Find '+name+' · '+place,360,317,23,474,'#865027');
  if(packed){
    postButton('My letters',237,388,183,paintSatchel);
    postButton('Where do I go?',464,388,222,()=>deliveryDirections(l));
    return;
  }
  postButton('Leave it here',235,388,192,leaveRecipe);
  postButton('Take letter',469,388,205,()=>{
    S.home.post[S.day][l.i]=1;
    renderQuests();chime([659,784],.1);
    deliveryDirections(l);
  });
}
function deliveryDirections(l){
  leaveRecipe();
  speak('owl.post.take.'+l.to);
}
function paintSatchel(){
  const route=todayPost(), done=route.filter(l=>postState(l)===2).length;
  postPage('Pip’s satchel',done+'/3',done===3?'owl.post.done':'owl.post.checkbag',109);
  route.forEach((l,i)=>{
    const status=postState(l), open=availablePost(l), x=191+i*169;
    const [name,art,place]=postPlaces[l.to];
    const label=status?name:open?'Open':i===1?'Visit':'Reply';
    postPicture(status?art:open?'letter':'postbox',x,222,108);
    postText(label,x,299,21,157);
    postText(status===2?'Delivered':status?place:open?'New mail':i===1?place:'On its way',x,330,19,157,'#786036');
    if (status || open) recipeButton(x,248,163,189,label,()=>status===2?paintPostArchive(l):status?showPost(l):sortPost(l));
  });
  if (postArchive().length) postButton('Answers',245,393,170,()=>paintPostArchive());
  postButton('Close',464,393,170,leaveRecipe);
}
function paintPostArchive(selected){
  const saved=postArchive(), l=selected||saved.at(-1);

  const i=saved.indexOf(l), [name,art,place]=postPlaces[l.to];
  postPage('Letters for Pip',(i+1)+'/'+saved.length,postId(l,'answer'),273);
  postPicture(art,360,125,123);
  postText('From '+name,360,211,28);
  postText('Day '+l.day+'  ·  '+place,360,334,21,390,'#99502a');
  if (saved.length>1){
    postButton('Back',190,394,129,()=>paintPostArchive(saved[(i+saved.length-1)%saved.length]));
    postButton('Next',530,394,129,()=>paintPostArchive(saved[(i+1)%saved.length]));
  }
  postButton('Close',360,394,136,leaveRecipe);
}
