import {workbench} from './work.mjs'
import {ledger} from './ledger.mjs'
import {people} from './people.mjs'
import {operations} from './operations.mjs'
import express from 'express'
import session from 'express-session'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto'
const db=new DatabaseSync(process.env.DB_FILE||'workspace.sqlite')
db.exec(`
CREATE TABLE IF NOT EXISTS company(id INTEGER PRIMARY KEY,name TEXT);
CREATE TABLE IF NOT EXISTS branches(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,role TEXT,branch INTEGER REFERENCES branches(id),salt TEXT,hash BLOB,active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT,event TEXT,time TEXT DEFAULT CURRENT_TIMESTAMP);`)
const sql=q=>db.prepare(q)
import {hiring} from './recruitment-db.mjs'
const recruitment=hiring(db)
const hr=people(db)
const ops=operations(db,recruitment)
const work=workbench(db)
const finance=ledger(db)
db.exec(`CREATE TABLE IF NOT EXISTS account_security(uid INTEGER PRIMARY KEY REFERENCES users(id),version INTEGER DEFAULT 0,recovery TEXT,finance INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS idx_job_owner ON jobs(owner);
CREATE INDEX IF NOT EXISTS idx_app_job ON applications(job);
CREATE INDEX IF NOT EXISTS idx_steps_app ON steps(application);
CREATE INDEX IF NOT EXISTS idx_receipt_invoice ON receipts(invoice);
CREATE INDEX IF NOT EXISTS idx_payment_bill ON disbursements(bill);
CREATE INDEX IF NOT EXISTS idx_alert_owner ON alerts(uid,id);
CREATE INDEX IF NOT EXISTS idx_task_owner ON tasks(owner,due);`)
const account=id=>sql('SELECT * FROM account_security WHERE uid=?').get(id)
const ensure=id=>sql('INSERT OR IGNORE INTO account_security(uid) VALUES(?)').run(id)
const digest=value=>createHash('sha256').update(value).digest('hex')
const app=express()
app.disable('x-powered-by')
app.use((req,res,next)=>{
 res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'"})
 if(req.method==='POST'&&req.headers.origin&&req.headers.origin!=='http://'+req.headers.host&&req.headers.origin!=='https://'+req.headers.host)return res.status(403).json({error:'Origin not allowed.'})
 next()
})
app.use(express.json({limit:'5mb'}),session({secret:randomBytes(32).toString('hex'),resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'strict',maxAge:28800000}}))
const failures=new Map()
setInterval(()=>{for(const [k,v] of failures)if(v.at(-1)<Date.now()-60000)failures.delete(k)},60000).unref()
app.all('/api/:action',(req,res)=>{
 res.set('Cache-Control','no-store')
 const {action}=req.params
 const security=account(req.session.uid||0)
 const user=req.session.version===(security?.version??0)?sql('SELECT id,name,email,role,branch FROM users WHERE id=? AND active=1').get(req.session.uid||0):null
 const company=sql('SELECT name FROM company').get()
 const fail=(msg,status=400)=>res.status(status).json({error:msg})
 const log=event=>sql('INSERT INTO audit(actor,event) VALUES(?,?)').run(user?.email||email,event)
 if(['pdf','library'].includes(action)&&req.method==='GET'){
 const row=user&&(action==='library'?work:ops).file(user,Number(req.query.id))
 if(!row)return fail('Unavailable',404)
 return res.attachment('document-'+row.id+'.pdf').set('X-Content-Type-Options','nosniff').send(Buffer.from(row.bytes))
 }
 if(action==='state'&&req.method==='GET'){
 if(!user)return res.json({setup:!company})
 const admin=user.role==='Admin'
 const hiringData=recruitment.state(user)
 return res.json({hasRecovery:!!security?.recovery,work:work.state(user),finance:admin?finance.state():security?.finance?{journal:sql('SELECT * FROM finance_journal ORDER BY day DESC').all(),ar:[],vendors:[],orders:[],bills:[],payments:[]}:null,hr:hr.state(user),ops:ops.state(user,hiringData),hiring:hiringData,user,company:company.name,branches:sql('SELECT * FROM branches').all(),users:admin?sql('SELECT id,name,email,role,branch,active,coalesce(finance,0) finance FROM users LEFT JOIN account_security ON uid=id').all():[],audit:admin?sql('SELECT * FROM audit ORDER BY id DESC LIMIT 100').all():[]})
 }
 if(req.method!=='POST'||!req.is('application/json')||req.get('X-Workspace')!=='1')return fail('Invalid request')
 const field=k=>typeof req.body[k]==='string'?req.body[k].trim().slice(0,100):''
 const name=field('name'),email=field('email').toLowerCase(),role=field('role'),password=typeof req.body.password==='string'?req.body.password:''
 const login=id=>{
 const version=account(id)?.version??0
 req.session.regenerate(err=>{if(err)return fail('Session expired');req.session.uid=id;req.session.version=version;res.json({})})
 }
 if(action==='logout')return req.session.destroy(()=>res.json({}))
 if(['login','reset','recovery','password'].includes(action)){
 const self=action==='recovery'||action==='password'
 if(self&&!user)return fail('Sign in again.',401)
 const key=self?user.email:email
 const attempts=(failures.get(key)||[]).filter(t=>Date.now()-t<60000)
 if(attempts.length>=6)return fail('Wait a minute before retrying.',429)
 const row=sql('SELECT * FROM users WHERE email=? AND active=1').get(key)
 const current=self?req.body.current:password
 const valid=action==='reset'?row&&account(row.id)?.recovery===digest(field('code')):typeof current==='string'&&current.length<=100&&timingSafeEqual(scryptSync(current,row?.salt||'missing-account',64),row?.hash||Buffer.alloc(64))
 if(!row||!valid){
 failures.set(key,[...attempts,Date.now()]);return fail('Check your credentials or account status.',401)}
 failures.delete(key)
 if(action==='login'){log('Signed in');return login(row.id)}
 ensure(row.id)
 if(action==='recovery'){
 const code=randomBytes(24).toString('hex')
 sql('UPDATE account_security SET recovery=? WHERE uid=?').run(digest(code),row.id)
 log('Generated a recovery code')
 return res.json({code})
 }
 if(password.length<12||password.length>100)return fail('Use 12–100 characters.')
 const salt=randomBytes(16).toString('hex'),hash=scryptSync(password,salt,64)
 db.exec('BEGIN IMMEDIATE')
 try{
 sql('UPDATE users SET salt=?,hash=? WHERE id=?').run(salt,hash,row.id)
 sql('UPDATE account_security SET version=version+1,recovery=NULL WHERE uid=?').run(row.id)
 sql('INSERT INTO audit(actor,event) VALUES(?,?)').run(key,'Changed password and revoked sessions')
 db.exec('COMMIT')
 }catch{db.exec('ROLLBACK');return fail('Password change failed.')}
 return login(row.id)
 }
 if(action==='grant'&&user?.role!=='Admin')return fail('Administrator access required.',403)
 if(action==='finance'&&user&&security?.finance)return fail('Finance access is read-only.',403)
 const setup=action==='setup'&&!company
 if(!setup&&user?.role!=='Admin'&&!(user&&['hiring','ops','hr','work'].includes(action)))return fail('Administrator access required.',403)
 try{
 db.exec('BEGIN IMMEDIATE')
 let uid
 if(action==='work')work.save(user,field,req.body,log)
 else if(action==='finance')finance.save(field,log)
 else if(action==='hr')hr.save(user,field,log)
 else if(action==='ops')ops.save(user,field,req.body,log)
 else if(action==='hiring')recruitment.save(user,field,log)
 else if(setup||action==='user'){
 if(!name||!/^\S+@\S+\.\S+$/.test(email)||password.length<12||password.length>100)throw Error('Enter a name, valid email and at least 12 password characters.')
 if(setup){
 if(!field('company'))throw Error('Company required')
 sql('INSERT INTO company VALUES(1,?)').run(field('company'))
 sql("INSERT INTO branches VALUES(1,'Head office')").run()
 }else if(!['Admin','Member'].includes(role))throw Error('Invalid role')
 const salt=randomBytes(16).toString('hex')
 uid=sql('INSERT INTO users(name,email,role,branch,salt,hash) VALUES(?,?,?,?,?,?)').run(name,email,setup?'Admin':role,setup?1:Number(field('branch')),salt,scryptSync(password,salt,64)).lastInsertRowid
 log(setup?'Created workspace':'Added '+email+' as '+role)
 }else if(action==='branch'&&name){
 sql('INSERT INTO branches(name) VALUES(?)').run(name);log('Added branch '+name)
 }else if(action==='company'&&name){
 sql('UPDATE company SET name=?').run(name);log('Renamed company to '+name)
 }else if(['toggle','role','grant'].includes(action)){
 const row=sql('SELECT * FROM users WHERE id=?').get(Number(field('id')))
 if(!row||row.id===user.id)throw Error('Choose another user')
 ensure(row.id)
 if(action!=='grant')sql('UPDATE account_security SET version=version+1,recovery=NULL,finance=0 WHERE uid=?').run(row.id)
 if(action==='grant'){
 if(row.role!=='Member')throw Error('Select a member.')
 sql('UPDATE account_security SET finance=1-finance,version=version+1 WHERE uid=?').run(row.id)
 }else if(action==='toggle')sql('UPDATE users SET active=1-active WHERE id=?').run(row.id)
 else sql("UPDATE users SET role=CASE role WHEN 'Admin' THEN 'Member' ELSE 'Admin' END WHERE id=?").run(row.id)
 log((action==='grant'?(account(row.id).finance?'Granted finance view to ':'Revoked finance view from '):action==='role'?(row.role==='Admin'?'Made member ':'Made admin '):row.active?'Disabled ':'Enabled ')+row.email)
 }else throw Error('Check the form fields.')
 db.exec('COMMIT')
 if(setup)return login(uid)
 res.json({})
 }catch(e){db.exec('ROLLBACK');fail(e.code?'Check for duplicate names or email addresses.':e.message)}
})
app.use(express.static('dist'))
app.listen(Number(process.env.PORT||4173),process.env.CONTAINER_LOCAL==='1'?'0.0.0.0':'127.0.0.1',()=>console.log('Work2Hire ready'))





