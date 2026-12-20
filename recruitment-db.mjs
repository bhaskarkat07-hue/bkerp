export function hiring(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS clients(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,contact TEXT);
 CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY,name TEXT,client INTEGER REFERENCES clients(id),owner INTEGER REFERENCES users(id),location TEXT,open INTEGER DEFAULT 1);
 CREATE TABLE IF NOT EXISTS candidates(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,phone TEXT,owner INTEGER REFERENCES users(id));
 CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY,candidate INTEGER REFERENCES candidates(id),job INTEGER REFERENCES jobs(id),stage TEXT DEFAULT 'Applied',UNIQUE(candidate,job));
 CREATE TABLE IF NOT EXISTS steps(id INTEGER PRIMARY KEY,application INTEGER REFERENCES applications(id),stage TEXT,actor INTEGER REFERENCES users(id),note TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);`)
 const q=s=>db.prepare(s)
 for(const table of ['jobs','candidates']){
 if(!q('PRAGMA table_info('+table+')').all().some(c=>c.name==='skills'))db.exec("ALTER TABLE "+table+" ADD COLUMN skills TEXT DEFAULT ''")
 }
 function state(u){
 const admin=u.role==='Admin'
 const scope=admin?'1':'j.owner='+Number(u.id)
 return {
 clients:q('SELECT * FROM clients WHERE id IN (SELECT j.client FROM jobs j WHERE '+scope+') OR '+Number(admin)).all(),
 jobs:q('SELECT j.*,u.name recruiter FROM jobs j JOIN users u ON u.id=j.owner WHERE '+scope).all(),
 candidates:q('SELECT * FROM candidates WHERE owner=? OR ? OR id IN (SELECT candidate FROM applications a JOIN jobs j ON j.id=a.job WHERE '+scope+')').all(u.id,Number(admin)),
 applications:q('SELECT a.* FROM applications a JOIN jobs j ON j.id=a.job WHERE '+scope+' ORDER BY a.id DESC').all(),
 steps:q('SELECT s.*,u.name author FROM steps s JOIN users u ON u.id=s.actor JOIN applications a ON a.id=s.application JOIN jobs j ON j.id=a.job WHERE '+scope+' ORDER BY s.id DESC').all()
 }
 }
 function save(user,field,log){
 const type=field('type'),name=field('name'),email=field('email').toLowerCase(),id=Number(field('id'))
 const admin=user.role==='Admin'
 const check=(ok,msg='Check your selection and access.')=>{if(!ok)throw Error(msg)}
 if(type==='jobSkills'||type==='candidateSkills'){
 const table=type==='jobSkills'?'jobs':'candidates'
 check(admin&&q('UPDATE '+table+' SET skills=? WHERE id=?').run(field('skills'),id).changes)
 return log('Updated skills for '+table+' #'+id)
 }
 if(type==='client'){
 check(admin&&name)
 q('INSERT INTO clients(name,contact) VALUES(?,?)').run(name,field('contact'))
 return log('Added client '+name)
 }
 if(type==='job'){
 const owner=Number(field('owner'))
 check(admin&&name&&q('SELECT id FROM users WHERE active=1 AND id=?').get(owner))
 q('INSERT INTO jobs(name,client,owner,location) VALUES(?,?,?,?)').run(name,Number(field('client')),owner,field('location'))
 return log('Opened job '+name)
 }
 if(type==='close'){
 check(admin&&q('UPDATE jobs SET open=1-open WHERE id=?').run(id).changes)
 return log('Changed availability of job #'+id)
 }
 if(type==='candidate'){
 check(name&&/^\S+@\S+\.\S+$/.test(email),'Enter a valid name and email.')
 const row=q('INSERT INTO candidates(name,email,phone,owner) VALUES(?,?,?,?)').run(name,email,field('phone'),user.id)
 return log('Added candidate #'+row.lastInsertRowid)
 }
 const data=state(user)
 let application=id,stage='Applied'
 if(type==='application'){
 const candidate=Number(field('candidate')),job=Number(field('job'))
 check(data.jobs.some(j=>j.id===job&&j.open)&&data.candidates.some(c=>c.id===candidate))
 check(!data.applications.some(a=>a.candidate===candidate&&a.job===job),'Already applied to this job.')
 application=q('INSERT INTO applications(candidate,job) VALUES(?,?)').run(candidate,job).lastInsertRowid
 }else{
 const row=data.applications.find(a=>a.id===id)
 stage=field('stage')
 check(type==='stage'&&row&&row.stage===field('previous')&&data.jobs.some(j=>j.id===row.job&&j.open))
 const next={Applied:'Screening',Screening:'Submitted',Submitted:'Interview',Interview:'Selected',Selected:'Offer',Offer:'Accepted',Accepted:'Joined'}
 check(Object.hasOwn(next,row.stage)&&[next[row.stage],'Rejected','Withdrawn'].includes(stage),'Invalid transition.')
 if(stage==='Joined')check(admin&&field('note'),'An administrator must confirm joining with a note.')
 q('UPDATE applications SET stage=? WHERE id=?').run(stage,id)
 }
 q('INSERT INTO steps(application,stage,actor,note) VALUES(?,?,?,?)').run(application,stage,user.id,field('note'))
 log('Application #'+application+' · '+stage)
 }
 return {state,save}
}

