import { curriculum } from './curriculum.mjs?v=stone-evidence';

// 約 20 °C 的空氣、淡水，以及沿木紋傳播的木材例值（公尺／秒）。
export const soundSpeeds={air:343,water:1480,wood:3800};
export function transmissionSeconds(medium){
  return Object.hasOwn(soundSpeeds,medium)?3.8*soundSpeeds.air/soundSpeeds[medium]:Infinity;
}

const ink='#f4fbfa', dim='#c1d6da', border='#58717c';
const W=620,H=170;
export const mirrorLayout={
  source:{x:-.90,z:-1.99},
  mirror:{x:0,z:-2.25},
  target:{x:1.44,z:-1.834,radius:.12}
};
export function reflectedDirection(angle){
  const {source,mirror}=mirrorLayout;
  const dx=mirror.x-source.x,dz=mirror.z-source.z;
  const length=Math.hypot(dx,dz);
  const x=dx/length,z=dz/length;
  const radians=angle*Math.PI/180;
  const nx=Math.sin(radians),nz=Math.cos(radians);
  const dot=x*nx+z*nz;
  return {x:x-2*dot*nx,z:z-2*dot*nz};
}
export function mirrorHitsTarget(angle){
  const {mirror,target}=mirrorLayout;
  const ray=reflectedDirection(angle);
  const distance=(target.x-mirror.x)/ray.x;
  return distance>0&&Math.abs(mirror.z+ray.z*distance-target.z)<=target.radius;
}
const outcome=(label,test)=>({label,test});
const recording=(file,seconds,volume=.52)=>({recording:'./media/recordings/'+file,seconds,volume});
export const rubberSeconds=1.55;
const birthdaySong=[
  [67,.75],[67,.25],[69,1],[67,1],[72,1],[71,2],
  [67,.75],[67,.25],[69,1],[67,1],[74,1],[72,2]
];
const newYearSong=[[57,.5],[69,1],[67,1],[69,1],[67,.5],[64,1.5]];
export const rubberTools={
  '發聲':['撥片',22,.13], '輕撥':['軟撥片',10,.07],
  '減振':['減振墊',5,.035], '靜止':['止振夾',0,0]
};
export const drumTools={
  '輕':['輕敲槌',8,.057], '重':['重敲槌',29,.185],
  '微':['微敲槌',4,.028], '中':['中敲槌',17,.105]
};
const littleStar=[
  [60,1],[60,1],[67,1],[67,1],[69,1],[69,1],[67,2],
  [65,1],[65,1],[64,1],[64,1],[62,1],[62,1],[60,2]
];
function clip(score,secondsPerBeat,volume,transpose=0){
  return {sequence:score.map(([midi,beats])=>{
    const duration=beats*secondsPerBeat;
    const frequency=midi?440*2**((midi+transpose-69)/12):0;
    return [frequency,volume,duration*.91,duration*.09];
  })};
}
const soundExamples={
  animal:{
    cricket:recording('cricket.ogg',7),
    cicada:recording('cicada.ogg',7),
    frog:recording('frog.ogg',7),
    bird:recording('tit.ogg',7)
  },
  medium:{air:clip(birthdaySong,.34,.12),wood:clip(birthdaySong,.34,.12),water:clip(birthdaySong,.34,.12)},
  signal:{
    alarm:{waveform:'square',sequence:[
      [960,.11,.14,.065],[730,.10,.18,.24],
      [960,.11,.14,.065],[730,.10,.18,.24],
      [960,.11,.14,.065],[730,.10,.18]
    ]},
    music:clip(newYearSong,60/132,.12)
  },
  phone:{taut:[448,.12,.48],loose:[448,.025,.32],held:[448,.018,.28]}
};
function appliedLab(spec){
  const {name,group,concept,options,answer,conclusion,kind,tasks}=spec;
  return {
    name,group,concept,choice:spec,tasks,
    initial:{mode:'',seen:[]},
    feedback:s=>options[s.mode]?.message??'把一個零件拖進測試座。',
    recordingNote:kind==='animal'?'拖入樣本可聽現場錄音片段。':'',
    result:outcome(conclusion,s=>tasks?Boolean(s.mode):s.mode===answer),
    audio:soundExamples[kind],
    draw:s=>({kind,mode:s.mode,option:options[s.mode],seen:s.seen,transmission:s.transmission})
  };
}

export const labs=[
  {
    name:'橡皮筋的祕密', group:'聲音', concept:'物體振動會發聲',
    instruction:'選出能讓橡皮筋停止振動的零件。',
    hint:'注意波形、橡皮筋和「發聲」指示是否一起改變。',
    initial:{mode:'靜止',seen:[],vibration:0},
    feedback:s=>s.mode==='靜止'?'橡皮筋停止振動，聲音也停止。':s.vibration>0?'橡皮筋振動時發出聲音。':'這次撥動的振動已逐漸停止。',
    result:outcome('振動產生聲音。',s=>s.mode==='靜止'&&s.seen.includes('靜止')),
    recordingNote:'撥動時播放橡皮筋實錄。',
    audio:Object.fromEntries(Object.entries(rubberTools).map(([id,[,,volume]])=>[id,volume?recording('rubber.mp3',rubberSeconds,volume*5):null])),
    draw:s=>({kind:'wave',equipment:'rubber',a:s.vibration,count:5,label:s.vibration?'振動中':'目前靜止'})
  },
  {
    name:'鼓面的大小聲', group:'聲音', concept:'振動幅度越大，聲音越大',
    instruction:'用能產生最大振幅的鼓槌敲鼓。',
    hint:'線條上下起伏越大，表示鼓面振動得越大。',
    initial:{mode:'',seen:[]},
    feedback:s=>drumTools[s.mode]?`${drumTools[s.mode][0]}已試敲。比較線條的上下起伏，以及聽到的鼓聲大小。`:'等候敲擊。',
    result:outcome('敲得越用力，鼓面的振動幅度越大，聲音也越大。',s=>s.mode==='重'),
    music:'小星星',
    audio:Object.fromEntries(Object.entries(drumTools).map(([id,[,,volume]])=>[id,clip(littleStar,.26,volume)])),
    draw:s=>({kind:'wave',equipment:'drum',a:drumTools[s.mode]?.[1]??0,count:4,label:drumTools[s.mode]?.[0]??'等候敲擊'})
  },
  appliedLab(curriculum[2]),
  appliedLab(curriculum[3]),
  appliedLab(curriculum[4]),
  {
    name:'小孔排成一線', group:'光線', concept:'光沿直線前進',
    instruction:'移動三張紙板的小孔。讓光線穿過所有小孔，照到白屏。',
    hint:'上下拖動孔板，讓三個小孔和光源都在同一高度。',
    initial:{slots:[17,80,32]},
    sliders:[['紙板一',0,100,1],['紙板二',0,100,1],['紙板三',0,100,1]],
    feedback:s=>s.slots.every(v=>Math.abs(v-50)<=5)?'光穿過三個孔，白屏亮了。':'光被其中一張紙板擋住，白屏的對應位置出現影子。',
    result:outcome('光沿直線前進。光被紙板擋住時，紙板的另一側形成影子。',s=>s.slots.every(v=>Math.abs(v-50)<=5)),
  },
  {
    name:'鏡面反射', group:'光線', concept:'鏡面會改變光的行進方向',
    instruction:'轉動鏡面，讓藍色反射光照到牆上的圓形感應點。',
    hint:'看兩段光在鏡面上相接的位置。轉動鏡子時，哪一段改變方向？',
    initial:{slots:[-12]},
    sliders:[['鏡面角度',-14,12,1,'°']],
    feedback:s=>mirrorHitsTarget(s.slots[0])?'牆上感應點亮起了。按「檢查機關」。':'沿著藍色反射光看它落在哪裡。轉動鏡面，讓藍線照到牆上的圓形感應點。',
    result:outcome('光碰到鏡面後反射回原來的空間。轉動鏡面，反射光的方向也會改變。',s=>mirrorHitsTarget(s.slots[0])),
  },
  appliedLab(curriculum[7]),
  appliedLab(curriculum[8]),
  appliedLab(curriculum[9])
];

function line(ctx, points, stroke=ink, width=2){
  ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
}
function rect(ctx,x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
function dot(ctx,x,y,r,fill){
  ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function text(ctx,value,x,y,color=ink,size=30){
  ctx.font=`700 ${size}px "PingFang TC","Microsoft JhengHei",sans-serif`;
  ctx.fillStyle=color;ctx.fillText(value,x,y);
}
function pulse(ctx,x,y,count,a,width,color){
  line(ctx,[[x,y],[x+width,y]],border,1.5);
  const samples=240;
  line(ctx,Array.from({length:samples+1},(_,i)=>[
    x+i*width/samples,y+Math.sin(i/samples*Math.PI*2*count)*a
  ]),color,4.2);
}
function grid(ctx){
  rect(ctx,0,0,W,H,'#101c25');
  for(let x=22;x<W;x+=30)for(let y=16;y<H;y+=22)dot(ctx,x,y,1,'#3b515d');
}
function ellipse(ctx,x,y,rx,ry,color,angle=0){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  ctx.fill();
}

function drawAnimalMotion(ctx,mode,phase){
  const motion=(1+Math.sin(phase*Math.PI*8))/2;
  const active='#8be6d1', body='#536d72', wing='#718c91';
  if(mode==='cricket'||mode==='cicada'){
    const cricket=mode==='cricket';
    ellipse(ctx,459,100,27,cricket?44:40+motion*9,cricket?body:active);
    ellipse(ctx,459,48,20,17,body);
    for(const side of [-1,1]){
      line(ctx,[[459+side*11,36],[459+side*28,25],[459+side*42,26]],wing,3);
      ellipse(ctx,459+side*(cricket?9+motion*6:24),cricket?90+side*(motion*9-4):81,
        cricket?12:14,cricket?37:31,cricket?active:wing,side*(cricket?.13*motion:.28));
    }
  }else if(mode==='frog'){
    ellipse(ctx,459,102,48,35,body);
    for(const side of [-1,1]){
      ellipse(ctx,459+side*26,61,13,13,wing);
      dot(ctx,459+side*26,61,4,'#15232c');
    }
    ellipse(ctx,459,110,14+motion*12,12+motion*9,active);
  }else{
    ellipse(ctx,456,105,38,28,body,-.3);
    ellipse(ctx,487,71,25,22,wing);
    dot(ctx,495,65,4,'#15232c');
    line(ctx,[[503,76],[530,68]],active,5);
    line(ctx,[[503,76],[529,79+motion*13]],active,5);
  }
}

export function drawLab(ctx,config,width=W,height=H,phase=0){
  ctx.save();
  ctx.scale(width/W,height/H);
  grid(ctx);
  if(config.kind==='wave'){
    text(ctx,config.equipment==='drum'?'鼓面波形':'橡皮筋波形',22,43,ink);
    text(ctx,config.label,365,43,'#ffd887',25);
    pulse(ctx,23,101,config.count,config.a,574,'#87ebde');
    text(ctx,'時間 →',515,149,dim,21);
  }else{
    drawChoice(ctx,config,phase);
  }
  ctx.restore();
}

function drawChoice(ctx,{kind,mode,option,seen,transmission},phase){
  if(kind==='medium'){
    drawMedium(ctx,mode,seen,transmission);
    return;
  }
  if(!option){text(ctx,'把零件放入測試座',22,45,ink,28);return;}
  const cyan='#87ebde',gold='#ffd887';
  text(ctx,option.label,22,38,gold,29);
  if(kind==='phone'){
    const carries=mode==='taut';
    const path=mode==='loose'?[[144,102],[310,145],[476,102]]:[[144,102],[476,102]];
    text(ctx,'說話杯',28,112,ink,25);
    text(ctx,'聆聽杯',490,112,ink,25);
    if(mode==='broken'){
      line(ctx,[[144,102],[276,102]],dim,4);line(ctx,[[344,102],[476,102]],dim,4);
    }else line(ctx,path,dim,4);
    if(mode==='held')rect(ctx,299,84,22,36,gold);
    pulse(ctx,36,140,3,8,86,gold);
    if(carries){
      for(let i=0;i<3;i++)dot(ctx,148+((phase+i/3)%1)*324,102,6,cyan);
      pulse(ctx,494,140,3,8,86,cyan);
    }
    text(ctx,carries?'訊號抵達':'訊號很弱或未抵達',235,72,carries?cyan:dim,26);
  }else if(kind==='source'){
    const outsideLampOn=phase<.44;
    const lit=mode==='lamp'||outsideLampOn;
    text(ctx,outsideLampOn?'外燈開啟':'外燈關閉',370,43,outsideLampOn?cyan:dim,28);
    rect(ctx,190,73,56,55,lit?'#ffd887':'#24323d');
    rect(ctx,430,73,75,55,lit?'#c9b692':'#24323d');
    if(mode==='lamp')line(ctx,[[247,101],[428,101]],gold,5);
    if(lit){
      for(const x of [446,467,488])line(ctx,[[x,88],[x,114],[x+9,114]],'#665243',3);
    }
    text(ctx,'石牌',442,155,dim,25);
  }else if(kind==='mirrors'){
    const angle=Number(mode)*Math.PI/180/2;
    const hinge=[466,134];
    line(ctx,[hinge,[466-76*Math.sin(angle),134-76*Math.cos(angle)]],cyan,6);
    line(ctx,[hinge,[466+76*Math.sin(angle),134-76*Math.cos(angle)]],cyan,6);
    dot(ctx,466,94,8,gold);
    text(ctx,'鏡中影像',22,89,ink,25);
    for(let i=0;i<option.images;i++){
      const x=31+i*38;
      line(ctx,[[x,131],[x+9,121],[x+18,131],[x+9,143],[x,131]],cyan,3);
    }
    text(ctx,`${option.images} 個`,314,139,cyan,26);
  }else if(kind==='animal'){
    text(ctx,'發聲動作示意',22,92,ink,29);
    text(ctx,'看看哪個部位在動',22,130,dim,23);
    drawAnimalMotion(ctx,mode,phase);
  }else{
    const signals={alarm:'發聲 · 提醒注意',beacon:'亮燈 · 指示出口',garland:'亮燈 · 布置入口',music:'奏樂 · 供人欣賞'};
    text(ctx,signals[mode],22,102,ink,33);
    for(let i=0;i<5;i++)dot(ctx,36+i*32,138,6,i===Math.floor(phase*5)?gold:cyan);
  }
}

function drawMedium(ctx,mode,seen,transmission=0){
  const routes=[
    ['air','空氣','#e5eee8'],['water','水','#65daff'],
    ['wood','木頭','#ffc686'],['vacuum','真空','#929da7']
  ];
  const [,label,color]=routes.find(([id])=>id===mode)??[null,'等候測試',dim];
  const speed=soundSpeeds[mode];
  text(ctx,'同距離・慢動作',22,36,dim,23);
  text(ctx,speed?`${label} 約 ${speed.toLocaleString('zh-TW')} 公尺／秒`:label,250,37,color,25);
  const source=126,receiver=486,center=80;
  text(ctx,'發聲端',20,89,ink,26);
  text(ctx,'聆聽端',500,89,ink,26);
  if(speed){
    line(ctx,[[source,center],[receiver,center]],dim,2);
    const front=source+(receiver-source)*transmission;
    const tail=front-102;
    const packet=[];
    for(let x=Math.max(source,tail);x<front;x+=2){
      const offset=(front-x)/102;
      const amplitude=15*Math.sin(offset*Math.PI);
      packet.push([x,center+Math.sin(offset*6*Math.PI)*amplitude]);
    }
    packet.push([front,center]);
    if(packet.length>1)line(ctx,packet,color,4);
    dot(ctx,front,center,transmission>=1?8:6,color);
    if(transmission>=1)text(ctx,'抵達',506,119,color,21);
  }else if(mode==='vacuum'){
    line(ctx,[[source,center],[266,center]],color,2);
    line(ctx,[[354,center],[receiver,center]],color,2);
    text(ctx,'×',297,91,color,30);
    text(ctx,'聲源仍振動',20,118,dim,20);
    text(ctx,'未抵達',500,118,dim,20);
    pulse(ctx,141,80,3,9,64,'#ffd887');
  }
  if(!mode)text(ctx,'放入一個樣本',208,120,dim,27);
  routes.forEach(([id,name],i)=>{
    const tested=seen.includes(id);
    const result=tested?'已試':'未試';
    text(ctx,`${name} ${result}`,22+i*151,153,tested?ink:dim,20);
  });
}
