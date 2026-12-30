import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openDb} from '../backend/db.mjs';
import {createApp} from '../backend/server.mjs';
import {now} from '../backend/domain.mjs';
import {schedule} from '../backend/worker.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('privacy and terms open without an account and link to each other',async t=>{
  const db=openDb(':memory:'),{server}=createApp({db,origin:'http://localhost:3000'});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>{server.closeAllConnections();server.close();db.close();});
  const get=path=>fetch('http://127.0.0.1:'+server.address().port+path);
  for(const [path,title,other] of [['/personvern','Personvern','/vilkar'],['/vilkar','Vilkår','/personvern']]){
    const page=await get(path),html=await page.text();
    assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);assert.equal(page.headers.get('set-cookie'),null);
    assert.ok(html.includes('<h1>'+title+'</h1>')&&html.includes('href="'+other+'"')&&html.includes('kontakt@robfin.no'));
    assert.ok(!/<script|style=/.test(html));
  }
  assert.equal((await get('/legal.css')).status,200);
});

test('invitation addresses are removed 90 days after they expire, as /personvern says',()=>{
  const db=openDb(':memory:'),day=86400000,add=(email,state,ago)=>db.prepare('INSERT INTO invite_status VALUES(?,?,?,?)').run('h',email,state,now()-ago*day);
  add('old@example.test','pending',91);add('revoked@example.test','revoked',91);add('recent@example.test','pending',89);add('open@example.test','pending',-7);
  schedule(db,'https://home.example.test');
  assert.deepEqual(db.prepare('SELECT email FROM invite_status ORDER BY email').all().map(r=>r.email),['open@example.test','recent@example.test']);
  db.close();
});

// If one of these changes, the text on the page must change too.
test('the retention times on /personvern match the code',()=>{
  const page=read('frontend/personvern.html'),worker=read('backend/worker.mjs'),domain=read('backend/domain.mjs'),server=read('backend/server.mjs'),backup=read('scripts/backup.py');
  assert.ok(server.includes('maxAge=2592000')&&page.includes('30 dager etter at du sist brukte Home'));
  assert.ok(domain.includes("kind==='invite'?7*86400000:kind==='reset'?3600000:86400000")&&page.includes('1 time for nytt passord, 24 timer for bekreftelse av e-post og 7 dager for invitasjoner'));
  assert.equal(worker.split("status IN ('sent','failed') AND created<?\").run(now()-30*86400000)").length,3);
  assert.ok(backup.includes('30*86400')&&page.includes('kopiene slettes etter 30 dager'));
});
