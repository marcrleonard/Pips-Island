// Optional asset compiler. Run from the project root with @napi-rs/canvas
// installed and the sunlit revision as input. The game uses pregraded WebPs
// to avoid a full-screen filter or a second terrain buffer on mobile.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {createCanvas, loadImage} = require('@napi-rs/canvas');
const clamp = x => Math.max(0, Math.min(1, x));

async function compile(name) {
  const file = 'stories/pips-island/art/' + name + '.webp';
  const src = await loadImage(execFileSync('git',['show',(process.argv[2] || '80e0782')+':'+file],{maxBuffer:16*1024*1024}));
  const canvas = createCanvas(src.width,src.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(src,0,0);
  const pixels = ctx.getImageData(0,0,src.width,src.height);
  const data = pixels.data;
  for(let i=0;i<data.length;i+=4){
    const r=data[i], g=data[i+1], b=data[i+2];
    if(name==='island-terrain'){
      // Keep water blue, shift greens towards straw, hold warmth on the trails.
      const water=clamp((b-g+65)/54);
      const trail=clamp((r-g-2)/39);
      const landR=.61*r+85-14*trail;
      const landG=.68*g+54-6*trail;
      const landB=.83*b+8-7*trail;
      data[i]=landR+(r*.56+78-landR)*water;
      data[i+1]=landG+(g*.54+80-landG)*water;
      data[i+2]=landB+(b*.57+65-landB)*water;
    } else {
      const y=.27*r+.63*g+.1*b;
      data[i]=.71*r+.14*y+24;
      data[i+1]=.71*g+.14*y+20;
      data[i+2]=.71*b+.14*y+9;
    }
  }
  ctx.putImageData(pixels,0,0);
  fs.writeFileSync(file,await canvas.encode('webp',94));
}
(async()=>{for(const name of ['island-terrain','sun-oak','meadow']) await compile(name)})();
