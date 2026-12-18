'use strict';
// The site and the launcher use this same seeded drawing. Render it once
// at double resolution, with the foreground cards on their own layer.
function cityAtDusk(canvas){
  const W=880,H=520;
  canvas.width=2*W;canvas.height=2*H;
  const g=canvas.getContext('2d');
  g.scale(2,2);
  let seed=2612;
  const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  function gradient(x,y,u,v,...stops){
    const fill=g.createLinearGradient(x,y,u,v);
    for(let i=0;i<stops.length;i++)fill.addColorStop(i/(stops.length-1),stops[i]);
    return fill;
  }
  function rect(x,y,w,h,fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}
  function glow(x,y,r,c){
    const fill=g.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,c);fill.addColorStop(1,'transparent');
    rect(x-r,y-r,2*r,2*r,fill);
  }
  function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()}
  function line(x,y,u,v,c,size){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=size;g.stroke();
  }
  rect(0,0,W,H,gradient(0,0,0,335,'#06152e','#153762','#435398','#9867a6','#f8a18a','#ffc08c'));
  glow(705,155,245,'#8b87eb8c');
  for(let i=0;i<375;i++){
    const x=random()*W,y=random()*218,r=.15+random()**4*.75;
    dot(x,y,r,'#e7edffbd');
    if(r>.82){
      line(x-2.4,y,x+2.4,y,'#f7fbffe5',.35);
      line(x,y-3.7,x,y+3.7,'#f7fbffe5',.35);
      glow(x,y,9,'#fff0b432');
    }
  }
  for(let i=0;i<57;i++){
    const x=random()*W,y=135+random()*135,w=20+random()*145;
    rect(x,y,w,.5+random()*1.1,gradient(x,y,x+w,y,'#ffd9a900','#ffd9a933','#ffd9a900'));
  }
  glow(772,105,119,'#ffce9085');glow(772,105,56,'#ffe5a6a3');
  dot(772,105,27,'#fff2d6');
  // Three layers of architecture, with narrow lit edges facing the moon.
  const bank=348;
  for(const [depth,color,side] of [[0,'#956390','#ad719e'],[1,'#493f79','#7b568e'],[2,'#142852','#34426e']]){
    let x=-40;
    while(x<W){
      const w=10+random()*23+depth*3;
      const top=bank-(65+random()*83-depth*18);
      rect(x,top,w,bank-top,color);
      const edge=x>772?x:x+w-4;
      rect(edge,top,4,bank-top,side);
      if(random()>.4)rect(x+4,top-6,w-8,6,color);
      if(random()>.68)rect(x+8,top-21,1,21,color);
      for(let y=top+4;y<bank;y+=6){
        for(let i=x+4;i<x+w-4;i+=5){
          if(random()>.57)rect(i,y,1.65,2.3,random()>.45?'#ffd599aa':'#91c4fa80');
        }
      }
      x+=w-1;
    }
  }
  function tower(x,y,w){
    const c='#0d1d40',edge='#5f5580';
    for(const [level,scale] of [[0,1],[-15,.77],[-27,.47]]){
      const a=w*scale;
      rect(x-a/2,y+level,a,level?16:bank-y,c);
      rect(x+a/2-2,y+level,2,level?16:bank-y,edge);
      rect(x-a/2,y+level,a,1,'#ffdba995');
    }
    rect(x-1,y-53,2,27,c);
    dot(x,y-54,1.1,'#ff886c');glow(x,y-54,6,'#ff886c99');
    for(let p=x-w/2+4;p<=x+w/2-4;p+=5){
      rect(p,y+4,1,bank-y-4,'#59669e77');
      for(let j=y+4;j<bank-7;j+=7)if(random()>.52)rect(p,j,1.4,4,'#ffd79dbc');
    }
  }
  tower(408,228,34);tower(464,207,29);tower(782,257,32);tower(845,208,44);
  rect(0,bank,W,H-bank,gradient(0,bank,0,H,'#51496d','#192f56','#081730','#061226'));
  // A narrow waterfront and reflections broken into horizontal ripples.
  rect(0,bank-4,W,6,'#0b1730');
  for(let x=0;x<W;x+=6){
    const warm=random()>.4,c=warm?'#ffcc8a':'#82c5ed';
    dot(x,bank-1,random()+.3,c);
    for(let i=0;i<11;i++){
      const dist=random()**2*115;
      g.globalAlpha=.46*(1-dist/115);
      rect(x+(random()-.5)*dist*.28,bank+4+dist,random()*9+1,.6+random(),c);
    }
  }
  g.globalAlpha=1;
  // A pair of lit cables crosses the river beyond the edge of the fan.
  for(let i=0;i<=500;i++){
    const x=380+i,y=326-36*((x-680)/173)**2;
    if(i%12===0)line(x,y,x,342,'#091936',1.2);
    if(i%5===0)dot(x,y-1,1,'#ffdf9a');
    rect(x,y,1.2,2,'#0a1832');
  }
  for(const x of [507,853]){
    rect(x-4,272,8,82,'#091731');rect(x-6,275,12,2,'#827a98');
    rect(x-1,279,2,54,'#4a496e');dot(x,270,1.2,'#ffbeb3');
  }
  rect(380,339,500,6,'#091731');rect(380,338,500,1,'#ffd39ac9');
  rect(0,0,W,H,gradient(0,0,727,0,'#040e20f5','#06132bf1','#081734cb','#0d223e77','#132a4c1b','#14284c00'));
  rect(0,0,W,93,gradient(0,0,0,93,'#021127a3','#02112700'));
  rect(0,341,W,180,gradient(0,341,0,520,'#060f2000','#060f207a','#060f20'));
}
if(typeof module==='object'&&module.exports)module.exports=cityAtDusk;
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
cityAtDusk($('.sky'));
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
    img.src='assets/'+shots[n][0]+'.webp';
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
