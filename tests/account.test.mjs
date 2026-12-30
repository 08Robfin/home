import test from 'node:test';
import assert from 'node:assert/strict';
import {openDb} from '../backend/db.mjs';
import {createApp} from '../backend/server.mjs';
import {hash,now,passwordHash} from '../backend/domain.mjs';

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
  await guest('/auth/forgot',{email:'a@example.test'});
  await a('/password',{password:old,new_password:fresh,endpoint:'https://web.push.apple.com/this'});
  await a('/me');await a2('/me',undefined,401);await b('/me');
  assert.deepEqual(db.prepare('SELECT id FROM push_subscriptions ORDER BY id').all().map(s=>s.id),['mate','this']);
  await guest('/auth/login',{email:'a@example.test',password:old},401);await guest('/auth/login',{email:'a@example.test',password:fresh});
  await guest('/auth/reset',{token:link('a@example.test','reset'),password:'another synthetic password'},400);
  assert.equal(mails('a@example.test').at(-1).subject,'Your Home. password was changed');
});

test('password guesses are limited across both forms',async t=>{
  const {a}=await setup(t);
  for(let i=0;i<5;i++){await a('/password',{password:'wrong',new_password:fresh},400);await a('/email',{email:'new@example.test',password:'wrong'},400);}
  await a('/password',{password:old,new_password:fresh},429);await a('/email',{email:'new@example.test',password:old},429);
});

test('current password changes login immediately, drops old reset links and other sessions',async t=>{
 const {a,a2,guest,link,mails}=await setup(t);
 await guest('/auth/forgot',{email:'a@example.test'});
 const expired=link('a@example.test','reset');
 await a('/email',{email:'new@example.test',password:'wrong'},400);
 await a('/email',{email:'new@example.test',password:old});
 assert.equal((await a('/me')).user.email,'new@example.test');
 assert.equal(mails('new@example.test').length,0);
 await a2('/me',undefined,401);
 await guest('/auth/reset',{token:expired,password:fresh},400);
 await guest('/auth/login',{email:'new@example.test',password:old});
 await guest('/auth/login',{email:'a@example.test',password:old},401);
});
test('cannot take an existing address or see invitations by changing email',async t=>{
 const {a,z,link,guest}=await setup(t);
 await a('/email',{email:'z@example.test',password:old},400);
 await z('/h/x/invite',{email:'new@example.test'});
 await a('/email',{email:'new@example.test',password:old});
 assert.equal((await a('/me')).invitations.length,0);
 await guest('/auth/resend',{email:'new@example.test'});
 await guest('/auth/verify',{token:link('new@example.test','verify')});
 assert.equal((await a('/me')).invitations.length,1);
});
test('forgot password needs a single-use link to the new inbox',async t=>{
 const {a,guest,link}=await setup(t);
 await a('/email',{email:'new@example.test',password:old});
 await guest('/auth/forgot',{email:'new@example.test'});
 const token=link('new@example.test','reset');
 await guest('/auth/reset',{password:fresh},400);
 await guest('/auth/reset',{token,password:fresh});
 await a('/me',undefined,401);
 await guest('/auth/reset',{token,password:old},400);
 await guest('/auth/login',{email:'new@example.test',password:fresh});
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

test('language belongs to the account and localizes recovery links',async t=>{
  const {a,a2,b,guest,mails,link}=await setup(t);
  await guest('/language',{language:'se'},401);
  await a('/language',{language:'xx'},400);
  for(const language of ['nb','nn','se']){
    await a('/language',{language});
    assert.equal((await a2('/me')).user.language,language);
    assert.equal((await b('/me')).user.language,null);
    await guest('/auth/forgot',{email:'a@example.test'});
    assert.ok(link('a@example.test','reset'));
    assert.match(mails('a@example.test').at(-1).subject,{nb:/passord/,nn:/passord/,se:/beassansáni/,en:/password/}[language]);
  }
});
test('push uses recipient language and keeps arbitrary household text intact',async t=>{
  const {db,a,b}=await setup(t);
  await b('/language',{language:'se'});
  db.prepare('INSERT INTO push_subscriptions VALUES(?,?,?,?,?,?)').run('device','b','https://web.push.apple.com/device','key','auth',now());
  db.prepare("UPDATE users SET notify_details=1 WHERE id='b'").run();
  await a('/h/h/rules',{title:'Home {1} 🪴'});
  const message=JSON.parse(db.prepare("SELECT payload FROM push_outbox WHERE subscription_id='device'").get().payload);
  assert.match(message.body,/lasihii/);
  assert.match(message.body,/Home \{1\} 🪴/);
});
