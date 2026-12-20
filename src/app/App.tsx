import { AdminDialog, labels } from '../features/admin/AdminDialog'
import { loadWorkspace, sendAction } from '../api/workspace'
import type { State } from './types'
import { Administration } from '../features/admin/Administration'
import { Landing } from '../features/auth/Landing'
import { Toolbar, type Destination } from '../components/Toolbar'
import { Insights } from '../features/insights/Insights'
import { ChartColumn } from 'lucide-react'
import { WorkHub } from '../features/work/WorkHub'
import { ListChecks } from 'lucide-react'
import { Finance } from '../features/finance/FinanceView'
import { Landmark } from 'lucide-react'
import { People } from '../features/people/PeopleView'
import { ContactRound } from 'lucide-react'
import { Operations } from '../features/operations/OperationsView'
import { Hiring } from '../features/recruitment/Hiring'
import React, { useState, useEffect } from 'react'
import {
  LayoutDashboard,
  Users,
  Building2,
  History,
  LogOut,
  Menu,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  Plus,
  ShieldCheck,
} from 'lucide-react'

const pages = [
  'Overview',
  'Team & access',
  'Company',
  'Activity log',
  'Recruitment',
  'Operations',
  'People & payroll',
  'Finance',
  'Work hub',
  'Insights',
  'Account security',
]
const icons = [
  LayoutDashboard,
  Users,
  Building2,
  History,
  BriefcaseBusiness,
  CalendarDays,
  ContactRound,
  Landmark,
  ListChecks,
  ChartColumn,
  ShieldCheck,
]
export function App() {
  const [destination, jump] = useState<Destination>({ page: 0 })
  const [code, setCode] = useState('')
  const [state, set] = useState<State>(),
    [page, go] = useState(0),
    [open, menu] = useState(false),
    [modal, show] = useState(''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false)
  async function run(action = '', body: Record<string, string> = {}) {
    wait(true)
    warn('')
    try {
      if (action) {
        const r = await sendAction(action, body)
        if (!r.ok) {
          if (
            (r.status === 403 && state?.user) ||
            (r.status === 401 && state?.user && !['recovery', 'password'].includes(action))
          ) {
            const check = await loadWorkspace()
            if (!check.user) {
              set(check)
              show('')
              setCode('')
              go(0)
            }
          }
          throw Error((await r.json()).error)
        }
        if (action === 'recovery') setCode((await r.json()).code)
      }
      const data = await loadWorkspace()
      set(data)
      if (action !== 'recovery') setCode('')
      show('')
      menu(false)
      if (!data.user || action === 'login' || action === 'setup' || action === 'reset') go(0)
      return true
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Please retry')
      return false
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    void run()
  }, [])
  if (!state) return <div className="p-5">{error || 'Opening workspace…'}</div>
  const { user, company, branches, users, setup } = state
  if (!user)
    return <Landing setup={!!setup} error={error} busy={busy} run={run} clear={() => warn('')} />
  const admin = user?.role === 'Admin'
  const links = [0, 9, 8, 4, 5, 6, 7, 1, 2, 3].filter(
    (i) => !user || admin || [0, 2, 4, 5, 6, 8].includes(i) || (i === 7 && state.finance),
  )
  function visit(d: Destination) {
    menu(false)
    show('')
    setCode('')
    warn('')
    jump(d)
    go(d.page)
    window.scrollTo(0, 0)
  }

  const add = (key: string) => (
    <button className="btn btn-primary" onClick={() => show(key)}>
      <Plus size={16} />
      {labels[key]}
    </button>
  )
  return (
    <>
      {open && (
        <button className="veil" aria-label="Close navigation" onClick={() => menu(false)} />
      )}
      <aside className={open ? 'open' : ''}>
        <div className="brand">
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="12" fill="#0c9885" />
            <path
              d="M8 13l6 15 6-13 6 13 6-16"
              fill="none"
              stroke="white"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3.5"
            />
            <circle cx="32" cy="11" r="3" fill="#a3f1ba" />
          </svg>
          <span>Work2Hire</span>
        </div>
        <div className="eyebrow">Workspace</div>
        {links.map((i) => {
          const s = pages[i]
          const Icon = icons[i]
          return (
            (!user ||
              admin ||
              i === 0 ||
              i === 2 ||
              i === 4 ||
              i === 5 ||
              i === 6 ||
              i === 8 ||
              (i === 7 && !!state.finance)) && (
              <button
                key={s}
                title={s}
                aria-label={s}
                className={page === i ? 'active' : ''}
                onClick={() => {
                  menu(false)
                  warn('')
                  visit({ page: i })
                  setCode('')
                }}
              >
                <Icon size={19} />
                <span>{s}</span>
              </button>
            )
          )
        })}
        <div className="mt-auto">
          <div className="profile">
            <i>
              <ShieldCheck size={20} />
            </i>
            <div>
              {user?.name || 'Preview mode'}
              <div className="muted">{user?.role || 'Sample workspace'}</div>
            </div>
          </div>
          {user && (
            <button
              title="Account security"
              aria-label="Account security"
              onClick={() => visit({ page: 10 })}
            >
              <ShieldCheck size={18} />
              <span>Account security</span>
            </button>
          )}
          {user && (
            <button title="Sign out" aria-label="Sign out" onClick={() => run('logout')}>
              <LogOut size={18} />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </aside>
      <main>
        <header>
          <button className="hamb" aria-label="Menu" onClick={() => menu(true)}>
            <Menu />
          </button>
          <span className="crumb">
            {company || 'Work2Hire'} <ChevronRight size={15} />
          </span>
          <span className="pageName">{pages[page]}</span>
          <Toolbar
            records={user ? state.hiring : undefined}
            pages={links.map((id) => ({ id, name: pages[id] }))}
            visit={visit}
          />
          <i className="avatar">{user.name[0]}</i>
        </header>
        <section>
          {error && !modal && page !== 4 && <div className="alert alert-danger">{error}</div>}
          {user && (page === 0 || page === 8) && (
            <WorkHub
              home={page === 0}
              navigate={() => go(8)}
              data={state.work}
              today={state.hr.today}
              me={user}
              users={state.users}
              busy={busy}
              save={(body) => run('work', body)}
              clear={() => warn('')}
              refresh={() => run()}
            />
          )}
          {admin && page === 9 && state.finance ? (
            <Insights
              hiring={state.hiring}
              books={state.finance}
              work={state.work}
              users={state.users}
              busy={busy}
              save={(body) => run('hiring', body)}
            />
          ) : page === 8 ? null : user && page === 7 && state.finance ? (
            <Finance
              readOnly={!admin}
              data={state.finance}
              busy={busy}
              save={(body) => run('finance', body)}
              clear={() => warn('')}
            />
          ) : user && page === 6 ? (
            <People
              data={state.hr}
              me={user}
              users={state.users}
              busy={busy}
              save={(body) => run('hr', body)}
              clear={() => warn('')}
            />
          ) : user && page === 5 ? (
            <Operations
              data={state.ops}
              hiring={state.hiring}
              company={company}
              admin={admin}
              busy={busy}
              save={(body) => run('ops', body)}
              clear={() => warn('')}
            />
          ) : user && (page === 0 || page === 4) ? (
            <Hiring
              destination={destination}
              data={state.hiring}
              admin={admin}
              users={state.users}
              busy={busy}
              home={page === 0}
              navigate={() => go(4)}
              save={(body) => run('hiring', body)}
              error={error}
              clear={() => warn('')}
            />
          ) : (
            <div className="heading">
              <h1>{pages[page]}</h1>
              {page === 1 && admin && add('user')}
              {page === 2 && admin && add('branch')}
            </div>
          )}
          <Administration
            state={state}
            user={user}
            page={page}
            busy={busy}
            code={code}
            setCode={setCode}
            show={show}
            run={run}
          />
        </section>
      </main>
      {modal && (
        <AdminDialog
          modal={modal}
          branches={branches}
          company={company}
          run={run}
          busy={busy}
          error={error}
          warn={warn}
          show={show}
        />
      )}{' '}
    </>
  )
}
