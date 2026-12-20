import { ActivityChart } from './ActivityChart'
import type { Destination } from '../../components/Toolbar'
import React, { useState } from 'react'
import { ArrowRight, Plus, Search, Building2, BriefcaseBusiness, Users, Layers } from 'lucide-react'
type Named = { id: number; name: string }
type Application = { id: number; candidate: number; job: number; stage: string }
export type HiringData = {
  clients: (Named & { contact: string })[]
  jobs: (Named & {
    owner: number
    skills: string
    client: number
    open: number
    recruiter: string
    location: string
  })[]
  candidates: (Named & { skills: string; phone: string; email: string })[]
  applications: Application[]
  steps: {
    id: number
    application: number
    author: string
    note: string
    stage: string
    created: string
  }[]
}
const stages = [
  'Applied',
  'Screening',
  'Submitted',
  'Interview',
  'Selected',
  'Offer',
  'Accepted',
  'Joined',
]
const tabs = ['Applications', 'Clients', 'Jobs', 'Candidates']
const kinds = ['application', 'client', 'job', 'candidate']
export function Hiring({
  destination,
  data,
  users,
  admin,
  home,
  navigate,
  save,
  busy,
  error,
  clear,
}: {
  destination: Destination
  data: HiringData
  users: (Named & { active: number })[]
  admin: boolean
  home: boolean
  navigate: () => void
  save: (body: Record<string, string>) => Promise<boolean>
  busy: boolean
  error: string
  clear: () => void
}) {
  const { clients, jobs, candidates, applications, steps } = data
  const [tab, select] = useState(0),
    [query, search] = useState(''),
    [filter, setFilter] = useState(''),
    [modal, show] = useState(''),
    [picked, pick] = useState<Application>()
  const [board, toggle] = useState(false),
    [page, paginate] = useState(0),
    [sort, order] = useState('Default')
  React.useEffect(() => {
    select(destination.tab ?? 0)
    search(destination.term ?? '')
    setFilter('')
    paginate(0)
    order('Default')
  }, [destination])
  React.useEffect(() => {
    paginate(0)
  }, [tab, filter, query, sort])
  const open = jobs.filter((j) => j.open)
  const find = (list: Named[], id: number) => list.find((x) => x.id === id)?.name || ''
  const counts = [applications.length, clients.length, open.length, candidates.length]
  const needed = !clients.length ? 1 : !open.length ? 2 : !candidates.length ? 3 : 0
  const create = tab === 0 ? needed : tab === 2 && !clients.length ? 1 : tab
  function change(i: number) {
    select(i)
    search('')
    setFilter('')
    clear()
    navigate()
  }
  function close() {
    show('')
    clear()
  }
  const field = (id: string, label: string, required = false, type = 'text') => (
    <label>
      {label}
      <input required={required} type={type} className="form-control" name={id} maxLength={100} />
    </label>
  )
  const options = (id: string, label: string, rows: Named[]) => (
    <label>
      {label}
      <select className="form-select" name={id} required>
        {rows.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
    </label>
  )
  const next = picked && stages[stages.indexOf(picked.stage) + 1]
  const actions = ['New application', 'Add client', 'Open job', 'Add candidate']
  const matches = (...values: string[]) =>
    values.join(' ').toLowerCase().includes(query.trim().toLowerCase())
  const rows = [
    applications.map((a) => {
      const job = jobs.find((j) => j.id === a.job)!
      const name = find(candidates, a.candidate),
        client = find(clients, job.client)
      return (
        (!filter || filter === a.stage) &&
        matches(name, job.name, client) && (
          <button
            key={a.id}
            className="entry appRow"
            onClick={() => {
              pick(a)
              show('stage')
            }}
          >
            <div>
              <strong>{name}</strong>
              <div className="muted">
                {job.name} · {client}
                {!job.open && ' · Closed'}
              </div>
            </div>
            <span className="d-flex align-items-center gap-2">
              <small>{a.stage}</small>
              <ArrowRight size={16} />
            </span>
          </button>
        )
      )
    }),
    clients.map(
      (c) =>
        matches(c.name, c.contact) && (
          <div className="entry" key={c.id}>
            <strong>{c.name}</strong>
            {c.contact}
          </div>
        ),
    ),
    jobs.map(
      (j) =>
        matches(j.name, find(clients, j.client), j.location, j.recruiter) && (
          <div key={j.id} className="entry">
            <div>
              <strong>
                {j.name} · {find(clients, j.client)}
              </strong>
              <div className="muted">
                {j.location} · {j.recruiter} · {j.open ? 'Open' : 'Closed'}
              </div>
            </div>
            {admin && (
              <button
                disabled={busy}
                className="btn btn-light"
                onClick={() => void save({ type: 'close', id: String(j.id) })}
              >
                {j.open ? 'Close job' : 'Reopen'}
              </button>
            )}
          </div>
        ),
    ),
    candidates.map(
      (c) =>
        matches(c.name, c.email, c.phone) && (
          <div className="entry" key={c.id}>
            <div>
              <strong>{c.name}</strong>
              <div className="muted">{c.email}</div>
            </div>
            {c.phone}
          </div>
        ),
    ),
  ][tab].filter(Boolean)
  const titles = [
    applications.map((a) => find(candidates, a.candidate)),
    clients.map((c) => c.name),
    jobs.map((j) => j.name),
    candidates.map((c) => c.name),
  ][tab]
  const labels = new Map(
    [applications, clients, jobs, candidates][tab].map((item, i) => [String(item.id), titles[i]]),
  )
  if (sort !== 'Default')
    rows.sort((a, b) =>
      a && b
        ? (labels.get(String(a.key)) || '').localeCompare(labels.get(String(b.key)) || '') *
          (sort === 'A–Z' ? 1 : -1)
        : 0,
    )
  const last = Math.max(0, Math.ceil(rows.length / 10) - 1),
    current = Math.min(page, last)
  const byId = new Map(applications.map((a) => [String(a.id), a.stage]))
  const canAdd = admin || create === 3 || create === 0
  const add = canAdd && (
    <button className="btn btn-primary" onClick={() => show(kinds[create])}>
      <Plus size={17} />
      {actions[create]}
    </button>
  )
  if (home)
    return (
      <>
        <div className="heading">
          <div>
            <h1>Hiring overview</h1>
            <span className="muted">
              {admin ? 'Company workspace' : 'My assignments'} · All time
            </span>
          </div>
          <button className="btn btn-primary" onClick={() => change(0)}>
            Recruitment <ArrowRight size={17} />
          </button>
        </div>
        <div className="metrics">
          {[Layers, Building2, BriefcaseBusiness, Users].map((Icon, i) => (
            <button className="metricLink" key={i} onClick={() => change(i)}>
              <article>
                <div className="d-flex align-items-center gap-2">
                  <i>
                    <Icon size={18} />
                  </i>
                  {i === 2 ? 'Open jobs' : tabs[i]}
                </div>
                <div className="stat">
                  {counts[i]}
                  <ArrowRight size={17} />
                </div>
              </article>
            </button>
          ))}
        </div>
        <div className="charts overviewGrid">
          <ActivityChart data={data} />
          <article>
            <h2>Application pipeline</h2>
            <div className="muted">Current stage of active and joined applications</div>
            {stages.map((s) => {
              const n = applications.filter((a) => a.stage === s).length
              return (
                <button
                  key={s}
                  className="funnel w-100 text-start"
                  onClick={() => {
                    change(0)
                    setFilter(s)
                  }}
                >
                  {s}
                  <b className="float-end">{n}</b>
                  <div className="progress">
                    <div
                      style={{
                        background: '#098979',
                        width: (100 * n) / (applications.length || 1) + '%',
                      }}
                    />
                  </div>
                </button>
              )
            })}
          </article>
          <article className="recentPanel">
            <h2>Recent activity</h2>
            {!steps.length && (
              <div className="mt-4">
                <p>
                  {admin
                    ? 'Start by adding a client, opening a job and linking a candidate.'
                    : 'Applications for your assigned jobs will appear here.'}
                </p>
                <button className="btn btn-light" onClick={() => change(0)}>
                  View recruitment
                </button>
              </div>
            )}
            {steps.slice(0, 6).map((s) => (
              <div className="entry" key={s.id}>
                <div>
                  <strong>
                    {find(candidates, applications.find((a) => a.id === s.application)!.candidate)}{' '}
                    · {s.stage}
                  </strong>
                  <div className="muted">
                    {s.author} · {s.created.slice(0, 10)}
                  </div>
                </div>
              </div>
            ))}
          </article>
        </div>
      </>
    )

  return (
    <>
      <div className="heading">
        <div>
          <h1>Recruitment</h1>
          <span className="muted">{admin ? 'All recruitment records' : 'My assignments'}</span>
        </div>
        {add}
      </div>
      <div className="hireTabs">
        {tabs.map((t, i) => (
          <button key={t} className={tab === i ? 'active' : ''} onClick={() => change(i)}>
            {t}
          </button>
        ))}
      </div>
      <article>
        <div className="d-flex gap-2 flex-wrap align-items-center">
          <Search size={18} />
          <input
            className="form-control hireSearch"
            aria-label="Search"
            placeholder={'Search ' + tabs[tab].toLowerCase()}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {!tab && (
            <select
              aria-label="Stage"
              className="form-select w-auto"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">All stages</option>
              {[...stages, 'Rejected', 'Withdrawn'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
        </div>
        <div className="listTools">
          <span className="muted">
            {rows.length} {rows.length === 1 ? 'record' : 'records'}
          </span>
          <select
            aria-label="Sort by name"
            className="form-select w-auto"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            {['Default', 'A–Z', 'Z–A'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {!tab && (
            <button className="btn btn-light" onClick={() => toggle(!board)}>
              {board ? 'List view' : 'Board view'}
            </button>
          )}
        </div>
        {board && !tab && (
          <p className="muted mt-3 mb-0">
            Scroll across stages or use the stage filter. Select a card to update it.
          </p>
        )}
        {board && !tab ? (
          <div className="kanban" aria-label="Recruitment board">
            {[...stages, 'Rejected', 'Withdrawn']
              .filter((s) => !filter || s === filter)
              .map((s) => {
                const cards = rows.filter((r) => r && byId.get(String(r.key)) === s)
                return (
                  <div className="lane" key={s}>
                    <strong>
                      {s} <small>{cards.length}</small>
                    </strong>
                    {cards.length ? cards : <p className="muted mt-3">No applications</p>}
                  </div>
                )
              })}
          </div>
        ) : rows.length ? (
          <>
            {rows.slice(current * 10, current * 10 + 10)}
            {last > 0 && (
              <div className="listTools">
                <button disabled={!current} onClick={() => paginate(current - 1)}>
                  Previous
                </button>
                Page {current + 1} of {last + 1}
                <button disabled={current === last} onClick={() => paginate(current + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="muted mt-4">
            {filter || query
              ? 'No matching records.'
              : !canAdd
                ? 'An administrator can assign open jobs to you.'
                : 'No records yet. Select “' + actions[create] + '” to get started.'}
          </p>
        )}
      </article>
      {modal && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal()
          }}
          onCancel={close}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const body = Object.fromEntries(new FormData(e.currentTarget)) as Record<
                string,
                string
              >
              if (
                await save({
                  ...body,
                  type: modal,
                  id: String(picked?.id || ''),
                  previous: picked?.stage || '',
                })
              ) {
                close()
                change(0)
              }
            }}
          >
            <h2>{modal === 'stage' ? 'Application history' : actions[kinds.indexOf(modal)]}</h2>
            {modal === 'client' && (
              <>
                {field('name', 'Client name', true)}
                {field('contact', 'Contact details')}
              </>
            )}
            {modal === 'job' && (
              <>
                {options('client', 'Client', clients)}
                {field('name', 'Job title', true)}
                {field('location', 'Location')}
                {options(
                  'owner',
                  'Recruiter',
                  users.filter((u) => u.active),
                )}
              </>
            )}
            {modal === 'candidate' && (
              <>
                {field('name', 'Full name', true)}
                {field('email', 'Email', true, 'email')}
                {field('phone', 'Phone')}
              </>
            )}
            {modal === 'application' && (
              <>
                {options(
                  'candidate',
                  'Candidate',
                  candidates.map((c) => ({ ...c, name: c.name + ' · ' + c.email })),
                )}
                {options(
                  'job',
                  'Job',
                  open.map((j) => ({
                    ...j,
                    name: j.name + ' · ' + find(clients, j.client) + ' #' + j.id,
                  })),
                )}
                {field('note', 'Note')}
              </>
            )}
            {modal === 'stage' && picked && (
              <>
                <strong>
                  {find(candidates, picked.candidate)} · {find(jobs, picked.job)}
                </strong>
                {next && open.some((j) => j.id === picked.job) ? (
                  <>
                    <label>
                      Move to
                      <select required defaultValue="" className="form-select" name="stage">
                        <option value="" disabled>
                          Select stage
                        </option>
                        {(next === 'Joined' && !admin ? [] : [next])
                          .concat(['Rejected', 'Withdrawn'])
                          .map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                      </select>
                    </label>
                    {next === 'Joined' && !admin && (
                      <p>Only an administrator can confirm joining.</p>
                    )}
                    {field(
                      'note',
                      next === 'Joined' ? 'Confirmation note (required for joining)' : 'Note',
                    )}
                  </>
                ) : (
                  <p>Closed for updates.</p>
                )}
              </>
            )}
            {error && (
              <p role="alert" className="text-danger">
                {error}
              </p>
            )}
            <div className="d-flex gap-2 mt-4">
              <button type="button" className="btn btn-light" onClick={close}>
                Cancel
              </button>
              {(modal !== 'stage' || (next && open.some((j) => j.id === picked?.job))) && (
                <button className="btn btn-primary" disabled={busy}>
                  Save
                </button>
              )}
            </div>
            {modal === 'stage' &&
              steps
                .filter((s) => s.application === picked?.id)
                .map((s) => (
                  <div className="entry" key={s.id}>
                    <div>
                      <strong>{s.stage}</strong> {s.note}
                      <div className="muted">
                        {s.author} · {s.created} UTC
                      </div>
                    </div>
                  </div>
                ))}
          </form>
        </dialog>
      )}
    </>
  )
}
