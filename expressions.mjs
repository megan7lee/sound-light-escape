export const expressions={
  focused:{label:'專注',eye:1,brow:[.09,.09],mouth:'neutral',tilt:0},
  thinking:{label:'思考',eye:.72,brow:[.24,-.08],mouth:'pursed',tilt:-.12},
  discovery:{label:'靈光一閃',eye:1.23,brow:[.0,.0],mouth:'open',tilt:.06},
  puzzled:{label:'困惑',eye:.88,brow:[-.33,-.25],mouth:'frown',tilt:.12},
  happy:{label:'開心',eye:.43,brow:[.12,.12],mouth:'smile',tilt:-.03}
};

export function drawPortrait(canvas,state){
  const ctx=canvas.getContext('2d'),expression=expressions[state];
  const {eye,brow,mouth,tilt}=expression;
  function ellipse(x,y,rx,ry,color,angle=0){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
  }
  function curve(color,width,points){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();
    ctx.moveTo(...points[0]);
    if(points.length===3)ctx.quadraticCurveTo(...points[1],...points[2]);
    else ctx.lineTo(...points[1]);
    ctx.stroke();
  }
  ctx.clearRect(0,0,128,128);
  const background=ctx.createLinearGradient(0,0,128,128);
  background.addColorStop(0,'#41605e');background.addColorStop(1,'#211a23');
  ctx.fillStyle=background;ctx.fillRect(0,0,128,128);
  ellipse(64,129,41,27,'#32645d');ellipse(64,107,16,13,'#e2c197');
  ctx.save();
  ctx.translate(64,66);ctx.rotate(tilt);ctx.translate(-64,-66);
  ellipse(94,71,17,27,'#30232b');ellipse(63,62,39,42,'#39272a');
  ellipse(34,73,10,13,'#dda479');ellipse(94,73,10,13,'#dda479');
  ellipse(64,66,33,37,'#efb891');
  ellipse(32,80,3.5,5,'#f4c26e');ellipse(96,80,3.5,5,'#f4c26e');
  ellipse(47,81,8,4,'#d88070');ellipse(81,81,8,4,'#d88070');
  ellipse(63,76,4.5,3.3,'#d99772');
  for(const [i,x] of [49,79].entries()){
    const offset=brow[i]*20, y=56-(state==='discovery'?4:0);
    curve('#392630',3,[[x-7,y-offset],[x+7,y+offset]]);
    if(state==='happy')curve('#332432',4,[[x-6,69],[x,59],[x+6,69]]);
    else{
      ellipse(x,68,5.8,6.6*eye,'#322633');
      ellipse(x-1.6,66,1.7,1.8,'#fff3db');
    }
  }
  if(mouth==='smile'){
    ellipse(64,90,10,6.1,'#742f3d');
    ellipse(64,87.5,7.4,2.4,'#fff2db');
  }else if(mouth==='open')ellipse(64,90,5.4,6.3,'#742f3d');
  else if(mouth==='pursed')curve('#803849',2.8,[[62,89],[68,87],[70,90]]);
  else if(mouth==='frown')curve('#803849',2.8,[[57,92],[64,84],[71,92]]);
  else curve('#803849',2.8,[[58,88],[64,92],[70,88]]);
  ellipse(46,44,23,15,'#3b2729',-.43);ellipse(71,42,27,15,'#3b2729',.24);
  ellipse(64,29,42,16,'#376b62',-.14);ellipse(88,32,4.7,5,'#f1b555');
  ctx.restore();
  if(state==='discovery'){
    curve('#ffe18a',2.8,[[108,11],[108,28]]);
    curve('#ffe18a',2.8,[[100,19],[116,19]]);
  }
}
