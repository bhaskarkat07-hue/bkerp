import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,existsSync,openSync,closeSync} from 'node:fs'
import {resolve,dirname} from 'node:path'

const [mode,source,destination]=process.argv.slice(2)
if(!['backup','verify','restore'].includes(mode)||mode!=='backup'&&!source||mode==='restore'&&!destination)
 throw Error('Use backup [source] [new file], verify <file>, or restore <backup> <new file>.')
const path=resolve(source||process.env.DB_FILE||'workspace.sqlite')
function checked(file){
 const db=new DatabaseSync(file,{readOnly:true})
 db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=5000')
 const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name)
 if(!['company','users','audit','applications','invoices','staff','tasks'].every(t=>tables.includes(t))||
 db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())
 throw Error('This is not a consistent Work2Hire database.')
 return db
}
const db=checked(path)
if(mode==='verify')console.log('Integrity and foreign keys verified:',path)
else{
 const target=resolve(destination||'backups/work2hire-'+new Date().toISOString().replaceAll(':','-')+'.sqlite')
 mkdirSync(dirname(target),{recursive:true,mode:0o700})
 if(['','-wal','-shm','-journal'].some(ext=>existsSync(target+ext)))throw Error('Choose a new destination. Existing files are never replaced.')
 closeSync(openSync(target,'wx',0o600))
 db.prepare('VACUUM INTO ?').run(target)
 checked(target).close()
 console.log('Verified '+mode+':',target)
}
db.close()
