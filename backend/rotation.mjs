import {addDays,now,today} from './domain.mjs';

// A rotation is an ordered list of slots. `turn` is the slot being served now, even when somebody else does it.
// `owed` maps a slot to the person who covers that slot once, so an accepted swap is paid back automatically.
export function advance({rotation,turn,assignee,owed={},available=()=>true}) {
  const debts={...owed};
  if(!rotation.length)return {assignee,turn:null,owed:{}};
  const start=rotation.indexOf(rotation.includes(turn)?turn:assignee);
  const alternatives=rotation.some(uid=>uid!==assignee&&available(uid));
  for(let step=1;step<=rotation.length;step++) {
    const slot=rotation[(start+step)%rotation.length],person=rotation.includes(debts[slot])?debts[slot]:slot;
    if(!available(person)||(alternatives&&person===assignee))continue;
    delete debts[slot];return {assignee:person,turn:slot,owed:debts};
  }
  // A debt must not force consecutive turns when another member is available.
  const spare=rotation.find(uid=>uid!==assignee&&available(uid))||rotation.find(available);
  if(spare)return {assignee:spare,turn:spare,owed:debts};
  // Everybody is away: keep the order instead of losing the chore.
  const slot=rotation[(start+1)%rotation.length];delete debts[slot];return {assignee:slot,turn:slot,owed:debts};
}
export function leastBusy({rotation,assignee,doer,load,available=()=>true}) {
  let pool=rotation.filter(available);if(!pool.length)pool=rotation;
  const rested=pool.filter(uid=>uid!==doer);if(rested.length)pool=rested;
  const start=rotation.indexOf(assignee),distance=uid=>(rotation.indexOf(uid)-start-1+rotation.length*2)%rotation.length;
  const pick=[...pool].sort((a,b)=>(load[a]||0)-(load[b]||0)||distance(a)-distance(b))[0];
  return {assignee:pick,turn:pick,owed:{}};
}
export function swapDebt(owed,from,to,rotation) {
  const debts={...owed};
  if(debts[from]===to)delete debts[from]; // Swapping back cancels the earlier swap.
  else if(rotation.includes(to)&&!debts[to])debts[to]=from;
  return debts;
}
const awayUntil=(db,h)=>Object.fromEntries(db.prepare('SELECT user_id,until FROM absences WHERE household_id=?').all(h).map(r=>[r.user_id,r.until]));
function currentRotation(db,chore){const members=new Set(db.prepare('SELECT user_id FROM members WHERE household_id=?').all(chore.household_id).map(m=>m.user_id));return JSON.parse(chore.rotation).filter(uid=>members.has(uid));}
export function householdLoad(db,h) {
  const load={};
  for(const r of db.prepare('SELECT COALESCE(completed_by,assignee) AS uid,COUNT(*) AS n FROM chores WHERE household_id=? AND done=1 AND completed_at>? GROUP BY uid').all(h,now()-30*86400000))load[r.uid]=(load[r.uid]||0)+r.n;
  for(const r of db.prepare('SELECT assignee AS uid,COUNT(*) AS n FROM chores WHERE household_id=? AND done=0 GROUP BY uid').all(h))load[r.uid]=(load[r.uid]||0)+r.n;
  return load;
}
function nextDue(chore) {
  let due=addDays(chore.due,chore.repeat_days);const day=today();while(due<day)due=addDays(due,chore.repeat_days);
  return due;
}
export function nextOccurrence(db,chore,doer=chore.assignee) {
  const due=nextDue(chore);
  const rotation=currentRotation(db,chore),away=awayUntil(db,chore.household_id),available=uid=>!(away[uid]>=due);
  const regular=chore.turn&&db.prepare('SELECT 1 FROM members WHERE household_id=? AND user_id=?').get(chore.household_id,chore.turn)?chore.turn:chore.assignee;
  const next=!rotation.length?{assignee:regular,turn:regular,owed:{}}:chore.rotation_mode==='fair'?leastBusy({rotation,assignee:chore.assignee,doer,load:householdLoad(db,chore.household_id),available}):advance({rotation,turn:chore.turn,assignee:chore.assignee,owed:JSON.parse(chore.owed),available});
  return {...next,due,rotation};
}
export function upcomingTurns(db,chore,count=4) {
  if(chore.done||!chore.repeat_days||chore.rotation_mode==='fair')return [];
  const rotation=currentRotation(db,chore),away=awayUntil(db,chore.household_id);if(rotation.length<2)return [];
  let state={assignee:chore.assignee,turn:chore.turn,owed:JSON.parse(chore.owed)},due=chore.due;const turns=[];
  for(let i=0;i<count;i++){due=i===0?nextDue(chore):addDays(due,chore.repeat_days);const on=due;state=advance({...state,rotation,available:uid=>!(away[uid]>=on)});turns.push({user_id:state.assignee,due});}
  return turns;
}
// Going away passes on rotating chores that would fall due before the person is back.
export function handOver(db,h,uid,until) {
  const moved=[],away=awayUntil(db,h);
  for(const c of db.prepare('SELECT * FROM chores WHERE household_id=? AND done=0 AND assignee=? AND repeat_days>0 AND due<=?').all(h,uid,until)) {
    const rotation=currentRotation(db,c),available=x=>x!==uid&&!(away[x]>=c.due);if(!rotation.some(available))continue;
    const next=c.rotation_mode==='fair'?leastBusy({rotation,assignee:uid,doer:uid,load:householdLoad(db,h),available}):advance({rotation,turn:c.turn,assignee:uid,owed:JSON.parse(c.owed),available});
    if(next.assignee===uid)continue;
    db.prepare('UPDATE chores SET assignee=?,turn=?,owed=?,swap_to=NULL WHERE id=?').run(next.assignee,next.turn,JSON.stringify(next.owed),c.id);moved.push({chore:c,assignee:next.assignee});
  }
  return moved;
}
