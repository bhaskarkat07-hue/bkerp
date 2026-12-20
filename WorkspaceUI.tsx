import React,{useState,useEffect} from 'react'
import {Search,Sun,Moon,PanelLeft,ArrowUpRight,ChevronRight,X} from 'lucide-react'
import type {HiringData} from './Hiring'
export type Destination={page:number,tab?:number,term?:string}
export function Toolbar({pages,records,visit}:{pages:{name:string,id:number}[],records?:HiringData,visit:(d:Destination)=>void}){
 const [dark,theme]=useState(localStorage.getItem('w2h-gold-theme')!=='light')
 const [mini,compact]=useState(localStorage.getItem('w2h-nav')==='true')
 const [open,show]=useState(false),[query,search]=useState('')
 useEffect(()=>{
 document.documentElement.dataset.bsTheme=dark?'dark':'light'
 document.body.classList.toggle('compactNav',mini)
 localStorage.setItem('w2h-gold-theme',dark?'dark':'light')
 localStorage.setItem('w2h-nav',String(mini))
 },[dark,mini])
 useEffect(()=>{
 function key(e:KeyboardEvent){
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&records&&!document.querySelector('dialog[open]')){
 e.preventDefault();search('');show(true)
 }}
 window.addEventListener('keydown',key)
 return ()=>window.removeEventListener('keydown',key)
 },[records])
 const results:{name:string,detail:string,dest:Destination}[]=pages.map(p=>({name:p.name,detail:'Workspace',dest:{page:p.id}}))
 if(records&&query.trim()){
 const {candidates,clients,jobs}=records
 for(const [tab,rows] of [clients,jobs,candidates].entries())for(const r of rows){
 const detail='email' in r?'Candidate · '+r.email:'client' in r?'Job · '+clients.find(c=>c.id===r.client)?.name:'Client · '+r.contact
 results.push({name:r.name,detail,dest:{page:4,tab:tab+1,term:'email' in r?r.email:r.name}})
 }}
 const found=results.filter(r=>(r.name+' '+r.detail).toLowerCase().includes(query.trim().toLowerCase())).slice(0,30)
 function pick(d:Destination){show(false);visit(d)}
 return <><button className="toolIcon desktopTool" aria-label="Toggle sidebar" aria-pressed={mini} onClick={()=>compact(!mini)}><PanelLeft size={19}/></button>
 {records&&<button className="quickFind" aria-label="Search workspace" onClick={()=>{search('');show(true)}}><Search size={17}/><span>Search workspace</span><kbd>Ctrl K</kbd></button>}
 <button className="toolIcon" aria-label={dark?'Light theme':'Dark theme'} onClick={()=>theme(!dark)}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
 {open&&records&&<dialog className="palette" aria-label="Search workspace" ref={el=>{if(el&&!el.open){el.showModal();el.querySelector('input')?.focus()}}} onCancel={()=>show(false)}>
 <div className="d-flex align-items-center gap-2"><Search size={18}/><input aria-label="Find records" className="form-control" placeholder="Pages, people, jobs or clients" value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&found[0])pick(found[0].dest)}}/><button aria-label="Close search" onClick={()=>show(false)}><X size={18}/></button></div>
 {found.map(({name,detail,dest},i)=><button className="entry appRow" key={i} onClick={()=>pick(dest)}><div>{name}<div className="muted">{detail}</div></div><ChevronRight size={16}/></button>)}
 {!found.length&&<p className="mt-3">No matches. Try a different name or email.</p>}</dialog>}
 </>
}

export function ActivityChart({data}:{data:HiringData}){
 const [days,range]=useState(7),[picked,focus]=useState(-1)
 const points=Array.from({length:days},(_,i)=>{
 const date=new Date(Date.now()-(days-1-i)*86400000)
 return {date:date.toISOString().slice(0,10),n:0}
 })
 const index=new Map(points.map(p=>[p.date,p]))
 for(const s of data.steps)if(s.stage==='Applied'){const p=index.get(s.created.slice(0,10));if(p)p.n++}
 const max=Math.max(1,...points.map(p=>p.n))
 const current=points[picked]
 const total=points.reduce((a,p)=>a+p.n,0)
 const label=(date:string)=>new Date(date).toLocaleDateString('en',{timeZone:'UTC',month:'short',day:'numeric'})
 return <article className="trendPanel">
 <div className="heading"><div><h2>Application volume</h2><span className="muted">New applications per day · UTC</span></div>
 <select className="form-select w-auto" aria-label="Activity window" value={days} onChange={e=>{range(Number(e.target.value));focus(-1)}}>{[7,14,30].map(n=><option key={n} value={n}>{n} days</option>)}</select></div>
 <div className="readout"><ArrowUpRight size={20}/>{current?label(current.date)+' · '+current.n:total+(total===1?' application':' applications')}</div>
 <div className="bars">{points.map((p,i)=><button key={p.date} aria-label={label(p.date)+': '+p.n} aria-pressed={picked===i} onMouseEnter={()=>focus(i)} onFocus={()=>focus(i)} onClick={()=>focus(i)} style={{backgroundSize:'100% '+(p.n?Math.max(2,p.n/max*100):0)+'%'}}/>)}</div>
 <div className="d-flex justify-content-between muted mt-2"><span>{label(points[0].date)}</span><button onClick={()=>focus(-1)}>Show total</button><span>Today</span></div>
 </article>
}


