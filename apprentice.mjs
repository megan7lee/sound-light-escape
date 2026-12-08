import { expressions } from './expressions.mjs';

export function createApprentice(B,scene){
  const vector=(x,y,z)=>new B.Vector3(x,y,z);
  const material=(name,hex,glow)=>{
    const surface=new B.StandardMaterial(name,scene);
    surface.diffuseColor=B.Color3.FromHexString(hex);
    surface.specularColor=B.Color3.FromHexString('#292029');
    if(glow)surface.emissiveColor=B.Color3.FromHexString(glow);
    return surface;
  };
  const coat=material('苔綠工作服','#33665f');
  const apron=material('赭紅皮圍裙','#784133');
  const boots=material('深棕皮革','#322831');
  const skin=material('暖膚色','#dfaa81');
  const hair=material('深栗髮','#382329');
  const brass=material('黃銅配件','#c49a60');
  const paper=material('帆布與書頁','#dfc49a');
  const jewel=material('琥珀礦章','#f6af59','#66341d');
  const eyes=material('深褐眼睛','#29202b');
  const blush=material('暖紅','#ad6558');
  const root=new B.TransformNode('工坊學徒 琥珀',scene);
  const pivot=(name,parent,x,y,z)=>{
    const node=new B.TransformNode(name,scene);
    node.parent=parent;node.position.set(x,y,z);return node;
  };
  function part(name,parent,x,y,z,w,h,d,surface,shape='round'){
    const meshes=B.MeshBuilder;
    const mesh=shape==='box'?meshes.CreateBox(name,{size:1},scene)
      :shape==='taper'?meshes.CreateCylinder(name,{height:1,diameterTop:.64,diameterBottom:1,tessellation:16},scene)
      :meshes.CreateSphere(name,{diameter:1,segments:18},scene);
    mesh.parent=parent;mesh.position.set(x,y,z);mesh.scaling.set(w,h,d);mesh.material=surface;
    return mesh;
  }
  const oval=(...args)=>part(...args);
  const pa=(name,parent,x,y,z,w,h,d,surface)=>part(name,parent,x,y,z,w,h,d,surface,'box');
  const tapered=(name,parent,x,y,z,w,h,d,surface)=>part(name,parent,x,y,z,w,h,d,surface,'taper');
  const body=pivot('身體',root,0,.64,0);
  const legs=[-1,1].map(side=>{
    const leg=pivot('腿',root,side*.116,.61,0);
    oval('工作褲',leg,0,-.18,0,.17,.48,.20,coat);
    oval('短靴',leg,0,-.46,0,.18,.29,.22,boots);
    oval('短靴鞋頭',leg,0,-.54,.051,.19,.14,.29,boots);
    oval('鞋扣',leg,0,-.42,.108,.081,.043,.039,brass);
    return leg;
  });
  oval('外套',body,0,.23,0,.50,.55,.31,coat);
  tapered('皮革圍裙',body,0,.178,.10,.35,.52,.16,apron);
  oval('立領',body,0,.506,.012,.23,.09,.23,paper);
  oval('頸部',body,0,.591,0,.122,.16,.13,skin);
  for(const side of [-1,1]){
    const strap=pa('皮圍裙肩帶',body,side*.114,.376,.135,.046,.26,.04,apron);
    strap.rotation.z=side*.23;
    oval('肩帶黃銅釦',body,side*.086,.297,.168,.036,.036,.025,brass);
    const rearStrap=pa('背後交叉的圍裙肩帶',body,side*.038,.267,-.143,.041,.37,.037,apron);
    rearStrap.rotation.z=side*.39;
  }
  pa('工具口袋',body,0,.108,.178,.20,.14,.04,apron);
  const badge=oval('火色晶石徽章',body,.138,.404,.166,.071,.088,.048,jewel);
  badge.rotation.z=.22;
  const waist=pa('腰帶',body,0,.111,.10,.39,.045,.169,boots);
  waist.rotation.x=.04;
  oval('背面腰帶',body,0,.112,-.114,.38,.068,.093,boots);
  const head=pivot('頭部',body,0,.748,0);
  oval('後髮',head,0,.026,-.062,.409,.447,.346,hair);
  oval('臉',head,0,-.011,.037,.330,.358,.300,skin);
  const faceParts=[];
  for(const side of [-1,1]){
    oval('耳朵',head,side*.158,-.039,.062,.072,.114,.070,skin);
    oval('黃銅耳飾',head,side*.171,-.080,.096,.036,.047,.027,brass);
    const pupil=oval('眼睛',head,side*.069,.012,.169,.047,.054,.030,eyes);
    const glint=oval('眼睛高光',head,side*.068-.006,.024,.185,.012,.015,.008,paper);
    oval('臉頰',head,side*.091,-.055,.164,.052,.022,.017,blush);
    const brow=oval('眉毛',head,side*.074,.063,.174,.062,.017,.018,hair);
    faceParts.push({side,pupil,glint,brow});
  }
  oval('鼻尖',head,0,-.042,.182,.045,.043,.040,skin);
  const mouth=oval('嘴巴',head,0,-.096,.177,.056,.017,.014,eyes);
  const teeth=oval('微笑亮面',head,0,-.088,.186,.042,.010,.008,paper);
  let mood=expressions.focused;
  function express(value){
    mood=expressions[value];
    for(const {side,pupil,glint,brow} of faceParts){
      pupil.scaling.y=.054*mood.eye;
      glint.setEnabled(value!=='happy');
      glint.position.y=value==='discovery'?.031:.024;
      brow.rotation.z=mood.brow[side<0?0:1]*side*3;
      brow.position.y=value==='discovery'?.083:.064;
    }
    mouth.scaling.x={neutral:.056,pursed:.037,open:.042,frown:.061,smile:.084}[mood.mouth];
    mouth.scaling.y={neutral:.013,pursed:.018,open:.044,frown:.013,smile:.032}[mood.mouth];
    mouth.rotation.z=value==='puzzled'?-.29:value==='thinking'?.19:0;
    teeth.setEnabled(value==='happy');
  }
  express('focused');
  oval('側分短髮',head,-.033,.123,.10,.303,.168,.233,hair).rotation.z=.25;
  oval('鬢髮',head,-.144,.045,.094,.106,.227,.130,hair).rotation.z=-.21;
  oval('髮髻',head,0,.055,-.210,.200,.171,.153,hair);
  oval('青綠工作帽',head,.022,.197,-.039,.408,.125,.342,coat).rotation.z=-.13;
  oval('帽上黃銅扣',head,.126,.197,.085,.051,.050,.029,brass);

  const left=pivot('持筆記的左臂',body,-.237,.395,.004);
  left.rotation.z=-.18;left.rotation.x=-.22;
  oval('左袖',left,0,-.151,0,.148,.36,.169,coat);
  oval('左手',left,0,-.34,.079,.102,.131,.096,skin);
  const book=pa('工坊手帳',left,.02,-.31,.124,.15,.207,.055,apron);
  book.rotation.z=-.22;
  const pages=pa('手帳書口',left,.028,-.31,.159,.124,.177,.026,paper);
  pages.rotation.z=-.22;
  const right=pivot('右臂',body,.240,.392,0);
  oval('右袖',right,0,-.097,0,.154,.24,.17,coat);
  const forearm=pivot('右前臂',right,0,-.195,0);
  oval('袖口',forearm,0,-.071,0,.115,.18,.132,coat);
  oval('右手',forearm,0,-.19,0,.103,.130,.078,skin);
  oval('拇指',forearm,-.047,-.165,.015,.045,.071,.047,skin);

  const shadow=material('入口柔和陰影','#231b22');
  shadow.alpha=.36;
  oval('腳下陰影',root,0,.013,0,.60,.018,.45,shadow);
  let time=0,stride=0,restThinking=false;
  return {
    position:root.position,
    face(yaw){root.rotation.y=yaw;},
    express,
    rest(value){restThinking=value;},
    animate(dt,dx,dz,reach=null){
      const travel=Math.hypot(dx,dz);
      const walking=travel>.001;
      if(walking||reach){
        const direction=reach?Math.PI:Math.atan2(dx,dz);
        const delta=direction-root.rotation.y;
        root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*14);
      }
      time+=dt;
      stride+=travel*9.5;
      const swing=walking?Math.sin(stride)*.59:0;
      for(let i=0;i<legs.length;i++)legs[i].rotation.x+=(swing*(i===0?1:-1)-legs[i].rotation.x)*Math.min(1,dt*19);
      body.position.y=.64+(walking?Math.abs(Math.sin(stride))*.044:Math.sin(time*2.3)*.009);
      const chinPose=restThinking&&!walking&&!reach;
      head.rotation.z=mood.tilt+(walking?.015:.035+Math.sin(time*1.4)*.022);
      head.rotation.x=chinPose?.11+Math.sin(time*1.8)*.038:0;
      right.rotation.x+=(-swing*.84-right.rotation.x)*Math.min(1,dt*13);
      right.rotation.z=.13;
      left.rotation.x=-.22+swing*.26;
      forearm.rotation.x=-.11-Math.abs(swing)*.23;
      forearm.rotation.z=.06;
      body.rotation.x+=( (reach?.32:0)-body.rotation.x)*Math.min(1,dt*14);
      if(reach||chinPose){
        body.computeWorldMatrix(true);
        const local=chinPose?new B.Vector3(.065,.656,.185)
          :B.Vector3.TransformCoordinates(reach,body.getWorldMatrix().clone().invert());
        const shoulder=right.position;
        const toItem=local.subtract(shoulder);
        const distance=Math.min(.383,Math.max(.065,toItem.length()));
        const direction=toItem.normalize();
        const hinge=new B.Vector3(.74,-.46,-.45);
        const outward=hinge.subtract(direction.scale(B.Vector3.Dot(hinge,direction))).normalize();
        const first=.195,second=.19;
        const projection=(first*first-second*second+distance*distance)/(2*distance);
        const elbow=direction.scale(projection).add(outward.scale(Math.sqrt(Math.max(0,first*first-projection*projection))));
        const lower=direction.scale(distance).subtract(elbow).normalize();
        B.Quaternion.FromUnitVectorsToRef(B.Axis.Y.scale(-1),elbow.normalize(),right.rotationQuaternion??=B.Quaternion.Identity());
        const lowerLocal=B.Vector3.Zero();
        lower.rotateByQuaternionToRef(right.rotationQuaternion.conjugate(),lowerLocal);
        B.Quaternion.FromUnitVectorsToRef(B.Axis.Y.scale(-1),lowerLocal,forearm.rotationQuaternion??=B.Quaternion.Identity());
      }else{
        right.rotationQuaternion=forearm.rotationQuaternion=null;
      }
    }
  };
}
