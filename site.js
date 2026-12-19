'use strict';
// Porcelain. The launcher prints in blue on ivory, the site in ivory on blue.
function cardsTable(cv,app=false){
  const w=880,h=520,pi=Math.PI,tau=pi*2;
  const x=app?635:637,y=app?224:261,s=app?1:1.19;
  cv.width=w*2;cv.height=h*2;
  const g=cv.getContext('2d');g.scale(2,2);
  const fill=paint=>{g.fillStyle=paint;g.fillRect(0,0,w,h)};
  const grad=(p,A)=>{for(const [k,c] of A)p.addColorStop(k,c);return p};
  const radial=(x,y,r,...cols)=>grad(g.createRadialGradient(x,y,0,x,y,r),cols);
  const line=(pts,ink,width=.6,close=false,paint=false)=>{
    g.beginPath();for(const [a,b] of pts)g.lineTo(a,b);if(close)g.closePath();
    if(paint){g.fillStyle=paint;g.fill()}if(ink){g.strokeStyle=ink;g.lineWidth=width;g.stroke()}
  };
  const disc=(cx,cy,r,ink,width)=>{g.beginPath();g.arc(cx,cy,r,0,tau);g.strokeStyle=ink;g.lineWidth=width;g.stroke()};
  const around=(n,fn,phase=0)=>{for(let i=0;i<n;i++){g.save();g.rotate(i*tau/n+phase);fn(i);g.restore()}};
  const diamond=(x,y,r,c,st)=>line([[x,y-r],[x+r*.72,y],[x,y+r],[x-r*.72,y]],st,.6,true,c);
  const suit=['M0 -9Q-2 -7 -6 -3C-12 3 -6 9 -1 5L-3 9H3L1 5C6 9 12 3 6 -3Q2 -7 0 -9Z','M0 9C-3 5 -9 1 -9 -4C-9 -9 -3 -11 0 -5C3 -11 9 -9 9 -4C9 1 3 5 0 9Z','M-3 -2A4.6 4.6 0 1 1 3 -2A4.6 4.6 0 1 1 1 5L4 9H-4L-1 5A4.6 4.6 0 1 1 -3 -2Z','M0 -10L7 0L0 10L-7 0Z'].map(d=>new Path2D(d));
  const stamp=(i,x,y,r,c)=>{g.save();g.translate(x,y);g.scale(r,r);g.fillStyle=c;g.fill(suit[i%4]);g.restore()};
  let seed=8813;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const base=app?'#eff2fa':'#102e69';
  if(app)fill(radial(x,y-24,540,[0,'#9aafe4'],[.38,'#d7e2fc'],[.75,'#fbfaff'],[1,'#f2f3f8']));
  else fill(radial(x,y-24,735,[0,'#537fce'],[.29,'#2955ab'],[.58,'#183f90'],[1,'#0c275d']));
  const engrave=(cx,cy,size,op)=>{
    g.save();g.translate(cx,cy);g.scale(size,size);g.globalAlpha=op;
    around(24,i=>{
      for(let j=0;j<5;j++){
        const r=106+j*5;
        g.beginPath();g.moveTo(0,-192);g.bezierCurveTo(-52,-148,-22,-r,0,-83);g.bezierCurveTo(22,-r,52,-148,0,-192);
        g.strokeStyle=app?'#1b4d9c':'#f5f3ff';g.lineWidth=j===0?1.3:.55;g.stroke()
      }
      stamp(i,0,-203,.8,app?'#123a90':'#fffaf0');
    });
    for(const r of [181,186,190,217,220,229])disc(0,0,r,app?'#17347c':'#e7efff',r===220?1.6:.6);
    around(100,i=>{diamond(0,-224,i%5?2.3:3.5,app?(i%5?'#294e9a':'#db233d'):(i%5?'#dbe9ff':'#fffaf0'))});
    g.restore()
  };
  engrave(x,y,.93*s,app ? .54 : .34);engrave(-20,h+48,.84,.12);engrave(909,-38,.76,.16);
  fill(grad(g.createLinearGradient(0,0,470,0),[[0,base+'68'],[.62,base+'4a'],[1,base+'00']]));
  fill(grad(g.createLinearGradient(0,0,0,app?421:h),[[0,base+'b0'],[.24,base+'00'],[.72,base+'00'],[1,base+'ec']]));
  const tile=document.createElement('canvas');tile.width=tile.height=128;const t=tile.getContext('2d'),noise=t.createImageData(128,128);
  for(let i=0;i<noise.data.length;i+=4){
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=rand()*255;noise.data[i+3]=app?9:18;
  }
  t.putImageData(noise,0,0);g.save();g.scale(.5,.5);g.globalCompositeOperation=app?'multiply':'soft-light';
  g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,w*2,h*2);g.restore();
}
if(typeof module==='object'&&module.exports)module.exports=cardsTable;
else {
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const header=$('header'),menu=$('#menu'),nav=all('nav a');
function setMenu(open) {
  header.classList.toggle('expanded',open);
  menu.setAttribute('aria-expanded',String(open));
}
menu.onclick=()=>{
  const open=!header.classList.contains('expanded');
  setMenu(open);
  if(open)nav[0].focus({preventScroll:true});
};
document.addEventListener('click',e=>{if (!e.target.closest('#menu'))setMenu(false)});
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && header.classList.contains('expanded')){setMenu(false);menu.focus()}
});
header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))setMenu(false)});
let highlighted=nav.find(a=>a.hasAttribute('aria-current'));
function currentSection(){
  header.classList.toggle('solid',window.scrollY>25);
  const threshold=Math.min(window.innerHeight*.34,300);
  let active=nav.filter(link=>$(link.hash).getBoundingClientRect().top<=threshold).pop()||nav[0];
  if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3) active=nav.at(-1);
  if(highlighted===active)return;
  highlighted?.removeAttribute('aria-current');
  active.setAttribute('aria-current','location');
  highlighted=active;
}
addEventListener('scroll',currentSection,{passive:true});
addEventListener('resize',currentSection);
currentSection();
// Let returning players reach the move instructions from the hero or a
// shared link. Also handle a second click after the FAQ was collapsed.
const transfer=$('#transfer').closest('details');
function revealTransfer(){transfer.open=true}
$('.transfer-link').addEventListener('click',e=>{
  if(!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey)revealTransfer();
});
function followTransferLink(){if(location.hash==='#transfer')revealTransfer()}
addEventListener('hashchange',followTransferLink);
followTransferLink();
const sound=$('#sound');
let enabled=false;
if(!window.AudioContext||!window.CardSound)sound.style.display='none';
sound.onclick=()=>{
  enabled=!enabled;
  CardSound.set(35,25,!enabled,30);
  if(enabled) CardSound.unlock();
  sound.setAttribute('aria-pressed',String(enabled));
  sound.querySelector('span').textContent=enabled?'Sound on':'Sound off';
  sound.title=enabled?'Mute soundtrack':'Play the CARDS soundtrack';
};
cardsTable($('.sky'));
// The name picker, hero and enlarged viewer use the same order as Create room.
// Use the printed fan on first visit. Load full-resolution tables only on demand.
const games=all('[data-game]'), picker=$('#games'), viewer=$('#viewer');
const hand=$('.hand'), fan=$('.fan'), hero=$('.hero-photo'), photo=$('#table-photo'), large=$('#large');
const modes=all('[data-mode]');
const gameIndex=id=>games.findIndex(button=>button.dataset.game===id);
const nameOf=button=>button.firstElementChild.textContent;
const releaseTag=$('[data-tag]').dataset.tag;
const srcOf=button=>'assets/'+button.dataset.game+'.webp?v='+releaseTag.slice(1);
let current=0, openAfterPick=false;
function setImage(img,button){
  const src=srcOf(button);
  if(img.getAttribute('src')===src)return;
  img.alt=nameOf(button)+' · '+button.dataset.alt;
  img.src=src;
}
function selectGame(next){
  current=(next+games.length)%games.length;
  const button=games[current],title=nameOf(button);
  games.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  for(const name of all('#change span,.viewer-title span'))name.textContent=title;
  for(const pos of all('.position'))pos.textContent=(current+1)+' / '+games.length;
  hero.setAttribute('aria-label','View '+title+' gameplay');
  $('#preview').setAttribute('aria-label','View gameplay for '+title);
  setImage(photo,button);
  if(viewer.open)setImage(large,button);
  if(enabled)CardSound.card('shuffle');
}
photo.onload=()=>{
  fan.classList.add('previewing');
  if(!motion.matches && photo.animate){
    photo.getAnimations().forEach(a=>a.cancel());
    photo.animate([{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
      {duration:210,easing:'ease-out'});
  }
};
photo.onerror=()=>fan.classList.remove('previewing');
function enlarge(){
  setImage(large,games[current]);
  if(!viewer.open)viewer.showModal();
}
function choose(enlargeChoice=false){
  openAfterPick=enlargeChoice;
  picker.showModal();
  games[current].focus({preventScroll:true});
  games[current].scrollIntoView({block:'nearest',behavior:'instant'});
}
games.forEach((button,i)=>button.onclick=()=>{
  picker.close();
  selectGame(i);
  if(openAfterPick)enlarge();
});
$('#change').onclick=$('.viewer-title').onclick=()=>choose();
$('.browse-all').onclick=()=>choose(true);
$('.browse-all-game').onclick=()=>{ selectGame(gameIndex('dagesh')); enlarge(); };
$('#cancel-picker').onclick=()=>picker.close();
$('#preview').onclick=hero.onclick=enlarge;
$('#close').onclick=()=>viewer.close();
all('[data-step]').forEach(button=>button.onclick=()=>selectGame(current+Number(button.dataset.step)));
for(const dialog of [viewer,picker])dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
for(const area of [$('.showcase'),viewer]){
  area.addEventListener('keydown',e=>{
    if(picker.open)return;
    const indices={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:games.length-1};
    if(!Object.hasOwn(indices,e.key)||e.altKey||e.metaKey||e.ctrlKey)return;
    e.preventDefault();
    selectGame(indices[e.key]);
  });
  let point;
  area.addEventListener('touchstart',e=>{
    point=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  area.addEventListener('touchend',e=>{
    if(!point)return;
    const end=e.changedTouches[0],dx=point.clientX-end.clientX,dy=point.clientY-end.clientY;
    point=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){
      if(e.cancelable)e.preventDefault();
      selectGame(current+Math.sign(dx));
    }
  },{passive:false});
  area.addEventListener('touchcancel',()=>{point=null});
}
picker.addEventListener('keydown',e=>{
  const i=games.indexOf(e.target);
  if(i<0)return;
  const columns=getComputedStyle($('.game-grid')).gridTemplateColumns.split(' ').length;
  const indices={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-columns,ArrowDown:i+columns,Home:0,End:games.length-1};
  if(!Object.hasOwn(indices,e.key))return;
  e.preventDefault();
  games[Math.max(0,Math.min(indices[e.key],games.length-1))].focus();
});
fan.onpointermove=e=>{
  if(e.pointerType!=='mouse'||motion.matches||fan.classList.contains('previewing'))return;
  const box=fan.getBoundingClientRect();
  hand.style.setProperty('--turn',((e.clientX-box.left)/box.width-.5)*9+'deg');
  hand.style.setProperty('--tilt',(.5-(e.clientY-box.top)/box.height)*9+'deg');
};
fan.onpointerleave=()=>{hand.style.removeProperty('--turn');hand.style.removeProperty('--tilt')};
// The three examples further down the page open the matching game in the full viewer.
const sample=$('.screenshot img');
modes.forEach(button=>button.onclick=()=>{
  for(const b of modes){
    b.setAttribute('aria-pressed',String(b===button));
    b.nextElementSibling.hidden=b!==button;
  }
  setImage(sample,games[gameIndex(button.dataset.mode)]);
  if(enabled)CardSound.card();
});
$('.screenshot').onclick=()=>{
  selectGame(gameIndex(modes.find(b=>b.getAttribute('aria-pressed')==='true').dataset.mode));
  enlarge();
};

// Keep a working, direct release link and bundled notes even when the API is offline.
async function refreshRelease(){
  const timeout=new AbortController();
  const timer=setTimeout(()=>timeout.abort(),5500);
  try{
    const res=await fetch('https://api.github.com/repos/moshabanfathi-a11y/Cards-Releases/releases/latest',
      {credentials:'omit',signal:timeout.signal,referrerPolicy:'no-referrer'});
    if(!res.ok)return;
    const release=await res.json(),asset=release.assets?.find(a=>a.name==='CardsLauncher.exe');
    if(release.draft||release.prerelease||!asset||!Number.isSafeInteger(asset.size)||asset.size<1||!/^v\d+\.\d+\.\d+$/.test(release.tag_name))return;
    // Cached GitHub responses can lag behind the site when a new launcher ships.
    const bundled=releaseTag;
    if(release.tag_name.localeCompare(bundled,'en',{numeric:true})<0)return;
    const date=new Date(release.published_at);
    if(!Number.isFinite(+date)||date<new Date('2026-12-17T00:00Z'))return;
    const notes=(release.body||'').split(/\r?\n/).map(s=>s.trim().replace(/^(?:[•*-]|#+)\s+/, '').replace(/\*\*([^*]+)\*\*/g,'$1')).filter(Boolean);
    if(!notes.length&&release.tag_name!==bundled)notes.push('Open the release history for details.');
    const lineItems=notes.map(note=>{
      const li=document.createElement('li');
      const topic='3D development';
      if(note.startsWith(topic+' · ')){
        li.className='development';
        const heading=document.createElement('strong');
        heading.textContent=topic;
        li.append(heading,note.slice(topic.length));
      }else li.textContent=note;
      return li;
    });
    if(lineItems.length)$('#notes').replaceChildren(...lineItems);
    const label=release.tag_name===bundled ? $('[data-tag]').textContent :
      (/^v\.\d+(?:\.\d+)?(?: BETA)?$/.test(release.name) ? release.name : release.tag_name);
    all('[data-release]').forEach(el=>el.textContent=label);
    $('#size').textContent=(asset.size/1048576).toFixed(1)+' MB';
    $('time').dateTime=date.toISOString().slice(0,10);
    $('time').textContent=date.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
  }catch{/* The shipped release remains available. */}
  finally{clearTimeout(timer)}
}
refreshRelease();
}
