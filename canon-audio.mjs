// Original synthesized phrases built on Pachelbel's public-domain harmonic pattern.
const chords=[
  [50,62,66,69], [45,61,64,69], [47,62,66,71], [42,61,66,69],
  [43,62,67,71], [50,62,66,69], [43,62,67,71], [45,61,64,69]
];

export const canonPieces={
  strings:{name:'卡農變奏・弦音',beat:.54,pattern:[0,1,2,1],color:.23},
  rhythm:{name:'卡農變奏・節拍',beat:.45,pattern:[0,2,1,2],color:.38},
  travel:{name:'卡農變奏・回聲',beat:.52,pattern:[0,2,0,1],color:.29},
  musicBox:{name:'卡農變奏・音樂盒',beat:.56,pattern:[2,1,0,2],color:.65},
  echo:{name:'卡農變奏・遠方',beat:.59,pattern:[0,1,2,0],color:.43}
};

const tapNotes=[62,57,59,54,55,62,55,57];
const successNotes=[74,78,81,86];
const buffers=new WeakMap();

function addNote(samples,rate,start,midi,seconds,level,color){
  const offset=Math.round(start*rate);
  const count=Math.min(samples.length-offset,Math.ceil(rate*seconds));
  const angle=2*Math.PI*440*2**((midi-69)/12)/rate;
  for(let i=0;i<count;i++){
    const t=i/rate;
    const phase=angle*i;
    const attack=Math.min(t/.012,1);
    const release=Math.min((seconds-t)/.065,1);
    const decay=Math.exp(-3*t/seconds);
    const partials=Math.sin(phase)+.28*Math.sin(phase*2)+color*.29*Math.sin(phase*3.01)
      +color*.17*Math.sin(phase*4.12)*Math.exp(-13*t);
    samples[offset+i]+=attack*release*decay*level*partials;
  }
}

function addPhrase(samples,rate,piece){
  const {beat,pattern,color}=piece;
  chords.forEach(([bass,...harmony],index)=>{
    const start=index*beat*4;
    addNote(samples,rate,start,bass,beat*1.6,.18,color*.55);
    addNote(samples,rate,start+beat*2,bass+12,beat*1.35,.085,color*.55);
    pattern.forEach((step,tick)=>{
      const note=harmony[step]+(tick===3||color>.5?12:0);
      addNote(samples,rate,start+tick*beat,note,beat*.92,tick===0?.24:.18,color);
    });
  });
}

export function canonBuffer(context,key){
  let cached=buffers.get(context);
  if(!cached){cached=new Map();buffers.set(context,cached);}
  if(cached.has(key))return cached.get(key);
  const piece=canonPieces[key];
  const rate=context.sampleRate;
  const duration=piece?piece.beat*4*chords.length:key==='success'?.98:.22;
  const buffer=context.createBuffer(1,Math.ceil(rate*duration),rate);
  const samples=buffer.getChannelData(0);
  if(piece)addPhrase(samples,rate,piece);
  else if(key==='success'){
    successNotes.forEach((note,i)=>addNote(samples,rate,i*.135,note,i===3?.56:.31,.25,.48));
  }else{
    const step=Number(key.slice(4))%tapNotes.length;
    addNote(samples,rate,0,tapNotes[step],.21,.31,.34);
  }
  cached.set(key,buffer);
  return buffer;
}
