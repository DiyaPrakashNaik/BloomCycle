const target=document.querySelector('#liveContent');
const id=new URLSearchParams(location.search).get('id');
async function refresh(){
 try{
   const r=await fetch('/api/live?id='+encodeURIComponent(id||''),{cache:'no-store'});
   if(!r.ok){target.textContent='This session has ended or expired.';return false;}
   const s=await r.json();
   target.replaceChildren();
   for(const text of ['Name: '+s.name,'Life stage: '+s.stage,'Blood group: '+s.blood,'Pregnancy week: '+(s.weeks??'Not applicable'),'Last BP: '+s.bp,'Updated: '+new Date(s.updated).toLocaleTimeString()]){
     const p=document.createElement('p');p.textContent=text;target.append(p);
   }
   const a=document.createElement('a');a.className='btn primary';a.textContent='Open latest location in Maps';a.href='https://maps.google.com/?q='+s.lat+','+s.lng;a.target='_blank';a.rel='noopener';target.append(a);
   return true;
 }catch{target.textContent='Unable to refresh the session.';return true;}
}
async function poll(){if(await refresh())setTimeout(poll,5000);}
poll();
