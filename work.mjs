export function workbench(db){
 const q=s=>db.prepare(s)
 db.exec(`
 CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE);
 CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,project INTEGER REFERENCES projects(id),owner INTEGER REFERENCES users(id),name TEXT,due TEXT,status TEXT DEFAULT 'Assigned',note TEXT DEFAULT '',reviewer INTEGER REFERENCES users(id));
 CREATE TABLE IF NOT EXISTS assets(id INTEGER PRIMARY KEY,tag TEXT UNIQUE COLLATE NOCASE,name TEXT,owner INTEGER REFERENCES users(id));
 CREATE TABLE IF NOT EXISTS library(id INTEGER PRIMARY KEY,name TEXT,owner INTEGER REFERENCES users(id),expires TEXT,bytes BLOB);
 CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES users(id),message TEXT,seen INTEGER DEFAULT 0,created TEXT DEFAULT CURRENT_TIMESTAMP);`)
 const allowed=(u,id)=>u.role==='Admin'||u.id===id
 function state(u){
 const scope=[Number(u.role==='Admin'),u.id]
 return {
 projects:q('SELECT * FROM projects WHERE ? OR id IN (SELECT project FROM tasks WHERE owner=?)').all(...scope),
 tasks:q('SELECT * FROM tasks WHERE ? OR owner=? ORDER BY due,id').all(...scope),
 assets:q('SELECT * FROM assets WHERE ? OR owner=?').all(...scope),
 docs:q('SELECT id,name,owner,expires FROM library WHERE ? OR owner=? ORDER BY id DESC').all(...scope),
 alerts:q('SELECT * FROM alerts WHERE uid=? ORDER BY id DESC LIMIT 100').all(u.id)
 }
 }
 function file(u,id){
 return q('SELECT id,bytes FROM library WHERE id=? AND (? OR owner=?)').get(id,Number(u.role==='Admin'),u.id)
 }
 function save(u,f,body,log){
 const id=Number(f('id')),owner=Number(f('owner')),name=f('name'),type=f('type')
 const check=(ok,msg='Action unavailable. Refresh and check permissions.')=>{if(!ok)throw Error(msg)}
 const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
 const notify=(uid,message)=>q('INSERT INTO alerts(uid,message) VALUES(?,?)').run(uid,message)
 if(type==='read'){
 q('UPDATE alerts SET seen=1 WHERE uid=? AND id<=?').run(u.id,id)
 return
 }
 if(type==='start'||type==='submit'){
 const t=q('SELECT * FROM tasks WHERE id=? AND owner=?').get(id,u.id)
 check(t&&(type==='start'?['Assigned','Returned'].includes(t.status):t.status==='In progress'))
 const status=type==='start'?'In progress':'Review'
 q('UPDATE tasks SET status=? WHERE id=?').run(status,id)
 if(type==='submit')for(const a of q("SELECT id FROM users WHERE role='Admin' AND active=1 AND id!=?").all(u.id))notify(a.id,'Review requested · '+t.name)
 return log('Task #'+id+' · '+status)
 }
 check(u.role==='Admin')
 if(type==='approve'||type==='return'){
 const t=q("SELECT * FROM tasks WHERE id=? AND status='Review'").get(id)
 check(t&&t.owner!==u.id,'Another administrator must review this task.')
 const status=type==='approve'?'Completed':'Returned'
 check(type==='approve'||f('note'),'Provide a reason for returning the task.')
 q('UPDATE tasks SET status=?,note=?,reviewer=? WHERE id=?').run(status,f('note'),u.id,id)
 notify(t.owner,status+' · '+t.name+' '+f('note'))
 return log(status+' task #'+id)
 }
 if(type==='project'){
 check(name,'Enter project name.')
 q('INSERT INTO projects(name) VALUES(?)').run(name)
 return log('Created project '+name)
 }
 if(type==='release'){
 const asset=q('SELECT * FROM assets WHERE id=?').get(id)
 check(asset?.owner)
 q('UPDATE assets SET owner=NULL WHERE id=?').run(id)
 notify(asset.owner,'Return recorded · '+asset.tag)
 return log('Returned asset '+asset.tag+' from account #'+asset.owner)
 }
 check(q('SELECT id FROM users WHERE id=? AND active=1').get(owner),'Choose an active employee.')
 if(type==='assign'){
 check(q('UPDATE assets SET owner=? WHERE id=? AND owner IS NULL').run(owner,id).changes)
 notify(owner,'Asset assigned · '+q('SELECT tag FROM assets WHERE id=?').get(id).tag)
 return log('Assigned asset #'+id+' to account #'+owner)
 }
 check(name,'Name required.')
 if(type==='task'){
 const project=Number(f('project'))
 check(valid(f('due'))&&q('SELECT id FROM projects WHERE id=?').get(project),'Choose a project and due date.')
 q('INSERT INTO tasks(project,owner,name,due) VALUES(?,?,?,?)').run(project,owner,name,f('due'))
 notify(owner,'Task assigned · '+name+' · Due '+f('due'))
 }else if(type==='asset'){
 check(f('tag'),'Enter an asset tag.')
 q('INSERT INTO assets(tag,name,owner) VALUES(?,?,?)').run(f('tag'),name,owner)
 notify(owner,'Asset assigned · '+f('tag'))
 }else if(type==='doc'){
 const bytes=Buffer.from(String(body.content||''),'base64')
 check(bytes.length<=3145728&&bytes.subarray(0,5).toString()==='%PDF-'&&/\.pdf$/i.test(name),'Choose a PDF up to 3 MB.')
 check(!f('expires')||valid(f('expires')),'Invalid expiry date.')
 q('INSERT INTO library(name,owner,expires,bytes) VALUES(?,?,?,?)').run(name,owner,f('expires'),bytes)
 notify(owner,'New document · '+name)
 }else throw Error('Unknown action')
 log('Added '+type+' for account #'+owner)
 }
 return {state,save,file}
}
