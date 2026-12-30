import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openDb(path = process.env.DATABASE_PATH || './data/home.sqlite') {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password TEXT NOT NULL,verified INTEGER NOT NULL DEFAULT 0,reminders INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS tokens(hash TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL,email TEXT NOT NULL,household_id TEXT,expires INTEGER NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS households(id TEXT PRIMARY KEY,name TEXT NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS members(household_id TEXT NOT NULL REFERENCES households(id),user_id TEXT NOT NULL REFERENCES users(id),role TEXT NOT NULL CHECK(role IN ('owner','admin','member')),PRIMARY KEY(household_id,user_id));
    CREATE UNIQUE INDEX IF NOT EXISTS one_owner ON members(household_id) WHERE role='owner';
    CREATE TABLE IF NOT EXISTS pictures(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,data BLOB NOT NULL,updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS chores(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),title TEXT NOT NULL,assignee TEXT NOT NULL REFERENCES users(id),due TEXT NOT NULL,repeat_days INTEGER NOT NULL DEFAULT 0,rotation TEXT NOT NULL DEFAULT '[]',done INTEGER NOT NULL DEFAULT 0,swap_to TEXT REFERENCES users(id),parent_id TEXT,created INTEGER NOT NULL);
    CREATE UNIQUE INDEX IF NOT EXISTS chore_occurrence ON chores(parent_id,due) WHERE parent_id IS NOT NULL;
    CREATE TABLE IF NOT EXISTS expenses(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),title TEXT NOT NULL,category TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),payer TEXT NOT NULL REFERENCES users(id),kind TEXT NOT NULL CHECK(kind IN ('purchase','bill')),due TEXT NOT NULL,method TEXT NOT NULL,note TEXT NOT NULL,created INTEGER NOT NULL,created_by TEXT NOT NULL REFERENCES users(id),voided INTEGER NOT NULL DEFAULT 0,template_id TEXT);
    CREATE UNIQUE INDEX IF NOT EXISTS bill_occurrence ON expenses(template_id,due) WHERE template_id IS NOT NULL;
    CREATE TABLE IF NOT EXISTS shares(expense_id TEXT NOT NULL REFERENCES expenses(id),user_id TEXT NOT NULL REFERENCES users(id),amount INTEGER NOT NULL CHECK(amount>=0),PRIMARY KEY(expense_id,user_id));
    CREATE TABLE IF NOT EXISTS settlements(id TEXT PRIMARY KEY,expense_id TEXT NOT NULL REFERENCES expenses(id),payer TEXT NOT NULL REFERENCES users(id),amount INTEGER NOT NULL CHECK(amount>0),status TEXT NOT NULL CHECK(status IN ('sent','confirmed','rejected')),created INTEGER NOT NULL,confirmed INTEGER);
    CREATE TABLE IF NOT EXISTS bills(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),title TEXT NOT NULL,category TEXT NOT NULL,amount INTEGER NOT NULL,payer TEXT NOT NULL,shares TEXT NOT NULL,method TEXT NOT NULL,note TEXT NOT NULL,next_due TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL,anchor_day INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS receipts(expense_id TEXT PRIMARY KEY REFERENCES expenses(id),mime TEXT NOT NULL,data BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS shopping(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),title TEXT NOT NULL,quantity TEXT NOT NULL,checked INTEGER NOT NULL DEFAULT 0,created_by TEXT NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,household_id TEXT NOT NULL,actor TEXT NOT NULL,action TEXT NOT NULL,record_id TEXT NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS mail(id TEXT PRIMARY KEY,event_key TEXT UNIQUE NOT NULL,recipient TEXT NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,next_attempt INTEGER NOT NULL,created INTEGER NOT NULL,provider_id TEXT,error TEXT);
    CREATE TABLE IF NOT EXISTS rate_limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS chore_household ON chores(household_id,due);
    CREATE INDEX IF NOT EXISTS expense_household ON expenses(household_id,created);
    CREATE INDEX IF NOT EXISTS token_expiry ON tokens(expires);
    CREATE TABLE IF NOT EXISTS push_config(id INTEGER PRIMARY KEY CHECK(id=1),private_jwk TEXT NOT NULL,public_key TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS push_subscriptions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,endpoint TEXT UNIQUE NOT NULL,p256dh TEXT NOT NULL,auth TEXT NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS push_outbox(id TEXT PRIMARY KEY,event_key TEXT UNIQUE NOT NULL,subscription_id TEXT NOT NULL REFERENCES push_subscriptions(id) ON DELETE CASCADE,payload TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,next_attempt INTEGER NOT NULL,created INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',error TEXT);
    CREATE INDEX IF NOT EXISTS push_ready ON push_outbox(status,next_attempt);
    CREATE TABLE IF NOT EXISTS absences(household_id TEXT NOT NULL REFERENCES households(id),user_id TEXT NOT NULL REFERENCES users(id),until TEXT NOT NULL,PRIMARY KEY(household_id,user_id));
    CREATE TABLE IF NOT EXISTS rules(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),title TEXT NOT NULL,body TEXT NOT NULL,position INTEGER NOT NULL,created_by TEXT NOT NULL REFERENCES users(id),created INTEGER NOT NULL,updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS funds(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),name TEXT NOT NULL,holder TEXT NOT NULL REFERENCES users(id),interval_unit TEXT NOT NULL CHECK(interval_unit IN ('week','month')),interval_count INTEGER NOT NULL,next_due TEXT NOT NULL,anchor_day INTEGER NOT NULL,active INTEGER NOT NULL DEFAULT 1,participants TEXT NOT NULL,closed INTEGER NOT NULL DEFAULT 0,goal INTEGER CHECK(goal>0),created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS fund_dues(id TEXT PRIMARY KEY,fund_id TEXT NOT NULL REFERENCES funds(id),user_id TEXT NOT NULL REFERENCES users(id),amount INTEGER NOT NULL CHECK(amount>0),due TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'due' CHECK(status IN ('due','sent','confirmed','waived')),created INTEGER NOT NULL,updated INTEGER,UNIQUE(fund_id,user_id,due));
    CREATE TABLE IF NOT EXISTS fund_entries(id TEXT PRIMARY KEY,fund_id TEXT NOT NULL REFERENCES funds(id),amount INTEGER NOT NULL CHECK(amount<>0),party TEXT NOT NULL,note TEXT NOT NULL,date TEXT NOT NULL,created_by TEXT NOT NULL REFERENCES users(id),due_id TEXT REFERENCES fund_dues(id),reverses TEXT UNIQUE REFERENCES fund_entries(id),created INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS settlement_expense ON settlements(expense_id,payer,status);
    CREATE INDEX IF NOT EXISTS audit_household ON audit(household_id,id);
    CREATE TABLE IF NOT EXISTS saved_requests(household_id TEXT,user_id TEXT,request_id TEXT,digest TEXT,result TEXT,PRIMARY KEY(household_id,user_id,request_id));
    CREATE TABLE IF NOT EXISTS shopping_undo(id TEXT PRIMARY KEY,household_id TEXT,user_id TEXT,action TEXT,items TEXT,expires INTEGER);
    CREATE TABLE IF NOT EXISTS shopping_recent(household_id TEXT,title TEXT,quantity TEXT,updated INTEGER,PRIMARY KEY(household_id,title));
    CREATE TABLE IF NOT EXISTS invite_status(household_id TEXT,email TEXT,state TEXT,expires INTEGER,PRIMARY KEY(household_id,email));
    INSERT OR IGNORE INTO invite_status SELECT household_id,email,'pending',expires FROM tokens WHERE kind='invite';
    CREATE TABLE IF NOT EXISTS item_pictures(
      household_id TEXT NOT NULL REFERENCES households(id),kind TEXT NOT NULL,series TEXT NOT NULL,
      picture TEXT NOT NULL,PRIMARY KEY(household_id,kind,series));
    CREATE TABLE IF NOT EXISTS removed_chores(
      id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),
      snapshot TEXT NOT NULL,removed_by TEXT NOT NULL REFERENCES users(id),removed_at INTEGER NOT NULL);
    -- Kept apart from chores and settlements so an older version can still use the same database.
    CREATE TABLE IF NOT EXISTS chore_completions(chore_id TEXT PRIMARY KEY,household_id TEXT NOT NULL,next_id TEXT,next_row TEXT);
    CREATE TABLE IF NOT EXISTS settlement_details(settlement_id TEXT PRIMARY KEY,batch TEXT NOT NULL,withdrawn INTEGER);
    CREATE INDEX IF NOT EXISTS settlement_batch ON settlement_details(batch);
    CREATE INDEX IF NOT EXISTS fund_household ON funds(household_id);
    CREATE INDEX IF NOT EXISTS fund_entry_fund ON fund_entries(fund_id,date);
  `);
  // Additive, restart-safe migration for existing installations; defaults preserve opt-in state.
  const columns=new Set(db.prepare('PRAGMA table_info(users)').all().map(c=>c.name));
  for(const [name,definition] of Object.entries({reminder_days:'INTEGER NOT NULL DEFAULT 0',reminder_time:"TEXT NOT NULL DEFAULT '09:00'",reminder_zone:"TEXT NOT NULL DEFAULT 'Europe/Oslo'",reminder_chores:'INTEGER NOT NULL DEFAULT 1',reminder_payments:'INTEGER NOT NULL DEFAULT 1',reminder_overdue:'INTEGER NOT NULL DEFAULT 0'}))if(!columns.has(name))db.exec(`ALTER TABLE users ADD COLUMN ${name} ${definition}`);
  transaction(db,()=>{
    for(const category of ['chore','payment'])for(const [suffix,definition,legacy] of [['days','INTEGER NOT NULL DEFAULT 0','reminder_days'],['time',"TEXT NOT NULL DEFAULT '09:00'",'reminder_time']]){
      const name=`${category}_reminder_${suffix}`;
      if(!columns.has(name)){db.exec(`ALTER TABLE users ADD COLUMN ${name} ${definition}`);db.exec(`UPDATE users SET ${name}=${legacy}`);}
    }
  });
  transaction(db,()=>{
    const additions={users:{notify_expenses:'INTEGER NOT NULL DEFAULT 1',notify_chores:'INTEGER NOT NULL DEFAULT 1',notify_fund:'INTEGER NOT NULL DEFAULT 1',notify_shopping:'INTEGER NOT NULL DEFAULT 1',notify_house:'INTEGER NOT NULL DEFAULT 1',notify_details:'INTEGER NOT NULL DEFAULT 0',vipps:'TEXT',email_unconfirmed:'INTEGER NOT NULL DEFAULT 0',language:'TEXT'},
      chores:{rotation_mode:"TEXT NOT NULL DEFAULT 'order'",turn:'TEXT',owed:"TEXT NOT NULL DEFAULT '{}'",completed_by:'TEXT',completed_at:'INTEGER',swap_id:'TEXT',swap_for:'TEXT'}};
    for(const [table,fields] of Object.entries(additions)){const existing=new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(c=>c.name));for(const [name,definition] of Object.entries(fields))if(!existing.has(name))db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);}
    // Changing either side invalidates a pending trade, including changes by older clients.
    db.exec(`
      CREATE INDEX IF NOT EXISTS chore_swap_for ON chores(swap_for) WHERE swap_for IS NOT NULL;
      CREATE TRIGGER IF NOT EXISTS clear_swap_fields AFTER UPDATE OF swap_to ON chores
      WHEN NEW.swap_to IS NULL AND (NEW.swap_id IS NOT NULL OR NEW.swap_for IS NOT NULL)
      BEGIN UPDATE chores SET swap_id=NULL,swap_for=NULL WHERE id=NEW.id; END;
      CREATE TRIGGER IF NOT EXISTS expire_changed_swap AFTER UPDATE OF assignee,title,due,done,repeat_days,rotation,rotation_mode ON chores
      BEGIN UPDATE chores SET swap_to=NULL,swap_for=NULL,swap_id=NULL WHERE (id=NEW.id OR swap_for=NEW.id) AND swap_to IS NOT NULL; END;
      CREATE TRIGGER IF NOT EXISTS expire_deleted_swap AFTER DELETE ON chores
      BEGIN UPDATE chores SET swap_to=NULL,swap_for=NULL,swap_id=NULL WHERE swap_for=OLD.id; END;
      CREATE TRIGGER IF NOT EXISTS expire_conflicting_swap AFTER UPDATE OF swap_to ON chores WHEN NEW.swap_to IS NOT NULL
      BEGIN UPDATE chores SET swap_to=NULL,swap_for=NULL,swap_id=NULL WHERE swap_for=NEW.id; END;
    `);
  });
  return db;
}
export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const value=fn(); db.exec('COMMIT'); return value; }
  catch(e) { db.exec('ROLLBACK'); throw e; }
}
