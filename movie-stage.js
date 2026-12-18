/* Context movie demo — a lightweight, real-time canvas stage around the user's
   unmodified craft mesh. All coordinates are responsive; no model is assumed. */
window.CraftMovieStage=(()=>{
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),ease=n=>{n=clamp(n);return n*n*(3-2*n)},mix=(a,b,t)=>a+(b-a)*t;
 const duration=6600;
 const shots={
   gallery:[[0,-.29,.31,1.24],[.31,.02,.32,.93],[.70,.31,.28,.93],[1,.49,.34,1.12]],
   life:[[0,-.13,.36,1.16],[.34,.13,.42,.94],[.71,.21,.41,.94],[1,.31,.37,.90]],
   gift:[[0,-.19,.38,1.18],[.34,.06,.34,.95],[.70,.26,.31,1.04],[1,.41,.30,1.09]]
 };
 function camera(scene,t){let k=shots[scene]||shots.gallery;t=clamp(t);let i=0;while(i<k.length-2&&t>k[i+1][0])i++;let a=k[i],b=k[i+1],e=ease((t-a[0])/(b[0]-a[0]));return {yaw:mix(a[1],b[1],e),pitch:mix(a[2],b[2],e),zoom:mix(a[3],b[3],e)}}
 const reveal=(t,at,span=.24)=>ease((t-at)/span);
 function rect(ctx,x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
 function ellipse(ctx,x,y,rx,ry,fill,stroke=null,line=1){ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
 function path(ctx,points,fill,stroke=null,line=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
 function line(ctx,x1,y1,x2,y2,c,w=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke()}
 function gradient(ctx,x0,y0,x1,y1,stops){let g=ctx.createLinearGradient(x0,y0,x1,y1);stops.forEach(([p,c])=>g.addColorStop(p,c));return g}
 function radial(ctx,x,y,r,stops){let g=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,r));stops.forEach(([p,c])=>g.addColorStop(p,c));return g}
 function shadow(ctx,x,y,rx,ry,opacity=.3){ctx.save();ctx.translate(x,y);ctx.scale(Math.max(1,rx),Math.max(1,ry));let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(57,41,30,'+opacity+')');g.addColorStop(1,'rgba(57,41,30,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
 // A small deterministic paper-grain swatch, shared by all scenes.
 let grain;
 function texture(ctx,W,H,opacity=.13){if(!grain){grain=document.createElement('canvas');grain.width=grain.height=128;let gc=grain.getContext('2d'),seed=15;let rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};let img=gc.createImageData(128,128);for(let i=0;i<img.data.length;i+=4){let v=rand()>.5?255:20;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=Math.floor(rand()*65)}gc.putImageData(img,0,0)}ctx.save();ctx.globalAlpha=opacity;ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,W,H);ctx.restore()}
 function softEdges(ctx,W,H,amount=.2){let g=ctx.createRadialGradient(W*.5,H*.46,Math.min(W,H)*.2,W*.5,H*.48,Math.max(W,H)*.64);g.addColorStop(0,'#00000000');g.addColorStop(.65,'#00000000');g.addColorStop(1,'rgba(24,20,15,'+amount+')');rect(ctx,0,0,W,H,g)}
 function neutralVessel(ctx,x,y,s,kind='bowl',dark=false){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  shadow(ctx,5,2,51,10,dark?.4:.20);
  let fill=gradient(ctx,-43,-26,43,29,[[0,dark?'#c9c1ac':'#f8f2e5'],[.52,dark?'#9e9684':'#e6dbca'],[1,dark?'#6c6559':'#b9ae9b']]);
  ctx.beginPath();
  if(kind==='vase'){ctx.moveTo(-21,0);ctx.bezierCurveTo(-43,-5,-58,-44,-31,-67);ctx.bezierCurveTo(-16,-80,-12,-89,-12,-98);ctx.lineTo(12,-98);ctx.bezierCurveTo(12,-89,16,-80,31,-67);ctx.bezierCurveTo(58,-44,43,-5,21,0);}
  else{ctx.moveTo(-45,-45);ctx.bezierCurveTo(-42,-20,-27,-3,-17,-2);ctx.lineTo(-16,1);ctx.quadraticCurveTo(0,5,16,1);ctx.lineTo(17,-2);ctx.bezierCurveTo(27,-3,42,-20,45,-45);}
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=dark?'#ada38e':'#b6ab97';ctx.lineWidth=.8;ctx.stroke();
  ellipse(ctx,0,kind==='vase'?-98:-45,kind==='vase'?12:45,kind==='vase'?4:13,dark?'#b6ac95':'#f9f4e9',dark?'#d9cdb4':'#b3a48e',1);
  ellipse(ctx,0,kind==='vase'?-98:-45,kind==='vase'?9:40,kind==='vase'?2:10,dark?'#776e5e':'#d5c9b6');
  if(!dark&&kind==='bowl'){ctx.save();ctx.globalAlpha=.8;for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++)ellipse(ctx,i*9+j*2,-45+j*4,5,3,'#fffaf0','#d9cdbc',.45);ctx.restore()}
  ctx.restore()
 }
 function plinth2D(ctx,x,y,w,h,alpha){
  ctx.save();ctx.globalAlpha=alpha;
  let dx=w*.20,dy=w*.11;
  shadow(ctx,x+w*.52,y+h+3,w*.92,w*.18,.5);
  path(ctx,[[x-w*.5,y],[x-w*.5+dx,y-dy],[x+w*.5+dx,y-dy],[x+w*.5,y]],'#b7b0a1');
  rect(ctx,x-w*.5,y,w,h,gradient(ctx,x-w*.5,y,x+w*.5,y,[[0,'#aaa394'],[1,'#817a6b']]));
  path(ctx,[[x+w*.5,y],[x+w*.5+dx,y-dy],[x+w*.5+dx,y+h-dy],[x+w*.5,y+h]],'#6b655a');
  ctx.restore();
 }
 function gallery(o){
  let {ctx,W,H,t,project,mesh,pitch,sc,vz,poly}=o,base=project([0,0,0]),r=Math.max(1.01,mesh.radius*1.2),u=Math.min(W,H),wide=reveal(t,.11,.27);
  rect(ctx,0,0,W,H,gradient(ctx,0,0,W,H,[[0,'#343128'],[.55,'#4a4539'],[1,'#272722']]));
  rect(ctx,0,H*.70,W,H*.30,gradient(ctx,0,H*.70,0,H,[[0,'#4d493e'],[1,'#282722']]));
  // A warm, diffused beam and a restrained architectural horizon.
  let lamp=radial(ctx,W*.50,H*.06,H*.82,[[0,'#fff2c7c9'],[.32,'#e5d0a12f'],[.75,'#c0a17100'],[1,'#c0a17100']]);rect(ctx,0,0,W,H,lamp);
  ctx.save();ctx.globalAlpha=.44+.19*wide;ctx.beginPath();ctx.moveTo(W*.475,-8);ctx.lineTo(W*.525,-8);ctx.lineTo(W*.82,H*.84);ctx.lineTo(W*.18,H*.84);ctx.closePath();ctx.fillStyle=gradient(ctx,0,0,0,H*.84,[[0,'#fff1cc77'],[.55,'#e7d2a328'],[1,'#e7d2a300']]);ctx.fill();ctx.restore();
  line(ctx,0,H*.70,W,H*.70,'#d9cdb519',1);
  if(W>460){
   let s=Math.min(W*.11,H*.21),y=H*.655,hh=H*.17;
   for(let side of [-1,1]){let x=W*.5+side*W*.32;plinth2D(ctx,x,y,s,hh,.64*wide);ctx.save();ctx.globalAlpha=.64*wide;neutralVessel(ctx,x+s*.075,y-s*.07,s*.009,side<0?'vase':'bowl',true);ctx.restore()}
  }
  shadow(ctx,base[0],H*.84,Math.min(W*.38,r*sc*1.8),H*.085,.48);
  // A true projected rectangular pedestal underneath the craft mesh.
  const top=-.025,bottom=-Math.min(.97,H*.26/sc),q=[[-r,top,-r],[r,top,-r],[r,top,r],[-r,top,r]],b=q.map(p=>[p[0],bottom,p[2]]);
  const normals=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]],faces=[];
  for(let i=0;i<4;i++){let j=(i+1)%4,n=normals[i];if(n[0]*vz[0]+n[2]*vz[2]>.001)faces.push([i,j,n[0]*.5+n[2]*.25])}
  faces.forEach(([i,j,k])=>{let c=gradient(ctx,base[0]-r*sc,base[1],base[0]+r*sc,base[1]+H*.3,[[0,'#c8beaa'],[1,k>0?'#928778':'#a59a87']]);poly([q[i],q[j],b[j],b[i]],c,null)});
  poly(q,gradient(ctx,base[0]-r*sc,base[1]-r*sc*.5,base[0]+r*sc,base[1]+r*sc*.5,[[0,'#f1e7d2'],[1,'#c8bca5']]),null);
  shadow(ctx,base[0]+sc*.1,base[1]+1,mesh.radius*sc*1.13,mesh.radius*sc*Math.sin(pitch)*.62,.32);
  texture(ctx,W,H,.19);
 }
 function life(o){
  let {ctx,W,H,t,project,mesh,pitch,sc}=o,b=project([0,0,0]),s=Math.min(W,H),wide=reveal(t,.08,.29);
  rect(ctx,0,0,W,H,gradient(ctx,0,0,W,H,[[0,'#fff9e9'],[.57,'#e5dbca'],[1,'#bcaa91']]));
  // Sunlit window, with soft bands that stay behind the hero object.
  const wx=-W*.025,wy=H*.08,ww=W*.31,wh=H*.43;
  rect(ctx,wx,wy,ww,wh,'#c7bba5');rect(ctx,wx+5,wy+5,ww-10,wh-10,'#fffdf1');
  rect(ctx,wx+ww*.5-3,wy,6,wh,'#b7aa91');rect(ctx,wx,wy+wh*.50-3,ww,6,'#b7aa91');
  ctx.save();ctx.globalAlpha=.27;ctx.filter='blur(14px)';path(ctx,[[0,H*.12],[W*.28,H*.16],[W*.77,H*.90],[W*.43,H*.95]],'#fffdf2');ctx.restore();
  if(W>570){ctx.save();ctx.globalAlpha=.5*wide;let x=W*.87,y=H*.40;for(let i=0;i<5;i++){let xx=x+(i-2)*s*.035,yy=y-s*(.14+Math.abs(i-2)*.025);line(ctx,x,y,xx,yy,'#857760',1.3);ctx.save();ctx.translate(xx,yy);ctx.rotate((i-2)*.4);ellipse(ctx,0,-5,s*.009,s*.032,'#a49b804f','#8e846b',.8);ctx.restore()}neutralVessel(ctx,x,y+H*.10,s*.001,'vase');ctx.restore()}
  let tableY=b[1]-H*.13;
  rect(ctx,0,tableY,W,H-tableY,gradient(ctx,0,tableY,W,H,[[0,'#e0c9a7'],[.43,'#d6b694'],[1,'#b89166']]));
  ctx.save();ctx.beginPath();ctx.rect(0,tableY,W,H-tableY);ctx.clip();
  for(let j=0;j<55;j++){let y=tableY+(H-tableY)*j/54;ctx.beginPath();for(let i=0;i<=50;i++){let x=W*i/50,yy=y+1.9*Math.sin(i*.27+j*.6)+1.1*Math.sin(i*.63+j*.9);i?ctx.lineTo(x,yy):ctx.moveTo(x,yy)}ctx.lineWidth=j%9===0?1.05:.55;ctx.strokeStyle=j%9===0?'#8a5e382b':'#9f784822';ctx.stroke()}ctx.restore();
  let clothRX=Math.min(W*.40,mesh.radius*sc*1.34),clothRY=Math.min(H*.115,sc*.43);
  path(ctx,[[b[0]-clothRX,b[1]-clothRY*.60],[b[0]+clothRX*.86,b[1]-clothRY*.60],[b[0]+clothRX,b[1]+clothRY],[b[0]-clothRX*.88,b[1]+clothRY]],'#e8dfc9','#ac99791a');
  ctx.save();ctx.globalAlpha=wide;
  const propS=Math.min(W*.00165,H*.00235),propX=Math.max(mesh.radius*sc*1.45,W*.28);
  // Accompanying dishes are neutral, and never contain or touch the user's craft.
  neutralVessel(ctx,b[0]-propX,b[1]+H*.004,propS,'bowl');
  ellipse(ctx,b[0]+propX,b[1]+H*.008,propS*47,propS*13,'#a58b6470');
  ellipse(ctx,b[0]+propX,b[1],propS*45,propS*13,'#e7ded0','#b1a18d');
  ellipse(ctx,b[0]+propX,b[1],propS*35,propS*9,'#bcb59f');
  for(let i=-2;i<=2;i++)ellipse(ctx,b[0]+propX+i*propS*10,b[1]-2+(i%2)*4,propS*6,propS*3,'#7d8a68','#6f7a61',.5);
  ctx.restore();
  // Chopsticks arrive with a gentle lateral slide on the third shot.
  let a=reveal(t,.34,.22),chopY=b[1]+Math.min(H*.125,sc*.54),len=Math.min(W*.42,H*.48),xx=b[0]-len*.5+(1-a)*W*.2;
  ctx.save();ctx.globalAlpha=a;shadow(ctx,xx+len/2,chopY+4,len*.58,8,.25);rect(ctx,xx+len*.17,chopY-5,16,14,'#e8d9bc');for(let j=0;j<2;j++)line(ctx,xx,chopY+j*8,xx+len,chopY+j*8+3,'#6a5040',Math.max(2,Math.min(4,s*.006)));ctx.restore();
  shadow(ctx,b[0]+sc*.10,b[1]+1,mesh.radius*sc*1.34,Math.max(8,mesh.radius*sc*Math.sin(pitch)*.80),.35);
  texture(ctx,W,H,.22);softEdges(ctx,W,H,.11);
 }
 let friend=null;const listeners=new Set();
 function prepare(onReady){if(onReady)listeners.add(onReady);if(friend)return;friend=new Image();friend.onload=()=>{listeners.forEach(fn=>fn());listeners.clear()};friend.onerror=()=>{listeners.clear()};friend.src='assets/movie-friend.webp'}
 function friendFallback(ctx,x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.lineWidth=2;ctx.strokeStyle='#78675b';ctx.fillStyle='#f2e5d4';
  let p=new Path2D('M52 168 C35 145 36 106 55 77 C67 57 97 52 124 62 C151 72 158 94 157 121 L170 137 L153 147 C148 170 135 185 114 187 L109 211 Q158 216 181 254 L184 310 L15 310 L23 252 Q37 221 83 211 L87 184 Q62 180 52 168Z');ctx.fill(p);ctx.stroke(p);
  p=new Path2D('M45 140 C16 120 26 66 60 43 C94 20 147 34 162 72 Q178 101 159 126 Q147 103 130 86 Q99 117 59 123 L54 151Z');ctx.fillStyle='#c9b7a6';ctx.fill(p);ctx.stroke(p);
  ctx.lineCap='round';ctx.stroke(new Path2D('M104 139 Q113 131 121 140 M139 136 Q145 130 152 135 M119 163 Q132 173 143 160 M82 213 Q108 239 130 213 M62 306 L70 260 M153 306 L145 260'));
  ctx.restore()
 }
 function gift(o){
  let {ctx,W,H,t,project,mesh,pitch,sc}=o,b=project([0,0,0]),u=Math.min(W,H),wide=reveal(t,.09,.25),smile=reveal(t,.37,.23);
  rect(ctx,0,0,W,H,gradient(ctx,0,0,W,H,[[0,'#faf5e9'],[.61,'#ead9c3'],[1,'#d8baa3']]));
  rect(ctx,0,0,W,H,radial(ctx,W*.39,H*.25,Math.max(W,H)*.65,[[0,'#fffdf4d9'],[1,'#fffdf400']]));
  // Monochrome friend illustration stays to one side, behind the colored model.
  ctx.save();ctx.globalAlpha=.82*smile;
  let drawH=Math.min(H*.76,W*.68),drawW=drawH*.80,friendX=W*.65-drawW*.18+(1-smile)*W*.12,y=H*.10;
  if(friend?.complete&&friend.naturalWidth){let ratio=friend.naturalWidth/friend.naturalHeight;drawW=drawH*ratio;let xx=W*.68-drawW*.18+(1-smile)*W*.12;ctx.drawImage(friend,xx,y,drawW,drawH)}
  else{ctx.save();ctx.translate(friendX,y);ctx.scale(drawH/340,drawH/340);friendFallback(ctx,0,0,1);ctx.restore()}
  ctx.restore();
  // Gift box is deliberately open and shaped around any mesh, instead of a hand
  // grip that assumes a bowl or other specific manufactured object.
  let x=Math.min(W*.39,Math.max(mesh.radius*sc*1.19,sc*.95)),y0=b[1]+2,depth=Math.min(H*.09,x*.30),h=Math.min(H*.16,x*.53);
  let boxVis=.80+.20*wide;
  ctx.save();ctx.globalAlpha=boxVis;
  shadow(ctx,b[0]+x*.07,y0+h+depth*.8,x*1.32,h*.5,.22);
  // A folded lid on the left, behind the hero; the tissue stays in the rear.
  let ll=b[0]-x*.92;
  path(ctx,[[ll,y0-depth*.38],[ll-x*.50,y0-depth*.21],[ll-x*.58,y0-depth-h*.92],[ll+x*.36,y0-depth-h*1.1],[ll+x*.62,y0-depth*.75]],'#dbbf9e','#b99b7a',1.2);
  path(ctx,[[b[0]-x,y0-depth],[b[0]+x,y0-depth],[b[0]+x*.94,y0+depth*.30],[b[0]-x*.92,y0+depth*.30]],'#b49570','#ac8b65',1.2);
  for(let i=0;i<9;i++){let q=-1+2*i/8,xx=b[0]+q*x*.92;let yy=y0-depth*.79-(Math.sin(i*2.1)+1)*depth*.13;path(ctx,[[xx-x*.12,y0+depth*.12],[xx-x*.18,yy-depth*.33],[xx,yy],[xx+x*.20,yy-depth*.16],[xx+x*.14,y0+depth*.15]],i%2?'#efe4d1':'#f9f0df','#c6b49655',.7)}
  // Inner support surface is below the craft's base.
  path(ctx,[[b[0]-x*.82,y0-depth*.15],[b[0]+x*.82,y0-depth*.15],[b[0]+x*.92,y0+depth*.58],[b[0]-x*.88,y0+depth*.58]],'#f5e9d4');
  path(ctx,[[b[0]-x,y0+depth*.50],[b[0]+x,y0+depth*.50],[b[0]+x*.94,y0+depth*.50+h],[b[0]-x*.94,y0+depth*.50+h]],gradient(ctx,b[0]-x,y0,b[0]+x,y0+h,[[0,'#cab093'],[.55,'#b99573'],[1,'#aa855e']]),'#a98968',1);
  let ribbon=Math.max(7,x*.14);path(ctx,[[b[0]-ribbon*.5,y0+depth*.50],[b[0]+ribbon*.5,y0+depth*.50],[b[0]+ribbon*.47,y0+depth*.50+h],[b[0]-ribbon*.47,y0+depth*.50+h]],'#a65a46');
  line(ctx,b[0]-x*.94,y0+depth*.50+h*.15,b[0]+x*.94,y0+depth*.50+h*.15,'#efddc678',1);
  ctx.restore();
  shadow(ctx,b[0],b[1]+1,mesh.radius*sc*1.08,Math.max(5,mesh.radius*sc*Math.sin(pitch)*.56),.25);
  let shine=reveal(t,.68,.21),sx=b[0]-Math.min(x*.98,W*.33),sy=b[1]-Math.min(H*.32,mesh.height*sc*.95);ctx.save();ctx.globalAlpha=shine;for(let i=0;i<3;i++){let a=(-1.95+i*.45),rr=u*.032;line(ctx,sx+Math.cos(a)*rr,sy+Math.sin(a)*rr,sx+Math.cos(a)*rr*1.7,sy+Math.sin(a)*rr*1.7,'#ac6c51',Math.max(1.4,u*.003));}ctx.restore();
  texture(ctx,W,H,.23);softEdges(ctx,W,H,.09);
 }
 function draw(o){let s=o.scene;if(s==='life')life(o);else if(s==='gift')gift(o);else gallery(o)}
 function finish(o){if(o.scene==='gallery')softEdges(o.ctx,o.W,o.H,.38)}
 return {duration,camera,draw,finish,prepare};
})();
