import React, { useState } from 'react'
import { Bell, Clock3, ListChecks, RefreshCw } from 'lucide-react'
type Owned = { id: number; owner: number; name: string }
export type WorkData = {
  projects: { id: number; name: string }[]
  tasks: (Owned & { project: number; status: string; due: string; note: string })[]
  docs: (Owned & { expires: string })[]
  assets: (Omit<Owned, 'owner'> & { tag: string; owner: number | null })[]
  alerts: { id: number; seen: number; message: string; created: string }[]
}
type User = { id: number; name: string; role: string }
export function WorkHub({
  data,
  me,
  users,
  home,
  today,
  navigate,
  busy,
  save,
  clear,
  refresh,
}: {
  data: WorkData
  me: User
  users: (User & { active: number; email: string })[]
  home: boolean
  today: string
  navigate: () => void
  busy: boolean
  save: (body: Record<string, string>) => Promise<boolean>
  clear: () => void
  refresh: () => void
}) {
  const { tasks, projects, docs, alerts, assets } = data
  const [tab, set] = useState(0),
    [filter, scope] = useState('All'),
    [error, warn] = useState('')
  const admin = me.role === 'Admin'
  const unread = alerts.filter((a) => !a.seen).length
  const review = tasks.filter((t) => t.status === 'Review')
  const overdue = tasks.filter((t) => t.status !== 'Completed' && t.due < today)
  const reminders = tasks.filter((t) => t.status !== 'Completed' && t.due <= today)
  const expiring = docs.filter(
    (d) => d.expires && Date.parse(d.expires) - Date.parse(today) <= 7 * 86400000,
  )
  function change(i: number, value = 'All') {
    clear()
    warn('')
    scope(value)
    set(i)
    navigate()
  }
  const owner = (id: number) => users.find((u) => u.id === id)?.name || me.name
  const picker = (
    <label>
      Assigned to
      <select className="form-select" name="owner" required>
        {users
          .filter((u) => u.active)
          .map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} · {u.email}
            </option>
          ))}
      </select>
    </label>
  )
  const field = (name: string, label: string, type = 'text', required = true) => (
    <label>
      {label}
      <input required={required} name={name} type={type} maxLength={100} className="form-control" />
    </label>
  )
  const button = (type: string, label: string, id?: number) => (
    <>
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="type" value={type} />
      <button className="btn btn-primary mt-2" disabled={busy}>
        {label}
      </button>
    </>
  )
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    warn('')
    const form = e.currentTarget,
      fd = new FormData(form),
      body: Record<string, string> = {}
    for (const [k, v] of fd) if (typeof v === 'string') body[k] = v
    if (body.type === 'doc') {
      const file = fd.get('pdf') as File
      if (file.size > 3145728 || file.name.length > 100)
        return warn('Choose a PDF up to 3 MB with a name under 100 characters.')
      body.name = file.name
      const reader = new FileReader()
      try {
        body.content = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(String(reader.result).split(',')[1])
          reader.onerror = reject
          reader.readAsDataURL(file)
        })
      } catch {
        return warn('Could not read file.')
      }
    }
    if (await save(body)) {
      form.reset()
      scope('All')
    }
  }
  const quick = (type: string, label: string, id: number) => (
    <button
      disabled={busy}
      className="btn btn-light"
      onClick={() => void save({ type, id: String(id) })}
    >
      {label}
    </button>
  )
  const strip = (
    <div className="workStrip">
      <button onClick={() => change(0, 'Overdue')}>
        <Clock3 size={18} /> {overdue.length} overdue
      </button>
      <button onClick={() => change(0, 'Review')}>
        <ListChecks size={18} /> {review.length} in review
      </button>
      <button onClick={() => change(3)}>
        <Bell size={18} /> {unread} unread
      </button>
    </div>
  )
  if (home) return strip
  const list =
    filter === 'Overdue'
      ? overdue
      : filter === 'Review'
        ? review
        : tasks.filter((t) => filter === 'All' || t.status === filter)
  return (
    <>
      <div className="heading">
        <div>
          <h1>Work hub</h1>
          <span className="muted">
            {admin ? 'Company workspace' : 'My workspace'} · {today}
          </span>
        </div>
        <button className="btn btn-light" onClick={refresh} disabled={busy}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {strip}
      <div className="hireTabs">
        {['Tasks', 'Assets', 'Documents', 'Notifications'].map((s, i) => (
          <button key={i} className={tab === i ? 'active' : ''} onClick={() => change(i)}>
            {s}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {tab === 0 && (
        <div className={admin ? 'opsGrid' : ''}>
          {admin && (
            <div className="opsList">
              <article>
                <h2>Projects</h2>
                {projects.map((p) => {
                  const items = tasks.filter((t) => t.project === p.id)
                  return (
                    <div className="entry" key={p.id}>
                      {p.name}
                      <small>
                        {items.filter((t) => t.status === 'Completed').length} / {items.length} done
                      </small>
                    </div>
                  )
                })}
                <form onSubmit={submit}>
                  {field('name', 'Project name')}
                  {button('project', 'Create project')}
                </form>
              </article>
              {!!projects.length && (
                <article>
                  <h2>New task</h2>
                  <form onSubmit={submit}>
                    <label>
                      Project
                      <select className="form-select" name="project">
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {field('name', 'Task title')}
                    {picker}
                    {field('due', 'Due date', 'date')}
                    {button('task', 'Assign task')}
                  </form>
                </article>
              )}
            </div>
          )}
          <div className="opsList">
            <article>
              <h2>{admin ? 'Team tasks' : 'My tasks'}</h2>
              <select
                aria-label="Task status"
                value={filter}
                onChange={(e) => scope(e.target.value)}
                className="form-select mt-3"
              >
                {[
                  'All',
                  'Assigned',
                  'In progress',
                  'Review',
                  'Returned',
                  'Completed',
                  'Overdue',
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              {!list.length && <p className="mt-3 muted">No tasks in this view.</p>}
            </article>
            {list.map((t) => (
              <article key={t.id}>
                <small>{t.status}</small>
                <h2 className="mt-2">{t.name}</h2>
                <div>
                  {projects.find((p) => p.id === t.project)?.name} · {owner(t.owner)}
                </div>
                <p className={overdue.includes(t) ? 'text-danger' : 'muted'}>Due {t.due}</p>
                {t.note && <p>Reviewer note · {t.note}</p>}
                {t.owner === me.id &&
                  (['Assigned', 'Returned'].includes(t.status)
                    ? quick('start', 'Start task', t.id)
                    : t.status === 'In progress'
                      ? quick('submit', 'Submit for review', t.id)
                      : null)}
                {t.status === 'Review' &&
                  (admin && t.owner !== me.id ? (
                    <>
                      {quick('approve', 'Approve task', t.id)}
                      <form onSubmit={submit}>
                        {field('note', 'Reason to return')}
                        {button('return', 'Return for changes', t.id)}
                      </form>
                    </>
                  ) : (
                    <p>Awaiting another administrator’s review.</p>
                  ))}
              </article>
            ))}
          </div>
        </div>
      )}

      {(tab === 1 || tab === 2) && (
        <div className={admin ? 'opsGrid' : ''} key={tab}>
          {admin && (
            <article>
              <h2>{tab === 1 ? 'Allocate asset' : 'Share document'}</h2>
              <form onSubmit={submit}>
                {picker}
                {tab === 1 ? (
                  <>
                    {field('tag', 'Asset tag')}
                    {field('name', 'Asset name')}
                    {button('asset', 'Allocate asset')}
                  </>
                ) : (
                  <>
                    <label>
                      PDF up to 3 MB
                      <input
                        className="form-control"
                        required
                        type="file"
                        name="pdf"
                        accept=".pdf"
                      />
                    </label>
                    {field('expires', 'Expiry date (optional)', 'date', false)}
                    {button('doc', 'Share PDF')}
                  </>
                )}
              </form>
            </article>
          )}
          <article>
            <h2>{tab === 1 ? 'Asset register' : 'Employee documents'}</h2>
            {!(tab === 1 ? assets : docs).length && 'No records yet.'}
            {tab === 1
              ? assets.map((a) => (
                  <div className="entry" key={a.id}>
                    <div>
                      <strong>
                        {a.tag} · {a.name}
                      </strong>
                      <div>{a.owner ? owner(a.owner) : 'Available'}</div>
                    </div>
                    {admin &&
                      (a.owner ? (
                        quick('release', 'Record return', a.id)
                      ) : (
                        <form onSubmit={submit}>
                          {picker}
                          {button('assign', 'Reassign', a.id)}
                        </form>
                      ))}
                  </div>
                ))
              : docs.map((d) => (
                  <div className="entry" key={d.id}>
                    <div>
                      <a href={'/api/library?id=' + d.id}>{d.name}</a>
                      <div>{owner(d.owner)}</div>
                    </div>
                    {d.expires && (
                      <span className={expiring.includes(d) ? 'text-danger' : 'muted'}>
                        Expiry · {d.expires}
                      </span>
                    )}
                  </div>
                ))}
          </article>
        </div>
      )}
      {tab === 3 && (
        <div className="opsGrid">
          <article>
            <h2>Follow-ups</h2>
            {!reminders.length && !expiring.length && 'No deadlines today.'}
            {reminders.map((t) => (
              <button className="appRow entry" key={t.id} onClick={() => change(0, t.status)}>
                {t.name} · Due {t.due}
              </button>
            ))}
            {expiring.map((d) => (
              <button className="appRow entry" key={d.id} onClick={() => change(2)}>
                {d.name} · Expiry {d.expires}
              </button>
            ))}
          </article>
          <article>
            <h2>Notifications</h2>
            {!!unread && quick('read', 'Mark all read', alerts[0].id)}
            {!alerts.length && 'No messages yet.'}
            {alerts.map((a) => (
              <div key={a.id} className="entry">
                <div>
                  {!a.seen && <small>New</small>} {a.message}
                  <div className="muted">{a.created} UTC</div>
                </div>
              </div>
            ))}
          </article>
        </div>
      )}
    </>
  )
}
