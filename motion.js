/* Shared organic and fade transitions. */
window.CraftMotion=(()=>{
 const preference=matchMedia('(prefers-reduced-motion: reduce)');let enabled=true,active=false,mid=0,end=0,sequence=0;
 try{enabled=sessionStorage.getItem('kodawari-motion')!=='off'}catch{}
 const overlay=()=>document.querySelector('#atelier-wipe');
 function cancel(){sequence++;clearTimeout(mid);clearTimeout(end);active=false;overlay()?.classList.remove('active');}
 function run(next,{back=false,after,kind='fade'}={}){
  if(active)return false;
  if(!enabled||preference.matches||!overlay()){next();after?.();return true;}
  const el=overlay(),id=++sequence;active=true;el.dataset.direction=back?'back':'forward';el.dataset.kind=kind;el.classList.add('active');
  const duration=kind==='organic'?1200:550;
  mid=setTimeout(()=>{if(id!==sequence)return;next()},duration/2);
  end=setTimeout(()=>{if(id!==sequence)return;cancel();after?.()},duration+10);
  return true;
 }
 function reveal(el,back=false){
  if(!enabled||preference.matches||!el?.animate)return;
  el.getAnimations().forEach(a=>a.cancel());
  el.animate([{opacity:.65},{opacity:1}],{duration:420,easing:'cubic-bezier(.25,.1,.25,1)'});
 }
 return {run,cancel,reveal,get busy(){return active},get enabled(){return enabled&&!preference.matches},setEnabled(value){enabled=!!value;try{sessionStorage.setItem('kodawari-motion',enabled?'on':'off')}catch{}}};
})();
