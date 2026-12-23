// The reading pose is temporary. Only the bookmark and the star's journey
// belong to the save, so reloading always leaves Pip free to walk.
const reader=document.getElementById('bedtime');
const bookControl=selector=>reader.querySelector(selector);
const bookCanvas=bookControl('canvas'), bookNext=bookControl('.next');
let bookPage=0, bookLines=[], bookId='star';
// Shelf order matches the five 300 × 400 paintings in book-covers.
const BOOKS=[
  {id:'star', title:'One Little Star'},
  {id:'moon', title:'The Sleepy Moon'},
  {id:'crab', title:'Little Crab’s Shell'},
  {id:'boat', title:'The Brave Little Boat'},
  {id:'puffin', title:'Poppy Puffin’s Big Jump'},
];
const library=document.getElementById('library');
function openLibrary(){
  clearGoal(); dragging=false;
  for (const k in keys) keys[k]=false;
  S.bedCool=true;
  const night=!!S.picnic?.bedtime;
  library.querySelector('h2').textContent=night?'A story or straight to sleep?':'Pick a book';
  library.querySelector('.sleep').hidden=!night;
  library.setAttribute('aria-label',night?'Bedtime':'Choose a book');
  const shelf=library.querySelector('.books');
  shelf.replaceChildren(...BOOKS.map((book,index)=>{
    const b=document.createElement('button');
    b.className='book';
    const mark=book.id==='star' && S.home.bookmark ? 'Keep reading' : '';
    b.innerHTML='<span class="cover"></span><span class="title"></span><span class="note"></span>';
    const cover=b.querySelector('.cover');
    cover.style.backgroundImage='url("'+STORY_ART.atlases['book-covers'].src+'")';
    cover.style.backgroundSize=(BOOKS.length*100)+'% 100%';
    cover.style.backgroundPosition=(100*index/(BOOKS.length-1))+'% center';
    b.querySelector('.title').textContent=book.title;
    b.querySelector('.note').textContent=mark;
    b.onclick=async ()=>{
      if (shelf.inert) return;
      const group=book.id+'-pages';
      shelf.inert=true;
      try {
        await loadStoryAtlas(group).ready;
        if (library.open && b.isConnected){
          library.close();
          climbIntoBed(book.id);
        }
      } catch (err){
        delete storyAtlases[group];
        console.warn(err);
      } finally { shelf.inert=false; }
    };
    return b;
  }));
  library.showModal();
  (night?library.querySelector('.sleep'):shelf.querySelector('button'))?.focus();
}
library.querySelector('.sleep').onclick=sleepAfterSupper;
library.querySelector('.close').onclick=()=>library.close();
function climbIntoBed(id='star'){
  bookId=id;
  clearGoal(); dragging=false;
  for (const k in keys) keys[k]=false;
  S.climbing=S.t;
  gameDelay(()=>{
    S.climbing=null;
    S.player.x=116; S.player.y=273;
    const lines=convo(bookId==='star'?'pip.book.star':'pip.book.'+bookId);
    if (!lines.length || (bookId==='star' && !artReadyForBook())) return;
    bookLines=lines;
    showBookPage(bookId==='star' ? S.home.bookmark || 0 : 0);
    reader.showModal();
  },480);
}
function artReadyForBook(){
  return storyAtlases.bedtime?.bmp && storyAtlases['star-pages']?.bmp;
}
function drawBedHop(){
  const u=Math.min(1,(S.t-S.climbing)/.48), p=S.player;
  roomCharacter('pip-walk-a',p.x+(109-p.x)*u,p.y+(156-p.y)*u,-1,1,38*Math.sin(u*Math.PI));
}
function showBookPage(page){
  bookPage=page;
  const line=bookLines[page], last=page===bookLines.length-1;
  reader.setAttribute('aria-label',BOOKS.find(b=>b.id===bookId).title);
  // The original book has a separate landscape cover. New books start at cell zero.
  const starCover=bookId==='star' && page===0;
  const art=storyAtlases[starCover?'bedtime':bookId+'-pages'].bmp;
  reader.classList.toggle('cover',starCover);
  const cell=bookId==='star'?Math.max(0,page-1):page;
  const w=bookCanvas.width=starCover?art.width:616, h=bookCanvas.height=starCover?art.height:616;
  const sx=starCover?0:6+627*(cell%2), sy=starCover?0:6+627*Math.floor(cell/2);
  bookCanvas.getContext('2d').drawImage(art,sx,sy,w,h,0,0,w,h);
  bookControl('.words').textContent=line.text;
  bookControl('.stars').textContent='★'.repeat(page)+'☆'.repeat(bookLines.length-1-page);
  bookControl('.repeat').hidden=!voiceOn;
  bookNext.classList.toggle('finish',last);
  bookNext.textContent=last?'✓':'→';
  for (const button of [bookNext,bookControl('.picture')])
    button.setAttribute('aria-label',last?'Finish the story':'Next page');
  if (bookId==='star') S.home.bookmark=page;
  saveNow();
  voiceLine(line);
}
function closeBook(finished){
  S.bedCool=true;
  stopVoice();
  reader.close();
  dragging=false;
  if (finished && bookId!=='star'){
    S.home.read=[...new Set([...(S.home.read||[]),bookId])];
  } else if (finished){
    S.home.bookmark=0;
    if (!S.home.star){
      S.home.star='orchard';
      chime([523,659,784,1047],.14);
      saveNow();
      speak('pip.book.orchard');
    }
  }
  saveNow();
  renderQuests();
}
function turnPage(){
  if (bookPage===bookLines.length-1) return closeBook(true);
  showBookPage(bookPage+1);
}
bookControl('.picture').onclick=bookNext.onclick=turnPage;
bookControl('.back').onclick=()=>showBookPage(Math.max(0,bookPage-1));
bookControl('.close').onclick=()=>closeBook(false);
bookControl('.repeat').onclick=()=>voiceLine(bookLines[bookPage]);
reader.addEventListener('cancel',e=>{e.preventDefault();closeBook(false);});
reader.addEventListener('keydown',e=>{
  if (e.key==='ArrowRight' || e.key==='ArrowLeft'){
    e.preventDefault();
    if (!e.repeat) e.key==='ArrowRight'?turnPage():bookControl('.back').click();
  }
});

// In the orchard the same star from the book has landed under an apple tree.
const fallenStar={x:871,y:1420}, starBed={x:373,y:327};
function drawFallenStar(t){
  const {x,y}=fallenStar;
  paintStorySprite('star-seed',x,y-13+3*Math.sin(t*2));
  sparkle(x+13,y-33,t);
}
function findFallenStar(){
  if (S.home.star!=='orchard' || S.dialog || S.trans || S.ending ||
      d2(S.player.x,S.player.y,fallenStar.x,fallenStar.y)>41) return;
  S.home.star='found';
  chime([659,784,1047],.12);
  speak(S.day<4?'pip.book.keep':'pip.book.plant');
}
function drawStarBed(t,ents){
  const stage=S.home.star;
  if (!stage || stage==='orchard') return;
  const {x,y}=starBed;
  paintStorySprite('seed-bed',x,y,1,.8);
  if (stage==='grown'){
    ents.push({y,f:()=>{
      const age=Math.min(1,(t-(S.starBloom??-1))/.7);
      paintStorySprite('star-flower',x,y,1,.2+.8*Math.sin(age*Math.PI/2));
      sparkle(x+20,y-79,t);
    }});
  } else {
    paintStorySprite('star-seed',x,y-7,1,.64);
    sparkle(x,y-25,t);
  }
}
function tendStar(){
  const h=S.home;
  if (h.star==='found'){
    h.star='planted'; renderQuests();
    chime([523,659],.15);
    if (!h.water) return speak('pip.book.thirsty');
  }
  if (h.star==='planted'){
    if (!h.water && !h.starWater) return speak('pip.book.thirsty');
    h.star='grown'; S.starBloom=S.t;
    renderQuests();
    chime([523,659,784,1047],.16);
    speak('pip.book.bloom');
  } else if (h.star==='grown') chime([784,1047,1319],.14);
}
