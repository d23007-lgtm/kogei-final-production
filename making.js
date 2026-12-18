(()=>{'use strict';
const $=s=>document.querySelector(s),form=$('#ready-rules'),screen=$('#making-screen'),controls=$('#making-controls'),canvas=$('#making-canvas'),renderer=CraftAtelier.create(canvas),api=window.CraftMaking={active:false};
const materials=[['wood','木','#bf9667'],['clay','土','#83a094'],['bamboo','竹','#b5a36b'],['glass','ガラス','#9cbec0']],shapes=[['bowl','茶碗'],['cup','筒形'],['plate','浅皿'],['vase','花器'],['basket','籠形'],['pot','壺形']],colors=[['#83a094','青磁色'],['#c18c6f','赤土色'],['#e1d4b9','生成り'],['#4d4944','墨色'],['#bf9667','木の色'],['#b83d30','朱赤'],['#9cbec0','淡い青'],['#d3b46c','山吹']],finishes=[['smooth','なめらか'],['rough','ざらざら'],['gloss','つや'],['fluted','しのぎ風']],patterns=[['none','なし'],['band','帯'],['dots','点'],['wave','波']];
const icons={shape:'<path d="M3 7h18c-1 8-4 12-9 12S4 15 3 7Z"/><ellipse cx="12" cy="7" rx="9" ry="3"/>',material:'<path d="m4 7 8-4 8 4v10l-8 4-8-4V7Zm0 0 8 4 8-4M12 11v10"/>',form:'<path d="M5 5v14M12 5v14M19 5v14"/><path d="M2 9h6m1 5h6m1-6h6"/>',color:'<path d="M12 3C8 9 5 11 5 15a7 7 0 0 0 14 0c0-4-3-6-7-12Z"/>',finish:'<path d="M5 20 19 6M4 14l6 6M13 4l7 7M15 2l7 7"/>',pattern:'<path d="M3 5q4-4 9 0t9 0M3 12q4-4 9 0t9 0M3 19q4-4 9 0t9 0"/>'};
const tools=[['shape','形'],['material','素材'],['form','調整'],['color','色'],['finish','加工'],['pattern','模様']];let rule,model,stage=0,tool='form',deadline=0,ticker=0,history=[],checkpoints=[],pos=0,done=false,motion=CraftMotion.enabled,confettiRAF=0,celebrateTimer=0,revealTimer=0,movieTimer=0,movieRAF=0,workCamera=null,movieActive=false,sound=false,audioContext=null;
const stepKeys=['material','shape','form','color','finish','pattern'],questions=['どんな素材を選ぶ？','どんな形にする？','どんな厚み・大きさにする？','どんな色にする？','どんな質感にする？','模様をつける？'];
function icon(name){return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]||''}</svg>`}
function record(){const copy=JSON.stringify(model);if(history[pos]!==copy){history=history.slice(0,pos+1);history.push(copy);pos=history.length-1;}historyButtons()}
function historyButtons(){$('#atelier-undo').disabled=pos===0;$('#atelier-redo').disabled=pos>=history.length-1;}
function setModel(key,value){model[key]=value;if(key==='material')model.color=materials.find(x=>x[0]===value)[2];record();render();}
function refreshModel(){renderer.setModel(model);let a=materials.find(x=>x[0]===model.material)?.[1]||'',b=shapes.find(x=>x[0]===model.shape)?.[1]||'';$('#atelier-model-label').textContent=`${a}・${b}`;}
function updateTime(){let el=$('#making-time'),ext=$('#making-extend');if(!deadline){el.textContent='∞';el.setAttribute('aria-label','時間制限なし');ext.hidden=true;return}let rem=Math.max(0,Math.ceil((deadline-Date.now())/1000));el.textContent=String(Math.floor(rem/60)).padStart(2,'0')+':'+String(rem%60).padStart(2,'0');el.setAttribute('aria-label',`残り${Math.floor(rem/60)}分${rem%60}秒`);ext.hidden=rem>0||done;if(!rem)clearInterval(ticker)}
function begin(){if(CraftMotion.busy)return;const fd=new FormData(form);rule={mode:fd.get('mode'),minutes:Number(fd.get('duration')),constraint:fd.get('constraint')};let mat=rule.constraint==='any'?'clay':rule.constraint;model={material:mat,shape:'bowl',width:50,height:50,thickness:38,roundness:50,color:materials.find(x=>x[0]===mat)[2],finish:'smooth',pattern:'none',accent:'#f2e5d0'};history=[JSON.stringify(model)];checkpoints=[];window.CraftReflection?.reset();pos=0;stage=0;tool='form';done=false;clearResult();renderer.setDisplay('work');api.active=true;deadline=rule.minutes?Date.now()+rule.minutes*60000:0;try{sessionStorage.setItem('kodawari-rules',JSON.stringify(rule))}catch{}let prompt=window.CraftNavigation.getPrompt()?.label||'';$('#making-prompt').textContent=prompt;$('#step-context').textContent=prompt;$('#atelier-prompt-art').innerHTML=$('#ready-art').innerHTML;renderer.reset();window.CraftNavigation.go('making')}
function choiceGroup(label,items,key,style=''){let wrap=document.createElement('div');wrap.className='atelier-group';if(label){let h=document.createElement('h3');h.textContent=label;wrap.append(h)}let g=document.createElement('div');g.className='atelier-choices '+style;g.setAttribute('role','group');g.setAttribute('aria-label',label||'選択肢');items.forEach(([v,t,c])=>{let b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(model[key]===v));if(c){let sw=document.createElement('i');sw.className='material-swatch';sw.style.background=c;b.append(sw)}else if(key==='shape'){let svg=document.createElement('span');svg.className='shape-preview';const paths={bowl:'M6 11H42Q39 33 24 34Q9 33 6 11Z',cup:'M12 5H36L33 35H15Z',plate:'M3 16H45Q39 26 24 27Q9 26 3 16Z',vase:'M19 4H29V13Q43 23 35 35H13Q5 23 19 13Z',basket:'M7 7H41L36 35H12Z',pot:'M16 5H32L30 12Q44 22 36 35H12Q4 22 18 12Z'};svg.innerHTML=`<svg viewBox="0 0 48 40"><path d="${paths[v]}" fill="currentColor" stroke="none"/><path d="M9 11Q24 17 39 11" stroke="var(--white)" opacity=".45" stroke-width="1.5" fill="none"/></svg>`;b.append(svg)}let span=document.createElement('span');span.textContent=t;b.append(span);b.onclick=()=>setModel(key,v);g.append(b)});wrap.append(g);return wrap}
function range(label,key){let row=document.createElement('label');row.className='atelier-range';let title=document.createElement('span');title.textContent=label;let out=document.createElement('output');out.value=model[key];let r=document.createElement('input');r.type='range';r.min=0;r.max=100;r.value=model[key];r.setAttribute('aria-label',label);r.style.setProperty('--fill',r.value+'%');r.oninput=()=>{model[key]=+r.value;out.value=r.value;r.style.setProperty('--fill',r.value+'%');refreshModel()};r.onchange=record;row.append(title,out,r);return row}
function render(){if(!rule||!model)return;const step=rule.mode==='step';screen.dataset.mode=rule.mode;screen.dataset.done=String(done);$('#atelier-tools').hidden=step;$('#atelier-step-title').hidden=!step;$('#atelier-left').hidden=step;$('#step-reference').hidden=!step;$('#making-prev').hidden=!step||stage===0;$('#step-question').textContent=questions[stage];$('#making-heading').textContent=done?'完成':step?questions[stage]:'自由につくる';canvas.setAttribute('aria-label',done?'完成した作品。ドラッグまたは矢印キーで回転、プラス・マイナスで拡大縮小':'3D制作空間。ドラッグまたは矢印キーで回転、プラス・マイナスで拡大縮小');$('#making-next .organic-text').textContent=step&&stage<stepKeys.length-1?'次へ':'完成';$('#making-progress').replaceChildren();if(step){for(let i=0;i<stepKeys.length;i++){let p=document.createElement('span');p.className='progress-dot';p.dataset.state=i===stage?'current':i<stage?'past':'future';p.textContent=i===stage?i+1:'';$('#making-progress').append(p)}$('#making-progress').setAttribute('aria-label',`${stage+1}/${stepKeys.length}`)}else{$('#making-progress').textContent=''}
 let bar=$('#atelier-tools');bar.replaceChildren();if(!step)tools.forEach(([key,name])=>{let b=document.createElement('button');b.type='button';b.innerHTML=icon(key)+`<span>${name}</span>`;b.setAttribute('aria-pressed',String(key===tool));b.setAttribute('aria-label',name);b.onclick=()=>{if(CraftMotion.busy||tool===key)return;tool=key;render();CraftMotion.reveal(controls)};bar.append(b)});
 controls.replaceChildren();let key=step?stepKeys[stage]:tool;let heading=document.createElement('h3');heading.className='atelier-control-heading';heading.textContent=tools.find(x=>x[0]===key)[1];if(!step)controls.append(heading);let allowed=materials.filter(x=>rule.constraint==='any'||rule.constraint===x[0]);
 if(key==='material')controls.append(choiceGroup('',allowed,'material','swatch-choices'));if(key==='shape')controls.append(choiceGroup('',shapes,'shape','shape-choices'));if(key==='form'){if(step){controls.append(choiceGroup('厚み',[[15,'薄め'],[50,'標準'],[85,'厚め']],'thickness'),choiceGroup('高さ',[[20,'低め'],[50,'標準'],[85,'高め']],'height'),choiceGroup('広がり',[[20,'小さめ'],[50,'標準'],[85,'広め']],'width'))}else controls.append(range('高さ','height'),range('広がり','width'),range('厚み','thickness'),range('丸み','roundness'))}if(key==='color')controls.append(choiceGroup('',colors.map(([v,t])=>[v,t,v]),'color','color-choices'));if(key==='finish')controls.append(choiceGroup('',finishes,'finish'));if(key==='pattern')controls.append(choiceGroup('',patterns,'pattern'),choiceGroup('模様の色',[['#f2e5d0','白','#f2e5d0'],['#39352f','墨','#39352f'],['#b83d30','朱','#b83d30']],'accent','color-choices'));
 $('#atelier-result').hidden=!done;historyButtons();refreshModel();}
function restore(offset){if(pos+offset<0||pos+offset>=history.length)return;pos+=offset;model=JSON.parse(history[pos]);render()}
function showHints(){let key=rule.mode==='step'?stepKeys[stage]:tool,notes={material:['素材を変えてみる','同じ形で素材を変え、印象の違いを比べてみよう。'],shape:['輪郭を比べる','口の広さや高さで、どんな印象の違いが生まれる？'],form:['厚みを比べる','薄め・厚めを試して、見た目の軽やかさがどう変わるか観察しよう。'],color:['色を比べる','同じ形のまま、明るい色と暗い色を試してみよう。'],finish:['表面を比べる','光の反射や凹凸の違いに注目してみよう。'],pattern:['模様を比べる','模様を足す前と後で、形の見え方を比べてみよう。']};let [h,p]=notes[key];let box=$('#hint-content');box.replaceChildren();let t=document.createElement('h3');t.textContent=h;let q=document.createElement('p');q.textContent=p;box.append(t,q);$('#atelier-hints').showModal()}
const result=$('#atelier-result'),canAnimate=()=>CraftMotion.enabled;
const galleryCamera={yaw:.32,pitch:.31,zoom:1};
function clearConfetti(){
 clearTimeout(celebrateTimer);cancelAnimationFrame(confettiRAF);confettiRAF=0;
 const c=$('#celebration');c.getContext('2d').clearRect(0,0,c.width,c.height);
}
function stopReveal(){
 clearTimeout(revealTimer);clearConfetti();result.classList.remove('is-revealing','wait-for-brush');screen.classList.remove('is-revealing','wait-for-brush');
}
function clearResult(){
 stopReveal();clearTimeout(movieTimer);cancelAnimationFrame(movieRAF);movieRAF=0;movieActive=false;renderer.stopCamera();renderer.setDisplay('gallery');
 result.classList.remove('is-movie');delete result.dataset.movieScene;screen.classList.remove('movie-playing');$('#result-movie-caption').hidden=true;$('#movie-skip').hidden=true;$('#movie-progress').hidden=true;
 if(audioContext){audioContext.close().catch(()=>{});audioContext=null}
}
function celebrate(){
 if(!canAnimate()||!done||movieActive||screen.hidden)return;
 const c=$('#celebration'),ctx=c.getContext('2d'),r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);
 if(!r.width||!r.height)return;
 c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0);
 const W=r.width,H=r.height,start=performance.now(),palette=['#bc5142','#d2ad70','#87a395','#e8ba83','#f4e3c6','#afc5c0'];
 // The piece appears first, then two simultaneous side bursts travel through the whole
 // frame, including in front of the work. Small, airy paper pieces preserve its outline.
 const count=W<600?72:108,paperScale=Math.max(.75,Math.min(1.15,W/900));
 const parts=Array.from({length:count},(_,i)=>{
  const left=i%2===0,dir=left?1:-1,far=i%5<3;
  return {dir,x:W*(left?.015+Math.random()*.055:.985-Math.random()*.055),
   y:H*(.76+Math.random()*.17),travel:W*(far?.52+Math.random()*.44:.23+Math.random()*.32),
   lift:H*(.33+Math.random()*.60),fall:H*(.27+Math.random()*.20),
   duration:2.25+Math.random()*1.05,delay:Math.random()*.39,rot:Math.random()*Math.PI*2,
   spin:(Math.random()-.5)*7,color:palette[i%palette.length],
   size:(4.2+Math.random()*6.6)*paperScale,aspect:.42+Math.random()*.52,
   flutter:3+Math.random()*11,phase:Math.random()*Math.PI*2};
 });
 function draw(t){
  const elapsed=(t-start)/1000;ctx.clearRect(0,0,W,H);
  if(!done||movieActive||screen.hidden||!canAnimate()||elapsed>3.8){confettiRAF=0;return}
  for(const p of parts){
   const u=(elapsed-p.delay)/p.duration;if(u<0||u>1)continue;
   // Decelerate horizontally; the scattered endpoints and flutter avoid a rigid crossing.
   const x=p.x+p.dir*p.travel*(1-Math.pow(1-u,1.65))+Math.sin(u*10+p.phase)*p.flutter*Math.sin(Math.PI*u);
   const y=p.y-p.lift*4*u*(1-u)+p.fall*u;
   if(x<-20||x>W+20||y<-20||y>H+20)continue;
   ctx.save();ctx.globalAlpha=.86*Math.min(1,u*16,(1-u)*6);ctx.translate(x,y);ctx.rotate(p.rot+p.spin*u);
   ctx.scale(.22+.78*Math.abs(Math.cos(u*12+p.phase)),1);ctx.fillStyle=p.color;
   const n=p.size,m=n*p.aspect;
   ctx.beginPath();ctx.moveTo(-n/2,-m/2);ctx.lineTo(n*.49,-m*.43);ctx.lineTo(n*.42,m*.51);ctx.lineTo(-n*.46,m*.38);ctx.closePath();ctx.fill();ctx.restore();
  }
  confettiRAF=requestAnimationFrame(draw);
 }
 confettiRAF=requestAnimationFrame(draw);
}
function stampSound(){
 if(!sound||!canAnimate())return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  audioContext=new Audio();audioContext.resume().catch(()=>{});
  const now=audioContext.currentTime+.76,osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(155,now);osc.frequency.exponentialRampToValueAtTime(58,now+.11);
  gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.065,now+.009);gain.gain.exponentialRampToValueAtTime(.001,now+.13);
  osc.connect(gain).connect(audioContext.destination);osc.start(now);osc.stop(now+.15);
 }catch{}
}
function finish(){
 if(done||CraftMotion.busy)return;
 CraftMotion.run(()=>{
  clearResult();record();if(rule.mode==='step')checkpoints[stage]={...model};workCamera=renderer.getCamera();done=true;clearInterval(ticker);
  try{sessionStorage.setItem('kodawari-current-work',JSON.stringify({model,prompt:window.CraftNavigation.getPrompt(),rule}))}catch{}
  renderer.setDisplay('gallery');
  if(canAnimate()){
   renderer.setCamera({yaw:workCamera.yaw,pitch:workCamera.pitch,zoom:.94});
   screen.classList.add('is-revealing');result.classList.add('is-revealing');
   // Pause the initial stamp reveal until the brush has cleared the screen.
   result.classList.add('wait-for-brush');screen.classList.add('wait-for-brush');
  }else renderer.setCamera(galleryCamera);
  render();screen.scrollTop=0;canvas.focus({preventScroll:true});screen.scrollTop=0;
 },{after:()=>{
  if(!done||screen.hidden)return;
  screen.classList.remove('wait-for-brush');result.classList.remove('wait-for-brush');
  if(canAnimate()){
   renderer.animateCamera(galleryCamera,740);
   stampSound();celebrateTimer=setTimeout(celebrate,1080);revealTimer=setTimeout(()=>{screen.classList.remove('is-revealing');result.classList.remove('is-revealing')},1550);
  }else{stopReveal();renderer.setCamera(galleryCamera)}
 }});
}
// Optional context movie, with the user's actual model and scene-specific shots.
function movieSpec(){
 const key=window.CraftNavigation.getPrompt()?.id;
 if(key==='gift')return {scene:'gift',label:'大切な人へ'};
 if(['warm','usable','lasting','rice'].includes(key))return {scene:'life',label:'暮らしの中へ'};
 if(['material','nature'].includes(key))return {scene:'gallery',label:'素材の表情を見つめる'};
 return {scene:'gallery',label:'自分だけの作品'};
}
function startMovie(){
 if(!done||movieActive||CraftMotion.busy||!window.CraftMovieStage)return;
 stopReveal();movieActive=true;let spec=movieSpec();
 result.dataset.movieScene=spec.scene;result.classList.add('is-movie');screen.classList.add('movie-playing');
 $('#movie-heading').textContent=spec.label;$('#result-movie-caption').hidden=false;$('#movie-skip').hidden=false;
 const progress=$('#movie-progress');progress.hidden=false;progress.value=0;
 renderer.stopCamera();
 const animated=canAnimate(),duration=animated?CraftMovieStage.duration:2200,start=performance.now();
 let last=-Infinity;
 renderer.setMovieFrame(spec.scene,animated?0:1);
 screen.scrollTop=0;$('#movie-skip').focus({preventScroll:true});screen.scrollTop=0;
 function step(now){
  if(!movieActive||screen.hidden)return;
  const t=Math.min(1,(now-start)/duration);
  progress.value=t*100;
  if(animated&&(now-last>=60||t===1)){renderer.setMovieFrame(spec.scene,t);last=now}
  if(t<1)movieRAF=requestAnimationFrame(step);else{movieRAF=0;endMovie()}
 }
 movieRAF=requestAnimationFrame(step);
}
function endMovie(){
 if(!movieActive)return;clearTimeout(movieTimer);cancelAnimationFrame(movieRAF);movieRAF=0;movieActive=false;
 renderer.stopCamera();renderer.setDisplay('gallery');renderer.setCamera(galleryCamera);
 result.classList.remove('is-movie');delete result.dataset.movieScene;screen.classList.remove('movie-playing');
 $('#result-movie-caption').hidden=true;$('#movie-skip').hidden=true;$('#movie-progress').hidden=true;
 screen.scrollTop=0;$('#result-movie').focus({preventScroll:true});screen.scrollTop=0;
}
$('#ready-start').onclick=begin;$('#making-back').onclick=()=>window.CraftNavigation.go('ready');$('#making-prev').onclick=()=>{if(CraftMotion.busy)return;stage=Math.max(0,stage-1);render();CraftMotion.reveal(controls,true)};$('#making-next').onclick=()=>{if(CraftMotion.busy)return;if(rule.mode==='step'&&stage<stepKeys.length-1){record();checkpoints[stage]={...model};stage++;render();CraftMotion.reveal(controls)}else finish()};$('#atelier-undo').onclick=()=>restore(-1);$('#atelier-redo').onclick=()=>restore(1);$('#making-extend').onclick=()=>{deadline=0;updateTime()};$('#zoom-in').onclick=()=>renderer.changeZoom(.10);$('#zoom-out').onclick=()=>renderer.changeZoom(-.10);$('#camera-reset').onclick=()=>renderer.reset();$('#atelier-reference').onclick=showHints;$('#step-reference').onclick=showHints;$('#hint-close').onclick=()=>$('#atelier-hints').close();$('#atelier-settings').onclick=()=>{$('#pref-current').textContent=`${rule.mode==='step'?'選んでつくる':'自由につくる'} ／ ${rule.minutes?rule.minutes+'分':'時間制限なし'}`;$('#atelier-motion').checked=CraftMotion.enabled;$('#atelier-sound').checked=sound;$('#atelier-preferences').showModal()};$('#atelier-motion').onchange=e=>{motion=e.target.checked;CraftMotion.setEnabled(motion)};$('#atelier-sound').onchange=e=>{sound=e.target.checked};$('#pref-close').onclick=()=>$('#atelier-preferences').close();$('#pref-back').onclick=()=>{$('#atelier-preferences').close();window.CraftNavigation.go('ready')};$('#result-resume').onclick=()=>CraftMotion.run(()=>{clearResult();done=false;renderer.setDisplay('work');if(workCamera)renderer.setCamera(workCamera);render();updateTime();if(deadline)ticker=setInterval(updateTime,250);$('#making-next').focus({preventScroll:true})},{back:true});
$('#result-exit').onclick=()=>{if(CraftMotion.busy||!done||!window.CraftReflection)return;record();const fields={material:['material'],shape:['shape'],form:['width','height','thickness','roundness'],color:['color'],finish:['finish'],pattern:['pattern','accent']};const trail=history.slice(0,pos+1).map(x=>JSON.parse(x));
 const snapshots=rule.mode==='step'?stepKeys.map((key,i)=>({key,model:checkpoints[i]||{...model}})):stepKeys.map(key=>{let last=-1;for(let i=1;i<trail.length;i++)if(fields[key].some(k=>trail[i][k]!==trail[i-1][k]))last=i;return {key,last,model:last>=0?trail[last]:{...model}}}).filter(v=>v.last>=0).sort((a,b)=>a.last-b.last);
 window.CraftReflection.start({model:{...model},prompt:window.CraftNavigation.getPrompt(),rule:{...rule},snapshots:snapshots.length?snapshots:stepKeys.map(key=>({key,model:{...model}})),mode:rule.mode==='step'?'steps':snapshots.length?'history':'final'});clearResult();window.CraftNavigation.go('reflection')};
$('#result-movie').onclick=startMovie;$('#movie-skip').onclick=endMovie;screen.addEventListener('keydown',e=>{if(e.key==='Escape'&&movieActive){e.preventDefault();endMovie()}});
window.addEventListener('craft:view',e=>{clearInterval(ticker);if(e.detail==='making'&&api.active){render();updateTime();if(deadline&&!done)ticker=setInterval(updateTime,250);if(done){stopReveal();renderer.setDisplay('gallery');renderer.setCamera(galleryCamera)}}else clearResult()});
})();




