import {message,word} from './messages.mjs';
import {addDays,date,fail,id,money,nextMonth,now,text,today} from './domain.mjs';
import {everyone,notify} from './notify.mjs';

const nok=n=>(n/100).toFixed(2)+' NOK';
export function nextContribution(due,unit,count,anchor) {
  if(unit==='week')return addDays(due,7*count);
  for(let i=0;i<count;i++)due=nextMonth(due,anchor);return due;
}
// Creates what each participant owes once the date arrives. Safe to run on every tick and after downtime.
export function collectContributions(db,day=today(),fundId=null) {
  for(const f of db.prepare('SELECT * FROM funds WHERE closed=0 AND active=1 AND next_due<=? AND (? IS NULL OR id=?)').all(day,fundId,fundId)) {
    let due=f.next_due;
    for(let guard=0;due<=day&&guard<60;guard++) {
      for(const p of JSON.parse(f.participants))db.prepare('INSERT OR IGNORE INTO fund_dues(id,fund_id,user_id,amount,due,created) VALUES(?,?,?,?,?,?)').run(id(),f.id,p.user_id,p.amount,due,now());
      due=nextContribution(due,f.interval_unit,f.interval_count,f.anchor_day);
    }
    db.prepare('UPDATE funds SET next_due=? WHERE id=?').run(due,f.id);
  }
}
export function fundsFor(db,h,{full=false}={}) {
  return db.prepare('SELECT * FROM funds WHERE household_id=? ORDER BY closed,created').all(h).map(f=>({...f,participants:JSON.parse(f.participants),
    balance:db.prepare('SELECT COALESCE(SUM(amount),0) AS n FROM fund_entries WHERE fund_id=?').get(f.id).n,
    dues:db.prepare(`SELECT * FROM fund_dues WHERE fund_id=? ORDER BY due DESC,user_id`).all(f.id).filter((d,i)=>full||i<100||['due','sent'].includes(d.status)),
    entries:db.prepare(`SELECT e.*,EXISTS(SELECT 1 FROM fund_entries r WHERE r.reverses=e.id) AS reversed FROM fund_entries e WHERE fund_id=? ORDER BY date DESC,created DESC,rowid DESC ${full?'':'LIMIT 100'}`).all(f.id)}));
}
export function fundBlocksDeparture(db,h,uid) {
  for(const f of db.prepare('SELECT * FROM funds WHERE household_id=? AND closed=0').all(h)) {
    if(f.holder===uid)return 'Transfer or close the shared fund first.';
    if(f.active&&JSON.parse(f.participants).some(p=>p.user_id===uid))return 'Remove this member from the shared fund contributions first.';
    if(db.prepare("SELECT 1 FROM fund_dues WHERE fund_id=? AND user_id=? AND status IN ('due','sent')").get(f.id,uid))return 'Settle outstanding fund contributions first.';
  }
  return null;
}
// Runs inside a transaction. Returns undefined when the route is not a fund route.
export function fundRoute(db,{h,u,route,body,member,audit}) {
  const get=(sql,...a)=>db.prepare(sql).get(...a),run=(sql,...a)=>db.prepare(sql).run(...a);
  const note=()=>{const value=typeof body.note==='string'?body.note.trim():'';if(value.length>500)fail('Notes may contain at most 500 characters.');return value;};
  const entry=(f,amount,party,noteText,on,due=null,reverses=null)=>{const eid=id();run('INSERT INTO fund_entries(id,fund_id,amount,party,note,date,created_by,due_id,reverses,created) VALUES(?,?,?,?,?,?,?,?,?,?)',eid,f.id,amount,party,noteText,on,u.id,due,reverses,now());return eid;};
  const tell=(f,to,key,generic,detail)=>notify(db,{household:h,actor:u.id,to,category:'fund',key:`fund:${f.id}:${key}`,page:'fund',generic,detail});
  function plan(previous) {
    if(body.contributions!==true)return {active:0,unit:previous?.interval_unit||'month',count:previous?.interval_count||1,due:previous?.next_due||today(),anchor:previous?.anchor_day||1,participants:previous?JSON.parse(previous.participants):[]};
    const unit=body.interval_unit,count=Number(body.interval_count),due=date(body.next_due);
    if(!['week','month'].includes(unit)||!Number.isInteger(count)||count<1||count>(unit==='week'?52:12))fail('Choose how often to contribute.');
    const kept=previous&&previous.next_due===due&&previous.active;
    if(!kept&&due<today())fail('The next contribution cannot be in the past.');
    if(!Array.isArray(body.participants)||!body.participants.length||body.participants.length>50||new Set(body.participants.map(p=>p?.user_id)).size!==body.participants.length)fail('Select who contributes.');
    return {active:1,unit,count,due,anchor:kept?previous.anchor_day:Number(due.slice(8)),participants:body.participants.map(p=>({user_id:member(p.user_id),amount:money(p.amount)}))};
  }
  const goal=previous=>body.goal===undefined?previous??null:body.goal===''?null:money(body.goal);
  if(route==='funds') {
    if(get('SELECT COUNT(*) AS n FROM funds WHERE household_id=? AND closed=0',h).n>=10)fail('This household already has 10 shared funds.');
    const name=text(body.name,80),p=plan(),fid=id();
    run('INSERT INTO funds(id,household_id,name,holder,interval_unit,interval_count,next_due,anchor_day,active,participants,goal,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',fid,h,name,u.id,p.unit,p.count,p.due,p.anchor,p.active,JSON.stringify(p.participants),goal(),now());
    const f=get('SELECT * FROM funds WHERE id=?',fid);
    if(body.opening&&!/^0+([.,]0{1,2})?$/.test(body.opening))entry(f,money(body.opening),'Opening balance','',today());
    collectContributions(db,today(),f.id);audit('fund.created',fid);tell(f,everyone(db,h),'created','A shared fund was created.',message`${u.name} created ${name}.`);return {id:fid};
  }
  const dueMatch=route.match(/^dues\/([\w-]+)\/(sent|confirm|reject|waive)$/);
  if(dueMatch) {
    const d=get('SELECT d.* FROM fund_dues d JOIN funds f ON f.id=d.fund_id WHERE d.id=? AND f.household_id=?',dueMatch[1],h);if(!d)fail('Contribution not found.',404);
    const f=get('SELECT * FROM funds WHERE id=?',d.fund_id),holder=f.holder===u.id,own=d.user_id===u.id,action=dueMatch[2],payer=get('SELECT name FROM users WHERE id=?',d.user_id).name;
    const change=(status,...allowed)=>{if(!allowed.includes(d.status))fail('This contribution has already been processed.');run('UPDATE fund_dues SET status=?,updated=? WHERE id=?',status,now(),d.id);};
    if(action==='sent') {
      if(!own)fail('You can only mark your own contribution as paid.',403);
      change('sent','due');tell(f,[f.holder],'sent:'+d.id+':'+now(),'A fund contribution is waiting for confirmation.',message`${u.name} paid ${nok(d.amount)} to ${f.name}. Confirm when it arrives.`);
    } else if(action==='reject'&&own&&!holder)change('due','sent');
    else {
      if(!holder)fail('Only the person holding the fund can do this.',403);
      if(action==='confirm'){change('confirmed','due','sent');entry(f,d.amount,payer,'Contribution',today(),d.id);tell(f,[d.user_id],'confirmed:'+d.id+':'+now(),'Your fund contribution was confirmed.',message`${u.name} confirmed your ${nok(d.amount)} to ${f.name}.`);}
      if(action==='reject'){change('due','sent');tell(f,[d.user_id],'rejected:'+d.id+':'+now(),'A fund contribution was not received.',message`${u.name} has not received your ${nok(d.amount)} to ${f.name}.`);}
      if(action==='waive')change('waived','due');
    }
    audit('fund.contribution.'+action,d.id);return {ok:true};
  }
  const match=route.match(/^funds\/([\w-]+)\/(edit|entry|balance|reverse|transfer|close)$/);if(!match)return undefined;
  const f=get('SELECT * FROM funds WHERE id=? AND household_id=?',match[1],h),action=match[2];if(!f)fail('Fund not found.',404);
  if(f.holder!==u.id)fail('Only the person holding the fund can change it.',403);if(f.closed)fail('This fund is closed.');
  const balance=()=>get('SELECT COALESCE(SUM(amount),0) AS n FROM fund_entries WHERE fund_id=?',f.id).n;
  if(action==='edit') {
    const p=plan(f);run('UPDATE funds SET name=?,interval_unit=?,interval_count=?,next_due=?,anchor_day=?,active=?,participants=?,goal=? WHERE id=?',text(body.name,80),p.unit,p.count,p.due,p.anchor,p.active,JSON.stringify(p.participants),goal(f.goal),f.id);
    collectContributions(db,today(),f.id);tell(f,everyone(db,h),'edited:'+now(),'The shared fund was changed.',message`${u.name} changed the plan for ${f.name}.`);
  }
  if(action==='entry') {
    if(!['in','out'].includes(body.direction))fail('Choose money in or money out.');
    const out=body.direction==='out',amount=money(body.amount),party=text(body.party,120),on=date(body.date);if(on>today())fail('The date cannot be in the future.');
    const eid=entry(f,out?-amount:amount,party,note(),on);tell(f,everyone(db,h),'entry:'+eid,'The shared fund balance changed.',message`${out?'−':'+'}${nok(amount)} ${word(out?'to':'from')} ${party} · ${f.name}`);
  }
  if(action==='balance') {
    const target=typeof body.balance==='string'&&/^0+([.,]0{1,2})?$/.test(body.balance)?0:money(body.balance),difference=target-balance(),reason=text(body.note,500);
    if(!difference)fail('The balance is already '+nok(target)+'.');
    const eid=entry(f,difference,'Balance correction',reason,today());tell(f,everyone(db,h),'entry:'+eid,'The shared fund balance changed.',message`${f.name} was corrected to ${nok(target)}: ${reason}`);
  }
  if(action==='reverse') {
    const e=get('SELECT * FROM fund_entries WHERE id=? AND fund_id=?',body.id??'',f.id);if(!e)fail('Entry not found.',404);
    if(e.reverses||get('SELECT 1 FROM fund_entries WHERE reverses=?',e.id))fail('This entry has already been reversed.');
    if(e.due_id&&!get(`SELECT 1 FROM fund_dues d JOIN members m ON m.user_id=d.user_id
      WHERE d.id=? AND d.fund_id=? AND m.household_id=?`,e.due_id,f.id,h))
      fail('This member has left. Record a balance correction instead.');
    entry(f,-e.amount,'Reversed: '+e.party.slice(0,100),'',today(),null,e.id);if(e.due_id)run("UPDATE fund_dues SET status='due',updated=? WHERE id=?",now(),e.due_id);
  }
  if(action==='transfer'){const target=member(body.user_id);if(target===u.id)fail('Choose another member.');run('UPDATE funds SET holder=? WHERE id=?',target,f.id);tell(f,everyone(db,h),'holder:'+now(),'The shared fund has a new holder.',message`${get('SELECT name FROM users WHERE id=?',target).name} now holds ${f.name}.`);}
  if(action==='close') {
    if(balance()!==0)fail('Record where the remaining balance goes before closing the fund.');
    if(get("SELECT 1 FROM fund_dues WHERE fund_id=? AND status='sent'",f.id))fail('Confirm or reject sent contributions first.');
    run("UPDATE fund_dues SET status='waived',updated=? WHERE fund_id=? AND status='due'",now(),f.id);run('UPDATE funds SET closed=1,active=0 WHERE id=?',f.id);
  }
  audit('fund.'+action,f.id);return {ok:true};
}
