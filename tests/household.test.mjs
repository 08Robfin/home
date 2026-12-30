import test from 'node:test';
import assert from 'node:assert/strict';
import {createECDH} from 'node:crypto';
import {openDb} from '../backend/db.mjs';
import {createApp} from '../backend/server.mjs';
import {schedule} from '../backend/worker.mjs';
import {advance,leastBusy,swapDebt} from '../backend/rotation.mjs';
import {collectContributions,nextContribution} from '../backend/funds.mjs';
import {addDays,hash,now,today} from '../backend/domain.mjs';

const origin='http://localhost:3000';
// Accounts are inserted directly; registration itself is covered by the integration suite.
async function setup(t) {
  const db=openDb(':memory:'),{server}=createApp({db,origin});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close();db.close();});
  const client=uid=>async(path,body,expected=200)=>{const r=await fetch(`http://127.0.0.1:${server.address().port}/api${path}`,{method:body===undefined?'GET':'POST',headers:{Origin:origin,'X-Home-Request':'1','Content-Type':'application/json',Cookie:'home_session='+uid},body:body===undefined?undefined:JSON.stringify(body)});const value=await r.json();assert.equal(r.status,expected,path+' '+JSON.stringify(value));return value;};
  db.prepare("INSERT INTO households VALUES('h','Demo house',1),('x','Other house',2)").run();
  const receiver=createECDH('prime256v1');receiver.generateKeys();
  for(const [uid,h,role] of [['a','h','owner'],['b','h','member'],['c','h','member'],['z','x','owner']]) {
    db.prepare('INSERT INTO users(id,email,name,password,verified,created) VALUES(?,?,?,?,1,?)').run(uid,uid+'@example.test',uid.toUpperCase(),'synthetic',now());
    db.prepare('INSERT INTO members VALUES(?,?,?)').run(h,uid,role);db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(uid),uid,now()+1e8);
    db.prepare('INSERT INTO push_subscriptions VALUES(?,?,?,?,?,?)').run('s-'+uid,uid,'https://web.push.apple.com/'+uid,receiver.getPublicKey().toString('base64url'),Buffer.alloc(16,1).toString('base64url'),now());
  }
  const pushes=()=>{const rows=db.prepare('SELECT subscription_id AS s,payload FROM push_outbox ORDER BY rowid').all().map(r=>({to:r.s.slice(2),...JSON.parse(r.payload)}));db.prepare('DELETE FROM push_outbox').run();return rows;};
  return {db,a:client('a'),b:client('b'),c:client('c'),z:client('z'),pushes};
}

test('swaps are repaid once, swapping back cancels them and away members are skipped',()=>{
  const rotation=['a','b','c'];let s={rotation,turn:'a',assignee:'b',owed:swapDebt({},'a','b',rotation)};const order=[];
  for(let i=0;i<5;i++){s={rotation,...advance(s)};order.push(s.assignee);}
  assert.deepEqual(order,['a','c','a','b','c']);
  assert.deepEqual(swapDebt(swapDebt({},'a','b',rotation),'b','a',rotation),{});
  assert.equal(advance({rotation,turn:'a',assignee:'a',available:u=>u!=='b'}).assignee,'c');
  assert.equal(advance({rotation,turn:'a',assignee:'a',available:()=>false}).assignee,'b');
  assert.equal(leastBusy({rotation,assignee:'a',doer:'a',load:{a:0,b:3,c:1}}).assignee,'c');
});
test('contribution dates keep their anchor day and respect the chosen interval',()=>{
  assert.equal(nextContribution('2026-01-31','month',1,31),'2026-02-28');assert.equal(nextContribution('2026-02-28','month',1,31),'2026-03-31');
  assert.equal(nextContribution('2026-01-15','month',3,15),'2026-04-15');assert.equal(nextContribution('2026-01-01','week',2,1),'2026-01-15');
});
test('chores rotate visibly, can be edited by administrators and are handed over when away',async t=>{
  const {a,b,c}=await setup(t),day=today();const make=()=>({title:'Kitchen',assignee:'a',due:addDays(day,-20),repeat_days:'7',rotation:['a','c','b']});
  const id=(await a('/h/h/chores',make())).id;
  assert.deepEqual((await a('/h/h')).chores[0].upcoming.map(x=>x.user_id),['c','b','a','c']);
  await b(`/h/h/chores/${id}/edit`,make(),403);await a(`/h/h/chores/${id}/edit`,{...make(),rotation:['a','b','c']});
  await a(`/h/h/chores/${id}/complete`,{});let next=(await a('/h/h')).chores.find(x=>!x.done);assert.equal(next.assignee,'b');assert.ok(next.due>=day);
  await c('/h/h/away',{user_id:'b',until:addDays(day,10)},403);await b('/h/h/away',{until:addDays(day,-1)},400);await b('/h/h/away',{until:addDays(day,10)});
  const state=await a('/h/h');next=state.chores.find(x=>!x.done);assert.equal(next.assignee,'c');assert.equal(state.members.find(m=>m.id==='b').away_until,addDays(day,10));
  await a(`/h/h/chores/${next.id}/edit`,{...make(),due:day,rotation_mode:'random'},400);
});
test('shared fund: recurring amounts owed, holder-only ledger, corrections, privacy and departure',async t=>{
  const {db,a,b,c,z}=await setup(t),day=today();
  const plan={name:'House fund',opening:'100',goal:'1000',contributions:true,interval_unit:'month',interval_count:1,next_due:day,participants:[{user_id:'a',amount:'500'},{user_id:'b',amount:'500'},{user_id:'c',amount:'250.50'}]};
  await a('/h/h/funds',{...plan,participants:[{user_id:'z',amount:'5'}]},400);await a('/h/h/funds',{...plan,next_due:addDays(day,-1)},400);
  const id=(await a('/h/h/funds',plan)).id;const fund=async()=>(await b('/h/h')).funds[0];let f=await fund();
  assert.equal(f.balance,10000);assert.equal(f.goal,100000);assert.equal(f.dues.length,3);collectContributions(db);schedule(db,origin);assert.equal((await fund()).dues.length,3);
  const due=f.dues.find(d=>d.user_id==='b').id;
  await c(`/h/h/dues/${due}/sent`,{},403);await b(`/h/h/dues/${due}/sent`,{});await b(`/h/h/dues/${due}/sent`,{},400);await b(`/h/h/dues/${due}/confirm`,{},403);assert.equal((await fund()).balance,10000);
  await a(`/h/h/dues/${due}/confirm`,{});await a(`/h/h/dues/${due}/confirm`,{},400);assert.equal((await fund()).balance,60000);
  const out={direction:'out',amount:'199.90',party:'Hardware shop',note:'Light bulbs',date:day};
  await b(`/h/h/funds/${id}/entry`,out,403);await z(`/h/x/funds/${id}/entry`,out,404);await z('/h/h',undefined,404);await z(`/h/x/dues/${due}/confirm`,{},404);await a(`/h/h/funds/${id}/entry`,{...out,party:''},400);
  await a(`/h/h/funds/${id}/entry`,out);assert.equal((await fund()).balance,40010);
  await a(`/h/h/funds/${id}/balance`,{balance:'450',note:''},400);await a(`/h/h/funds/${id}/balance`,{balance:'450',note:'Interest'});f=await fund();assert.equal(f.balance,45000);
  const paid=f.entries.find(e=>e.due_id===due);await a(`/h/h/funds/${id}/reverse`,{id:paid.id});await a(`/h/h/funds/${id}/reverse`,{id:paid.id},400);f=await fund();assert.equal(f.balance,-5000);assert.equal(f.dues.find(d=>d.id===due).status,'due');
  await a('/h/h/leave',{user_id:'b'},400);await a(`/h/h/funds/${id}/close`,{},400);
  // Downtime catches up every missed occurrence without duplicates; pausing stops new ones.
  db.prepare("UPDATE funds SET next_due='2026-01-31',anchor_day=31").run();collectContributions(db,'2026-04-01');assert.deepEqual([...new Set(db.prepare("SELECT due FROM fund_dues WHERE due<'2026-05-01' ORDER BY due").all().map(x=>x.due))],['2026-01-31','2026-02-28','2026-03-31']);
  await a(`/h/h/funds/${id}/edit`,{name:'House fund',contributions:false});f=await fund();assert.equal(f.active,0);assert.equal(f.goal,100000);await a(`/h/h/funds/${id}/edit`,{name:'House fund',goal:'0'},400);await a(`/h/h/funds/${id}/edit`,{name:'House fund',goal:''});assert.equal((await fund()).goal,null);
  await a(`/h/h/funds/${id}/transfer`,{user_id:'c'});await a(`/h/h/funds/${id}/entry`,out,403);
  assert.equal((await z('/h/x/export')).funds.length,0);
});
test('paying one person settles every open expense and refuses a stale total',async t=>{
  const {a,b}=await setup(t);const e={category:'Other',payer:'a',kind:'purchase',due:today(),method:'equal',participants:[{user_id:'a'},{user_id:'b'}]};
  await a('/h/h/expenses',{...e,title:'One',amount:'100'});await a('/h/h/expenses',{...e,title:'Two',amount:'50'});
  await b('/h/h/pay',{user_id:'a',amount:'50'},409);await b('/h/h/pay',{user_id:'a',amount:'75'});await b('/h/h/pay',{user_id:'a',amount:'75'},409);
  assert.deepEqual((await a('/h/h')).expenses.flatMap(x=>x.settlements.map(s=>[s.status,s.amount])).sort(),[['sent',2500],['sent',5000]]);
});
test('house rules: anyone adds, author or administrator edits, administrators reorder',async t=>{
  const {a,b,c,z}=await setup(t);const one=(await b('/h/h/rules',{title:'Quiet after 23'})).id,two=(await a('/h/h/rules',{title:'No shoes',body:'Use the rack.'})).id;
  await c(`/h/h/rules/${one}/edit`,{title:'Changed'},403);await z(`/h/x/rules/${one}/remove`,{},404);await b(`/h/h/rules/${one}/edit`,{title:'Quiet after 22'});await b(`/h/h/rules/${one}/down`,{},403);await a(`/h/h/rules/${two}/up`,{});
  assert.deepEqual((await c('/h/h')).rules.map(r=>r.title),['No shoes','Quiet after 22']);await b(`/h/h/rules/${one}/remove`,{});assert.equal((await c('/h/h')).rules.length,1);
});
test('event pushes reach the right people, stay generic by default and respect each category',async t=>{
  const {a,b,pushes,db}=await setup(t),day=today();
  const e={title:'Secret sofa',category:'Other',amount:'100',payer:'a',kind:'purchase',due:day,method:'equal',participants:[{user_id:'a'},{user_id:'b'}]};
  await a('/h/h/expenses',e);let sent=pushes();assert.deepEqual(sent.map(p=>p.to),['b']);assert.doesNotMatch(JSON.stringify(sent),/Secret|50\.00|Demo/);assert.equal(sent[0].url,'/#open=payments&h=h');assert.equal(sent[0].badge,1);
  await b('/profile',{name:'B',notify_details:true});await a('/h/h/expenses',e);assert.match(pushes()[0].body,/Secret sofa.*50\.00 NOK/);
  await b('/profile',{name:'B',notify_expenses:false});await a('/h/h/expenses',e);assert.equal(pushes().length,0);
  await a('/h/h/shopping',{title:'Milk'});await a('/h/h/shopping',{title:'Bread'});assert.deepEqual(pushes().map(p=>p.to).sort(),['b','c']);
  const id=(await a('/h/h/chores',{title:'Bins',assignee:'a',due:day,repeat_days:7,rotation:['a','b']})).id;await a(`/h/h/chores/${id}/complete`,{});sent=pushes();assert.deepEqual(sent.map(p=>p.to),['b']);assert.match(sent[0].body,/Bins is yours next/);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM push_outbox WHERE payload LIKE '%@example%'").get().n,0);
});

test('queued event details stop on opt-out or departure, including retries',async t=>{
  const {a,b,db}=await setup(t);
  const queued=()=>db.prepare("SELECT payload FROM push_outbox WHERE subscription_id='s-b' AND status IN ('pending','processing')").all();
  await b('/profile',{name:'B',notify_details:true});
  await a('/h/h/rules',{title:'Demo rule'});
  assert.match(queued()[0].payload,/Demo rule/);
  await b('/profile',{name:'B',notify_details:false});
  assert.equal(queued().length,0);
  await a('/h/h/rules',{title:'Another rule'});
  await b('/profile',{name:'B',notify_house:false});
  assert.equal(queued().length,0);
  await a('/h/h/shopping',{title:'Apples'});
  assert.equal(queued().length,1);
  await b('/h/h/leave',{});
  assert.equal(queued().length,0);
  assert.ok(db.prepare("SELECT 1 FROM push_outbox WHERE subscription_id='s-c' AND status='pending'").get());
});
test('overdue chore preview agrees with the next scheduled occurrence',async t=>{
  const {a}=await setup(t);
  const {id}=await a('/h/h/chores',{title:'Bins',assignee:'a',due:addDays(today(),-20),repeat_days:7,rotation:['a','b']});
  const [preview]=(await a('/h/h')).chores[0].upcoming;
  await a('/h/h/chores/'+id+'/complete',{});
  const next=(await a('/h/h')).chores.find(c=>!c.done);
  assert.equal(preview.due,next.due);
  assert.equal(preview.user_id,next.assignee);
});
test('a fund edit only collects its own dues',async t=>{
  const {a,z,db}=await setup(t);
  const {id}=await z('/h/x/funds',{name:'Other plan',contributions:true,interval_unit:'week',interval_count:1,next_due:addDays(today(),7),participants:[{user_id:'z',amount:'10'}]});
  db.prepare('UPDATE funds SET next_due=? WHERE id=?').run(today(),id);
  await a('/h/h/funds',{name:'New fund'});
  assert.equal(db.prepare('SELECT count(*) AS n FROM fund_dues WHERE fund_id=?').get(id).n,0);
  collectContributions(db);
  assert.equal(db.prepare('SELECT count(*) AS n FROM fund_dues WHERE fund_id=?').get(id).n,1);
});
test('reversing a former resident’s payment never reopens a due for a nonmember',async t=>{
  const {a,b}=await setup(t);
  const {id}=await a('/h/h/funds',{name:'Shared',contributions:true,interval_unit:'week',interval_count:1,next_due:today(),participants:[{user_id:'b',amount:'10'}]});
  const fund=async()=>(await a('/h/h')).funds[0];
  const due=(await fund()).dues[0];
  await a('/h/h/dues/'+due.id+'/confirm',{});
  const entry=(await fund()).entries[0];
  await a('/h/h/funds/'+id+'/edit',{name:'Shared',contributions:false});
  await b('/h/h/leave',{});
  await a('/h/h/funds/'+id+'/reverse',{id:entry.id},400);
  assert.equal((await fund()).dues[0].status,'confirmed');
});
test('a failed in-flight push cannot restore data after cancellation',async t=>{
  const {deliverPushOne}=await import('../backend/push.mjs');
  const {a,b,db}=await setup(t);
  await b('/profile',{name:'B',notify_details:true});
  await a('/h/h/expenses',{title:'Demo',category:'Other',payer:'a',kind:'purchase',due:today(),amount:'40',method:'equal',participants:[{user_id:'a'},{user_id:'b'}]});
  let called=false;
  await deliverPushOne(db,{origin,fetchImpl:async()=>{
    await b('/profile',{name:'B',notify_details:false});
    called=true;
    return {ok:false,status:503};
  }});
  assert.ok(called);
  const row=db.prepare("SELECT * FROM push_outbox WHERE subscription_id='s-b'").get();
  assert.equal(row.status,'failed');
  assert.equal(row.payload,'');
});

test('pending invitations follow verified accounts across tabs and cannot be replayed or stolen',async t=>{
  const {db,a,b,c,z}=await setup(t);
  const invite=()=>a('/h/h/invite',{email:'z@example.test'});
  const pending=async client=>(await client('/me')).invitations;
  db.exec("DELETE FROM members WHERE user_id='z'; UPDATE users SET verified=0 WHERE id='z'");
  await invite();
  assert.deepEqual(await pending(z),[]);
  db.exec("UPDATE users SET verified=1 WHERE id='z'");
  const [first]=await pending(z);
  assert.deepEqual(Object.keys(first).sort(),['id','name']);
  assert.equal(first.name,'Demo house');
  assert.deepEqual(await pending(b),[]);
  await c('/invitations/accept',{invitationId:first.id},400);
  await invite();
  await z('/invitations/accept',{invitationId:first.id},400);
  db.exec("UPDATE tokens SET expires=1 WHERE kind='invite'");
  assert.deepEqual(await pending(z),[]);
  await invite();
  const [revoked]=await pending(z);
  await a('/h/h/revoke',{id:(await a('/h/h')).invitations[0].id});
  await z('/invitations/accept',{invitationId:revoked.id},400);
  await invite();
  const [{id:invitationId}]=await pending(z);
  await z('/invitations/accept',{invitationId});
  assert.deepEqual(await pending(z),[]);
  assert.equal((await z('/me')).households[0].role,'member');
  await z('/invitations/accept',{invitationId},400);
});

test('manual or automatic pictures stay with a chore series and deletion is scoped',async t=>{
  const {db,a,b,c,z}=await setup(t);
  const task={title:'Dishes',assignee:'b',due:today(),repeat_days:7,rotation:['b','c'],picture:'plant'};
  const {id}=await b('/h/h/chores',task);
  const path='/h/h/chores/'+id;
  assert.equal((await c('/h/h')).chores[0].picture,'plant');
  await c(path+'/picture',{picture:'milk'},403);
  await z('/h/x/chores/'+id+'/delete',{scope:'series'},404);
  await c(path+'/delete',{scope:'series'},403);
  await b(path+'/delete',{scope:'single'},409);
  await b(path+'/complete',{});
  const next=(await a('/h/h')).chores.find(x=>!x.done);
  assert.equal(next.picture,'plant');
  await b(path+'/delete',{scope:'series'},409);
  await b('/h/h/chores/'+next.id+'/picture',{picture:'auto'});
  assert.equal((await c('/h/h')).chores[0].picture,undefined);
  await b('/h/h/chores/'+next.id+'/delete',{scope:'series'});
  assert.deepEqual((await a('/h/h')).chores.map(x=>x.id),[id]);
  await a(path+'/delete',{scope:'completed'});
  await a(path+'/delete',{scope:'completed'},404);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM removed_chores').get().n,2);
  assert.equal((await a('/h/h')).chores.length,0);
  await b('/h/h/chores',{...task,picture:'invalid'},400);
  assert.equal((await a('/h/h')).chores.length,0);
});
test('expense pictures can change without changing the ledger and carry over to monthly bills',async t=>{
  const {db,a,b,c,z}=await setup(t);
  const expense={amount:'5.55',payer:'b',title:'Power',participants:[{user_id:'a'}],method:'equal',due:today(),monthly:true,kind:'bill',picture:'bulb'};
  const {id}=await b('/h/h/expenses',expense);
  const path='/h/h/expenses/'+id+'/picture';
  await c(path,{picture:'house'},403);
  await z('/h/x/expenses/'+id+'/picture',{picture:'house'},404);
  await b(path,{picture:'constructor'},400);
  db.prepare('UPDATE bills SET next_due=?').run(addDays(today(),-1));
  schedule(db,origin);
  const rows=async()=> (await a('/h/h')).expenses;
  assert.deepEqual((await rows()).map(e=>e.picture),['bulb','bulb']);
  await a(path,{picture:'coffee'});
  assert.deepEqual((await rows()).map(e=>[e.picture,e.amount]),[['coffee',555],['coffee',555]]);
  await b(path,{picture:'auto'});
  assert.ok((await rows()).every(e=>!e.picture));
});
test('member audit redaction, resend, revoke, expiry and cancellation',async t=>{
  const {a,b,db}=await setup(t);
  const email='new@example.test';
  db.prepare("INSERT INTO audit(household_id,actor,action,record_id,created) VALUES('h','a','invitation.sent',?,1)").run(email);
  for(let i=0;i<2;i++)await a('/h/h/invite',{email});
  for(const path of ['/h/h','/h/h/export'])assert.ok(!JSON.stringify(await b(path)).includes(email));
  const pending=()=>db.prepare("SELECT count(*) n FROM mail WHERE status='pending'").get().n;
  assert.equal(pending(),1);
  await a('/h/h/revoke',{id:(await a('/h/h')).invitations[0].id});
  assert.equal(pending(),0);
  assert.equal((await a('/h/h')).inviteHistory[0].state,'revoked');
  await a('/h/h/invite',{email});
  db.exec("UPDATE invite_status SET expires=1;UPDATE tokens SET expires=1");
  assert.equal((await a('/h/h')).inviteHistory[0].state,'expired');
  const {deliverOne}=await import('../backend/worker.mjs');
  let calls=0;
  await deliverOne(db,{apiKey:'fake',from:'fake',fetchImpl:async()=>{calls++}});
  assert.equal(calls,0);
});
test('mail retry cannot revive an opted-out reminder',async t=>{
  const {db,b}=await setup(t);
  const {enqueue}=await import('../backend/domain.mjs'),{deliverOne}=await import('../backend/worker.mjs');
  enqueue(db,{key:'reminder:b:demo',to:'b@example.test',subject:'demo',body:'demo'});
  await deliverOne(db,{apiKey:'fake',from:'test',fetchImpl:async()=>{await b('/profile',{name:'B',reminders:false});throw Error('simulated');}});
  assert.deepEqual({...db.prepare('SELECT status,body FROM mail').get()},{status:'failed',body:''});
});
test('retry-safe entries, filtered ledger, export dates and due-only settlement',async t=>{
  const {a,b,z}=await setup(t);
  const requestId='one-request-100',e={title:'Tea',amount:'12.25',payer:'a',kind:'purchase',participants:[{user_id:'b'}],method:'equal',due:today(),requestId};
  const first=await a('/h/h/expenses',e);
  assert.deepEqual(await a('/h/h/expenses',e),first);
  await a('/h/h/expenses',{...e,amount:'12'},409);
  await a('/h/h/expenses',{...e,requestId:'other-request',due:addDays(today(),1)});
  await b('/h/h/pay',{user_id:'a',dueOnly:true,amount:'12.25',items:['stale']},409);
  await b('/h/h/pay',{user_id:'a',dueOnly:true,amount:'12.25',items:[first.id+':1225']});
  const selected=await b('/h/h/export?to='+today());
  assert.equal(selected.expenses.length,1);assert.equal(selected.expenses[0].settlements.length,1);
  const f=await a('/h/h/funds',{name:'House'});
  const entry={requestId:'fund-request-1',party:'Alex',direction:'in',amount:'3.01',date:today()};
  const base='/h/h/funds/'+f.id;
  await a(base+'/entry',entry);await a(base+'/entry',entry);
  assert.equal((await b(base+'/history')).incoming,301);
  assert.equal((await b(base+'/history?direction=out')).entries.length,0);
  await z('/h/x/funds/'+f.id+'/history',undefined,404);
});
test('completed history pages never hide older open obligations',async t=>{
  const {a,b}=await setup(t);
  for(let i=0;i<36;i++)await a('/h/h/expenses',{title:String(i),amount:'1',kind:'purchase',due:today(),payer:'a',method:'equal',participants:[{user_id:i===0?'b':'a'}]});
  const first=await b('/h/h?compact=1'),second=await b('/h/h/history?offset='+first.more);
  assert.equal(first.expenses.length,31);assert.equal(first.expenses[0].title,'0');
  assert.equal(new Set([...first.expenses,...second.expenses].map(x=>x.id)).size,36);
});
test('shopping check merges with edits, clear undo is account-scoped, departure clears swap',async t=>{
  const {a,b,c}=await setup(t);
  const {id}=await a('/h/h/shopping',{title:'Milk',quantity:'1'}),path='/h/h/shopping/'+id;
  await b(path,{title:'Oat milk',quantity:'2',previous:{title:'Milk',quantity:'1'}});
  await a(path,{toggle:true,checked:true});
  const {undo}=await b('/h/h/shopping/clear',{});
  await c('/h/h/shopping/undo',{undo},409);
  await b('/h/h/shopping/undo',{undo});
  const list=await b('/h/h');
  assert.equal(list.shopping[0].quantity,'2');assert.equal(list.recent[0].title,'Oat milk');
  const task=await a('/h/h/chores',{title:'Coffee',due:today(),assignee:'a'});
  await a('/h/h/chores/'+task.id+'/swap',{user_id:'c'});
  await c('/h/h/leave',{});
  assert.equal((await b('/h/h')).chores[0].swap_to,null);
});
test('reminders target one home or the multi-home overview',async t=>{
  const {a,db}=await setup(t);
  const {scheduleReminders}=await import('../backend/reminders.mjs');
  db.exec("UPDATE users SET chore_reminder_time='00:00';INSERT INTO members VALUES('x','a','member')");
  const url=()=>JSON.parse(db.prepare("SELECT payload FROM push_outbox WHERE event_key LIKE 'reminder:a:%'").get().payload).url;
  for(const h of ['h','x']){
    db.exec('DELETE FROM push_outbox');
    await a('/h/'+h+'/chores',{title:'Example',due:today(),assignee:'a'});
    scheduleReminders(db,origin);
    assert.equal(url(),h==='h'?'/#open=chores&h=h':'/#open=overview');
  }
});

test('paying part of a total covers the oldest due expense first and leaves the rest open',async t=>{
  const {a,b}=await setup(t);const e={category:'Other',payer:'a',kind:'purchase',method:'equal',participants:[{user_id:'a'},{user_id:'b'}]};
  await a('/h/h/expenses',{...e,title:'Later',amount:'100',due:addDays(today(),5)});await a('/h/h/expenses',{...e,title:'Sooner',amount:'50',due:today()});
  await b('/h/h/pay',{user_id:'a',amount:'40',total:'80'},409);await b('/h/h/pay',{user_id:'a',amount:'75.01',total:'75'},400);await b('/h/h/pay',{user_id:'a',amount:'0',total:'75'},400);
  await b('/h/h/pay',{user_id:'a',amount:'40,50',total:'75'});
  const sent=async()=>Object.fromEntries((await a('/h/h')).expenses.map(x=>[x.title,x.settlements.map(s=>s.amount)]));
  assert.deepEqual(await sent(),{Later:[1550],Sooner:[2500]});
  await b('/h/h/pay',{user_id:'a',amount:'40.50',total:'75'},409);await b('/h/h/pay',{user_id:'a',amount:'10',total:'34.50'});
  assert.deepEqual(await sent(),{Later:[1550,1000],Sooner:[2500]});
});
test('Vipps numbers are validated, kept by older clients and visible only inside the household',async t=>{
  const {a,b,z}=await setup(t);await b('/profile',{name:'B',vipps:'+47 912 34 567'});
  for(const vipps of ['12345678','9123456','+46 912 34 567','<b>91234567'])await b('/profile',{name:'B',vipps},400);
  await b('/profile',{name:'B'});assert.equal((await b('/me')).user.vipps,'91234567');
  assert.equal((await a('/h/h')).members.find(m=>m.id==='b').vipps,'91234567');
  await b('/profile',{name:'New name',vipps:''});const cleared=(await b('/me')).user;assert.equal(cleared.vipps,null);assert.equal(cleared.name,'New name');await b('/profile',{name:'B',vipps:'91234567'});
  assert.doesNotMatch(JSON.stringify([await z('/h/x'),await z('/me'),await a('/h/h/export')]),/91234567/);
});

test('only the assignee can complete, including when an owner requests cover',async t=>{
  const {a,b}=await setup(t);
  const {id}=await a('/h/h/chores',{title:'Kitchen',assignee:'b',due:today(),repeat_days:7,rotation:['b','a','c']});
  const path='/h/h/chores/'+id;
  await a(path+'/complete',{},403);
  await b(path+'/swap',{user_id:'a',exchange:''});
  await a(path+'/complete',{},403);
  const read=async()=> (await a('/h/h')).chores.find(x=>x.id===id);
  const request_id=(await read()).swap_id;
  await a(path+'/accept',{request_id});
  assert.equal((await read()).upcoming[0].user_id,'c');
  assert.equal((await read()).owed,'{}');
  await b(path+'/complete',{},403);
  await a(path+'/complete',{});
  assert.equal((await b('/h/h')).chores.find(x=>!x.done).assignee,'c');
});
test('a trade is atomic, requires the exact request and keeps the two due dates',async t=>{
  const {a,b,c,z}=await setup(t);
  const add=async(assignee,due=today())=>(await a('/h/h/chores',{title:assignee,assignee,due})).id;
  const x=await add('a'),y=await add('b',addDays(today(),1)),w=await add('c');
  const path='/h/h/chores/'+x;
  const task=async id=>(await a('/h/h')).chores.find(r=>r.id===id);
  const outside=(await z('/h/x/chores',{title:'Elsewhere',assignee:'z',due:today()})).id;
  await a(path+'/swap',{user_id:'b',exchange:outside},404);
  await a(path+'/swap',{user_id:'b',exchange:w},409);
  const offer={user_id:'b',exchange:y};
  await a(path+'/swap',offer);
  const old={request_id:(await task(x)).swap_id};
  await b(path+'/decline',old);
  await a(path+'/swap',offer);
  await b(path+'/accept',old,409);
  await b(path+'/accept',{},409);
  const current={request_id:(await task(x)).swap_id};
  await c(path+'/accept',current,403);
  assert.equal((await task(x)).assignee,'a');
  assert.equal((await task(y)).assignee,'b');
  await b(path+'/accept',current);
  assert.equal((await task(x)).assignee,'b');
  assert.equal((await task(y)).assignee,'a');
  assert.equal((await task(y)).due,addDays(today(),1));
  assert.equal((await task(x)).swap_for,null);
  await b(path+'/accept',current,403);
});
test('cancel and changes to the requested chore invalidate offers',async t=>{
  const {a,b}=await setup(t);
  const create=async assignee=>(await a('/h/h/chores',{title:assignee,assignee,due:today()})).id;
  const id=await create('a'),path='/h/h/chores/'+id;
  const read=async()=> (await a('/h/h')).chores.find(x=>x.id===id);
  for(const action of ['cancel','complete','delete','edit','reassign']){
    const exchange=await create('b');
    await a(path+'/swap',{user_id:'b',exchange});
    const request_id=(await read()).swap_id;
    if(action==='cancel')await a(path+'/cancel',{request_id});
    else await (action==='complete'?b:a)('/h/h/chores/'+exchange+'/'+action,{scope:'single',user_id:'c',title:'Changed',assignee:'b',due:today()});
    const x=await read();
    assert.deepEqual([x.swap_to,x.swap_for,x.swap_id],[null,null,null]);
    await b(path+'/accept',{request_id},403);
  }
});
test('one-time cover on a fixed recurring assignment returns to its regular owner',async t=>{
  const {a,b}=await setup(t);
  const {id}=await a('/h/h/chores',{title:'Plants',assignee:'a',due:today(),repeat_days:7});
  const path='/h/h/chores/'+id;
  await a(path+'/swap',{user_id:'b',exchange:''});
  await b(path+'/accept',{request_id:(await b('/h/h')).chores[0].swap_id});
  await b(path+'/complete',{});
  assert.equal((await a('/h/h')).chores.find(x=>!x.done).assignee,'a');
});
test('a repeated request adds a shopping item or chore only once',async t=>{
  const {db,a,b}=await setup(t),key='retry-after-lost-answer';
  const item={title:'Milk',quantity:'',requestId:key},first=await a('/h/h/shopping',item);
  assert.deepEqual(await a('/h/h/shopping',item),first);
  await a('/h/h/shopping',{...item,title:'Bread'},409);
  await b('/h/h/shopping',item);await a('/h/h/shopping',{title:'Milk',quantity:''});
  assert.equal(db.prepare('SELECT count(*) AS n FROM shopping').get().n,3);
  const chore={title:'Sweep',assignee:'a',due:today(),repeat_days:'0',rotation:[],requestId:'chore-'+key};
  assert.deepEqual(await a('/h/h/chores',chore),await a('/h/h/chores',chore));
  assert.equal(db.prepare('SELECT count(*) AS n FROM chores').get().n,1);
});
test('undoing a completed chore removes the turn it created, but never someone else’s changes',async t=>{
  const {db,a,b,c,pushes}=await setup(t),day=today();
  const make=title=>a('/h/h/chores',{title,assignee:'a',due:day,repeat_days:'7',rotation:['a','b','c']}).then(x=>x.id);
  const state=async()=>(await a('/h/h')).chores,before=async id=>JSON.stringify({...db.prepare('SELECT * FROM chores WHERE id=?').get(id)});
  const id=await make('Floors'),original=await before(id);pushes();
  await a(`/h/h/chores/${id}/complete`,{});assert.equal((await state()).length,2);assert.equal((await state()).find(x=>x.done).canUndo,true);
  assert.equal((await b('/h/h')).chores.find(x=>x.done).canUndo,false);
  await b(`/h/h/chores/${id}/undo`,{},403);
  await a(`/h/h/chores/${id}/undo`,{});await a(`/h/h/chores/${id}/undo`,{}); // A double tap is harmless.
  assert.equal(await before(id),original);assert.equal((await state()).length,1);
  assert.deepEqual(db.prepare("SELECT status FROM push_outbox").all().map(x=>x.status),['failed']); // B is not told about a turn that is gone.
  db.prepare('DELETE FROM push_outbox').run();
  await a(`/h/h/chores/${id}/complete`,{});db.prepare("UPDATE push_outbox SET status='sent',payload=''").run();
  await a(`/h/h/chores/${id}/undo`,{});
  const told=db.prepare("SELECT payload FROM push_outbox WHERE status='pending'").all().map(x=>JSON.parse(x.payload).body);
  assert.equal(told.length,1);assert.match(told[0],/reopened/);
  // Once the next turn has been used or changed, the completion stands.
  await a(`/h/h/chores/${id}/complete`,{});const next=(await state()).find(x=>!x.done);await b(`/h/h/chores/${next.id}/complete`,{});
  await a(`/h/h/chores/${id}/undo`,{},409);assert.equal((await state()).find(x=>x.id===id).canUndo,false);
  const other=await make('Bins');await a(`/h/h/chores/${other}/complete`,{});
  await a(`/h/h/chores/${(await state()).find(x=>!x.done&&x.title==='Bins').id}/reassign`,{user_id:'c'});await a(`/h/h/chores/${other}/undo`,{},409);
  const once=(await a('/h/h/chores',{title:'Lamp',assignee:'a',due:day,repeat_days:'0',rotation:[]})).id;
  await a(`/h/h/chores/${once}/complete`,{});db.prepare('UPDATE chores SET completed_at=? WHERE id=?').run(now()-8*86400000,once);await a(`/h/h/chores/${once}/undo`,{},409);
  await c('/x/h',undefined,404);
});
test('one transfer for several expenses is confirmed, rejected or withdrawn as a whole',async t=>{
  const {db,a,b,c,pushes}=await setup(t),day=today();
  const add=title=>a('/h/h/expenses',{title,amount:'100',payer:'a',kind:'purchase',method:'equal',participants:[{user_id:'a',value:'0'},{user_id:'b',value:'0'}],due:day});
  await add('Sofa');await add('Food');
  const sent=async()=>(await a('/h/h')).expenses.flatMap(e=>e.settlements).filter(s=>s.status==='sent');
  const pay={user_id:'a',amount:'100',total:'100',requestId:'pay-after-lost-answer'};
  await b('/h/h/pay',pay);await b('/h/h/pay',pay);
  let rows=await sent();assert.equal(rows.length,2);assert.equal(new Set(rows.map(s=>s.batch)).size,1);
  let path='/h/h/payments/'+rows[0].batch;pushes();
  await a(path+'/withdraw',{total:'100'},403);await b(path+'/confirm',{total:'100'},403);await c(path+'/withdraw',{total:'100'},403);await a(path+'/confirm',{total:'50'},409);
  await b(path+'/withdraw',{total:'100'});await b(path+'/withdraw',{total:'100'});await a(path+'/confirm',{total:'100'},409);
  assert.deepEqual((await b('/h/h')).expenses.flatMap(e=>e.settlements).map(s=>s.status),['withdrawn','withdrawn']);
  await b('/h/h/pay',{user_id:'a',amount:'100',total:'100'});rows=await sent();path='/h/h/payments/'+rows[0].batch;pushes();
  await a(path+'/confirm',{total:'100'});await a(path+'/confirm',{total:'100'});await b(path+'/withdraw',{total:'100'},409);
  const told=pushes();assert.deepEqual(told.map(p=>p.to),['b']); // One message, not one per expense.
  assert.deepEqual((await a('/h/h')).expenses.flatMap(e=>e.settlements).filter(s=>s.status==='confirmed').map(s=>s.amount),[5000,5000]);
  assert.equal(db.prepare("SELECT count(*) AS n FROM audit WHERE action='settlement.withdraw'").get().n,2);
  // Repayments saved before batches existed stand on their own.
  const id=(await add('Lamp')).id;db.prepare("INSERT INTO settlements VALUES('old',?,'b',5000,'sent',?,NULL)").run(id,now());
  await a('/h/h/payments/old/reject',{total:'50'});assert.equal(db.prepare("SELECT status FROM settlements WHERE id='old'").get().status,'rejected');
});
test('recurring bills can be corrected without touching bills already added',async t=>{
  const {db,a,b,c}=await setup(t),day=today(),people=['a','b'].map(user_id=>({user_id,value:'0'}));
  await b('/h/h/expenses',{title:'Power',amount:'300',payer:'b',kind:'bill',method:'equal',participants:people,due:day,monthly:true,category:'Electricity'});
  const bill=async()=>(await b('/h/h')).bills[0],previous=x=>({...x,shares:JSON.stringify(x.shares)});
  const first=await bill();assert.equal(first.amount,30000);assert.equal(first.canEdit,true);assert.equal((await c('/h/h')).bills[0].canEdit,false);
  const path=`/h/h/bills/${first.id}/edit`,change={title:'Power',amount:'450,50',payer:'b',method:'equal',participants:people,due:addDays(day,10),category:'Electricity',note:'',previous:previous(first),requestId:'edit-power-bill-1'};
  await c(path,change,403);await b(path,{...change,due:day},400);
  await b(path,change);await b(path,change);await a(path,{...change,requestId:undefined},409); // Someone else’s edit is not overwritten.
  const saved=await bill();assert.equal(saved.amount,45050);assert.equal(saved.next_due,addDays(day,10));assert.equal(saved.shares.reduce((n,s)=>n+s.amount,0),45050);
  assert.equal((await b('/h/h')).expenses[0].amount,30000);
  db.prepare('UPDATE bills SET next_due=?').run(day.slice(0,8)+'01'<day?addDays(day,-1):addDays(day,-1));schedule(db,origin);
  assert.deepEqual((await b('/h/h')).expenses.map(e=>e.amount).sort(),[30000,45050]);
  await a('/h/h/bills/stop',{id:first.id});await b(path,{...change,requestId:undefined,previous:previous(await bill())},409);
});
