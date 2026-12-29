import test from 'node:test';
import assert from 'node:assert/strict';
import {openDb} from '../backend/db.mjs';
import {createApp} from '../backend/server.mjs';
import {deliverOne} from '../backend/worker.mjs';
import {enqueue,hash,now,passwordHash} from '../backend/domain.mjs';

const origin='http://localhost:3000',old='synthetic old password',fresh='synthetic new password';
const jpeg=(size=600)=>Buffer.concat([Buffer.from([255,216,255,224]),Buffer.alloc(size-4,7)]).toString('base64');
// a and b share household h, z is alone in x. a is signed in on two devices.
async function setup(t) {
  const db=openDb(':memory:'),{server}=createApp({db,origin});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close();db.close();});
  const client=session=>async(path,body,expected=200,method=body===undefined?'GET':'POST')=>{const r=await fetch(`http://127.0.0.1:${server.address().port}/api${path}`,{method,headers:{Origin:origin,'X-Home-Request':'1','Content-Type':'application/json',Cookie:'home_session='+session},body:body===undefined?undefined:JSON.stringify(body)});const value=r.headers.get('content-type').startsWith('application/json')?await r.json():{type:r.headers.get('content-type'),cache:r.headers.get('cache-control'),data:Buffer.from(await r.arrayBuffer()).toString('base64')};assert.equal(r.status,expected,path+' '+JSON.stringify(value));return value;};
  const password=await passwordHash(old);
  db.prepare("INSERT INTO households VALUES('h','Demo house',1),('x','Other house',2)").run();
  for(const [uid,h,role] of [['a','h','owner'],['b','h','member'],['z','x','owner']]) {
    db.prepare('INSERT INTO users(id,email,name,password,verified,created) VALUES(?,?,?,?,1,?)').run(uid,uid+'@example.test',uid.toUpperCase(),password,now());
    db.prepare('INSERT INTO members VALUES(?,?,?)').run(h,uid,role);
  }
  for(const [session,uid] of [['a','a'],['a2','a'],['b','b'],['z','z']])db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(session),uid,now()+1e8);
  const mails=to=>db.prepare('SELECT subject,body,event_key,status FROM mail WHERE recipient=? ORDER BY rowid').all(to);
  const link=(to,kind)=>mails(to).filter(m=>m.event_key.startsWith(kind+':')).at(-1).body.match(new RegExp('/#'+kind+'=([\\w-]{43})'))[1];
  return {db,client,mails,link,a:client('a'),a2:client('a2'),b:client('b'),z:client('z'),guest:client('none')};
}

test('changing the password needs the current one and signs out everything else',async t=>{
  const {db,a,a2,b,guest,mails,link}=await setup(t);
  for(const [id,uid] of [['this','a'],['other','a'],['mate','b']])db.prepare('INSERT INTO push_subscriptions VALUES(?,?,?,?,?,?)').run(id,uid,'https://web.push.apple.com/'+id,'key','auth',now());
  await guest('/password',{password:old,new_password:fresh},401);
  await a('/password',{password:'not the password',new_password:fresh},400);await a('/password',{new_password:fresh},400);await a('/password',{password:old,new_password:'too short'},400);
  await a2('/me');assert.equal(mails('a@example.test').length,0);
  await guest('/auth/forgot',{email:'a@example.test'});await a('/email',{email:'new@example.test',password:old});
  await a('/password',{password:old,new_password:fresh,endpoint:'https://web.push.apple.com/this'});
  await a('/me');await a2('/me',undefined,401);await b('/me');
  assert.deepEqual(db.prepare('SELECT id FROM push_subscriptions ORDER BY id').all().map(s=>s.id),['mate','this']);
  await guest('/auth/login',{email:'a@example.test',password:old},401);await guest('/auth/login',{email:'a@example.test',password:fresh});
  await guest('/auth/reset',{token:link('a@example.test','reset'),password:'another synthetic password'},400);await guest('/auth/email',{token:link('new@example.test','email')},400);
  assert.equal(mails('a@example.test').at(-1).subject,'Your Home. password was changed');
});

test('password guesses are limited across both forms',async t=>{
  const {a}=await setup(t);
  for(let i=0;i<5;i++){await a('/password',{password:'wrong',new_password:fresh},400);await a('/email',{email:'new@example.test',password:'wrong'},400);}
  await a('/password',{password:old,new_password:fresh},429);await a('/email',{email:'new@example.test',password:old},429);
});

test('the email changes only when the link in the new inbox is opened',async t=>{
  const {db,a,guest,mails,link}=await setup(t);
  await guest('/email',{email:'new@example.test',password:old},401);await a('/email',{email:'new@example.test',password:'wrong'},400);await a('/email',{email:'A@example.test',password:old},400);await a('/email',{email:'nonsense',password:old},400);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM mail').get().n,0);
  await a('/email',{email:'First@example.test',password:old});const first=link('first@example.test','email');
  await a('/email',{email:'new@example.test',password:old});const raw=link('new@example.test','email');
  assert.equal((await a('/me')).user.email,'a@example.test');assert.match(mails('a@example.test').at(-1).body,/new@example\.test/);
  assert.ok(!db.prepare('SELECT hash FROM tokens').all().some(row=>row.hash.includes(raw)));
  await guest('/auth/verify',{token:raw},400);await guest('/auth/email',{token:first},400); // Only the latest request counts.
  await guest('/auth/forgot',{email:'a@example.test'});enqueue(db,{key:'reminder:a:chores',to:'a@example.test',subject:'Reminder',body:'Synthetic'});
  await guest('/auth/email',{token:raw});await guest('/auth/email',{token:raw},400);
  assert.equal((await a('/me')).user.email,'new@example.test');
  await guest('/auth/login',{email:'a@example.test',password:old},401);await guest('/auth/login',{email:'new@example.test',password:old});
  await guest('/auth/reset',{token:link('a@example.test','reset'),password:fresh},400);assert.equal(mails('a@example.test').at(-1).status,'failed');
});

test('an address in use is neither revealed nor taken over',async t=>{
  const {db,a,b,guest,mails,link}=await setup(t);
  const free=await a('/email',{email:'q@example.test',password:old}),taken=await a('/email',{email:'z@example.test',password:old});
  assert.equal(taken.message.replace('z@','q@'),free.message);assert.equal(mails('z@example.test').length,0);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM tokens').get().n,0);
  await a('/email',{email:'q@example.test',password:old});db.prepare("UPDATE users SET email='q@example.test' WHERE id='b'").run();
  await guest('/auth/email',{token:link('q@example.test','email')},400);assert.equal((await a('/me')).user.email,'a@example.test');assert.equal((await b('/me')).user.email,'q@example.test');
});

test('a password reset stops an email change that is waiting',async t=>{
  const {a,guest,link}=await setup(t);
  await a('/email',{email:'new@example.test',password:old});await guest('/auth/forgot',{email:'a@example.test'});
  await guest('/auth/reset',{token:link('a@example.test','reset'),password:fresh});await guest('/auth/email',{token:link('new@example.test','email')},400);
});

test('the new address gets a working button',async t=>{
  const {db,a,link}=await setup(t);await a('/email',{email:'new@example.test',password:old});
  const sent=[],own=`${origin.replace('http:','https:')}/#email=${link('new@example.test','email')}`;db.prepare("UPDATE mail SET body=replace(body,'http://','https://')").run();
  while(await deliverOne(db,{apiKey:'fake',from:'test@example.test',origin:'https://localhost:3000',fetchImpl:async(url,options)=>{sent.push(JSON.parse(options.body));return {ok:true,status:200,json:async()=>({id:'fake'})};}}));
  const message=sent.find(m=>m.to[0]==='new@example.test');assert.ok(message.html.includes('href="'+own+'"'));assert.ok(message.html.includes('Confirm email'));
});

test('pictures are visible to housemates only and can be replaced and removed',async t=>{
  const {db,a,b,z,guest}=await setup(t),picture=async call=>(await call('/h/h')).members.find(m=>m.id==='a').picture;
  await guest('/picture',{data:jpeg()},401);
  for(const data of [undefined,'',5,Buffer.from('<svg onload=alert(1)>').toString('base64'),Buffer.from([137,80,78,71]).toString('base64'),jpeg(110000)])await a('/picture',{data},400);
  assert.equal(await picture(b),null);await b('/h/h/members/a/picture',undefined,404);
  await a('/picture',{data:jpeg()});const version=await picture(b);assert.ok(version);
  const seen=await b('/h/h/members/a/picture');assert.deepEqual(seen,{type:'image/jpeg',cache:'no-store',data:jpeg()});
  await z('/h/h/members/a/picture',undefined,404);await z('/h/x/members/a/picture',undefined,404);await guest('/h/h/members/a/picture',undefined,401);
  assert.ok(!JSON.stringify(await a('/h/h/export')).includes(jpeg().slice(0,40)));
  await new Promise(r=>setTimeout(r,2));await a('/picture',{data:jpeg(700)});assert.notEqual(await picture(b),version);assert.equal((await b('/h/h/members/a/picture')).data,jpeg(700));
  await b('/picture',{},200,'DELETE');assert.ok(await picture(b));await a('/picture',{},200,'DELETE');assert.equal(await picture(b),null);
  await b('/picture',{data:jpeg()});db.prepare("DELETE FROM members WHERE user_id='b'").run();await a('/h/h/members/b/picture',undefined,404);
});
