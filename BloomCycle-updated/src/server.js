import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { forecast, screening, dayNumber, dateFromDay, answerQuestion } from './insights.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir=process.env.BLOOMCYCLE_DATA_DIR||path.join(root,'data');
mkdirSync(dataDir, { recursive:true });
const db = new DatabaseSync(path.join(dataDir,'bloomcycle.sqlite'));
db.exec('CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, json TEXT NOT NULL)');
db.exec('CREATE TABLE IF NOT EXISTS profiles (member_id TEXT PRIMARY KEY, json TEXT NOT NULL)');
db.exec('CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY, member_id TEXT, name TEXT, action TEXT, at TEXT)');
db.exec('CREATE TABLE IF NOT EXISTS accounts (email TEXT PRIMARY KEY, member_id TEXT NOT NULL UNIQUE, password_salt TEXT NOT NULL, password_hash TEXT NOT NULL, created_at TEXT NOT NULL)');
db.exec('CREATE TABLE IF NOT EXISTS auth_sessions (token_hash TEXT PRIMARY KEY, member_id TEXT NOT NULL, expires_at INTEGER NOT NULL)');
const activityLabels={
  profile:'Profile updated',entries:'Journal entry added','delete-entry':'Journal entry removed',
  'stage-event':'Life stage updated',vitals:'Health log updated','care-flag':'Follow-up updated',
  'anc-plan':'Care reminders added',visit:'Care reminder added',contact:'Contact updated',
  checklist:'Checklist updated',photo:'Profile photo updated',family:'Family member added',
  'family-remove':'Family member removed','family-photo':'Family photo updated',consent:'Sharing preference updated'
};
function recordActivity(s,action){
  db.prepare('INSERT INTO activity (member_id,name,action,at) VALUES (?,?,?,?)')
    .run(s.profile.memberId||'',s.profile.name,action,new Date().toISOString());
}
const makeMemberId=()=> 'BC-'+crypto.randomUUID().toUpperCase();
const makeSessionToken=()=>crypto.randomBytes(32).toString('base64url');
const hashSessionToken=token=>crypto.createHash('sha256').update(token).digest('hex');
const sessionCookie=req=>String(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('bloom-session='))?.slice('bloom-session='.length)||'';
const sessionForToken=token=>{
  if(!token)return null;
  const tokenHash=hashSessionToken(token);
  const session=db.prepare('SELECT member_id AS memberId,expires_at AS expiresAt FROM auth_sessions WHERE token_hash=?').get(tokenHash);
  if(!session||session.expiresAt<=Date.now()){
    if(session)db.prepare('DELETE FROM auth_sessions WHERE token_hash=?').run(tokenHash);
    return null;
  }
  return {...session,tokenHash};
};
function setSessionCookie(req,res,token,maxAge=30*24*60*60){
  const secure=req.socket.encrypted||process.env.COOKIE_SECURE==='true'?' Secure;':'';
  res.setHeader('Set-Cookie',`bloom-session=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge};${secure}`);
}
function createSession(req,res,memberId){
  const token=makeSessionToken(),expiresAt=Date.now()+30*24*60*60*1000;
  db.prepare('INSERT INTO auth_sessions (token_hash,member_id,expires_at) VALUES (?,?,?)')
    .run(hashSessionToken(token),memberId,expiresAt);
  setSessionCookie(req,res,token);
}
const passwordHash=(password,salt)=>crypto.scryptSync(password,salt,64).toString('hex');
const localDate = (offset=0) => {
  const d = new Date(); d.setDate(d.getDate()+offset);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};
const seed = () => ({
  profile:{ name:'Ananya', stage:'menstrual', language:'en', blood:'Not set', stageDate:localDate(-11),createdAt:new Date().toISOString() },
  entries:[
    ...[-95,-67,-39,-11].map(n=>({id:crypto.randomUUID(),type:'period',date:localDate(n),note:'Period started',mood:'Calm'})),
    {id:crypto.randomUUID(),type:'checkin',date:localDate(),note:'Feeling good today',mood:'Good'}
  ],
  consents:{doctor:false,asha:false,family:false},
  visits:[],
  contact:''
});
import crypto from 'node:crypto';
const get = (memberId='',authenticated=false) => {
  if(memberId){
    if(!authenticated&&db.prepare('SELECT email FROM accounts WHERE member_id=?').get(memberId)){
      const error=Error('Sign in to access this account');
      error.status=401;
      throw error;
    }
    const saved=db.prepare('SELECT json FROM profiles WHERE member_id=?').get(memberId);
    if(saved)return JSON.parse(saved.json);
    const legacy=db.prepare('SELECT json FROM state WHERE id=1').get();
    if(legacy){const s=JSON.parse(legacy.json);if(s.profile.memberId===memberId)return s;}
    throw Error('Local profile ID not found');
  }
  const row = db.prepare('SELECT json FROM state WHERE id=1').get();
  const s=row?JSON.parse(row.json):seed();
  if(!s.profile.memberId){s.profile.memberId=makeMemberId();save(s);}
  return s;
};
function save(s,memberId='') {
  if(memberId && db.prepare('SELECT member_id FROM profiles WHERE member_id=?').get(memberId))
    db.prepare('UPDATE profiles SET json=? WHERE member_id=?').run(JSON.stringify(s),memberId);
  else db.prepare('INSERT OR REPLACE INTO state (id,json) VALUES (1,?)').run(JSON.stringify(s));
}
function result(s) { return {...s, forecast: s.profile.stage==='menstrual' ? forecast(s.entries,localDate()) : null, today:localDate()}; }
function send(res,code,obj) { res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(obj)); }
async function body(req) {
  let b=''; for await (const chunk of req) { b+=chunk; if(b.length>600000) throw Error('Request too large'); }
  return JSON.parse(b || '{}');
}
const stages=['menstrual','pregnancy','postpartum'];
const roles=['doctor','asha','family'];
const liveSessions=new Map();
setInterval(()=>{for(const [id,s] of liveSessions)if(s.expires<Date.now())liveSessions.delete(id);},60000).unref();
function currentSession(id){
  const s=liveSessions.get(id);
  if(!s||s.expires<Date.now()){liveSessions.delete(id);return null;}
  return s;
}
function position(b){
  return typeof b.lat==='number'&&typeof b.lng==='number'&&Number.isFinite(b.lat)&&Number.isFinite(b.lng)&&Math.abs(b.lat)<=90&&Math.abs(b.lng)<=180;
}
const warningSigns=['chest pain','difficulty breathing','heavy bleeding','fainting','severe headache','seizure','fever','nausea','fatigue','cramps','severe abdominal pain','vision changes','reduced baby movement','bleeding during pregnancy'];
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png','.txt':'text/plain; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    const route=url.pathname;
    if(route.startsWith('/api/')) {
      if(req.method==='GET'&&route==='/api/session'){
        const session=sessionForToken(sessionCookie(req));
        const demoEnabled=process.env.REQUIRE_AUTH!=='true';
        if(!session)return send(res,200,{authenticated:false,demoEnabled});
        const s=get(session.memberId,true);
        const account=db.prepare('SELECT email FROM accounts WHERE member_id=?').get(session.memberId);
        return send(res,200,{...result(s),authenticated:true,demoEnabled,email:account.email});
      }
      if(req.method==='POST'&&(route==='/api/register'||route==='/api/login')){
        const b=await body(req);
        const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
        const password=typeof b.password==='string'?b.password:'';
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)
          return send(res,400,{error:'Enter a valid email address'});
        if(route==='/api/register'&&(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>60))
          return send(res,400,{error:'Enter your name (up to 60 characters)'});
        if(route==='/api/register'&&(password.length<8||Buffer.byteLength(password)>1024))
          return send(res,400,{error:'Password must be at least 8 characters'});
        if(route==='/api/login'&&Buffer.byteLength(password)>1024)
          return send(res,401,{error:'Email or password is incorrect'});
        const account=db.prepare('SELECT email,member_id AS memberId,password_salt AS passwordSalt,password_hash AS passwordHash FROM accounts WHERE email=?').get(email);
        if(route==='/api/register'){
          if(account)return send(res,409,{error:'An account with this email already exists'});
          const memberId=makeMemberId(),salt=crypto.randomBytes(16).toString('hex');
          const s={profile:{memberId,name:b.name.trim(),createdAt:new Date().toISOString(),stage:'menstrual',stageDate:localDate(),language:'en',blood:'Not set'},
            entries:[],visits:[],consents:{doctor:false,asha:false,family:false},family:[],contact:''};
          const insertAccount=db.prepare('INSERT INTO accounts (email,member_id,password_salt,password_hash,created_at) VALUES (?,?,?,?,?)');
          const insertProfile=db.prepare('INSERT INTO profiles (member_id,json) VALUES (?,?)');
          db.exec('BEGIN');
          try{
            insertAccount.run(email,memberId,salt,passwordHash(password,salt),new Date().toISOString());
            insertProfile.run(memberId,JSON.stringify(s));
            db.exec('COMMIT');
          }catch(error){db.exec('ROLLBACK');throw error;}
          recordActivity(s,'Account created');
          createSession(req,res,memberId);
          return send(res,200,{...result(s),email});
        }
        const suppliedHash=account?passwordHash(password,account.passwordSalt):passwordHash(password||'invalid', 'bloomcycle-login-dummy-salt');
        if(!account||!password||!crypto.timingSafeEqual(Buffer.from(suppliedHash,'hex'),Buffer.from(account.passwordHash,'hex')))
          return send(res,401,{error:'Email or password is incorrect'});
        const s=get(account.memberId,true);
        createSession(req,res,account.memberId);
        return send(res,200,{...result(s),email:account.email});
      }
      if(req.method==='POST'&&route==='/api/logout'){
        const token=sessionCookie(req);
        if(token)db.prepare('DELETE FROM auth_sessions WHERE token_hash=?').run(hashSessionToken(token));
        setSessionCookie(req,res,'',0);
        return send(res,200,{ok:true});
      }
      if(req.method==='GET'&&route==='/api/live'){
        const session=currentSession(url.searchParams.get('id'));
        return session?send(res,200,session):send(res,404,{error:'Live session ended or expired'});
      }
      if(process.env.REQUIRE_AUTH==='true'&&route==='/api/create-profile')
        return send(res,403,{error:'Demo profiles are disabled on this server'});
      if(req.method==='POST' && route==='/api/create-profile'){
        const b=await body(req);
        if(typeof b.name!=='string'||!b.name.trim()||b.name.length>60)return send(res,400,{error:'Enter a name'});
        const memberId=makeMemberId();
        const s={profile:{memberId,name:b.name.trim(),createdAt:new Date().toISOString(),stage:'menstrual',stageDate:localDate(),language:'en',blood:'Not set'},
          entries:[],visits:[],consents:{doctor:false,asha:false,family:false},family:[],contact:''};
        if(b.familyName&&b.relationship)s.family.push({id:crypto.randomUUID(),name:String(b.familyName).slice(0,60),relationship:String(b.relationship).slice(0,40)});
        db.prepare('INSERT INTO profiles (member_id,json) VALUES (?,?)').run(memberId,JSON.stringify(s));
        recordActivity(s,'Profile created');
        return send(res,200,result(s));
      }
      const token=sessionCookie(req);
      const session=token?sessionForToken(token):null;
      if(token&&!session&&process.env.REQUIRE_AUTH==='true')
        return send(res,401,{error:'Your session has expired. Sign in again.'});
      if(process.env.REQUIRE_AUTH==='true'&&!session)
        return send(res,401,{error:'Sign in required'});
      const memberId=session?session.memberId:String(req.headers['x-bloom-profile']||'');
      const s=get(memberId,Boolean(session));
      if(req.method==='GET' && route==='/api/state') return send(res,200,result(s));
      if(req.method==='GET' && route==='/api/admin-summary'){
        if(process.env.REQUIRE_AUTH==='true')
          return send(res,403,{error:'Admin summaries are disabled on this server'});
        const rows=db.prepare('SELECT json FROM profiles').all().map(r=>JSON.parse(r.json));
        const legacy=db.prepare('SELECT json FROM state WHERE id=1').get();
        if(legacy)rows.push(JSON.parse(legacy.json));
        const stageCounts=Object.fromEntries(stages.map(stage=>[stage,rows.filter(r=>r.profile.stage===stage).length]));
        return send(res,200,{profiles:rows.length,stageCounts,
          profileList:rows.map(r=>({id:r.profile.memberId,name:r.profile.name,createdAt:r.profile.createdAt||null})),
          activity:db.prepare('SELECT member_id AS memberId,name,action,at FROM activity ORDER BY id DESC LIMIT 50').all(),
          journalEntries:rows.reduce((n,r)=>n+(r.entries||[]).length,0),
          upcomingVisits:rows.reduce((n,r)=>n+(r.visits||[]).filter(v=>v.date>=localDate()).length,0),
          familyMembers:rows.reduce((n,r)=>n+(r.family||[]).length,0),today:localDate()});
      }
      if(req.method==='GET' && route==='/api/care-view') {
        const role=url.searchParams.get('role');
        if(!roles.includes(role)) return send(res,400,{error:'Choose a care role'});
        if(!s.consents[role]) return send(res,200,{shared:false});
        return send(res,200,{shared:true,name:s.profile.name,stage:s.profile.stage,
          ...(role!=='family'?{entries:s.entries,visits:s.visits,vitals:s.vitals||[],stageDate:s.profile.stageDate,careFlag:s.careFlag||'Not reviewed'}:{} )});
      }
      if(req.method!=='POST') return send(res,404,{error:'Not found'});
      const b=await body(req);
      if(route==='/api/live-start'){
        if(!position(b))return send(res,400,{error:'Location required'});
        const id=crypto.randomUUID(), p=s.profile;
        const latest=[...(s.vitals||[])].sort((a,b)=>b.date.localeCompare(a.date)).at(0);
        const weeks=p.stage==='pregnancy'?Math.floor((dayNumber(localDate())-dayNumber(p.stageDate))/7):null;
        const session={name:p.name,stage:p.stage,blood:p.blood,weeks,bp:latest?latest.systolic+'/'+latest.diastolic+' mmHg ('+latest.date+')':'Not recorded',lat:b.lat,lng:b.lng,updated:Date.now(),expires:Date.now()+15*60*1000};
        liveSessions.set(id,session);
        return send(res,200,{id,expires:session.expires});
      } else if(route==='/api/live-update'){
        const session=currentSession(b.id);
        if(!session||!position(b))return send(res,400,{error:'Live session unavailable'});
        Object.assign(session,{lat:b.lat,lng:b.lng,updated:Date.now()});
        return send(res,200,{ok:true});
      } else if(route==='/api/live-stop'){
        liveSessions.delete(b.id);return send(res,200,{ok:true});
      } else if(route==='/api/profile') {
        if(typeof b.name!=='string'||!b.name.trim()||b.name.length>60||!stages.includes(b.stage)||!['en','hi','kn'].includes(b.language)||!Number.isFinite(dayNumber(b.stageDate))||dayNumber(b.stageDate)>dayNumber(localDate())) return send(res,400,{error:'Check profile fields'});
        s.profile={...s.profile,name:b.name.trim(),stage:b.stage,language:b.language,stageDate:b.stageDate,blood:String(b.blood||'Not set').slice(0,12)};
      } else if(route==='/api/photo'){
        if(typeof b.photo!=='string'||(b.photo!==''&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo))||b.photo.length>550000)return send(res,400,{error:'Choose a smaller PNG, JPEG or WebP image'});
        s.profile.photo=b.photo;
      } else if(route==='/api/family'){
        if(typeof b.name!=='string'||!b.name.trim()||b.name.length>60||typeof b.relationship!=='string'||!b.relationship.trim()||b.relationship.length>40)return send(res,400,{error:'Enter a name and relationship'});
        s.family=[...(s.family||[]),{id:crypto.randomUUID(),name:b.name.trim(),relationship:b.relationship.trim()}];
      } else if(route==='/api/family-remove'){
        s.family=(s.family||[]).filter(f=>f.id!==b.id);
      } else if(route==='/api/family-photo'){
        if(typeof b.photo!=='string'||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo)||b.photo.length>550000)return send(res,400,{error:'Choose a smaller image'});
        const member=(s.family||[]).find(f=>f.id===b.id);
        if(!member)return send(res,404,{error:'Family member not found'});
        member.photo=b.photo;
      } else if(route==='/api/entries') {
        if(!['period','checkin'].includes(b.type)||!Number.isFinite(dayNumber(b.date))||dayNumber(b.date)>dayNumber(localDate())||!['Good','Calm','Tired','Anxious','Unwell'].includes(b.mood)) return send(res,400,{error:'Check journal fields'});
        if(b.type==='period' && s.entries.some(e=>e.type==='period'&&e.date===b.date)) return send(res,400,{error:'Period already logged for that date'});
        s.entries.push({id:crypto.randomUUID(),type:b.type,date:b.date,mood:b.mood,note:String(b.note||'').slice(0,500)});
      } else if(route==='/api/delete-entry') {
        s.entries=s.entries.filter(e=>e.id!==b.id);
      } else if(route==='/api/consent') {
        if(!roles.includes(b.role)||typeof b.enabled!=='boolean') return send(res,400,{error:'Invalid consent'});
        s.consents[b.role]=b.enabled;
      } else if(route==='/api/stage-event') {
        const next=b.event==='pregnancy'?'pregnancy':b.event==='birth'?'postpartum':null;
        if(!next||!Number.isFinite(dayNumber(b.date))||dayNumber(b.date)>dayNumber(localDate())) return send(res,400,{error:'Check life-stage event'});
        s.profile.stage=next; s.profile.stageDate=b.date;
        s.stageEvents=[...(s.stageEvents||[]),{event:b.event,date:b.date}];
      } else if(route==='/api/vitals') {
        const sys=Number(b.systolic),dia=Number(b.diastolic);
        if(!Number.isFinite(dayNumber(b.date))||dayNumber(b.date)>dayNumber(localDate())||!Number.isInteger(sys)||!Number.isInteger(dia)||sys<40||sys>300||dia<20||dia>200||sys<=dia) return send(res,400,{error:'Check BP reading and date'});
        s.vitals=[...(s.vitals||[]),{id:crypto.randomUUID(),date:b.date,systolic:sys,diastolic:dia}];
      } else if(route==='/api/care-flag') {
        if(!['Not reviewed','Routine follow-up','Priority follow-up'].includes(b.flag)) return send(res,400,{error:'Invalid follow-up status'});
        s.careFlag=b.flag;
      } else if(route==='/api/anc-plan') {
        if(s.profile.stage!=='pregnancy')return send(res,400,{error:'Record pregnancy first'});
        // Example visit reminders within NHM CEmONC curriculum windows.
        for(const week of [12,20,32,36]){
          const day=dayNumber(s.profile.stageDate)+week*7;
          const date=dateFromDay(day), title='Suggested ANC review · week '+week;
          if(day>=dayNumber(localDate())&&!s.visits.some(v=>v.title===title&&v.date===date))
            s.visits.push({id:crypto.randomUUID(),date,title,category:'ANC visit'});
        }
      } else if(route==='/api/visit') {
        if(!Number.isFinite(dayNumber(b.date))||dayNumber(b.date)<dayNumber(localDate())||!String(b.title||'').trim()) return send(res,400,{error:'Check visit details'});
        s.visits.push({id:crypto.randomUUID(),date:b.date,title:String(b.title).slice(0,80),category:['ANC visit','Td appointment','IFA reminder','Scan','Postnatal visit','Other'].includes(b.category)?b.category:'Other'});
      } else if(route==='/api/contact') {
        s.contact=String(b.contact||'').slice(0,80);
      } else if(route==='/api/checklist') {
        const allowed=['Choose delivery facility','Arrange transport','Pack health records','Prepare essentials','Choose support person'];
        if(!allowed.includes(b.item)||typeof b.done!=='boolean') return send(res,400,{error:'Invalid checklist item'});
        s.checklist={...s.checklist,[b.item]:b.done};
      } else if(route==='/api/assistant') {
        recordActivity(s,'AI assistant used');
        return send(res,200,answerQuestion(String(b.question||'').slice(0,500),s.profile.stage,s.profile.language));
      } else if(route==='/api/screen') {
        if(!Array.isArray(b.symptoms)||b.symptoms.some(x=>!warningSigns.includes(x))) return send(res,400,{error:'Invalid symptoms'});
        return send(res,200,screening(b.symptoms));
      } else return send(res,404,{error:'Not found'});
      save(s,memberId);
      const label=activityLabels[route.slice('/api/'.length)];
      if(label)recordActivity(s,label);
      return send(res,200,result(s));
    }
    const file=path.resolve(root,'public','.'+(route==='/'?'/index.html':route));
    if(!file.startsWith(path.join(root,'public')+path.sep)||!existsSync(file)) {res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(readFileSync(file));
  } catch(e) { send(res,e.status||400,{error:e.message||'Request failed'}); }
});
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('BloomCycle is running at http://127.0.0.1:'+server.address().port));
