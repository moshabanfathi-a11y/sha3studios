'use strict';
// One felt design for the website and the native launcher. Draw it once at
// twice display resolution so the moving cards stay separate from the foil.
function cardsTable(canvas,launcher=false){
  const w=880,h=520,tau=Math.PI*2;
  canvas.width=w*2;canvas.height=h*2;
  const g=canvas.getContext('2d');
  g.scale(2,2);
  const fill=paint=>{g.fillStyle=paint;g.fillRect(0,0,w,h)};
  const cx=638,cy=launcher?228:266,r=launcher?159:187;
  const light=g.createRadialGradient(cx,cy-58,0,cx,cy,642);
  for(const [stop,tone] of [[0,'#258368'],[.39,'#0b5548'],[.75,'#08342e'],[1,'#041d1d']])light.addColorStop(stop,tone);
  fill(light);
  const suits=[
    'M0-10 C-3-5-10-2-9 3 Q-8 9-1 5 L-4 10 H4 L1 5 Q8 9 9 3 C10-2 3-5 0-10Z',
    'M0 10 C-2 6-10 1-10-4 C-10-10-3-12 0-6 C3-12 10-10 10-4 C10 1 2 6 0 10Z',
    'M-3-2 A5 5 0 1 1 3-2 A5 5 0 1 1 1 5 L4 10 H-4 L-1 5 A5 5 0 1 1-3-2Z',
    'M0-10 L7 0 0 10-7 0Z'
  ].map(d=>new Path2D(d));
  const suit=(n,x,y,k,color)=>{
    g.save();g.translate(x,y);g.scale(k,k);g.fillStyle=color;g.fill(suits[n]);g.restore();
  };
  const stroke=(color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.stroke()};
  // Woven diamond repeat with a small suit at the center of every cell.
  g.beginPath();
  for(let i=-h;i<w+h;i+=64){
    g.moveTo(i,0);g.lineTo(i+h,h);g.moveTo(i,0);g.lineTo(i-h,h);
  }
  stroke('#a1dec811',.5);
  for(let row=0;row<18;row++)for(let col=0;col<15;col++){
    const x=64*col+32*(1-row%2),y=32*row;
    suit((row+col*2)%4,x,y,.53,'#8fd4b81a');
    suit(3,x-32,y,.17,'#e5cb8645');
  }
  // Directional nap on the cloth. A small repeating tile keeps the artwork
  // independent of browser dimensions and avoids a per-frame noise effect.
  const tile=document.createElement('canvas');
  tile.width=tile.height=160;
  const t=tile.getContext('2d'),grain=t.createImageData(160,160);
  let seed=31;
  for(let i=0;i<grain.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    grain.data[i]=grain.data[i+1]=grain.data[i+2]=seed>>>24;grain.data[i+3]=28;
  }
  t.putImageData(grain,0,0);
  g.save();g.scale(.5,.5);g.globalCompositeOperation='soft-light';
  g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,w*2,h*2);g.restore();
  g.save();g.translate(cx,cy);
  const brass=g.createLinearGradient(-r,-r,r,r);
  for(const [pos,color] of [[0,'#a07238'],[.26,'#fbd693'],[.54,'#805533'],[.74,'#eec87d'],[1,'#996533']])brass.addColorStop(pos,color);
  function ring(radius,width,alpha){
    g.globalAlpha=alpha;g.beginPath();g.arc(0,0,radius,0,tau);stroke(brass,width);
  }
  for(const radius of [r+28,r+32,r+58,r+105])ring(radius,.6,.28);
  ring(r+5,.75,.68);ring(r,1.7,.75);ring(r-19,.7,.75);ring(r-23,.55,.8);
  // Fine interlocking lines like the border on the back of a playing card.
  for(const phase of [0,Math.PI]){
    g.beginPath();
    for(let i=0;i<=2400;i++){
      const a=i*tau/2400,d=r-9.5+7.6*Math.sin(40*a+phase);
      g.lineTo(d*Math.cos(a),d*Math.sin(a));
    }
    stroke(brass,.65);
  }
  for(let i=0;i<80;i++){
    g.save();g.rotate(i*tau/80);
    const major=i%10===0;
    g.beginPath();g.moveTo(0,-r-8);g.lineTo(0,-r-(major?38:i%5?12:20));stroke(brass,major?1.15:.7);
    if(major){
      suit(3,0,-r-30,1.12,'#052e28');
      suit(3,0,-r-30,.89,brass);
      suit(3,0,-r-30,.58,'#0c453c');
      suit(3,0,-r-30,.31,'#fbd79b');
    }else if(i%2===0)suit(3,0,-r+9.5,.29,'#eec988');
    g.restore();
  }
  g.restore();
  const shade=g.createLinearGradient(0,0,510,0);
  shade.addColorStop(0,'#001a1975');shade.addColorStop(.5,'#031b1b55');shade.addColorStop(1,'#031c1a00');fill(shade);
  const edge=g.createLinearGradient(0,0,0,launcher?430:h);
  edge.addColorStop(0,'#031815bd');edge.addColorStop(.24,'#001d1900');
  edge.addColorStop(.71,'#001c1800');edge.addColorStop(1,'#061b19ed');fill(edge);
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
const sound=$('#sound');
let enabled=false;
if(!window.AudioContext||!window.CardSound)sound.style.display='none';
sound.onclick=()=>{
  enabled=!enabled;
  CardSound.set(35,25,!enabled,30);
  if(enabled) CardSound.unlock();
  sound.setAttribute('aria-pressed',String(enabled));
  sound.querySelector('span').textContent=enabled?'Sound on':'Sound off';
  sound.title=enabled?'Mute soundtrack':'Play the Cards soundtrack';
};
cardsTable($('.sky'));
const decks=[['Classic','classic-KH','classic-back','classic-AS'],['Deco','deco-JS','deco-back','deco-AD']];
const hand=$('.hand'), cards=all('.card img'), change=$('#change'), dots=all('#dots button');
let deck=0;
function deal(next){
  if (next===deck)return;
  deck=next;
  cards.forEach((img,i)=>{
    img.src='assets/'+decks[next][i+1]+'.svg';
    if(!motion.matches && img.animate)img.animate([{opacity:.3,transform:'translateY(10%) scale(.94)'},{opacity:1,transform:'none'}],{duration:400,easing:'cubic-bezier(.25,.85,.35,1)'});
  });
  dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(next===i)));
  change.querySelector('span').textContent=decks[next][0];
  if(enabled)CardSound.card('shuffle');
}
dots.forEach((b,i)=>b.onclick=()=>deal(i));
change.onclick=()=>deal((deck+1)%decks.length);
$('.fan').onpointermove=e=>{
  if(e.pointerType!=='mouse'||motion.matches)return;
  let box=e.currentTarget.getBoundingClientRect();
  hand.style.setProperty('--turn',((e.clientX-box.left)/box.width-.5)*9+'deg');
  hand.style.setProperty('--tilt',(.5-(e.clientY-box.top)/box.height)*9+'deg');
};
$('.fan').onpointerleave=()=>{hand.style.removeProperty('--turn');hand.style.removeProperty('--tilt')};
const shots=[
  ['free','Free play with four friends at a blue table'],
  ['blackjack','Four hands playing Blackjack against the automatic dealer at a green table'],
  ['holdem','A Texas Hold’em hand with five community cards and four players at a burgundy table']
];
let current=0;
const viewer=$('#viewer'),modes=all('[data-mode]'),tabs=all('[data-shot]');
function show(n){
  current=n;
  modes.forEach((btn,i)=>{
    btn.setAttribute('aria-pressed',String(n===i));
    btn.nextElementSibling.hidden=n!==i;
    tabs[i].setAttribute('aria-pressed',String(n===i));
  });
  for(const img of [$('.screenshot img'),$('#large')]){
    img.src='assets/'+shots[n][0]+'.webp?v=1.0.8';
    img.alt=shots[n][1];
  }
  if(enabled)CardSound.card();
}
function enlarge(){
  show(current);
  viewer.showModal();
}
modes.forEach((el,i)=>el.onclick=()=>show(i));
tabs.forEach((el,i)=>el.onclick=()=>show(i));
$('.screenshot').onclick=$('#preview').onclick=enlarge;
$('#close').onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{
  if(e.target===viewer){
    const r=viewer.getBoundingClientRect();
    if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)viewer.close();
  }
});
viewer.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  show((current+(e.key==='ArrowRight'?1:-1)+shots.length)%shots.length);
  tabs[current].focus();
});
let startX;
viewer.addEventListener('touchstart',e=>{startX=e.touches[0].clientX},{passive:true});
viewer.addEventListener('touchend',e=>{
  let d=startX-e.changedTouches[0].clientX;
  if(Math.abs(d)>55)show((current+(d>0?1:-1)+shots.length)%shots.length);
},{passive:true});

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
    const bundled=$('[data-tag]').dataset.tag;
    if(release.tag_name.localeCompare(bundled,'en',{numeric:true})<0)return;
    const date=new Date(release.published_at);
    if(!Number.isFinite(+date)||date<new Date('2026-12-17T00:00Z'))return;
    const notes=(release.body||'').split(/\r?\n/).map(s=>s.trim().replace(/^(?:[•*-]|#+)\s+/, '').replace(/\*\*([^*]+)\*\*/g,'$1')).filter(Boolean);
    if(!notes.length&&release.tag_name!==bundled)notes.push('Open the release history for details.');
    const lineItems=notes.map(note=>{
      const li=document.createElement('li');
      li.textContent=note;
      return li;
    });
    if(lineItems.length)$('#notes').replaceChildren(...lineItems);
    const label=release.tag_name===bundled ? $('[data-tag]').textContent :
      (/^v\.\d+(?:\.\d+)?$/.test(release.name) ? release.name : release.tag_name);
    all('[data-release]').forEach(el=>el.textContent=label);
    $('#size').textContent=(asset.size/1048576).toFixed(1)+' MB';
    $('time').dateTime=date.toISOString().slice(0,10);
    $('time').textContent=date.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
  }catch{/* The shipped release remains available. */}
  finally{clearTimeout(timer)}
}
refreshRelease();
}
