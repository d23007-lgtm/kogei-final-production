/* Shared brush transition. The route is changed only when the stroke covers the screen. */
window.CraftMotion=(()=>{
 const preference=matchMedia('(prefers-reduced-motion: reduce)');let enabled=true,active=false,mid=0,end=0,sequence=0;
 try{enabled=sessionStorage.getItem('kodawari-motion')!=='off'}catch{}
 const overlay=()=>document.querySelector('#atelier-wipe');
 function cancel(){sequence++;clearTimeout(mid);clearTimeout(end);active=false;overlay()?.classList.remove('active');}
 function run(next,{back=false,after}={}){
  if(active)return false;
  if(!enabled||preference.matches||!overlay()){next();after?.();return true;}
  const el=overlay(),id=++sequence;active=true;el.dataset.direction=back?'back':'forward';el.classList.add('active');
  mid=setTimeout(()=>{if(id!==sequence)return;next()},280);
  end=setTimeout(()=>{if(id!==sequence)return;cancel();after?.()},570);
  return true;
 }
 function reveal(el,back=false){
  if(!enabled||preference.matches||!el?.animate)return;
  el.getAnimations().forEach(a=>a.cancel());
  el.animate([{opacity:.35,transform:'translateY('+(back?-6:6)+'px)'},{opacity:1,transform:'translateY(0)'}],{duration:210,easing:'cubic-bezier(.2,.7,.2,1)'});
 }
 return {run,cancel,reveal,get busy(){return active},get enabled(){return enabled&&!preference.matches},setEnabled(value){enabled=!!value;try{sessionStorage.setItem('kodawari-motion',enabled?'on':'off')}catch{}}};
})();
