// Each tabletop sample has a silhouette that matches what it represents.
export function createPropModels(B,scene,makeBox,cylinder,materials){
  const {frame,edge,ivory,wood,blue,amber,green}=materials;
  const vec=(x,y,z)=>new B.Vector3(x,y,z);
  function material(name,hex,opacity=1){
    const surface=new B.StandardMaterial(name,scene);
    surface.diffuseColor=B.Color3.FromHexString(hex);
    surface.emissiveColor=surface.diffuseColor.scale(.30);
    surface.alpha=opacity;
    return surface;
  }
  const sky=material('空氣圖示','#bcf7ff'),clear=material('透明容器','#bae7ec',.25);
  const aqua=material('水樣','#299be2',.90),bark=material('木材外皮','#69402b');
  const grain=material('切面年輪','#934d31'),cream=material('淺色切面','#e6ae6c');
  const red=material('警示紅','#c93d40'),mint=material('出口導引綠','#57e8a2');
  const gem=material('翠綠寶石','#2ad4a6'),purple=material('燈串紫','#d38ef4');
  const leaf=material('青蛙綠','#8cc454'),brown=material('蟬棕','#a56e4c');

  return function model(root,kind,value){
    const block=(name,x,y,z,w,h,d,mat)=>{
      const mesh=makeBox(name,x,y,z,w,h,d,mat);mesh.parent=root;return mesh;
    };
    const disc=(name,x,y,z,d,h,mat)=>{
      const mesh=cylinder(name,x,y,z,d,h,mat,24);mesh.parent=root;return mesh;
    };
    function oval(name,x,y,z,w,h,d,mat,segments=12){
      const mesh=B.MeshBuilder.CreateSphere(name,{diameterX:w,diameterY:h,diameterZ:d,segments},scene);
      mesh.position.set(x,y,z);mesh.parent=root;mesh.material=mat;return mesh;
    }
    function line(name,points,radius,mat){
      const mesh=B.MeshBuilder.CreateTube(name,{path:points.map(point=>vec(...point)),radius,tessellation:8,cap:B.Mesh.CAP_ALL},scene);
      mesh.parent=root;mesh.material=mat;return mesh;
    }
    const base=(mat=frame)=>disc('樣本底座',0,.008,0,.35,.033,mat);
    if(kind==='animal'){
      if(value==='cricket'||value==='cicada'){
        const cricket=value==='cricket',coat=cricket?green:brown;
        oval('身體',0,.095,-.045,.13,.12,.27,coat);
        oval('頭部',0,.105,.087,.12,.105,.105,coat);
        for(const side of [-1,1]){
          oval('眼睛',side*.037,.139,.121,.032,.031,.024,frame);
          oval('翅膀',side*.049,.139,-.065,cricket?.061:.105,.035,.22,cricket?wood:ivory);
          line('觸角',[[side*.032,.135,.116],[side*.068,.17,.151],[side*.11,.171,.165]],.009,frame);
          line('足',[[side*.045,.09,-.025],[side*.115,.10,cricket?-.07:-.035],[side*.167,.022,cricket?-.15:.026]],.014,coat);
        }
      }else if(value==='frog'){
        oval('青蛙身體',0,.088,-.035,.238,.16,.25,leaf);
        oval('青蛙頭部',0,.13,.067,.22,.136,.135,leaf);
        for(const side of [-1,1]){
          oval('眼眶',side*.061,.191,.08,.075,.074,.065,leaf);
          oval('眼睛',side*.061,.198,.107,.043,.046,.024,ivory);
          oval('瞳孔',side*.061,.199,.12,.024,.029,.011,frame);
          oval('後腿',side*.099,.064,-.057,.108,.069,.17,green);
        }
      }else if(value==='bird'){
        oval('大山雀黃色胸腹',0,.10,0,.17,.17,.24,amber);
        oval('大山雀黑頭',0,.201,.057,.13,.132,.13,frame);
        for(const side of [-1,1]){
          oval('白色臉頰',side*.054,.197,.062,.029,.053,.060,ivory);
          oval('翅膀',side*.075,.134,-.043,.061,.09,.18,blue);
          oval('翅帶',side*.099,.137,-.039,.018,.038,.08,ivory);
        }
        oval('鳥喙',0,.192,.124,.052,.035,.084,edge);
        block('尾羽',0,.107,-.145,.082,.042,.139,frame).rotation.x=.19;
      }
    }else if(kind==='medium'){
      if(value==='air'){
        base();
        for(const [length,height,z] of [[.29,.12,.02],[.22,.19,-.035],[.19,.066,.057]]){
          line('風紋',[[-length/2,height,z],[-length*.08,height,z],[length*.23,height,z],[length*.47,height+.018,z],[length*.46,height+.048,z]],.012,sky);
        }
      }else if(value==='water'){
        base();
        disc('清水',0,.091,0,.207,.145,aqua);
        disc('水面',0,.165,0,.21,.009,sky);
        disc('透明水杯',0,.12,0,.236,.22,clear);
        disc('杯緣',0,.234,0,.24,.014,blue);
      }else if(value==='wood'){
        disc('短原木',0,.105,0,.186,.30,bark).rotation.z=Math.PI/2;
        for(const [x,d,mat] of [[.153,.161,cream],[.157,.116,grain],[.161,.089,cream],[.165,.045,grain]]){
          disc('木材切面年輪',x,.106,0,d,.005,mat).rotation.z=Math.PI/2;
        }
        for(const z of [-.05,.025,.061])line('木紋',[[-.13,.181,z],[.01,.187,z],[.137,.171,z]],.009,grain);
      }else if(value==='vacuum'){
        base();
        disc('真空罩密封底環',0,.037,0,.253,.026,edge);
        oval('空的透明真空罩',0,.125,0,.225,.19,.225,clear);
        disc('抽氣接頭',0,.222,0,.086,.036,frame);
        disc('抽氣接頭黃銅帽',0,.246,0,.063,.023,edge);
      }
    }else if(kind==='source'){
      if(value==='gem'){
        const crystal=B.MeshBuilder.CreatePolyhedron('切面寶石',{type:1,size:.125},scene);
        crystal.position.y=.103;crystal.scaling.set(1,.84,.81);crystal.parent=root;crystal.material=gem;
      }else if(value==='mirror'){
        oval('鏡框',0,.047,0,.29,.051,.21,edge);
        oval('鏡面',0,.075,0,.249,.02,.174,blue);
        line('鏡面斜光紋',[[-.049,.087,.044],[.049,.087,-.034]],.009,ivory);
      }else if(value==='lamp'){
        for(const [x,d,h,mat] of [[-.034,.108,.22,frame],[.099,.144,.092,edge],[.145,.108,.017,amber]]){
          disc('手電筒',x,.084,0,d,h,mat).rotation.z=Math.PI/2;
        }
        block('電源開關',0,.144,0,.068,.024,.041,red);
      }else if(value==='coin'){
        disc('銅片',0,.029,0,.239,.046,edge);
        disc('幣面',0,.055,0,.19,.008,cream);
        disc('幣面壓印',0,.061,0,.075,.008,grain);
      }
    }else if(kind==='signal'){
      if(value==='alarm'){
        base(red);
        oval('警示鈴罩',0,.103,0,.23,.17,.23,edge);
        disc('鈴口',0,.056,0,.252,.029,edge);
        oval('鈴頂',0,.199,0,.064,.049,.064,red);
      }else if(value==='beacon'){
        base();
        block('指示燈燈箱',0,.111,0,.29,.16,.087,frame);
        block('出口綠色燈面',0,.114,.049,.26,.131,.017,mint);
        line('出口箭頭',[[-.08,.116,.063],[.076,.116,.063]],.011,ivory);
        line('箭頭尖端',[[.033,.147,.063],[.08,.116,.063],[.032,.084,.063]],.011,ivory);
      }else if(value==='garland'){
        const bulbs=[[-.161,.143,0],[-.09,.078,.032],[0,.057,.044],[.09,.078,.032],[.161,.143,0]];
        line('燈串電線',bulbs,.013,frame);
        bulbs.forEach(([x,y,z],i)=>oval('彩色小燈泡',x,y-.012,z,.059,.079,.059,[purple,amber,mint,red,sky][i]));
      }else if(value==='music'){
        block('木音樂盒',0,.062,0,.28,.125,.203,wood);
        block('音樂盒蓋',0,.158,-.086,.29,.152,.021,edge).rotation.x=-.27;
        disc('滾筒',0,.137,0,.083,.185,edge).rotation.z=Math.PI/2;
        for(const x of [-.069,-.027,.027,.069])block('滾筒撥針',x,.184,0,.009,.019,.015,ivory);
      }
    }else if(kind==='phone'){
      const y=.104,z=.015;
      for(const side of [-1,1]){
        const cup=disc('縮小的紙杯',side*.134,y,z,.104,.079,ivory);
        cup.rotation.z=Math.PI/2;
        disc('杯口',side*.175,y,z,.084,.011,frame).rotation.z=Math.PI/2;
      }
      if(value==='loose')line('垂下的線',[[-.094,y,z],[-.054,.057,z],[0,.024,z],[.054,.057,z],[.094,y,z]],.013,amber);
      else if(value==='broken'){
        line('斷線左段',[[-.096,y,z],[-.037,.066,z]],.013,amber);
        line('斷線右段',[[.043,.061,z],[.096,y,z]],.013,amber);
      }else{
        line('繃直的線',[[-.096,y,z],[.096,y,z]],.013,amber);
        if(value==='held'){
          oval('捏住線的指尖',0,y+.022,z,.071,.045,.073,red);
          oval('捏住線的指尖',0,y-.025,z,.071,.046,.073,red);
        }
      }
    }else if(kind==='mirrors'){
      base();
      const half=Number(value)*Math.PI/360;
      for(const side of [-1,1]){
        const centerX=side*.087*Math.sin(half),centerZ=.087*Math.cos(half)-.09;
        const angle=-side*(Math.PI/2-half);
        block('小鏡框',centerX,.103,centerZ,.174,.153,.025,edge).rotation.y=angle;
        block('小鏡面',centerX+Math.sin(angle)*.013,.104,centerZ+Math.cos(angle)*.013,.151,.129,.016,blue).rotation.y=angle;
      }
      oval('展臺寶石',0,.053,.077,.063,.076,.063,gem);
    }
  };
}
