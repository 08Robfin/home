import {message,word,translate,validLanguage,languages} from './messages.mjs';
import {pictures} from '../frontend/pictures.js';
import {once,cleanAudit,expensesFor,archive,ledger,pageOffset,shop,remember,undoable} from './views.mjs';
import {cancelInvitation} from './domain.mjs';
import http from 'node:http';
import { readFile,stat } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { openDb, transaction } from './db.mjs';
import {pushKeys,validateSubscription,queuePush} from './push.mjs';
import {CATEGORIES,attention,cancelEvents,everyone,notify,withdrawEvent} from './notify.mjs';
import {fundRoute,fundsFor,fundBlocksDeparture} from './funds.mjs';
import {handOver,nextOccurrence,swapDebt,upcomingTurns} from './rotation.mjs';
import { id,now,token,hash,fail,text,email,vippsNumber,date,money,allocate,passwordHash,passwordCheck,enqueue,issueToken,today,nextMonth } from './domain.mjs';

export function createApp({db=openDb(),origin=process.env.APP_ORIGIN||'http://localhost:3000',secure=origin.startsWith('https:')}={}) {
  const get=(sql,...args)=>db.prepare(sql).get(...args), all=(sql,...args)=>db.prepare(sql).all(...args), run=(sql,...args)=>db.prepare(sql).run(...args);
  const dummy='00000000000000000000000000000000:'+ '0'.repeat(128);
  const cookie=(res,value,maxAge=2592000)=>res.setHeader('Set-Cookie',`home_session=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure?'; Secure':''}`);
  const audit=(h,u,action,record)=>run('INSERT INTO audit(household_id,actor,action,record_id,created) VALUES(?,?,?,?,?)',h,u,action,record,now());
  function rate(key,max,window=3600000) { const t=now(); transaction(db,()=>{run('DELETE FROM rate_limits WHERE expires<?',t);const row=get('SELECT * FROM rate_limits WHERE key=?',key);if(row&&row.count>=max)fail('Too many requests. Try again later.',429);run('INSERT INTO rate_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1',key,t+window);}); }
  const sessionToken=req=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('home_session='))?.slice(13);
  // Opening Home keeps you signed in for another 30 days. Written at most once a day.
  function extendSession(req,res){
    const raw=sessionToken(req),until=now()+2592000000;
    if(run('UPDATE sessions SET expires=? WHERE hash=? AND expires>? AND expires<?',until,hash(raw),now(),until-86400000).changes)cookie(res,raw);
  }
  function auth(req,verified=true) { const raw=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('home_session='))?.slice(13); const u=raw&&get('SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.hash=? AND s.expires>?',hash(raw),now()); if(!u)fail('Sign in to continue.',401);if(verified&&!u.verified)fail('Verify your email address first.',403);return u; }
  function membership(h,u,role=false) { const m=get('SELECT * FROM members WHERE household_id=? AND user_id=?',h,u.id);if(!m)fail('Household not found.',404); if(role&&m.role==='member')fail('An administrator is required.',403);return m; }
  function member(h,userId) { if(typeof userId!=='string'||!get('SELECT 1 FROM members WHERE household_id=? AND user_id=?',h,userId))fail('Choose a current household member.');return userId; }
  function object(table,h,record) {const row=get(`SELECT * FROM ${table} WHERE id=? AND household_id=?`,record,h);if(!row)fail('Record not found.',404);return row;}
  function savePicture(h,kind,series,value) {
    if(value==='auto'){
      run('DELETE FROM item_pictures WHERE household_id=? AND kind=? AND series=?',h,kind,series);
      return;
    }
    if(typeof value!=='string'||!Object.hasOwn(pictures,value))fail('Choose a picture from the list.');
    run('INSERT INTO item_pictures VALUES(?,?,?,?) ON CONFLICT(household_id,kind,series) DO UPDATE SET picture=excluded.picture',h,kind,series,value);
  }
  function pendingBalance(expense,userId,includePending=true) {const share=get('SELECT amount FROM shares WHERE expense_id=? AND user_id=?',expense.id,userId);if(!share||expense.payer===userId||expense.voided)return 0; const paid=get(`SELECT COALESCE(SUM(amount),0) AS n FROM settlements WHERE expense_id=? AND payer=? AND status ${includePending?"IN ('sent','confirmed')":"='confirmed'"}`,expense.id,userId).n;return share.amount-paid;}
  const tell=(h,u,to,category,key,page,generic,detail)=>notify(db,{household:h,actor:u.id,to,category,key,page,generic,detail});
  const nok=n=>(n/100).toFixed(2)+' NOK';
  function choreInput(h,body) {
    const repeat=Number(body.repeat_days||0);if(!Number.isInteger(repeat)||repeat<0||repeat>365)fail('Repeat interval must be 0–365 days.');
    const rotation=Array.isArray(body.rotation)?body.rotation:[];if(rotation.length>50||new Set(rotation).size!==rotation.length)fail('Choose distinct rotation members.');rotation.forEach(uid=>member(h,uid));
    const mode=body.rotation_mode??'order';if(!['order','fair'].includes(mode))fail('Choose how the chore rotates.');
    return {title:text(body.title,160),assignee:member(h,body.assignee),due:date(body.due),repeat,rotation:repeat?rotation:[],mode};
  }
  function canDepart(h,userId) {
    const fundReason=fundBlocksDeparture(db,h,userId);if(fundReason)fail(fundReason);
    const expenses=all('SELECT * FROM expenses WHERE household_id=? AND voided=0',h);
    if(expenses.some(e=>e.payer===userId?all('SELECT user_id FROM shares WHERE expense_id=? AND user_id<>?',e.id,userId).some(s=>pendingBalance(e,s.user_id,false)>0):pendingBalance(e,userId,false)>0))fail('Settle outstanding expenses before leaving or removing this member.');
    if(get('SELECT 1 FROM chores WHERE household_id=? AND done=0 AND assignee=?',h,userId))fail('Reassign unfinished chores first.');
    if(all('SELECT * FROM chores WHERE household_id=? AND done=0',h).some(c=>JSON.parse(c.rotation).includes(userId))||all('SELECT * FROM bills WHERE household_id=? AND active=1',h).some(b=>b.payer===userId||JSON.parse(b.shares).some(s=>s.user_id===userId)))fail('Remove this member from recurring chores and stop their recurring bills first.');
  }
  async function api(req,res,url,body) {
    const path=url.pathname, method=req.method;
    if(path==='/api/health'&&method==='GET')return {app:'home',ok:!!get('SELECT 1')};
    const ip=req.socket.remoteAddress; // Aggregate at proxy: forwarded headers are never trusted for abuse controls.
    if(path.startsWith('/api/auth/')&&method==='POST')rate('auth-ip:'+ip,60,900000);
    if(path==='/api/auth/register'&&method==='POST') {
      const address=email(body.email),name=text(body.name,80),vipps=body.vipps?vippsNumber(body.vipps):null;rate('register:'+address,3);
      const pw=await passwordHash(body.password);
      transaction(db,()=>{if(origin==='https://home.robfin.no'&&!get("SELECT 1 FROM tokens WHERE kind='invite' AND email=? AND expires>?",address,now()))return;
        if(!get('SELECT id FROM users WHERE email=?',address)){const uid=id();run('INSERT INTO users(id,email,name,password,created,vipps,language) VALUES(?,?,?,?,?,?,?)',uid,address,name,pw,now(),vipps,validLanguage(body.language)?body.language:null);issueToken(db,{user:uid,kind:'verify',recipient:address,origin});}});
      return {message:'If this address can be registered, a verification email is on its way. After verifying, sign in.'};
    }
    if(path==='/api/auth/login'&&method==='POST') {
      const address=email(body.email);rate('login:'+address,12,900000);const u=get('SELECT * FROM users WHERE email=?',address);
      if(!await passwordCheck(body.password,u?.password||dummy)||!u||!get('SELECT 1 FROM users WHERE id=? AND email=? AND password=?',u.id,address,u.password))fail('Email or password is incorrect.',401);
      if(!u.language&&validLanguage(body.language))run('UPDATE users SET language=? WHERE id=? AND language IS NULL',body.language,u.id);
      const raw=token();run('INSERT INTO sessions VALUES(?,?,?)',hash(raw),u.id,now()+2592000000);cookie(res,raw);return {ok:true};
    }
    if(path==='/api/auth/logout'&&method==='POST') { const u=auth(req,false);const raw=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('home_session='))?.slice(13);run('DELETE FROM sessions WHERE hash=? AND user_id=?',hash(raw),u.id);cookie(res,'',0);return {ok:true}; }
    if(['/api/auth/forgot','/api/auth/resend'].includes(path)&&method==='POST') {
      const address=email(body.email);rate(path+address,3);const u=get('SELECT * FROM users WHERE email=?',address);
      if(u&&(path.endsWith('forgot')||!u.verified||u.email_unconfirmed))transaction(db,()=>issueToken(db,{user:u.id,recipient:address,kind:path.endsWith('forgot')?'reset':'verify',origin}));return {message:'If the account is eligible, an email is on its way.'};
    }
    if(['/api/auth/verify','/api/auth/reset'].includes(path)&&method==='POST') {
      const kind=path.endsWith('reset')?'reset':'verify';const digest=hash(text(body.token,100));const pw=kind==='reset'?await passwordHash(body.password):null;
      transaction(db,()=>{const t=get('SELECT * FROM tokens WHERE hash=? AND kind=? AND expires>?',digest,kind,now());if(!t)fail('This link has expired or has already been used. Request a new one.');if(kind==='verify')run('UPDATE users SET verified=1,email_unconfirmed=0 WHERE id=?',t.user_id);else {run('UPDATE users SET password=?,email_unconfirmed=0 WHERE id=?',pw,t.user_id);run('DELETE FROM sessions WHERE user_id=?',t.user_id);run('DELETE FROM push_subscriptions WHERE user_id=?',t.user_id);}run('DELETE FROM tokens WHERE user_id=? AND kind=?',t.user_id,kind);});return {message:kind==='verify'?'Email verified. You can sign in.':'Password changed. Sign in with your new password.'};
    }
    const u=auth(req,false);
    // Re-evaluate membership, recipient and expiry inside the acceptance transaction too.
    const pendingInvites=(byLink=false)=>u.verified&&(!u.email_unconfirmed||byLink)?all(`SELECT t.hash,t.household_id,h.name FROM tokens t
      JOIN households h ON h.id=t.household_id
      WHERE t.kind='invite' AND t.email=? AND t.expires>?
      AND NOT EXISTS(SELECT 1 FROM members WHERE household_id=h.id AND user_id=?)
      ORDER BY t.created DESC`,u.email,now(),u.id):[];
    if(path==='/api/me'&&method==='GET')extendSession(req,res);
    if(path==='/api/me'&&method==='GET')return {invitations:pendingInvites().map(t=>({id:hash('inbox:'+t.hash),name:t.name})),user:{id:u.id,language:u.language,email:u.email,email_unconfirmed:!!u.email_unconfirmed,name:u.name,vipps:u.vipps,verified:!!u.verified,reminders:!!u.reminders,reminder_days:u.reminder_days,reminder_time:u.reminder_time,reminder_zone:u.reminder_zone,chore_reminder_days:u.chore_reminder_days,chore_reminder_time:u.chore_reminder_time,payment_reminder_days:u.payment_reminder_days,payment_reminder_time:u.payment_reminder_time,reminder_chores:!!u.reminder_chores,reminder_payments:!!u.reminder_payments,reminder_overdue:!!u.reminder_overdue,...Object.fromEntries([...CATEGORIES,'details'].map(k=>['notify_'+k,!!u['notify_'+k]])),attention:u.verified?attention(db,u.id):0},households:all('SELECT h.id,h.name,m.role FROM households h JOIN members m ON m.household_id=h.id WHERE m.user_id=? ORDER BY h.created',u.id)};
    if(path==='/api/language'&&method==='POST'){
      if(!validLanguage(body.language))fail('Invalid language.');
      run('UPDATE users SET language=? WHERE id=?',body.language,u.id);
      return {ok:true};
    }
    if(path==='/api/profile'&&method==='POST') {
      const days=body.reminder_days===undefined?u.reminder_days:Number(body.reminder_days),time=body.reminder_time??u.reminder_time,zone=body.reminder_zone??u.reminder_zone;
      if(!Number.isInteger(days)||days<0||days>14||typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))fail('Choose 0–14 days and a valid reminder time.');
      try{if(typeof zone!=='string'||zone.length>80)throw Error();new Intl.DateTimeFormat('en',{timeZone:zone});}catch{fail('Choose a valid time zone.');}
      const categorySchedules={};
      for(const category of ['chore','payment']){
        const d=category+'_reminder_days',t=category+'_reminder_time';
        categorySchedules[d]=body[d]===undefined?(body.reminder_days===undefined?u[d]:days):Number(body[d]);
        categorySchedules[t]=body[t]===undefined?(body.reminder_time===undefined?u[t]:time):body[t];
        if(!Number.isInteger(categorySchedules[d])||categorySchedules[d]<0||categorySchedules[d]>14||typeof categorySchedules[t]!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(categorySchedules[t]))fail('Choose 0–14 days and a valid reminder time for each category.');
      }
      const vipps=body.vipps===undefined||body.vipps===null?u.vipps:body.vipps===''?null:vippsNumber(body.vipps); // Empty removes it; older open clients do not send it.
      const preference=k=>body[k]===undefined?u[k]:body[k]===true?1:0;
      transaction(db,()=>{
        run('UPDATE users SET name=?,reminders=?,reminder_days=?,reminder_time=?,reminder_zone=?,reminder_chores=?,reminder_payments=?,reminder_overdue=? WHERE id=?',text(body.name,80),body.reminders===true?1:0,days,time,zone,preference('reminder_chores'),preference('reminder_payments'),preference('reminder_overdue'),u.id);
        run('UPDATE users SET vipps=? WHERE id=?',vipps,u.id);
        if(u.notify_details&&!preference('notify_details'))cancelEvents(db,u.id);
        else for(const category of CATEGORIES){
          const field='notify_'+category;
          if(u[field]&&!preference(field))cancelEvents(db,u.id,{category});
        }
        for(const k of [...CATEGORIES,'details'])run(`UPDATE users SET notify_${k}=? WHERE id=?`,preference('notify_'+k),u.id);
        run('UPDATE users SET chore_reminder_days=?,chore_reminder_time=?,payment_reminder_days=?,payment_reminder_time=? WHERE id=?',categorySchedules.chore_reminder_days,categorySchedules.chore_reminder_time,categorySchedules.payment_reminder_days,categorySchedules.payment_reminder_time,u.id);
        run("UPDATE mail SET status='failed',body='',error='Preferences changed' WHERE recipient=? AND event_key LIKE 'reminder:%' AND status IN ('pending','processing')",u.email);
        run("UPDATE push_outbox SET status='failed',payload='',error='Preferences changed' WHERE subscription_id IN (SELECT id FROM push_subscriptions WHERE user_id=?) AND event_key LIKE 'reminder:%' AND status IN ('pending','processing')",u.id);
      });return {ok:true};
    }
    if(!u.verified)fail('Verify your email address first.',403);
    if((path==='/api/password'||path==='/api/email')&&method==='POST'){
      rate('password:'+u.id,10,900000);
      if(!await passwordCheck(body.password,u.password))fail('Your current password is incorrect.');
      const address=path==='/api/email'?email(body.email):null;
      const pw=address?null:await passwordHash(body.new_password);
      if(address)rate('change-email:'+u.id,5);
      transaction(db,()=>{
        const current=auth(req);
        if(current.id!==u.id||current.password!==u.password||current.email!==u.email)fail('Your account has changed. Try again.',409);
        if(address){
          if(address===u.email)fail('This is already your email address.');
          if(get('SELECT 1 FROM users WHERE email=?',address))fail('This address cannot be used.');
          run("UPDATE mail SET status='failed',body='',error='Address changed' WHERE recipient=? AND status IN ('pending','processing') AND (event_key LIKE 'reminder:%' OR event_key LIKE 'reset:%' OR event_key LIKE 'verify:%')",u.email);
          run('UPDATE users SET email=?,email_unconfirmed=1 WHERE id=?',address,u.id);
          run("DELETE FROM tokens WHERE user_id=? AND kind IN ('verify','reset')",u.id);
          enqueue(db,{key:'email-change:'+id(),to:u.email,subject:translate(u.language,'Your Home. email was changed'),body:translate(u.language,'Your sign-in email has changed. If this was not you, contact your Home administrator.')});
        }else{
          run('UPDATE users SET password=? WHERE id=?',pw,u.id);
          run("DELETE FROM tokens WHERE user_id=? AND kind='reset'",u.id);
          enqueue(db,{key:'password-changed:'+id(),to:u.email,subject:translate(u.language,'Your Home. password was changed'),body:translate(u.language,'Your password changed. If this was not you, use Forgot password on the sign-in page.')+'\n'+origin+'/'});
        }
        run('DELETE FROM sessions WHERE user_id=? AND hash<>?',u.id,hash(sessionToken(req)));
        run('DELETE FROM push_subscriptions WHERE user_id=? AND endpoint<>?',u.id,typeof body.endpoint==='string'?body.endpoint:'');
      });
      return {ok:true};
    }

    if(path==='/api/picture'&&method==='POST') {
      rate('picture:'+u.id,30);const image=Buffer.from(typeof body.data==='string'&&body.data.length<=140000?body.data:'','base64');
      if(image.length>102400||image[0]!==255||image[1]!==216||image[2]!==255)fail('Use a JPEG picture up to 100 KB.');
      run('INSERT INTO pictures VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data,updated=excluded.updated',u.id,image,now());return {ok:true};
    }
    if(path==='/api/picture'&&method==='DELETE'){run('DELETE FROM pictures WHERE user_id=?',u.id);return {ok:true};}

    if(path==='/api/push/key'&&method==='GET')return {publicKey:pushKeys(db).public_key};
    if(path==='/api/push/subscribe'&&method==='POST') {
      rate('push-subscribe:'+u.id,30);const s=validateSubscription(body.subscription);
      return transaction(db,()=>{const existing=get('SELECT id,user_id FROM push_subscriptions WHERE endpoint=?',s.endpoint);if(existing&&existing.user_id!==u.id)fail('Disable notifications on this device before connecting another account.',409);if(!existing&&get('SELECT COUNT(*) AS n FROM push_subscriptions WHERE user_id=?',u.id).n>=10)fail('The 10-device notification limit has been reached.');const sid=existing?.id||id();run('INSERT INTO push_subscriptions VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET p256dh=excluded.p256dh,auth=excluded.auth',sid,u.id,s.endpoint,s.p256dh,s.auth,now());return {ok:true};});
    }
    if(path==='/api/push/status'&&method==='POST')return {subscribed:!!get('SELECT id FROM push_subscriptions WHERE endpoint=? AND user_id=?',text(body.endpoint,2048),u.id)};
    if(path==='/api/push/unsubscribe'&&method==='POST'){run('DELETE FROM push_subscriptions WHERE endpoint=? AND user_id=?',text(body.endpoint,2048),u.id);return {ok:true};}
    if(path==='/api/push/test'&&method==='POST'){rate('push-test:'+u.id,5,3600000);const s=get('SELECT id FROM push_subscriptions WHERE endpoint=? AND user_id=?',text(body.endpoint,2048),u.id);if(!s)fail('Enable notifications on this device first.');queuePush(db,s.id,'test:'+id(),{title:'Home.',body:translate(u.language,'Notifications are connected on this device.'),tag:'home-test'});return {queued:true};}
    if(path==='/api/households'&&method==='POST') {rate('households:'+u.id,10,86400000);const h=id();transaction(db,()=>{run('INSERT INTO households VALUES(?,?,?)',h,text(body.name,100),now());run('INSERT INTO members VALUES(?,?,?)',h,u.id,'owner');audit(h,u.id,'household.created',h);});return {id:h};}
    if(path==='/api/invitations/accept'&&method==='POST') {
      return transaction(db,()=>{const digest=body.invitationId?null:hash(text(body.token,100));
        const t=pendingInvites(!!digest).find(row=>digest?row.hash===digest:hash('inbox:'+row.hash)===body.invitationId);
        if(!t)fail('This invitation is expired, revoked, or belongs to a different email address.');if(all('SELECT user_id FROM members WHERE household_id=?',t.household_id).length>=50)fail('This household has reached the 50-member limit.');run('INSERT OR IGNORE INTO members VALUES(?,?,?)',t.household_id,u.id,'member');cancelInvitation(db,t.household_id,u.email);run("UPDATE invite_status SET state='accepted' WHERE household_id=? AND email=?",t.household_id,u.email);run('DELETE FROM tokens WHERE hash=?',t.hash);audit(t.household_id,u.id,'invitation.accepted',u.id);tell(t.household_id,u,everyone(db,t.household_id),'house','joined:'+u.id+':'+now(),'home','Someone joined your household.',u.name+' joined the household.');return {id:t.household_id};});
    }
    const match=path.match(/^\/api\/h\/([\w-]+)(?:\/(.*))?$/);if(!match)fail('Not found.',404);
    const h=match[1], route=match[2]||'';const m=membership(h,u);
    const portrait=route.match(/^members\/([\w-]+)\/picture$/);
    if(portrait&&method==='GET'){const p=get('SELECT p.data FROM pictures p JOIN members m ON m.user_id=p.user_id WHERE m.household_id=? AND m.user_id=?',h,portrait[1]);if(!p)fail('Picture not found.',404);res.setHeader('Content-Type','image/jpeg');res.end(Buffer.from(p.data));return undefined;}
    if(!['GET','HEAD'].includes(method))rate('write:'+u.id,240,60000);
    if(route===''&&method==='GET') {
      const images=new Map(all("SELECT * FROM item_pictures WHERE household_id=? AND kind='chore'",h).map(r=>[r.kind+':'+r.series,r.picture]));
      const mine=new Set(all("SELECT record_id FROM audit WHERE household_id=? AND actor=? AND action='chore.created'",h,u.id).map(r=>r.record_id));
      const {expenses,more}=expensesFor(db,h,url.searchParams.has('compact'));
      const inviteHistory=m.role==='member'?[]:all(`SELECT email,CASE WHEN state='pending' THEN 'expired' ELSE state END AS state,expires
        FROM invite_status WHERE household_id=? AND (state<>'pending' OR expires<=?) ORDER BY expires DESC LIMIT 50`,h,now());
      return {household:get('SELECT * FROM households WHERE id=?',h),role:m.role,members:all('SELECT u.id,u.name,u.email,u.vipps,m.role,a.until AS away_until,p.updated AS picture FROM members m JOIN users u ON u.id=m.user_id LEFT JOIN pictures p ON p.user_id=u.id LEFT JOIN absences a ON a.household_id=m.household_id AND a.user_id=m.user_id AND a.until>=? WHERE m.household_id=? ORDER BY m.role,u.name',today(),h),chores:all('SELECT * FROM chores WHERE household_id=? ORDER BY done,due,created',h).map(c=>({...c,picture:images.get('chore:'+(c.parent_id||c.id)),canManage:m.role!=='member'||mine.has(c.parent_id||c.id),canUndo:!!undoable(db,c,u.id),rotation:JSON.parse(c.rotation),upcoming:upcomingTurns(db,c)})),expenses,more,inviteHistory,recent:all('SELECT title,quantity FROM shopping_recent WHERE household_id=? ORDER BY updated DESC LIMIT 30',h),funds:fundsFor(db,h),rules:all('SELECT * FROM rules WHERE household_id=? ORDER BY position,created',h),shopping:all('SELECT * FROM shopping WHERE household_id=? ORDER BY checked,created',h),bills:all('SELECT * FROM bills WHERE household_id=? ORDER BY active DESC,next_due',h).map(b=>({...b,shares:JSON.parse(b.shares),picture:get("SELECT picture FROM item_pictures WHERE household_id=? AND kind='expense' AND series=?",h,b.id)?.picture,canEdit:!!b.active&&(b.created_by===u.id||m.role!=='member')})),invitations:m.role==='member'?[]:all('SELECT hash AS id,email,expires FROM tokens WHERE household_id=? AND kind=\'invite\' AND expires>?',h,now()),audit:cleanAudit(all('SELECT a.*,u.name FROM audit a JOIN users u ON u.id=a.actor WHERE household_id=? ORDER BY a.id DESC LIMIT 100',h))};
    }
    if(route==='export'&&method==='GET')return archive(db,h,url.searchParams);
    if(route==='history'&&method==='GET')return expensesFor(db,h,true,pageOffset(url.searchParams));
    const book=route.match(/^funds\/([\w-]+)\/history$/);
    if(book&&method==='GET')return ledger(db,h,book[1],url.searchParams);
    if(route==='rename'&&method==='POST'){membership(h,u,true);run('UPDATE households SET name=? WHERE id=?',text(body.name,100),h);return {ok:true};}
    if(route==='invite'&&method==='POST') {membership(h,u,true);rate('invite:'+u.id,20);const recipient=email(body.email);if(get('SELECT 1 FROM members m JOIN users u ON u.id=m.user_id WHERE m.household_id=? AND u.email=?',h,recipient))fail('This person is already a member.');transaction(db,()=>{issueToken(db,{kind:'invite',recipient,household:h,origin,inviter:u.name});audit(h,u.id,'invitation.sent',id());});return {ok:true};}
    if(route==='revoke'&&method==='POST'){
      membership(h,u,true);
      return transaction(db,()=>{
        const key=text(body.id,100),t=get("SELECT email FROM tokens WHERE hash=? AND household_id=? AND kind='invite'",key,h);
        if(t){
          cancelInvitation(db,h,t.email);
          run("UPDATE invite_status SET state='revoked' WHERE household_id=? AND email=?",h,t.email);
          run('DELETE FROM tokens WHERE hash=?',key);
        }
        return {ok:true};
      });
    }
    if(route==='member'&&method==='POST') {
      return transaction(db,()=>{const target=member(h,body.user_id);if(m.role!=='owner')fail('Only the owner can change roles.',403);if(target===u.id)fail('Use transfer ownership to change the owner.');if(!['admin','member','owner'].includes(body.role))fail('Choose a role.');if(body.role==='owner')run('UPDATE members SET role=\'admin\' WHERE household_id=? AND user_id=?',h,u.id);run('UPDATE members SET role=? WHERE household_id=? AND user_id=?',body.role,h,target);audit(h,u.id,'member.role.'+body.role,target);return {ok:true};});
    }
    if(route==='leave'&&method==='POST') {
      transaction(db,()=>{const target=body.user_id||u.id;member(h,target);if(target!==u.id&&m.role!=='owner')fail('Only the owner can remove members.',403);if(get('SELECT role FROM members WHERE household_id=? AND user_id=?',h,target).role==='owner')fail('Transfer ownership before leaving.');canDepart(h,target);run('UPDATE chores SET swap_to=NULL WHERE household_id=? AND swap_to=?',h,target);cancelEvents(db,target,{household:h});run('DELETE FROM absences WHERE household_id=? AND user_id=?',h,target);run('DELETE FROM members WHERE household_id=? AND user_id=?',h,target);audit(h,u.id,'member.left',target);});return {ok:true};
    }
    if(route==='chores'&&method==='POST') {
      const c=choreInput(h,body);
      return transaction(db,()=>once(db,h,u.id,route,body,()=>{const cid=id();run('INSERT INTO chores(id,household_id,title,assignee,due,repeat_days,rotation,rotation_mode,turn,created) VALUES(?,?,?,?,?,?,?,?,?,?)',cid,h,c.title,c.assignee,c.due,c.repeat,JSON.stringify(c.rotation),c.mode,c.assignee,now());if(body.picture!==undefined)savePicture(h,'chore',cid,body.picture);audit(h,u.id,'chore.created',cid);tell(h,u,[c.assignee],'chores','chore:'+cid,'chores','You have a new chore.',message`${u.name} gave you ${c.title}, due ${c.due}.`);return {id:cid};}));
    }
    const picture=route.match(/^(chores|expenses)\/([\w-]+)\/picture$/);
    const remove=route.match(/^chores\/([\w-]+)\/delete$/);
    if((picture||remove)&&method==='POST')return transaction(db,()=>{
      const isChore=!!remove||picture[1]==='chores',kind=isChore?'chore':'expense';
      const row=object(isChore?'chores':'expenses',h,remove?remove[1]:picture[2]);
      const series=row.parent_id||row.template_id||row.id;
      const author=isChore?get("SELECT actor FROM audit WHERE action='chore.created' AND household_id=? AND record_id=?",h,series)?.actor:row.created_by;
      if(m.role==='member'&&author!==u.id)fail('Only the creator or an administrator can do this.',403);
      if(picture){
        savePicture(h,kind,series,body.picture);
        audit(h,u.id,kind+'.picture',row.id);
      }else{
        const scope=row.done?'completed':row.repeat_days?'series':'single';
        if(body.scope!==scope)fail('This chore changed. Refresh and check it before deleting.',409);
        run('INSERT INTO removed_chores VALUES(?,?,?,?,?)',row.id,h,JSON.stringify(row),u.id,now());
        run('DELETE FROM chores WHERE household_id=? AND id=?',h,row.id);
        run(`UPDATE push_outbox SET status='failed',payload='',error='Chore deleted'
          WHERE status IN ('pending','processing') AND json_valid(payload)
          AND event_key LIKE 'event:%' AND json_extract(payload,'$.tag')=?`,'home-chores-'+row.id);
        audit(h,u.id,'chore.deleted',row.id);
      }
      return {ok:true};
    });
    const chore=route.match(/^chores\/([\w-]+)\/(complete|undo|swap|accept|decline|cancel|reassign|stop|edit)$/);
    if(chore&&method==='POST')return transaction(db,()=>{
      const c=object('chores',h,chore[1]),action=chore[2];
      if(action==='undo'){
        if(!c.done)return {ok:true}; // A repeated tap has nothing left to undo.
        if(u.id!==c.completed_by)fail('Only the person who completed this chore can undo it.',403);
        const made=undoable(db,c,u.id);if(!made)fail('This chore has changed and can no longer be undone.',409);
        if(made.next_id){
          const next=object('chores',h,made.next_id);
          run('DELETE FROM chores WHERE id=? AND household_id=?',next.id,h);
          if(withdrawEvent(db,'turn:'+next.id))tell(h,u,[next.assignee],'chores','undo:'+next.id,'chores','A chore was reopened.',message`${u.name} reopened ${c.title}. It is not your turn yet.`);
        }
        run('UPDATE chores SET done=0,completed_by=NULL,completed_at=NULL WHERE id=?',c.id);
        run('DELETE FROM chore_completions WHERE chore_id=?',c.id);
        audit(h,u.id,'chore.undo',c.id);return {ok:true};
      }
      if(c.done)fail('This chore is already completed.');
      if(action==='complete'){if(u.id!==c.assignee)fail('Only the person assigned to this chore can complete it.',403);run('UPDATE chores SET done=1,swap_to=NULL,completed_by=?,completed_at=? WHERE id=?',u.id,now(),c.id);
        let made=null;
        if(c.repeat_days){
          const n=nextOccurrence(db,c,u.id),nid=id();
          const added=run('INSERT OR IGNORE INTO chores(id,household_id,title,assignee,due,repeat_days,rotation,rotation_mode,turn,owed,parent_id,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',nid,h,c.title,n.assignee,n.due,c.repeat_days,JSON.stringify(n.rotation),c.rotation_mode,n.turn,JSON.stringify(n.owed),c.parent_id||c.id,now());
          if(added.changes){made=get('SELECT * FROM chores WHERE id=?',nid);tell(h,u,[n.assignee],'chores','turn:'+nid,'chores','It is your turn for a chore.',message`${c.title} is yours next, due ${n.due}.`);}
        }
        run('INSERT OR REPLACE INTO chore_completions VALUES(?,?,?,?)',c.id,h,made?.id||null,made?JSON.stringify(made):null);}
      if(action==='swap'){
        if(u.id!==c.assignee)fail('Only the assignee can request a swap.',403);
        const target=member(h,body.user_id);
        if(target===u.id)fail('Choose another member.');
        if(c.swap_to)fail('Cancel the current request first.',409);
        const trade=body.exchange?object('chores',h,body.exchange):null;
        if(trade&&(trade.done||trade.assignee!==target||trade.swap_to))fail('That chore is no longer available.',409);
        const request=body.exchange===undefined?null:id();
        run('UPDATE chores SET swap_to=?,swap_for=?,swap_id=? WHERE id=?',target,trade?.id||null,request,c.id);
        const detail=trade?message`${u.name} offers to do ${trade.title} if you take ${c.title}.`:message`${u.name} asks you to cover ${c.title}, due ${c.due}.`;
        tell(h,u,[target],'chores','swap:'+c.id+':'+now(),'chores','You have a chore request.',detail);
      }
      if(['accept','decline','cancel'].includes(action)){
        if(action==='cancel'?c.assignee!==u.id:c.swap_to!==u.id)fail('This is not your request.',403);
        if(!c.swap_to||c.swap_id!==(body.request_id??null))fail('This request changed. Open it again.',409);
        if(action==='accept'){
          const other=c.swap_for?object('chores',h,c.swap_for):null;
          if(other&&(other.done||other.assignee!==u.id||other.swap_to))fail('The other chore changed. Ask for a new swap.',409);
          member(h,c.assignee);
          // Existing requests retain the terms shown by the previous app.
          const owed=!c.swap_id&&c.repeat_days&&c.rotation_mode==='order'?JSON.stringify(swapDebt(JSON.parse(c.owed),c.assignee,u.id,JSON.parse(c.rotation))):c.owed;
          run('UPDATE chores SET assignee=?,swap_to=NULL,owed=? WHERE id=?',u.id,owed,c.id);
          if(other){
            run('UPDATE chores SET assignee=? WHERE id=?',c.assignee,other.id);
            audit(h,u.id,'chore.exchange',other.id);
          }
        }else run('UPDATE chores SET swap_to=NULL WHERE id=?',c.id);
        const status={accept:'accepted',decline:'declined',cancel:'cancelled'}[action];
        tell(h,u,[action==='cancel'?c.swap_to:c.assignee],'chores','swap:'+c.id+':'+now(),'chores','A chore request was '+status+'.',message`${u.name} ${word(status)} the request for ${c.title}.`);
      }

      if(action==='reassign'){membership(h,u,true);const target=member(h,body.user_id);run('UPDATE chores SET assignee=?,turn=?,swap_to=NULL WHERE id=?',target,!JSON.parse(c.rotation).length||JSON.parse(c.rotation).includes(target)?target:c.turn,c.id);tell(h,u,[target],'chores','chore:'+c.id+':'+now(),'chores','A chore is now yours.',message`${c.title} is now yours, due ${c.due}.`);}
      if(action==='edit'){membership(h,u,true);if(body.picture!==undefined)savePicture(h,'chore',c.parent_id||c.id,body.picture);const n=choreInput(h,body),same=n.assignee===c.assignee,owed=n.mode==='order'?Object.fromEntries(Object.entries(JSON.parse(c.owed)).filter(pair=>pair.every(uid=>n.rotation.includes(uid)))):{};run('UPDATE chores SET title=?,assignee=?,due=?,repeat_days=?,rotation=?,rotation_mode=?,turn=?,owed=?,swap_to=? WHERE id=?',n.title,n.assignee,n.due,n.repeat,JSON.stringify(n.rotation),n.mode,same&&(!n.rotation.length||n.rotation.includes(c.turn))?c.turn||n.assignee:n.assignee,JSON.stringify(owed),same?c.swap_to:null,c.id);if(!same)tell(h,u,[n.assignee],'chores','chore:'+c.id+':'+now(),'chores','A chore is now yours.',message`${n.title} is now yours, due ${n.due}.`);}
      if(action==='stop'){membership(h,u,true);run('UPDATE chores SET repeat_days=0,rotation=\'[]\' WHERE id=?',c.id);}
      audit(h,u.id,'chore.'+action,c.id);return {ok:true};
    });
    if(route==='expenses'&&method==='POST')return transaction(db,()=>once(db,h,u.id,route,body,()=>{
      const amount=money(body.amount),payer=member(h,body.payer),title=text(body.title,160),due=date(body.due),method=body.method;
      if(!['purchase','bill'].includes(body.kind))fail('Choose purchase or bill.');const shares=allocate(amount,body.participants,method);shares.forEach(s=>member(h,s.user_id));const eid=id(),bill=body.monthly&&body.kind==='bill'?id():null;
      const category=text(body.category||'Other',50),note=typeof body.note==='string'?body.note.trim():'';if(note.length>2000)fail('Notes may contain at most 2000 characters.');
      if(bill)run('INSERT INTO bills VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)',bill,h,title,category,amount,payer,JSON.stringify(shares),method,note,nextMonth(due),u.id,Number(due.slice(8)));
      run('INSERT INTO expenses(id,household_id,title,category,amount,payer,kind,due,method,note,created,created_by,template_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',eid,h,title,category,amount,payer,body.kind,due,method,note,now(),u.id,bill);
      for(const share of shares)run('INSERT INTO shares VALUES(?,?,?)',eid,share.user_id,share.amount);
      if(body.picture!==undefined)savePicture(h,'expense',bill||eid,body.picture);
      audit(h,u.id,'expense.created',eid);
      for(const s of shares)if(s.amount>0||s.user_id===payer)tell(h,u,[s.user_id],'expenses','expense:'+eid,'payments','A shared expense was added.',s.user_id===payer?message`${u.name} added ${title}, ${nok(amount)}, paid by you.`:message`${u.name} added ${title}. Your share is ${nok(s.amount)}.`);return {id:eid};
    }));
    const expense=route.match(/^expenses\/([\w-]+)\/(settle|void|receipt)$/);
    if(expense){const e=object('expenses',h,expense[1]);
      if(expense[2]==='receipt'&&method==='GET') {const r=get('SELECT * FROM receipts WHERE expense_id=?',e.id);if(!r)fail('Receipt not found.',404);res.setHeader('Content-Type',r.mime);res.setHeader('Content-Disposition','inline');res.end(Buffer.from(r.data));return undefined;}
      if(expense[2]==='receipt'&&method==='POST'){if(e.created_by!==u.id&&m.role==='member')fail('Only the author or an administrator can attach a receipt.',403);if(!['image/png','image/jpeg','application/pdf'].includes(body.mime)||typeof body.data!=='string'||body.data.length>7000000)fail('Use a PNG, JPEG or PDF up to 5 MB.');const buffer=Buffer.from(body.data,'base64');const valid=body.mime==='application/pdf'?buffer.subarray(0,5).toString()==='%PDF-':body.mime==='image/png'?buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):buffer[0]===255&&buffer[1]===216&&buffer[2]===255;if(!valid||buffer.length>5*1024*1024)fail('Invalid receipt file.');run('INSERT INTO receipts VALUES(?,?,?) ON CONFLICT(expense_id) DO UPDATE SET mime=excluded.mime,data=excluded.data',e.id,body.mime,buffer);return {ok:true};}
      if(expense[2]==='settle'&&method==='POST')return transaction(db,()=>once(db,h,u.id,route,body,()=>{const current=object('expenses',h,e.id);const amount=money(body.amount);if(body.total!==undefined&&money(body.total)!==pendingBalance(current,u.id))fail('Your share has changed. Check the amount again.',409);if(amount>pendingBalance(current,u.id))fail('Amount exceeds your remaining unpaid share.');const sid=id();run('INSERT INTO settlements VALUES(?,?,?,?,?,?,NULL)',sid,e.id,u.id,amount,'sent',now());audit(h,u.id,'settlement.sent',sid);tell(h,u,[e.payer],'expenses','paid:'+sid,'payments','A repayment is waiting for confirmation.',message`${u.name} paid you ${nok(amount)} for ${e.title}. Confirm when it arrives.`);return {id:sid};}));
      if(expense[2]==='void'&&method==='POST')return transaction(db,()=>{if(e.created_by!==u.id&&m.role==='member')fail('Only the author or an administrator can void expenses.',403);if(get('SELECT 1 FROM settlements WHERE expense_id=? AND status IN (\'sent\',\'confirmed\')',e.id))fail('An expense with sent or confirmed repayments cannot be voided.');run('UPDATE expenses SET voided=1 WHERE id=?',e.id);audit(h,u.id,'expense.voided',e.id);tell(h,u,[e.payer,...all('SELECT user_id FROM shares WHERE expense_id=?',e.id).map(s=>s.user_id)],'expenses','voided:'+e.id,'payments','A shared expense was voided.',message`${u.name} voided ${e.title}.`);return {ok:true};});
    }
    // One transfer may cover several expenses. It is confirmed, rejected or withdrawn as a whole.
    const payment=route.match(/^payments\/([\w-]+)\/(confirm|reject|withdraw)$/);
    if(payment&&method==='POST')return transaction(db,()=>{
      const [,batch,action]=payment;
      const rows=all(`SELECT s.*,e.payer AS recipient,e.title,d.withdrawn FROM settlements s JOIN expenses e ON e.id=s.expense_id LEFT JOIN settlement_details d ON d.settlement_id=s.id
        WHERE e.household_id=? AND COALESCE(d.batch,s.id)=? ORDER BY e.due,s.created,s.id`,h,batch);
      if(!rows.length)fail('Repayment not found.',404);
      const {payer,recipient}=rows[0];
      if(action==='withdraw'?payer!==u.id:recipient!==u.id)fail(action==='withdraw'?'Only the payer can withdraw a repayment.':'Only the recipient can confirm or reject a repayment.',403);
      const result=r=>r.withdrawn?'withdraw':{confirmed:'confirm',rejected:'reject'}[r.status],open=rows.filter(r=>r.status==='sent');
      if(!open.length){if(rows.every(r=>result(r)===action))return {ok:true};fail('This repayment has already been processed.',409);} // The same tap twice is one decision.
      const total=open.reduce((n,r)=>n+r.amount,0);
      if(money(body.total)!==total)fail('This repayment has changed. Check it again.',409);
      for(const s of open){
        run('UPDATE settlements SET status=?,confirmed=? WHERE id=?',action==='confirm'?'confirmed':'rejected',now(),s.id);
        if(action==='withdraw')run('INSERT INTO settlement_details VALUES(?,?,1) ON CONFLICT(settlement_id) DO UPDATE SET withdrawn=1',s.id,batch);
        audit(h,u.id,'settlement.'+action,s.id);
      }
      if(action==='withdraw'){if(withdrawEvent(db,'paid:'+batch))tell(h,u,[recipient],'expenses','withdrawn:'+batch,'payments','A repayment was withdrawn.',message`${u.name} withdrew a repayment of ${nok(total)}.`);}
      else if(open.length===1)tell(h,u,[payer],'expenses',action+':'+batch,'payments',action==='confirm'?'Your repayment was confirmed.':'A repayment was not received.',action==='confirm'?message`${u.name} confirmed ${nok(total)} for ${open[0].title}.`:message`${u.name} has not received ${nok(total)} for ${open[0].title}.`);
      else tell(h,u,[payer],'expenses',action+':'+batch,'payments',action==='confirm'?'Your repayment was confirmed.':'A repayment was not received.',action==='confirm'?message`${u.name} confirmed your repayment of ${nok(total)}.`:message`${u.name} has not received your repayment of ${nok(total)}.`);
      return {ok:true};
    });
    const settlement=route.match(/^settlements\/([\w-]+)\/(confirm|reject)$/);
    if(settlement&&method==='POST')return transaction(db,()=>{const s=get('SELECT s.* FROM settlements s JOIN expenses e ON e.id=s.expense_id WHERE s.id=? AND e.household_id=?',settlement[1],h);if(!s)fail('Repayment not found.',404);const e=object('expenses',h,s.expense_id);if(e.payer!==u.id)fail('Only the recipient can confirm or reject a repayment.',403);if(s.status!=='sent')fail('This repayment has already been processed.');run('UPDATE settlements SET status=?,confirmed=? WHERE id=?',settlement[2]==='confirm'?'confirmed':'rejected',now(),s.id);audit(h,u.id,'settlement.'+settlement[2],s.id);tell(h,u,[s.payer],'expenses',settlement[2]+':'+s.id,'payments',settlement[2]==='confirm'?'Your repayment was confirmed.':'A repayment was not received.',settlement[2]==='confirm'?message`${u.name} confirmed ${nok(s.amount)} for ${e.title}.`:message`${u.name} has not received ${nok(s.amount)} for ${e.title}.`);return {ok:true};});
    if(route==='pay'&&method==='POST')return transaction(db,()=>once(db,h,u.id,route,body,()=>{
      // Pays all or part of what is owed to one person, oldest due first; the total must still match what was shown.
      const target=member(h,body.user_id),amount=money(body.amount),total=body.total===undefined?amount:money(body.total),open=all('SELECT * FROM expenses WHERE household_id=? AND payer=? AND voided=0 ORDER BY due,created,id',h,target).map(e=>({e,left:pendingBalance(e,u.id)})).filter(x=>x.left>0&&(!body.dueOnly||x.e.due<=today()));
      if(body.items&&JSON.stringify(open.map(x=>x.e.id+':'+x.left).sort())!==JSON.stringify(body.items))fail('These expenses have changed. Check the list again.',409);
      if(open.reduce((n,x)=>n+x.left,0)!==total)fail('The amount has changed. Close this and check the new total.',409);
      if(amount>total)fail('Amount exceeds what you owe.');
      const first=id();let rest=amount;open.forEach(({e,left},i)=>{const part=Math.min(left,rest);if(!part)return;rest-=part;const sid=i?id():first;run('INSERT INTO settlements VALUES(?,?,?,?,?,?,NULL)',sid,e.id,u.id,part,'sent',now());run('INSERT INTO settlement_details VALUES(?,?,NULL)',sid,first);audit(h,u.id,'settlement.sent',sid);});
      tell(h,u,[target],'expenses','paid:'+first,'payments','A repayment is waiting for confirmation.',message`${u.name} paid you ${nok(amount)}. Confirm when it arrives.`);return {ok:true};
    }));
    if(/^(funds|dues)(\/|$)/.test(route)&&method==='POST'){const result=transaction(db,()=>once(db,h,u.id,route,body,()=>fundRoute(db,{h,u,route,body,member:uid=>member(h,uid),audit:(action,record)=>audit(h,u.id,action,record)})));if(result)return result;}
    if(route==='away'&&method==='POST')return transaction(db,()=>{
      const target=member(h,body.user_id||u.id);if(target!==u.id)membership(h,u,true);
      if(!body.until)run('DELETE FROM absences WHERE household_id=? AND user_id=?',h,target);
      else {const until=date(body.until);if(until<today())fail('Choose today or a later date.');run('INSERT INTO absences VALUES(?,?,?) ON CONFLICT(household_id,user_id) DO UPDATE SET until=excluded.until',h,target,until);
        for(const {chore:c,assignee} of handOver(db,h,target,until))tell(h,u,[assignee],'chores','turn:'+c.id+':'+now(),'chores','A chore is now yours.',message`${c.title} is now yours, due ${c.due}.`);}
      audit(h,u.id,body.until?'member.away':'member.back',target);return {ok:true};
    });
    if(route==='rules'&&method==='POST')return transaction(db,()=>{
      if(get('SELECT COUNT(*) AS n FROM rules WHERE household_id=?',h).n>=100)fail('This household already has 100 rules.');
      const rid=id(),title=text(body.title,160),details=body.body?text(body.body,2000):'';
      run('INSERT INTO rules VALUES(?,?,?,?,(SELECT COALESCE(MAX(position),0)+1 FROM rules WHERE household_id=?),?,?,?)',rid,h,title,details,h,u.id,now(),now());
      audit(h,u.id,'rule.created',rid);tell(h,u,everyone(db,h),'house','rule:'+rid,'rules','A house rule was added.',message`${u.name} added a house rule: ${title}`);return {id:rid};
    });
    const rule=route.match(/^rules\/([\w-]+)\/(edit|remove|up|down)$/);
    if(rule&&method==='POST')return transaction(db,()=>{
      const r=object('rules',h,rule[1]),action=rule[2];if(r.created_by!==u.id&&m.role==='member')fail('Only the author or an administrator can change this rule.',403);
      if(action==='edit'){run('UPDATE rules SET title=?,body=?,updated=? WHERE id=?',text(body.title,160),body.body?text(body.body,2000):'',now(),r.id);tell(h,u,everyone(db,h),'house','rule:'+r.id+':'+now(),'rules','A house rule was changed.',message`${u.name} changed a house rule: ${body.title}`);}
      if(action==='remove')run('DELETE FROM rules WHERE id=?',r.id);
      if(action==='up'||action==='down'){membership(h,u,true);const ids=all('SELECT id FROM rules WHERE household_id=? ORDER BY position,created',h).map(x=>x.id),from=ids.indexOf(r.id),to=from+(action==='up'?-1:1);if(to>=0&&to<ids.length){[ids[from],ids[to]]=[ids[to],ids[from]];ids.forEach((x,i)=>run('UPDATE rules SET position=? WHERE id=?',i+1,x));}}
      audit(h,u.id,'rule.'+action,r.id);return {ok:true};
    });
    if(route==='bills/stop'&&method==='POST') {membership(h,u,true);object('bills',h,body.id);run('UPDATE bills SET active=0 WHERE id=?',body.id);audit(h,u.id,'bill.stopped',body.id);return {ok:true};}
    const billEdit=route.match(/^bills\/([\w-]+)\/edit$/);
    if(billEdit&&method==='POST')return transaction(db,()=>once(db,h,u.id,route,body,()=>{
      // Only future occurrences change. Bills already in the ledger keep their amounts.
      const b=object('bills',h,billEdit[1]);
      if(b.created_by!==u.id&&m.role==='member')fail('Only the creator or an administrator can do this.',403);
      if(!b.active)fail('This bill has been stopped.',409);
      const seen=body.previous||{};
      if(['title','category','amount','payer','shares','method','note','next_due'].some(k=>seen[k]!==b[k]))fail('This bill changed. Open it again.',409);
      const amount=money(body.amount),payer=member(h,body.payer),title=text(body.title,160),category=text(body.category||'Other',50),note=typeof body.note==='string'?body.note.trim():'';
      if(note.length>2000)fail('Notes may contain at most 2000 characters.');
      const due=date(body.due);if(due!==b.next_due&&due<=today())fail('Choose a future date.');
      const shares=allocate(amount,body.participants,body.method);shares.forEach(s=>member(h,s.user_id));
      run('UPDATE bills SET title=?,category=?,amount=?,payer=?,shares=?,method=?,note=?,next_due=?,anchor_day=? WHERE id=?',title,category,amount,payer,JSON.stringify(shares),body.method,note,due,due===b.next_due?b.anchor_day:Number(due.slice(8)),b.id);
      if(body.picture!==undefined)savePicture(h,'expense',b.id,body.picture);
      audit(h,u.id,'bill.edited',b.id);
      const before=Object.fromEntries(JSON.parse(b.shares).map(s=>[s.user_id,s.amount])),changed=due!==b.next_due||payer!==b.payer;
      for(const s of shares)if(changed||before[s.user_id]!==s.amount)tell(h,u,[s.user_id],'expenses','bill:'+b.id+':'+now(),'payments','A recurring bill was changed.',message`${u.name} changed ${title}. Your share is ${nok(s.amount)} from ${due}.`);
      return {ok:true};
    }));
    if(route==='shopping'&&method==='POST')return transaction(db,()=>once(db,h,u.id,route,body,()=>{const sid=id();run('INSERT INTO shopping VALUES(?,?,?,?,0,?,?)',sid,h,text(body.title,160),body.quantity?text(body.quantity,40):'',u.id,now());remember(db,h,body.title.trim(),body.quantity?.trim()||'');audit(h,u.id,'shopping.added',sid);const bucket=Math.floor(now()/600000);tell(h,u,everyone(db,h),'shopping','list:'+h+':'+u.id+':'+bucket,'shopping','Something was added to the shopping list.',message`${u.name} is adding to the shopping list: ${body.title.trim()}`);return {id:sid};}));
    if(/^shopping\/[\w-]+$/.test(route)&&['POST','DELETE'].includes(method))return transaction(db,()=>{
      const result=shop(db,h,u,route,body,method);
      audit(h,u.id,body.toggle?'shopping.checked':method==='DELETE'?'shopping.removed':'shopping.updated',id());
      return result;
    });
    fail('Not found.',404);
  }
  const staticFiles={'/entry.js':'entry.js','/welcome.html':'welcome.html','/welcome.js':'welcome.js','/welcome.css':'welcome.css','/personvern':'personvern.html','/vilkar':'vilkar.html','/legal.css':'legal.css','/i18n.js':'i18n.js','/i18next.js':'i18next.js',...Object.fromEntries(Object.keys(languages).map(code=>['/lang-'+code+'.json','locales/'+code+'.json'])),'/':'index.html','/language.js':'language.js','/app.js':'app.js','/pictures.js':'pictures.js','/art.js':'art.js','/icons.js':'icons.js','/jar.js':'jar.js','/swipe.js':'swipe.js','/amount.js':'amount.js','/qr.js':'qr.js','/vipps-no.png':'images/vipps-no.png','/vipps-pay.png':'images/vipps-pay.png','/styles.css':'styles.css','/icon.svg':'images/icon.svg','/icon-192.png':'images/icon-192.png','/icon-512.png':'images/icon-512.png','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js'};
  // Public files are read and compressed once, and again only when they change on disk.
  const publicFiles=new Map();
  async function publicFile(file){
    const path=fileURLToPath(new URL('../frontend/'+file,import.meta.url)),{mtimeMs}=await stat(path),known=publicFiles.get(file);
    if(known?.mtimeMs===mtimeMs)return known;
    const contents=await readFile(path),packed=file.endsWith('.png')?null:await promisify(gzip)(contents);
    const fresh={mtimeMs,contents,packed,tag:hash(contents)};publicFiles.set(file,fresh);return fresh;
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");res.setHeader('Cache-Control','no-store');
    try {
      const url=new URL(req.url,origin);
      if(url.pathname.startsWith('/api/')) {
        let body={};
        if(!['GET','HEAD'].includes(req.method)) {
          if(req.headers.origin!==origin||req.headers['x-home-request']!=='1')fail('Request origin rejected.',403);
          if(!(req.headers['content-type']||'').startsWith('application/json'))fail('Use JSON.',415);
          let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>7100000)fail('Request too large.',413);chunks.push(chunk);}try{body=JSON.parse(Buffer.concat(chunks).toString()||'{}');if(!body||Array.isArray(body)||typeof body!=='object')fail('Invalid JSON.');}catch{fail('Invalid JSON.');}
        }
        const value=await api(req,res,url,body);if(!res.writableEnded){res.setHeader('Content-Type','application/json; charset=utf-8');const json=JSON.stringify(value);
          if(req.method==='GET'&&url.pathname.startsWith('/api/h/')&&url.searchParams.has('compact')){
            const tag='"'+hash(json)+'"';res.setHeader('ETag',tag);
            if(req.headers['if-none-match']===tag){res.statusCode=304;res.end();return;}
          }
          res.end(json);}return;
      }
      if(!['GET','HEAD'].includes(req.method)||!Object.hasOwn(staticFiles,url.pathname))fail('Not found.',404);
      const file=staticFiles[url.pathname],ext=file.split('.').at(-1),types={json:'application/json; charset=utf-8',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'};
      const {contents,packed,tag:digest}=await publicFile(file),compress=packed&&/\bgzip\b/.test(req.headers['accept-encoding']||''),tag='"'+digest+(compress?'-gz':'')+'"';
      res.setHeader('Content-Type',types[ext]||'application/octet-stream');res.setHeader('Cache-Control','no-cache');res.setHeader('ETag',tag);if(packed)res.setHeader('Vary','Accept-Encoding');
      if((req.headers['if-none-match']||'').replace(/^W\//,'')===tag){res.statusCode=304;res.end();return;}
      if(compress)res.setHeader('Content-Encoding','gzip');
      res.end(req.method==='HEAD'?undefined:compress?packed:contents);
    } catch(e) { if(res.writableEnded)return;res.statusCode=e.status||500;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:e.status?e.message:'Something went wrong. Try again.'}));if(!e.status)console.error('Request failed:',e.code||e.name); }
  });
  server.requestTimeout=20000;server.headersTimeout=10000;
  return {server,db};
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {const {server}=createApp();server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Home listening on port '+(process.env.PORT||3000)));}
