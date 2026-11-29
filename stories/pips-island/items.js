// Pictures shown in the dialog box and on the quest pills.
// ---------- Dialog item pictures ----------
// Each picture is the painted storybook sprite when there is one (cut from its atlas into a small image once),
// otherwise the original drawn SVG from story.json.
const ITEM_SPRITE = { duckling:'duckling', berry:'berry-cluster', tide:'tide-sign', shell:'spiral-shell', glowcap:'glowcap', crystal:'song-crystal-2',
  star:'sea-star', anemone:'tide-pool-anemone', hermit:'hermit-crab', fishy:'tide-pool-fish', wood:'driftwood', lantern:'trail-lantern',
  eel:'sand-eel', plank:'bridge-plank-icon', seed:'thistle-seed-icon', pearl:'loose-pearl', jelly:'glow-jelly', sealantern:'anemone-lantern' };
const ICON_SPRITE = { duck:'duckling', berry:'berry-cluster', glow:'glowcap', song:'song-crystal-2', pools:'tide-pool-anemone', wood:'driftwood',
  shell:'spiral-shell', sail:'sailboat', eels:'sand-eel', hide:'pebble', trail:'trail-lantern', bridge:'bridge-plank-icon', seeds:'thistle-seed-icon',
  pearls:'loose-pearl', jellies:'glow-jelly', anemones:'anemone-lantern', dig:'digby' };
const spritePics = {};
function spritePicture(name, px = 128){
  const key = name + ':' + px;
  if (spritePics[key]) return spritePics[key];
  const s = STORY_ART.sprites[name], im = s && storyAtlases[s.atlas];
  if (!im?.complete || !im.naturalWidth) return null;
  const [sx,sy,sw,sh] = s.rect, k = px / Math.max(sw, sh), c = document.createElement('canvas');
  c.width = c.height = px; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(im, sx,sy,sw,sh, (px - sw*k)/2, (px - sh*k)/2, sw*k, sh*k);
  return spritePics[key] = `<img src="${c.toDataURL('image/png')}" alt="">`;
}
const ITEM_ART = new Proxy(STORY.items, { get: (svg, k) => (ITEM_SPRITE[k] && spritePicture(ITEM_SPRITE[k])) || svg[k] });
