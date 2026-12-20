import {Landing} from './Landing'
import {Toolbar,type Destination} from './WorkspaceUI'
import {Insights} from './Insights'
import {ChartColumn} from 'lucide-react'
import {WorkHub,type WorkData} from './WorkHub'
import {ListChecks} from 'lucide-react'
import {Finance,type Books} from './FinanceView'
import {Landmark} from 'lucide-react'
import {People,type HR} from './PeopleView'
import {ContactRound} from 'lucide-react'
import {Operations,type Ops} from './OperationsView'
import {Hiring,type HiringData} from './Hiring'
import React,{useState,useEffect,type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import './style.css'
import './polish.css'
import './gold.css'
import {LayoutDashboard,Users,Building2,History,LogOut,Menu,BriefcaseBusiness,UserRoundCheck,CalendarDays,ArrowUpRight,ArrowRight,ChevronRight,Plus,ShieldCheck,X,Layers} from 'lucide-react'

type Person={finance:number,id:number,name:string,email:string,role:string,branch:number,active:number}
type State={hasRecovery:boolean,work:WorkData,finance:Books|null,hr:HR,ops:Ops,hiring:HiringData,setup?:boolean,user?:Person,company:string,branches:{id:number,name:string}[],users:Person[],audit:{id:number,actor:string,event:string,time:string}[]}
const pages=['Overview','Team & access','Company','Activity log','Recruitment','Operations','People & payroll','Finance','Work hub','Insights','Account security']
const icons=[LayoutDashboard,Users,Building2,History,BriefcaseBusiness,CalendarDays,ContactRound,Landmark,ListChecks,ChartColumn,ShieldCheck]
const colors=['#087e73','#7560da','#dc8721','#3981db']
const jobs=[['Product Designer','Design','42','12','3','2'],['Frontend Developer','Engineering','38','9','4','1'],['Account Executive','Sales','31','8','2','2'],['HR Specialist','People','17','5','1','1']]
function Overview(){
 const [month,period]=useState(true)
 const values=month?[128,34,10,6]:[32,9,4,2]
 const data=month?[12,22,14,35,24,31,52,39,48,34,61,54,72,58,78]:[16,38,25,51,43,70,63]
 const line=data.map((v,i)=>[i*540/(data.length-1),155-v*155/80])
 const path=line.reduce((s,[x,y],i)=>{if(!i)return 'M0 '+y;const [a,b]=line[i-1],m=(a+x)/2;return s+' C'+m+' '+b+' '+m+' '+y+' '+x+' '+y},'')
 return <>
 <div className="heading"><div><h1>Hiring overview</h1><span className="muted">Recruitment snapshot · Sample data</span></div><label className="period"><CalendarDays size={17}/><select aria-label="Reporting period" value={month?30:7} onChange={e=>period(e.target.value==='30')}><option value="30">Last 30 days</option><option value="7">Last 7 days</option></select></label></div>
 <div className="metrics">{['Applications','Interviews','Offers sent','Joined'].map((s,i)=>{
 const Icon=[Layers,CalendarDays,BriefcaseBusiness,UserRoundCheck][i]
 return <article key={s}><div className="d-flex align-items-center gap-2"><i style={{background:colors[i]+'15',color:colors[i]}}><Icon size={18}/></i>{s}</div><div className="stat">{values[i]}<small><ArrowUpRight size={14}/>{(month?[28,17,25,20]:[14,13,33,100])[i]}%</small></div><span className="muted">vs previous {month?30:7} days</span></article>})}</div>
 <div className="charts"><article><h2>Application trend</h2><span className="muted">Daily progress toward application target</span>
 <div className="plot"><div>{[80,60,40,20,0].map(n=><span key={n}>{n}%</span>)}</div>
 <svg viewBox="0 0 540 155" preserveAspectRatio="none" aria-label="Sample application trend"><defs><linearGradient id="a" x2="0" y2="1"><stop stopColor="#22b89b" stopOpacity=".3"/><stop offset="1" stopColor="#22b89b" stopOpacity=".01"/></linearGradient></defs>
 {[0,1,2,3,4].map(i=><path key={i} d={'M0 '+i*38.75+'h540'} stroke="#e2e9ed" strokeDasharray="4 4"/>)}
 <path d={path+' L540 155 H0 Z'} fill="url(#a)"/><path d={path} fill="none" stroke="#098979" strokeWidth="3" vectorEffect="non-scaling-stroke"/></svg></div>
 <div className="axis">{(month?['Day 1','7','14','21','30']:['Day 1','2','3','4','5','6','7']).map(n=><span key={n}>{n}</span>)}</div></article>
 <article><h2>Hiring funnel</h2><span className="muted">{(values[3]/values[0]*100).toFixed(1)}% application-to-join rate</span>
 {['Applied','Interviewed','Offered','Joined'].map((s,i)=><div className="funnel" key={s}>{s}<b className="float-end">{values[i]}</b><div className="progress"><div style={{width:100*values[i]/values[0]+'%',background:colors[i]}}/></div></div>)}</article></div>
 <article><h2>Open roles <small>30-day sample</small></h2><div className="table-responsive"><table className="table"><thead><tr>{['Role','Applications','Interviews','Offers','Joined'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{jobs.map(([name,dept,...nums])=><tr key={name}><td><strong>{name}</strong><div className="muted">{dept}</div></td>{nums.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div></article></>
}

function App(){
 const [destination,jump]=useState<Destination>({page:0})
 const [code,setCode]=useState('')
 const [state,set]=useState<State>(),[page,go]=useState(0),[open,menu]=useState(false),[modal,show]=useState(''),[error,warn]=useState(''),[busy,wait]=useState(false)
 async function run(action='',body={}){
 wait(true);warn('')
 try{
 if(action){
 const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Workspace':'1'},body:JSON.stringify(body)})
  if(!r.ok){
 if(r.status===403&&state?.user||r.status===401&&state?.user&&!['recovery','password'].includes(action)){
 const check=await (await fetch('/api/state')).json()
 if(!check.user){set(check);show('');setCode('');go(0)}
 }
 throw Error((await r.json()).error)
 }
 if(action==='recovery')setCode((await r.json()).code)
 }
 const data=await (await fetch('/api/state')).json()
 set(data);if(action!=='recovery')setCode('');show('');menu(false);if(!data.user||action==='login'||action==='setup'||action==='reset')go(0);return true
 }catch(e){warn(e instanceof Error?e.message:'Please retry');return false}finally{wait(false)}
 }
 useEffect(()=>{void run()},[])
 if(!state)return <div className="p-5">{error||'Opening workspace…'}</div>
 const {user,company,branches,users,audit,setup}=state
 if(!user)return <Landing setup={!!setup} error={error} busy={busy} run={run} clear={()=>warn('')}/>
 const admin=user?.role==='Admin'
 const links=[0,9,8,4,5,6,7,1,2,3].filter(i=>!user||admin||[0,2,4,5,6,8].includes(i)||(i===7&&state.finance))
 function visit(d:Destination){menu(false);show('');setCode('');warn('');jump(d);go(d.page);window.scrollTo(0,0)}
 const auth=setup?'setup':'login'
 const labels:Record<string,string>={setup:'Create workspace',login:'Sign in',company:'Rename company',branch:'Add branch',user:'Add member',reset:'Reset password',password:'Change password',recovery:'Generate recovery code'}
 function form(e:FormEvent<HTMLFormElement>){e.preventDefault();void run(modal,Object.fromEntries(new FormData(e.currentTarget)))}
 const field=(key:string,label:string,type='text',value='')=><label>{label}<input className="form-control" name={key} type={type} required minLength={type==='password'&&modal!=='login'?12:1} maxLength={100} defaultValue={value}/></label>
 const add=(key:string)=><button className="btn btn-primary" onClick={()=>show(key)}><Plus size={16}/>{labels[key]}</button>
 return <>
 {open&&<button className="veil" aria-label="Close navigation" onClick={()=>menu(false)}/>}
 <aside className={open?'open':''}><div className="brand"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#0c9885"/><path d="M8 13l6 15 6-13 6 13 6-16" fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5"/><circle cx="32" cy="11" r="3" fill="#a3f1ba"/></svg><span>Work2Hire</span></div><div className="eyebrow">Workspace</div>
 {links.map(i=>{const s=pages[i];const Icon=icons[i];return (!user||admin||i===0||i===2||i===4||i===5||i===6||i===8||(i===7&&!!state.finance))&&<button key={s} title={s} aria-label={s} className={page===i?'active':''} onClick={()=>{menu(false);warn('');if(i&&!user)show(auth);else visit({page:i});setCode('')}}><Icon size={19}/><span>{s}</span></button>})}
 <div className="mt-auto"><div className="profile"><i><ShieldCheck size={20}/></i><div>{user?.name||'Preview mode'}<div className="muted">{user?.role||'Sample workspace'}</div></div></div>
  {user&&<button title="Account security" aria-label="Account security" onClick={()=>visit({page:10})}><ShieldCheck size={18}/><span>Account security</span></button>}
 {user&&<button title="Sign out" aria-label="Sign out" onClick={()=>run('logout')}><LogOut size={18}/><span>Sign out</span></button>}</div></aside>
 <main><header><button className="hamb" aria-label="Menu" onClick={()=>menu(true)}><Menu/></button><span className="crumb">{company||'Work2Hire'} <ChevronRight size={15}/></span><span className="pageName">{pages[page]}</span><Toolbar records={user?state.hiring:undefined} pages={links.map(id=>({id,name:pages[id]}))} visit={visit}/>
 {!user?<button className="btn btn-primary ms-auto" onClick={()=>show(auth)}>{labels[auth]} <ArrowRight size={16}/></button>:<i className="avatar">{user.name[0]}</i>}</header>
 <section>{error&&!modal&&page!==4&&<div className="alert alert-danger">{error}</div>}
 {user&&(page===0||page===8)&&<WorkHub home={page===0} navigate={()=>go(8)} data={state.work} today={state.hr.today} me={user} users={state.users} busy={busy} save={body=>run("work",body)} clear={()=>warn("")} refresh={()=>run()}/>}{admin&&page===9&&state.finance?<Insights hiring={state.hiring} books={state.finance} work={state.work} users={state.users} busy={busy} save={body=>run("hiring",body)}/>:page===8?null:user&&page===7&&state.finance?<Finance readOnly={!admin} data={state.finance} busy={busy} save={body=>run("finance",body)} clear={()=>warn("")}/>:user&&page===6?<People data={state.hr} me={user} users={state.users} busy={busy} save={body=>run("hr",body)} clear={()=>warn("")}/>:user&&page===5?<Operations data={state.ops} hiring={state.hiring} company={company} admin={admin} busy={busy} save={body=>run("ops",body)} clear={()=>warn("")}/>:user&&(page===0||page===4)?<Hiring destination={destination} data={state.hiring} admin={admin} users={state.users} busy={busy} home={page===0} navigate={()=>go(4)} save={body=>run("hiring",body)} error={error} clear={()=>warn("")}/>:page===0?<Overview/>:<div className="heading"><h1>{pages[page]}</h1>{page===1&&admin&&add('user')}{page===2&&admin&&add('branch')}</div>}
  {user&&page===10&&<div className="opsGrid"><article><h2>Password</h2><p>{user.email}</p><p>Changing your password signs out other sessions and clears your recovery code.</p><button className="btn btn-primary" onClick={()=>show('password')}>Change password</button></article>
 <article><h2>Single-use recovery code</h2><p>{state.hasRecovery?'A code is active. Generating another replaces it.':'Create a code now so you can reset a forgotten password.'}</p>
 {code?<div className="alert alert-warning">Save this code privately before leaving this page.<code className="d-block my-3 text-break">{code}</code><button className="btn btn-light" onClick={()=>setCode('')}>Hide code</button></div>:<button className="btn btn-light" onClick={()=>show('recovery')}>Generate recovery code</button>}</article></div>}
 {page===1&&admin&&<article>{users.map(p=><div className="entry" key={p.id}><div><strong>{p.name} · {p.role}</strong>{!p.active&&' (inactive)'}<div className="muted">{p.email} · {branches.find(b=>b.id===p.branch)?.name}</div></div>{user.id!==p.id&&<div>{(p.role==='Member'?['role','toggle','grant']:['role','toggle']).map(a=><button key={a} className="btn btn-light" disabled={busy} onClick={()=>{if(confirm('Change access for '+p.email+'?'))run(a,{id:String(p.id)})}}>{a==='grant'?(p.finance?'Revoke finance view':'Grant finance view'):a==='role'?'Make '+(p.role==='Admin'?'member':'admin'):p.active?'Disable':'Enable'}</button>)}</div>}</div>)}</article>}
 {page===2&&<article><div className="entry"><h2>{company}</h2>{admin&&<button className="btn btn-light" onClick={()=>show('company')}>Rename</button>}</div><div className="eyebrow">Branches</div>{branches.map(b=><div className="entry" key={b.id}>{b.name}</div>)}</article>}
 {page===3&&admin&&<article>{audit.map(a=><div key={a.id} className="entry">{a.event}<span className="muted">{a.actor} · {a.time} UTC</span></div>)}</article>}
 </section></main>
 {modal&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>{show('');warn('')}}><form onSubmit={form}><button type="button" className="btn float-end" aria-label="Close" onClick={()=>{show('');warn('')}}><X/></button><h2>{labels[modal]}</h2>
 {modal==='setup'&&field('company','Company','text','Work2Hire')}
 {['setup','branch','company','user'].includes(modal)&&field('name',modal==='setup'?'Your name':'Name','text',modal==='company'?company:'')}
 {['user','setup','login'].includes(modal)&&<>{field('email','Email','email')}{field('password',modal==='login'?'Password':'Password (12+ characters)','password')}</>}
  {modal==='login'&&!setup&&<button type="button" className="btn btn-link" onClick={()=>{warn('');show('reset')}}>Use recovery code</button>}
 {modal==='reset'&&<>{field('email','Email','email')}{field('code','Recovery code')}</>}
 {['password','recovery'].includes(modal)&&field('current','Current password','password')}
 {['reset','password'].includes(modal)&&field('password','New password (12+ characters)','password')}
 {modal==='user'&&<><label>Role<select name="role" className="form-select"><option>Member</option><option>Admin</option></select></label><label>Branch<select name="branch" className="form-select">{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label></>}
 {error&&<div role="alert" className="text-danger">{error}</div>}<button disabled={busy} className="btn btn-primary mt-4 w-100">{labels[modal]}</button></form></dialog>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)









