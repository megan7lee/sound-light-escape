const $=id=>document.getElementById(id);
const dialog=$('intro-guide');
const launch=document.getElementById('play-intro-guide');
const slides=[...dialog.querySelectorAll('.guide-slide')];
const counter=document.getElementById('intro-guide-step');
const previous=document.getElementById('intro-guide-prev');
const next=document.getElementById('intro-guide-next');
const play=document.getElementById('intro-guide-play');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const slideDuration=8400;
const readAction=$('guide-read-action'), practiceNote=$('guide-practice-note');
const readFeedback=$('guide-read-feedback'), testFeedback=$('guide-test-feedback');
const tool=$('guide-practice-tool'), slot=$('guide-practice-slot'), check=$('guide-practice-check');
const completedPractice=new Set();
let index=0,timer=0,playing=false,finished=false,returnToCode=false;
let toolDrag=null;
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
  const current=slides[index];
  const practice=current.dataset.practice;
  slides.forEach((slide,position)=>{slide.hidden=position!==index;});
  dialog.dataset.playing=String(playing);
  counter.textContent=`${index+1}／${slides.length} · ${current.querySelector('h3').textContent}`;
  previous.disabled=index===0;
  next.disabled=Boolean(practice&&!completedPractice.has(practice));
  next.textContent=index===slides.length-1?'完成':'下一步';
  play.hidden=Boolean(practice);
  play.textContent=playing?'暫停':finished?'重播':'播放';
  if(!playing||practice)return;
  timer=setTimeout(()=>{
    if(!dialog.open)return;
    if(index<slides.length-1)index++;
    else{playing=false;finished=true;}
    render();
  },Number(current.dataset.duration)||slideDuration);
}

function resetPractice(){
  completedPractice.clear();
  practiceNote.hidden=true;
  readAction.disabled=false;
  readAction.textContent='讀線索';
  readFeedback.textContent='';
  toolDrag=null;
  tool.hidden=false;
  tool.style.transform='';
  tool.setAttribute('aria-pressed','false');
  slot.textContent='金框';
  slot.disabled=false;
  check.disabled=true;
  testFeedback.textContent='';
}

function finishPractice(practice,message,feedback){
  completedPractice.add(practice);
  feedback.textContent=message;
  render();
  next.focus({preventScroll:true});
}

readAction.addEventListener('click',()=>{
  if(practiceNote.hidden){
    practiceNote.hidden=false;
    readAction.textContent='收進筆記';
    return;
  }
  practiceNote.hidden=true;
  readAction.disabled=true;
  finishPractice('read','已收進筆記。練習完成，請點「下一步」。',readFeedback);
});

function placeTool(){
  tool.hidden=true;
  slot.disabled=true;
  slot.textContent='✓ 示範工具已放入';
  check.disabled=false;
  testFeedback.textContent='工具已放進金框。請點「檢查機關」或按 E。';
  check.focus({preventScroll:true});
}

tool.addEventListener('click',()=>{
  if(tool.hidden)return;
  tool.setAttribute('aria-pressed','true');
  testFeedback.textContent='已選取工具。請點金框，或把工具拖進去。';
});
slot.addEventListener('click',()=>{
  if(tool.getAttribute('aria-pressed')==='true')placeTool();
  else testFeedback.textContent='請先選取示範工具。';
});
tool.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  toolDrag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  tool.setPointerCapture(event.pointerId);
});
tool.addEventListener('pointermove',event=>{
  if(toolDrag?.id!==event.pointerId)return;
  const x=event.clientX-toolDrag.x;
  const y=event.clientY-toolDrag.y;
  toolDrag.moved ||= Math.hypot(x,y)>6;
  if(toolDrag.moved)tool.style.transform=`translate(${x}px,${y}px)`;
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  tool.addEventListener(type,event=>{
    if(toolDrag?.id!==event.pointerId)return;
    const {moved}=toolDrag;
    toolDrag=null;
    tool.style.transform='';
    if(type!=='pointerup'||!moved)return;
    const bounds=slot.getBoundingClientRect();
    if(event.clientX>=bounds.left&&event.clientX<=bounds.right&&event.clientY>=bounds.top&&event.clientY<=bounds.bottom){
      placeTool();
    }else{
      testFeedback.textContent='把工具拖到金框內，再放開。';
    }
  });
}
check.addEventListener('click',()=>{
  check.disabled=true;
  finishPractice('test','檢查成功！你已完成工具測試。',testFeedback);
});
dialog.addEventListener('keydown',event=>{
  if(event.code!=='KeyE'||event.repeat||event.metaKey||event.ctrlKey||event.altKey||event.isComposing)return;
  const practice=slides[index].dataset.practice;
  if(practice==='read')readAction.click();
  else if(practice==='test')check.click();
  else return;
  event.preventDefault();
});

launch.addEventListener('click',()=>{
  resetPractice();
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
  const code=$('student-code');
  if(returnToCode&&code&&!code.disabled&&!$('student-records').hidden)code.focus();
  else launch.focus();
  returnToCode=false;
});
previous.addEventListener('click',()=>{
  index--;
  finished=false;
  render();
});
next.addEventListener('click',()=>{
  if(index===slides.length-1){
    if(!completedPractice.has('read')||!completedPractice.has('test'))return;
    returnToCode=true;
    document.dispatchEvent(new Event('intro-guide-complete'));
    dialog.close();
    return;
  }
  index++;
  render();
});
play.addEventListener('click',()=>{
  if(finished){
    resetPractice();
    index=0;
    finished=false;
  }
  playing=!playing;
  render();
});
