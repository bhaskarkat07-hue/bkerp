export function ledger(db){
 const q=s=>db.prepare(s)
 db.exec(`
 CREATE TABLE IF NOT EXISTS vendors(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,contact TEXT);
 CREATE TABLE IF NOT EXISTS purchases(id INTEGER PRIMARY KEY,vendor INTEGER NOT NULL REFERENCES vendors(id),ref TEXT UNIQUE COLLATE NOCASE,description TEXT,currency TEXT,amount INTEGER CHECK(amount>0),status TEXT DEFAULT 'Open',posted TEXT DEFAULT CURRENT_DATE);
 CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY,vendor INTEGER NOT NULL REFERENCES vendors(id),po INTEGER UNIQUE REFERENCES purchases(id),ref TEXT COLLATE NOCASE,category TEXT,currency TEXT,amount INTEGER CHECK(amount>0),posted TEXT DEFAULT CURRENT_DATE,due TEXT,UNIQUE(vendor,ref));
 CREATE TABLE IF NOT EXISTS disbursements(id INTEGER PRIMARY KEY,bill INTEGER NOT NULL REFERENCES expenses(id),ref TEXT UNIQUE COLLATE NOCASE,amount INTEGER CHECK(amount>0),posted TEXT DEFAULT CURRENT_DATE);
 CREATE VIEW IF NOT EXISTS finance_journal AS
 SELECT 'Invoice #'||id source,issued day,currency,'Receivables' debit,'Placement revenue' credit,fee amount FROM invoices
 UNION ALL SELECT 'Receipt #'||r.id||' · '||r.ref,r.posted,i.currency,'Cash','Receivables',r.amount FROM receipts r JOIN invoices i ON i.id=r.invoice
 UNION ALL SELECT 'Bill #'||id||' · '||ref,posted,currency,'Expense · '||category,'Payables',amount FROM expenses
 UNION ALL SELECT 'Payment #'||p.id||' · '||p.ref,p.posted,e.currency,'Payables','Cash',p.amount FROM disbursements p JOIN expenses e ON e.id=p.bill;
 `)
 function state(){
 return {
 vendors:q('SELECT * FROM vendors ORDER BY name').all(),
 orders:q('SELECT * FROM purchases ORDER BY id DESC').all(),
 bills:q('SELECT e.*,e.amount-coalesce((SELECT sum(amount) FROM disbursements WHERE bill=e.id),0) balance FROM expenses e ORDER BY id DESC').all(),
 payments:q('SELECT * FROM disbursements ORDER BY id DESC').all(),
 ar:q(`SELECT i.id,i.currency,i.due,c.name,i.fee-coalesce((SELECT sum(amount) FROM receipts WHERE invoice=i.id),0) balance
 FROM invoices i JOIN applications a ON a.id=i.app JOIN jobs j ON j.id=a.job JOIN clients c ON c.id=j.client`).all(),
 journal:q('SELECT * FROM finance_journal ORDER BY day DESC,source').all()
 }
 }
 function save(f,log){
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const type=f('type'),id=Number(f('id')),ref=f('ref'),name=f('name')
 if(type==='vendor'){
 check(name,'Enter a vendor name.')
 q('INSERT INTO vendors(name,contact) VALUES(?,?)').run(name,f('contact'))
 return log('Added vendor '+name)
 }
 const order=id?q('SELECT * FROM purchases WHERE id=?').get(id):null
 if(type==='cancel'){
 check(order?.status==='Open','Order is no longer open.')
 q("UPDATE purchases SET status='Cancelled' WHERE id=?").run(id)
 return log('Cancelled order #'+id)
 }
 check(ref,'A unique reference is required.')
 function cents(){
 const value=f('amount')
 check(/^\d{1,9}(\.\d{1,2})?$/.test(value)&&Number(value)>0,'Enter a positive amount with up to two decimals.')
 return Math.round(Number(value)*100)
 }
 if(type==='payment'){
 const amount=cents()
 const row=q('SELECT amount-coalesce((SELECT sum(amount) FROM disbursements WHERE bill=?),0) balance FROM expenses WHERE id=?').get(id,id)
 check(row&&amount<=row.balance,'Payment exceeds the remaining bill balance.')
 check(!q('SELECT 1 FROM disbursements WHERE ref=?').get(ref),'Payment reference already recorded.')
 q('INSERT INTO disbursements(bill,ref,amount) VALUES(?,?,?)').run(id,ref,amount)
 return log('Recorded payment for bill #'+id)
 }
 check(!id||order?.status==='Open','Order already processed or missing.')
 const vendor=order?.vendor??Number(f('vendor')),currency=order?.currency??f('currency'),amount=order?.amount??cents()
 check(q('SELECT 1 FROM vendors WHERE id=?').get(vendor)&&/^[A-Z]{3}$/.test(currency),'Select a vendor and enter a three-letter currency code.')
 if(type==='order'){
 check(f('description')&&!id,'Enter order details.')
 q('INSERT INTO purchases(vendor,ref,description,currency,amount) VALUES(?,?,?,?,?)').run(vendor,ref,f('description'),currency,amount)
 return log('Created purchase order '+ref)
 }
 const due=f('due')
 check(type==='bill'&&['Rent','Software','Travel','Recruitment','Utilities','Other'].includes(f('category')),'Choose an expense category.')
 check(/^\d{4}-\d\d-\d\d$/.test(due)&&Number.isFinite(Date.parse(due))&&new Date(due).toISOString().startsWith(due),'Check the due date.')
 check(!q('SELECT 1 FROM expenses WHERE vendor=? AND ref=?').get(vendor,ref),'Vendor bill already posted.')
 const row=q('INSERT INTO expenses(vendor,po,ref,category,currency,amount,due) VALUES(?,?,?,?,?,?,?)').run(vendor,id||null,ref,f('category'),currency,amount,due)
 if(order)q("UPDATE purchases SET status='Billed' WHERE id=?").run(id)
 log('Posted expense #'+row.lastInsertRowid)
 }
 return {state,save}
}
