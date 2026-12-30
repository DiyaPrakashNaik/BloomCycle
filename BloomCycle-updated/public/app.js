import { mountFinder, unmountFinder } from './finder.js';
import { initMotion, refreshMotion, withProgress, holdToConfirm } from './motion.js';
const icons = {
  home:'<path d="M3 10 12 3l9 7v10H5V10"/><path d="M9 20v-7h6v7"/>',
  journal:'<rect x="5" y="3" width="15" height="18" rx="3"/><path d="M8 3v18M11 8h6M11 12h6"/>',
  spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M16 5a3 3 0 0 1 0 6M18 13a6 6 0 0 1 4 6v1"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M14 14h2"/>',
  heart:'<path d="M20.5 5.5a5 5 0 0 0-8.5 2 5 5 0 0 0-8.5-2c-2.5 2.5-1.5 6.5 1 9L12 22l7.5-7.5c2.5-2.5 3.5-6.5 1-9Z"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  chart:'<path d="M3 20h18M6 16l5-6 4 3 6-9"/>',
  settings:'<circle cx="12" cy="12" r="4"/><path d="m10 2-1 3-3 1-3 3 2 3-1 3 3 4 3-1 3 3 3-3 3 1 3-4-1-3 2-3-3-3-3-1-1-3Z"/>'
};
const icon = name => '<span class="icon"><svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[name]||icons.spark)+'</svg></span>';
const box = name => '<span class="icon-box">'+icon(name)+'</span>';
const words = {
 en:{overview:'Overview',journal:'Health journal',insights:'AI insights',care:'Care circle',settings:'Profile & settings',welcome:'Welcome back',tag:'YOUR HEALTH COMPANION',intro:'A little clarity for every stage of your health journey.',menstrual:'Menstrual cycle',pregnancy:'Pregnancy',postpartum:'Postpartum',stage:'Life stage',snapshot:'Your health snapshot',snapshotSub:'Your latest journal and personalized estimates',cycle:'Cycle overview',day:'Cycle day',next:'Next period',length:'Estimated cycle',days:'days',range:'Likely window',view:'View journal',check:'Health check',checkText:'Review symptoms and see when to seek medical care.',start:'Start check',quick:'Quick actions',log:'Log a check-in',logSub:'Record mood and symptoms',period:'Log period',periodSub:'Mark a start date',voice:'Voice assistant',voiceSub:'Use your microphone',recent:'Recent activity',all:'View all',empty:'No entries yet.',save:'Save',cancel:'Cancel',date:'Date',mood:'Mood',notes:'Notes',close:'Close',sos:'Emergency SOS',forecast:'Cycle forecast',careTitle:'Care circle',profile:'Your profile'},
 hi:{overview:'अवलोकन',journal:'स्वास्थ्य डायरी',insights:'AI जानकारी',care:'देखभाल समूह',settings:'प्रोफ़ाइल और सेटिंग',welcome:'फिर से स्वागत है',tag:'आपका स्वास्थ्य साथी',intro:'स्वास्थ्य के हर चरण में स्पष्ट जानकारी।',menstrual:'मासिक चक्र',pregnancy:'गर्भावस्था',postpartum:'प्रसव के बाद',stage:'जीवन चरण',snapshot:'स्वास्थ्य की झलक',snapshotSub:'आपकी नवीनतम डायरी और अनुमान',cycle:'चक्र का विवरण',day:'चक्र का दिन',next:'अगली माहवारी',length:'अनुमानित चक्र',days:'दिन',range:'संभावित अवधि',view:'डायरी देखें',check:'स्वास्थ्य जाँच',checkText:'लक्षण देखें और चिकित्सा सहायता की जानकारी पाएँ।',start:'जाँच शुरू करें',quick:'त्वरित कार्य',log:'आज की जानकारी',logSub:'मूड और लक्षण दर्ज करें',period:'माहवारी दर्ज करें',periodSub:'शुरुआत की तारीख',voice:'वॉइस सहायक',voiceSub:'माइक्रोफ़ोन का उपयोग करें',recent:'हाल की गतिविधि',all:'सभी देखें',empty:'अभी कोई रिकॉर्ड नहीं।',save:'सहेजें',cancel:'रद्द करें',date:'तारीख',mood:'मूड',notes:'नोट्स',close:'बंद करें',sos:'आपातकालीन SOS',forecast:'चक्र का अनुमान',careTitle:'देखभाल समूह',profile:'आपकी प्रोफ़ाइल'},
 kn:{overview:'ಅವಲೋಕನ',journal:'ಆರೋಗ್ಯ ದಿನಚರಿ',insights:'AI ಒಳನೋಟಗಳು',care:'ಆರೈಕೆ ವಲಯ',settings:'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್‌ಗಳು',welcome:'ಮತ್ತೆ ಸ್ವಾಗತ',tag:'ನಿಮ್ಮ ಆರೋಗ್ಯ ಸಂಗಾತಿ',intro:'ಆರೋಗ್ಯದ ಪ್ರತಿಯೊಂದು ಹಂತಕ್ಕೂ ಸ್ಪಷ್ಟ ಮಾಹಿತಿ.',menstrual:'ಮುಟ್ಟಿನ ಚಕ್ರ',pregnancy:'ಗರ್ಭಾವಸ್ಥೆ',postpartum:'ಹೆರಿಗೆಯ ನಂತರ',stage:'ಜೀವನ ಹಂತ',snapshot:'ಆರೋಗ್ಯದ ನೋಟ',snapshotSub:'ನಿಮ್ಮ ಇತ್ತೀಚಿನ ದಿನಚರಿ ಮತ್ತು ಅಂದಾಜುಗಳು',cycle:'ಚಕ್ರದ ವಿವರ',day:'ಚಕ್ರದ ದಿನ',next:'ಮುಂದಿನ ಮುಟ್ಟು',length:'ಅಂದಾಜು ಚಕ್ರ',days:'ದಿನಗಳು',range:'ಸಂಭಾವ್ಯ ಅವಧಿ',view:'ದಿನಚರಿ ನೋಡಿ',check:'ಆರೋಗ್ಯ ಪರಿಶೀಲನೆ',checkText:'ಲಕ್ಷಣಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ವೈದ್ಯಕೀಯ ಸಹಾಯದ ಮಾಹಿತಿ ಪಡೆಯಿರಿ.',start:'ಪರಿಶೀಲನೆ ಆರಂಭಿಸಿ',quick:'ತ್ವರಿತ ಕಾರ್ಯಗಳು',log:'ಇಂದಿನ ದಾಖಲೆ',logSub:'ಮನಸ್ಥಿತಿ ಮತ್ತು ಲಕ್ಷಣಗಳನ್ನು ದಾಖಲಿಸಿ',period:'ಮುಟ್ಟು ದಾಖಲಿಸಿ',periodSub:'ಆರಂಭದ ದಿನಾಂಕ',voice:'ಧ್ವನಿ ಸಹಾಯಕ',voiceSub:'ಮೈಕ್ರೊಫೋನ್ ಬಳಸಿ',recent:'ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ',all:'ಎಲ್ಲವನ್ನೂ ನೋಡಿ',empty:'ಇನ್ನೂ ದಾಖಲೆಗಳಿಲ್ಲ.',save:'ಉಳಿಸಿ',cancel:'ರದ್ದು',date:'ದಿನಾಂಕ',mood:'ಮನಸ್ಥಿತಿ',notes:'ಟಿಪ್ಪಣಿ',close:'ಮುಚ್ಚಿ',sos:'ತುರ್ತು SOS',forecast:'ಚಕ್ರದ ಅಂದಾಜು',careTitle:'ಆರೈಕೆ ವಲಯ',profile:'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್'}
};
let state, page='overview', lang='en', toastTimer, recognition, activeRole='woman', roleData=null, initialAuthSession;
const allowedThemes=['light','dark','system'];
let themePreference=localStorage.getItem('bloomcycle-theme')||'light';
if(!allowedThemes.includes(themePreference))themePreference='light';
function applyTheme(){
 const dark=themePreference==='dark'||(themePreference==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.querySelector('meta[name="theme-color"]').content=dark?'#11111b':'#fdf2f8';
}
applyTheme();
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(themePreference==='system')applyTheme();});
const t = key => words[lang][key]||words.en[key]||key;
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = d => new Date(d+'T12:00:00').toLocaleDateString({en:'en-IN',hi:'hi-IN',kn:'kn-IN'}[lang],{day:'numeric',month:'short'});
words.en.wellness='Wellness hub';
words.hi.wellness='स्वास्थ्य केंद्र';
words.kn.wellness='ಆರೋಗ್ಯ ಕೇಂದ್ರ';
words.en.assistantPage='AI assistant';words.hi.assistantPage='AI सहायक';words.kn.assistantPage='AI ಸಹಾಯಕ';
const navItems=[['overview','home'],['journal','journal'],['insights','chart'],['assistantPage','spark'],['wellness','heart'],['care','people'],['finder','plus'],['settings','settings']];
words.en.finder='Hospital finder';words.hi.finder='अस्पताल खोजें';words.kn.finder='ಆಸ್ಪತ್ರೆ ಹುಡುಕಿ';
async function api(route,data) {
 return withProgress(async()=>{
  const memberId=sessionStorage.getItem('bloom-member-id')||'';
  const headers={'Content-Type':'application/json',...(memberId?{'X-Bloom-Profile':memberId}:{})};
  const r=await fetch('/api/'+route,data===undefined?{headers}:{method:'POST',headers,body:JSON.stringify(data)});
  const out=await r.json(); if(!r.ok) throw Error(out.error||'Request failed'); return out;
 });
}
function toast(msg) {
  const el=document.querySelector('#toast'); el.textContent=msg; el.style.display='block';
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.style.display='none',3500);
}
async function update(route,data) { state=await api(route,data); render(); }
function go(p) { if(!navItems.some(n=>n[0]===p)) p='overview'; page=p; location.hash=p; render(); window.scrollTo(0,0); }
function modal(title,html) {
  document.querySelector('#modalBody').innerHTML='<div class="modal-head"><h2>'+esc(title)+'</h2><button class="close" data-action="close" aria-label="'+esc(t('close'))+'">×</button></div>'+html;
  const d=document.querySelector('#modal'); if(!d.open) d.showModal();
}
function closeModal() { document.querySelector('#modal').close(); if(recognition) {recognition.stop();recognition=null;} }
const btn=(label,action,primary=false)=>'<button class="btn '+(primary?'primary':'')+'" data-action="'+action+'">'+esc(label)+'</button>';
function entriesHtml(entries,editable=false) {
  if(!entries.length) return '<p class="empty">'+esc(t('empty'))+'</p>';
  return entries.map(e=>{
    const d=new Date(e.date+'T12:00:00');
    return '<div class="entry"><div class="datebox"><b>'+d.getDate()+'</b><small>'+esc(d.toLocaleDateString('en-IN',{month:'short'}))+'</small></div><div><b>'+esc(e.type==='period'?t('period'):t('log'))+'</b><div class="sub">'+esc(e.note||e.mood)+'</div></div><div class="end">'+(editable?'<button class="text-btn" data-action="delete" data-id="'+esc(e.id)+'">Delete</button>':'<span class="pill">'+esc(e.mood)+'</span>')+'</div></div>';
  }).join('');
}
function sorted() { return [...state.entries].sort((a,b)=>b.date.localeCompare(a.date)); }
function title(name,sub) { return '<div class="page-title"><h1>'+esc(name)+'</h1><p>'+esc(sub)+'</p></div>'; }
function ring(f) {
  const progress=Math.min(1,f.day/f.length)*408.4;
  return '<div class="ring"><svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="65" fill="none" stroke="var(--soft)" stroke-width="12"/><circle cx="80" cy="80" r="65" fill="none" stroke="var(--primary)" stroke-width="12" stroke-linecap="round" stroke-dasharray="'+progress+' 408.4"/><circle cx="80" cy="80" r="51" fill="var(--card)"/></svg><div class="ring-center"><strong>'+f.day+'</strong><span>'+esc(t('day'))+'</span></div></div>';
}
function cycleCard() {
  const f=state.forecast;
  if(!f) {
    const p=state.profile, start=new Date(p.stageDate+'T12:00:00'), now=new Date(state.today+'T12:00:00');
    const elapsed=Math.max(0,Math.round((now-start)/86400000));
    return '<article class="card"><div class="card-heading"><h3>'+esc(t('stage'))+'</h3>'+box('heart')+'</div><h2>'+esc(t(p.stage))+'</h2><p class="muted">'+(p.stage==='pregnancy'?'Estimated week '+Math.floor(elapsed/7)+' + '+elapsed%7+' days from last period':elapsed+' days since birth')+'</p><div class="card-footer">'+btn(t('settings'),'settings')+'</div></article>';
  }
  return '<article class="card cycle-card"><div class="card-heading"><div><h3>'+esc(t('cycle'))+'</h3><div class="sub">'+esc(t('forecast'))+'</div></div>'+box('calendar')+'</div><div class="cycle-visual">'+ring(f)+'<div class="cycle-stats"><div class="stat"><small>'+esc(t('next'))+'</small><b>'+esc(fmt(f.next))+(f.overdue?' · past':'')+'</b></div><div class="stat"><small>'+esc(t('length'))+'</small><b>'+f.length+' '+esc(t('days'))+'</b></div></div></div><div class="card-footer"><span class="sub">'+esc(t('range'))+' '+esc(fmt(f.earliest))+' – '+esc(fmt(f.latest))+'</span><button class="text-btn" data-action="journal">'+esc(t('view'))+' →</button></div></article>';
}
function checkCard() {
 return '<article class="card check-card"><div class="card-heading"><h3>'+esc(t('check'))+'</h3>'+box('heart')+'</div><p>'+esc(t('checkText'))+'</p>'+btn(t('start')+' →','screen',true)+'</article>';
}
function quick(label,sub,ico,action) {
 return '<button class="quick" data-action="'+action+'">'+box(ico)+'<span><b>'+esc(t(label))+'</b><small>'+esc(t(sub))+'</small></span></button>';
}
function overview() {
 const p=state.profile;
 return '<section class="hero"><div class="hero-copy"><div class="eyebrow">'+esc(t('tag'))+'</div><h1>'+esc(t('welcome'))+', '+esc(p.name)+'!</h1><p>'+esc(t('intro'))+'</p><span class="pill">'+esc(t('stage'))+' · '+esc(t(p.stage))+'</span> <button class="heart-button" data-heart aria-pressed="false" aria-label="Save dashboard"><svg viewBox="0 0 32 32" aria-hidden="true"><defs><clipPath id="heartClip"><path d="M16 28 4 17C-3 9 8 1 16 10 24 1 35 9 28 17Z"/></clipPath></defs><g clip-path="url(#heartClip)"><path class="heart-liquid" d="M-16 18q8-5 16 0t16 0 16 0 16 0v18h-64Z"/></g><path d="M16 28 4 17C-3 9 8 1 16 10 24 1 35 9 28 17Z" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></div><img class="hero-art" src="/bloom.svg" alt=""></section>'+
 '<div class="section-head"><div><h2>'+esc(t('snapshot'))+'</h2><p>'+esc(t('snapshotSub'))+'</p></div></div>'+
 '<div class="grid">'+cycleCard()+checkCard()+'</div>'+
 '<section class="quick-card"><div class="section-head"><h2>'+esc(t('quick'))+'</h2></div><div class="quick-grid">'+quick('log','logSub','journal','log')+quick('period','periodSub','calendar','period')+quick('voice','voiceSub','mic','voice')+'</div></section>'+
 '<section class="card wide"><h3>Life-stage & care tools</h3><p class="muted">Record a confirmed milestone to switch your life stage automatically.</p><div class="row">'+btn('Record pregnancy','pregnancyEvent')+btn('Record birth','birthEvent')+btn('Log blood pressure','bp')+btn('Visit planner','care')+btn('AI assistant','assistant',true)+'</div></section>'+
 visitSummary()+
 '<section class="recent card"><div class="section-head"><h2>'+esc(t('recent'))+'</h2><button class="text-btn" data-action="journal">'+esc(t('all'))+' →</button></div>'+entriesHtml(sorted().slice(0,3))+'</section>';
}
function visitSummary() {
 return '<section class="card wide"><h3>Upcoming care reminders</h3>'+
 (state.visits.length?[...state.visits].sort((a,b)=>a.date.localeCompare(b.date)).map(v=>'<div class="entry"><b>'+esc(v.title)+'</b><span class="sub">'+esc(v.category||'Visit')+'</span><span class="end sub">'+esc(fmt(v.date))+'</span></div>').join(''):'<p class="muted">No visits scheduled.</p>')+
 '<div class="row">'+btn('Add care reminder','visit',true)+(state.profile.stage==='pregnancy'?btn('Add suggested ANC reminders','ancPlan'):'')+'</div>'+
 (state.profile.stage==='pregnancy'?'<p class="sub wide">Suggested visit weeks follow NHM curriculum windows. Confirm the plan with your care provider. Add Td, IFA and scan dates as advised.</p>':'')+'</section>';
}
function roleDashboard() {
 const name={doctor:'Doctor',asha:'ASHA worker',family:'Trusted family'}[activeRole];
 if(!roleData?.shared) return title(name+' dashboard','Consent-based care workspace.')+'<section class="card"><h3>No shared records</h3><p class="muted">The woman must enable sharing for this role in Care circle.</p>'+btn('Return to woman dashboard','womanRole',true)+'</section>';
 const v=roleData;
 return title(name+' dashboard','Shared care information for '+v.name)+
 '<section class="hero"><div class="hero-copy"><div class="eyebrow">CARE WORKSPACE</div><h1>'+esc(v.name)+'</h1><span class="pill">'+esc(t(v.stage))+'</span></div><img class="hero-art" src="/bloom.svg" alt=""></section>'+
 (activeRole==='family'?'<section class="card"><h3>Shared with family</h3><p class="muted">Only name and life stage are shared in this preview.</p></section>':
 '<div class="grid"><section class="card"><h3>Follow-up status</h3><p class="muted">A care worker can record a follow-up priority after review.</p><label class="field">Status<select id="careFlag">'+['Not reviewed','Routine follow-up','Priority follow-up'].map(x=>'<option '+(v.careFlag===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label></section>'+
 '<section class="card"><h3>Blood pressure history</h3>'+(v.vitals.length?v.vitals.map(x=>'<div class="entry"><b>'+x.systolic+'/'+x.diastolic+' mmHg</b><span class="end sub">'+esc(fmt(x.date))+'</span></div>').join(''):'<p class="muted">No readings shared.</p>')+'</section></div>'+
 '<section class="card wide"><h3>Shared journal</h3>'+entriesHtml(v.entries||[])+'</section><section class="card wide"><h3>Visits and reminders</h3>'+(v.visits||[]).map(x=>'<div class="entry"><b>'+esc(x.title)+'</b><span class="end sub">'+esc(fmt(x.date))+'</span></div>').join('')+'</section>')+
 '<div class="row wide">'+btn('Return to woman dashboard','womanRole')+btn('Health assistant','assistant',true)+'</div>';
}
function finderPage() {
 return title(t('finder'),'Find existing hospitals near your current location.')+
 (activeRole!=='woman'?'<div class="row">'+btn('Back to dashboard','roleHome')+'</div>':'')+
 '<section class="card"><div class="finder-intro"><img src="/hospital.svg" alt="Hospital illustration"><div><h3>Nearby hospitals</h3><p class="muted">Use live GPS to sort mapped hospitals by distance. Approximate coordinates are sent to the OpenStreetMap Overpass service when searching.</p></div></div>'+
 '<div class="row wide"><button class="btn primary" id="findLocation">Use live location</button><button class="btn" id="stopLocation">Stop location</button><a class="btn" id="mapSearch" href="https://www.google.com/maps/search/hospitals+near+me" target="_blank" rel="noopener">Open Maps</a></div>'+
 '<p id="finderStatus" class="notice" role="status">Location is off. Enable it to find hospitals.</p>'+
 '<p class="sub">Hospital data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Confirm services and availability directly with the hospital.</p></section>'+
 '<div id="facilityList" class="facility-grid wide"></div>';
}
async function selectRole(role) {
 activeRole=role; document.querySelector('#role').value=role;
 roleData=role==='woman'?null:role==='admin'?await api('admin-summary'):await api('care-view?role='+role);
 page='overview'; location.hash='overview'; render();
}
function adminDashboard(){
 const a=roleData;if(!a)return title('Admin dashboard','Loading workspace summary.');
 const metrics=[['Profiles',a.profiles],['Journal entries',a.journalEntries],['Upcoming visits',a.upcomingVisits],['Family members',a.familyMembers]];
 return title('Admin dashboard','Workspace overview · '+a.today)+
 '<div class="notice">Demo administration view. Activity contains action labels without medical values or assistant questions.</div>'+
 '<div class="admin-metrics">'+metrics.map(([label,n])=>'<article class="card"><div class="tiny-label">'+esc(label)+'</div><div class="admin-number">'+n+'</div></article>').join('')+'</div>'+
 '<section class="card wide"><h3>Life-stage distribution</h3>'+['menstrual','pregnancy','postpartum'].map(stage=>{
   const count=a.stageCounts[stage]||0,percent=a.profiles?Math.round(count/a.profiles*100):0;
   return '<div class="admin-stage"><div class="row"><b>'+esc(t(stage))+'</b><span class="end sub">'+count+' · '+percent+'%</span></div><div class="admin-track"><span style="width:'+percent+'%"></span></div></div>';
 }).join('')+'</section>'+
 '<section class="card wide"><h3>Created profiles</h3>'+(a.profileList||[]).map(p=>'<div class="entry"><div><b>'+esc(p.name)+'</b><div class="sub">'+esc(p.id||'Legacy profile')+'</div></div><span class="end sub">'+esc(p.createdAt?new Date(p.createdAt).toLocaleDateString():'Date unavailable')+'</span></div>').join('')+'</section>'+
 '<section class="card wide"><h3>Recent activity</h3>'+((a.activity||[]).length?(a.activity||[]).map(e=>'<div class="entry"><div><b>'+esc(e.action)+'</b><div class="sub">'+esc(e.name)+'</div></div><span class="end sub">'+esc(new Date(e.at).toLocaleString())+'</span></div>').join(''):'<p class="muted">New activity will appear here after profiles or workspace actions are created.</p>')+'</section>'+
 '<section class="card wide"><h3>Workspace tools</h3><div class="row">'+btn('Refresh summary','adminRefresh',true)+btn('Hospital finder','finder')+btn('AI assistant','assistant')+btn('Return to woman dashboard','womanRole')+'</div></section>';
}
function assistantPage(){
 return title('AI health assistant','Explore educational information using local text retrieval.')+
 '<section class="card"><div class="card-heading"><div><div class="eyebrow">AI WORKSPACE</div><h3>Ask BloomCycle</h3></div>'+box('spark')+'</div>'+
 '<p class="muted">The assistant ranks a curated knowledge base using TF-IDF vectors and cosine similarity. Answers are educational and do not diagnose conditions.</p>'+
 '<div class="row">'+['How do I track my period?','What is antenatal care?','What about postpartum recovery?','What government schemes exist?'].map(q=>'<button class="btn" data-action="askTopic" data-question="'+esc(q)+'">'+esc(q)+'</button>').join('')+'</div>'+
 '<div id="chatHistory" class="stack wide" role="log" aria-live="polite"></div>'+
 '<form id="assistantForm" class="form-grid wide"><label class="field">Your question<input name="question" required maxlength="500" placeholder="Ask about a health topic"></label><button class="btn primary">Ask assistant</button></form></section>'+
 '<section class="card wide"><h3>Other AI feature</h3><p class="muted">Cycle forecasting fits a recency-weighted, regularized trend from logged intervals when enough data is available.</p>'+btn('View AI insights','insights')+'</section>';
}
function journal() {
 return title(t('journal'),'Your dated health records and check-ins.')+'<div class="row"><button class="btn primary" data-action="log">+ '+esc(t('log'))+'</button><button class="btn" data-action="period">'+esc(t('period'))+'</button></div><section class="card wide">'+entriesHtml(sorted(),true)+'</section>';
}
function insights() {
 const f=state.forecast;
 return title(t('insights'),'Personalized estimates from your journal.')+
 '<div class="grid">'+cycleCard()+checkCard()+'</div><section class="card wide"><h3>How the estimate works</h3><p class="muted">The forecast learns from up to six recent cycle intervals between 15 and 60 days. With at least three intervals it fits a regularized, recency-weighted linear trend. With fewer intervals it uses a weighted average, or 28 days when no interval is available. The window reflects recent variation, not a clinical confidence interval.</p>'+
 (f&&f.gaps.length?'<div class="tiny-label">RECENT INTERVALS</div><div class="row">'+f.gaps.map(n=>'<span class="pill">'+n+' days</span>').join('')+'</div>':'')+
 '<div class="notice">Educational estimates only. Cycle predictions cannot determine fertility or diagnose a condition. Discuss concerns with a qualified clinician.</div></section>'+
 '<section class="card wide"><h3>Health information assistant</h3><p class="muted">Search a curated educational knowledge base.</p>'+btn('Ask a question','assistant',true)+'</section>';
}
const checklistItems=['Choose delivery facility','Arrange transport','Pack health records','Prepare essentials','Choose support person'];
function wellness() {
 const p=state.profile;
 const stageInfo={menstrual:'Track period start dates and changes in flow. Ask a clinician about severe pain or unusually heavy bleeding.',
 pregnancy:'Keep antenatal appointments and discuss your care plan with your provider. Pregnancy dates are estimates.',
 postpartum:'Keep postnatal follow-ups and ask for support with recovery, feeding and mental wellbeing.'};
 return title(t('wellness'),'Health education and practical planning for your life stage.')+
 '<div class="grid"><section class="card"><div class="card-heading"><h3>'+esc(t(p.stage))+' guidance</h3>'+box('heart')+'</div><p class="muted">'+stageInfo[p.stage]+'</p>'+
 (p.stage==='pregnancy'?'<p class="notice">Estimated due date '+esc(fmt(new Date(new Date(p.stageDate+'T12:00:00').getTime()+280*86400000).toISOString().slice(0,10)))+'. Confirm with your clinician.</p>':'')+
 btn('Ask health assistant','assistant',true)+'</section>'+
 '<section class="card"><h3>Health report</h3><p class="muted">Print your profile and journal or save them as a PDF using your browser.</p>'+btn('Print / save PDF','report')+'</section></div>'+
 '<div class="grid wide"><section class="card"><h3>Delivery preparation</h3><p class="muted">Check items as you prepare.</p>'+
 checklistItems.map(x=>'<div class="role-row"><label><input type="checkbox" data-checklist="'+esc(x)+'" '+(state.checklist?.[x]?'checked':'')+'> '+esc(x)+'</label></div>').join('')+'</section>'+
 '<section class="card"><h3>Find care</h3><p class="muted">Search maps for nearby services. Confirm availability directly with the facility.</p>'+
 '<label class="field">Town or area<input id="area" placeholder="Enter town or area"></label><div class="row wide">'+btn('Hospitals','hospital')+btn('Blood banks','bloodbank')+'</div></section></div>'+
 '<section class="card wide"><h3>Government healthcare support</h3><p class="muted">The National Health Mission provides information on maternal health programmes including JSY and JSSK. Ask your local ASHA worker about eligibility.</p>'+
 '<a href="https://www.nhm.gov.in/index1.php?level=2&amp;lid=218&amp;long=1&amp;sublinkid=822" target="_blank" rel="noopener">National Health Mission maternal health information ↗</a></section>';
}
function care() {
 const roles=[['doctor','Doctor','Journal and upcoming visits'],['asha','ASHA worker','Journal and upcoming visits'],['family','Family','Name and life stage only']];
 return title(t('careTitle'),'Manage sharing preferences and coordinate visits.')+
 '<div class="grid"><section class="card"><h3>Sharing preferences</h3><p class="muted">Choose what to share in this local demonstration.</p>'+
 roles.map(([key,name,desc])=>'<div class="role-row"><div><b>'+name+'</b><div class="sub">'+desc+'</div></div><input class="switch" type="checkbox" aria-label="Share with '+name+'" data-consent="'+key+'" '+(state.consents[key]?'checked':'')+'></div>').join('')+
 '<div class="row wide"><select id="careRole" aria-label="Care role"><option value="doctor">Doctor</option><option value="asha">ASHA worker</option><option value="family">Family</option></select>'+btn('Preview role','preview')+'</div></section>'+
 '<section class="card"><h3>Upcoming visits</h3>'+(state.visits.length?state.visits.map(v=>'<div class="entry"><b>'+esc(v.title)+'</b><span class="end sub">'+esc(fmt(v.date))+'</span></div>').join(''):'<p class="empty">No visits scheduled.</p>')+btn('+ Add visit','visit',true)+'</section></div>';
}
function settings() {
 const p=state.profile;
 return title(t('profile'),'Edit your life stage and local preferences.')+
 '<section class="card profile-summary"><div class="profile-photo">'+(p.photo?'<img src="'+esc(p.photo)+'" alt="Profile photo">':esc(p.name[0].toUpperCase()))+'</div><div><h3>'+esc(p.name)+'</h3><p class="sub">BloomCycle ID · '+esc(p.memberId||'')+'</p><label class="photo-upload">Add or change photo<input id="photoInput" type="file" accept="image/png,image/jpeg,image/webp"></label></div></section>'+
 '<section class="card"><h3>Appearance</h3><p class="muted">Choose a theme for this device.</p><label class="field" for="theme">Theme<select id="theme"><option value="light" '+(themePreference==='light'?'selected':'')+'>Light</option><option value="dark" '+(themePreference==='dark'?'selected':'')+'>Dark</option><option value="system" '+(themePreference==='system'?'selected':'')+'>Use device setting</option></select></label></section>'+
 '<section class="card"><form id="profileForm" class="form-grid"><label class="field">Name<input name="name" maxlength="60" required value="'+esc(p.name)+'"></label>'+
 '<label class="field">'+esc(t('stage'))+'<select name="stage">'+['menstrual','pregnancy','postpartum'].map(x=>'<option value="'+x+'" '+(p.stage===x?'selected':'')+'>'+esc(t(x))+'</option>').join('')+'</select></label>'+
 '<label class="field">Reference date (first day of last period for menstrual/pregnancy, birth date for postpartum)<input name="stageDate" type="date" required max="'+state.today+'" value="'+esc(p.stageDate)+'"></label>'+
 '<label class="field">Blood group (optional)<select name="blood">'+['Not set','A+','A-','B+','B-','AB+','AB-','O+','O-'].map(x=>'<option '+(p.blood===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
 '<button class="btn primary" type="submit">'+esc(t('save'))+'</button></form></section>'+
 '<section class="card wide"><h3>Family members</h3>'+(state.family||[]).map(f=>'<div class="role-row"><div class="row">'+(f.photo?'<img class="family-photo" src="'+esc(f.photo)+'" alt="Family member photo">':'')+'<div><b>'+esc(f.name)+'</b><div class="sub">'+esc(f.relationship)+'</div></div></div><div class="row"><label class="photo-upload">Photo<input type="file" data-family-photo="'+esc(f.id)+'" accept="image/png,image/jpeg,image/webp"></label><button class="text-btn" data-action="removeFamily" data-id="'+esc(f.id)+'">Remove</button></div></div>').join('')+btn('Add family member','addFamily')+'</section>';
}
function render() {
 if(!state)return;
 refreshMotion();
 unmountFinder();
 const reminders=(state.visits||[]).filter(v=>v.date===state.today).length;
 const badge=document.querySelector('#notificationCount');
 badge.textContent=String(reminders);badge.hidden=reminders===0;
 lang=state.profile.language;
 document.documentElement.lang=lang;
 document.querySelector('#profileName').textContent=state.profile.name;
 const avatar=document.querySelector('#avatar');
 avatar.replaceChildren();
 if(state.profile.photo){const img=document.createElement('img');img.src=state.profile.photo;img.alt='';avatar.append(img);}
 else avatar.textContent=state.profile.name[0].toUpperCase();
 document.querySelector('#crumb').textContent=t(page);
 document.querySelector('#nav').innerHTML=(activeRole==='woman'?navItems.map(([p,i])=>'<button class="nav-item '+(p===page?'active':'')+'" data-action="'+p+'" '+(p===page?'aria-current="page"':'')+'>'+icon(i)+esc(t(p))+'</button>').join(''):activeRole==='admin'?'<button class="nav-item active" data-action="roleHome">'+icon('home')+'Admin overview</button><button class="nav-item" data-action="finder">'+icon('plus')+'Hospital finder</button>':'<div class="pill">Care dashboard</div>');
 if(page==='finder'){document.querySelector('#content').innerHTML=finderPage();mountFinder();return;}
 if(page==='assistantPage'){document.querySelector('#crumb').textContent='AI assistant';document.querySelector('#content').innerHTML=assistantPage();return;}
 if(activeRole==='admin'){document.querySelector('#crumb').textContent='Admin dashboard';document.querySelector('#content').innerHTML=adminDashboard();return;}
 if(activeRole!=='woman'){document.querySelector('#crumb').textContent='Care dashboard';document.querySelector('#content').innerHTML=roleDashboard();return;}
 document.querySelector('#content').innerHTML=({overview,journal,insights,wellness,care,settings}[page])();
}
function formModal(typ) {
 const period=typ==='period';
 modal(t(period?'period':'log'),'<form id="entryForm" class="form-grid"><input type="hidden" name="type" value="'+typ+'">'+
 '<label class="field">'+esc(t('date'))+'<input name="date" type="date" required max="'+state.today+'" value="'+state.today+'"></label>'+
 '<label class="field">'+esc(t('mood'))+'<select name="mood">'+['Good','Calm','Tired','Anxious','Unwell'].map(x=>'<option>'+x+'</option>').join('')+'</select></label>'+
 '<label class="field">'+esc(t('notes'))+'<textarea name="note" rows="3" maxlength="500" placeholder="Symptoms or notes"></textarea></label>'+
 '<button class="btn primary" type="submit">'+esc(t('save'))+'</button></form>');
}
const symptoms=['chest pain','difficulty breathing','heavy bleeding','fainting','severe headache','seizure','severe abdominal pain','vision changes','reduced baby movement','bleeding during pregnancy','fever','nausea','fatigue','cramps'];
function screenModal() {
 modal(t('check'),'<p class="muted">Select any symptoms you are experiencing. This is an educational warning-sign check and cannot diagnose conditions.</p>'+
 '<form id="screenForm" class="form-grid"><div class="check-list">'+symptoms.map(s=>'<label><input type="checkbox" name="symptoms" value="'+s+'">'+s+'</label>').join('')+'</div>'+
 '<button class="btn primary" type="submit">Review guidance</button><div id="screenResult" role="status"></div></form>');
}
function sosModal() {
 modal(t('sos'),'<p class="notice urgent">If you are in immediate danger, call your local emergency services now. This demo cannot dispatch help.</p>'+
 '<form id="contactForm" class="form-grid"><label class="field">Trusted contact number (optional)<input name="contact" type="tel" value="'+esc(state.contact)+'"></label><button class="btn" type="submit">Save contact</button></form>'+
 '<div class="row wide">'+btn('Start live GPS','location')+btn('Share live SOS','share',true)+'</div><p class="sub wide" id="locationStatus">Start GPS, then share a 15-minute live link with your doctor or family. Closing this panel stops sharing. Keep the app open for updates.</p>');
}
let coordinates=null, locationWatch=null, liveId=null, lastSent=0;
function stopLocation(){
 if(locationWatch!==null){navigator.geolocation.clearWatch(locationWatch);locationWatch=null;}
 if(liveId){fetch('/api/live-stop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:liveId}),keepalive:true}).catch(()=>{});liveId=null;}
 coordinates=null;
}
function eventModal(event) {
 const pregnancy=event==='pregnancy';
 modal(pregnancy?'Record confirmed pregnancy':'Record birth','<p class="muted">Saving switches your life-stage dashboard automatically.</p><form id="stageForm" class="form-grid"><input type="hidden" name="event" value="'+event+'"><label class="field">'+(pregnancy?'First day of last menstrual period':'Birth date')+'<input type="date" name="date" required max="'+state.today+'" value="'+state.today+'"></label><button class="btn primary">Confirm milestone</button></form>');
}
function bpModal() {
 modal('Log blood pressure','<form id="bpForm" class="form-grid"><label class="field">Date<input type="date" name="date" required max="'+state.today+'" value="'+state.today+'"></label><label class="field">Systolic (mmHg)<input type="number" name="systolic" min="40" max="300" required></label><label class="field">Diastolic (mmHg)<input type="number" name="diastolic" min="20" max="200" required></label><button class="btn primary">Save reading</button></form>');
}
function voiceModal() {
 modal(t('voice'),'<p class="muted">Listen to your summary or use a supported voice command. Browser speech services may require internet and microphone permission.</p>'+
 '<div class="row">'+btn('▶ Read summary','speak',true)+btn('🎙 Listen','listen')+'</div><p class="sub wide" id="voiceStatus">Try “journal”, “health check”, or “SOS”.</p>');
}
async function speak() {
 if(!('speechSynthesis' in window)) throw Error('Speech playback is unavailable in this browser');
 const p=state.profile, f=state.forecast;
 const text=t('welcome')+', '+p.name+'. '+t('stage')+': '+t(p.stage)+'. '+(f?t('next')+' '+fmt(f.next):'');
 const u=new SpeechSynthesisUtterance(text); u.lang={en:'en-IN',hi:'hi-IN',kn:'kn-IN'}[lang];
 speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function listen() {
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech) throw Error('Voice recognition is unavailable in this browser');
 if(recognition) recognition.stop();
 recognition=new Speech(); recognition.lang={en:'en-IN',hi:'hi-IN',kn:'kn-IN'}[lang]; recognition.interimResults=false;
 const status=document.querySelector('#voiceStatus'); status.textContent='Listening…';
 recognition.onresult=e=>{
   const heard=e.results[0][0].transcript.toLowerCase(); status.textContent='Heard: '+heard;
   if(/journal|diary|डायरी|ದಿನಚರಿ/.test(heard)){closeModal();go('journal');}
   else if(/health check|जाँच|ಪರಿಶೀಲನೆ/.test(heard)){closeModal();screenModal();}
   else if(/sos|emergency|आपात|ತುರ್ತು/.test(heard)){closeModal();sosModal();}
 };
 recognition.onerror=e=>{status.textContent='Voice input: '+e.error;};
 recognition.onend=()=>{recognition=null;}; recognition.start();
}
function assistantModal() {
 modal('AI health assistant','<p class="muted">Ask about periods, pregnancy, postpartum care, hygiene, nutrition or government schemes. This assistant retrieves curated educational information.</p>'+
 '<div id="chatHistory" class="stack" role="log" aria-live="polite"></div><form id="assistantForm" class="form-grid wide"><label class="field">Your question<input name="question" maxlength="500" required placeholder="What should I know about antenatal care?"></label><button class="btn primary">Ask assistant</button></form>');
}
function printReport() {
 const p=state.profile, el=document.createElement('section');el.id='printReport';
 el.innerHTML='<h1>BloomCycle health report</h1><p>Name: '+esc(p.name)+' · Life stage: '+esc(t(p.stage))+'</p><p>Blood group: '+esc(p.blood)+'</p><p>Generated '+esc(state.today)+'</p><h2>Journal</h2>'+
 sorted().map(e=>'<p>'+esc(e.date)+' · '+esc(e.type)+' · '+esc(e.mood)+' · '+esc(e.note)+'</p>').join('')+'<h2>Visits</h2>'+state.visits.map(v=>'<p>'+esc(v.date)+' · '+esc(v.title)+'</p>').join('');
 document.body.append(el); window.addEventListener('afterprint',()=>el.remove(),{once:true}); window.print();
}
async function action(a,el) {
 if(a==='shareApp'){
   if(['localhost','127.0.0.1',''].includes(location.hostname)){toast('This local address cannot be opened by friends. Use your hosted preview URL.');return;}
   const url=location.origin+location.pathname;
   if(navigator.share){try{await navigator.share({title:'BloomCycle',url});return;}catch(err){if(err.name==='AbortError')return;}}
   try{await navigator.clipboard.writeText(url);toast('App link copied.');}
   catch{modal('Share BloomCycle','<label class="field">App link<input readonly value="'+esc(url)+'"></label>');}
   return;
 }
 if(a==='askTopic'){const form=document.querySelector('#assistantForm');form.elements.question.value=el.dataset.question;form.requestSubmit();return;}
 if(a==='adminRefresh'){roleData=await api('admin-summary');render();toast('Summary refreshed');return;}
 if(a==='createProfile') return modal('Create local profile','<p class="muted">A random BloomCycle ID will be generated. No Aadhaar number is needed.</p><form id="createProfileForm" class="form-grid"><label class="field">Woman’s name<input name="name" maxlength="60" required></label><label class="field">Family member name (optional)<input name="familyName" maxlength="60"></label><label class="field">Relationship<input name="relationship" maxlength="40" placeholder="Mother, partner, sister…"></label><button class="btn primary">Create profile</button></form>');
 if(a==='addFamily') return modal('Add family member','<form id="familyForm" class="form-grid"><label class="field">Name<input name="name" required maxlength="60"></label><label class="field">Relationship<input name="relationship" required maxlength="40"></label><button class="btn primary">Save member</button></form>');
 if(a==='removeFamily') {await update('family-remove',{id:el.dataset.id});toast('Family member removed');return;}
 if(a==='roleHome') return go('overview');
 if(a==='womanRole') return selectRole('woman');
 if(a==='pregnancyEvent'||a==='birthEvent') return eventModal(a==='pregnancyEvent'?'pregnancy':'birth');
 if(a==='bp') return bpModal();
 if(a==='ancPlan') {await update('anc-plan',{});toast('Future suggested ANC reminders added');return;}
 if(navItems.some(n=>n[0]===a)) return go(a);
 if(a==='close') return closeModal();
 if(a==='log'||a==='period') return formModal(a==='period'?'period':'checkin');
 if(a==='screen') return screenModal();
 if(a==='voice') return voiceModal();
 if(a==='speak') return speak();
 if(a==='listen') return listen();
 if(a==='sos') return sosModal();
 if(a==='assistant') return go('assistantPage');
 if(a==='report') return printReport();
 if(a==='hospital'||a==='bloodbank') {
   const area=document.querySelector('#area').value.trim();
   const query=(a==='hospital'?'hospital':'blood bank')+(area?' near '+area:' near me');
   window.open('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query),'_blank','noopener');
   return;
 }
 if(a==='settings') return go('settings');
 if(a==='delete') {
   if(!await holdToConfirm()) return;
   await update('delete-entry',{id:el.dataset.id}); toast('Entry deleted'); return;
 }
 if(a==='visit') {
   return modal('Add a visit','<form id="visitForm" class="form-grid"><label class="field">Care type<select name="category">'+['ANC visit','Td appointment','IFA reminder','Scan','Postnatal visit','Other'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label class="field">Visit name<input name="title" required maxlength="80" placeholder="Clinic appointment"></label><label class="field">Date<input name="date" type="date" required min="'+state.today+'" value="'+state.today+'"></label><p class="muted">Use dates agreed with your care provider. Consult the <a href="https://nhm.gov.in/index1.php?lang=1&amp;level=2&amp;lid=218&amp;sublinkid=822" target="_blank" rel="noopener">National Health Mission guidance</a>.</p><button class="btn primary">Save visit</button></form>');
 }
 if(a==='preview') {
   const role=document.querySelector('#careRole').value, v=await api('care-view?role='+role);
   modal('Care role preview',v.shared?'<p><b>'+esc(v.name)+'</b> · '+esc(t(v.stage))+'</p>'+(v.entries?entriesHtml(v.entries):'<p class="muted">Only name and life stage are shared.</p>')+(v.visits?.length?'<h3>Visits</h3>'+v.visits.map(x=>'<p>'+esc(x.title)+' · '+esc(fmt(x.date))+'</p>').join(''):''):'<p class="notice">Sharing is off for this role. Enable consent to preview shared information.</p>'); return;
 }
 if(a==='location') {
   if(!navigator.geolocation) throw Error('Location is unavailable');
   const status=document.querySelector('#locationStatus'); status.textContent='Requesting location…';
   if(locationWatch!==null) navigator.geolocation.clearWatch(locationWatch);
   locationWatch=navigator.geolocation.watchPosition(p=>{
     coordinates=[p.coords.latitude,p.coords.longitude];
     status.textContent='Location ready: '+coordinates.map(n=>n.toFixed(5)).join(', ');
     if(liveId&&Date.now()-lastSent>5000){lastSent=Date.now();api('live-update',{id:liveId,lat:coordinates[0],lng:coordinates[1]}).catch(()=>{status.textContent='Live session ended. Start sharing again.';liveId=null;});}
   },e=>{coordinates=null;status.textContent='Location unavailable: '+e.message;},{timeout:12000,maximumAge:0});
   return;
 }
 if(a==='share') {
   if(!coordinates){
     if(!navigator.geolocation)throw Error('Location is unavailable');
     const p=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{timeout:12000}));
     coordinates=[p.coords.latitude,p.coords.longitude];
     await action('location');
   }
   if(!liveId){const session=await api('live-start',{lat:coordinates[0],lng:coordinates[1]});liveId=session.id;lastSent=Date.now();}
   const link=location.origin+'/live.html?id='+encodeURIComponent(liveId);
   const message='BloomCycle emergency assistance request. Live location and medical summary: '+link;
   if(navigator.share) {
     try{await navigator.share({title:'BloomCycle live SOS',text:message});return;}
     catch(err){if(err.name==='AbortError')return;}
   }
   const status=document.querySelector('#locationStatus');
   status.textContent='Copy this live link and send it to your doctor or family: '+link;
   if(navigator.clipboard){await navigator.clipboard.writeText(message);toast('Live link copied. Send it to your care contacts.');}
   return;
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]'); if(!el)return;
 Promise.resolve(action(el.dataset.action,el)).catch(err=>toast(err.message));
});
document.addEventListener('submit',async e=>{
 const form=e.target; if(!['entryForm','profileForm','screenForm','visitForm','contactForm','assistantForm','stageForm','bpForm','createProfileForm','familyForm'].includes(form.id))return;
 e.preventDefault(); const fd=new FormData(form), data=Object.fromEntries(fd.entries());
 try {
   if(form.id==='createProfileForm'){
     if(Boolean(data.familyName?.trim())!==Boolean(data.relationship?.trim()))throw Error('Enter both family name and relationship, or leave both blank.');
     const created=await api('create-profile',data);
     sessionStorage.setItem('bloom-member-id',created.profile.memberId);
     sessionStorage.setItem('bloom-demo-session',JSON.stringify({role:'woman'}));
     state=created;closeModal();document.querySelector('#loginScreen').hidden=true;
     await selectRole('woman');toast('Profile created · '+created.profile.memberId);return;
   }
   if(form.id==='familyForm'){await update('family',data);closeModal();toast('Family member saved');return;}
   if(form.id==='assistantForm') {
     const r=await api('assistant',data);
     const history=document.querySelector('#chatHistory');
     history.insertAdjacentHTML('beforeend','<div class="pill">'+esc(data.question)+'</div><div class="notice"><b>'+esc(r.title)+'</b><p>'+esc(r.text)+'</p><p class="sub">'+(r.matched?'Text similarity: '+r.similarity+'% · '+esc(r.method):'No close match. Showing a general topic.')+'</p><a href="'+esc(r.source)+'" target="_blank" rel="noopener">Read source ↗</a></div>');
     form.reset();return;
   }
   if(form.id==='screenForm') {
     const r=await api('screen',{symptoms:fd.getAll('symptoms')});
     const out=document.querySelector('#screenResult');out.className='notice '+(r.level==='urgent'?'urgent':'');out.textContent=r.message;return;
   }
   if(form.id==='profileForm') {await update('profile',{...data,language:state.profile.language||'en'});toast('Profile saved');return;}
   if(form.id==='contactForm') {await update('contact',data);toast('Contact saved');return;}
   if(form.id==='stageForm'||form.id==='bpForm') {await update(form.id==='stageForm'?'stage-event':'vitals',data);closeModal();toast('Saved successfully');return;}
   await update(form.id==='entryForm'?'entries':'visit',data);closeModal();toast('Saved successfully');
 } catch(err){toast(err.message);}
});
async function resizePhoto(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPEG or WebP image.');
 const bitmap=await createImageBitmap(file);
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
 const size=Math.min(bitmap.width,bitmap.height);
 canvas.getContext('2d').drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,256,256);
 bitmap.close();return canvas.toDataURL('image/jpeg',.85);
}
document.addEventListener('change',async e=>{
 try {
   if(e.target.id==='photoInput'){
     const file=e.target.files[0];if(!file)return;
     await update('photo',{photo:await resizePhoto(file)});toast('Photo saved');
   } else if(e.target.matches('[data-family-photo]')){
     const file=e.target.files[0];if(!file)return;
     await update('family-photo',{id:e.target.dataset.familyPhoto,photo:await resizePhoto(file)});toast('Family photo saved');
   } else if(e.target.id==='role') {await selectRole(e.target.value);}
   else if(e.target.id==='careFlag') {await api('care-flag',{flag:e.target.value});roleData=await api('care-view?role='+activeRole);render();toast('Follow-up status saved');}
   else if(e.target.matches('[data-checklist]')) {
     await update('checklist',{item:e.target.dataset.checklist,done:e.target.checked});toast('Checklist saved');
   } else if(e.target.matches('[data-consent]')) {
     await update('consent',{role:e.target.dataset.consent,enabled:e.target.checked});toast('Sharing preference saved');
   } else if(e.target.id==='language') {
     await update('profile',{...state.profile,language:e.target.value});
   } else if(e.target.id==='theme') {
     localStorage.setItem('bloomcycle-theme',e.target.value);
     themePreference=e.target.value;
     applyTheme();
     toast('Theme updated');
   }
 } catch(err){toast(err.message);render();}
});
document.querySelector('#sosTop').onclick=()=>{coordinates=null;sosModal();};
document.querySelector('#findCare').onclick=()=>go('finder');
document.querySelector('#profileLink').onclick=()=>go('settings');
document.querySelector('#modal').addEventListener('close',()=>{if(recognition){recognition.stop();recognition=null;}stopLocation();});
window.addEventListener('hashchange',()=>{const p=location.hash.slice(1);page=navItems.some(n=>n[0]===p)?p:'overview';render();});
try {
 initialAuthSession=await api('session');
 document.querySelector('#role').hidden=initialAuthSession.demoEnabled===false;
 if(initialAuthSession.authenticated)state=initialAuthSession;
 else if(initialAuthSession.demoEnabled!==false)state=await api('state');
 if(state){const p=location.hash.slice(1);page=navItems.some(n=>n[0]===p)?p:'overview';render();}
} catch(err) {
 document.querySelector('#content').textContent='Could not load the workspace. Start the BloomCycle server and refresh.';
 document.querySelector('#loginStatus').textContent=err.message||'Workspace could not load. Start the server and refresh this page.';
}
let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;document.querySelector('#install').hidden=false;});
async function installApp(){
 if(installPrompt){await installPrompt.prompt();installPrompt=null;return;}
 modal('Install BloomCycle','<p>On Android, open your browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>. On iPhone, open Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</p><p class="muted">Installation requires a supported browser and HTTPS or localhost.</p>');
}
document.querySelector('#install').onclick=installApp;
document.querySelector('#loginInstall').onclick=installApp;
document.querySelector('#notifications').onclick=()=>{
 const visits=(state?.visits||[]).filter(v=>v.date>=state.today).sort((a,b)=>a.date.localeCompare(b.date));
 modal('Notifications',visits.length?'<p class="muted">Upcoming care reminders</p>'+visits.map(v=>'<div class="entry"><b>'+esc(v.title)+'</b><span class="end sub">'+esc(fmt(v.date))+'</span></div>').join(''):'<p class="muted">No upcoming care reminders.</p>');
};
if('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(()=>{});
const loginScreen=document.querySelector('#loginScreen');
const loginForm=document.querySelector('#loginForm');
const signupForm=document.querySelector('#signupForm');
const demoForm=document.querySelector('#demoForm');
function setAuthMode(mode){
 document.querySelectorAll('[data-auth-mode]').forEach(tab=>{
  const selected=tab.dataset.authMode===mode;
  tab.setAttribute('aria-selected',String(selected));
  document.querySelector('#'+tab.getAttribute('aria-controls')).hidden=!selected;
 });
 document.querySelector('#loginStatus').textContent='';
}
document.querySelectorAll('[data-auth-mode]').forEach(tab=>tab.addEventListener('click',()=>setAuthMode(tab.dataset.authMode)));
function showLogin(clearDemo=true){
 unmountFinder();stopLocation();
 if(clearDemo){sessionStorage.removeItem('bloom-demo-session');sessionStorage.removeItem('bloom-member-id');}
 loginScreen.hidden=false;
 loginForm.reset();signupForm.reset();demoForm.reset();setAuthMode('signin');
}
document.querySelector('#signOut').onclick=async()=>{
 try{await api('logout',{});showLogin();}
 catch(err){toast(err.message);}
};
loginForm.addEventListener('submit',async e=>{
 e.preventDefault();
 const data=Object.fromEntries(new FormData(loginForm));
 const status=document.querySelector('#loginStatus');status.textContent='';
 try{
   state=await api('login',data);
   sessionStorage.removeItem('bloom-member-id');sessionStorage.removeItem('bloom-demo-session');
   await selectRole('woman');
   loginScreen.hidden=true;
 }catch(err){status.textContent=err.message;toast(err.message);}
});
signupForm.addEventListener('submit',async e=>{
 e.preventDefault();
 const data=Object.fromEntries(new FormData(signupForm));
 const status=document.querySelector('#loginStatus');status.textContent='';
 try{
   state=await api('register',data);
   sessionStorage.removeItem('bloom-member-id');sessionStorage.removeItem('bloom-demo-session');
   await selectRole('woman');
   loginScreen.hidden=true;
 }catch(err){status.textContent=err.message;toast(err.message);}
});
demoForm.addEventListener('submit',async e=>{
 e.preventDefault();
 const data=Object.fromEntries(new FormData(demoForm));
 const status=document.querySelector('#loginStatus');status.textContent='';
 try{
   if(!state)throw Error('Workspace is unavailable. Start the server and refresh the page.');
   if(data.memberId.trim()){
     sessionStorage.setItem('bloom-member-id',data.memberId.trim().toUpperCase());
     try{state=await api('state');}catch(err){sessionStorage.removeItem('bloom-member-id');throw err;}
   }else if(data.role==='woman'&&data.displayName.trim()!==state.profile.name)
     await update('profile',{...state.profile,name:data.displayName.trim()});
   await selectRole(data.role);
   sessionStorage.setItem('bloom-demo-session',JSON.stringify(data));
   loginScreen.hidden=true;
 }catch(err){status.textContent=err.message;toast(err.message);}
});
try{
 if(initialAuthSession.authenticated){
   state=initialAuthSession;sessionStorage.removeItem('bloom-member-id');
   await selectRole('woman');loginScreen.hidden=true;
 }else{
   document.querySelector('#demoTab').hidden=initialAuthSession.demoEnabled===false;
   document.querySelector('#role').hidden=initialAuthSession.demoEnabled===false;
   if(initialAuthSession.demoEnabled!==false){
     const demo=JSON.parse(sessionStorage.getItem('bloom-demo-session')||'null');
     const memberId=sessionStorage.getItem('bloom-member-id')||'';
     if(demo&&['woman','doctor','asha','family','admin'].includes(demo.role)){
       demoForm.elements.displayName.value=state.profile.name;
       demoForm.elements.memberId.value=memberId;
       demoForm.elements.role.value=demo.role;
       sessionStorage.setItem('bloom-demo-session',JSON.stringify(demo));
       if(memberId)sessionStorage.setItem('bloom-member-id',memberId);
     }
   }
   showLogin();
 }
}catch(err){
 showLogin();
 document.querySelector('#loginStatus').textContent=err.message||'Could not load the workspace. Start the server and refresh.';
}
document.querySelector('#assistantDock').onclick=()=>document.querySelector('#loginScreen').hidden?go('assistantPage'):assistantModal();
initMotion(a=>Promise.resolve(action(a)).catch(err=>toast(err.message)));
