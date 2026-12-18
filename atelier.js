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
 const lerp=(a,b,t)=>a+(b-a)*t, sat=x=>clamp(x,0,1);
 // Broad warm key, cool reflected fill and a soft back light.
 const light=unit([-3.8,5.1,4.5]),fillLight=unit([4,2.3,2]),backLight=unit([1,3,-5]);
 const maps=new Map(),TW=576,TH=384,TAU=Math.PI*2;
 const hash=(x,y)=>{let n=Math.imul(x+137,197830471)^Math.imul(y+83,83492791);n=Math.imul(n^(n>>>15),2246822519);return ((n^(n>>>13))>>>0)/4294967295};
 // Periodic UV noise: surface detail follows the object through orbit and zoom.
 function noise(u,v,nx,ny){let x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);let k=((i%nx)+nx)%nx,l=(k+1)%nx;return lerp(lerp(hash(k,j),hash(l,j),a),lerp(hash(k,j+1),hash(l,j+1),a),b);}
 function texture(material,rough){
  const key=material+rough;if(maps.has(key))return maps.get(key);
  const map=new Float32Array(TW*TH),detail=new Float32Array(TW*TH);
  for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){
   const u=x/TW,v=y/(TH-1),a=u*TAU,f=hash(x,y)-.5,lo=noise(u,v,7,9)-.5,mid=noise(u,v,37,26)-.5;
   let t=1,d=0;
   if(material==='wood'){
    const g=v*97+4.5*Math.sin(a*2)+2*Math.sin(a*5+v*5)+1.6*lo+.3*Math.sin(a*13-v*9);
    t=1+.051*Math.sin(g)-.074*Math.pow(.5+.5*Math.sin(g*2.45+.6*Math.sin(a*8)),7)+.030*Math.sin(g*4.9)+lo*.12+mid*.035;
    d=f*(rough?13:3);
   }else if(material==='clay'){
    const glaze=noise(u,v,12,7)-.5;
    t=1+lo*.17+glaze*.085+mid*(rough?.18:.063)+.014*Math.sin(v*135+Math.sin(a*3));
    d=f*(rough?18:5);if(hash(x+707,y+97)>.981)d-=rough?24:10;
   }else if(material==='bamboo'){
    const U=u*48,V=v*26,ix=Math.floor(U),iy=Math.floor(V),fu=U-ix,fv=V-iy,over=(ix+iy)%2===0;
    const across=over?fu:fv,along=over?fv:fu,edge=Math.min(across,1-across);
    t=.78+.28*Math.pow(Math.sin(Math.PI*across),.64)-.23*Math.max(0,1-edge*15)-.08*Math.pow(Math.abs(Math.cos(Math.PI*along)),10)+.030*Math.sin(across*48)+lo*.10;
    if(v>.966)t=1+.042*Math.sin(a*96)+lo*.08;
    d=f*(rough?10:3);
   }else{t=1+lo*.025+mid*(rough?.13:.01);d=f*(rough?15:1);}
   if(rough&&material!=='glass')t+=mid*.075;
   map[y*TW+x]=t;detail[y*TW+x]=d;
  }
  const result={map,detail};maps.set(key,result);return result;
 }
 function shade(v,model,view,mesh,h,h2,h3){
  const n=v.n,a=v.a,y=v.y,face=sat(dot(n,view)),diff=sat(dot(n,light)),fill=sat(dot(n,fillLight)),back=sat(dot(n,backLight));
  const rim=1-face,up=n[1]*.5+.5;
  let k=.46+.48*diff+.15*fill+.064*back+.13*up,gloss=.12,power=24,base=rgb(model.color||materials[model.material].base);
  // Ambient occlusion inside the cavity and near the foot, plus a warm bounce from the turntable.
  const rel=y/Math.max(.01,mesh.height),inside=v.j>mesh.outerEnd;
  k*=1-(inside?.23*Math.pow(1-rel,1.6):.10*Math.pow(1-rel,5));
  if(model.material==='wood'){gloss=.12;power=18;base=[base[0]*1.025,base[1],base[2]*.95];}
  else if(model.material==='bamboo'){gloss=.085;power=22;}
  else if(model.material==='clay'){gloss=.35;power=45;}
  else{gloss=.67;power=95;k=.68+.22*diff+.10*fill;}
  if(model.finish==='gloss'){gloss=model.material==='glass'?.8:.57;power=65;}
  if(model.finish==='rough'){gloss=.035;power=10;}
  const hv=sat(dot(n,h)),hf=sat(dot(n,h2)),hb=sat(dot(n,h3));
  let spec=gloss*(.68*Math.pow(hv,power)+.25*Math.pow(hv,7)+.20*Math.pow(hf,power*.65)+.16*Math.pow(hb,power*.55));
  let paint=0;if(!inside){
   if(model.pattern==='band')paint=sat((rel-.60)*160)*sat((.80-rel)*160);
   if(model.pattern==='dots')paint=sat((Math.cos(a*10)-.62)*8)*sat((Math.cos(rel*Math.PI*6)-.55)*7);
   if(model.pattern==='wave')paint=sat((.057-Math.abs(rel-(.5+.10*Math.sin(a*4))))*110);
  }
  const accent=rgb(model.accent||'#f2e5d0');base=base.map((x,i)=>lerp(x,accent[i],paint));
  let alpha=255;
  if(model.material==='glass'){
   const edge=Math.pow(rim,3),frost=model.finish==='rough';
   alpha=(frost?155:45)+(frost?80:175)*edge+Math.min(65,spec*150)+paint*75;
   spec+=edge*.18;k*=.91+.13*edge;
  }
  let c=base.map((x,i)=>clamp(x*k+spec*[255,250,240][i]+fill*[0,3,7][i]+rim*[7,6,4][i],0,255));
  return [...c,clamp(alpha,0,255)];
 }
 // CPU triangle rasterizer: interpolated vertex lighting, depth buffer, antialiasing via high DPI.
 // No network, GPU or third-party asset dependency. Transparent glass is an artistic approximation.
 const layer=document.createElement('canvas'),lc=layer.getContext('2d');
 function paintMesh(ctx,mesh,model,project,view,W,H,dpr){
  const half=l=>unit(l.map((x,i)=>x+view[i])),hKey=half(light),hFill=half(fillLight),hBack=half(backLight);
  let coords=mesh.rings.map(row=>row.map(v=>{let p=project(v.p);return {x:p[0],y:p[1],z:p[2],c:shade(v,model,view,mesh,hKey,hFill,hBack),a:v.a,h:v.y}}));
  let all=coords.flat(),x0=Math.max(0,Math.floor(Math.min(...all.map(v=>v.x))-2)),y0=Math.max(0,Math.floor(Math.min(...all.map(v=>v.y))-2)),x1=Math.min(W,Math.ceil(Math.max(...all.map(v=>v.x))+2)),y1=Math.min(H,Math.ceil(Math.max(...all.map(v=>v.y))+2));
  let ds=Math.min(1.6,Math.max(1,dpr)),w=Math.ceil((x1-x0)*ds),h=Math.ceil((y1-y0)*ds);if(w<1||h<1)return;
  layer.width=w;layer.height=h;let img=lc.createImageData(w,h),data=img.data,depth=new Float32Array(w*h);depth.fill(-Infinity);
  for(const v of all){v.x=(v.x-x0)*ds;v.y=(v.y-y0)*ds;}
  const material=model.material,rough=model.finish==='rough',tex=texture(material,rough),invHeight=1/Math.max(.01,mesh.height);
  const rear=material==='glass'?new Uint8ClampedArray(w*h*4):null,rearDepth=rear?new Float32Array(w*h):null;if(rearDepth)rearDepth.fill(Infinity);
  function tri(a,b,c){
   // Depth buffer resolves visibility; retaining both sides prevents tiny holes at silhouettes.
   const unwrap=x=>a.a+(((x-a.a+Math.PI*3)%(Math.PI*2))-Math.PI),ba=unwrap(b.a),ca=unwrap(c.a);
   let den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<.000001)return;
   let minX=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),maxX=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x))),minY=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),maxY=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)));
   for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    let xx=x+.5,yy=y+.5,u=((b.y-c.y)*(xx-c.x)+(c.x-b.x)*(yy-c.y))/den,v=((c.y-a.y)*(xx-c.x)+(a.x-c.x)*(yy-c.y))/den,t=1-u-v;if(u<-.00001||v<-.00001||t<-.00001)continue;
    let z=u*a.z+v*b.z+t*c.z,idx=y*w+x,front=z>depth[idx],back=rear&&z<rearDepth[idx];if(!front&&!back)continue;if(front)depth[idx]=z;if(back)rearDepth[idx]=z;
    const off=idx*4,angle=(a.a*u+ba*v+ca*t)/TAU,rel=(a.h*u+b.h*v+c.h*t)*invHeight;
    const tx=Math.floor(((angle%1+1)%1)*TW),ty=clamp(Math.round(rel*(TH-1)),0,TH-1),ti=ty*TW+tx;
    const mult=tex.map[ti],micro=tex.detail[ti];
    for(let k=0;k<3;k++){const c0=(a.c[k]*u+b.c[k]*v+c.c[k]*t)*mult+micro;if(front)data[off+k]=c0;if(back)rear[off+k]=c0;}
    const opacity=a.c[3]*u+b.c[3]*v+c.c[3]*t;if(front)data[off+3]=opacity;if(back)rear[off+3]=opacity;
   }
  }
  for(let j=0;j<coords.length-1;j++)for(let i=0;i<mesh.N;i++){let k=(i+1)%mesh.N,a=coords[j][i],b=coords[j+1][i],c=coords[j+1][k],d=coords[j][k];tri(a,b,c);tri(a,c,d);}
  if(rear)for(let i=0;i<w*h;i++){if(depth[i]-rearDepth[i]<.006)continue;const o=i*4,fa=data[o+3]/255,ba=rear[o+3]/255*.34*(1-fa),a=fa+ba;if(a>0){for(let k=0;k<3;k++)data[o+k]=(data[o+k]*fa+rear[o+k]*ba)/a;data[o+3]=a*255;}}
  // Screen-space transmission approximation: bend the already painted table/backdrop through glass.
  // Not physically based ray tracing; frost keeps a diffuse, unshifted background.
  if(rear&&!rough){try{
   const bw=Math.min(ctx.canvas.width-Math.round(x0*dpr),Math.ceil((x1-x0)*dpr)),bh=Math.min(ctx.canvas.height-Math.round(y0*dpr),Math.ceil((y1-y0)*dpr));
   if(bw>0&&bh>0){const bg=ctx.getImageData(Math.round(x0*dpr),Math.round(y0*dpr),bw,bh).data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4;if(!data[o+3])continue;const a=data[o+3]/255,ux=(x/w-.5)*2,uy=(y/h-.5)*2;
     const dx=Math.round(clamp((x/w)*bw-ux*(.035*bw)*(1-a),0,bw-1)),dy=Math.round(clamp((y/h)*bh+uy*(.055*bh)*(1-a),0,bh-1)),b=(dy*bw+dx)*4;
     for(let k=0;k<3;k++)data[o+k]=data[o+k]*a+bg[b+k]*(1-a);data[o+3]=255;
    }
   }
  }catch{/* Canvas readback unavailable: retain the transparent approximation. */}}
  lc.putImageData(img,0,0);ctx.drawImage(layer,x0,y0,w/ds,h/ds);
 }
 function create(canvas,{standalone=false,interactive=true}={}){let ctx=canvas.getContext('2d'),yaw=.30,pitch=.36,zoom=1,model=null,mesh=null,geometryKey=null,raf=0,display='work',cameraRAF=0,animating=false,movieFrame=null;const scaleLimit=(v,a,b)=>clamp(v,a,b);
 function render(){raf=0;if(!model||canvas.offsetWidth<1)return;let W=canvas.clientWidth,H=canvas.clientHeight,dpr=movieFrame?1:animating?1:Math.min(2,Math.max(1,devicePixelRatio||1));if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);let cr=canvas.getBoundingClientRect(),vr=standalone?cr:document.querySelector('.atelier-view').getBoundingClientRect(),done=standalone||document.querySelector('#making-screen').dataset.done==='true',viewH=standalone?H*.88:movieFrame?H*.76:done?H*.70:vr.height,viewW=done?W:vr.width,viewTop=standalone?H*.02:movieFrame?H*((movieFrame.targetY??.5816)-.76*.66):done?H*.14:vr.top-cr.top;let base=standalone?Math.min(W*.38,H*.58/Math.max(.72,mesh.height),W*.41/Math.max(.72,mesh.radius)):movieFrame?Math.min(W*.26,H*.33,H*.35/Math.max(.77,mesh.height),W*.28/Math.max(.72,mesh.radius)):Math.min(viewW*(done?.32:.39),viewH*.44,viewH*.47/Math.max(.77,mesh.height),viewW*(done?.32:.36)/Math.max(.72,mesh.radius)),sc=base*zoom,center=[0,.73,0],vz=unit([Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]),vx=unit(cross([0,1,0],vz)),vy=cross(vz,vx);const cx=done?W/2:vr.left-cr.left+vr.width/2,cy=standalone?H*.48+(mesh.height/2-.73)*Math.cos(pitch)*sc:viewTop+viewH*.66-.73*Math.cos(pitch)*sc;const project=p=>{let d=sub(p,center);return [cx+dot(d,vx)*sc,cy-dot(d,vy)*sc,dot(d,vz)];};const poly=(pts,fill,stroke=fill)=>{ctx.beginPath();pts.forEach((p,i)=>{let [x,y]=project(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.85;ctx.stroke()}};
 if(movieFrame&&window.CraftMovieStage){
  const o={ctx,W,H,t:movieFrame.t,scene:movieFrame.scene,project,poly,mesh,pitch,sc,vz};
  CraftMovieStage.draw(o);paintMesh(ctx,mesh,model,project,vz,W,H,dpr);CraftMovieStage.finish(o);return;
 }
 if(standalone){
  const p=project([0,-.012,0]);ctx.save();ctx.translate(p[0],p[1]);ctx.scale(Math.max(1,mesh.radius*sc*1.16),Math.max(1,mesh.radius*sc*.29));const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#52422d56');g.addColorStop(1,'#52422d00');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  paintMesh(ctx,mesh,model,project,vz,W,H,dpr);return;
 }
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
 // A seamless neutral studio, with the warm workbench and material as the focus.
 let bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#f9f7f2');bg.addColorStop(.48,'#eae6dc');bg.addColorStop(1,'#d8cebf');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 let glow=ctx.createRadialGradient(W*.28,H*.17,0,W*.28,H*.17,Math.max(W,H)*.85);glow.addColorStop(0,'#fffefaaf');glow.addColorStop(.65,'#fff9ed20');glow.addColorStop(1,'#fff9ed00');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 let floorStart=Math.max(0,viewTop+viewH*.38),floor=ctx.createLinearGradient(0,floorStart,0,H);floor.addColorStop(0,'#d7ccbb00');floor.addColorStop(1,'#c7baa75c');ctx.fillStyle=floor;ctx.fillRect(0,floorStart,W,H-floorStart);
 }
 function shadow(x,y,z,r,alpha){let p=project([x,y,z]);ctx.save();ctx.translate(p[0],p[1]);ctx.scale(r*sc,r*sc*Math.sin(pitch));let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(68,48,29,${alpha})`);g.addColorStop(1,'rgba(68,48,29,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
 if(done){shadow(.19,-.39,.09,1.62,.26);shadow(.03,-.39,.02,1.36,.18);}else{shadow(.22,-.144,.06,1.76,.25);shadow(.05,-.145,.02,1.26,.23);}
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
 const N=144,r=done?Math.max(1.02,mesh.radius*1.19):Math.max(1.06,mesh.radius+.17),top=-.025,bottom=done?-.35:-.13;
 const rings=[Array.from({length:N},(_,i)=>{let a=i/N*Math.PI*2;return [Math.cos(a)*(r-.045),top,Math.sin(a)*(r-.045)]}),Array.from({length:N},(_,i)=>{let a=i/N*Math.PI*2;return [Math.cos(a)*r,top-.045,Math.sin(a)*r]}),Array.from({length:N},(_,i)=>{let a=i/N*Math.PI*2;return [Math.cos(a)*r,bottom+.025,Math.sin(a)*r]}),Array.from({length:N},(_,i)=>{let a=i/N*Math.PI*2;return [Math.cos(a)*(r-.025),bottom,Math.sin(a)*(r-.025)]})];
 let sides=[];for(let j=0;j<3;j++)for(let i=0;i<N;i++){let k=(i+1)%N,a=(i+.5)/N*Math.PI*2,n=[Math.cos(a),j===0?.4:0,Math.sin(a)];if(dot(n,vz)<0)continue;let l=.72+.24*Math.max(0,dot(unit(n),light))+.07*Math.sin(a+1);sides.push({p:[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],d:dot(rings[j][i],vz),c:color(gallery?(gift?(j===0?[244,225,215]:[213,188,174]):(j===0?[244,242,236]:[225,222,214])):(j===0?[220,201,171]:[181,157,125]),gallery?.91+.11*l:l)});}sides.sort((a,b)=>a.d-b.d).forEach(s=>poly(s.p,s.c));
 const ring=rings[0],q=project([0,top,0]);let wood=ctx.createLinearGradient(q[0]-r*sc,q[1]-r*sc*.35,q[0]+r*sc,q[1]+r*sc*.45);wood.addColorStop(0,gallery?'#fffcf5':'#f2e6d2');wood.addColorStop(.55,gallery?(gift?'#f3e3d8':'#f2f0e8'):'#e4d0b4');wood.addColorStop(1,gallery?(gift?'#e2c9b9':'#d9d7cc'):'#cbb393');poly(ring,wood,null);
 ctx.save();ctx.beginPath();ring.forEach((p,i)=>{let a=project(p);i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1])});ctx.closePath();ctx.clip();
 if(!gallery)for(let j=0;j<54;j++){let z=-r+j*2*r/54;ctx.beginPath();for(let i=0;i<=100;i++){let x=-r+i*2*r/100,p=project([x,top+.002,z+.017*Math.sin(x*6+j*.3)+.009*Math.sin(x*14+j)]);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}ctx.lineWidth=j%9===0?.9:.48;ctx.strokeStyle=j%9===0?'#9f744324':'#a47c4610';ctx.stroke();}ctx.restore();
 ctx.strokeStyle=gallery?'#d8d4c780':'#b68e5b55';ctx.lineWidth=1;ctx.beginPath();ring.forEach((p,i)=>{let a=project(p);i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1])});ctx.closePath();ctx.stroke();
 }
 shadow(.10,-.019,.03,mesh.radius*(done?1.22:1.16),done?.29:.28);shadow(.0,-.017,0,Math.max(.24,mesh.radius*.54),done?.34:.48);
 // A gift scene suggests wrapping, without assuming the user made a specific object.
 if(gift){
   const r=Math.max(1.02,mesh.radius*1.19),x=r*.63,z=-r*.26,y=-.019,w=r*.17,h=r*.115;
   poly([[x-w,y,z-h],[x+w,y,z-h],[x+w,y,z+h],[x-w,y,z+h]],'#b65343','#a34639');
   poly([[x-.025,y+.002,z-h],[x+.025,y+.002,z-h],[x+.025,y+.002,z+h],[x-.025,y+.002,z+h]],'#f8e4cf',null);
 }
 paintMesh(ctx,mesh,model,project,vz,W,H,dpr);
 }
 function request(){if(!raf)raf=requestAnimationFrame(render)}
 function setModel(m){model={...m};const key=[m.shape,m.height,m.width,m.thickness,m.roundness,m.finish==='fluted'].join('|');if(key!==geometryKey){mesh=geometry(model);geometryKey=key;}request()}
 function orbit(dx,dy){stopCamera();yaw+=dx;pitch=scaleLimit(pitch+dy,.18,.70);request()}
 function changeZoom(d){stopCamera();zoom=scaleLimit(zoom+d,.72,1.38);request()}
 function stopCamera(){if(cameraRAF)cancelAnimationFrame(cameraRAF);cameraRAF=0;if(animating){animating=false;request()}}
 function getCamera(){return {yaw,pitch,zoom}}
 function setCamera(p){stopCamera();yaw=p.yaw;pitch=p.pitch;zoom=p.zoom;request()}
 function setDisplay(name){movieFrame=null;display=name;request()}
 function setMovieFrame(scene,t){if(!window.CraftMovieStage)return;const c=CraftMovieStage.camera(scene,t);movieFrame={scene,t,targetY:c.targetY};yaw=c.yaw;pitch=c.pitch;zoom=c.zoom;request()}

 function animateCamera(target,duration=650){
  stopCamera();const from=getCamera(),start=performance.now();animating=true;let last=-Infinity;
  function step(now){let t=Math.min(1,(now-start)/duration);if(now-last>=66||t===1){let e=t*t*(3-2*t);yaw=lerp(from.yaw,target.yaw,e);pitch=lerp(from.pitch,target.pitch,e);zoom=lerp(from.zoom,target.zoom,e);last=now;request()}if(t<1)cameraRAF=requestAnimationFrame(step);else{cameraRAF=0;animating=false;request()}}
  cameraRAF=requestAnimationFrame(step);
 }
 function reset(){setCamera({yaw:.30,pitch:.36,zoom:1})}
 const listeners=[];function on(type,fn,options){canvas.addEventListener(type,fn,options);listeners.push([type,fn,options])}let drag=null;if(interactive){on('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.classList.add('grabbing');});on('pointermove',e=>{if(!drag)return;orbit((e.clientX-drag.x)*.008,(e.clientY-drag.y)*.004);drag={x:e.clientX,y:e.clientY}});const stop=()=>{drag=null;canvas.classList.remove('grabbing')};on('pointerup',stop);on('pointercancel',stop);on('wheel',e=>{e.preventDefault();changeZoom(e.deltaY>0?-.06:.06)},{passive:false});on('keydown',e=>{let actions={ArrowLeft:()=>orbit(-.16,0),ArrowRight:()=>orbit(.16,0),ArrowUp:()=>orbit(0,.07),ArrowDown:()=>orbit(0,-.07),'+':()=>changeZoom(.1),'=':()=>changeZoom(.1),'-':()=>changeZoom(-.1)};if(actions[e.key]){e.preventDefault();actions[e.key]()}});}if(!standalone&&window.CraftMovieStage)CraftMovieStage.prepare(request);const ro=new ResizeObserver(request);ro.observe(canvas);if(!standalone)ro.observe(document.querySelector('.atelier-view'));return {dispose(){listeners.forEach(([type,fn,options])=>canvas.removeEventListener(type,fn,options));ro.disconnect();cancelAnimationFrame(raf);stopCamera();cancelAnimationFrame(raf);raf=0},setModel,orbit,changeZoom,reset,request,getCamera,setCamera,setDisplay,setMovieFrame,animateCamera,stopCamera};}
 return {create,profiles,materials};
})();



