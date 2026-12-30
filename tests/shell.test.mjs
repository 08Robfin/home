import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import http from 'node:http';
import {openDb} from '../backend/db.mjs';
import {createApp} from '../backend/server.mjs';
import {hash,now} from '../backend/domain.mjs';
import {shellVersion} from '../scripts/shell-version.mjs';

const day=86400000;
async function setup(t){
  const db=openDb(':memory:'),{server}=createApp({db,origin:'http://localhost:3000'});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close();db.close();});
  // fetch() unpacks gzip by itself, so this uses plain http.
  const get=(path,headers={})=>new Promise((resolve,reject)=>http.get({host:'127.0.0.1',port:server.address().port,path,headers},res=>{const parts=[];res.on('data',p=>parts.push(p));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts)}));}).on('error',reject));
  return {db,get};
}

test('the app shell cache is named after its contents',()=>{
  const {current,expected}=shellVersion();
  assert.equal(current,expected,'Run: node scripts/shell-version.mjs --write');
});

test('public files are compressed and only sent again when they change',async t=>{
  const {get}=await setup(t),source=readFileSync(new URL('../frontend/app.js',import.meta.url));
  const plain=await get('/app.js');assert.deepEqual(plain.body,source);assert.equal(plain.headers['content-encoding'],undefined);
  const packed=await get('/app.js',{'Accept-Encoding':'gzip'});assert.equal(packed.headers['content-encoding'],'gzip');assert.ok(packed.body.length<source.length/2);assert.deepEqual(gunzipSync(packed.body),source);
  assert.equal(packed.headers['cache-control'],'no-cache');assert.equal(packed.headers.vary,'Accept-Encoding');assert.notEqual(packed.headers.etag,plain.headers.etag);
  for(const tag of [packed.headers.etag,'W/'+packed.headers.etag]){const again=await get('/app.js',{'Accept-Encoding':'gzip','If-None-Match':tag});assert.equal(again.status,304);assert.equal(again.body.length,0);}
  assert.equal((await get('/icon-192.png',{'Accept-Encoding':'gzip'})).headers['content-encoding'],undefined);
  assert.equal((await get('/api/me')).headers['cache-control'],'no-store');
});

test('opening Home extends the sign-in, but never revives an expired one',async t=>{
  const {db,get}=await setup(t);
  db.prepare("INSERT INTO users(id,email,name,password,verified,created) VALUES('a','a@example.test','A','x',1,?)").run(now());
  const add=(raw,left)=>db.prepare("INSERT INTO sessions VALUES(?,'a',?)").run(hash(raw),now()+left),left=raw=>(db.prepare('SELECT expires FROM sessions WHERE hash=?').get(hash(raw)).expires-now())/day;
  add('soon',2*day);add('new',29.5*day);add('gone',-day);
  const open=raw=>get('/api/me',{Cookie:'home_session='+raw});
  const soon=await open('soon');assert.equal(soon.status,200);assert.ok(left('soon')>29.9);assert.match(soon.headers['set-cookie'][0],/^home_session=soon; HttpOnly; SameSite=Lax; Path=\/; Max-Age=2592000/);
  const recent=await open('new');assert.equal(recent.status,200);assert.equal(recent.headers['set-cookie'],undefined);assert.ok(left('new')<29.6);
  const gone=await open('gone');assert.equal(gone.status,401);assert.equal(gone.headers['set-cookie'],undefined);assert.ok(left('gone')<0);
});
