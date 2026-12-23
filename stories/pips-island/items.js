// Reuse world paintings at dialogue and quest resolution. The original SVGs
// remain available while the corresponding atlas is loading.
const ITEM_ART = { ...STORY.items };
const itemPictures = {
  fossil:'ammonite', letter:'letter',
  duckling:'duckling', berry:'berry-cluster', shell:'spiral-shell', glowcap:'glowcap',
  crystal:'song-crystal-2', star:'sea-star', anemone:'tide-pool-anemone',
  hermit:'hermit-crab', fishy:'tide-pool-fish', wood:'driftwood', tide:'tide-sign',
  lantern:'trail-lantern', eel:'sand-eel', plank:'bridge-plank-icon',
  seed:'thistle-seed-icon', pearl:'loose-pearl', jelly:'glow-jelly', sealantern:'anemone-lantern'
};
const portraits={
  duck:'mama-duck',hog:'hazel',crab:'grandpa-crab',mole:'digby',seal:'pearl-seal',
  puffin:'captain-puff',nana:'nana-puff',juniper:'juniper',pine:'pine-squirrel',lark:'lark',pony:'west-pony'
};
const questPictures = {
  ...Object.fromEntries(Object.entries(portraits).map(([key,value])=>['face-'+key,value])),
  cart:'mole-cart',
  flour:'west-grain',brood:'west-chick',orchard:'west-apple',turtles:'hatchling', fossil:'ammonite', letter:'letter',
  duck:'duckling', berry:'berry-cluster', glow:'glowcap', song:'song-crystal-2',
  dig:'burrow-opening', pools:'sea-star', wood:'driftwood', shell:'spiral-shell',
  sail:'sailboat', eels:'sand-eel', hide:'pebble', trail:'trail-lantern',
  bridge:'bridge-plank-icon', seeds:'thistle-seed-icon', pearls:'loose-pearl',
  jellies:'glow-jelly', anemones:'anemone-lantern'
};
function loadPictureAtlas(name){
  const sprite = STORY_ART.sprites[name];
  if (sprite) loadStoryAtlas(sprite.atlas);
}
function loadPictures(group,image){
  const crops = new Map();
  function fill(mapping, target){
    let changed = false;
    for (const [key,name] of Object.entries(mapping)){
      const s = STORY_ART.sprites[name];
      if (s?.atlas !== group) continue;
      if (!crops.has(name)){
        const [, ,w,h] = s.rect, k = 144/Math.max(w,h);
        const c = document.createElement('canvas');
        c.width = c.height = 144;
        c.getContext('2d').drawImage(image,...s.rect,(144-w*k)/2,(144-h*k)/2,w*k,h*k);
        crops.set(name, '<img alt="" src="'+c.toDataURL()+'">');
      }
      target[key] = crops.get(name);
      changed = true;
    }
    return changed;
  }
  if (fill(questPictures, ICONS) && S) renderQuests();
  if (fill(itemPictures, ITEM_ART) && S?.dialog) renderMessageItem(S.dialog.lines[S.dialog.i].item);
}
