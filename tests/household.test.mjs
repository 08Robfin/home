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
test('Vipps numbers are validated, kept by older clients and visible only inside the household',async t=>{
  const {a,b,z}=await setup(t);await b('/profile',{name:'B',vipps:'+47 912 34 567'});
  for(const vipps of ['','12345678','9123456','+46 912 34 567','<b>91234567'])await b('/profile',{name:'B',vipps},400);
  await b('/profile',{name:'B'});assert.equal((await b('/me')).user.vipps,'91234567');
  assert.equal((await a('/h/h')).members.find(m=>m.id==='b').vipps,'91234567');
  assert.doesNotMatch(JSON.stringify([await z('/h/x'),await z('/me'),await a('/h/h/export')]),/91234567/);
});
