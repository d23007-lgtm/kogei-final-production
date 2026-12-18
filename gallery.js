/* Dependency-free WebGL gallery. All meshes are original procedural models. */
(()=>{
'use strict';
const canvas=document.querySelector('#gallery'), stage=document.querySelector('#gallery-stage'), fallback=document.querySelector('#fallback'), toggle=document.querySelector('#motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let animate=!reduced.matches, targetX=0,targetY=0,px=0,py=0,frame=0,dirty=true;
function updateToggle(){toggle.setAttribute('aria-pressed',String(animate));toggle.textContent='動き：'+(animate?'オン':'オフ');}updateToggle();
function fail(){cancelAnimationFrame(frame);try{if(window.CraftSoftwareGallery&&window.CraftSoftwareGallery())return;}catch(e){console.warn('Gallery fallback:',e);} canvas.hidden=true;fallback.hidden=false;toggle.disabled=true;toggle.textContent='静止画表示';toggle.setAttribute('aria-pressed','false');}
let gl;try{gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');}catch(e){fail();return;}
const vert=`attribute vec3 aPosition; attribute vec3 aNormal; uniform mat4 uVP; uniform vec3 uOffset; varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal; void main(){vLocal=aPosition;vWorld=aPosition+uOffset;vNormal=aNormal;gl_Position=uVP*vec4(vWorld,1.0);}`;
const frag=`precision mediump float; varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal; uniform vec3 uColor; uniform float uKind; uniform vec3 uEye; uniform float uAlpha;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
void main(){vec3 n=normalize(vNormal);vec3 L=normalize(vec3(-3.0,6.0,5.0));vec3 V=normalize(uEye-vWorld);float d=max(dot(n,L),0.);float hemi=n.y*.5+.5;float lit=.58+.30*d+.16*hemi;vec3 c=uColor;float grain=hash(floor(vLocal*155.))-.5;float spec=pow(max(dot(n,normalize(L+V)),0.),30.);if(uKind==0.){c*=.97+grain*.045;spec*=.04;}else if(uKind==1.){float str=sin(vLocal.x*12.+sin(vLocal.z*11.+vLocal.x*3.)*1.8+sin(vLocal.x*37.)*.4);c*=.98+str*.045+grain*.06;spec*=.10;}else if(uKind==2.){c*=1.+grain*.075+.028*sin(vLocal.y*85.+sin(vLocal.x*17.)*1.6);spec*=.28;}else if(uKind==3.){float a=atan(vLocal.z,vLocal.x);float b=sin(a*36.+sin(vLocal.y*17.)*.5)*sin(vLocal.y*37.);c*=.92+.12*b+grain*.07;spec*=.07;}else if(uKind==4.){c*=1.+grain*.04;spec*=.52;}else if(uKind==5.){float rr=length(vLocal.xz);gl_FragColor=vec4(c,uAlpha*max(0.,1.-rr)*max(0.,1.-rr));return;}else if(uKind==6.){float rings=sin(vLocal.y*20.+sin(vLocal.x*8.+vLocal.z*6.)*2.3);c*=.96+.05*rings+grain*.07;spec*=.08;}gl_FragColor=vec4(clamp(c*lit+spec*vec3(1.,.96,.88),0.,1.),uAlpha);}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
let program;try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){console.warn(e);fail();return;}
gl.useProgram(program);const attr={p:gl.getAttribLocation(program,'aPosition'),n:gl.getAttribLocation(program,'aNormal')};const un={};['uVP','uOffset','uColor','uKind','uEye','uAlpha'].forEach(k=>un[k]=gl.getUniformLocation(program,k));
const sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const m=Math.hypot(...a)||1;return a.map(v=>v/m)};
function look(eye,center){const z=norm(sub(eye,center)),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];}
function ortho(w,h,n,f){return [2/w,0,0,0,0,2/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]}
function mul(a,b){let m=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)m[c*4+r]+=a[k*4+r]*b[c*4+k];return m;}
function hex(h){return h.replace('#','').match(/../g).map(v=>parseInt(v,16)/255)}
const objects=[],shadows=[];
function mesh(p,n,idx,color,kind,offset=[0,0,0],alpha=1,shadow=false){let v=new Float32Array(p.length*2);for(let i=0,j=0;i<p.length;i+=3,j+=6){v.set(p.slice(i,i+3),j);v.set(n.slice(i,i+3),j+3);}const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);(shadow?shadows:objects).push({b,ib,count:idx.length,color:hex(color),kind,offset,alpha});}
function box(x,y,z,w,h,d,color,kind=0){const p=[],n=[],idx=[];const a=w/2,b=h/2,c=d/2;const faces=[[[a,-b,-c],[a,b,-c],[a,b,c],[a,-b,c],[1,0,0]], [[-a,-b,c],[-a,b,c],[-a,b,-c],[-a,-b,-c],[-1,0,0]], [[-a,b,-c],[-a,b,c],[a,b,c],[a,b,-c],[0,1,0]], [[-a,-b,c],[-a,-b,-c],[a,-b,-c],[a,-b,c],[0,-1,0]], [[a,-b,c],[a,b,c],[-a,b,c],[-a,-b,c],[0,0,1]], [[-a,-b,-c],[-a,b,-c],[a,b,-c],[a,-b,-c],[0,0,-1]]];faces.forEach(f=>{let j=p.length/3;for(let k=0;k<4;k++){p.push(...f[k]);n.push(...f[4])}idx.push(j,j+1,j+2,j,j+2,j+3)});mesh(p,n,idx,color,kind,[x,y,z]);}
/* profile runs from bottom center, around the exterior, then down the interior. */
function smoothProfile(points){const out=[];for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];for(let k=0;k<3;k++){const t=k/3;out.push(b.map((v,j)=>Math.max(j===0?.001:0,.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t))));}}out.push(points.at(-1));return out;}
function lathe(profile,x,y,z,color,kind=2,rib=0,sc=1){profile=smoothProfile(profile);const p=[],n=[],idx=[],N=96;for(let j=0;j<profile.length;j++){let [r,h]=profile[j],before=profile[Math.max(0,j-1)],after=profile[Math.min(profile.length-1,j+1)];let dr=after[0]-before[0],dy=after[1]-before[1];for(let i=0;i<=N;i++){let a=2*Math.PI*i/N;let rr=r*(1+rib*Math.cos(a*12)*Math.min(1,h*4));let v=[rr*Math.cos(a)*sc,h*sc,rr*Math.sin(a)*sc];p.push(...v);n.push(...norm([dy*Math.cos(a),-dr,dy*Math.sin(a)]));if(j<profile.length-1&&i<N){const k=j*(N+1)+i;idx.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2);}}}mesh(p,n,idx,color,kind,[x,y,z]);}
function shadow(x,y,z,r){const p=[0,0,0],n=[0,1,0],idx=[];for(let i=0;i<=64;i++){let a=i*Math.PI*2/64;p.push(Math.cos(a),0,Math.sin(a));n.push(0,1,0);if(i<64)idx.push(0,i+1,i+2)}// radial local coords must remain normalized; shader uses actual local radius
for(let i=0;i<p.length;i+=3){p[i]*=r;p[i+2]*=r*.72;}mesh(p,n,idx,'#594735',5,[x,y,z],.29,true);}
const bowl=[[.01,0],[.28,0],[.33,.05],[.34,.12],[.45,.18],[.57,.27],[.68,.40],[.75,.57],[.77,.69],[.75,.72],[.70,.72],[.69,.64],[.64,.47],[.54,.32],[.40,.23],[.23,.19],[.01,.19]];
const vase=[[.01,0],[.35,0],[.42,.05],[.50,.25],[.55,.48],[.52,.75],[.43,1.02],[.27,1.22],[.20,1.31],[.20,1.44],[.25,1.48],[.24,1.53],[.17,1.53],[.15,1.43],[.15,1.29],[.22,1.12],[.31,.88],[.37,.55],[.33,.24],[.01,.15]];
const cup=[[.01,0],[.36,0],[.43,.06],[.47,.25],[.50,.72],[.51,.91],[.50,.95],[.45,.95],[.44,.85],[.42,.30],[.35,.13],[.01,.11]];
const plate=[[.01,0],[.41,0],[.45,.05],[.62,.09],[.80,.14],[.90,.22],[.92,.26],[.88,.28],[.83,.22],[.62,.15],[.35,.12],[.01,.12]];
const basket=[[.01,0],[.50,0],[.56,.08],[.62,.25],[.66,.55],[.66,.83],[.64,.88],[.59,.88],[.58,.78],[.55,.45],[.49,.18],[.01,.13]];
const pot=[[.01,0],[.36,0],[.44,.07],[.53,.22],[.57,.47],[.55,.65],[.48,.79],[.40,.88],[.38,.96],[.40,1.02],[.35,1.04],[.30,1.02],[.31,.88],[.40,.69],[.44,.43],[.40,.21],[.01,.12]];
const ys=[.62,2.63,4.64],xs=[-2.25,0,2.25];
// Wall and shelves, with shallow recess and real top/side faces.
box(0,3.25,-.97,11.5,10,.25,'#e8dfce');
box(0,-.20,1.7,13,.35,7,'#d8c9b1',1);
for(let i=0;i<3;i++){const y=ys[i];box(0,y-.095,.05,7.42,.19,1.75,'#c7ad8b',1);box(0,y-.22,-.54,7.15,.075,.23,'#b69b7e',1);for(let j=0;j<3;j++)shadow(xs[j],y+.008,.18,.86);}
// Upper shelf: clay, porcelain and carved wood.
lathe(vase,xs[0],ys[2],.1,'#b15b43',2,.014,.92);
lathe(bowl,xs[1],ys[2],.18,'#8da99b',4,.009,1.08);
lathe(cup,xs[2],ys[2],.13,'#d6b482',6,.045,1.13);
// Middle shelf: carved clay, dark lacquer and bamboo-inspired open form.
lathe(pot,xs[0],ys[1],.13,'#ded0b5',2,.092,1.12);
lathe(bowl,xs[1],ys[1],.12,'#4a4540',4,.005,1.04);
lathe(basket,xs[2],ys[1],.14,'#b99a63',3,.02,1.15);
// Lower shelf: broad wooden dish, pale celadon, warm red vessel.
lathe(plate,xs[0],ys[0],.17,'#b98a54',6,.015,1.02);
lathe(vase,xs[1],ys[0],.15,'#b7c4b8',4,.025,.83);
lathe(pot,xs[2],ys[0],.18,'#b85d47',2,.017,.99);
function draw(o){gl.bindBuffer(gl.ARRAY_BUFFER,o.b);gl.vertexAttribPointer(attr.p,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(attr.n,3,gl.FLOAT,false,24,12);gl.enableVertexAttribArray(attr.p);gl.enableVertexAttribArray(attr.n);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.ib);gl.uniform3fv(un.uOffset,o.offset);gl.uniform3fv(un.uColor,o.color);gl.uniform1f(un.uKind,o.kind);gl.uniform1f(un.uAlpha,o.alpha);gl.drawElements(gl.TRIANGLES,o.count,gl.UNSIGNED_SHORT,0);}
function resize(){const rect=stage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.75);const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true;}return w/h;}
function render(){const aspect=resize();const w=Math.max(8.15,7.15*aspect),h=w/aspect;const eye=[.4+px*.58,4.3+py*.38,15],center=[0,3.17,0];gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.91,.875,.81,1);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(un.uVP,false,mul(ortho(w,h,.1,40),look(eye,center)));gl.uniform3fv(un.uEye,eye);objects.forEach(draw);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);shadows.forEach(draw);gl.depthMask(true);gl.disable(gl.BLEND);dirty=false;}
function tick(){const x=animate?targetX:0,y=animate?targetY:0;const moving=Math.abs(x-px)+Math.abs(y-py)>.0005;if(moving){px+=(x-px)*.08;py+=(y-py)*.08;}if(dirty||moving)render();frame=requestAnimationFrame(tick);}
const pointer=e=>{if(!animate||e.pointerType==='touch')return;const r=stage.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width*2-1;targetY=1-(e.clientY-r.top)/r.height*2;};stage.addEventListener('pointermove',pointer);stage.addEventListener('pointerleave',()=>{targetX=targetY=0});toggle.addEventListener('click',()=>{animate=!animate;targetX=targetY=0;if(!animate){px=py=0;dirty=true;}updateToggle()});reduced.addEventListener('change',()=>{animate=!reduced.matches;targetX=targetY=px=py=0;dirty=true;updateToggle()});new ResizeObserver(()=>{dirty=true}).observe(stage);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});render();frame=requestAnimationFrame(tick);window.__galleryReady=true;fallback.hidden=true;toggle.disabled=false;
})();
