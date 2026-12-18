// Keep a useful static title when scripting or graphics initialization fails.
(()=>{
 const note=document.querySelector('#startup-note');
 if(!window.__galleryReady){document.querySelector('#fallback').hidden=false;document.querySelector('#motion').disabled=true;}
 if(window.CraftNavigation && window.CraftMaking && typeof window.CraftAtelier?.create==='function' && typeof document.querySelector('#ready-start').onclick==='function'){
  document.querySelectorAll('.home [data-route]').forEach(b=>b.disabled=false);note.hidden=true;
 }else{note.textContent='操作機能を読み込めませんでした。SafariまたはChromeでWebページを再読み込みしてください。';}
})();
