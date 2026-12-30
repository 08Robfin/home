import {date,fail,hash,id,now,text,today} from './domain.mjs';
import {fundsFor} from './funds.mjs';

export function once(db,h,uid,route,body,fn){
  const key=body.requestId;
  if(key===undefined)return fn();
  if(typeof key!=='string'||!/^[\w-]{12,80}$/.test(key))fail('Invalid request identifier.');
  const args=[h,uid,key],digest=hash(route+JSON.stringify(body));
  const old=db.prepare('SELECT digest,result FROM saved_requests WHERE household_id=? AND user_id=? AND request_id=?').get(...args);
  if(old){
    if(old.digest!==digest)fail('This request has already been saved. Check your ledger.',409);
    return JSON.parse(old.result);
  }
  const value=fn();
  if(value)db.prepare('INSERT INTO saved_requests VALUES(?,?,?,?,?)').run(...args,digest,JSON.stringify(value));
  return value;
}
export const cleanAudit=rows=>rows.map(a=>a.action==='invitation.sent'?{...a,record_id:null}:a);
export function expensesFor(db,h,compact,offset=0){
  // Keep every actionable entry, including payments awaiting confirmation, in the main view.
  const open=`e.voided=0 AND EXISTS(SELECT 1 FROM shares s WHERE s.expense_id=e.id AND s.user_id<>e.payer
    AND s.amount>COALESCE((SELECT SUM(amount) FROM settlements t WHERE t.expense_id=e.id AND t.payer=s.user_id AND t.status='confirmed'),0))`;
  const order=' ORDER BY e.created DESC,e.rowid DESC';
  const rows=filter=>db.prepare('SELECT e.* FROM expenses e WHERE e.household_id=? '+filter).all(h);
  const active=compact&&offset===0?rows('AND '+open+order):[];
  const past=rows((compact?'AND NOT ('+open+')':'')+order+(compact?' LIMIT 31 OFFSET '+offset:''));
  const more=compact&&past.length>30;
  const shares=db.prepare('SELECT * FROM shares WHERE expense_id=?'),payments=db.prepare(`SELECT s.id,s.expense_id,s.payer,s.amount,CASE WHEN d.withdrawn IS NULL THEN s.status ELSE 'withdrawn' END AS status,s.created,s.confirmed,COALESCE(d.batch,s.id) AS batch
    FROM settlements s LEFT JOIN settlement_details d ON d.settlement_id=s.id WHERE s.expense_id=? ORDER BY s.created`),receipt=db.prepare('SELECT 1 FROM receipts WHERE expense_id=?');
  const pics=db.prepare("SELECT picture FROM item_pictures WHERE household_id=? AND kind='expense' AND series=?");
  const expenses=active.concat(more?past.slice(0,30):past).map(e=>({...e,shares:shares.all(e.id),settlements:payments.all(e.id),receipt:!!receipt.get(e.id),picture:pics.get(h,e.template_id||e.id)?.picture}));
  return {expenses,more:more?offset+30:null};
}
// A completion can be undone for a week, as long as nobody has touched the turn it created.
export function undoable(db,chore,uid){
  if(!chore.done||chore.completed_by!==uid||!(chore.completed_at>now()-7*86400000))return null;
  const made=db.prepare('SELECT * FROM chore_completions WHERE chore_id=?').get(chore.id);
  if(!made)return null;
  if(made.next_id&&JSON.stringify(db.prepare('SELECT * FROM chores WHERE id=?').get(made.next_id))!==made.next_row)return null;
  return made;
}
export function archive(db,h,params){
  const from=date(params.get('from')||'2000-01-01'),to=date(params.get('to')||'2100-12-31');
  if(from>to)fail('Choose an end date after the start date.');
  const between=d=>d>=from&&d<=to;
  const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo'});
  const created=r=>between(fmt.format(new Date(r.created)));
  const all=table=>db.prepare('SELECT * FROM '+table+' WHERE household_id=?').all(h);
  const funds=fundsFor(db,h,{full:true}).map(f=>({...f,dues:f.dues.filter(d=>between(d.due)),entries:f.entries.filter(e=>between(e.date)),balanceAtExport:f.balance}));
  return {household:db.prepare('SELECT * FROM households WHERE id=?').get(h),from,to,
    members:db.prepare('SELECT u.id,u.name FROM users u JOIN members m ON m.user_id=u.id WHERE m.household_id=?').all(h),
    bills:all('bills').map(b=>({...b,shares:JSON.parse(b.shares)})),expenses:expensesFor(db,h,false).expenses.filter(e=>between(e.due)),
    chores:all('chores').filter(c=>between(c.due)),shopping:all('shopping').filter(created),rules:all('rules').sort((a,b)=>a.position-b.position),funds,audit:cleanAudit(all('audit').filter(created))};
}
export function ledger(db,h,fid,params){
  if(!db.prepare('SELECT 1 FROM funds WHERE id=? AND household_id=?').get(fid,h))fail('Fund not found.',404);
  const month=params.get('month')||today().slice(0,7),start=date(month+'-01');
  const offset=pageOffset(params),person=params.get('person')||'',direction=params.get('direction');
  const totals=db.prepare(`SELECT coalesce(sum(case when date<? then amount else 0 end),0) opening,
    coalesce(sum(case when date>=? and amount>0 then amount else 0 end),0) incoming,
    coalesce(sum(case when date>=? and amount<0 then -amount else 0 end),0) outgoing
    FROM fund_entries WHERE fund_id=? AND date<date(?,'+1 month')`).get(start,start,start,fid,start);
  const rows=db.prepare(`SELECT * FROM fund_entries WHERE fund_id=? AND date>=? AND date<date(?,'+1 month')
    AND instr(lower(party),lower(?))>0 ${direction==='in'?'AND amount>0':direction==='out'?'AND amount<0':''}
    ORDER BY date DESC,created DESC,rowid DESC LIMIT 31 OFFSET ?`).all(fid,start,start,person,offset);
  const months=db.prepare('SELECT DISTINCT substr(date,1,7) AS month FROM fund_entries WHERE fund_id=? ORDER BY month DESC').all(fid).map(r=>r.month);
  return {month,months,...totals,entries:rows.slice(0,30),more:rows.length>30?offset+30:null};
}
export function pageOffset(params){
  const n=Number(params.get('offset')||0);
  if(!Number.isSafeInteger(n)||n<0)fail('Invalid page.');
  return n;
}
export function shop(db,h,u,route,body,method){
  const get=key=>db.prepare('SELECT * FROM shopping WHERE household_id=? AND id=?').get(h,key);
  const key=route.split('/')[1],run=(sql,...args)=>db.prepare(sql).run(...args);
  const change=(verb,rows)=>{
    if(!rows.length)return {ok:true};
    const undo=id();
    run('INSERT INTO shopping_undo VALUES(?,?,?,?,?,?)',undo,h,u.id,verb,JSON.stringify(rows),now()+60000);
    return {ok:true,undo};
  };
  run('DELETE FROM shopping_undo WHERE expires<?',now());
  if(key==='undo'&&method==='POST'){
    const entry=db.prepare('SELECT * FROM shopping_undo WHERE id=? AND household_id=? AND user_id=?').get(body.undo,h,u.id);
    if(!entry)fail('Undo has expired.',409);
    for(const row of JSON.parse(entry.items)){
      if(entry.action==='remove'){
        if(get(row.id))fail('This item has changed.',409);
        run('INSERT INTO shopping VALUES(?,?,?,?,?,?,?)',row.id,h,row.title,row.quantity,row.checked,row.created_by,row.created);
      }else{
        if(get(row.id)?.checked!==1-row.checked)fail('This item has changed.',409);
        run('UPDATE shopping SET checked=? WHERE id=? AND household_id=?',row.checked,row.id,h);
      }
    }
    run('DELETE FROM shopping_undo WHERE id=?',entry.id);return {ok:true};
  }
  if(key==='clear'&&method==='POST'){
    const rows=db.prepare('SELECT * FROM shopping WHERE household_id=? AND checked=1').all(h);
    run('DELETE FROM shopping WHERE household_id=? AND checked=1',h);
    return change('remove',rows);
  }
  const row=get(key);if(!row)fail('Item no longer on the list.',404);
  if(method==='DELETE'){
    run('DELETE FROM shopping WHERE household_id=? AND id=?',h,key);
    return change('remove',[row]);
  }
  if(body.toggle===true){
    if(typeof body.checked!=='boolean')fail('Choose a status.');
    if(row.checked===Number(body.checked))return {ok:true};
    run('UPDATE shopping SET checked=? WHERE id=? AND household_id=?',Number(body.checked),key,h);
    return change('toggle',[row]);
  }
  if(body.previous&&(row.title!==body.previous.title||row.quantity!==body.previous.quantity))fail('Someone edited this item. Refresh before trying again.',409);
  const title=text(body.title,160),qty=body.quantity?text(body.quantity,40):'';
  run('UPDATE shopping SET title=?,quantity=?,checked=? WHERE id=? AND household_id=?',title,qty,body.previous?row.checked:Number(!!body.checked),key,h);
  remember(db,h,title,qty);return {ok:true};
}
export function remember(db,h,title,quantity){
  db.prepare('INSERT OR REPLACE INTO shopping_recent VALUES(?,?,?,?)').run(h,title,quantity,now());
  db.prepare('DELETE FROM shopping_recent WHERE household_id=? AND title NOT IN (SELECT title FROM shopping_recent WHERE household_id=? ORDER BY updated DESC LIMIT 30)').run(h,h);
}
