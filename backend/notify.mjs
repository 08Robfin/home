import {translate} from './messages.mjs';
import {today} from './domain.mjs';
import {queuePush} from './push.mjs';

export const CATEGORIES=['expenses','chores','fund','shopping','house'];
// What this person can act on now, across households. Drives the Home Screen icon badge.
export function attention(db,uid) {
  const n=(sql,...args)=>db.prepare(sql).get(...args).n,day=today();
  return n('SELECT COUNT(*) AS n FROM chores c JOIN members m ON m.household_id=c.household_id AND m.user_id=? WHERE c.done=0 AND ((c.assignee=? AND c.due<=?) OR c.swap_to=?)',uid,uid,day,uid)
    +n(`SELECT COUNT(*) AS n FROM expenses e JOIN shares s ON s.expense_id=e.id AND s.user_id=? JOIN members m ON m.household_id=e.household_id AND m.user_id=s.user_id WHERE e.payer<>s.user_id AND e.voided=0 AND e.due<=? AND s.amount>COALESCE((SELECT SUM(t.amount) FROM settlements t WHERE t.expense_id=e.id AND t.payer=s.user_id AND t.status IN ('sent','confirmed')),0)`,uid,day)
    +n("SELECT COUNT(*) AS n FROM settlements t JOIN expenses e ON e.id=t.expense_id JOIN members m ON m.household_id=e.household_id AND m.user_id=e.payer WHERE e.payer=? AND t.status='sent'",uid)
    +n("SELECT COUNT(*) AS n FROM fund_dues d JOIN funds f ON f.id=d.fund_id WHERE (d.user_id=? AND d.status='due') OR (f.holder=? AND d.user_id<>? AND d.status='sent')",uid,uid,uid);
}
// Queues one push per device. Names, titles and amounts are included only for people who asked for them.
export function notify(db,{household,actor=null,to,category,key,page,generic,detail}) {
  if(!CATEGORIES.includes(category))throw new Error('Unknown notification category');
  const house=db.prepare('SELECT name FROM households WHERE id=?').get(household);
  for(const uid of new Set(to)) {
    if(uid===actor)continue;
    const u=db.prepare('SELECT u.* FROM users u JOIN members m ON m.user_id=u.id AND m.household_id=? WHERE u.id=?').get(household,uid);
    if(!u||!u['notify_'+category])continue;
    const payload={title:u.notify_details?house.name.slice(0,80):'Home.',body:translate(u.language,u.notify_details?detail:generic).slice(0,300),tag:'home-'+category+'-'+key.split(':')[1].slice(0,40),url:`/#open=${page}&h=${household}`,badge:attention(db,uid)};
    for(const sub of db.prepare('SELECT id FROM push_subscriptions WHERE user_id=?').all(uid))queuePush(db,sub.id,`event:${key}:${uid}:${sub.id}`,payload);
  }
}
export const everyone=(db,h)=>db.prepare('SELECT user_id FROM members WHERE household_id=?').all(h).map(m=>m.user_id);

// Drops a queued event. Returns true when someone may already have received it.
export function withdrawEvent(db,key) {
  const prefix='event:'+key+':',match='substr(event_key,1,length(?))=?';
  const seen=!!db.prepare(`SELECT 1 FROM push_outbox WHERE ${match} AND status IN ('sent','processing')`).get(prefix,prefix);
  db.prepare(`UPDATE push_outbox SET status='failed',payload='',error='Event withdrawn' WHERE ${match} AND status IN ('pending','processing')`).run(prefix,prefix);
  return seen;
}
// Call within the preference or membership transaction. In-flight requests
// cannot be recalled, but their replies must not requeue a cancelled event.
export function cancelEvents(db,uid,{household,category}={}) {
  const match=household?"AND substr(json_extract(payload,'$.url'), -length(?)) = ?":
    category?"AND json_extract(payload,'$.tag') GLOB ?":'';
  const args=household?['&h='+household,'&h='+household]:category?['home-'+category+'-*']:[];
  db.prepare(`UPDATE push_outbox SET status='failed',payload='',error='Event cancelled'
    WHERE subscription_id IN (SELECT id FROM push_subscriptions WHERE user_id=?)
    AND status IN ('pending','processing') AND event_key LIKE 'event:%'
    AND json_valid(payload) ${match}`).run(uid,...args);
}
