// Quest pills at the top of the screen.
// ---------- Quest HUD ----------
const ICONS = { ...STORY.icons };

function handIn(k,following){
  const q=S.quests, task=q[k];
  if(!task || task.state==='done')return;
  const entry=STORY.quests.find(e=>e.id===k && e.day===S.day);
  if(!entry)return;
  if(k==='flour')return task.ground?'hog':null;
  if(k==='orchard')return familyReady(task)?'pony':null;
  const count=k==='duck'?following:k==='trail'?task.lit:k==='pools'?task.seen:task.have;
  if(count>=entry.goal)return entry.owner;
}

function renderQuests(){
  if (!S) return;
  const q = S.quests;
  const following = S.ducklings.filter(d => d.state==='follow' || d.state==='swim' || d.state==='picnic').length;
  const rows = S.scene==='echo' ? echoHud() : atShore(S.scene)?shoreHud():S.scene==='workshop' ? workshopHud() : S.scene==='treehouse' ? [] : S.scene==='home' || S.scene==='garden' ? homeHud() : S.scene==='nursery' ? [
    q.eels.state==='done' ? ['eels','Tucked in',sleepCount()+'/4',sleepCount()===4?'done':'active'] :
    q.eels.have<4 ? ['eels','Sand eels',q.eels.have+'/4','active']
      : ['eels','Pufflings fed',q.eels.served.length+'/4',q.eels.state],
  ] : S.scene==='lighthouse' || S.scene==='moonwake' ? towerHud() : (S.scene==='hollow' || S.scene==='meadow') ? [
    ['seeds','Starbells',S.visit.bells.length+'/3',S.visit.bells.length===3?'done':'active'],
  ] : S.scene==='kitchen' ? [
    ['berry', kitchenLabels[S.baking.stage], S.baking.stage==='done'?'✓':S.baking.picked.length+'/3', S.baking.stage==='done' ? 'done' : 'active'],
  ] : S.day===6 ? westHud() : S.day===5 ? [
    ['pearls', 'Pearls', `${Math.min(q.pearls.have,3)}/3`, q.pearls.state],
    ['jellies', 'Glow-jellies', `${Math.min(q.jellies.have,4)}/4`, q.jellies.state],
    ['anemones', 'Sea lanterns', `${Math.min(q.anemones.have,3)}/3`, q.anemones.state],
  ] : S.day===4 ? [
    ['trail', 'Trail lanterns', `${Math.min(q.trail.lit,3)}/3`, q.trail.state],
    ['bridge', 'Rope bridge', q.bridge.state==='done' ? 'down' : `${Math.min(q.bridge.have,3)}/3`, q.bridge.state],
    ['seeds', 'Thistle seeds', `${Math.min(q.seeds.have,4)}/4`, q.seeds.state],
  ] : S.day===3 ? [
    ['sail', 'Boat trip', q.sail.state==='done' ? 'sailed' : '?', q.sail.state],
    ['eels', 'Sand eels', `${Math.min(q.eels.have,4)}/4`, q.eels.state],
    ['hide', 'Hide and seek', `${q.hide.found||0}/3`, q.hide.state],
  ] : S.day===2 ? [
    ['dig', 'Tunnel', q.dig.state==='done' ? 'open' : '?', q.dig.state],
    ['pools', 'Tide pools', `${q.pools.seen}/4`, q.pools.state],
    ['wood', 'Driftwood', `${Math.min(q.wood.have,3)}/3`, q.wood.state],
  ] : [
    ['duck', 'Ducklings', q.duck.state==='done' ? 'home' : `${following}/3`, q.duck.state],
    ['berry', 'Berries', `${Math.min(q.berry.have,5)}/5`, q.berry.state],
    ['shell', 'Shell', q.shell.state==='done' ? 'given' : (q.shell.have ? 'found' : '0/1'), q.shell.state],
    ['glow', 'Glowcaps', `${Math.min(q.glow.have,4)}/4`, q.glow.state],
    ['song', 'Song', q.song.state==='done' ? 'learned' : `${q.song.round}/2`, q.song.state],
  ];
  const mainRows=rows.length;
  if (bakingOutside()) rows.push(['berry',kitchenLabels[S.baking.stage], S.baking.stage==='berries'?(S.baking.ripe||[]).length+'/4':'','active']);
  const hud=document.getElementById('quests');
  if(S.picnic && !S.picnic.bedtime){hud.replaceChildren();return;}
  if(S.picnic?.bedtime && S.scene==='island')rows.length=0;
  hud.innerHTML=rows.map(([k,label,val,st],i)=>{
    loadPictureAtlas(questPictures[k]);
    const id=i<mainRows && S.scene!=='kitchen' && S.scene!=='nursery' && !visits[S.scene] && handIn(k,following);
    if(id){
      const face='face-'+id;
      loadPictureAtlas(questPictures[face]);
      const who=speakerName(id);
      return '<div class="quest handin" aria-label="Bring '+label+' to '+who+'"><span class="dot">'+ICONS[k]+'</span> → <span class="dot">'+(ICONS[face]||'')+'</span><span class="label">'+who+'</span></div>';
    }
    return '<div class="quest '+(st==='new'?'locked':st==='done'?'done':'')+'"><span class="dot">'+ICONS[k]+'</span><span class="label">'+label+'</span><span class="n">'+val+'</span></div>';
  }).join('');
  if(S.picnic?.bedtime){
    const home=S.scene==='home', button=document.createElement('button');
    button.className='quest mail handin';
    button.textContent=home?'Bedtime':'Walk home';
    button.onclick=()=>{
      button.blur();
      if(S.trans || S.dialog || S.climbing!=null || S.finished)return;
      if(home) setGoal(116,135);
      else setGoal(pipDoor.x,pipDoor.y);
    };
    hud.append(button);
    return;
  }
  postHud();
  if(S.visitedCove && S.day>=2 && !S.ending && ['island','cove'].includes(S.scene)){
    loadPictureAtlas('mole-cart');
    const ride=document.createElement('button'),dest=S.scene==='island'?'Cove':'Home';
    ride.className='quest mail handin';
    ride.setAttribute('aria-label','Ride to '+dest);
    ride.innerHTML='<span class="dot">'+(ICONS.cart||'')+'</span>'+dest;
    ride.onclick=()=>{ride.blur();rideCart();};
    hud.append(ride);
  }
}
