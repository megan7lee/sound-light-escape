import { expressions, drawPortrait } from './expressions.mjs';
import { labs } from './labs.mjs?v=classical-recordings';
import { canonBuffer } from './canon-audio.mjs?v=canon';
import { story } from './story.mjs?v=clear-room-tasks';
import { createWorld, stations, exitPoint, distance, roomAt, reachedExit, isOutdoors } from './world.mjs?v=sharp-mobile';
import { recordsEnabled, submitRecord } from './records.mjs?v=privacy-notice';
import { assessments, assessmentScore } from './assessment.mjs?v=applied-assessment';

const $=id=>document.getElementById(id);
const studentCode=$('student-code');
const studentCodeHud=$('student-code-hud'), studentCodeDisplay=$('student-code-display'), studentCodeHudLabel=$('student-code-hud-label');
const roomTimer=$('room-timer'), timerLabel=$('room-timer-label'), timerValue=$('room-timer-value');
const gameTimers=$('game-timers'), totalTimerValue=$('total-timer-value'), assessmentTimer=$('assessment-timer');
const portrait=$('avatar-portrait');
const activity=$('bench-controls'), resetDialog=$('reset-dialog'), board=$('activity-body');
const assessmentDialog=$('assessment-dialog'), assessmentForm=$('assessment-form');
const clueDialog=$('clue-dialog'), closeClueButton=$('close-clue'), cancelClueButton=$('cancel-clue');
let pendingStation=null;
const assessmentQuestion=$('assessment-question'), assessmentStatus=$('assessment-status');
const assessmentNext=$('assessment-next');
const renderRecovery=$('render-recovery');
const surveyReminder=$('survey-reminder');
const surveyFormUrl=surveyReminder?.href;
let assessmentPhase=null;
const isAssessmentAnswer=answer=>/^[ABCD]$/.test(answer);
let session=null, draggingPart=false;
const cameraCanvas=$('world'), intro=$('intro'), guide=$('guide');
const startButton=$('start');
const previewParams=new URLSearchParams(location.search);
const audioPreview=previewParams.get('audio-preview')==='1';
const audioPreviewRooms=[0,1,3,7,8];
const requestedAudioRoom=Number(previewParams.get('room'))-1;
let audioPreviewRoom=audioPreviewRooms.includes(requestedAudioRoom)?requestedAudioRoom:audioPreviewRooms[0];
const pretestPreview=previewParams.get('pretest-preview')==='1';
const keyName='sound-light-escape-v1';
const entryCodePattern=new RegExp(`^(?:${studentCode.pattern})$`);
const digits=[[1,'5'],[4,'2'],[7,'8'],[9,'4']];
const code=digits.map(([,digit])=>digit).join('');
const practiceCode='2468';
const entryChime={sequence:[
  [392,.045,.15,.015],
  [523.25,.052,.17,.02],
  [659.25,.06,.36]
]};
const correctChime={synth:'success',volume:.50};
const mediumPlaybackRates={wood:1.25,water:1,air:.8};
const retryChime={
  harmonics:[0,1,.27,.065],attack:.032,
  sequence:[[261.63,.11,.94]]
};
const soundGain=2;
const volumeKey='sound-light-volume';
const volumeInput=$('volume'), volumeValue=$('volume-value');
let volumePercent=100,lastAudibleVolume=100,masterGain;
try{
  const saved=localStorage.getItem(volumeKey);
  if(saved!==null&&/^\d{1,3}$/.test(saved)&&Number(saved)<=Number(volumeInput.max)){
    volumePercent=Number(saved);
  }
}catch{}
if(volumePercent>0)lastAudibleVolume=volumePercent;
const groups=['聲音','光線','聲光應用'];
const controls={KeyW:'forward',KeyA:'left',KeyS:'back',KeyD:'right',ArrowUp:'forward',ArrowLeft:'left',ArrowDown:'back',ArrowRight:'right'};
const held=new Set();
const stick=$('walk-stick'), fieldAction=$('use'), fieldActionLabel=$('use-label');
const stickDirection={forward:0,strafe:0};
let stickPointer;
let world, playing=false, replayingExit=false, audio, playingTone, muted=false, portraitPointer;
let playbackRevision=0, fireworksRevision=0, fireworksTimer, fireworksSound, fireworksBuffer, fireworksActive=false;
let backgroundTrack, backgroundGain, backgroundPlaying=false, backgroundStarted=false, backgroundDucked=false, doorBuffer, doorSound;
let guideOpen=false;
let feedbackTone;
const recordingBuffers=new Map();
let playingSample, buttonNote=0;
const tutorialKey=keyName+':guide';
const progressKey=code=>keyName+':player:'+code;
const emptyState=()=>({done:0,exitUnlocked:false,escaped:false,clues:[],roomTimes:{}});
function readProgress(key){
  if(audioPreview||pretestPreview)return null;
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
let state=emptyState();
let draftCode='', draftStartedAt;
let legacyProgress=readProgress(keyName);
if(readProgress(tutorialKey)===true||legacyProgress?.guideCompleted===true)state.guideCompleted=true;

function restorePlayer(code){
  const saved=readProgress(progressKey(code))??legacyProgress;
  if(saved?.classRun?.studentCode!==code||!/^[\da-f-]{36}$/i.test(saved.classRun.runId)
    ||!Number.isInteger(saved.done)||saved.done<0||saved.done>labs.length)return null;
  const clues=Array.isArray(saved.clues)?saved.clues.filter(i=>Number.isInteger(i)&&i>=0&&i<labs.length):[];
  const escaped=saved.done===labs.length&&saved.escaped===true;
  const restored={
    ...emptyState(),done:saved.done,escaped,
    exitUnlocked:saved.done===labs.length&&(escaped||saved.exitUnlocked===true),
    clues:[...new Set(clues)],classRun:saved.classRun
  };
  if(saved.guideCompleted===true)restored.guideCompleted=true;
  if(saved.assessments)restored.assessments=saved.assessments;
  for(let index=0;index<labs.length;index++){
    const elapsed=saved.roomTimes?.[index];
    if(Number.isFinite(elapsed)&&elapsed>=0)restored.roomTimes[index]=elapsed;
  }
  for(const key of ['gameStartedAt','gameEndedAt','roomStartedAt']){
    if(Number.isFinite(saved[key])&&saved[key]>0)restored[key]=saved[key];
  }
  return restored;
}

function syncSurveyReminder(){
  if(!surveyReminder)return;
  const ready=Boolean(state.escaped&&state.assessments?.post?.submitted);
  surveyReminder.hidden=!ready;
  const code=state.classRun?.studentCode;
  const surveyUrl=new URL(surveyFormUrl);
  if(ready&&entryCodePattern.test(code)){
    surveyUrl.searchParams.set('usp','pp_url');
    surveyUrl.searchParams.set('entry.1017435820',code);
  }
  surveyReminder.href=surveyUrl.href;
}
function syncStudentCode(){
  if(!studentCodeHud||!studentCodeDisplay)return;
  const currentCode=(!intro.hidden&&!assessmentDialog.open)?draftCode:state.classRun?.studentCode??draftCode;
  if(studentCodeHudLabel)studentCodeHudLabel.textContent=currentCode.startsWith('999')?'試玩代碼':'學生代碼';
  studentCodeDisplay.textContent=currentCode;
  studentCodeHud.hidden=!currentCode;
}
syncSurveyReminder();
syncStudentCode();

function persist(){
  syncSurveyReminder();
  syncStudentCode();
  if(audioPreview||pretestPreview)return;
  try{
    if(state.guideCompleted)localStorage.setItem(tutorialKey,'true');
    if(state.classRun)localStorage.setItem(progressKey(state.classRun.studentCode),JSON.stringify(state));
  }catch{}
}
function formatTime(seconds){
  return [Math.floor(seconds/60),seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
}
function setTimerValue(node,elapsedMs){
  const seconds=Math.floor(elapsedMs/1000);
  const display=formatTime(seconds);
  if(node.textContent!==display){
    node.textContent=display;
    node.dateTime=`PT${seconds}S`;
  }
}
function storedTotal(){
  return Object.values(state.roomTimes).reduce((sum,value)=>sum+value,0);
}
function totalElapsed(now=Date.now()){
  const start=state.gameStartedAt??draftStartedAt;
  return start===undefined?storedTotal():Math.max(storedTotal(),(state.gameEndedAt??now)-start);
}
function startGameClock(now=Date.now()){
  if(state.gameStartedAt!==undefined||(state.escaped&&!assessmentPending('post')))return;
  state.gameStartedAt=draftStartedAt??now-storedTotal();
  persist();
}
function finishGameClock(){
  if(state.gameStartedAt!==undefined&&state.gameEndedAt===undefined)state.gameEndedAt=Date.now();
}
function startRoomClock(index){
  if(index!==state.done||index>=labs.length||state.roomStartedAt!==undefined)return;
  state.roomStartedAt=Date.now();
  persist();
}
function roomElapsed(index,now=Date.now()){
  const attempt=state.classRun?.attempt;
  const previous=state.roomTimes[index]??(attempt?.room===index?attempt.elapsedMs:0)??0;
  const active=index===state.done&&state.roomStartedAt!==undefined;
  return previous+(active?Math.max(0,now-state.roomStartedAt):0);
}
function renderRoomTime(){
  const now=Date.now();
  let elapsed=session?.finishedRoomMs;
  if(elapsed===undefined){
    if(session?.reviewStartedAt!==undefined)elapsed=now-session.reviewStartedAt;
    else if(state.roomStartedAt!==undefined)elapsed=roomElapsed(state.done,now);
  }
  roomTimer.hidden=elapsed===undefined;
  if(elapsed!==undefined){
    const finished=session?.finishedRoomMs!==undefined;
    timerLabel.textContent=finished?'解謎用時':'本關用時';
    roomTimer.classList.toggle('done',finished);
    setTimerValue(timerValue,elapsed);
  }
  const total=totalElapsed(now);
  gameTimers.hidden=!(playing||draftStartedAt!==undefined||state.gameStartedAt!==undefined);
  setTimerValue(totalTimerValue,total);
  setTimerValue(assessmentTimer,total);
}
function element(tag,text,className){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(className)node.className=className;
  return node;
}
function button(label,handler,style){
  const item=element('button',label,style);
  item.type='button';
  item.addEventListener('click',handler);
  return item;
}
function interactionButton(label,handler,style){
  const item=button(label,handler,style);
  const shortcut=element('kbd','E');
  shortcut.setAttribute('aria-hidden','true');
  item.prepend(shortcut);
  item.setAttribute('aria-keyshortcuts','E');
  session.interactionButton=item;
  return item;
}
function fieldIsOpen(){
  return playing&&!session&&!resetDialog.open&&!assessmentDialog.open&&!clueDialog.open&&renderRecovery.hidden;
}
function updateFieldPrompt(position){
  const open=fieldIsOpen();
  if(!open||!position){
    guide.hidden=true;
    fieldAction.hidden=true;
    return;
  }
  const room=roomAt(position.x);
  const target=atTarget(position);
  const action=target===null?'':target===10?(state.escaped?'查看成果':'輸入出口密碼')
    :target<state.done?'複習機關':state.clues.includes(target)?'操作機關':'查看線索';
  fieldAction.hidden=!action;
  if(fieldActionLabel.textContent!==action)fieldActionLabel.textContent=action;

  let message='';
  if(!action){
    if(room===0)message='穿過 01 號門';
    else if(room===11&&state.exitUnlocked)message=state.escaped&&!replayingExit?'':'沿石坡走到戶外';
    else if(room===11)message='走近出口密碼鎖';
    else if(room===state.done+1)message='走近任務台';
    else message='穿過已開啟的門，前往下一間';
  }
  guide.hidden=!message;
  if(guide.textContent!==message)guide.textContent=message;
}
function updateNotebook(){
  $('progress-text').textContent=`${state.done} / 10`;
  $('bar').style.width=`${state.done*10}%`;
  $('bar').parentElement.setAttribute('aria-valuenow',state.done);
  const sections=groups.map(group=>{
    const section=element('section');
    const list=element('ol');
    for(const [index,lab] of labs.entries()){
      if(lab.group!==group)continue;
      const row=element('li');
      const cleared=index<state.done;
      row.dataset.done=String(cleared);
      if(index===state.done)row.setAttribute('aria-current','true');
      const number=element('span',String(index+1).padStart(2,'0'));
      const name=element('span',lab.name);
      if(cleared&&!(state.escaped&&assessmentPending('post'))){
        const review=button('',()=>reviewRoom(index),'room-review-button');
        review.setAttribute('aria-label',`複習第 ${index+1} 關 ${lab.name}`);
        review.append(number,name,element('small','複習'));
        row.append(review);
      }else row.append(number,name,element('small',cleared?'✓':index===state.done?'下一站':''));
      list.append(row);
    }
    section.append(element('h3',group),list);return section;
  });
  $('notes').replaceChildren(...sections);
  $('code-preview').textContent=digits.map(([slot,digit])=>slot<state.done?digit:'·').join(' ');
  $('start-label').textContent=state.escaped?(assessmentPending('post')?'繼續後測 →':'查看成果')
    :state.done||state.assessments?.pre?.submitted?'繼續探索 →':freshAssessmentRun()?'2 開始前測 →':'操控琥珀 →';
  syncGuideGate();
  world?.status(state.done,Array.from({length:state.done},(_,i)=>i),state.exitUnlocked);
}

function atTarget(position){
  const room=roomAt(position.x);
  if(room===11&&state.done===10&&!replayingExit&&(!state.exitUnlocked||state.escaped)&&distance(position,exitPoint)<1.75)return 10;
  if(room===state.done+1&&state.done<10&&distance(position,stations[state.done])<1.55)return state.done;
  let review=null, best=1.34;
  for(let i=0;i<state.done;i++){
    const d=distance(position,stations[i]);
    if(room===i+1&&d<best){review=i;best=d;}
  }
  return review;
}
function onPosition(position){
  if(state.exitUnlocked&&(!state.escaped||replayingExit)&&reachedExit(position)){
    replayingExit=false;
    state.escaped=true;
    const postPending=assessmentPending('post');
    if(!postPending)finishGameClock();
    persist();updateNotebook();
    if(postPending)showAssessment('post');
    else celebrateEscape();
    return;
  }
  if(position.x!==lastPlayerX||position.z!==lastPlayerZ){
    lastPlayerX=position.x;lastPlayerZ=position.z;
    markActivity();
  }
  const room=roomAt(position.x);
  if(playing&&room===state.done+1)startRoomClock(room-1);
  const arrival=$('arrival-note');
  const journey=room>0&&room<=10?story[room-1].arrival:
    room===11?(state.exitUnlocked?'升降門已開啟。沿著石坡往上走，就能回到戶外。':'從最後一間帶來的四位數字，就是升降門的密碼。'):'';
  if(arrival.textContent!==journey)arrival.textContent=journey;
  arrival.hidden=!journey;
  const location=room===0?'寶石工坊 · 入口':room===11?(isOutdoors(position.x)?'戶外 · 工坊外的步道':'升降井'):`密室 ${String(room).padStart(2,'0')} · ${labs[room-1].name}`;
  if($('location').textContent!==location)$('location').textContent=location;
  updateFieldPrompt(position);
}

function stopFireworks(){
  fireworksRevision++;
  clearTimeout(fireworksTimer);
  fireworksSound?.stop();
  fireworksSound=null;
  if(fireworksActive){
    fireworksActive=false;
    updateBackgroundGain();
  }
  $('escape-fireworks').replaceChildren();
}
async function celebrateEscape(){
  stopFireworks();
  const revision=fireworksRevision;
  fireworksActive=true;
  updateBackgroundGain();
  clearMoves();
  showExpression('happy');
  setMotion();
  cameraCanvas.focus({preventScroll:true});
  const [soundtrack]=await Promise.all([
    prepareFireworks(),
    new Promise(resolve=>window.setTimeout(resolve,120))
  ]);
  if(revision!==fireworksRevision)return;
  if(backgroundGain)backgroundGain.gain.setValueAtTime(0,audio.currentTime);
  const display=$('escape-fireworks');
  const bursts=[
    [26,31,0,'#ffc36d'],[73,27,380,'#a2ebff'],[47,19,700,'#fff09e'],
    [18,49,1040,'#ff9ba3'],[83,43,1330,'#a2dcc7']
  ];
  display.replaceChildren(...bursts.map(([x,y,delay,color],burstIndex)=>{
    const burst=element('div',null,'firework-burst');
    burst.style.left=x+'%';burst.style.top=y+'%';
    burst.style.setProperty('--delay',delay+'ms');
    burst.style.setProperty('--spark',color);
    for(let index=0;index<18;index++){
      const spark=element('span');
      spark.style.setProperty('--angle',(index*20+burstIndex*7)+'deg');
      spark.style.setProperty('--reach',(index%2===0?.92:.64));
      burst.append(spark);
    }
    return burst;
  }));
  if(soundtrack)playFireworks(soundtrack);
  fireworksTimer=window.setTimeout(()=>{
    stopFireworks();
    showReport();
  },3400);
}
const roomList=document.querySelector('.room-list');
const narrowLayout=window.matchMedia('(max-width:820px), (max-height:615px)');
function updateRoomList(){roomList.open=!narrowLayout.matches;}
narrowLayout.addEventListener('change',updateRoomList);
updateRoomList();

let expression=null,promptExpression='focused',idleThinking=false;
let lastActive=performance.now(),lastPlayerX,lastPlayerZ;
function renderExpression(next){
  if(next!==expression){
    expression=next;
    world?.express(next);
    drawPortrait(portrait,next);
    $('avatar-expression').textContent='琥珀 · '+expressions[next].label;
  }
  $('avatar-mood').hidden=!playing;
}
function markActivity(){
  lastActive=performance.now();
  if(idleThinking){
    idleThinking=false;
    world?.rest(false);
    renderExpression(promptExpression);
  }
}
function showExpression(next){
  promptExpression=next;
  markActivity();
  renderExpression(next);
}
window.setInterval(()=>{
  if(!document.hidden)renderRoomTime();
  if(!playing||!world||document.hidden||resetDialog.open||clueDialog.open||!$('digit-overlay').hidden
    ||(session&&(session.index===null||session.complete)))return;
  if(!idleThinking&&!draggingPart&&!portraitPointer&&performance.now()-lastActive>10000){
    idleThinking=true;
    world.rest(true);
    renderExpression('thinking');
  }
},200);
document.addEventListener('visibilitychange',markActivity);
document.addEventListener('pointerdown',markActivity);

function clearMoves(){
  held.clear();
  releaseStick();
}
function setMotion(){
  const open=fieldIsOpen();
  world?.active(open);
  stick.hidden=!open;
  updateFieldPrompt(world?.position);
  if(!open)releaseStick();
}
function resumeBackground(){
  setBackgroundPlaying((backgroundStarted||guideOpen)&&!document.hidden);
}
document.addEventListener('intro-guide-ambience',event=>{
  guideOpen=event.detail;
  resumeBackground();
});
document.addEventListener('intro-guide-complete',()=>{
  state.guideCompleted=true;
  persist();
  syncGuideGate();
});
document.addEventListener('visibilitychange',resumeBackground);
window.addEventListener('pageshow',resumeBackground);
window.addEventListener('pagehide',()=>setBackgroundPlaying(false));
function openActivity(title,tag,index=null){
  clearMoves();
  session={index,complete:false};
  $('close-activity-label').textContent='離開操作';
  $('activity-title').textContent=title;
  $('activity-tag').textContent=tag;
  board.replaceChildren();
  activity.hidden=false;
  $('walk-controls').hidden=true;
  world.inspect(index);
  setMotion();
}
function closeActivity(){
  if(!session)return;
  if(draggingPart){
    world.endPart(0,0,true);
    if(portraitPointer&&cameraCanvas.hasPointerCapture(portraitPointer.id))cameraCanvas.releasePointerCapture(portraitPointer.id);
    portraitPointer=undefined;
  }
  session=null;draggingPart=false;
  renderRoomTime();
  activity.hidden=true;
  $('exit-overlay').hidden=true;
  $('digit-overlay').hidden=true;
  $('walk-controls').hidden=false;
  world.inspect(null);
  cameraCanvas.removeAttribute('aria-description');
  stopTone();
  setMotion();
  showExpression('focused');
  if(playing)cameraCanvas.focus();
}
resetDialog.addEventListener('close',setMotion);
$('close-activity').onclick=leaveActivity;

function stopTone(){
  playbackRevision++;
  playingSample=undefined;
  duckBackground(false);
  if(!playingTone)return;
  const oscillator=playingTone;
  playingTone=undefined;
  oscillator.stop();
}
function soundContext(){
  const AudioContext=window.AudioContext||window.webkitAudioContext;
  if(!AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  if(!masterGain){
    masterGain=audio.createGain();
    masterGain.gain.value=outputGain();
    masterGain.connect(audio.destination);
  }
  return audio;
}
function setBackgroundPlaying(shouldPlay){
  if(shouldPlay===backgroundPlaying)return;
  if(shouldPlay){
    const context=soundContext();
    if(!context)return;
    if(!backgroundTrack){
      backgroundTrack=$('workshop-ambience');
      backgroundGain=context.createGain();
      backgroundGain.gain.value=0;
      context.createMediaElementSource(backgroundTrack).connect(backgroundGain).connect(masterGain);
    }
    backgroundTrack.play().catch(()=>{
      if(backgroundTrack.paused)backgroundPlaying=false;
    });
  }else{
    backgroundTrack.pause();
  }
  backgroundPlaying=shouldPlay;
  updateBackgroundGain();
}
function startBackground(){
  backgroundStarted=true;
  resumeBackground();
}
function updateBackgroundGain(){
  if(!backgroundGain)return;
  const gain=backgroundGain.gain, now=audio.currentTime;
  gain.cancelScheduledValues(now);
  const level=fireworksActive ? 0 : backgroundDucked ? .010 : doorSound ? .065 : .10;
  const fade=fireworksActive||backgroundDucked ? .018 : doorSound ? .09 : .18;
  gain.setTargetAtTime(backgroundPlaying?level:0,now,fade);
}
function duckBackground(duck){
  if(backgroundDucked===duck)return;
  backgroundDucked=duck;
  updateBackgroundGain();
}
function playDoorSound(){
  const context=soundContext();
  if(!context)return;
  if(!doorBuffer){
    const rate=context.sampleRate, duration=1.02;
    doorBuffer=context.createBuffer(1,Math.ceil(rate*duration),rate);
    const samples=doorBuffer.getChannelData(0);
    const lowPass=1-Math.exp(-2*Math.PI*430/rate);
    let friction=0, smoothFriction=0;
    for(let i=0;i<samples.length;i++){
      const t=i/rate, noise=Math.random()*2-1;
      friction+=(noise-friction)*lowPass;
      smoothFriction+=(friction-smoothFriction)*lowPass;
      const ease=Math.max(0,Math.min(t/.17,(duration-t)/.31,1));
      const rumble=.013*Math.sin(2*Math.PI*(94*t-9*t*t));
      const slide=.12*smoothFriction*(.85+.15*Math.sin(2*Math.PI*5*t));
      samples[i]=ease*ease*(rumble+slide);
    }
  }
  const source=context.createBufferSource();
  source.buffer=doorBuffer;
  source.connect(masterGain);
  source.onended=()=>{
    if(doorSound===source){
      doorSound=null;
      updateBackgroundGain();
    }
    source.disconnect();
  };
  doorSound=source;
  updateBackgroundGain();
  source.start(context.currentTime+.035);
}
function prepareFireworks(){
  const context=soundContext();
  if(!context)return;
  fireworksBuffer??=fetch(new URL('./media/escape-fireworks.wav?v=suno',import.meta.url),{
    signal:AbortSignal.timeout(4500)
  }).then(response=>{
    if(!response.ok)throw new Error('煙火音效載入失敗');
    return response.arrayBuffer();
  }).then(bytes=>context.decodeAudioData(bytes)).catch(()=>{
    fireworksBuffer=null;
  });
  return fireworksBuffer;
}
function playFireworks(buffer){
  const source=audio.createBufferSource();
  source.buffer=buffer;
  source.connect(masterGain);
  source.onended=()=>{
    if(fireworksSound===source)fireworksSound=null;
    source.disconnect();
  };
  source.start();
  fireworksSound=source;
}
function playTone(tone,{feedback=false,experiment=false,keepExperiment=false}={}){
  if(!keepExperiment)stopTone();
  if(!tone)return;
  try {
    if(!soundContext())return;
    if(feedback&&feedbackTone)feedbackTone.stop();
    if(tone.recording||tone.synth){
      void playSample(tone,playbackRevision,experiment,feedback);
      return;
    }
    const sequence=tone.sequence??[tone];
    const now=audio.currentTime,oscillator=audio.createOscillator(),gain=audio.createGain();
    if(tone.harmonics){
      const sineCoefficients=Float32Array.from(tone.harmonics);
      oscillator.setPeriodicWave(audio.createPeriodicWave(new Float32Array(sineCoefficients.length),sineCoefficients));
    }else oscillator.type=tone.waveform??'triangle';
    const attack=tone.attack??.021;
    let at=now;
    gain.gain.setValueAtTime(.0001,at);
    for(const [frequency,volume,length,gap=0] of sequence){
      if(frequency){
        oscillator.frequency.setValueAtTime(frequency,at);
        gain.gain.setValueAtTime(.0001,at);
        gain.gain.linearRampToValueAtTime(volume,at+(length?Math.min(attack,length/3):.026));
        if(length)gain.gain.exponentialRampToValueAtTime(.0001,at+length);
      }
      at+=length+gap;
    }
    oscillator.connect(gain).connect(masterGain);
    oscillator.start(now);
    if(at>now)oscillator.stop(at+.012);
    if(feedback)feedbackTone=oscillator;
    else playingTone=oscillator;
    if(experiment)duckBackground(true);
    oscillator.addEventListener('ended',()=>{
      const current=playingTone===oscillator;
      if(current){playingTone=undefined;duckBackground(false);}
      if(feedbackTone===oscillator)feedbackTone=undefined;
      oscillator.disconnect();gain.disconnect();
      if(current&&tone.loop)playTone(tone,{experiment});
    });
  } catch {}
}
function playExperimentTone(tone){
  if(tone?.loop&&playingSample?.key===(tone.synth??tone.recording)){
    playingSample.gain.setTargetAtTime(tone.volume,audio.currentTime,.035);
    if(tone.rate!==undefined)playingSample.rate.setTargetAtTime(tone.rate,audio.currentTime,.06);
    return;
  }
  playTone(tone,{experiment:true});
}
function recordingBuffer(file){
  let buffer=recordingBuffers.get(file);
  if(!buffer){
    buffer=fetch(new URL(file,import.meta.url))
      .then(response=>{
        if(!response.ok)throw new Error('錄音檔讀取失敗');
        return response.arrayBuffer();
      })
      .then(bytes=>audio.decodeAudioData(bytes))
      .catch(error=>{
        recordingBuffers.delete(file);
        throw error;
      });
    recordingBuffers.set(file,buffer);
  }
  return buffer;
}
async function playSample(tone,revision,experiment,feedback){
  try{
    const decoded=tone.synth?canonBuffer(audio,tone.synth):await recordingBuffer(tone.recording);
    if(revision!==playbackRevision)return;
    const source=audio.createBufferSource();
    const gain=audio.createGain();
    gain.gain.value=tone.volume;
    source.buffer=decoded;
    source.playbackRate.value=tone.rate??1;
    source.connect(gain).connect(masterGain);
    const duration=Math.min(decoded.duration,tone.seconds??decoded.duration);
    if(tone.loop){
      source.loop=true;
      source.loopEnd=duration;
      source.start();
    }else source.start(0,0,duration);
    if(feedback)feedbackTone=source;
    else{
      playingTone=source;
      playingSample={key:tone.synth??tone.recording,gain:gain.gain,rate:source.playbackRate};
    }
    if(experiment)duckBackground(true);
    source.addEventListener('ended',()=>{
      if(playingTone===source){
        playingTone=undefined;
        playingSample=undefined;
        duckBackground(false);
      }
      if(feedbackTone===source)feedbackTone=undefined;
      source.disconnect();
      gain.disconnect();
    });
  }catch{
    if(revision===playbackRevision&&experiment)session?.onAudioError();
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest?.('button');
  if(!button||button.disabled||button.closest('[data-silent-taps]'))return;
  playTone({synth:'tap-'+buttonNote,volume:.20},{feedback:true,keepExperiment:true});
  buttonNote=(buttonNote+1)%8;
},true);
function outputGain(){
  return muted?0:soundGain*volumePercent/100;
}
function updateSound(){
  volumeInput.value=volumePercent;
  volumeValue.value=`${volumePercent}%`;
  volumeInput.setAttribute('aria-valuetext',`${volumePercent}%`);
  const audible=!muted&&volumePercent>0;
  $('sound').setAttribute('aria-pressed',String(audible));
  $('sound').textContent=audible?'音效開啟':'音效關閉';
  if(masterGain){
    const now=audio.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(outputGain(),now,.012);
  }
}
function saveVolume(){
  try{localStorage.setItem(volumeKey,String(volumePercent));}catch{}
}
volumeInput.oninput=()=>{
  volumePercent=Number(volumeInput.value);
  if(volumePercent>0){lastAudibleVolume=volumePercent;muted=false;}
  updateSound();
  saveVolume();
};
$('sound').onclick=()=>{
  if(volumePercent===0){
    volumePercent=lastAudibleVolume;
    muted=false;
    saveVolume();
  }else muted=!muted;
  updateSound();
};
updateSound();

function readClue(index,task){
  const episode=story[index];
  pendingStation=session?null:index;
  clearMoves();
  $('clue-room').textContent=`密室 ${String(index+1).padStart(2,'0')} · 師傅的紀錄`;
  $('clue-title').textContent=episode.title;
  $('clue-text').textContent=episode.scene;
  const firstTask=labs[index].tasks?.[0]?.[1];
  $('clue-task').textContent=task??(firstTask?`${firstTask} 點選你預測適合的裝置，接著觀察並點「檢查機關」。`:episode.predict??episode.goal);
  $('close-clue-label').textContent=session?'返回機關':'開始操作機關';
  cancelClueButton.hidden=Boolean(session);
  clueDialog.returnValue='';
  showExpression('thinking');
  clueDialog.showModal();
  setMotion();
}
closeClueButton.onclick=()=>clueDialog.close('continue');
cancelClueButton.onclick=()=>clueDialog.close();
clueDialog.addEventListener('keydown',event=>{
  if(event.code!=='KeyE'||event.metaKey||event.ctrlKey||event.altKey||event.isComposing)return;
  event.preventDefault();
  if(!event.repeat)closeClueButton.click();
});
clueDialog.addEventListener('close',()=>{
  const index=pendingStation;
  pendingStation=null;
  if(index!==null&&clueDialog.returnValue==='continue'){
    if(!state.clues.includes(index)){
      state.clues.push(index);
      persist();
      updateNotebook();
    }
    showLab(index);
    cameraCanvas.focus({preventScroll:true});
    return;
  }
  setMotion();
  if(!session){showExpression('focused');cameraCanvas.focus({preventScroll:true});}
});

function reviewRoom(index,fromReport=false){
  if(!world||index>=state.done||assessmentDialog.open||resetDialog.open||!renderRecovery.hidden||fireworksActive)return;
  if(session)closeActivity();
  replayingExit=false;
  if(!playing){
    startGameClock();
    startBackground();
    playing=true;
    intro.hidden=true;
    $('student-records').hidden=true;
  }
  world.visitRoom(index);
  onPosition(world.position);
  showLab(index);
  session.fromReport=fromReport;
  $('close-activity-label').textContent=fromReport?'返回成果':'離開操作';
  $('close-activity').focus({preventScroll:true});
}
function leaveActivity(){
  const fromReport=session?.fromReport;
  closeActivity();
  if(fromReport){
    world.resumeOutside();
    onPosition(world.position);
    showReport();
    $('review-level').focus({preventScroll:true});
  }
}

function showLab(index){
  const lab=labs[index], episode=story[index], review=audioPreview||index<state.done;
  const mode=audioPreview?' · 音效試聽':review?' · 複習':'';
  openActivity(lab.name,`${String(index+1).padStart(2,'0')} · ${episode.title}${mode}`,index);
  const run=recordsEnabled&&!review?state.classRun:null;
  if(review)session.reviewStartedAt=Date.now();
  else startRoomClock(index);
  renderRoomTime();
  if(run&&run.attempt?.room!==index){
    run.attempt={room:index,checks:0,hints:0,firstCorrect:null};
    persist();
  }
  showExpression('thinking');
  const bench=world.bench(index);
  let taskIndex=0;
  const mirrorLab=index===6, mediumLab=lab.choice?.kind==='medium';
  const mediumLoop=mediumLab&&lab.audio?.air?.loop?lab.audio.air:null;
  const phoneLoop=lab.choice?.kind==='phone'&&lab.audio?.taut?.loop?lab.audio.taut:null;
  let mirrorPhase=mirrorLab?'predict':null, mirrorSelection=null;
  const mirrorChoices=element('div',null,'lab-controls');
  session.mechanismLocked=mirrorLab;
  bench.reset();
  const feedback=element('p',null,'feedback');
  feedback.hidden=true;
  feedback.setAttribute('role','status');
  const actions=element('div',null,'actions');
  const tools=element('section',null,'bench-tools');
  if(index===0)tools.dataset.silentTaps='';
  tools.setAttribute('aria-label',bench.well?'器材測試':'器材調整');
  tools.hidden=mirrorLab;
  if(!bench.well){
    tools.append(element('h4',index===5?'調整三張紙板':'調整鏡面'));
  }
  const controls=bench.pieces.map((piece,i)=>{
    if(piece.axis==='place'||piece.axis==='preset'){
      const option=button(piece.label,()=>world.adjustPart(index,i),'option');
      tools.append(option);
      return ()=>{
        if(piece.axis==='place')option.setAttribute('aria-pressed',String(bench.data.mode===piece.value));
      };
    }
    const [name,min,max,step]=lab.sliders[piece.value];
    const vertical=piece.axis==='y';
    const row=element('div',null,'bench-adjust');
    const label=element('label',name);
    const slider=element('input');
    slider.id=`bench-adjust-${i}`;
    label.htmlFor=slider.id;
    slider.type='range';
    slider.min=min;
    slider.max=max;
    slider.step=step;
    slider.addEventListener('input',()=>world.adjustPart(index,i,vertical?max-Number(slider.value):Number(slider.value)));
    const smaller=button(vertical?'↓':'−',()=>world.adjustPart(index,i,bench.data.slots[piece.value]+(vertical?5:-1)));
    const larger=button(vertical?'↑':'+',()=>world.adjustPart(index,i,bench.data.slots[piece.value]+(vertical?-5:1)));
    smaller.setAttribute('aria-label',name+(vertical?' 降低':' 減少角度'));
    larger.setAttribute('aria-label',name+(vertical?' 升高':' 增加角度'));
    row.append(label,smaller,slider,larger);
    tools.append(row);
    return ()=>{
      const value=bench.data.slots[piece.value];
      slider.value=vertical?max-value:value;
      smaller.disabled=vertical?value>=max:value<=min;
      larger.disabled=vertical?value<=min:value>=max;
    };
  });
  tools.classList.toggle('bench-tools-options',Boolean(bench.well));
  function notify(text,kind=''){
    feedback.className='feedback '+kind;
    if(feedback.textContent!==text)feedback.textContent=text;
    feedback.hidden=!text;
  }
  session.onAudioError=()=>notify('這段聲音播放失敗，請再試一次。','bad');
  const hint=button('給我一點提示',()=>{
    if(run){run.attempt.hints++;persist();}
    showExpression('thinking');
    const mirrorHint=mirrorPhase==='predict'?'先找出光源和光打到鏡面的位置。'
      :mirrorPhase==='explain'?'回想轉鏡面前後，光源、鏡面和牆上感應點，哪一個被你轉動了？'
      :episode.nudge;
    notify(mediumLab&&bench.data.mode?lab.feedback(bench.data):mirrorHint);
  });
  const check=interactionButton('檢查機關',()=>{
    if(mirrorPhase==='predict'){
      if(mirrorSelection===null){notify('請先選一個預測，再點「確認預測」。','bad');return;}
      if(run){
        run.attempt.checks++;
        run.attempt.firstCorrect??=mirrorSelection===0;
      }
      if(run)persist();
      mirrorPhase='observe';
      session.mechanismLocked=false;
      mirrorChoices.hidden=true;
      tools.hidden=false;
      check.lastChild.textContent='確認觀察';
      updateObjective();
      showExpression('discovery');
      notify('已記下預測。試著轉動鏡面，比較黃線和藍線，再讓牆上的感應點亮起。');
      return;
    }
    if(mirrorPhase==='observe'){
      if(run)run.attempt.checks++;
      if(run)persist();
      if(!lab.result.test(bench.data)){
        playTone(retryChime,{feedback:true});
        notify('感應點還沒亮。請繼續轉動鏡面，追蹤藍色光線落在牆上的位置。','bad');
        return;
      }
      mirrorPhase='explain';
      session.mechanismLocked=true;
      tools.hidden=true;
      check.lastChild.textContent='確認解釋';
      updateObjective();
      showMirrorChoices([
        '牆上的感應點吸引光線，讓藍線往感應點的方向轉。',
        '黃線方向不變。鏡面轉動，讓藍線反射到新的方向。',
        '黃線先跟著鏡面轉向，藍線再沿黃線的方向射出。',
        '鏡子本身會發出藍光，轉動鏡子就能照亮感應點。'
      ]);
      notify('感應點亮起了。選出能解釋剛才觀察的說法。','good');
      return;
    }
    if(mirrorPhase==='explain'&&mirrorSelection===null){
      notify('請先選出一個解釋，再點「確認解釋」。','bad');return;
    }
    const task=lab.tasks?.[taskIndex];
    const correct=mirrorPhase==='explain'?mirrorSelection===1:task?bench.data.mode===task[0]:lab.result.test(bench.data);
    if(run){
      run.attempt.checks++;
      run.attempt.firstCorrect??=correct;
    }
    if(run)persist();
    if(!correct){
      playTone(retryChime,{feedback:true,keepExperiment:Boolean(mediumLoop||phoneLoop||lab.audio?.[bench.data.mode]?.loop)});
      showExpression('puzzled');
      notify(mirrorPhase==='explain'?'再比對黃線和藍線。哪一段會隨鏡面轉動而改變方向？':'機關還沒完成。再比對剛才的觀察和找到的紀錄。','bad');
      return;
    }
    playTone(correctChime,{feedback:true});
    if(task&&taskIndex<lab.tasks.length-1){
      const previous=lab.feedback(bench.data);
      taskIndex++;
      bench.reset();
      updateObjective();
      syncBench();
      showExpression('discovery');
      notify(previous+' 可以試下一段了。','good');
      return;
    }
    const clearedAt=Date.now();
    session.finishedRoomMs=review?Math.max(0,clearedAt-session.reviewStartedAt):roomElapsed(index,clearedAt);
    if(!review&&index===state.done){
      state.roomTimes[index]=session.finishedRoomMs;
      delete state.roomStartedAt;
      if(run){
        const {checks,hints,firstCorrect}=run.attempt;
        submitRecord({
          id:`${run.runId}:${index+1}`,runId:run.runId,studentCode:run.studentCode,
          room:index+1,roomName:lab.name,cleared:true,firstCorrect,checks,hints,
          seconds:Math.floor(session.finishedRoomMs/1000),
          totalSeconds:Math.floor(totalElapsed(clearedAt)/1000)
        });
        delete run.attempt;
      }
      state.done++;persist();updateNotebook();
      playDoorSound();
    }
    session.complete=true;
    mirrorChoices.hidden=true;
    session.canWalkAway=true;
    if(mirrorLab)stageProgress.textContent='已完成 3／3 步';
    if(lab.tasks)stageProgress.textContent=`已完成 ${lab.tasks.length}／${lab.tasks.length} 段`;
    renderRoomTime();
    showExpression('happy');
    const clue=digits.find(([slot])=>slot===index);
    notify(`機關解開！${review?'':index===9?'通往升降井的門已開啟。':'下一間的門已開啟。'}${lab.result.label}${clue?' 取得出口密碼的一位數：'+clue[1]+'。':''}`,'good');
    storyNext.textContent=audioPreview?'可以重試，交替聽聽兩種答題音效和背景音。':
      episode.clear;
    storyNext.hidden=false;
    tools.hidden=true;
    const departure=session.fromReport?'返回成果':review?'走出這間密室':index===9?'走向升降井':'走向下一間';
    actions.replaceChildren(audioPreview?interactionButton('再試一次',()=>showLab(index),'primary'):
      interactionButton(departure,leaveActivity,'primary'));
    actions.firstChild.focus();
    if(clue&&!review)showDigit(clue[0],clue[1]);
  },'primary');
  function syncBench(){
    controls.forEach(sync=>sync());
    if(mediumLab){
      const {mode,transmission}=bench.data;
      const label=lab.choice.options[mode]?.label;
      const observation=mode==='vacuum'?'發聲端振動，聆聽端未收到波形。'
        :transmission>=1?'波形已抵達聆聽端。':'波形向聆聽端移動中。';
      cameraCanvas.setAttribute('aria-description',label?`牆上觀測屏。已放入${label}。${observation}`:'牆上觀測屏等待測試樣本。');
    }
    else if(lab.choice?.kind==='mirrors')cameraCanvas.setAttribute('aria-description','觀察兩面鏡子裡的寶石影像。');
    else if(lab.draw)cameraCanvas.setAttribute('aria-description',
      bench.data.mode?lab.feedback(bench.data):'牆上觀測屏等待操作。');
  }
  session.onChange=sound=>{
    syncBench();
    if(index===0&&!sound&&feedback.classList.contains('bad'))return;
    showExpression(sound||lab.result.test(bench.data)?'discovery':'thinking');
    if(mediumLab){
      if(sound){
        notify('');
        if(mediumLoop){
          const rate=mediumPlaybackRates[bench.data.mode];
          playExperimentTone({...mediumLoop,volume:rate===undefined?0:mediumLoop.volume,rate});
        }else stopTone();
      }
      return;
    }
    notify(lab.draw?'':lab.feedback(bench.data));
    if(sound){
      const tone=lab.audio?.[bench.data.mode]??(phoneLoop?{...phoneLoop,volume:0}:null);
      playExperimentTone(tone);
    }
  };
  session.observeTransmission=arrived=>{
    syncBench();
    if(arrived&&!mediumLoop)playExperimentTone(lab.audio?.[bench.data.mode]);
  };
  actions.append(hint,check);
  if(state.clues.includes(index))actions.append(button('重讀線索',()=>readClue(index)));
  const storyNext=element('p',null,'room-story-next');
  storyNext.hidden=true;
  const objective=element('div',null,'room-objective');
  const goal=element('p');
  const heading=element('h3','解謎任務');
  const stageProgress=element('span',null,'task-progress');
  if(lab.tasks||mirrorLab){
    stageProgress.setAttribute('aria-live','polite');
    heading.append(stageProgress);
  }
  objective.append(heading,goal);
  function updateObjective(){
    if(lab.tasks)stageProgress.textContent=`第 ${taskIndex+1} 段／共 ${lab.tasks.length} 段`;
    if(mirrorPhase)stageProgress.textContent={predict:'1／3 預測',observe:'2／3 觀察',explain:'3／3 解釋'}[mirrorPhase];
    if(mirrorPhase==='predict')goal.textContent=episode.predict;
    else if(mirrorPhase==='explain')goal.textContent=episode.explain;
    else goal.textContent=lab.tasks?.[taskIndex][1]??episode.goal;
  }
  function showMirrorChoices(labels){
    mirrorSelection=null;
    mirrorChoices.replaceChildren(...labels.map((label,choice)=>{
      const option=button(label,()=>{
        mirrorSelection=choice;
        for(const item of mirrorChoices.children)item.setAttribute('aria-pressed',String(item===option));
        notify(mirrorPhase==='predict'?'已選擇。請確認預測。':'已選擇。請確認解釋。');
      },'option');
      option.setAttribute('aria-pressed','false');
      return option;
    }));
    mirrorChoices.hidden=false;
  }
  updateObjective();
  board.append(objective);
  if(mediumLoop)board.append(element('p','歌曲快慢是遊戲示意。','listening-song'));
  if(lab.music)board.append(element('p',`試聽曲目《${lab.music}》`,'listening-song'));
  if(lab.recordingNote)board.append(element('p',lab.recordingNote,'listening-song'));
  if(index===6){
    const legend=element('p',null,'ray-key');
    legend.append(element('span','黃線：入射光'),element('span','藍線：反射光'));
    board.append(legend);
    showMirrorChoices(['只有藍色反射光','只有黃色入射光','兩段光都會改變','兩段光都維持原方向']);
    check.lastChild.textContent='確認預測';
    notify('先看黃色與藍色的光從哪裡出發，再選一個預測。');
    board.append(mirrorChoices);
  }
  board.append(tools,actions);
  board.append(feedback,storyNext);
  syncBench();
  if(index===0)playExperimentTone(lab.audio[bench.data.mode]);
}

function showDigit(slot,digit){
  const complete=state.done===10;
  const position=digits.findIndex(([room])=>room===slot)+1;
  $('digit-title').textContent=complete?'集齊四位出口密碼':'取得一位出口密碼';
  $('digit-number').textContent=complete?code.split('').join(' '):digit;
  $('digit-note').textContent=(complete?'四位數字已記入工坊筆記。':'第 '+position+' 位數字已記入工坊筆記。')+' 按 E 繼續探索。';
  $('digit-overlay').hidden=false;
  $('digit-ok').focus();
}
function closeDigit(){
  $('digit-overlay').hidden=true;
  board.querySelector('.actions button')?.focus();
}
$('digit-ok').onclick=closeActivity;

function showReport(retried=false){
  void prepareFireworks();
  if(session)closeActivity();
  openActivity('成功逃出寶石工坊','任務完成');
  session.canWalkAway=true;
  showExpression('happy');
  if(state.assessments?.post?.submitted){
    const nextStep=element('section',null,'report-next-step');
    nextStep.append(element('h3','下一步｜填寫問卷'),
      element('p','點遊戲畫面中央的橘色按鈕。問卷會先填好這一輪的學生代碼，請確認後再作答。'));
    board.append(nextStep);
  }
  board.append(element('div','10 / 10','report-count'),element('p','琥珀拼起四塊銅片的數字，成功打開升降門，帶著整本觀察紀錄回到地面。'));
  if(state.gameStartedAt!==undefined||Object.keys(state.roomTimes).length){
    const label=state.gameStartedAt!==undefined?'總用時 ':'總解謎用時 ';
    board.append(element('p',label+formatTime(Math.floor(totalElapsed()/1000)),'report-time'));
  }
  if(state.assessments?.post?.submitted){
    const preAnswers=state.assessments.pre.answers, postAnswers=state.assessments.post.answers;
    const pre=assessmentScore('pre',preAnswers), post=assessmentScore('post',postAnswers);
    board.append(element('p',`前測 ${pre}／${preAnswers.length}　後測 ${post}／${postAnswers.length}`,'report-time'));
  }
  const feedback=element('p','聲音來自振動，可以透過空氣、水或固體傳播。光會直線前進，碰到鏡面會反射。','feedback good');
  const actions=element('div',null,'actions');
  if(retried){
    const status=element('p','密碼正確，練習完成。','feedback good');
    status.setAttribute('role','status');
    board.append(status);
  }
  actions.append(interactionButton('繼續探索',closeActivity),button('重看煙火',()=>{
    closeActivity();
    world.resumeOutside();onPosition(world.position);
    celebrateEscape();
  }),button('重走戶外出口',()=>{
    replayingExit=true;
    closeActivity();world.resume(labs.length);onPosition(world.position);
  }),button('重玩十關',()=>{
    closeActivity();resetDialog.showModal();setMotion();
  }),button('再試四格密碼鎖',()=>showExit(true)));
  const reviewPicker=element('div',null,'report-review');
  const reviewLabel=element('label','複習已破關關卡');
  reviewLabel.htmlFor='review-level';
  const select=element('select');
  select.id='review-level';
  select.append(new Option('選擇關卡…',''));
  labs.slice(0,state.done).forEach((lab,index)=>{
    select.append(new Option(`${String(index+1).padStart(2,'0')}  ${lab.name}`,String(index)));
  });
  select.addEventListener('change',()=>{
    if(select.value!=='')reviewRoom(Number(select.value),true);
  });
  reviewPicker.append(reviewLabel,select);
  board.append(feedback,actions,reviewPicker);
  if(surveyReminder&&!surveyReminder.hidden)surveyReminder.focus({preventScroll:true});
}
const exitInput=$('exit-code'), exitFeedback=$('exit-feedback');
const codeCells=Array.from($('code-cells').children);
function renderExitCode(){
  const entered=exitInput.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,4);
  if(exitInput.value!==entered)exitInput.value=entered;
  codeCells.forEach((cell,i)=>{
    cell.textContent=entered[i]??'';
    cell.classList.toggle('next-digit',i===Math.min(entered.length,3));
  });
}
exitInput.addEventListener('input',()=>{
  exitFeedback.textContent='';
  exitFeedback.classList.remove('good');
  exitInput.removeAttribute('aria-invalid');
  renderExitCode();
});
function leaveExit(){
  if(session?.practice&&state.escaped)showReport();
  else closeActivity();
}
$('close-exit').onclick=leaveExit;
$('practice-lock').onclick=()=>showExit(true);
$('exit-form').addEventListener('submit',e=>{
  e.preventDefault();
  if(!session?.exit||(!session.practice&&state.done!==10))return;
  const targetCode=session.practice&&!state.escaped?practiceCode:code;
  if(exitInput.value===targetCode){
    if(session.practice){
      if(state.escaped)showReport(true);
      else{
        exitFeedback.textContent='密碼正確，練習完成。';
        exitFeedback.classList.add('good');
      }
      return;
    }
    state.exitUnlocked=true;persist();updateNotebook();
    playDoorSound();
    closeActivity();onPosition(world.position);
    return;
  }
  exitFeedback.classList.remove('good');
  exitFeedback.textContent=exitInput.value.length<4?'請填滿四格數字。':'密碼不符。請依照工坊筆記的順序再試一次。';
  exitInput.setAttribute('aria-invalid','true');
  exitInput.focus();
  if(exitInput.value.length===4){
    playTone(retryChime,{feedback:true});
    exitInput.select();
  }
});
function showExit(practice=false){
  if(!world)return;
  if(practice)startBackground();
  if(practice&&state.escaped&&!playing){
    world.resume(state.done);
    playing=true;intro.hidden=true;
    onPosition(world.position);
  }
  if(state.escaped&&!practice){showReport();return;}
  if(session)closeActivity();
  clearMoves();
  session={index:null,exit:true,practice,interactionButton:$('unlock-exit')};
  $('exit-context').textContent=practice?'密碼鎖練習':'升降井';
  $('close-exit').textContent=practice&&state.escaped?'返回成果':'返回工坊';
  $('exit-instructions').textContent=practice&&!state.escaped
    ?'輸入練習密碼 '+practiceCode+'，按 E 或 Enter 解鎖。'
    :'依序輸入工坊筆記裡的四個數字，按 E 或 Enter 解鎖。';
  $('exit-overlay').hidden=false;
  $('walk-controls').hidden=true;
  exitInput.value='';
  exitInput.removeAttribute('aria-invalid');
  exitFeedback.textContent='';
  exitFeedback.classList.remove('good');
  renderExitCode();
  setMotion();
  exitInput.focus({preventScroll:true});
}
function use(){
  if(!world||!fieldIsOpen())return;
  const target=atTarget(world.position);
  if(target===null)return;
  if(target===10)showExit();
  else if(target===state.done&&!state.clues.includes(target))readClue(target);
  else showLab(target);
}
fieldAction.onclick=use;
function freshAssessmentRun(){
  return !audioPreview&&(Boolean(state.assessments)||(!state.done&&!state.clues.length&&!Object.keys(state.roomTimes).length));
}
function guideRequired(){
  return Boolean($('guide-required')&&!pretestPreview&&freshAssessmentRun()&&!state.assessments?.pre?.submitted&&!state.guideCompleted);
}
function syncGuideGate(){
  const locked=guideRequired();
  const note=$('guide-required');
  if(note)note.hidden=!locked;
  studentCode.disabled=locked;
  startButton.disabled=!world||locked;
}
function assessmentPending(phase){
  return Boolean(state.assessments&&!state.assessments[phase]?.submitted);
}
function showAssessment(phase){
  if(phase==='post')void prepareFireworks();
  clearMoves();
  assessmentPhase=phase;
  const count=state.assessments.pre?.answers.length??assessments[phase].length;
  const quiz=state.assessments[phase]??={index:0,answers:Array(count).fill(''),submitted:false};
  $('assessment-title').textContent=pretestPreview?'遊戲前測試做':phase==='pre'?'遊戲前測':'戶外通關後測';
  persist();
  renderAssessment(quiz);
  if(!assessmentDialog.open)assessmentDialog.showModal();
  focusAssessmentAnswer();
  setMotion();
}
function renderAssessment(quiz){
  const [title,prompt,options]=assessments[assessmentPhase][quiz.index];
  const count=quiz.answers.length;
  $('assessment-progress').textContent=`第 ${quiz.index+1}／${count} 題`;
  $('assessment-back').disabled=quiz.index===0;
  $('assessment-next-label').textContent=quiz.index===count-1?'交卷':'下一題';
  assessmentNext.disabled=!isAssessmentAnswer(quiz.answers[quiz.index]);
  assessmentStatus.textContent=assessmentNext.disabled?'請先選一個答案。':'';
  assessmentQuestion.replaceChildren(element('legend',title+'　'+prompt));
  options.forEach((option,index)=>{
    const value='ABCD'[index];
    const label=element('label');
    const radio=element('input');
    radio.type='radio';radio.name='answer';radio.value=value;
    radio.checked=quiz.answers[quiz.index]===value;
    radio.addEventListener('change',()=>{
      quiz.answers[quiz.index]=value;
      assessmentNext.disabled=false;
      assessmentStatus.textContent='';
      persist();
    });
    label.append(radio,element('span',value+'. '+option));
    assessmentQuestion.append(label);
  });
}
function focusAssessmentAnswer(){
  const answer=assessmentQuestion.querySelector('input:checked')??assessmentQuestion.querySelector('input');
  answer?.focus({preventScroll:true});
}
assessmentDialog.addEventListener('keydown',event=>{
  const onAnswer=assessmentQuestion.contains(event.target);
  const spaceAfterSelection=event.code==='Space'&&onAnswer&&event.target.matches('input[type="radio"]:checked');
  const nextKey=event.code==='KeyE'||(event.key==='Enter'&&onAnswer)||spaceAfterSelection;
  if(!nextKey||event.isComposing||event.metaKey||event.ctrlKey||event.altKey)return;
  event.preventDefault();
  if(!event.repeat&&!assessmentNext.disabled)assessmentForm.requestSubmit();
});
$('assessment-back').onclick=()=>{
  const quiz=state.assessments[assessmentPhase];
  quiz.index--;
  persist();renderAssessment(quiz);
  focusAssessmentAnswer();
};
assessmentForm.onsubmit=e=>{
  e.preventDefault();
  const phase=assessmentPhase;
  if(!phase)return;
  const quiz=state.assessments[phase];
  if(pretestPreview&&quiz.submitted){
    state.assessments={};
    showAssessment('pre');
    return;
  }
  if(!isAssessmentAnswer(quiz.answers[quiz.index]))return;
  if(quiz.index<quiz.answers.length-1){
    quiz.index++;
    persist();renderAssessment(quiz);
    focusAssessmentAnswer();
    return;
  }
  const missing=quiz.answers.findIndex(answer=>!isAssessmentAnswer(answer));
  if(missing!==-1){
    quiz.index=missing;
    persist();
    renderAssessment(quiz);
    focusAssessmentAnswer();
    return;
  }
  if(pretestPreview){
    quiz.submitted=true;
    assessmentQuestion.replaceChildren(element('legend','八題試做完成'));
    assessmentStatus.textContent=`本次試做 ${assessmentScore(phase,quiz.answers)}／${quiz.answers.length} 分。這筆結果留在試做畫面。`;
    $('assessment-back').disabled=true;
    $('assessment-next-label').textContent='再試一次';
    return;
  }
  const {runId,studentCode}=state.classRun;
  submitRecord({type:'assessment',id:`${runId}:${phase}`,runId,studentCode,phase,answers:quiz.answers.slice()});
  quiz.submitted=true;
  if(phase==='post')finishGameClock();
  persist();updateNotebook();
  renderRoomTime();
  assessmentPhase=null;assessmentDialog.close();
  if(phase==='pre')enterGame();
  else celebrateEscape();
};
assessmentDialog.addEventListener('cancel',event=>{
  if(pretestPreview||assessmentPhase==='post')event.preventDefault();
  else assessmentPhase=null;
});
studentCode.value='';
studentCode.addEventListener('input',()=>{
  studentCode.value=studentCode.value.normalize('NFKC').replace(/[^0-9]/g,'');
  studentCode.setCustomValidity('');
  const validCode=studentCode.validity.valid?studentCode.value:'';
  if(validCode!==draftCode){
    draftCode=validCode;
    draftStartedAt=draftCode?Date.now():undefined;
    syncStudentCode();
    renderRoomTime();
  }
});
studentCode.addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.isComposing||event.metaKey||event.ctrlKey||event.altKey)return;
  event.preventDefault();
  if(!event.repeat)startButton.click();
});
startButton.onclick=()=>{
  if(!world||intro.hidden||guideRequired())return;
  if(!studentCode.checkValidity()){
    studentCode.setCustomValidity('請輸入老師分配的五位數代碼。例如四年甲班 1 號填 40101。');
    studentCode.reportValidity();
    return;
  }
  const entered=studentCode.value;
  if(state.classRun?.studentCode!==entered){
    const watched=state.guideCompleted;
    state=restorePlayer(entered)??emptyState();
    if(watched)state.guideCompleted=true;
    state.classRun??={studentCode:entered,runId:crypto.randomUUID()};
    updateNotebook();
    persist();
  }
  startGameClock();
  startBackground();
  if(freshAssessmentRun()&&!state.assessments)state.assessments={};
  if(assessmentPending('pre'))showAssessment('pre');
  else enterGame();
};
function enterGame(){
  $('student-records').hidden=true;
  if(state.escaped)world.resumeOutside();
  else world.resume(state.done);
  playing=true;intro.hidden=true;
  renderRoomTime();
  showExpression('focused');
  setMotion();onPosition(world.position);cameraCanvas.focus();
  if(state.escaped){
    if(assessmentPending('post'))showAssessment('post');
    else showReport();
  }
  else playTone(entryChime);
  requestAnimationFrame(()=>{
    if(!playing||assessmentDialog.open||!renderRecovery.hidden)return;
    try{world.refreshView();}
    catch(error){console.error(error);setRenderRecovery(true);}
  });
}
function setRenderRecovery(interrupted){
  renderRecovery.hidden=!interrupted;
  clearMoves();
  setMotion();
  if(!interrupted&&playing&&!session&&!assessmentDialog.open)cameraCanvas.focus({preventScroll:true});
}
$('reload-3d').onclick=()=>location.reload();
$('reset').onclick=()=>{
  if(audioPreview){if(world)openAudioPreview();return;}
  closeActivity();
  clearMoves();
  resetDialog.showModal();setMotion();
};
$('cancel-reset').onclick=()=>resetDialog.close();
resetDialog.addEventListener('keydown',event=>{
  if(event.code!=='KeyE'||event.isComposing||event.metaKey||event.ctrlKey||event.altKey)return;
  event.preventDefault();
  if(!event.repeat)$('confirm-reset').click();
});
$('confirm-reset').onclick=()=>{
  stopFireworks();
  doorSound?.stop();
  replayingExit=false;
  clearMoves();
  const activeCode=state.classRun?.studentCode;
  try{
    if(activeCode){
      localStorage.removeItem(progressKey(activeCode));
      if(legacyProgress?.classRun?.studentCode===activeCode){
        localStorage.removeItem(keyName);
        legacyProgress=null;
      }
    }
    localStorage.removeItem(tutorialKey);
  }catch{}
  state=emptyState();
  draftCode='';draftStartedAt=undefined;
  studentCode.value='';
  studentCode.setCustomValidity('');
  playing=false;intro.hidden=false;$('student-records').hidden=false;setMotion();
  renderRoomTime();
  persist();world?.reset();
  updateNotebook();resetDialog.close();
  if(world)onPosition(world.position);
};
document.addEventListener('keydown',e=>{
  if(assessmentDialog.open||clueDialog.open||$('intro-guide')?.open||$('audio-room-dialog').open||e.defaultPrevented)return;
  if(e.target===volumeInput)return;
  if(e.code==='Escape'&&session&&!resetDialog.open){
    e.preventDefault();
    if(!$('digit-overlay').hidden)closeDigit();
    else if(session.exit)leaveExit();
    else leaveActivity();
    return;
  }
  if(resetDialog.open||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
  if(!playing&&!intro.hidden){
    if(e.defaultPrevented||e.repeat||startButton.disabled||!renderRecovery.hidden)return;
    if(e.target.closest?.('input, textarea, select, [contenteditable]'))return;
    const usesNativeEnter=e.target.closest?.('button, a[href], summary');
    if(e.code==='KeyE'||(e.key==='Enter'&&!usesNativeEnter)){
      e.preventDefault();
      startButton.click();
    }
    return;
  }
  if(e.code==='KeyE'&&!e.repeat){
    if(session?.interactionButton){e.preventDefault();session.interactionButton.click();}
    else if(playing&&!session){e.preventDefault();use();}
    return;
  }
  if(!playing)return;
  if(session?.canWalkAway&&controls[e.code]&&!e.repeat)closeActivity();
  if(session)return;
  if(controls[e.code]){
    if(!e.repeat)markActivity();
    e.preventDefault();held.add(e.code);
  }
});
document.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',clearMoves);
function releaseStick(){
  const pointer=stickPointer;
  stickPointer=undefined;
  if(pointer!==undefined&&stick.hasPointerCapture(pointer))stick.releasePointerCapture(pointer);
  stickDirection.forward=0;stickDirection.strafe=0;
  stick.style.removeProperty('--stick-x');stick.style.removeProperty('--stick-y');
}
function steerStick(event){
  const {left,top,width,height}=stick.getBoundingClientRect();
  const x=event.clientX-left-width/2,y=event.clientY-top-height/2;
  const magnitude=Math.hypot(x,y), radius=width*.28;
  const distance=Math.min(magnitude,radius);
  const ratio=magnitude?distance/magnitude:0;
  stick.style.setProperty('--stick-x',x*ratio+'px');
  stick.style.setProperty('--stick-y',y*ratio+'px');
  const strength=Math.max(0,(distance/radius-.16)/.84);
  stickDirection.strafe=magnitude?x/magnitude*strength:0;
  stickDirection.forward=magnitude?-y/magnitude*strength:0;
}
stick.addEventListener('pointerdown',event=>{
  if(stick.hidden||stickPointer!==undefined||event.button!==0)return;
  event.preventDefault();
  stickPointer=event.pointerId;
  stick.setPointerCapture(event.pointerId);
  steerStick(event);
});
stick.addEventListener('pointermove',event=>{
  if(stickPointer===event.pointerId)steerStick(event);
});
for(const name of ['pointerup','pointercancel','lostpointercapture']){
  stick.addEventListener(name,event=>{if(stickPointer===event.pointerId)releaseStick();});
}
cameraCanvas.addEventListener('pointerdown',e=>{
  if(!playing||resetDialog.open||portraitPointer||draggingPart||e.button!==0)return;
  if(session){
    if(session.index!==null&&!session.complete&&!session.mechanismLocked&&world.beginPart(e.clientX,e.clientY)){
      draggingPart=true;
      portraitPointer={id:e.pointerId};
      cameraCanvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
    return;
  }
  cameraCanvas.setPointerCapture(e.pointerId);
  portraitPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
});
cameraCanvas.addEventListener('pointermove',e=>{
  if(!playing||resetDialog.open)return;
  if(portraitPointer?.id!==e.pointerId)return;
  if(session){
    if(draggingPart)markActivity();
    if(session.index!==null&&!session.complete&&!session.mechanismLocked)world.movePart(e.clientX,e.clientY);
    return;
  }
  markActivity();
  world.look(e.clientX-portraitPointer.x,e.clientY-portraitPointer.y);
  portraitPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
});
for(const name of ['pointerup','pointercancel','lostpointercapture']){
  cameraCanvas.addEventListener(name,e=>{
    if(portraitPointer?.id!==e.pointerId)return;
    if(draggingPart)world.endPart(e.clientX,e.clientY,name!=='pointerup');
    draggingPart=false;
    portraitPointer=undefined;
  });
}
function openAudioPreview(index=audioPreviewRoom){
  if(session)closeActivity();
  audioPreviewRoom=index;
  playing=true;
  intro.hidden=true;
  $('reset').textContent='重試本關';
  world.visitRoom(index);
  onPosition(world.position);
  showLab(index);
}
function setupAudioRoomPicker(){
  const opener=$('audio-room-picker'), dialog=$('audio-room-dialog');
  const options=$('audio-room-options');
  const choices=audioPreviewRooms.map(index=>button(
    `第 ${index+1} 關｜${labs[index].music}`,()=>{
      dialog.close();
      openAudioPreview(index);
      opener.focus({preventScroll:true});
    }
  ));
  options.replaceChildren(...choices);
  opener.onclick=()=>{
    clearMoves();
    const selected=audioPreviewRooms.indexOf(audioPreviewRoom);
    choices.forEach((choice,index)=>{
      choice.classList.toggle('primary',index===selected);
      if(index===selected)choice.setAttribute('aria-current','true');
      else choice.removeAttribute('aria-current');
    });
    dialog.showModal();
    choices[selected].focus({preventScroll:true});
  };
  opener.hidden=false;
}
updateNotebook();
if(pretestPreview){
  state.assessments={};
  showAssessment('pre');
}
try{
  world=createWorld(cameraCanvas,$('markers'),labs,{
    moves:()=>{
      const keys=new Set([...held].map(key=>controls[key]));
      return {
        forward:Number(keys.has('forward'))-Number(keys.has('back'))+stickDirection.forward,
        strafe:Number(keys.has('right'))-Number(keys.has('left'))+stickDirection.strafe
      };
    },
    position:onPosition,
    renderConnection:available=>setRenderRecovery(!available),
    mechanism(index,sound){if(session?.index===index&&!session.complete)session.onChange(sound);},
    transmission(index,arrived){if(session?.index===index&&!session.complete)session.observeTransmission(arrived);}
  });
  updateNotebook();
  $('practice-lock').disabled=false;
  if(audioPreview&&!pretestPreview){
    setupAudioRoomPicker();
    openAudioPreview();
    const activation=new AbortController();
    const playPreviewBackground=()=>{
      activation.abort();
      startBackground();
    };
    for(const event of ['click','keydown']){
      document.addEventListener(event,playPreviewBackground,{capture:true,signal:activation.signal});
    }
  }
}catch(e){
  console.error(e);
  $('start-label').textContent='工坊載入失敗';
  $('boot-status').textContent='請重新整理，或使用支援 WebGL 的瀏覽器。';
}
