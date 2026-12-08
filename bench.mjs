import { mirrorLayout, reflectedDirection, drawLab, rubberTools, rubberSeconds, drumTools, transmissionSeconds } from './labs.mjs?v=walk-on-clear';

const partsFrom=tools=>Object.entries(tools).map(([id,[label]])=>[label,id]);
const trays={
  0:{well:'橡皮筋琴架',parts:partsFrom(rubberTools)},
  1:{well:'敲擊區',parts:partsFrom(drumTools)}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createBenches(B, scene, stations, labs, makeBox, cylinder, materials){
  const {frame,edge,ivory,wood,blue,amber,green,standby}=materials;
  const vector=(x,y,z)=>new B.Vector3(x,y,z);
  const beamMat=new B.StandardMaterial('可見光路',scene);
  beamMat.emissiveColor=B.Color3.FromHexString('#ffd273');
  const reflectionMat=new B.StandardMaterial('藍色反射光路標示',scene);
  reflectionMat.emissiveColor=B.Color3.FromHexString('#79e9ff');
  reflectionMat.disableLighting=true;
  const lensMat=new B.StandardMaterial('發亮的燈芯',scene);
  lensMat.emissiveColor=B.Color3.FromHexString('#fff4c1');
  lensMat.disableLighting=true;
  beamMat.disableLighting=true;
  return stations.map(({x},index)=>{
    const lab=labs[index], choice=lab.choice;
    const darkCabinet=choice?.kind==='source';
    const toolbox=choice?{
      well:choice.well,parts:Object.entries(choice.options).map(([id,{label}])=>[label,id])
    }:trays[index];
    const data=structuredClone(lab.initial);
    const pieces=[], labels=[];
    let apply=()=>{},idle=()=>false;
    const box=(name,px,y,z,w,h,d,m)=>makeBox(name,x+px,y,z,w,h,d,m);
    const cyl=(name,px,y,z,d,h,m)=>cylinder(name,x+px,y,z,d,h,m,16);
    const joint=(name,px,y,z)=>{
      const node=new B.TransformNode(name,scene);
      node.position.set(x+px,y,z);return node;
    };
    function localBox(root,name,px,y,z,w,h,d,m){
      const mesh=makeBox(name,px,y,z,w,h,d,m);mesh.parent=root;return mesh;
    }
    function part(root,label,axis,value,tagOffset){
      const piece={root,label,axis,value,home:root.position.clone()};
      pieces.push(piece);labels.push({label,root,tagOffset});
      return piece;
    }
    function landmark(label,px,y,z,kind='target',visible){
      const root=joint(label,px,y,z);
      labels.push({label,root,kind,visible});
      return root;
    }
    function lamp(origin,target,label='光源'){
      const [px,y,z]=origin;
      const front=vector(px,y,z), direction=vector(...target).subtract(front).normalize();
      function barrel(name,d,length,offset,material){
        const {x:cx,y:cy,z:cz}=front.add(direction.scale(offset));
        const mesh=cyl(name,cx,cy,cz,d,length,material);
        mesh.rotationQuaternion=B.Quaternion.Identity();
        B.Quaternion.FromUnitVectorsToRef(B.Axis.Y,direction,mesh.rotationQuaternion);
      }
      const base=front.subtract(direction.scale(.118));
      box('光源底座',base.x,1.061,base.z,.33,.029,.31,edge);
      box('光源立架',base.x,(base.y+1.07)/2,base.z,.13,base.y-1.06,.13,frame);
      barrel('黃銅燈筒',.202,.225,-.137,frame);
      barrel('黃銅光圈',.245,.045,-.031,edge);
      barrel('發亮的燈芯',.153,.026,-.010,lensMat);
      box('燈筒電源指示',base.x,base.y+.092,base.z,.10,.020,.045,beamMat);
      landmark(label,base.x,base.y+.09,base.z,'source');
    }
    function beam(from,to,material=beamMat,width=.032,name='光束'){
      const rod=cyl(name,0,1.2,-1.9,width,1,material);
      return (a=from,b=to,visible=true)=>{
        const origin=vector(x+a[0],a[1],a[2]),end=vector(x+b[0],b[1],b[2]);
        const delta=end.subtract(origin);
        rod.setEnabled(visible&&delta.length()>.005);
        if(!rod.isEnabled())return;
        rod.position.copyFrom(origin.add(end).scale(.5));
        rod.scaling.y=delta.length();
        B.Quaternion.FromUnitVectorsToRef(B.Axis.Y,delta.normalize(),rod.rotationQuaternion??=B.Quaternion.Identity());
      };
    }
    function oscilloscope(){
      const raisedScreen=Boolean(choice);
      const screen=B.MeshBuilder.CreatePlane('工坊觀測屏',{
        width:raisedScreen?2.54:2.45,height:.69
      },scene);
      screen.position.set(x,raisedScreen?1.78:1.67,raisedScreen?-2.29:-2.51);
      screen.rotation.set(Math.PI*.055,Math.PI,0);
      const display=new B.StandardMaterial('觀測屏',scene);
      const texture=new B.DynamicTexture('波形',{width:1240,height:340},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
      display.emissiveTexture=texture;display.disableLighting=true;display.backFaceCulling=false;
      screen.material=display;
      return (phase=0)=>{
        drawLab(texture.getContext(),lab.draw(data),1240,340,phase);
        texture.update();
      };
    }
    box('機關底盤',0,1.007,-1.91,2.38,.08,1.12,frame);
    box('銅桌刻線',0,1.054,-1.365,2.22,.014,.025,edge);

    let well=null;
    if(toolbox){
      well=joint(toolbox.well,.04,1.11,darkCabinet?-1.98:-1.84);
      localBox(well,'插槽底座',0,-.055,0,.59,.047,.38,wood);
      const rimHeight=darkCabinet?-.031:-.019;
      for(const side of [-1,1])localBox(well,'發光卡槽',side*.285,rimHeight,0,.022,.018,.38,amber);
      for(const side of [-1,1])localBox(well,'發光卡槽',0,rimHeight,side*.18,.59,.018,.022,amber);
      if(!darkCabinet)labels.push({label:toolbox.well,root:well,well:true,tagOffset:choice?[0,-.075,.19]:null});
      const monitor=oscilloscope();
      const count=toolbox.parts.length;
      toolbox.parts.forEach(([label,value],i)=>{
        const px=(i-(count-1)*.5)*(darkCabinet?.60:.55);
        const root=joint(label,px,1.113,-1.53);
        const color=i===0?blue:i===1?amber:wood;
        if(index===0){
          if(value==='靜止'){
            localBox(root,'止振夾握柄',0,.08,0,.13,.15,.11,edge);
            localBox(root,'止振夾夾口',0,.035,.055,.25,.052,.14,color);
          }else{
            const padded=value==='減振';
            localBox(root,label,0,.036,0,padded?.30:.24,padded?.078:.047,.17,color);
          }
        }else if(index===1){
          localBox(root,label,0,.03,0,.39,.053,.071,color).rotation.y=.35;
          localBox(root,'鼓槌頭',.17,.047,-.061,.066+drumTools[value][1]*.002,.092,.12,color);
        }else{
          const material=[blue,amber,green,ivory][i];
          localBox(root,label,0,.044,0,.34,.063,.20,frame);
          localBox(root,'試驗標本',0,.086,0,.29,.035,.16,material);
        }
        part(root,label,'place',value,darkCabinet?[0,-.05,.27]:null);
      });
      let effect=()=>{};
      if(index===0){
        for(const side of [-1,1])box('琴橋',side*.47,1.17,-2.12,.075,.23,.22,edge);
        const strings=[-2.20,-2.12,-2.04].map(z=>box('橡皮筋',0,1.28,z,.90,.018,.022,ivory));
        let started=0,lastDraw=0;
        effect=animate=>{
          if(!animate&&data.vibration)return;
          const amplitude=rubberTools[data.mode][1];
          started=animate&&amplitude?performance.now()/1000:0;
          data.vibration=started?amplitude:0;
          lastDraw=0;
          if(!started)strings.forEach(string=>{string.rotation.z=0;});
        };
        idle=time=>{
          if(!started)return false;
          const decay=Math.max(0,1-(time-started)/rubberSeconds);
          data.vibration=rubberTools[data.mode][1]*decay;
          strings.forEach((string,i)=>{string.rotation.z=Math.sin(time*43+i)*data.vibration*.0032;});
          if(!decay)started=0;
          if(decay&&time-lastDraw<.07)return false;
          lastDraw=time;
          monitor();
          return true;
        };
      }else if(index===1){
        const drum=cyl('鼓身',0,1.19,-2.11,.59,.28,wood);
        drum.scaling.z=.85;
        cyl('鼓面',0,1.344,-2.11,.60,.027,ivory).scaling.z=.85;
      }else if(choice){
        const medium=choice.kind==='medium';
        const lampIndicator=box('測試狀態燈',darkCabinet?1.02:.78,1.15,-2.12,.13,.16,.13,standby);
        let show=()=>{};
        if(choice.kind==='medium'||choice.kind==='phone'){
          const phone=choice.kind==='phone';
          for(const side of [-1,1]){
            const terminal=cyl(phone?'紙杯':'聲音測試器',side*.73,1.19,-2.08,.24,.29,ivory);
            if(phone)terminal.rotation.z=Math.PI/2;
          }
          if(!phone){
            landmark('發聲端',.79,1.26,-2.08,'source');
            landmark('聆聽端',-.79,1.26,-2.08);
          }
          const left=[-.59,1.20,-2.08],right=[.59,1.20,-2.08];
          const cord=beam(left,right,amber,.034,'連接線或傳聲介質');
          const waterRoute=phone?null:beam(left,right,reflectionMat,.047,'水中傳聲路徑');
          const airRoute=phone?null:beam(left,right,ivory,.022,'空氣傳聲路徑');
          const endCord=beam(left,right,amber,.034,'第二段連接線');
          const movingSignal=cyl('傳送中的振動',0,1.25,-2.08,.074,.085,reflectionMat);
          const clip=box('捏住線的手指模型',0,1.19,-2.08,.13,.15,.10,ivory);
          show=(phase,running)=>{
            const mode=data.mode;
            const connected=phone?mode==='taut':mode&&mode!=='vacuum';
            const segmented=phone&&(mode==='broken'||mode==='loose');
            const midpoint=mode==='loose'?[0,1.08,-2.08]:[-.12,1.20,-2.08];
            cord(left,segmented?midpoint:right,phone?Boolean(mode):mode==='wood');
            waterRoute?.(left,right,mode==='water');
            airRoute?.(left,right,mode==='air');
            endCord(mode==='broken'?[.12,1.20,-2.08]:midpoint,right,segmented);
            clip.setEnabled(mode==='held');
            movingSignal.setEnabled(Boolean(connected&&running));
            movingSignal.position.x=x+(phone?1:-1)*(-.57+1.14*phase);
            lampIndicator.material=connected&&(phone||phase>=1)?green:standby;
          };
        }else if(darkCabinet){
          const stone=box('暗櫃石牌',.61,1.235,-2.08,.28,.32,.09,standby);
          const light=beam([.18,1.25,well.position.z],[.61,1.25,-2.029],beamMat,.028,'照到石牌的光');
          box('暗櫃背景',.31,1.24,-2.26,.91,.34,.054,frame);
          show=(phase,running)=>{
            const lit=Boolean(data.mode&&(data.mode==='lamp'||(running&&phase<.44)));
            stone.material=lit?ivory:standby;
            light(undefined,undefined,lit);
            lampIndicator.material=lit?green:standby;
          };
        }else if(choice.kind==='mirrors'){
          const mirrors=[-1,1].map(side=>{
            const jointNode=joint('可轉動鏡面',0,1.14,-2.22);
            localBox(jointNode,'鏡框',0,.17,.245,.079,.36,.49,edge);
            localBox(jointNode,'亮面',-side*.046,.17,.245,.019,.31,.43,reflectionMat);
            return jointNode;
          });
          cyl('中央寶石',0,1.17,-1.99,.13,.17,amber);
          show=()=>{
            const half=Number(data.mode||90)*Math.PI/360;
            mirrors.forEach((mount,i)=>{mount.rotation.y=i===0?-half:half;});
          };
        }
        let started=0,lastDraw=0;
        effect=animate=>{
          lampIndicator.material=data.mode?green:standby;
          started=animate?performance.now()/1000:0;
          lastDraw=0;
          if(medium)data.transmission=animate?0:data.transmission??0;
          show(medium?data.transmission:0,animate);
        };
        idle=now=>{
          if(!started||now-lastDraw<.07)return false;
          lastDraw=now;
          const elapsed=now-started;
          if(medium){
            const duration=transmissionSeconds(data.mode);
            const phase=Math.min(1,elapsed/duration);
            const arrived=data.transmission<1&&phase>=1;
            data.transmission=phase;
            show(phase,phase<1);
            monitor(phase);
            if(phase>=1||(!Number.isFinite(duration)&&elapsed>=1))started=0;
            return arrived?'arrived':'transmitting';
          }
          const animationDuration=choice.kind==='source'?2.6:1.75;
          const running=elapsed<animationDuration;
          const phase=choice.kind==='source'?Math.min(.95,elapsed/animationDuration):elapsed%1.2/1.2;
          show(phase,running);
          monitor(running?phase:.95);
          if(!running)started=0;
          return false;
        };
      }
      apply=animate=>{effect(animate);monitor();};
    }else if(index===5){
      lamp([-.88,1.35,-1.85],[-.53,1.35,-1.85]);
      for(let i=0;i<3;i++){
        const px=-.53+i*.46;
        const root=joint(lab.sliders[i][0],px,1.35,-1.85);
        for(const side of [-1,1]){
          localBox(root,'孔板',0,side*.145,0,.066,.20,.30,ivory);
          localBox(root,'孔緣',0,0,side*.109,.066,.098,.082,edge);
        }
        part(root,lab.sliders[i][0],'y',i);
      }
      const screen=box('光屏',.94,1.35,-1.85,.06,.51,.41,ivory);
      const blockedSpot=box('白屏被遮住的部分',.898,1.35,-1.85,.012,.19,.19,frame);
      landmark('白屏',.94,1.57,-1.85);
      const origins=[-.88,-.53,-.07,.39],ends=[-.53,-.07,.39,.91];
      const rays=origins.map((px,i)=>beam([px,1.35,-1.85],[ends[i],1.35,-1.85]));
      apply=()=>{
        pieces.forEach((piece,i)=>{piece.root.position.y=1.35+(50-data.slots[i])*.0048;});
        let reaches=true;
        rays.forEach((ray,i)=>{
          ray(undefined,undefined,reaches);
          if(i<3)reaches&&=Math.abs(data.slots[i]-50)<=5;
        });
        screen.material=reaches?green:ivory;
        blockedSpot.setEnabled(!reaches);
      };
    }else if(index===6){
      const {source,mirror,target}=mirrorLayout;
      const height=1.46;
      const start=[source.x,height,source.z],center=[mirror.x,height,mirror.z],end=[target.x,height,target.z];
      const mount=joint('鏡面',mirror.x,1.25,mirror.z);
      localBox(mount,'鏡框',0,.18,-.047,.49,.39,.093,edge);
      localBox(mount,'鏡面',0,.18,-.012,.41,.32,.022,blue);
      part(mount,'鏡面','rotate',0);
      cyl('鏡座',mirror.x,1.09,mirror.z,.36,.075,wood);
      lamp(start,center);
      let lit=false;
      landmark('牆上感應點',target.x-.08,height+.25,target.z,'target',()=>!lit);
      landmark('感應點已亮起',target.x-.08,height+.25,target.z,'target',()=>lit);
      box('牆上感應器底板',target.x+.05,height,target.z,.09,.49,.49,frame);
      const rim=cyl('感應器環形外框',target.x+.03,height,target.z,.40,.064,edge);
      rim.rotation.z=Math.PI/2;
      const receptor=cyl('圓形感應燈',target.x+.009,height,target.z,.28,.036,standby);
      receptor.rotation.z=Math.PI/2;
      const litMaterial=new B.StandardMaterial('感應器亮綠燈',scene);
      litMaterial.emissiveColor=B.Color3.FromHexString('#85ffae');
      litMaterial.disableLighting=true;
      landmark('入射光',source.x*.5,height+.16,(source.z+mirror.z)/2,'source');
      const reflectionLabel=landmark('反射光',target.x*.5,height+.18,(target.z+mirror.z)/2,'target');
      beam(start,center)();
      const reflected=beam(center,end,reflectionMat,.034,'反射光');
      apply=()=>{
        const angle=data.slots[0];
        mount.rotation.y=angle*Math.PI/180;
        const ray=reflectedDirection(angle);
        const length=Math.min((target.x-mirror.x)/ray.x,ray.z>0?(-1.08-mirror.z)/ray.z:Infinity);
        const tip=[mirror.x+ray.x*length,height,mirror.z+ray.z*length];
        reflected(center,tip);
        reflectionLabel.position.set(x+(mirror.x+tip[0])*.5,height+.17,(mirror.z+tip[2])*.5);
        lit=lab.result.test(data);
        receptor.material=lit?litMaterial:standby;
      };
    }
    lab.presets?.forEach(([label,values],i)=>{
      const root=joint(label,(i-1.5)*.55,1.087,-1.49);
      localBox(root,'試驗設定木座',0,0,0,.40,.046,.21,edge);
      localBox(root,'試驗設定按鍵',0,.045,0,.30,.047,.15,blue);
      part(root,label,'preset',values);
    });
    apply();
    function place(piece,animate=true){
      for(const other of pieces)other.root.position.copyFrom(other.home);
      piece.root.position.set(well.position.x,1.13,well.position.z);
      data.mode=piece.value;
      if(!data.seen.includes(piece.value))data.seen.push(piece.value);
      apply(animate);
    }
    return {
      data,pieces,labels,well,idle,
      reset(){
        Object.assign(data,structuredClone(lab.initial));
        for(const piece of pieces)piece.root.position.copyFrom(piece.home);
        apply();
      },
      place,
      preset(piece){
        data.slots=piece.value.slice();
        apply();
      },
      slot(piece,value){
        const [,min,max,step]=lab.sliders[piece.value];
        data.slots[piece.value]=clamp(Math.round(value/step)*step,min,max);
        apply();
      },
      undo(){
        for(const piece of pieces)piece.root.position.copyFrom(piece.home);
        if(well&&data.mode){
          const placed=pieces.find(piece=>piece.value===data.mode);
          if(placed&&data.seen.includes(data.mode))place(placed,false);
        }
        apply();
      }
    };
  });
}
