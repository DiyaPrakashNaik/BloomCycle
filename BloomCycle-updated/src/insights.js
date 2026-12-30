// Educational estimates only. Dates are treated as UTC calendar dates.
const DAY = 86400000;
export function dayNumber(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const n = Date.parse(date + 'T00:00:00Z');
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === date ? n / DAY : NaN;
}
export function dateFromDay(day) {
  return new Date(Math.round(day) * DAY).toISOString().slice(0, 10);
}
export function forecast(entries, today) {
  const starts = [...new Set(entries.filter(e => e.type === 'period').map(e => dayNumber(e.date)))]
    .filter(Number.isFinite).sort((a,b) => a-b);
  const gaps = starts.slice(1).map((n,i) => n-starts[i]).filter(n => n >= 15 && n <= 60).slice(-6);
  const last = starts.at(-1);
  if (last === undefined) return null;
  // A small recency-weighted estimate learned from the user's logged intervals.
  const weights = gaps.map((_,i) => i+1);
  const total=weights.reduce((a,b)=>a+b,0);
  const mean=gaps.length ? gaps.reduce((a,n,i) => a+n*weights[i],0)/total : 28;
  // Fit a regularized weighted linear trend when enough intervals exist.
  // Shrink the slope and cap extrapolation to reduce instability on small samples.
  let estimate=mean;
  if(gaps.length>=3) {
    const xMean=weights.reduce((a,w,i)=>a+w*i,0)/total;
    const covariance=gaps.reduce((a,y,i)=>a+weights[i]*(i-xMean)*(y-mean),0);
    const variance=weights.reduce((a,w,i)=>a+w*(i-xMean)**2,0);
    const slope=covariance/(variance+12);
    estimate=mean+Math.max(-2,Math.min(2,slope*(gaps.length-xMean)));
  }
  const length=Math.max(15,Math.min(60,Math.round(estimate)));
  let next = last + length;
  const now = dayNumber(today);
  const overdue = next < now;
  const spread = gaps.length >= 2 ? Math.max(2,Math.min(10, Math.max(...gaps)-Math.min(...gaps))) : 4;
  return { next:dateFromDay(next), earliest:dateFromDay(next-spread), latest:dateFromDay(next+spread),
    length, day:Math.max(1,now-last+1), samples:gaps.length, overdue, gaps };
}
export function screening(symptoms) {
  const urgent = ['chest pain','difficulty breathing','heavy bleeding','fainting','severe headache','seizure','severe abdominal pain','vision changes','reduced baby movement','bleeding during pregnancy'];
  const found = symptoms.filter(s => urgent.includes(s));
  return found.length
    ? { level:'urgent', message:'Seek urgent medical care now. Contact local emergency services if symptoms are severe or sudden.', symptoms:found }
    : symptoms.some(s=>['fever','nausea','fatigue','cramps'].includes(s))
      ? { level:'review', message:'Contact a healthcare professional for advice, especially if symptoms persist, worsen, or you are pregnant or postpartum. Fever in pregnancy or after birth needs prompt medical attention.', symptoms }
      : { level:'routine', message:'No listed urgent warning signs selected. This does not rule out a health problem. Contact a clinician if concerned.', symptoms:[] };
}
// Local retrieval over a small, curated educational knowledge base.
const topics = [
  {keys:['period','menstrual','cramp','bleeding','cycle'], title:'Menstrual health', text:'Track the first day of bleeding and note changes in flow or pain. Change menstrual products regularly and seek care for unusually heavy bleeding or severe pain.', source:'https://www.nhs.uk/conditions/heavy-periods/'},
  {keys:['adolescent','teen','hygiene','puberty'], title:'Adolescent hygiene', text:'Puberty changes vary from person to person. Use clean menstrual products, change them regularly, wash hands, and speak with a trusted healthcare professional about concerns.', source:'https://www.nhs.uk/conditions/periods/'},
  {keys:['pregnan','antenatal','baby','maternal'], title:'Pregnancy care', text:'Arrange antenatal care with a qualified provider and keep your visit dates. Seek immediate care for warning signs such as heavy bleeding, severe headache, chest pain, or reduced baby movement.', source:'https://www.cdc.gov/hearher/maternal-warning-signs/index.html'},
  {keys:['postpartum','after birth','recovery','breastfeed'], title:'Postpartum wellness', text:'Arrange postnatal follow-up and ask for help with recovery and feeding. Seek prompt care for heavy bleeding, fever, chest pain, breathing difficulty, or severe headache.', source:'https://www.cdc.gov/hearher/maternal-warning-signs/index.html'},
  {keys:['nutrition','food','diet','exercise','yoga','yogasana'], title:'Everyday wellness', text:'Aim for varied meals, hydration and activity suited to your circumstances. During pregnancy or recovery, ask your clinician which exercises and yoga poses are appropriate for you.', source:'https://www.nhs.uk/live-well/'},
  {keys:['scheme','government','asha','jsy','jssk'], title:'Government support', text:'The National Health Mission describes Janani Suraksha Yojana and Janani Shishu Suraksha Karyakram. Ask your local ASHA worker or public health facility about current eligibility and services.', source:'https://www.nhm.gov.in/index1.php?level=2&lid=218&long=1&sublinkid=822'}
];
const localized={
  hi:{
    'Menstrual health':'माहवारी की शुरुआत की तारीख और दर्द या रक्तस्राव में बदलाव दर्ज करें। बहुत अधिक रक्तस्राव या तेज दर्द होने पर चिकित्सा सहायता लें।',
    'Pregnancy care':'स्वास्थ्यकर्मी के साथ प्रसवपूर्व जाँच की तारीखें तय करें। बहुत अधिक रक्तस्राव, तेज सिरदर्द, सीने में दर्द या बच्चे की हलचल कम होने पर तुरंत चिकित्सा सहायता लें।',
    'Postpartum wellness':'प्रसव के बाद की जाँच तय करें। अधिक रक्तस्राव, बुखार, सीने में दर्द या साँस लेने में कठिनाई पर तुरंत सहायता लें।'
  },
  kn:{
    'Menstrual health':'ಮುಟ್ಟಿನ ಆರಂಭದ ದಿನಾಂಕ ಮತ್ತು ನೋವು ಅಥವಾ ರಕ್ತಸ್ರಾವದ ಬದಲಾವಣೆಗಳನ್ನು ದಾಖಲಿಸಿ. ಹೆಚ್ಚು ರಕ್ತಸ್ರಾವ ಅಥವಾ ತೀವ್ರ ನೋವಿದ್ದರೆ ವೈದ್ಯಕೀಯ ಸಹಾಯ ಪಡೆಯಿರಿ.',
    'Pregnancy care':'ಆರೋಗ್ಯ ಕಾರ್ಯಕರ್ತರೊಂದಿಗೆ ಗರ್ಭಾವಸ್ಥೆಯ ತಪಾಸಣೆಗಳನ್ನು ನಿಗದಿಪಡಿಸಿ. ಹೆಚ್ಚು ರಕ್ತಸ್ರಾವ, ತೀವ್ರ ತಲೆನೋವು, ಎದೆನೋವು ಅಥವಾ ಮಗುವಿನ ಚಲನೆ ಕಡಿಮೆಯಾದರೆ ತಕ್ಷಣ ಸಹಾಯ ಪಡೆಯಿರಿ.',
    'Postpartum wellness':'ಹೆರಿಗೆಯ ನಂತರದ ತಪಾಸಣೆ ನಿಗದಿಪಡಿಸಿ. ಹೆಚ್ಚು ರಕ್ತಸ್ರಾವ, ಜ್ವರ, ಎದೆನೋವು ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆಯಿದ್ದರೆ ತಕ್ಷಣ ಸಹಾಯ ಪಡೆಯಿರಿ.'
  }
};
// TF-IDF retrieval over the curated topic corpus. Scores describe text similarity.
const extra=[['मासिक','माहवारी','ಮುಟ್ಟು','ಮುಟ್ಟಿನ'],[],['गर्भावस्था','गर्भवती','ಗರ್ಭಾವಸ್ಥೆ','ಗರ್ಭಿಣಿ'],['प्रसव','स्तनपान','ಹೆರಿಗೆಯ','ಸ್ತನ್ಯಪಾನ'],[],[]];
const tokenize=s=>String(s).toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}]+/gu)||[];
const vocabKeys=topics.flatMap((t,i)=>[...t.keys,...extra[i]]).filter(k=>!k.includes(' '));
function tokens(s){
  return tokenize(s).map(word=>vocabKeys.find(k=>word===k||word.startsWith(k)&&k.length>=4)||word);
}
const corpus=topics.map((t,i)=>tokens([t.title,t.text,...t.keys,...extra[i]].join(' ')));
const frequencies=new Map();
for(const doc of corpus)for(const token of new Set(doc))frequencies.set(token,(frequencies.get(token)||0)+1);
function vector(words){
  const counts=new Map();
  for(const w of words)counts.set(w,(counts.get(w)||0)+1);
  const out=new Map();
  for(const [w,n] of counts){
    const df=frequencies.get(w)||0;
    out.set(w,(1+Math.log(n))*(1+Math.log((corpus.length+1)/(df+1))));
  }
  return out;
}
function cosine(a,b){
  let dot=0,aa=0,bb=0;
  for(const [k,v] of a){dot+=v*(b.get(k)||0);aa+=v*v;}
  for(const v of b.values())bb+=v*v;
  return aa&&bb?dot/Math.sqrt(aa*bb):0;
}
const topicVectors=corpus.map(vector);
export function answerQuestion(question,stage,language='en') {
  const query=vector(tokens(question||''));
  const words=new Set(tokens(question||''));
  const ranked=topics.map((t,i)=>{
    const similarity=cosine(query,topicVectors[i]);
    // Period-related hygiene questions belong to the menstrual topic unless
    // the query explicitly mentions adolescence.
    const context=i===0&&words.has('period')&&!words.has('teen')&&!words.has('adolescent')?0.25:0;
    return {t,similarity,score:similarity+context};
  }).sort((a,b)=>b.score-a.score);
  const fallback=stage==='pregnancy'?2:stage==='postpartum'?3:0;
  const matched=ranked[0].score>=0.08;
  const topic=matched?ranked[0].t:topics[fallback];
  return {title:topic.title,text:localized[language]?.[topic.title]||topic.text,source:topic.source,matched,
    similarity:Math.round(ranked[0].similarity*100),method:'TF-IDF cosine retrieval'};
}
