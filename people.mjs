export function people(db){
 const q=s=>db.prepare(s)
 db.exec(`
 CREATE TABLE IF NOT EXISTS staff(uid INTEGER PRIMARY KEY REFERENCES users(id),code TEXT UNIQUE COLLATE NOCASE,department TEXT,title TEXT,joined TEXT);
 CREATE TABLE IF NOT EXISTS shifts(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES users(id),day TEXT,start TEXT,finish TEXT,UNIQUE(uid,day));
 CREATE TABLE IF NOT EXISTS leave_requests(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES users(id),start TEXT,finish TEXT,reason TEXT,status TEXT DEFAULT 'Pending',reviewer INTEGER REFERENCES users(id));
 CREATE TABLE IF NOT EXISTS salaries(uid INTEGER PRIMARY KEY REFERENCES staff(uid),currency TEXT,basic INTEGER,extra INTEGER,deductions INTEGER);
 CREATE TABLE IF NOT EXISTS slips(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES staff(uid),period TEXT,currency TEXT,basic INTEGER,extra INTEGER,deductions INTEGER,adjustment INTEGER,note TEXT,UNIQUE(uid,period));`)
 const today=()=>q("SELECT date('now','localtime') d").get().d
 function state(user){
 const rows=table=>q('SELECT * FROM '+table+' WHERE uid=? OR ? ORDER BY rowid DESC').all(user.id,Number(user.role==='Admin'))
 return {today:today(),staff:rows('staff'),shifts:rows('shifts'),leave:rows('leave_requests'),salaries:rows('salaries'),slips:rows('slips')}
 }
 function save(user,f,log){
 const type=f('type'),me=user.id,day=today(),now=new Date().toISOString()
 const check=(value,msg)=>{if(!value)throw Error(msg)}
 const date=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
 const money=(key,signed=false)=>{
 const v=f(key)
 check(/^-?\d{1,9}(\.\d{1,2})?$/.test(v)&&(signed||Number(v)>=0),'Check salary amounts and decimal places.')
 return Math.round(Number(v)*100)
 }
 const overlap=(uid,start,finish)=>q('SELECT 1 FROM shifts WHERE uid=? AND day BETWEEN ? AND ?').get(uid,start,finish)
 if(type==='in'){
 check(!q('SELECT 1 FROM shifts WHERE uid=? AND (day=? OR finish IS NULL)').get(me,day),'A shift already exists or is still open.')
 check(!q("SELECT 1 FROM leave_requests WHERE uid=? AND status='Approved' AND ? BETWEEN start AND finish").get(me,day),'Approved leave covers today.')
 q('INSERT INTO shifts(uid,day,start) VALUES(?,?,?)').run(me,day,now)
 return log('Checked in')
 }
 if(type==='out'){
 check(q('UPDATE shifts SET finish=? WHERE uid=? AND finish IS NULL').run(now,me).changes,'No shift is open.')
 return log('Checked out')
 }
 if(type==='leave'){
 const a=f('start'),b=f('finish')
 check(date(a)&&date(b)&&a<=b&&f('reason'),'Check dates and reason.')
 check(!overlap(me,a,b)&&!q("SELECT 1 FROM leave_requests WHERE uid=? AND status!='Rejected' AND start<=? AND finish>=?").get(me,b,a),'These dates overlap attendance or another leave request.')
 q('INSERT INTO leave_requests(uid,start,finish,reason) VALUES(?,?,?,?)').run(me,a,b,f('reason'))
 return log('Requested leave')
 }
 check(user.role==='Admin','Administrator access required.')
 if(type==='Approved'||type==='Rejected'){
 const row=q("SELECT * FROM leave_requests WHERE id=? AND status='Pending'").get(Number(f('id')))
 check(row&&row.uid!==me,'Another administrator must review this request.')
 check(type==='Rejected'||!overlap(row.uid,row.start,row.finish),'Attendance conflicts with leave.')
 q('UPDATE leave_requests SET status=?,reviewer=? WHERE id=?').run(type,me,row.id)
 return log(type+' leave #'+row.id)
 }
 const uid=Number(f('uid'))
 check(q('SELECT id FROM users WHERE active=1 AND id=?').get(uid),'Choose an active account.')
 if(type==='profile'){
 check(f('code')&&f('department')&&f('title')&&date(f('joined')),'Complete the employee profile.')
 q('INSERT INTO staff VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET code=excluded.code,department=excluded.department,title=excluded.title,joined=excluded.joined').run(uid,f('code'),f('department'),f('title'),f('joined'))
 return log('Updated employee #'+uid)
 }
 const employee=q('SELECT * FROM staff WHERE uid=?').get(uid)
 check(employee,'Create the employee profile first.')
 if(type==='salary'){
 const currency=f('currency'),basic=money('basic'),extra=money('extra'),deductions=money('deductions')
 check(/^[A-Z]{3}$/.test(currency)&&basic>0&&deductions<=basic+extra,'Check currency, salary and deductions.')
 q('INSERT OR REPLACE INTO salaries VALUES(?,?,?,?,?)').run(uid,currency,basic,extra,deductions)
 return log('Updated salary for employee #'+uid)
 }
 check(type==='publish','Unknown action.')
 const s=q('SELECT * FROM salaries WHERE uid=?').get(uid),period=f('period'),adjustment=money('adjustment',true)
 check(s&&date(period+'-01')&&period>=employee.joined.slice(0,7),'Check start month and salary structure.')
 check(f('snapshot')===[s.currency,s.basic,s.extra,s.deductions].join('/'),'Salary changed. Refresh and review again.')
 check(s.basic+s.extra-s.deductions+adjustment>=0&&(!adjustment||f('note')),'Check net pay and explain any adjustment.')
 check(!q('SELECT id FROM slips WHERE uid=? AND period=?').get(uid,period),'Statement already published.')
 q('INSERT INTO slips(uid,period,currency,basic,extra,deductions,adjustment,note) VALUES(?,?,?,?,?,?,?,?)').run(uid,period,s.currency,s.basic,s.extra,s.deductions,adjustment,f('note'))
 log('Published pilot statement for employee #'+uid+' · '+period)
 }
 return {state,save}
}
