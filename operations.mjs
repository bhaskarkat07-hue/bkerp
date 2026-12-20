export function operations(db,recruitment){
 const q=s=>db.prepare(s)
 db.exec(`
 CREATE TABLE IF NOT EXISTS interviews(id INTEGER PRIMARY KEY,app INTEGER REFERENCES applications(id),atTime TEXT,details TEXT,status TEXT DEFAULT 'Scheduled');
 CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY,app INTEGER REFERENCES applications(id),name TEXT,bytes BLOB);
 CREATE TABLE IF NOT EXISTS invoices(id INTEGER PRIMARY KEY,app INTEGER UNIQUE REFERENCES applications(id),agreement TEXT,currency TEXT,base INTEGER,rate INTEGER,fee INTEGER,bonus INTEGER,triggerAt TEXT,due TEXT,issued TEXT DEFAULT CURRENT_DATE);
 CREATE TABLE IF NOT EXISTS receipts(id INTEGER PRIMARY KEY,invoice INTEGER REFERENCES invoices(id),amount INTEGER,ref TEXT UNIQUE COLLATE NOCASE,posted TEXT DEFAULT CURRENT_DATE);`)
 const allowed=(u,id)=>recruitment.state(u).applications.some(a=>a.id===id)
 function state(u,data=recruitment.state(u)){
 const ids=new Set(data.applications.map(a=>a.id))
 const visible=r=>ids.has(r.app)
 const admin=u.role==='Admin'
 return {interviews:q('SELECT * FROM interviews ORDER BY atTime').all().filter(visible),files:q('SELECT id,app,name FROM files').all().filter(visible),
 invoices:admin?q('SELECT * FROM invoices ORDER BY id DESC').all():[],receipts:admin?q('SELECT * FROM receipts ORDER BY id DESC').all():[]}
 }
 function file(u,id){
 const row=q('SELECT app FROM files WHERE id=?').get(id)
 if(row&&allowed(u,row.app))return q('SELECT * FROM files WHERE id=?').get(id)
 }
 function save(u,f,body,log){
 const check=(ok,msg='Check access or refresh the page.')=>{if(!ok)throw Error(msg)}
 const type=f('type'),app=Number(f('app')),id=Number(f('id'))
 if(type==='finish'||type==='cancel'){
 const row=q('SELECT * FROM interviews WHERE id=?').get(id)
 check(row&&allowed(u,row.app)&&row.status==='Scheduled')
 const status=type==='finish'?'Completed':'Cancelled'
 q('UPDATE interviews SET status=? WHERE id=?').run(status,id)
 return log(status+' interview #'+id)
 }
 if(type==='payment'){
 check(u.role==='Admin')
 const inv=q('SELECT * FROM invoices WHERE id=?').get(id)
 const paid=q('SELECT coalesce(sum(amount),0) total FROM receipts WHERE invoice=?').get(id).total
 const amount=units(f('amount'))
 check(inv&&f('ref')&&amount>0&&amount<=inv.fee-paid,'Enter a unique reference and an amount within the balance.')
 check(!q('SELECT id FROM receipts WHERE ref=?').get(f('ref')),'Reference already recorded.')
 q('INSERT INTO receipts(invoice,amount,ref) VALUES(?,?,?)').run(id,amount,f('ref'))
 return log('Posted receipt for invoice #'+id)
 }
 check(allowed(u,app))
 const row=q('SELECT * FROM applications WHERE id=?').get(app)
 if(type==='file'){
 const bytes=Buffer.from(String(body.content||''),'base64')
 check(bytes.length<=3145728&&bytes.subarray(0,5).toString()==='%PDF-'&&/\.pdf$/i.test(f('name')),'Choose a PDF up to 3 MB.')
 q('INSERT INTO files(app,name,bytes) VALUES(?,?,?)').run(app,f('name'),bytes)
 return log('Uploaded PDF for application #'+app)
 }
 if(type==='interview'){
 const time=new Date(f('atTime'))
 check(!['Rejected','Joined','Withdrawn'].includes(row.stage)&&time.getTime()>Date.now()&&f('details'),'Choose an active application and future interview time.')
 check(!q("SELECT id FROM interviews WHERE app=? AND atTime=? AND status='Scheduled'").get(app,time.toISOString()),'Already scheduled.')
 q('INSERT INTO interviews(app,atTime,details) VALUES(?,?,?)').run(app,time.toISOString(),f('details'))
 return log('Scheduled interview for application #'+app)
 }
 check(type==='invoice'&&u.role==='Admin'&&row.stage==='Joined')
 const base=units(f('base')),rate=f('mode')==='Fixed'?0:units(f('rate')),bonus=units(f('bonus'))
 check((f('mode')==='Fixed'||rate>0)&&rate<=10000&&bonus<=10000&&['Proportional','Full payment'].includes(f('triggerAt')),'Check fee and incentive rates.')
 const fee=rate?Math.floor((base*rate+5000)/10000):base
 check(fee>0&&f('agreement')&&/^[A-Z]{3}$/.test(f('currency'))&&/^\d{4}-\d\d-\d\d$/.test(f('due'))&&Number.isFinite(Date.parse(f('due')))&&new Date(f('due')).toISOString().slice(0,10)===f('due'),'Check agreement, currency, due date and fee.')
 check(!q('SELECT id FROM invoices WHERE app=?').get(app),'Already invoiced.')
 q('INSERT INTO invoices(app,agreement,currency,base,rate,fee,bonus,triggerAt,due) VALUES(?,?,?,?,?,?,?,?,?)').run(app,f('agreement'),f('currency'),base,rate,fee,bonus,f('triggerAt'),f('due'))
 log('Created placement invoice for application #'+app)
 }
 return {state,save,file}
}
function units(v){
 if(!/^\d{1,9}(\.\d{1,2})?$/.test(v))throw Error('Use up to nine digits and two decimal places.')
 const [whole,part='']=v.split('.')
 return Number(whole)*100+Number(part.padEnd(2,'0'))
}
