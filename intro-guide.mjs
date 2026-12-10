const dialog=document.getElementById('intro-guide');
const launch=document.getElementById('play-intro-guide');
const slides=[...dialog.querySelectorAll('.guide-slide')];
const counter=document.getElementById('intro-guide-step');
const previous=document.getElementById('intro-guide-prev');
const next=document.getElementById('intro-guide-next');
const play=document.getElementById('intro-guide-play');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const slideDuration=8400;
let index=0,timer=0,playing=false,finished=false;
const localAmbience=document.getElementById('workshop-ambience');

if(location.protocol==='file:'){
  const start=document.getElementById('start');
  document.getElementById('start-label').textContent='開啟線上遊戲';
  document.getElementById('boot-status').textContent='目前開的是本機預覽。點「開啟線上遊戲」就能進入工坊。';
  start.querySelector('kbd').hidden=true;
  start.setAttribute('aria-keyshortcuts','Enter');
  start.disabled=false;
  start.addEventListener('click',()=>location.assign('https://megan7lee.github.io/sound-light-escape/'));
}

function setGuideAmbience(open){
  if(location.protocol!=='file:'){
    document.dispatchEvent(new CustomEvent('intro-guide-ambience',{detail:open}));
    return;
  }
  if(!open){localAmbience.pause();return;}
  localAmbience.volume=Number(document.getElementById('volume').value)/500;
  localAmbience.play().catch(()=>{});
}

function render(){
  clearTimeout(timer);
  slides.forEach((slide,position)=>{slide.hidden=position!==index;});
  dialog.dataset.playing=String(playing);
  counter.textContent=`${index+1}／${slides.length} · ${slides[index].querySelector('h3').textContent}`;
  previous.disabled=index===0;
  next.textContent=index===slides.length-1?'完成':'下一步';
  play.textContent=playing?'暫停':finished?'重播':'播放';
  if(!playing)return;
  timer=setTimeout(()=>{
    if(!dialog.open)return;
    if(index<slides.length-1)index++;
    else{playing=false;finished=true;}
    render();
  },Number(slides[index].dataset.duration)||slideDuration);
}

launch.addEventListener('click',()=>{
  index=0;
  finished=false;
  playing=!reducedMotion.matches;
  dialog.showModal();
  setGuideAmbience(true);
  render();
});
document.getElementById('close-intro-guide').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{
  playing=false;
  clearTimeout(timer);
  setGuideAmbience(false);
  launch.focus();
});
previous.addEventListener('click',()=>{
  index--;
  finished=false;
  render();
});
next.addEventListener('click',()=>{
  if(index===slides.length-1){dialog.close();return;}
  index++;
  render();
});
play.addEventListener('click',()=>{
  if(finished){
    index=0;
    finished=false;
  }
  playing=!playing;
  render();
});
