import { recordsUrl } from './records-config.mjs?v=classroom';

export const recordsEnabled=/^https:\/\/script\.google\.com\/(?:macros|a\/macros\/[a-z0-9.-]+)\/s\/[\w-]+\/exec$/i.test(recordsUrl);
export const validStudentCode=code=>/^[A-Z0-9][A-Z0-9_-]{0,23}$/.test(code);
const prefix='sound-light-records-v1:';
const pending=new Map();
let sending=false;
let retry;
let delay=3000;

function entries(){
  try{
    for(let index=0;index<localStorage.length;index++){
      const key=localStorage.key(index);
      if(!key?.startsWith(prefix))continue;
      const saved=JSON.parse(localStorage.getItem(key));
      if(saved?.url===recordsUrl&&saved.record?.id)pending.set(key,saved.record);
    }
  }catch{}
  return pending;
}

export function submitRecord(record){
  if(!recordsEnabled)return;
  const key=prefix+record.id;
  pending.set(key,record);
  try{localStorage.setItem(key,JSON.stringify({url:recordsUrl,record}));}catch{}
  void syncRecords();
}

async function syncRecords(){
  if(sending||!recordsEnabled)return;
  clearTimeout(retry);
  sending=true;
  let failed=false;
  try{
    for(const [key,record] of entries()){
      try{
        const response=await fetch(recordsUrl,{
          method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
          headers:{'Content-Type':'text/plain;charset=UTF-8'},
          body:JSON.stringify(record),signal:AbortSignal.timeout(12000)
        });
        const ack=await response.json();
        if(!response.ok||ack?.ok!==true||ack.id!==record.id)throw new Error('Record was not acknowledged');
        pending.delete(key);
        try{localStorage.removeItem(key);}catch{}
      }catch{failed=true;}
    }
  }finally{
    sending=false;
  }
  if(failed){
    retry=setTimeout(syncRecords,delay);
    delay=Math.min(delay*2,60000);
  }else delay=3000;
}

if(recordsEnabled){
  window.addEventListener('online',syncRecords);
  window.addEventListener('pageshow',syncRecords);
  void syncRecords();
}
