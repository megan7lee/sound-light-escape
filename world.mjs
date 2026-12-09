import { createApprentice } from './apprentice.mjs?v=reflection-flow';
import { createBenches } from './bench.mjs?v=medium-wave';

export const stations = Array.from({length:10}, (_, i) => ({x:2+i*3.3, z:-.46}));
export const cluePoints=stations.map(({x},i)=>({
  x:x+[.64,-.74,.08,.77,-.50,.70,-.68,.50,-.37,.63][i],z:2.12
}));
export const entryGate=.35;
export const roomGates=stations.map(({x})=>x+1.65);
export const roomAt=x=>x<entryGate?0:(roomGates.findIndex(gate=>x<gate)+1||11);
const doorway={z:-.23,half:1.16,margin:.20};
const spawn={x:-1.92,z:.25,yaw:Math.PI/2};
export const exitPoint = {x:35.45,z:.02};
const passage={gateX:36.61,z:exitPoint.z,half:.95,rampStart:38.25,openX:42.95,finishX:46.15,endX:50.9,rise:1.65};
export const isOutdoors=x=>x>=passage.openX;
export const reachedExit=({x})=>x>=passage.finishX;
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const trailHeight=x=>clamp((x-passage.rampStart)/(passage.openX-passage.rampStart),0,1)*passage.rise;
export const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function createWorld(canvas, markers, lessons, event) {
  const B=window.BABYLON;
  const engine = new B.Engine(canvas, true, {preserveDrawingBuffer:false, stencil:true});
  engine.onContextLostObservable.add(()=>event.renderConnection(false));
  engine.onContextRestoredObservable.add(()=>event.renderConnection(true));
  engine.setHardwareScalingLevel(Math.max(1, window.devicePixelRatio/1.55));
  const scene=new B.Scene(engine);
  scene.clearColor=B.Color4.FromHexString('#171319ff');
  scene.ambientColor=B.Color3.FromHexString('#cdb8a3');
  const vec=(x=0,y=0,z=0)=>new B.Vector3(x,y,z);
  const color=hex=>B.Color3.FromHexString(hex);
  const camera=new B.FreeCamera('第三人稱鏡頭',vec(),scene);
  camera.inputs.clear();
  camera.minZ=.045; camera.maxZ=87; camera.fov=1.13;
  let yaw=spawn.yaw, elevation=.38, cameraBoom=2.55;
  const fill = new B.HemisphericLight('地底散射',vec(.2,1,.16),scene);
  fill.diffuse=color('#e9d6c0');fill.groundColor=color('#545366');fill.intensity=.67;
  const sun = new B.DirectionalLight('銅燈漫射',vec(-.56,-.78,-.58),scene);
  sun.diffuse=color('#ffd3a0');sun.intensity=.68;
  const mat=(id,hex,glow,alpha=1)=>{
    const result=new B.StandardMaterial(id,scene);
    result.diffuseColor=color(hex);
    result.specularColor=color('#333e42');
    if(glow) result.emissiveColor=color(glow);
    result.alpha=alpha;
    return result;
  };
  const wall=mat('煤灰石牆','#575055');
  const dado=mat('胡桃木櫃','#573a31');
  const frame=mat('鑄鐵','#39343a');
  const floor=mat('石板','#54505a');
  const grout=mat('石縫','#30272b');
  const wood=mat('油蠟胡桃木','#77503b');
  const edge=mat('拉絲黃銅','#ba8655');
  const enamel=mat('羊皮紙','#c7af8a');
  const green=mat('指示燈綠','#78d4ab','#599373');
  const amber=mat('指示燈黃','#e8a862','#9e6431');
  const standby=mat('未通電','#604b3a','#281e14');
  const blue=mat('鏡片','#98b4b9','#19313c');
  const ivory=mat('磨砂瓷','#d4c4a6');
  const violet=mat('紫絨襯底','#473645');
  const velvet=mat('紅銅絨面','#6b3935');
  const lampGlass=mat('琥珀燈芯','#ffc582','#ffb666');
  const lens=mat('展櫃玻璃','#adc2d1','#10222a',.13);
  let seed=1948;
  function rand(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  function grain(name, colors, masonry=false){
    const texture=new B.DynamicTexture(name,{width:512,height:256},scene,true);
    const ctx=texture.getContext();
    ctx.fillStyle=colors[0];ctx.fillRect(0,0,512,256);
    if(masonry){
      for(let row=0;row<6;row++){
        for(let col=-1;col<5;col++){
          ctx.fillStyle=colors[1+Math.floor(rand()*(colors.length-1))];
          ctx.fillRect(col*128+(row%2)*64+2,row*43+2,124,39);
        }
      }
    }
    for(let i=0;i<9500;i++){
      ctx.fillStyle=rand()<.46?'rgba(9,5,8,.10)':'rgba(255,223,183,.07)';
      ctx.fillRect(rand()*512,rand()*256,masonry?1+rand()*6:9+rand()*62,1+rand()*2);
    }
    texture.update();
    return texture;
  }
  wall.diffuseTexture=grain('交錯砌石',['#463c40','#a49a96','#92908e','#91848b','#b4a69e'],true);
  wood.diffuseTexture=grain('胡桃木紋',['#ccb49d']);
  dado.diffuseTexture=wood.diffuseTexture;
  floor.diffuseTexture=grain('石板顆粒',['#b2a5a6']);
  const quartz=[
    mat('紫晶','#836cbe','#291b50'),
    mat('青晶','#52b6aa','#123f39'),
    mat('琥珀礦','#d89549','#572e16')
  ];
  for(const m of quartz){m.specularColor=color('#f0caa5');m.specularPower=64;}
  const box=(name,x,y,z,w,h,d,m)=>{
    const item=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
    item.position=vec(x,y,z);item.material=m;return item;
  };
  const cyl=(name,x,y,z,diameter,height,m,tessellation=20)=>{
    const item=B.MeshBuilder.CreateCylinder(name,{diameter,height,tessellation},scene);
    item.position=vec(x,y,z);item.material=m;return item;
  };
  const rock=mat('圍岩','#55505b');
  const crystal=(name,x,y,z,size,m)=>{
    const item=B.MeshBuilder.CreateCylinder(name,{diameterTop:0,diameterBottom:1,height:1,tessellation:6},scene);
    item.position=vec(x,y,z);item.scaling.set(size*.65,size,size*.65);
    item.rotation.set((rand()-.5)*.6,rand()*6,(rand()-.5)*.8);item.material=m;return item;
  };
  const stone=(name,x,y,z,w,h,d)=>{
    const item=B.MeshBuilder.CreateIcoSphere(name,{radius:1,subdivisions:1,flat:true},scene);
    item.position=vec(x,y,z);item.scaling.set(w,h,d);item.rotation.y=rand()*3.2;item.material=rock;return item;
  };
  const sign=(text,x,y,z,w,h)=>{
    const texture=new B.DynamicTexture(text,{width:512,height:128},scene,false);
    const ctx=texture.getContext();
    ctx.fillStyle='#241c21';ctx.fillRect(0,0,512,128);
    ctx.strokeStyle='#aa794c';ctx.lineWidth=4;ctx.strokeRect(9,9,494,110);
    ctx.fillStyle='#edc58f';ctx.font='bold 49px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,67);
    texture.update();
    const material=new B.StandardMaterial(text,scene);
    material.diffuseTexture=texture;material.emissiveColor=color('#373026');material.backFaceCulling=false;
    const item=B.MeshBuilder.CreatePlane(text,{width:w,height:h},scene);
    item.position=vec(x,y,z);item.rotation.y=Math.PI;item.material=material;return item;
  };

  box('石板地',16.1,-.085,0,43,.17,6.7,floor);
  for(let x=-4.3;x<37;x+=1.1)box('縱向石縫',x,.002,0,.016,.004,6.6,grout);
  for(let z=-3;z<3.4;z+=.7)box('橫向石縫',16.1,.003,z,41.6,.004,.017,grout);
  box('鑲銅導線',16,.012,-.57,37.9,.018,.043,edge);
  for(const {x} of stations){
    const plate=box('地標',x,.014,-.50,.23,.02,.23,amber);plate.rotation.y=Math.PI/4;
  }
  for(const z of [-3.13,3.23]){
    for(let x=-4.125;x<36;x+=3.3)box('暖灰砌石牆',x,2.15,z,3.31,4.3,.21,wall);
    box('石牆底座',16.1,.43,z,41.6,.86,.34,frame);
  }
  box('拱頂底牆',16.1,4.27,0,41.6,.16,6.7,wall);
  box('入口牆',-4.38,2.14,0,.19,4.3,6.7,wall);
  for(const side of [-1,1]){
    box('升降井側牆',36.9,2.14,passage.z+side*2.15,.24,4.3,2.40,wall);
    box('出口通道側牆',37.95,1.52,passage.z+side*1.05,2.16,3.04,.20,wall);
    box('露天石坡矮牆',40.49,1.04,passage.z+side*1.05,4.93,.55,.18,wall)
      .rotation.z=Math.atan2(passage.rise,passage.openX-passage.rampStart);
    box('出口門柱',36.72,1.52,passage.z+side*1.04,.25,3.04,.18,frame);
  }
  box('升降井門楣',36.9,3.61,passage.z,.24,1.38,2,wall);
  box('出口通道地板',37.46,-.085,passage.z,1.60,.17,2.1,floor);
  box('出口通道頂部',37.95,3.03,passage.z,2.16,.18,2.27,wall);
  const slopeLength=passage.openX-passage.rampStart;
  box('通往地面的石坡',passage.rampStart+slopeLength/2,passage.rise/2-.094,passage.z,
    Math.hypot(slopeLength,passage.rise),.18,2.12,floor).rotation.z=Math.atan2(passage.rise,slopeLength);

  const sky=new B.StandardMaterial('戶外暮色',scene);
  const skyTexture=new B.DynamicTexture('暮色天空',{width:1024,height:512},scene,false);
  const skyContext=skyTexture.getContext();
  const dusk=skyContext.createLinearGradient(0,0,0,512);
  dusk.addColorStop(0,'#111733');dusk.addColorStop(.46,'#263955');
  dusk.addColorStop(.58,'#826d84');dusk.addColorStop(1,'#c08b79');
  skyContext.fillStyle=dusk;skyContext.fillRect(0,0,1024,512);
  for(let index=0;index<145;index++){
    skyContext.fillStyle=index%5===0?'#fff2cf':'#a0b7d4';
    skyContext.fillRect((index*391.73)%1024,50+(index*67.37)%199,index%5===0?2:1,1);
  }
  skyTexture.update();
  sky.emissiveTexture=skyTexture;sky.disableLighting=true;
  const skyDome=B.MeshBuilder.CreateSphere('露天星空',{diameter:125,segments:24,sideOrientation:B.Mesh.BACKSIDE},scene);
  skyDome.position=vec(33,0,0);skyDome.material=sky;
  skyDome.setEnabled(false);
  const turf=mat('戶外草地','#43645a','#243b36');
  const trail=mat('戶外步道','#9e9a84','#403e39');
  const hillside=mat('遠坡','#3a535b','#282e47');
  const pine=mat('松林','#285548','#0c302e');
  const bark=mat('松樹樹幹','#5e473e');
  box('工坊前的露天草坪',57,passage.rise-.27,0,28.1,.49,35,turf);
  box('戶外步道',47.35,passage.rise-.07,passage.z,8.83,.14,2.85,trail);
  for(let index=0;index<8;index++){
    const hill=B.MeshBuilder.CreateIcoSphere('遠方山脊',{radius:1,subdivisions:1,flat:true},scene);
    hill.position=vec(63+(index%3)*3,.8,(index-3.5)*5.3);
    hill.scaling.set(8.5,4.2+(index%3)*1.35,6.1);hill.material=hillside;
  }
  for(let index=0;index<12;index++){
    const x=45.5+(index%6)*2.5, z=(index<6?-1:1)*(2.9+(index%3)*1.46);
    const height=2.0+(index%4)*.38;
    cyl('松樹樹幹',x,passage.rise+.52,z,.20,1.1,bark,8);
    for(let level=0;level<3;level++){
      const crown=B.MeshBuilder.CreateCylinder('松樹枝葉',{
        diameterTop:0,diameterBottom:height*(.69-level*.15),height:height*.56,tessellation:9
      },scene);
      crown.position=vec(x,passage.rise+height*(.43+level*.21),z);crown.material=pine;
    }
  }
  for(let x=.35;x<37;x+=3.3){
    for(const z of [-2.91,3.00]){
      box('截石壁柱',x,2.10,z,.28,4.2,.35,frame);
      box('壁柱基座',x,.18,z,.43,.36,.44,wood);
    }
    box('天花木梁',x,4.017,0,.26,.38,6.3,dado);
    box('中央銅管',x+.08,3.99,2.68,.31,.25,.31,edge);
  }
  box('天花銅管',17,3.94,2.68,39,.11,.12,edge);
  box('檯燈導管',17,2.81,-2.91,39,.095,.11,edge);
  const partitions=[entryGate,...roomGates];
  const roomDoors=partitions.map((x,index)=>{
    const left=doorway.z-doorway.half, right=doorway.z+doorway.half;
    const h=2.68;
    const frameMaterial=index<=5?wood:violet;
    box('隔間石牆',x,2.13,(-3.1+left)/2,.23,4.26,left+3.1,wall);
    box('隔間石牆',x,2.13,(right+3.23)/2,.23,4.26,3.23-right,wall);
    box('隔間石拱頂',x,(h+4.26)/2,doorway.z,.23,4.26-h,doorway.half*2,wall);
    box('門楣',x,h,doorway.z,.36,.20,doorway.half*2+.32,frameMaterial);
    for(const z of [left,right])box('門柱',x,h/2,z,.36,h,.18,frameMaterial);
    box('門檻',x,.025,doorway.z,.36,.05,doorway.half*2,edge);
    const heading=sign(index<10?'密室 '+String(index+1).padStart(2,'0'):'升降井',x-.19,3.16,doorway.z,1.36,.34);
    heading.rotation.y=Math.PI/2;
    if(index===0)return null;
    const panel=new B.TransformNode('密室門 '+index,scene);
    box('石室門扇',x,1.31,doorway.z,.16,2.62,doorway.half*2-.17,frame).parent=panel;
    box('塗漆嵌板',x-.084,1.30,doorway.z,.032,2.37,doorway.half*2-.36,frameMaterial).parent=panel;
    for(const z of [left+.23,doorway.z,right-.23]){
      box('黃銅飾條',x-.103,1.31,z,.038,2.46,.028,edge).parent=panel;
    }
    for(const y of [.32,2.28]){
      box('門扇橫飾',x-.109,y,doorway.z,.042,.051,doorway.half*2-.32,edge).parent=panel;
    }
    const ornament=box('菱形門飾',x-.113,1.35,doorway.z,.055,.34,.34,edge);
    ornament.rotation.x=Math.PI/4;ornament.parent=panel;
    const indicator=box('門閂燈',x-.23,1.42,right+.17,.08,.26,.16,standby);
    return {panel,indicator};
  }).slice(1);

  const lampPoints=[-2.1,...stations.map(({x})=>x),35.1];
  const lamps=lampPoints.map((x,i)=>{
    const fixture=new B.TransformNode('主吊燈外殼 '+i,scene);
    cyl('吊燈鏈',x,3.83,-.55,.035,.53,edge,8).parent=fixture;
    cyl('黃銅吊燈頂',x,3.54,-.55,.48,.14,edge,12).parent=fixture;
    cyl('琥珀玻璃',x,3.35,-.55,.29,.27,lampGlass,12).parent=fixture;
    cyl('黃銅燈底',x,3.19,-.55,.43,.072,edge,12).parent=fixture;
    for(let j=0;j<6;j++){
      const angle=j*Math.PI/3;
      box('燈籠護條',x+Math.cos(angle)*.16,3.35,-.55+Math.sin(angle)*.16,.025,.29,.025,frame).parent=fixture;
    }
    const light=new B.PointLight('主吊燈光源 '+i,vec(x,3.11,-.55),scene);
    light.diffuse=color('#ffb36e');light.intensity=0;light.range=8.4;
    light.setEnabled(false);return {light,fixture};
  });

  for(let i=0;i<5;i++){
    const x=2+i*6.6;
    box('礦物樣本櫃體',x,.52,2.95,2.25,1.04,.68,dado);
    box('絨布托盤',x,1.04,2.95,2.23,.075,.69,velvet);
    box('玻璃防塵罩前面',x,1.38,2.59,2.24,.61,.024,lens);
    box('玻璃防塵罩頂面',x,1.69,2.95,2.24,.024,.70,lens);
    for(const offset of [-1.10,1.10]){
      box('展櫃角柱',x+offset,1.39,2.60,.04,.65,.04,edge);
    }
    box('玻璃罩黃銅框',x,1.68,2.59,2.24,.039,.039,edge);
    for(let j=0;j<4;j++){
      const offset=(j-1.5)*.52;
      stone('礦樣母岩',x+offset,1.12,2.91,.21,.11,.18);
      for(let k=0;k<3;k++)crystal('採集晶簇',x+offset+(k-1)*.09,1.19+k*.019,2.89+k*.034,.24+rand()*.26,quartz[(i+j)%3]);
      box('樣本編號牌',x+offset,1.10,2.68,.22,.05,.11,enamel);
      box('櫃門黃銅拉手',x+offset,.72,2.59,.13,.045,.06,edge);
    }
    const cabinetSign=sign(['礦石標本','振動鑑定','工坊庫房','切面陳列','晶石校準'][i],x,2.07,3.08,1.7,.32);
    cabinetSign.rotation.y=0;
    for(let j=0;j<2;j++){
      const vent=box('礦洞封板',x+(j-.5)*.67,2.85,3.04,.59,.7,.17,frame);
      vent.rotation.z=(j===0?-.11:.11);
    }
  }

  const lights=[];
  stations.forEach(({x},i)=>{
    box('器材桌背',x,1.11,-2.67,2.9,.62,.55,dado);
    box('器材桌面',x,.89,-1.99,2.7,.15,1.4,wood);
    box('黃銅桌緣',x,.91,-1.276,2.72,.1,.055,edge);
    box('器材抽屜',x,.54,-2.61,2.55,.6,.35,dado);
    for(const side of [-1,1]){
      box('桌腳',x+side*1.20,.42,-1.49,.12,.84,.13,frame);
      box('桌腳',x+side*1.20,.42,-2.53,.12,.84,.13,frame);
      box('桌側橫板',x+side*1.20,.24,-1.99,.11,.1,1.1,frame);
    }
    box('壁面標牌框',x,2.40,-2.96,2.75,.79,.14,frame);
    const label=B.MeshBuilder.CreatePlane('牆面關名',{width:2.64,height:.71},scene);
    label.position=vec(x,2.40,-2.872);label.rotation.y=Math.PI;
    const tex=new B.DynamicTexture('station '+i,{width:1536,height:416},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
    tex.anisotropicFilteringLevel=8;
    const ctx=tex.getContext();
    ctx.fillStyle='#151c23';ctx.fillRect(0,0,1536,416);
    ctx.strokeStyle='#d6ab74';ctx.lineWidth=8;ctx.strokeRect(18,18,1500,380);
    ctx.textBaseline='alphabetic';
    ctx.font='700 86px "PingFang TC","Microsoft JhengHei",sans-serif';
    ctx.fillStyle='#a6e3d2';
    ctx.fillText(String(i+1).padStart(2,'0')+'　'+lessons[i].group,72,139);
    ctx.font='800 166px "PingFang TC","Microsoft JhengHei",sans-serif';
    ctx.fillStyle='#fff8e9';
    ctx.fillText(lessons[i].name,72,322,1392);
    tex.update();
    const signMat=new B.StandardMaterial('room plaque '+i,scene);
    signMat.emissiveTexture=tex;signMat.disableLighting=true;signMat.backFaceCulling=false;
    label.material=signMat;
    lights.push(box('機關狀態燈',x+.86,1.77,-2.76,.255,.105,.115,standby));

    box('工作臺抽屜銅拉手',x,.69,-2.40,.29,.05,.065,edge);
    box('樣本底架',x+1.04,.99,-2.21,.36,.07,.49,velvet);
    stone('工作臺礦石',x+1.04,1.10,-2.18,.14,.09,.16);
    crystal('工作臺晶簇',x+1.02,1.19,-2.18,.33,quartz[i%3]);
    crystal('工作臺碎晶',x+1.13,1.11,-2.09,.19,quartz[i%3]);

  });
  const benches=createBenches(B,scene,stations,lessons,box,cyl,{frame,edge,ivory,wood,blue,amber,green,standby});
  box('出口上框',36.72,3.02,passage.z,.24,.16,2.26,frame);
  box('井內琥珀燈',36.70,2.37,.02,.03,.16,.38,lampGlass);
  const outsideSign=sign('往地面 ↑',38.90,2.73,passage.z,1.58,.33);
  outsideSign.rotation.y=Math.PI/2;
  const gate=new B.TransformNode('升降門',scene);
  box('升降門木板',36.61,1.48,.02,.08,2.95,1.90,dado).parent=gate;
  box('出口標示',36.57,2.95,.02,.10,.34,1.06,amber);
  for(let z=-.86;z<.94;z+=.22)box('升降門鉚接直桿',36.55,1.46,z,.05,2.89,.045,edge).parent=gate;
  for(const y of [.66,1.49,2.35])box('升降門鐵帶',36.51,y,.02,.07,.14,1.92,frame).parent=gate;
  const liftSign=sign('升降井',36.46,2.95,.02,1.06,.30);
  liftSign.rotation.y=Math.PI/2;
  box('門把',36.49,1.24,.64,.11,.23,.10,edge).parent=gate;
  const gateLight=box('出口狀態',36.48,1.79,.91,.08,.15,.18,standby);

  const clueLights=cluePoints.map(({x,z})=>{
    const ledge=box('線索木台',x,.98,z+.25,.66,.085,.54,wood);
    ledge.rotation.y=.05;
    box('線索木台底座',x,.49,z+.39,.31,.91,.26,frame);
    box('線索記事板',x,1.028,z+.28,.45,.04,.34,edge).rotation.y=.12;
    const paper=box('師傅的紀錄',x,1.054,z+.28,.39,.024,.28,enamel);
    paper.rotation.y=.12;
    for(let i=0;i<3;i++){
      box('字條筆跡',x-.012,1.068,z+.22+i*.055,.24-i*.036,.006,.011,dado).rotation.y=.12;
    }
    return box('刻紋指示',x,1.19,z+.45,.095,.16,.065,amber);
  });

  const avatar=createApprentice(B,scene);
  const player=avatar.position;
  const anchors=stations.map(({x},i)=>({point:vec(x,1.75,-1.28),node:makeMarker(String(i+1).padStart(2,'0')+' '+lessons[i].name)}));
  const exitMarker=makeMarker('升降門');
  anchors.push({point:vec(36.51,2.65,0),node:exitMarker});
  function makeMarker(label){
    const node=document.createElement('span');
    node.className='marker';node.hidden=true;node.textContent=label;markers.append(node);return node;
  }
  const clueAnchors=cluePoints.map(({x,z})=>({
    point:vec(x,1.41,z+.31),node:makeMarker('調查紀錄')
  }));
  clueAnchors.forEach(({node})=>node.classList.add('clue-marker'));
  let active=false, current=0, solved=[], found=[], gateUnlocked=false;
  let inspection=null, drag=null, reach=null, reachUntil=0;
  let highlightedMeshes=[], equipmentTags=[], tagLayoutKey;
  const outlineColor=B.Color3.FromHexString('#ffce83');
  function highlightPart(piece){
    for(const mesh of highlightedMeshes)mesh.renderOutline=false;
    highlightedMeshes=piece?.root.getChildMeshes()??[];
    for(const mesh of highlightedMeshes){
      mesh.outlineColor=outlineColor;
      mesh.outlineWidth=.012;
      mesh.renderOutline=true;
    }
  }
  function project(point){
    return B.Vector3.Project(point,B.Matrix.IdentityReadOnly,scene.getTransformMatrix(),
      new B.Viewport(0,0,canvas.clientWidth,canvas.clientHeight));
  }
  function inspect(index){
    canvas.parentElement.classList.toggle('working',index!==null);
    drag=reach=null;
    canvas.classList.remove('grabbing-piece','over-piece');
    if(index===null&&inspection!==null)player.z=Math.max(player.z,-.94);
    lamps[5].fixture.setEnabled(index!==4);
    lamps[6].fixture.setEnabled(index!==5);
    inspection=index;
    highlightPart(null);
    for(const {node} of equipmentTags)node.remove();
    equipmentTags=[];tagLayoutKey=undefined;
    if(index===null)return;
    avatar.face(Math.PI);
    const bench=benches[index];
    equipmentTags=bench.pieces.map(piece=>{
      const node=makeMarker(piece.label);
      node.classList.add('equipment-tag');
      return {piece,node};
    });
  }
  function positionEquipmentTags(view){
    if(!equipmentTags.length)return;
    const width=view.width,height=view.height,gap=5;
    const layoutKey=drag?'dragging':[width,height,...equipmentTags.map(({piece})=>piece.root.position.asArray().join(','))].join('/');
    if(layoutKey===tagLayoutKey)return;
    tagLayoutKey=layoutKey;
    for(const {node} of equipmentTags)node.hidden=Boolean(drag);
    if(drag)return;
    const {x}=stations[inspection];
    const edgeY=Math.max(project(vec(x-1.19,1.05,-1.35)).y,project(vec(x+1.19,1.05,-1.35)).y);
    // Keep the entire label below the projected front edge of the tabletop.
    const top=Math.ceil(edgeY)+5;
    const tags=equipmentTags.map(({piece,node})=>({node,point:project(piecePoint(piece))}));
    const rowEnds=[gap,gap];
    tags.sort((a,b)=>a.point.x-b.point.x);
    for(const {node,point} of tags){
      const {offsetWidth:w,offsetHeight:h}=node;
      const preferred=clamp(Math.round(point.x-w/2),gap,Math.max(gap,width-w-gap));
      node.hidden=true;
      for(let row=0;row<rowEnds.length;row++){
        const left=Math.max(rowEnds[row],preferred), y=top+row*(h+gap);
        if(left+w+gap>width||y+h+gap>height)continue;
        node.style.transform=`translate(${left}px,${y}px)`;
        node.hidden=false;
        rowEnds[row]=left+w+gap;
        break;
      }
    }
  }
  function workData(){return inspection===null?null:benches[inspection];}
  function screenPoint(clientX,clientY){
    const view=canvas.getBoundingClientRect();
    return {x:clientX-view.left,y:clientY-view.top};
  }
  function piecePoint(piece){
    return piece.root.position.add(vec(0,.082,0));
  }
  function pickPart(px,py){
    const bench=workData();
    if(!bench)return null;
    let best=null, margin=52;
    for(const piece of bench.pieces){
      const pos=project(piecePoint(piece));
      const d=Math.hypot(px-pos.x,py-pos.y);
      if(d<margin){best=piece;margin=d;}
    }
    return best;
  }
  function reachFor(piece,drop=false){
    const bench=workData();
    reach=piecePoint(piece);
    if(drop&&bench.well)reach=bench.well.position.add(vec(0,.073,0));
    reachUntil=performance.now()+420;
  }
  function beginPart(clientX,clientY){
    if(inspection===null)return false;
    const p=screenPoint(clientX,clientY), piece=pickPart(p.x,p.y);
    if(!piece)return false;
    if(piece.axis==='preset'){
      drag={piece,start:p};
      reachFor(piece);
      return true;
    }
    const point=piecePoint(piece);
    const shift=piece.axis==='x'?vec(.41,.072,-.168):vec(0,-.48,0);
    const origin=project(point),end=project(point.add(shift));
    drag={piece,start:p,scale:{x:end.x-origin.x,y:end.y-origin.y},
      value:piece.axis==='place'?0:workData().data.slots[piece.value]};
    reachFor(piece);
    canvas.classList.add('grabbing-piece');
    return true;
  }
  function movePart(clientX,clientY){
    const bench=workData();
    if(!drag){
      const p=screenPoint(clientX,clientY);
      canvas.classList.toggle('over-piece',Boolean(pickPart(p.x,p.y)));
      return false;
    }
    const {piece,start,value,scale}=drag;
    if(piece.axis==='preset')return true;
    const p=screenPoint(clientX,clientY), view=canvas.getBoundingClientRect();
    const dx=p.x-start.x,dy=p.y-start.y;
    if(piece.axis==='place'){
      const plane=B.Plane.FromPositionAndNormal(vec(0,1.17,0),B.Axis.Y);
      const ray=scene.createPickingRay(p.x,p.y,B.Matrix.IdentityReadOnly,camera);
      const t=ray.intersectsPlane(plane);
      if(t!==null&&t>0){
        const hit=ray.origin.add(ray.direction.scale(t)),x=stations[inspection].x;
        piece.root.position.set(clamp(hit.x,x-1.16,x+1.16),1.17,clamp(hit.z,-2.16,-1.34));
      }
    }else{
      const length=Math.max(60,scale.x**2+scale.y**2);
      const offset=piece.axis==='rotate'?dx/view.width*225:(dx*scale.x+dy*scale.y)*100/length;
      bench.slot(piece,value+offset);
      event.mechanism(inspection,false);
    }
    reachFor(piece);
    return true;
  }
  function endPart(clientX,clientY,cancel=false){
    if(!drag)return;
    const bench=workData(), {piece}=drag;
    drag=null;
    canvas.classList.remove('grabbing-piece');
    if(piece.axis==='preset'){
      const point=screenPoint(clientX,clientY);
      if(!cancel&&pickPart(point.x,point.y)===piece){
        bench.preset(piece);event.mechanism(inspection,false);
      }
      return;
    }
    if(piece.axis!=='place')return;
    if(!cancel){
      const p=screenPoint(clientX,clientY), slot=project(bench.well.position);
      if(Math.hypot(p.x-slot.x,p.y-slot.y)<85||distance(piece.root.position,bench.well.position)<.39){
        bench.place(piece);reachFor(piece,true);event.mechanism(inspection,true);return;
      }
    }
    bench.undo();
  }

  function clear(px,pz){
    if(px>passage.gateX-.24&&!isOutdoors(px)
      &&(Math.abs(pz-passage.z)>passage.half-.20||(px<passage.gateX+.26&&gate.position.y<2.08)))return false;
    return !partitions.some((divider,i)=>{
      if(Math.abs(px-divider)>=.27)return false;
      const door=i>0?roomDoors[i-1]:null;
      return Math.abs(pz-doorway.z)>doorway.half-doorway.margin||(door&&door.panel.position.y<2.08);
    });
  }
  function updateView(dt){
    const offsetX=-Math.sin(yaw),offsetZ=-Math.cos(yaw);
    const height=Math.tan(elevation);
    const focusY=1.02;
    let limit=2.55;
    for(let d=.12;d<=2.55;d+=.07){
      const x=player.x+offsetX*d, z=player.z+offsetZ*d, y=player.y+focusY+height*d;
      const obstructed=x<-4.21||x>passage.endX||z>3.07||z<-2.82
        ||(x>passage.gateX-.16&&x<39.03&&(Math.abs(z-passage.z)>passage.half||y>2.86))
        ||(Math.abs(x-passage.gateX)<.16&&gate.position.y<y+.12)
        ||partitions.some((divider,i)=>{
          if(Math.abs(x-divider)>.20)return false;
          const door=i>0?roomDoors[i-1]:null;
          return Math.abs(z-doorway.z)>doorway.half-.13||y>2.52||(door&&door.panel.position.y<y+.12);
        });
      if(obstructed){limit=Math.max(.43,d-.105);break;}
    }
    cameraBoom=Math.min(limit,cameraBoom+(limit-cameraBoom)*Math.min(1,dt*10));
    if(inspection!==null){
      const {x}=stations[inspection];
      const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
      const narrow=ratio<1.1;
      if(inspection===4){
        camera.position.set(x+.13,narrow?4.10:3.64,narrow?1.04:.62);
      }else if(inspection===5){
        // 看清琥珀的手與穿過孔板的光束。
        camera.position.set(x+.16,narrow?4.52:3.92,narrow?.98:.46);
      }else camera.position.set(x+.37,narrow?3.47:2.9,narrow?1.36:.79);
      camera.setTarget(vec(x,1.29,-1.78));
      return;
    }
    const outdoorView=clamp((player.x-passage.openX)*.8,0,1);
    const cameraHeight=player.y+focusY+Math.max(.54,height*cameraBoom)-outdoorView*.24;
    camera.position.set(player.x+offsetX*cameraBoom,cameraHeight,player.z+offsetZ*cameraBoom);
    camera.setTarget(vec(player.x-offsetX*outdoorView*.9,player.y+focusY+outdoorView*.27,player.z-offsetZ*outdoorView*.9));
  }
  function setSpawn(x,z){
    yaw=spawn.yaw;elevation=.38;cameraBoom=2.55;
    player.set(x,trailHeight(x),z);
    avatar.face(yaw);
    updateView(0);
  }
  function tick(){
    const dt=Math.min(.04,engine.getDeltaTime()/1000);
    const previousX=player.x,previousZ=player.z;
    if(active){
      const keys=event.moves();
      const forward=Number(keys.has('forward'))-Number(keys.has('back'));
      const strafe=Number(keys.has('right'))-Number(keys.has('left'));
      const stride=3.4*dt/Math.max(1,Math.hypot(forward,strafe));
      const x=clamp(player.x+(Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*stride,-4.03,passage.endX);
      const z=clamp(player.z+(Math.cos(yaw)*forward-Math.sin(yaw)*strafe)*stride,isOutdoors(player.x)?-2.55:-.99,2.78);
      if(clear(x,player.z))player.x=x;
      if(clear(player.x,z))player.z=z;
      player.y=trailHeight(player.x);
      event.position(player);
    }
    if(inspection!==null){
      const {x}=stations[inspection];
      const bench=benches[inspection];
      const observation=bench.idle(performance.now()/1000);
      if(observation===true)event.mechanism(inspection,false);
      else if(observation)event.transmission(inspection,observation==='arrived');
      const target=reach&&(drag||performance.now()<reachUntil)?reach:null;
      const standingX=inspection===3?x+1.42:x+.96;
      const px=target?clamp(target.x+.20,x-1.13,x+1.22):standingX;
      const pz=target?(inspection===5?-1.06:-1.20):-.97;
      const dx=px-player.x,dz=pz-player.z;
      const step=Math.min(1,dt*(target?8:3.5)/Math.max(.005,Math.hypot(dx,dz)));
      player.x+=dx*step;player.z+=dz*step;
      avatar.animate(dt,player.x-previousX,player.z-previousZ,target);
      if(!target&&Math.hypot(dx,dz)<.10)avatar.face(Math.PI);
    }else avatar.animate(dt,player.x-previousX,player.z-previousZ);
    roomDoors.forEach(({panel},i)=>{
      const height=solved.includes(i)?3:0;
      panel.position.y+=(height-panel.position.y)*Math.min(1,dt*5.4);
    });
    const gateHeight=gateUnlocked?2.86:0;
    gate.position.y+=(gateHeight-gate.position.y)*Math.min(1,dt*3.6);
    lamps.forEach(({light},i)=>{
      const separation=Math.abs(lampPoints[i]-player.x);
      light.setEnabled(separation<11);
      light.intensity=.52;
    });
    skyDome.setEnabled(player.x>passage.gateX-1.8);
    updateView(dt);
    scene.render();
    const view=new B.Viewport(0,0,canvas.clientWidth,canvas.clientHeight);
    positionEquipmentTags(view);
    [...anchors,...clueAnchors].forEach(({point,node},i)=>{
      const depth=(point.x-camera.position.x)*Math.sin(yaw)+(point.z-camera.position.z)*Math.cos(yaw);
      const room=i<anchors.length?i+1:i-anchors.length+1;
      const wanted=inspection===null&&roomAt(player.x)===room;
      node.hidden=depth<.38||depth>18||!wanted;
      if(node.hidden)return;
      const p=B.Vector3.Project(point,B.Matrix.IdentityReadOnly,scene.getTransformMatrix(),view);
      node.hidden=p.x<50||p.x>canvas.clientWidth-50||p.y<49||p.y>canvas.clientHeight-55;
      if(!node.hidden)node.style.transform=`translate(${p.x}px,${p.y}px)`;
    });
  }
  const resize=new ResizeObserver(()=>engine.resize());resize.observe(canvas.parentElement);
  setSpawn(spawn.x,spawn.z);
  engine.runRenderLoop(tick);
  return {
    get position(){return player;},
    refreshView(){
      engine.resize();
      updateView(0);
      scene.render();
    },
    express:avatar.express,
    rest:avatar.rest,
    inspect, highlightPart,beginPart,movePart,endPart,
    bench(index){return benches[index];},
    keyboardPart(index,part,delta){
      if(inspection!==index)return;
      const bench=workData(),piece=bench.pieces[part];
      if(!piece)return;
      if(piece.axis==='place')bench.place(piece);
      else if(piece.axis==='preset')bench.preset(piece);
      else bench.slot(piece,bench.data.slots[piece.value]+delta);
      reachFor(piece,piece.axis==='place');
      event.mechanism(index,piece.axis==='place');
    },
    look(dx,dy){yaw+=dx*.0048;elevation=clamp(elevation+dy*.0035,.17,.65);},
    active(value){active=value;},
    status(next,finished,exitUnlocked=false,clues=[]){
      current=next;solved=finished;gateUnlocked=exitUnlocked;found=clues;
      clueLights.forEach((lamp,i)=>{
        lamp.material=found.includes(i)?green:amber;
        clueAnchors[i].node.textContent=found.includes(i)?'已讀紀錄':'調查紀錄';
      });
      lights.forEach((light,i)=>{light.material=solved.includes(i)?green:i===current?amber:standby;anchors[i].node.classList.toggle('done',solved.includes(i));});
      roomDoors.forEach(({indicator},i)=>{indicator.material=solved.includes(i)?green:i===current?amber:standby;});
      gateLight.material=gateUnlocked?green:current===10?amber:standby;
      exitMarker.textContent=gateUnlocked?'出口已開啟':'升降門';
    },
    reset(){inspect(null);benches.forEach(bench=>bench.reset());setSpawn(spawn.x,spawn.z);},
    resume(index){
      if(index>0)setSpawn(roomGates[index-1]+.65,-.26);
    },
    visitRoom(index){
      const {x,z}=stations[index];
      setSpawn(x,z);
    },
    resumeOutside(){
      setSpawn(passage.finishX,passage.z);
    }
  };
}
