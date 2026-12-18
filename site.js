'use strict';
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
function currentSection(){
  header.classList.toggle('solid',window.scrollY>25);
  const threshold=Math.min(window.innerHeight*.34,300);
  let active=nav.filter(link=>$(link.hash).getBoundingClientRect().top<=threshold).pop()||nav[0];
  if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3) active=nav.at(-1);
  for(const a of nav) {
    if(a===active) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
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
const snow=$('#snowfall');
function weather(){
  snow.replaceChildren();
  if (motion.matches)return;
  const flakes=document.createDocumentFragment();
  for(let i=0;i<Math.min(88,Math.ceil(innerWidth/14));i++){
    let flake=document.createElement('i'),speed=9+Math.random()*17;
    flake.style.cssText='--x:'+100*Math.random()+'%;--o:'+(.16+Math.random()*.6)+';--s:'+(1+Math.random()*3.5)+'px;--t:'+speed+'s;--d:'+(-speed*Math.random())+'s';
    flakes.append(flake);
  }
  snow.append(flakes);
}
weather();motion.addEventListener('change',weather);
const decks=[['Winter Crowns','winter-QH','winter-back','winter-AS'],['Classic','classic-KH','classic-back','classic-AS'],['Deco','deco-JS','deco-back','deco-AD']];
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
  ['free','Free play with four friends and the Winter Crowns deck at a blue table'],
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
    if(!asset||!Number.isSafeInteger(asset.size)||asset.size<1||!/^v\d+\.\d+\.\d+$/.test(release.tag_name))return;
    // Cached GitHub responses can lag behind the site when a new launcher ships.
    const bundled=$('[data-tag]').dataset.tag;
    if(release.tag_name.localeCompare(bundled,'en',{numeric:true})<0)return;
    const date=new Date(release.published_at);
    if(!Number.isFinite(+date)||date<new Date('2026-12-17T00:00Z'))return;
    const notes=(release.body||'').split(/\r?\n/).map(s=>s.trim().replace(/^(?:[•*-]|#+)\s+/, '')).filter(Boolean);
    const lineItems=(notes.length?notes:['Open the release history for details.']).map(note=>{
      const li=document.createElement('li');
      li.textContent=note;
      return li;
    });
    $('#notes').replaceChildren(...lineItems);
    const label=release.tag_name===bundled ? $('[data-tag]').textContent :
      (/^v\.\d+\.\d+$/.test(release.name) ? release.name : release.tag_name);
    all('[data-release]').forEach(el=>el.textContent=label);
    $('#size').textContent=(asset.size/1048576).toFixed(1)+' MB';
    $('time').dateTime=date.toISOString().slice(0,10);
    $('time').textContent=date.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
  }catch{/* The shipped release remains available. */}
  finally{clearTimeout(timer)}
}
refreshRelease();
