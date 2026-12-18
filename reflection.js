/* SCENE 6: reflection based on the actual making state, not sample objects. */
(()=>{'use strict';
const $=s=>document.querySelector(s), root=$('#reflection-screen'), api=window.CraftReflection={active:false};
const title=$('#reflection-heading'),subtitle=$('#rf-subtitle'),next=$('#rf-next'),save=$('#rf-secondary'),timeline=$('#rf-timeline'),grid=$('#rf-appeals');
const paths={material:'<path d="m4 7 8-4 8 4v10l-8 4-8-4V7Zm0 0 8 4 8-4m-8 4v10"/>',shape:'<ellipse cx="12" cy="6" rx="9" ry="3"/><path d="M3 6c1 9 4 13 9 13s8-4 9-13"/>',form:'<path d="M5 4v16M12 4v16M19 4v16M2 9h6m1 6h6m1-7h6"/>',color:'<path d="M12 3C8 9 5 11 5 15a7 7 0 0 0 14 0c0-4-3-6-7-12Z"/>',finish:'<path d="M5 20 19 6M4 14l6 6M13 4l7 7M15 2l7 7"/>',pattern:'<path d="M3 5q4-4 9 0t9 0M3 12q4-4 9 0t9 0M3 19q4-4 9 0t9 0"/>',light:'<path d="M4 20 20 4M12 12C6 5 16 2 22 2c0 7-1 17-11 15M13 11l5-1"/>',warm:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',texture:'<path d="M5 12c0-8 14-8 14 0 0 5-2 8-3 9M8 9c-2 3 1 8-2 10m4-7c0-3 5-3 5 1 0 3-1 5-2 8m-2-7v3m-2 2-1 2"/>',beauty:'<path d="M12 2c5 0 10 4 10 9 0 4-3 5-5 5h-2c-1 0-2 1-1 2 2 4-7 5-10-1C-1 9 5 2 12 2Z"/><path d="M6 8h.01M12 5h.01M18 8h.01M5 13h.01" stroke-width="3"/>',usable:'<path d="M5 13V8a2 2 0 0 1 4 0v4-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v4c0 5-4 7-8 7s-6-3-9-7a2 2 0 0 1 3-2l2 2"/>',self:'<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7ZM20 2v4m-2-2h4"/>'};
const icon=k=>'<svg class="rf-icon" viewBox="0 0 24 24" aria-hidden="true">'+paths[k]+'</svg>';
const ink=i=>'<svg aria-hidden="true" focusable="false" class="rf-ink" viewBox="0 0 150 64" preserveAspectRatio="none"><path pathLength="1" d="'+(i%2?'M82 6C57 1 23 6 11 19C-1 32 5 49 24 55C43 63 85 59 114 54C139 50 153 39 146 23C138 8 107 3 82 6L74 8':'M65 6C43 2 13 8 7 25C-1 46 13 57 43 58C71 60 111 58 133 49C149 43 151 24 137 14C121 3 96 4 69 6L59 7')+'"/></svg><span class="rf-check" aria-hidden="true">✓</span>';
const headings={material:'素材',shape:'形',form:'大きさ・厚み',color:'色',finish:'質感',pattern:'模様'};
const names={wood:'木',clay:'土',bamboo:'竹',glass:'ガラス',bowl:'茶碗',cup:'筒形',plate:'浅皿',vase:'花器',basket:'籠形',pot:'壺形',smooth:'なめらか',rough:'ざらざら',gloss:'つや',fluted:'しのぎ風',none:'模様なし',band:'帯',dots:'点',wave:'波','#83a094':'青磁色','#c18c6f':'赤土色','#e1d4b9':'生成り','#4d4944':'墨色','#bf9667':'木の色','#b83d30':'朱赤','#9cbec0':'淡い青','#d3b46c':'山吹','#b5a36b':'竹の色'};
const describe=(k,m)=>k==='form'?[(m.height<38?'低め':m.height>65?'高め':'高さは標準'),(m.width<38?'小さめ':m.width>65?'広め':'幅は標準'),(m.thickness<35?'薄め':m.thickness>65?'厚め':'厚みは標準')].join('・'):names[m[k]]||m[k]||'';
const appeals=[['light','軽やかさ'],['warm','温かみ'],['texture','素材感'],['beauty','色の美しさ'],['usable','使いやすさ'],['self','自分らしさ']];
let data=null,phase=0,chosen=new Set(),liked=new Set(),renders=[],hero=null,identity='';
const renderers=()=>renders.forEach(r=>r.request());
function makeRenderer(canvas,model,interactive=false){let r=CraftAtelier.create(canvas,{standalone:true,interactive});r.setCamera({yaw:.30,pitch:.35,zoom:.94});r.setModel(model);renders.push(r);return r}
function dispose(){renders.forEach(r=>r.dispose());renders=[];hero=null}
function paper(){const c=document.createElement('canvas');c.width=c.height=196;const ctx=c.getContext('2d');let seed=87;const rnd=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;let im=ctx.createImageData(196,196);for(let i=0;i<im.data.length;i+=4){let n=rnd();im.data[i]=n>.5?255:108;im.data[i+1]=n>.5?253:82;im.data[i+2]=n>.5?244:49;im.data[i+3]=Math.floor(rnd()*15)}ctx.putImageData(im,0,0);for(let i=0;i<200;i++){let x=rnd()*196,y=rnd()*196;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+3*rnd(),y+2,x+5*rnd(),y+4*rnd());ctx.lineWidth=.35;ctx.strokeStyle='rgba(112,84,44,.09)';ctx.stroke()}root.style.setProperty('--rf-texture','url('+c.toDataURL()+')')}
function label(set,items){return items.filter(([k])=>set.has(k)).map(([,v])=>v).join(' ・ ')||'選択なし'}
function update(){
 timeline.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(chosen.has(b.dataset.key))));grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(liked.has(b.dataset.key))));
 $('#rf-history-hint').textContent=chosen.size?chosen.size+'つ選択中':'複数選択できます';$('#rf-appeal-hint').textContent=liked.size?liked.size+'つ選択中':'複数選択できます';
 let selected=label(chosen,Object.entries(headings)),feelings=label(liked,appeals);
 $('#rf-name-choices').textContent=$('#rf-card-choices').textContent=selected;$('#rf-name-appeals').textContent=$('#rf-card-appeals').textContent=feelings;
 $('#rf-card-title').textContent=$('#rf-title').value.trim()||'無題';$('#rf-card-author').textContent=$('#rf-author').value.trim()||'作者名なし';$('#rf-card-prompt').textContent=data?.prompt?.label||'';
}
function build(){
 timeline.replaceChildren();grid.replaceChildren();
 data.snapshots.forEach(({key,model},i)=>{const b=document.createElement('button');b.type='button';b.className='rf-study';b.dataset.key=key;b.setAttribute('aria-pressed','false');b.innerHTML='<canvas aria-hidden="true"></canvas><div class="rf-paper rf-slip">'+icon(key)+'<strong></strong><small></small>'+ink(i)+'</div>';b.querySelector('strong').textContent=headings[key];b.querySelector('small').textContent=describe(key,model);b.addEventListener('click',()=>{if(CraftMotion.busy)return;chosen.has(key)?chosen.delete(key):chosen.add(key);update()});timeline.append(b);makeRenderer(b.querySelector('canvas'),model)});
 appeals.forEach(([k,v],i)=>{const b=document.createElement('button');b.type='button';b.className='rf-appeal';b.dataset.key=k;b.setAttribute('aria-pressed','false');b.innerHTML=icon(k)+'<span></span>'+ink(i);b.querySelector('span').textContent=v;b.onclick=()=>{if(CraftMotion.busy)return;liked.has(k)?liked.delete(k):liked.add(k);update()};grid.append(b)});
 hero=makeRenderer($('#rf-hero'),data.model,true);makeRenderer($('#rf-name-preview'),data.model);makeRenderer($('#rf-final-preview'),data.model);
}
function show(n){phase=n;root.classList.toggle('no-motion',!CraftMotion.enabled);const labels=[['どこにこだわった？',data.mode==='final'?'完成した作品を見ながら、大切にしたところに丸をつけよう。':'制作を振り返り、自分がこだわったところに丸をつけよう。'],['作品を眺めてみよう','自分の作品の、気に入ったところに丸をつけよう。'],['作品に名前をつけよう','作品名と作者名を記入して、自分の作品にラベルをつけよう。'],['あなたの作品','振り返りの記録を、作品カードとして残そう。']];title.textContent=labels[n][0];subtitle.textContent=labels[n][1];root.querySelectorAll('[data-phase]').forEach(e=>e.hidden=Number(e.dataset.phase)!==n);root.querySelectorAll('.rf-progress i').forEach((e,i)=>{e.classList.toggle('current',i===Math.min(n,2));e.classList.toggle('past',i<n)});$('#rf-progress').setAttribute('aria-label','振り返り '+(Math.min(n,2)+1)+' / 3');next.querySelector('.organic-text').textContent=['次へ','次へ','作品カードへ','お題に戻る'][n];save.hidden=n!==3;$('#rf-save-status').textContent='';update();renderers();if(!root.hidden){window.scrollTo(0,0);title.focus({preventScroll:true})}}
function navigate(n){CraftMotion.run(()=>show(n),{back:n<phase})}
api.reset=()=>{dispose();data=null;api.active=false;identity='';chosen.clear();liked.clear();$('#rf-title').value='';$('#rf-author').value='';timeline.replaceChildren();grid.replaceChildren()};
api.start=payload=>{const id=JSON.stringify(payload);if(id!==identity){api.reset();data=payload;identity=id;build()}api.active=true;show(0)};
$('#rf-back').onclick=()=>{if(CraftMotion.busy)return;if(phase)navigate(phase-1);else CraftNavigation.go(CraftMaking.active?'making':'prompts')};
next.onclick=()=>{if(CraftMotion.busy)return;if(phase<3)navigate(phase+1);else CraftNavigation.go('prompts')};
$('#rf-name-form').onsubmit=e=>{e.preventDefault();if(!CraftMotion.busy)navigate(3)};
$('#rf-title').oninput=update;$('#rf-author').oninput=update;root.querySelectorAll('[data-rf-orbit]').forEach(b=>b.onclick=()=>hero?.orbit(Number(b.dataset.rfOrbit)*.42,0));
window.addEventListener('craft:view',e=>{if(e.detail==='reflection'&&api.active){root.classList.toggle('no-motion',!CraftMotion.enabled);renderers()}});
function wrap(ctx,str,x,y,w,lineHeight){let line='';for(const ch of str){if(line&&ctx.measureText(line+ch).width>w){ctx.fillText(line,x,y);y+=lineHeight;line=ch}else line+=ch}if(line)ctx.fillText(line,x,y);return y+lineHeight}
save.onclick=async()=>{if(phase!==3||!data)return;const status=$('#rf-save-status');try{
 await document.fonts?.ready;
 const c=document.createElement('canvas');c.width=1440;c.height=1050;const ctx=c.getContext('2d');ctx.fillStyle='#f8f2e6';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#c7b9a1';ctx.lineWidth=2;ctx.strokeRect(28,28,1384,994);
 const source=$('#rf-final-preview');if(!source.width||!source.height)throw Error('preview unavailable');let w=650,h=w*source.height/source.width;if(h>660){h=660;w=h*source.width/source.height}ctx.drawImage(source,35+(650-w)/2,150+(660-h)/2,w,h);
 const x=715,W=652;ctx.fillStyle='#776b5c';ctx.font='500 26px "Zen Kaku Gothic New",sans-serif';let y=wrap(ctx,$('#rf-card-prompt').textContent,x,105,W,40);ctx.fillStyle='#39352f';ctx.font='700 46px "Zen Kaku Gothic New",sans-serif';y=wrap(ctx,$('#rf-card-title').textContent,x,y+25,W,57);ctx.font='500 29px "Zen Kaku Gothic New",sans-serif';y=wrap(ctx,$('#rf-card-author').textContent,x,y+10,W,38)+25;
 ctx.strokeStyle='#c7b9a1';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+W,y);ctx.stroke();for(const [label,id] of [['こだわったところ','#rf-card-choices'],['気に入ったところ','#rf-card-appeals']]){ctx.fillStyle='#776b5c';ctx.font='500 25px "Zen Kaku Gothic New",sans-serif';y=wrap(ctx,label,x,y+48,W,32);ctx.fillStyle='#39352f';ctx.font='700 30px "Zen Kaku Gothic New",sans-serif';y=wrap(ctx,$(id).textContent,x,y+7,W,39)}
 const stamp=$('.rf-stamp');if(stamp.complete&&stamp.naturalWidth)ctx.drawImage(stamp,70,860,140,140);
 c.toBlob(blob=>{if(!blob){status.textContent='保存できませんでした。もう一度お試しください。';return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='kodawari-work.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='作品カードの画像を作成しました。'},'image/png');
 }catch{status.textContent='保存できませんでした。もう一度お試しください。'}};
paper();
})();
