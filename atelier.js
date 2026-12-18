/* Original software 3D renderer: world-space mesh, camera, projected shadows and lighting. */
window.CraftAtelier = (()=>{
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{let m=Math.hypot(...a)||1;return a.map(x=>x/m)},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rgb=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16)),color=(c,k)=>`rgb(${c.map(x=>clamp(Math.round(x*k),0,255)).join(',')})`;
 const profiles={bowl:[[.01,0],[.28,0],[.32,.055],[.33,.11],[.46,.17],[.61,.31],[.74,.51],[.79,.71],[.79,.77]],cup:[[.01,0],[.33,0],[.42,.05],[.43,.12],[.46,.55],[.49,1.02],[.50,1.08]],plate:[[.01,0],[.38,0],[.43,.04],[.64,.09],[.86,.17],[.94,.26],[.95,.29]],vase:[[.01,0],[.30,0],[.42,.08],[.52,.34],[.52,.60],[.42,.83],[.28,1.05],[.25,1.22],[.28,1.27]],basket:[[.01,0],[.45,0],[.54,.05],[.60,.28],[.64,.58],[.64,.83],[.65,.88]],pot:[[.01,0],[.32,0],[.42,.07],[.55,.26],[.59,.5],[.51,.72],[.38,.90],[.38,1.02],[.40,1.06]]};
 const materials={wood:{base:'#bf9667'},clay:{base:'#83a094'},bamboo:{base:'#b5a36b'},glass:{base:'#9cbec0'}};
 function smooth(p){let r=[];for(let j=0;j<p.length-1;j++){let a=p[Math.max(0,j-1)],b=p[j],c=p[j+1],d=p[Math.min(p.length-1,j+2)];for(let i=0;i<4;i++){let t=i/4;r.push(b.map((v,k)=>Math.max(k===0?.008:0,.5*(2*v+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t))));}}r.push(p.at(-1));return r;}
 // Smooth, closed lathe surface. Separate material and geometry from camera state.
 function geometry(m){
  const wr=.72+m.width*.006,hr=.70+m.height*.006,requestedTh=.025+m.thickness*.0011,p=smooth(profiles[m.shape]||profiles.bowl),maxH=p.at(-1)[1],th=Math.min(requestedTh,maxH*hr*.33);
  let outer=p.map(([r,y])=>[r*wr*(1+(m.roundness-50)/100*.23*Math.sin(Math.PI*y/maxH)),y*hr]);
  const lip=outer.at(-1), rim=Math.min(th*.5,.035), rimY=lip[1];
  // Rounded lip bridges the outer and inner walls, with a real open cavity.
  let profile=outer.filter(v=>v[1]<rimY-rim-.001).concat([[lip[0],rimY-rim],[lip[0]-rim*.15,rimY-rim*.35],[lip[0]-rim*.65,rimY],[lip[0]-th+rim*.6,rimY],[lip[0]-th+rim*.12,rimY-rim*.35],[lip[0]-th,rimY-rim]]);
  let outerEnd=profile.length-3;
  let inner=outer.slice(1,-1).reverse().filter(([r,y])=>y>th*1.45&&y<rimY-rim-.001).map(([r,y])=>[Math.max(.015,r-th),Math.max(th*1.35,y)]);
  profile.push(...inner,[Math.max(.015,(inner.at(-1)?.[0]||.12)*.6),th*1.35],[.008,th*1.32]);
  const N=112, rings=[], rib=m.finish==='fluted'?.045:0;
  for(let j=0;j<profile.length;j++){
    let [r,y]=profile[j],prev=profile[Math.max(0,j-1)],next=profile[Math.min(profile.length-1,j+1)],dr=next[0]-prev[0],dy=next[1]-prev[1];
    rings.push(Array.from({length:N},(_,i)=>{let a=i/N*2*Math.PI,cs=Math.cos(a),sn=Math.sin(a),flute=rib*Math.cos(a*12)*Math.min(1,y*5),rr=r*(1+flute),ang=rib*12*Math.sin(a*12)*Math.min(1,y*5);return {p:[rr*cs,y,rr*sn],n:unit([dy*(cs-ang*sn),-dr,dy*(sn+ang*cs)]),a,y,j};}));
  }
  return {rings,N,height:rimY,radius:Math.max(...outer.map(v=>v[0])),outerEnd};
 }
 const lerp=(a,b,t)=>a+(b-a)*t, sat=x=>clamp(x,0,1), light=unit([-3.4,5.7,4]),fillLight=unit([3,1.8,-4]);
 function shade(v,model,view,mesh){
  const n=v.n, a=v.a,y=v.y, h=unit(light.map((x,i)=>x+view[i])),h2=unit(fillLight.map((x,i)=>x+view[i]));
  const face=sat(dot(n,view)),diff=sat(dot(n,light)),fill=sat(dot(n,fillLight));
  let k=.53+.43*diff+.12*fill+.12*(n[1]*.5+.5), gloss=.14, power=25, grain=0;
  let base=rgb(model.color||materials[model.material].base),rel=y/Math.max(.01,mesh.height);
  if(model.material==='wood'){
   const u=y*49+2.5*Math.sin(a*2.0)+.8*Math.sin(a*6+y*9)+.25*Math.sin(a*13-y*8);
   let w=Math.sin(u)+.32*Math.sin(u*2.1+1)+.15*Math.sin(u*4.1);k*=1+.040*w;gloss=.09;power=16;
   base=[base[0]*1.025,base[1]*.99,base[2]*.94];
  }else if(model.material==='bamboo'){
   let u=a*22,vv=y*43,warp=Math.sin(u),weft=Math.sin(vv),over=Math.cos(u*.5)*Math.cos(vv*.5)>0;
   k*=.99+.025*(over?warp:weft);gloss=.06;power=19;
  }else if(model.material==='clay'){
   k*=1+.022*Math.sin(y*58+Math.sin(a*4)*.8)+.014*Math.sin(a*9+y*27);gloss=.25;power=29;
   base=base.map((x,i)=>x*(i===0?1.02:1));
  }else {gloss=.64;power=63;k=.7+.21*diff+.12*fill;}
  if(model.finish==='gloss'){gloss=.57;power=70;}
  if(model.finish==='rough'){gloss=.025;power=9;k*=1+.027*Math.sin(a*17+y*97);}
  if(model.finish==='fluted')k*=1+.023*Math.cos(a*12);
  let spec=gloss*Math.pow(sat(dot(n,h)),power)+gloss*.35*Math.pow(sat(dot(n,h2)),power*.6);
  // Broad softbox response plus rim bounce, not a flat painted gradient.
  if(model.material==='clay'||model.finish==='gloss')spec+=gloss*.30*Math.pow(sat(dot(n,h)),5);
  let paint=0;if(v.j<mesh.outerEnd){
   if(model.pattern==='band')paint=sat((rel-.60)*160)*sat((.80-rel)*160);
   if(model.pattern==='dots')paint=sat((Math.cos(a*10)-.62)*8)*sat((Math.cos(rel*Math.PI*6)-.55)*7);
   if(model.pattern==='wave')paint=sat((.057-Math.abs(rel-(.5+.10*Math.sin(a*4))))*110);
  }
  const accent=rgb(model.accent||'#f2e5d0');base=base.map((x,i)=>lerp(x,accent[i],paint));
  let rim=1-face, alpha=255;
  if(model.material==='glass'){let edge=Math.pow(rim,2.4);alpha=100+135*edge+Math.min(60,spec*120);spec+=edge*.18; k*=.92+.20*edge;}
  let c=base.map((x,i)=>clamp(x*k+spec*[255,248,232][i]+rim*[7,6,4][i],0,255));return [...c,clamp(alpha,0,255)];
 }
 // CPU triangle rasterizer: interpolated vertex lighting, depth buffer, antialiasing via high DPI.
 // No network, GPU or third-party asset dependency. Transparent glass is an artistic approximation.
 const layer=document.createElement('canvas'),lc=layer.getContext('2d');
 function paintMesh(ctx,mesh,model,project,view,W,H,dpr){
  let coords=mesh.rings.map(row=>row.map(v=>{let p=project(v.p);return {x:p[0],y:p[1],z:p[2],c:shade(v,model,view,mesh),a:v.a,h:v.y,n:v.n}}));
  let all=coords.flat(),x0=Math.max(0,Math.floor(Math.min(...all.map(v=>v.x))-2)),y0=Math.max(0,Math.floor(Math.min(...all.map(v=>v.y))-2)),x1=Math.min(W,Math.ceil(Math.max(...all.map(v=>v.x))+2)),y1=Math.min(H,Math.ceil(Math.max(...all.map(v=>v.y))+2));
  let ds=Math.min(2,Math.max(1,dpr)),w=Math.ceil((x1-x0)*ds),h=Math.ceil((y1-y0)*ds);if(w<1||h<1)return;
  layer.width=w;layer.height=h;let img=lc.createImageData(w,h),data=img.data,depth=new Float32Array(w*h);depth.fill(-Infinity);
  for(const v of all){v.x=(v.x-x0)*ds;v.y=(v.y-y0)*ds;}
  const material=model.material,rough=model.finish==='rough';
  function tri(a,b,c){
   // Depth buffer resolves visibility; retaining both sides prevents tiny holes at silhouettes.
   const unwrap=x=>a.a+(((x-a.a+Math.PI*3)%(Math.PI*2))-Math.PI),ba=unwrap(b.a),ca=unwrap(c.a);
   let den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<.000001)return;
   let minX=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),maxX=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x))),minY=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),maxY=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)));
   for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    let xx=x+.5,yy=y+.5,u=((b.y-c.y)*(xx-c.x)+(c.x-b.x)*(yy-c.y))/den,v=((c.y-a.y)*(xx-c.x)+(a.x-c.x)*(yy-c.y))/den,t=1-u-v;if(u<-.00001||v<-.00001||t<-.00001)continue;
    let z=u*a.z+v*b.z+t*c.z,idx=y*w+x;if(z<=depth[idx])continue;depth[idx]=z;
    let off=idx*4, noise=(((x*73856093)^(y*19349663))>>>0)%101/100-.5;
    let micro=noise*(rough?15:material==='clay'?5:material==='wood'?5:material==='bamboo'?4:2);
    if(material==='clay'&&noise>.475)micro-=rough?18:9;
    let tex=1;
    if(material==='wood'||material==='bamboo'){
     let angle=a.a*u+ba*v+ca*t,yy=a.h*u+b.h*v+c.h*t;
     if(material==='wood'){
      let g=yy*92+3.2*Math.sin(angle*2)+1.1*Math.sin(angle*5+yy*8)+.3*Math.sin(angle*11-yy*15);
      tex=1+.043*Math.sin(g)-.047*Math.pow(.5+.5*Math.sin(g*2.9+.4*Math.sin(angle*8)),12)+.014*Math.sin(g*5.2);
     }else{
      let U=angle/(Math.PI*2)*48,V=yy*23,ix=Math.floor(U),iy=Math.floor(V),fu=U-ix,fv=V-iy,over=((ix+iy)%2+2)%2===0;
      let cross=over?fu:fv,along=over?fv:fu;
      let edge=Math.min(cross,1-cross),bevel=Math.sin(Math.PI*cross),joint=Math.pow(Math.abs(Math.cos(Math.PI*along)),12);
      tex=.88+.16*bevel-.14*Math.max(0,1-edge*19)-.045*joint+.020*Math.sin(cross*36);
      if(yy>mesh.height-.033)tex=1+.04*Math.sin(angle*76);
     }
    }
    for(let k=0;k<3;k++)data[off+k]=(a.c[k]*u+b.c[k]*v+c.c[k]*t)*tex+micro;
    data[off+3]=a.c[3]*u+b.c[3]*v+c.c[3]*t;
   }
  }
  for(let j=0;j<coords.length-1;j++)for(let i=0;i<mesh.N;i++){let k=(i+1)%mesh.N,a=coords[j][i],b=coords[j+1][i],c=coords[j+1][k],d=coords[j][k];tri(a,b,c);tri(a,c,d);}
  lc.putImageData(img,0,0);ctx.drawImage(layer,x0,y0,w/ds,h/ds);
 }
 function create(canvas){let ctx=canvas.getContext('2d'),yaw=.30,pitch=.36,zoom=1,model=null,mesh=null,raf=0,display='work',cameraRAF=0,animating=false;const scaleLimit=(v,a,b)=>clamp(v,a,b);
 function render(){raf=0;if(!model||canvas.offsetWidth<1)return;let W=canvas.clientWidth,H=canvas.clientHeight,dpr=animating?1:Math.min(2,Math.max(1.6,devicePixelRatio||1));if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);let cr=canvas.getBoundingClientRect(),vr=document.querySelector('.atelier-view').getBoundingClientRect(),done=document.querySelector('#making-screen').dataset.done==='true',viewH=done?H*.70:vr.height,viewW=done?W:vr.width,viewTop=done?H*.14:vr.top-cr.top;let base=Math.min(viewW*(done?.32:.39),viewH*.44,viewH*.47/Math.max(.77,mesh.height),viewW*(done?.32:.36)/Math.max(.72,mesh.radius)),sc=base*zoom,center=[0,.73,0],vz=unit([Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]),vx=unit(cross([0,1,0],vz)),vy=cross(vz,vx);const cx=done?W/2:vr.left-cr.left+vr.width/2,cy=viewTop+viewH*.66-.73*Math.cos(pitch)*sc;const project=p=>{let d=sub(p,center);return [cx+dot(d,vx)*sc,cy-dot(d,vy)*sc,dot(d,vz)];};const poly=(pts,fill,stroke=fill)=>{ctx.beginPath();pts.forEach((p,i)=>{let [x,y]=project(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.85;ctx.stroke()}};
 const gallery=done&&display!=='life',gift=done&&display==='gift';
 if(done){
  // A seamless exhibition wall and quiet pool of soft light. No drafting grid.
  let wall=ctx.createLinearGradient(0,0,W,H);
  wall.addColorStop(0,gift?'#f8ede7':display==='life'?'#f7efe0':'#f8f7f2');
  wall.addColorStop(.60,gift?'#e9d8cf':display==='life'?'#e8d7bc':'#e7e5dc');
  wall.addColorStop(1,gift?'#c8aea2':display==='life'?'#d0b899':'#c8c6bd');
  ctx.fillStyle=wall;ctx.fillRect(0,0,W,H);
  let lightPool=ctx.createRadialGradient(W*.49,H*.34,0,W*.49,H*.36,Math.max(W*.58,H*.78));
  lightPool.addColorStop(0,'#fffefa');lightPool.addColorStop(.44,'#fffefa85');lightPool.addColorStop(1,'#fffefa00');
  ctx.fillStyle=lightPool;ctx.fillRect(0,0,W,H);
  // Warm side lighting and very soft wall/floor transition, for pale or dark objects alike.
  let ground=ctx.createLinearGradient(0,H*.55,0,H);ground.addColorStop(0,'#827d7000');ground.addColorStop(1,gift?'#7e59451a':'#77746b23');ctx.fillStyle=ground;ctx.fillRect(0,H*.55,W,H*.45);
  if(display==='life'){
   ctx.save();ctx.globalAlpha=.12;ctx.filter='blur(15px)';ctx.fillStyle='#fffdf7';ctx.fillRect(W*.08,H*.12,W*.13,H*.68);ctx.fillRect(W*.25,H*.12,W*.13,H*.68);ctx.restore();
  }
 }else{
 // Warm daylight, a seamless studio backdrop and restrained construction grid.
 let bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#f7f3ea');bg.addColorStop(.52,'#e8e1d4');bg.addColorStop(1,'#d1c6b4');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 let glow=ctx.createRadialGradient(W*.24,H*.17,0,W*.24,H*.17,W*.79);glow.addColorStop(0,'#fffdf5d9');glow.addColorStop(.6,'#fff8e73b');glow.addColorStop(1,'#fff8e700');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 let floorStart=Math.max(0,viewTop+viewH*.20);let floor=ctx.createLinearGradient(0,floorStart,0,H);floor.addColorStop(0,'#e8e1d400');floor.addColorStop(.45,'#dfd4c1b8');floor.addColorStop(1,'#ccbea8');ctx.fillStyle=floor;ctx.fillRect(0,floorStart,W,H-floorStart);
 // World-space markings fade into the curved studio sweep, avoiding a hard horizon.
 ctx.save();ctx.beginPath();ctx.rect(0,floorStart,W,H-floorStart);ctx.clip();ctx.lineWidth=.65;
 for(let i=-14;i<=14;i++){for(const [a,b] of [[[i,-.277,-12],[i,-.277,18]],[[-18,-.277,i],[18,-.277,i]]]){let p=project(a),q=project(b);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);let line=ctx.createLinearGradient(0,floorStart,0,H);line.addColorStop(0,'#ab9a8000');line.addColorStop(.45,'#ab9a801a');line.addColorStop(1,'#ab9a8040');ctx.strokeStyle=line;ctx.stroke();}}ctx.restore();
 // Large diffused window light on the floor, balanced by a gentle right-hand vignette.
 ctx.save();ctx.globalAlpha=.26;ctx.filter='blur(22px)';ctx.fillStyle='#fff9e9';ctx.beginPath();ctx.moveTo(0,H*.34);ctx.lineTo(W*.33,H*.2);ctx.lineTo(W*.82,H*.86);ctx.lineTo(W*.17,H*.96);ctx.closePath();ctx.fill();ctx.restore();
 }
 function shadow(x,y,z,r,alpha){let p=project([x,y,z]);ctx.save();ctx.translate(p[0],p[1]);ctx.scale(r*sc,r*sc*Math.sin(pitch));let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(68,48,29,${alpha})`);g.addColorStop(1,'rgba(68,48,29,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
 shadow(.19,done?-.39:-.274,.09,done?1.62:1.84,done?.26:.38);shadow(.03,done?-.39:-.275,.02,1.36,done?.18:.19);
 // Life scene: a broad wood tabletop and a quiet linen mat. No assumed contents.
 if(done&&display==='life'){
  const y=-.025, b=-.19, x=4.5,z=6;
  const corners=[[-x,y,-1.5],[x,y,-1.5],[x,y,z],[-x,y,z]],low=corners.map(v=>[v[0],b,v[2]]);
  let faces=[];for(let i=0;i<4;i++){let k=(i+1)%4,edge=sub(corners[k],corners[i]),normal=unit(cross(edge,[0,1,0]));if(dot(normal,vz)<0)faces.push({points:[corners[i],corners[k],low[k],low[i]],depth:dot(corners[i],vz)})}
  faces.sort((a,b)=>a.depth-b.depth).forEach(f=>poly(f.points,'#b29a79',null));
  const q=project([0,y,0]);let tone=ctx.createLinearGradient(q[0]-2*sc,q[1]-sc*.3,q[0]+2*sc,q[1]+sc*.55);tone.addColorStop(0,'#ebd7b9');tone.addColorStop(1,'#b99b76');poly(corners,tone,null);
  ctx.save();ctx.beginPath();corners.forEach((p,i)=>{let t=project(p);i?ctx.lineTo(t[0],t[1]):ctx.moveTo(t[0],t[1])});ctx.closePath();ctx.clip();
  for(let j=0;j<49;j++){let z0=-1.5+j*(z+1.5)/49;ctx.beginPath();for(let i=0;i<60;i++){let x0=-x+i*2*x/59,t=project([x0,y+.0002,z0+.013*Math.sin(x0*5+j*.61)]);i?ctx.lineTo(t[0],t[1]):ctx.moveTo(t[0],t[1]);}ctx.strokeStyle=j%7?'#9f744315':'#9f74432c';ctx.lineWidth=j%7?.55:1;ctx.stroke()}ctx.restore();
  const m=Math.min(1.22,Math.max(.75,mesh.radius*1.13)),mat=[[-m,y+.002,-m],[m,y+.002,-m],[m,y+.002,m],[-m,y+.002,m]];
  poly(mat,'#eae4d6','#d3cab7');
  ctx.save();ctx.beginPath();mat.forEach((p,i)=>{let t=project(p);i?ctx.lineTo(t[0],t[1]):ctx.moveTo(t[0],t[1])});ctx.closePath();ctx.clip();
  for(let i=0;i<56;i++){let a=-m+i*m/28;for(let line of [[[a,y+.003,-m],[a,y+.003,m]],[[-m,y+.003,a],[m,y+.003,a]]]){let u=project(line[0]),v=project(line[1]);ctx.beginPath();ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1]);ctx.strokeStyle='#8d81601b';ctx.lineWidth=.5;ctx.stroke()}}ctx.restore();
 }else{
 // Bevelled plinth: studio oak while making, ivory or rose-tinted stone on completion.
 const N=144,r=done?Math.max(1.02,mesh.radius*1.19):1.30,top=-.025,bottom=done?-.35:-.19;
 const rings=[Array.from({length:N},(_,i)=>{let a=i/N*Math.PI*2;return [Math.cos(a)*(r-.045),top,Math.sin(a)*(r-.045)]}),Array.from({length:N},(_,i)=>{let a=i/N*Math.PI*2;return [Math.cos(a)*r,top-.045,Math.sin(a)*r]}),Array.from({length:N},(_,i)=>{let a=i/N*Math.PI*2;return [Math.cos(a)*r,bottom+.025,Math.sin(a)*r]}),Array.from({length:N},(_,i)=>{let a=i/N*Math.PI*2;return [Math.cos(a)*(r-.025),bottom,Math.sin(a)*(r-.025)]})];
 let sides=[];for(let j=0;j<3;j++)for(let i=0;i<N;i++){let k=(i+1)%N,a=(i+.5)/N*Math.PI*2,n=[Math.cos(a),j===0?.4:0,Math.sin(a)];if(dot(n,vz)<0)continue;let l=.72+.24*Math.max(0,dot(unit(n),light))+.07*Math.sin(a+1);sides.push({p:[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],d:dot(rings[j][i],vz),c:color(gallery?(gift?(j===0?[244,225,215]:[213,188,174]):(j===0?[244,242,236]:[225,222,214])):(j===0?[217,191,154]:[190,160,121]),gallery?.91+.11*l:l)});}sides.sort((a,b)=>a.d-b.d).forEach(s=>poly(s.p,s.c));
 const ring=rings[0],q=project([0,top,0]);let wood=ctx.createLinearGradient(q[0]-r*sc,q[1]-r*sc*.35,q[0]+r*sc,q[1]+r*sc*.45);wood.addColorStop(0,gallery?'#fffcf5':'#f0e0c5');wood.addColorStop(.55,gallery?(gift?'#f3e3d8':'#f2f0e8'):'#e3cbaa');wood.addColorStop(1,gallery?(gift?'#e2c9b9':'#d9d7cc'):'#cfb08a');poly(ring,wood,null);
 ctx.save();ctx.beginPath();ring.forEach((p,i)=>{let a=project(p);i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1])});ctx.closePath();ctx.clip();
 if(!gallery)for(let j=0;j<54;j++){let z=-r+j*2*r/54;ctx.beginPath();for(let i=0;i<=100;i++){let x=-r+i*2*r/100,p=project([x,top+.002,z+.017*Math.sin(x*6+j*.3)+.009*Math.sin(x*14+j)]);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}ctx.lineWidth=j%9===0?.9:.48;ctx.strokeStyle=j%9===0?'#9f74432b':'#a47c4615';ctx.stroke();}ctx.restore();
 ctx.strokeStyle=gallery?'#d8d4c780':'#b68e5b55';ctx.lineWidth=1;ctx.beginPath();ring.forEach((p,i)=>{let a=project(p);i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1])});ctx.closePath();ctx.stroke();
 }
 shadow(.10,-.019,.03,mesh.radius*1.22,done?.29:.40);shadow(.0,-.017,0,Math.max(.23,mesh.radius*.52),.34);
 // A gift scene suggests wrapping, without assuming the user made a specific object.
 if(gift){
   const r=Math.max(1.02,mesh.radius*1.19),x=r*.63,z=-r*.26,y=-.019,w=r*.17,h=r*.115;
   poly([[x-w,y,z-h],[x+w,y,z-h],[x+w,y,z+h],[x-w,y,z+h]],'#b65343','#a34639');
   poly([[x-.025,y+.002,z-h],[x+.025,y+.002,z-h],[x+.025,y+.002,z+h],[x-.025,y+.002,z+h]],'#f8e4cf',null);
 }
 paintMesh(ctx,mesh,model,project,vz,W,H,dpr);
 }
 function request(){if(!raf)raf=requestAnimationFrame(render)}
 function setModel(m){model={...m};mesh=geometry(model);request()}
 function orbit(dx,dy){stopCamera();yaw+=dx;pitch=scaleLimit(pitch+dy,.18,.70);request()}
 function changeZoom(d){stopCamera();zoom=scaleLimit(zoom+d,.72,1.38);request()}
 function stopCamera(){if(cameraRAF)cancelAnimationFrame(cameraRAF);cameraRAF=0;if(animating){animating=false;request()}}
 function getCamera(){return {yaw,pitch,zoom}}
 function setCamera(p){stopCamera();yaw=p.yaw;pitch=p.pitch;zoom=p.zoom;request()}
 function setDisplay(name){display=name;request()}
 function animateCamera(target,duration=650){
  stopCamera();const from=getCamera(),start=performance.now();animating=true;let last=-Infinity;
  function step(now){let t=Math.min(1,(now-start)/duration);if(now-last>=66||t===1){let e=t*t*(3-2*t);yaw=lerp(from.yaw,target.yaw,e);pitch=lerp(from.pitch,target.pitch,e);zoom=lerp(from.zoom,target.zoom,e);last=now;request()}if(t<1)cameraRAF=requestAnimationFrame(step);else{cameraRAF=0;animating=false;request()}}
  cameraRAF=requestAnimationFrame(step);
 }
 function reset(){setCamera({yaw:.30,pitch:.36,zoom:1})}
 let drag=null;canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.classList.add('grabbing');});canvas.addEventListener('pointermove',e=>{if(!drag)return;orbit((e.clientX-drag.x)*.008,(e.clientY-drag.y)*.004);drag={x:e.clientX,y:e.clientY}});const stop=()=>{drag=null;canvas.classList.remove('grabbing')};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY>0?-.06:.06)},{passive:false});canvas.addEventListener('keydown',e=>{let actions={ArrowLeft:()=>orbit(-.16,0),ArrowRight:()=>orbit(.16,0),ArrowUp:()=>orbit(0,.07),ArrowDown:()=>orbit(0,-.07),'+':()=>changeZoom(.1),'=':()=>changeZoom(.1),'-':()=>changeZoom(-.1)};if(actions[e.key]){e.preventDefault();actions[e.key]()}});const ro=new ResizeObserver(request);ro.observe(canvas);ro.observe(document.querySelector('.atelier-view'));return {setModel,orbit,changeZoom,reset,request,getCamera,setCamera,setDisplay,animateCamera,stopCamera};}
 return {create,profiles,materials};
})();

