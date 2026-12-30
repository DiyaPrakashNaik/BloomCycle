import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

test('local API persists journal and consent workflows', {timeout:20000}, async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'bloomcycle-test-'));
  const server=fileURLToPath(new URL('../src/server.js',import.meta.url));
  const child=spawn(process.execPath,[server],{env:{...process.env,PORT:'0',BLOOMCYCLE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
  try {
    const base=await new Promise((resolve,reject)=>{
      let output='';
      child.stdout.on('data',chunk=>{
        output+=chunk; const match=output.match(/port (\d+)/);
        if(match) resolve('http://127.0.0.1:'+match[1]);
      });
      child.on('error',reject);
      child.on('exit',code=>reject(Error('Server exited: '+code)));
    });
    const get=async route=>{const r=await fetch(base+route);assert.equal(r.status,200);return r.json();};
    const post=async(route,data)=>{const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});assert.equal(r.status,200);return r.json();};
    const initial=await get('/api/state');
    assert.ok(initial.forecast);
    const updated=await post('/api/entries',{type:'checkin',date:initial.today,mood:'Calm',note:'Test entry'});
    assert.equal(updated.entries.length,initial.entries.length+1);
    assert.equal((await get('/api/care-view?role=doctor')).shared,false);
    await post('/api/consent',{role:'doctor',enabled:true});
    assert.equal((await get('/api/care-view?role=doctor')).shared,true);
    assert.equal((await post('/api/screen',{symptoms:['chest pain']})).level,'urgent');
    assert.equal((await post('/api/assistant',{question:'period hygiene'})).title,'Menstrual health');
    const pregnancy=await post('/api/stage-event',{event:'pregnancy',date:initial.today});
    assert.equal(pregnancy.profile.stage,'pregnancy');
    assert.equal(pregnancy.forecast,null);
    const vitals=await post('/api/vitals',{date:initial.today,systolic:120,diastolic:80});
    assert.equal(vitals.vitals.at(-1).systolic,120);
    const plan=await post('/api/anc-plan',{});
    assert.ok(plan.visits.length>=4);
    const shared=await get('/api/care-view?role=doctor');
    assert.equal(shared.vitals.at(-1).diastolic,80);
    const live=await post('/api/live-start',{lat:12.9,lng:74.8});
    assert.equal((await get('/api/live?id='+live.id)).bp.startsWith('120/80'),true);
    await post('/api/live-update',{id:live.id,lat:12.91,lng:74.81});
    assert.equal((await get('/api/live?id='+live.id)).lat,12.91);
    await post('/api/live-stop',{id:live.id});
    assert.equal((await fetch(base+'/api/live?id='+live.id)).status,404);
    assert.equal((await post('/api/stage-event',{event:'birth',date:initial.today})).profile.stage,'postpartum');
    const created=await post('/api/create-profile',{name:'Meera',familyName:'Ravi',relationship:'Partner'});
    assert.match(created.profile.memberId,/^BC-[A-F0-9-]+$/);
    assert.equal(created.family[0].name,'Ravi');
    const headers={'Content-Type':'application/json','X-Bloom-Profile':created.profile.memberId};
    const read=await (await fetch(base+'/api/state',{headers})).json();
    assert.equal(read.profile.name,'Meera');
    assert.equal(read.entries.length,0);
    const photo=await (await fetch(base+'/api/photo',{method:'POST',headers,body:JSON.stringify({photo:'data:image/png;base64,YWJj'})})).json();
    assert.equal(photo.profile.photo,'data:image/png;base64,YWJj');
    assert.equal((await get('/api/state')).profile.name,initial.profile.name);
    const admin=await get('/api/admin-summary');
    assert.ok(admin.profiles>=2);
    assert.ok(admin.journalEntries>=initial.entries.length);
    assert.equal(typeof admin.stageCounts.pregnancy,'number');
    assert.ok(admin.profileList.some(p=>p.id===created.profile.memberId&&p.name==='Meera'));
    assert.ok(admin.activity.some(e=>e.action==='Profile created'));
    const accountResponse=await fetch(base+'/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Asha Account',email:'asha@example.com',password:'bloomcycle-pass-123'})});
    assert.equal(accountResponse.status,200);
    const account=await accountResponse.json();
    assert.equal(account.profile.name,'Asha Account');
    assert.equal(account.email,'asha@example.com');
    const cookie=accountResponse.headers.get('set-cookie').split(';')[0];
    const accountState=await fetch(base+'/api/state',{headers:{Cookie:cookie}});
    assert.equal((await accountState.json()).profile.name,'Asha Account');
    const exposedProfile=await fetch(base+'/api/state',{headers:{'X-Bloom-Profile':account.profile.memberId}});
    assert.equal(exposedProfile.status,401);
    const badLogin=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'asha@example.com',password:'incorrect-password'})});
    assert.equal(badLogin.status,401);
    const duplicate=await fetch(base+'/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Another',email:'ASHA@example.com',password:'bloomcycle-pass-123'})});
    assert.equal(duplicate.status,409);
    const login=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'ASHA@example.com',password:'bloomcycle-pass-123'})});
    assert.equal(login.status,200);
    const loginCookie=login.headers.get('set-cookie').split(';')[0];
    assert.equal((await (await fetch(base+'/api/session',{headers:{Cookie:loginCookie}})).json()).authenticated,true);
    const logout=await fetch(base+'/api/logout',{method:'POST',headers:{'Content-Type':'application/json',Cookie:loginCookie},body:'{}'});
    assert.equal(logout.status,200);
    assert.equal((await (await fetch(base+'/api/session',{headers:{Cookie:loginCookie}})).json()).authenticated,false);
    assert.equal((await fetch(base+'/')).status,200);
  } finally {
    await new Promise(resolve=>{if(child.exitCode!==null)return resolve();child.once('exit',resolve);child.kill();});
    rmSync(dir,{recursive:true,force:true});
  }
});

test('authenticated deployment protects workspace APIs and disables demo profiles', {timeout:20000}, async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'bloomcycle-auth-test-'));
  const server=fileURLToPath(new URL('../src/server.js',import.meta.url));
  const child=spawn(process.execPath,[server],{env:{...process.env,PORT:'0',BLOOMCYCLE_DATA_DIR:dir,REQUIRE_AUTH:'true',COOKIE_SECURE:'true'},stdio:['ignore','pipe','pipe']});
  try {
    const base=await new Promise((resolve,reject)=>{
      let output='';
      child.stdout.on('data',chunk=>{
        output+=chunk; const match=output.match(/port (\d+)/);
        if(match) resolve('http://127.0.0.1:'+match[1]);
      });
      child.on('error',reject);
      child.on('exit',code=>reject(Error('Server exited: '+code)));
    });
    const session=await (await fetch(base+'/api/session')).json();
    assert.equal(session.authenticated,false);
    assert.equal(session.demoEnabled,false);
    assert.equal((await fetch(base+'/api/state')).status,401);
    assert.equal((await fetch(base+'/api/create-profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Demo'})})).status,403);
    const register=await fetch(base+'/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Private Account',email:'private@example.com',password:'bloomcycle-pass-123'})});
    assert.equal(register.status,200);
    const account=await register.json();
    assert.match(register.headers.get('set-cookie'),/HttpOnly; SameSite=Strict;.*Secure;/);
    const cookie=register.headers.get('set-cookie').split(';')[0];
    const privateState=await fetch(base+'/api/state',{headers:{Cookie:cookie}});
    assert.equal(privateState.status,200);
    assert.equal(privateState.headers.get('cache-control'),'no-store');
    assert.equal((await fetch(base+'/api/state',{headers:{'X-Bloom-Profile':account.profile.memberId}})).status,401);
    assert.equal((await fetch(base+'/api/admin-summary',{headers:{Cookie:cookie}})).status,403);
    assert.equal((await fetch(base+'/api/live?id=missing')).status,404);
  } finally {
    await new Promise(resolve=>{if(child.exitCode!==null)return resolve();child.once('exit',resolve);child.kill();});
    rmSync(dir,{recursive:true,force:true});
  }
});
