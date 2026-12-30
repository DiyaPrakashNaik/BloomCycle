const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'dist');
fs.mkdirSync(out,{recursive:true});
for(const name of fs.readdirSync(path.join(root,'public'))){
  if(fs.statSync(path.join(root,'public',name)).isFile())fs.copyFileSync(path.join(root,'public',name),path.join(out,name));
}
fs.copyFileSync(path.join(root,'src/insights.js'),path.join(out,'insights.js'));
const server=fs.readFileSync(path.join(root,'src/server.js'),'utf8');
const between=(a,b)=>{const i=server.indexOf(a),j=server.indexOf(b,i);if(i<0||j<0)throw Error('Missing section '+a);return server.slice(i,j);};
const labels=between('const activityLabels=', 'function recordActivity');
const dates=between('const localDate =', 'import crypto from');
let routes=between("if(route.startsWith('/api/')) {", "    const file=path.resolve");
routes=routes.replace("db.prepare('INSERT INTO profiles (member_id,json) VALUES (?,?)').run(memberId,JSON.stringify(s));","profiles[memberId]=s;persist();");
routes=routes.replace("      const token=sessionCookie(req);\n      const session=token?sessionForToken(token):null;\n      if(token&&!session)return send(res,401,{error:'Your session has expired. Sign in again.'});\n      const memberId=session?session.memberId:String(req.headers['x-bloom-profile']||'');\n      const s=get(memberId,Boolean(session));","      const memberId=String(req.headers['x-bloom-profile']||'');\n      const s=get(memberId);");
const adminStart=routes.indexOf("      if(req.method==='GET' && route==='/api/admin-summary')");
const adminEnd=routes.indexOf("      if(req.method==='GET' && route==='/api/care-view')",adminStart);
if(adminStart<0||adminEnd<0)throw Error('Missing admin route');
routes=routes.slice(0,adminStart)+`
      if(req.method==='GET' && route==='/api/admin-summary'){
        const rows=[...Object.values(profiles),...(defaultState?[defaultState]:[])];
        return send(res,200,{profiles:rows.length,
          stageCounts:Object.fromEntries(stages.map(stage=>[stage,rows.filter(r=>r.profile.stage===stage).length])),
          profileList:rows.map(r=>({id:r.profile.memberId,name:r.profile.name,createdAt:r.profile.createdAt||null})),
          activity:activity.slice(0,50),journalEntries:rows.reduce((n,r)=>n+(r.entries||[]).length,0),
          upcomingVisits:rows.reduce((n,r)=>n+(r.visits||[]).filter(v=>v.date>=localDate()).length,0),
          familyMembers:rows.reduce((n,r)=>n+(r.family||[]).length,0),today:localDate()});
      }
`+routes.slice(adminEnd);
const adapter=`import {forecast,screening,dayNumber,dateFromDay,answerQuestion} from './insights.js';
const storageKey='bloom-preview-store-v1';
let stored={};
try{stored=JSON.parse(sessionStorage.getItem(storageKey)||'{}');}catch{}
let profiles=stored.profiles||{},defaultState=stored.defaultState||null,activity=stored.activity||[];
function persist(){sessionStorage.setItem(storageKey,JSON.stringify({profiles,defaultState,activity}));}
${labels}
${dates}
function recordActivity(s,action){activity.unshift({memberId:s.profile.memberId,name:s.profile.name,action,at:new Date().toISOString()});activity=activity.slice(0,100);persist();}
const makeMemberId=()=> 'BC-'+crypto.randomUUID().toUpperCase();
function get(id=''){
  if(id){if(profiles[id])return structuredClone(profiles[id]);if(defaultState?.profile.memberId===id)return structuredClone(defaultState);throw Error('Local profile ID not found');}
  if(!defaultState){defaultState=seed();defaultState.profile.memberId=makeMemberId();persist();}
  return structuredClone(defaultState);
}
function save(s,id=''){if(id&&profiles[id])profiles[id]=s;else defaultState=s;persist();}
function result(s){return {...s,forecast:s.profile.stage==='menstrual'?forecast(s.entries,localDate()):null,today:localDate()};}
function send(res,status,value){if(status>=400)throw Error(value.error||'Request failed');return value;}
async function body(req){return req.data||{};}
const stages=['menstrual','pregnancy','postpartum'],roles=['doctor','asha','family'];
const liveSessions=new Map();
function currentSession(id){const s=liveSessions.get(id);return s&&s.expires>Date.now()?s:null;}
function position(b){return Number.isFinite(b.lat)&&Number.isFinite(b.lng)&&Math.abs(b.lat)<=90&&Math.abs(b.lng)<=180;}
const warningSigns=['chest pain','difficulty breathing','heavy bleeding','fainting','severe headache','seizure','fever','nausea','fatigue','cramps','severe abdominal pain','vision changes','reduced baby movement','bleeding during pregnancy'];
export async function previewApi(endpoint,data){
  const url=new URL('/api/'+endpoint,'https://preview.invalid'),route=url.pathname;
  const req={method:data===undefined?'GET':'POST',headers:{'x-bloom-profile':sessionStorage.getItem('bloom-member-id')||''},data},res={};
  if(route==='/api/session')return send(res,200,{authenticated:false});
  if(route==='/api/logout')return send(res,200,{ok:true});
  if(route==='/api/login'||route==='/api/register')return send(res,400,{error:'Email/password accounts require the hosted server. Use the Demo tab in this browser preview.'});
  ${routes}
  throw Error('Unknown preview route');
}
`;
fs.writeFileSync(path.join(out,'preview-api.js'),adapter);
let app=fs.readFileSync(path.join(out,'app.js'),'utf8');
const start=app.indexOf('async function api(route,data)'),end=app.indexOf('async function update(',start);
if(start<0||end<0)throw Error('Missing frontend API');
app="import {previewApi} from './preview-api.js';\n"+app.slice(0,start)+"async function api(route,data){return withProgress(()=>previewApi(route,data));}\n"+app.slice(end);
app=app.replace(/if\(liveId\)\{fetch\('\/api\/live-stop'[\s\S]*?liveId=null;\}/,"liveId=null;");
// A static host cannot provide a cross-device live session. Share a one-time summary instead.
const locStart=app.indexOf(" if(a==='location')"),locEnd=app.indexOf("\n}",app.indexOf(" if(a==='share')",locStart));
if(locStart<0||locEnd<0)throw Error('Missing SOS actions');
app=app.slice(0,locStart)+`
 if(a==='location'){
   if(!navigator.geolocation)throw Error('Location unavailable');
   navigator.geolocation.getCurrentPosition(p=>{coordinates=[p.coords.latitude,p.coords.longitude];document.querySelector('#locationStatus').textContent='Location ready for a one-time share.';},()=>toast('Location permission unavailable'));
   return;
 }
 if(a==='share'){
   const p=state.profile,latest=[...(state.vitals||[])].sort((a,b)=>b.date.localeCompare(a.date))[0];
   const text='BloomCycle summary\\n'+p.name+' · '+p.stage+'\\nBlood group: '+p.blood+(latest?'\\nLast BP: '+latest.systolic+'/'+latest.diastolic:'')+(coordinates?'\\nLocation: https://maps.google.com/?q='+coordinates.join(','):'');
   modal('Share care summary','<p class="notice">One-time summary. This preview cannot stream live location.</p><pre style="white-space:pre-wrap">'+esc(text)+'</pre><button class="btn primary" data-action="shareSummary">Share summary</button>');
   return;
 }`+app.slice(locEnd);
app=app.replace(" if(a==='location'){", " if(a==='shareSummary'){const p=state.profile,latest=[...(state.vitals||[])].sort((a,b)=>b.date.localeCompare(a.date))[0];const text='BloomCycle summary\\n'+p.name+' · '+p.stage+'\\nBlood group: '+p.blood+(latest?'\\nLast BP: '+latest.systolic+'/'+latest.diastolic:'')+(coordinates?'\\nLocation: https://maps.google.com/?q='+coordinates.join(','):'');if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Summary copied');}return;}\n if(a==='location'){");
app=app.replace('Start GPS, then share a 15-minute live link with your doctor or family. Closing this panel stops sharing. Keep the app open for updates.','Get your location and share a one-time summary. Live tracking requires the hosted backend.');
app=app.replace('Share live SOS','Share SOS summary');
fs.writeFileSync(path.join(out,'app.js'),app);
let html=fs.readFileSync(path.join(out,'index.html'),'utf8').replace('<div class="shell">','<div class="preview-banner">BloomCycle interactive preview · Use fictional information only · Data stays in this browser session</div>\n  <div class="shell">');
fs.writeFileSync(path.join(out,'index.html'),html);
fs.appendFileSync(path.join(out,'style.css'),'\n.preview-banner{background:#e0f0e8;color:#24594d;padding:5px 14px;text-align:center;font-size:12px;font-weight:650}\n');
const page=fs.readFileSync(path.join(out,'index.html'),'utf8');
const css=fs.readFileSync(path.join(out,'style.css'),'utf8');
fs.writeFileSync(path.join(out,'index.html'),page.replace('<link rel="stylesheet" href="/style.css">','<style id="bloomcycle-styles">'+css+'</style>'));
const assets=[...new Set(['/','/index.html',...fs.readdirSync(out).filter(n=>!['sw.js','live.html','live.js'].includes(n)).map(n=>'/'+n)])];
const version=require('crypto').createHash('sha256').update(page).update(css).update(app).digest('hex').slice(0,12);
fs.writeFileSync(path.join(out,'sw.js'),`const cache='bloom-mobile-${version}';const assets=${JSON.stringify(assets)};
self.addEventListener('install',e=>{e.waitUntil(caches.open(cache).then(c=>c.addAll(assets)));self.skipWaiting();});
self.addEventListener('activate',e=>{self.clients.claim();});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.origin===self.location.origin&&assets.includes(u.pathname))e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));});`);
fs.writeFileSync(path.join(out,'README.txt'),'BloomCycle mobile website preview\n\nUpload this folder or ZIP to a static host. index.html is the entry point.\nUse fictional information only. Profiles, admin activity and records are local to this browser session. Hospital search uses browser location and OpenStreetMap. SOS shares a one-time summary. Shared accounts and live tracking require a hosted backend.\n');
console.log(out);
