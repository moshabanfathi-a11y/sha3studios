'use strict';
const $=q=>document.querySelector(q);
const tabs=[...document.querySelectorAll('#links a')];
function menu(open){
  $('#links').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',String(open));
  if(open)tabs[0].focus({preventScroll:true});
}
$('#menu').onclick=()=>menu(!$('#links').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#links').classList.contains('open')){menu(false);$('#menu').focus()}
});
function indicate(){
  const current=tabs.filter(a=>$(a.hash).getBoundingClientRect().top<145).at(-1)||tabs[0];
  tabs.forEach(a=>{if(current===a)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',indicate,{passive:true});
indicate();
const sound=$('#sound');
if(!window.AudioContext||!window.CardSound)sound.hidden=true;
sound.onclick=()=>{
  const enabled=sound.getAttribute('aria-pressed')!=='true';
  CardSound.set(35,25,!enabled,30);
  if(enabled)CardSound.unlock();
  sound.setAttribute('aria-pressed',String(enabled));
  sound.setAttribute('aria-label',enabled?'Mute game soundtrack':'Play game soundtrack');
};
const video=$('video');
const label=()=>{const s=video.paused?'Watch gameplay':'Pause';
  $('#film').setAttribute('aria-label',s);
  $('#film b').textContent=s;$('#film span').textContent=video.paused?'▶':'Ⅱ';
};
$('#film').onclick=async()=>{
  if(!video.paused){video.pause();return}
  try{if(video.ended)video.currentTime=0;await video.play()}
  catch{openShot(0)}
};
video.onplaying=()=>{$('.screen').classList.add('show');label()};
video.onpause=label;
video.onended=()=>{$('.screen').classList.remove('show');label()};
document.onvisibilitychange=()=>{if(document.hidden)video.pause()};
const shots=[
  ['Arcade β','directory.png','Play fifteen machines in the Arcade beta, from a claw machine to a racing simulator. Walk the floor in 3D or pick a game directly from the directory.'],
  ['Shop','shop.png','Preview both sides of a deck. Spend CARDS Cash on a new card back, a table finish or a different look for your character.'],
  ['Locker','locker.png','Put on a new outfit, change your title and choose the cosmetics you want to use at the table.'],
  ['Passport','passport.png','Personalize your Passport, follow your progress and choose what to share with friends.'],
  ['Jackaroo','jackaroo.png','Sit across from your partner. Preview moves, split sevens and get all eight of your marbles into safety to win.'],
  ['Free play','free.webp','Deal your own game at a shared table. Make piles, drag cards and save your favorite rules.'],
  ['Blackjack','blackjack.webp','Play the dealer with virtual chips. Hit, stand or double down on your way to 21.'],
  ['Texas Hold’em','holdem.webp','Start with two private cards, read the table and decide when to fold or raise. Try UNO, Chess, Monopoly and Monopoly Deal too.']
];
const gallery=$('#viewer');
let idx=0;
function change(index){
  idx=(index+shots.length)%shots.length;
  const [name,file,copy]=shots[idx];
  for(const img of [$('.screenshot img'),$('dialog img')]){
    img.src='assets/'+file;img.alt=name+' in CARDS on Windows';
  }
  $('#caption').textContent=copy;
  $('dialog span').textContent=name;
  [...$('.choices').children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===idx)));
}
function openShot(index){video.pause();change(index);gallery.showModal()}
shots.forEach(([name],i)=>{
  const btn=document.createElement('button');
  btn.innerHTML='<small>0'+(i+1)+'</small>'+name;btn.onclick=()=>change(i);$('.choices').append(btn);
});
change(idx);
$('.screenshot').onclick=()=>openShot(idx);
$('#prev').onclick=()=>change(idx-1);
$('#next').onclick=()=>change(idx+1);
$('#close').onclick=()=>gallery.close();
gallery.onkeydown=e=>{if(e.key==='ArrowLeft')change(idx-1);if(e.key==='ArrowRight')change(idx+1)};
const decks=[['Art Deco','deco-JS','deco-back','deco-AD'],['Classic','classic-KH','classic-back','classic-AS'],['Winter Crowns','winter-QH','winter-back','winter-AS']];
let deck=0;
$('#change').onclick=()=>{
  deck=(deck+1)%decks.length;
  document.querySelectorAll('.hand img').forEach((img,i)=>{
    img.src='assets/'+decks[deck][i+1]+'.svg';
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{translate:'0 16px',opacity:.4},{translate:'0 0',opacity:1}],{duration:280,delay:30*i});
  });
  $('#change').textContent='↻  '+decks[deck][0];
};
if(location.hash==='#support')$('#support').open=true;
addEventListener('hashchange',()=>{if(location.hash==='#support')$('#support').open=true});

