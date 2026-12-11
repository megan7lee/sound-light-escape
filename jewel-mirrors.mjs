// Trace reflected viewing rays against the two finite mirror faces and the same
// octahedron used for the physical jewel on the bench.
const vertexSource=`
precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform mat4 worldViewProjection;
varying vec3 surface;
void main(){
  surface=(world*vec4(position,1.0)).xyz;
  gl_Position=worldViewProjection*vec4(position,1.0);
}
`;
const fragmentSource=`
precision highp float;
varying vec3 surface;
uniform vec3 eye, hinge, jewel;
uniform float halfAngle, side;

vec3 tangent(float s){return vec3(s*sin(halfAngle),0.0,cos(halfAngle));}
vec3 normal(float s){return vec3(-s*cos(halfAngle),0.0,sin(halfAngle));}

float mirrorHit(vec3 origin,vec3 ray,float s){
  vec3 n=normal(s);
  float denom=dot(ray,n);
  if(denom>=-0.0001)return 100.0;
  float hit=dot(hinge-origin,n)/denom;
  vec3 point=origin+ray*hit-hinge;
  float along=dot(point,tangent(s));
  if(hit>0.001&&along>=0.0&&along<=0.78&&abs(point.y)<0.225)return hit;
  return 100.0;
}

float jewelHit(vec3 origin,vec3 ray,out vec3 facet){
  vec3 scale=vec3(0.084,0.107,0.084);
  vec3 p=(origin-jewel)/scale,d=ray/scale;
  float tNear=0.0,tFar=100.0;
  for(int i=0;i<8;i++){
    float j=float(i);
    vec3 n=2.0*vec3(mod(j,2.0),mod(floor(j/2.0),2.0),floor(j/4.0))-1.0;
    float edge=1.0-dot(p,n), rate=dot(d,n);
    if(abs(rate)<0.0001){
      if(edge<0.0)return 100.0;
    }else{
      float t=edge/rate;
      if(rate>0.0)tFar=min(tFar,t);
      else if(t>tNear){
        tNear=t;
        facet=normalize(n/scale);
      }
    }
  }
  return tNear<=tFar&&tNear>0.0?tNear:100.0;
}

void main(){
  vec3 n=normal(side);
  vec3 viewRay=normalize(surface-eye);
  vec3 backdrop=mix(vec3(0.068,0.12,0.15),vec3(0.27,0.41,0.44),
    clamp((surface.y-hinge.y)*1.4+0.52,0.0,1.0));
  if(dot(viewRay,n)>=0.0){
    gl_FragColor=vec4(backdrop*0.44,1.0);
    return;
  }
  vec3 ray=reflect(viewRay,n), origin=surface+ray*0.001;
  float nextSide=-side;
  for(int bounce=0;bounce<7;bounce++){
    float mirror=mirrorHit(origin,ray,nextSide);
    vec3 facet=vec3(0.0,1.0,0.0);
    float gem=jewelHit(origin,ray,facet);
    if(gem<mirror){
      float light=max(0.0,dot(facet,normalize(vec3(-0.5,0.9,0.7))));
      vec3 gold=mix(vec3(0.57,0.25,0.06),vec3(1.0,0.89,0.54),light);
      gl_FragColor=vec4(mix(backdrop,gold,1.0-float(bounce)*0.065),1.0);
      return;
    }
    if(mirror>=100.0)break;
    origin+=ray*mirror;
    ray=reflect(ray,normal(nextSide));
    origin+=ray*0.001;
    nextSide=-nextSide;
  }
  gl_FragColor=vec4(backdrop,1.0);
}
`;

export function createJewelMirrors(B,scene,x,frame,amber,makeBox){
  const hinge=new B.Vector3(x,1.42,-2.43);
  const jewel=new B.Vector3(x,1.22,-2.01);
  const stone=B.MeshBuilder.CreatePolyhedron('中央真寶石',{type:1,size:1,sizeX:.084,sizeY:.107,sizeZ:.084},scene);
  stone.position.copyFrom(jewel);
  stone.material=amber;
  makeBox('寶石座',x,1.085,jewel.z,.22,.065,.19,frame);
  const mirrors=[-1,1].map(side=>{
    const mount=new B.TransformNode('可轉動鏡面',scene);
    mount.position.copyFrom(hinge);
    const border=makeBox('鏡框',side*.022,0,.39,.043,.50,.78,frame);
    border.parent=mount;
    const face=B.MeshBuilder.CreatePlane('寶石反射鏡面',{width:.78,height:.45},scene);
    face.rotation.y=Math.PI/2;
    face.position.z=.39;
    face.parent=mount;
    const material=new B.ShaderMaterial('寶石即時反射',scene,{vertexSource,fragmentSource},{
      attributes:['position'],uniforms:['world','worldViewProjection','eye','hinge','jewel','halfAngle','side']
    });
    material.backFaceCulling=false;
    material.setVector3('hinge',hinge);
    material.setVector3('jewel',jewel);
    material.setFloat('side',side);
    material.onBindObservable.add(()=>material.getEffect().setVector3('eye',scene.activeCamera.globalPosition));
    face.material=material;
    return {side,mount,material};
  });
  return angle=>{
    const half=angle*Math.PI/360;
    for(const {side,mount,material} of mirrors){
      mount.rotation.y=side*half;
      material.setFloat('halfAngle',half);
    }
  };
}
