let watch=null, origin=null, searched=null, facilities=[], lastSearch=0, mounted=false, busy=false;
const distance=(a,b)=>{
 const rad=Math.PI/180, dlat=(b[0]-a[0])*rad, dlng=(b[1]-a[1])*rad;
 const h=Math.sin(dlat/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(dlng/2)**2;
 return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
};
function status(text){const el=document.querySelector('#finderStatus');if(el){el.textContent=text;el.classList.toggle('live-indicator',text.startsWith('Live location active'));}}
function draw(){
 const list=document.querySelector('#facilityList');if(!list||!origin)return;
 list.replaceChildren();
 const sorted=[...facilities].sort((a,b)=>distance(origin,a.point)-distance(origin,b.point)).slice(0,20);
 if(!sorted.length){const p=document.createElement('p');p.textContent='No mapped hospitals found within 15 km. Try opening Maps for a wider search.';list.append(p);return;}
 for(const f of sorted){
   const card=document.createElement('article');card.className='facility-card card';
   const img=document.createElement('img');img.src='/hospital.svg';img.alt='Hospital illustration';card.append(img);
   const body=document.createElement('div');body.className='facility-copy';
   const h=document.createElement('h3');h.textContent=f.name;body.append(h);
   const p=document.createElement('p');p.className='muted';p.textContent=distance(origin,f.point).toFixed(1)+' km away · straight-line distance';body.append(p);
   if(f.address){const a=document.createElement('p');a.className='sub';a.textContent=f.address;body.append(a);}
   const link=document.createElement('a');link.className='btn primary';link.textContent='Directions';
   link.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(f.point.join(','));
   link.target='_blank';link.rel='noopener';body.append(link);card.append(body);list.append(card);
 }
}
async function search(point){
 if(busy)return;
 busy=true;status('Searching OpenStreetMap for nearby hospitals…');
 try{
   const lat=point[0].toFixed(3),lng=point[1].toFixed(3);
   const q='[out:json][timeout:25];nwr["amenity"="hospital"](around:15000,'+lat+','+lng+');out center tags;';
   const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(35000)});
   if(!r.ok)throw Error('Service unavailable');
   const data=await r.json();
   facilities=(data.elements||[]).map(e=>{
     const t=e.tags||{}, point=[e.lat??e.center?.lat,e.lon??e.center?.lon];
     return {point,name:t.name||'Unnamed hospital',address:[t['addr:street'],t['addr:city']||t['addr:town']||t['addr:village']].filter(Boolean).join(', ')};
   }).filter(f=>f.point.every(Number.isFinite));
   searched=point;lastSearch=Date.now();if(mounted){draw();status('Live location active. Results sorted by straight-line distance.');}
 }catch{if(mounted)status('Hospital lookup unavailable. Check your internet connection or use the Maps link.');}
 finally{busy=false;}
}
export function unmountFinder(){
 mounted=false;if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null;}
 origin=null;searched=null;facilities=[];lastSearch=0;
}
export function mountFinder(){
 mounted=true;
 document.querySelector('#findLocation').onclick=()=>{
   if(!navigator.geolocation){status('Location is unavailable in this browser.');return;}
   if(watch!==null)navigator.geolocation.clearWatch(watch);
   status('Requesting location permission…');
   watch=navigator.geolocation.watchPosition(p=>{
     if(!mounted)return;
     origin=[p.coords.latitude,p.coords.longitude];
     const map=document.querySelector('#mapSearch');if(map)map.href='https://www.google.com/maps/search/hospitals/@'+origin.join(',')+',13z';
     draw();
     if(!searched||distance(searched,origin)>2&&Date.now()-lastSearch>120000)search(origin);
     else status('Live location active. Distances updated.');
   },e=>status('Location unavailable: '+e.message),{enableHighAccuracy:true,timeout:15000,maximumAge:15000});
 };
 document.querySelector('#stopLocation').onclick=()=>{
   if(watch!==null)navigator.geolocation.clearWatch(watch);
   watch=null;status('Live location stopped.');
 };
}
