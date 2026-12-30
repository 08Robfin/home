import {translate} from './messages.mjs';
import {addDays,enqueue} from './domain.mjs';
import {queuePush} from './push.mjs';
import {attention} from './notify.mjs';

export function localSchedule(instant,zone) {
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(instant);
  const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return {day:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};
}
export function scheduleReminders(db,origin,instant=new Date()) {
  for(const u of db.prepare('SELECT * FROM users WHERE verified=1 AND (reminders=1 OR EXISTS(SELECT 1 FROM push_subscriptions s WHERE s.user_id=users.id))').all()) {
    const tr=key=>translate(u.language,key);
    const local=localSchedule(instant,u.reminder_zone);
    for(const category of ['chore','payment']){
      const plural=category==='chore'?'chores':'payments';
      if(!u['reminder_'+plural]||local.time<u[category+'_reminder_time'])continue;
      const target=addDays(local.day,u[category+'_reminder_days']);
      const due=d=>d===target||u.reminder_overdue&&d<local.day;
      const lines=[],homes=new Set();
      if(category==='chore')for(const c of db.prepare('SELECT c.* FROM chores c JOIN members m ON m.household_id=c.household_id AND m.user_id=? WHERE c.assignee=? AND c.done=0').all(u.id,u.id).filter(c=>due(c.due))){homes.add(c.household_id);lines.push(tr('Chore: ')+c.title+' — '+c.due);}
      else {
        const bills=db.prepare(`SELECT e.*,s.amount-COALESCE((SELECT SUM(t.amount) FROM settlements t WHERE t.expense_id=e.id AND t.payer=? AND t.status IN ('sent','confirmed')),0) AS remaining FROM expenses e JOIN shares s ON s.expense_id=e.id JOIN members m ON m.household_id=e.household_id AND m.user_id=? WHERE s.user_id=? AND e.payer<>? AND e.voided=0`).all(u.id,u.id,u.id,u.id).filter(e=>e.remaining>0&&due(e.due));
        // Remind about future templates without creating a charge early.
        for(const b of db.prepare('SELECT b.* FROM bills b JOIN members m ON m.household_id=b.household_id AND m.user_id=? WHERE b.active=1 AND b.payer<>? AND b.next_due=? AND NOT EXISTS(SELECT 1 FROM expenses e WHERE e.template_id=b.id AND e.due=b.next_due)').all(u.id,u.id,target)){
          const share=JSON.parse(b.shares).find(s=>s.user_id===u.id);if(share?.amount>0)bills.push({...b,due:b.next_due,remaining:share.amount});
        }
        for(const d of db.prepare("SELECT d.due,d.amount,f.name,f.household_id FROM fund_dues d JOIN funds f ON f.id=d.fund_id JOIN members m ON m.household_id=f.household_id AND m.user_id=d.user_id WHERE d.user_id=? AND d.status='due'").all(u.id).filter(d=>due(d.due)))bills.push({household_id:d.household_id,title:d.name,due:d.due,remaining:d.amount});
        for(const f of db.prepare('SELECT f.* FROM funds f JOIN members m ON m.household_id=f.household_id AND m.user_id=? WHERE f.closed=0 AND f.active=1 AND f.next_due=? AND NOT EXISTS(SELECT 1 FROM fund_dues d WHERE d.fund_id=f.id AND d.user_id=? AND d.due=f.next_due)').all(u.id,target,u.id)){
          const share=JSON.parse(f.participants).find(p=>p.user_id===u.id);if(share)bills.push({household_id:f.household_id,title:f.name,due:f.next_due,remaining:share.amount});
        }
        for(const b of bills)homes.add(b.household_id);
        for(const b of bills)lines.push(tr('Payment: ')+b.title+' — '+(b.remaining/100).toFixed(2)+' NOK — '+b.due);
      }
      if(!lines.length)continue;
      const targetUrl=homes.size===1?'/#open='+plural+'&h='+[...homes][0]:'/#open=overview';
      const legacyKey='reminder:'+u.id+':'+local.day,key=legacyKey+':'+plural;
      // A combined digest from before this upgrade must not be re-sent as two new digests.
      if(u.reminders&&!u.email_unconfirmed&&!db.prepare('SELECT 1 FROM mail WHERE event_key=?').get(legacyKey))enqueue(db,{key,to:u.email,subject:tr('Your Home. '+category+' reminders'),body:[...lines,'',origin+targetUrl,'',tr('Manage reminders in Settings on Home.')].join('\n')});
      for(const sub of db.prepare('SELECT id FROM push_subscriptions WHERE user_id=?').all(u.id))if(!db.prepare('SELECT 1 FROM push_outbox WHERE event_key=?').get(legacyKey+':'+sub.id))queuePush(db,sub.id,key+':'+sub.id,{title:'Home.',body:tr('You have '+category+' reminders. Open Home. to view them.'),tag:'home-'+plural,url:targetUrl,badge:attention(db,u.id)});
    }

  }
}
