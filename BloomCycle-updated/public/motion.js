const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const destinations=[
 ['Overview','overview'],['Health journal','journal'],['AI insights','insights'],['Wellness hub','wellness'],
 ['Care circle','care'],['Hospital finder','finder'],['Profile & settings','settings'],
 ['AI assistant','assistant'],['Log a check-in','log'],['Health check','screen'],['Emergency SOS','sos']
];
let previousPill=null, dispatch=()=>{};
export async function withProgress(work){
 const button=document.activeElement?.closest('button[type="submit"],form button:not([type="button"])');
 if(!button)return work();
 button.classList.add('is-processing');button.setAttribute('aria-busy','true');
 try{return await work();}finally{button.classList.remove('is-processing');button.removeAttribute('aria-busy');}
}
export function refreshMotion(){
 requestAnimationFrame(()=>{
   const nav=document.querySelector('#nav'), active=nav?.querySelector('.nav-item.active');
   if(!nav||!active){previousPill=null;return;}
   nav.querySelector('.motion-pill')?.remove();
   const rect=active.getBoundingClientRect(), parent=nav.getBoundingClientRect();
   const target={x:rect.left-parent.left+nav.scrollLeft,y:rect.top-parent.top+nav.scrollTop,w:rect.width,h:rect.height};
   const pill=document.createElement('span');pill.className='motion-pill';pill.setAttribute('aria-hidden','true');
   const place=p=>{pill.style.width=p.w+'px';pill.style.height=p.h+'px';pill.style.transform='translate('+p.x+'px,'+p.y+'px)';};
   place(previousPill||target);nav.prepend(pill);
   requestAnimationFrame(()=>{pill.classList.add('glide');place(target);});
   previousPill=target;
 });
 const heart=document.querySelector('[data-heart]');
 if(heart){const saved=localStorage.getItem('bloom-saved-dashboard')==='yes';heart.setAttribute('aria-pressed',String(saved));heart.classList.toggle('heart-on',saved);}
}
export function initMotion(callback){
 dispatch=callback;
 const wrap=document.querySelector('#searchWrap'),toggle=document.querySelector('#searchToggle'),panel=document.querySelector('#workspaceSearch');
 const input=document.querySelector('#searchInput'),results=document.querySelector('#searchResults');
 const menu=document.querySelector('#quickMenu'),menuPanel=document.querySelector('#quickMenuPanel');
 const closeSearch=()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false');};
 const closeMenu=()=>{menuPanel.hidden=true;menu.setAttribute('aria-expanded','false');};
 function fill(){
   const q=input.value.trim().toLowerCase();
   const found=destinations.filter(([label])=>label.toLowerCase().includes(q));
   results.replaceChildren();
   for(const [label,action] of found){
     const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{closeSearch();dispatch(action);};results.append(b);
   }
   if(!found.length){const p=document.createElement('p');p.textContent='No matching pages';results.append(p);}
 }
 toggle.onclick=()=>{const opening=panel.hidden;closeMenu();panel.hidden=!opening;toggle.setAttribute('aria-expanded',String(opening));if(opening){input.value='';fill();input.focus();}};
 input.addEventListener('input',fill);
 input.addEventListener('keydown',e=>{
   if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus();}
   if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click();}
 });
 menu.onclick=()=>{const opening=menuPanel.hidden;closeSearch();menuPanel.hidden=!opening;menu.setAttribute('aria-expanded',String(opening));};
 menuPanel.addEventListener('click',e=>{const b=e.target.closest('[data-quick-action]');if(b){closeMenu();dispatch(b.dataset.quickAction);}});
 document.addEventListener('pointerdown',e=>{if(!wrap.contains(e.target))closeSearch();if(!menu.parentElement.contains(e.target))closeMenu();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSearch();closeMenu();}});
 document.addEventListener('click',e=>{
   const heart=e.target.closest('[data-heart]');if(!heart)return;
   const on=heart.getAttribute('aria-pressed')!=='true';
   heart.setAttribute('aria-pressed',String(on));heart.classList.toggle('heart-on',on);
   localStorage.setItem('bloom-saved-dashboard',on?'yes':'no');
 });
 const fine=matchMedia('(pointer: fine)');
 let lastX=0,lastTime=0,settle;
 document.addEventListener('pointermove',e=>{
   if(reduced()||!fine.matches)return;
   const now=performance.now(),velocity=lastTime&&now-lastTime<100?(e.clientX-lastX)/Math.max(8,now-lastTime):0;
   lastX=e.clientX;lastTime=now;
   const magnetic=e.target.closest('[data-magnetic],#assistantDock,.install-btn');
   document.querySelectorAll('.magnet-active').forEach(el=>{if(el!==magnetic){el.classList.remove('magnet-active');el.style.removeProperty('--mx');el.style.removeProperty('--my');}});
   if(magnetic){const r=magnetic.getBoundingClientRect();magnetic.classList.add('magnet-active');magnetic.style.setProperty('--mx',(e.clientX-r.left-r.width/2)*.09+'px');magnetic.style.setProperty('--my',(e.clientY-r.top-r.height/2)*.12+'px');}
   const hero=e.target.closest('.hero');
   document.querySelectorAll('.tilt-active').forEach(el=>{if(el!==hero){el.classList.remove('tilt-active');el.style.removeProperty('--tilt');}});
   if(hero){
     hero.classList.add('tilt-active');hero.style.setProperty('--tilt',Math.max(-6,Math.min(6,velocity*5))+'deg');
     clearTimeout(settle);settle=setTimeout(()=>{hero.style.setProperty('--tilt','0deg');},120);
   }
 });
 document.addEventListener('pointerleave',()=>document.querySelectorAll('.magnet-active,.tilt-active').forEach(el=>el.classList.remove('magnet-active','tilt-active')));
 window.addEventListener('resize',()=>{previousPill=null;refreshMotion();});
}
export function holdToConfirm(){
 return new Promise(resolve=>{
   const d=document.createElement('dialog');d.className='hold-dialog';
   d.innerHTML='<h2>Delete journal entry?</h2><p>This removes the entry from the journal.</p><button class="hold-button" type="button"><span>Hold to delete</span></button><div class="row wide"><button class="btn" data-cancel>Cancel</button><button class="text-btn" data-confirm>Confirm with a click</button></div>';
   document.body.append(d);d.showModal();
   const hold=d.querySelector('.hold-button');let frame=0,start=0,done=false;
   const reset=()=>{cancelAnimationFrame(frame);start=0;hold.style.setProperty('--hold','0%');};
   const finish=value=>{if(done)return;done=true;reset();d.close();d.remove();resolve(value);};
   const tick=now=>{if(!start)return;const p=Math.min(1,(now-start)/900);hold.style.setProperty('--hold',p*100+'%');if(p===1)finish(true);else frame=requestAnimationFrame(tick);};
   const begin=()=>{if(start)return;start=performance.now();frame=requestAnimationFrame(tick);};
   hold.addEventListener('pointerdown',e=>{if(e.button!==0)return;hold.setPointerCapture(e.pointerId);begin();});
   for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])hold.addEventListener(type,reset);
   hold.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();begin();}});
   hold.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key))reset();});
   d.querySelector('[data-cancel]').onclick=()=>finish(false);
   d.querySelector('[data-confirm]').onclick=()=>finish(true);
   d.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
 });
}
