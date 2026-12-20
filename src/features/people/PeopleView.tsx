import React, { useState } from 'react'
import { Clock3, CalendarDays, Wallet, ContactRound } from 'lucide-react'
type Account = { id: number; name: string; email: string; role: string }
type Salary = { uid: number; currency: string; basic: number; extra: number; deductions: number }
export type HR = {
  today: string
  staff: { uid: number; code: string; department: string; title: string; joined: string }[]
  salaries: Salary[]
  slips: (Salary & { period: string; id: number; adjustment: number; note: string })[]
  leave: {
    id: number
    uid: number
    start: string
    finish: string
    status: string
    reason: string
  }[]
  shifts: { id: number; uid: number; day: string; start: string; finish: string | null }[]
}
const total = (s: Salary) => s.basic + s.extra - s.deductions
const amount = (v: number) => (v / 100).toFixed(2)
const time = (v: string) =>
  new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
export function People({
  data,
  me,
  users,
  busy,
  save,
  clear,
}: {
  data: HR
  me: Account
  users: (Account & { active: number })[]
  busy: boolean
  save: (b: Record<string, string>) => Promise<boolean>
  clear: () => void
}) {
  const admin = me.role === 'Admin'
  const [tab, set] = useState(0),
    [uid, select] = useState(me.id),
    [adj, adjust] = useState('0'),
    [msg, notify] = useState('')
  const { today, staff, salaries, slips, leave, shifts } = data
  const person = (id: number) => users.find((u) => u.id === id)?.name || me.name
  const profile = staff.find((s) => s.uid === uid),
    pay = salaries.find((s) => s.uid === uid)
  const current = shifts.find((s) => s.uid === me.id && !s.finish)
  const done = shifts.some((s) => s.uid === me.id && s.day === today && s.finish)
  const pending = leave.filter((l) => l.status === 'Pending').length
  function reset() {
    clear()
    notify('')
    adjust('0')
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body = Object.fromEntries(new FormData(form)) as Record<string, string>
    if (
      body.type === 'publish' &&
      !confirm(
        'Publish this pilot statement to ' +
          person(uid) +
          ' for ' +
          body.period +
          '? It cannot be edited.',
      )
    )
      return
    notify('')
    if (await save({ ...body, uid: String(uid) })) {
      notify(
        (
          {
            profile: 'Employee saved',
            salary: 'Salary saved',
            publish: 'Statement published',
            leave: 'Request submitted',
          } as Record<string, string>
        )[body.type],
      )
      if (body.type === 'leave' || body.type === 'publish') form.reset()
      adjust('0')
    }
  }
  const field = (name: string, label: string, value = '', type = 'text') => (
    <label>
      {label}
      <input
        required
        className="form-control"
        name={name}
        defaultValue={value}
        type={type}
        maxLength={100}
      />
    </label>
  )
  const action = (type: string, label: string) => (
    <>
      <input type="hidden" name="type" value={type} />
      <button disabled={busy} className="btn btn-primary mt-3">
        {label}
      </button>
    </>
  )
  const picker = admin && (
    <label>
      Employee account
      <select
        className="form-select"
        value={uid}
        onChange={(e) => {
          reset()
          select(Number(e.target.value))
        }}
      >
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
  return (
    <>
      <div className="heading">
        <div>
          <h1>People & payroll</h1>
          <span className="muted">
            {admin ? 'Company records' : 'Employee self-service'} · {today}
          </span>
        </div>
        <button
          className="btn btn-primary"
          disabled={busy || (!current && done)}
          onClick={() => {
            reset()
            void save({ type: current ? 'out' : 'in' })
          }}
        >
          <Clock3 size={18} />
          {current ? 'Check out' : done ? 'Shift completed' : 'Check in'}
        </button>
      </div>
      <div className="hireTabs">
        {[ContactRound, Clock3, CalendarDays, Wallet].map((Icon, i) => (
          <button
            key={i}
            className={tab === i ? 'active' : ''}
            onClick={() => {
              reset()
              set(i)
            }}
          >
            <Icon size={16} />{' '}
            {
              [
                admin ? 'Employees' : 'My profile',
                'Attendance',
                'Leave' + (pending ? ' (' + pending + ')' : ''),
                'Payroll',
              ][i]
            }
          </button>
        ))}
      </div>
      {msg && (
        <div role="status" className="alert alert-success">
          {msg}
        </div>
      )}
      {tab === 0 && (
        <div className="opsGrid">
          <article>
            <h2>{admin ? 'Employee details' : me.name}</h2>
            {admin ? (
              <>
                {picker}
                <form key={uid} onSubmit={submit}>
                  {field('code', 'Employee ID', profile?.code)}
                  {field('department', 'Department', profile?.department)}
                  {field('title', 'Job title', profile?.title)}
                  {field('joined', 'Joining date', profile?.joined, 'date')}
                  {action('profile', 'Save employee')}
                </form>
              </>
            ) : (
              me.email
            )}
          </article>
          <article>
            <h2>{admin ? 'Directory' : 'Employment details'}</h2>
            {!staff.length && (
              <p className="muted">
                No profiles yet. An administrator can link a profile to an existing account.
              </p>
            )}
            {staff.map((s) => (
              <div className="entry" key={s.uid}>
                <div>
                  <strong>
                    {person(s.uid)} · {s.code}
                  </strong>
                  <div>
                    {s.title} · {s.department}
                  </div>
                  <span className="muted">Joined {s.joined}</span>
                </div>
                {admin && users.find((u) => u.id === s.uid)?.active === 1 && (
                  <button
                    className="btn btn-light"
                    onClick={() => {
                      reset()
                      select(s.uid)
                    }}
                  >
                    Edit
                  </button>
                )}
              </div>
            ))}
          </article>
        </div>
      )}
      {tab === 1 && (
        <article>
          <h2>Attendance history</h2>
          <p className="muted">One shift per server day. Times shown in your local timezone.</p>
          {!shifts.length && 'Check in to start your shift.'}
          {shifts.map((s) => (
            <div key={s.id} className="entry">
              <div>
                <strong>{person(s.uid)}</strong> · {s.day}
                <div>
                  {time(s.start)} — {s.finish ? time(s.finish) : 'In progress'}
                </div>
              </div>
              <small>
                {s.finish
                  ? Math.floor((Date.parse(s.finish) - Date.parse(s.start)) / 60000) + ' min'
                  : 'On shift'}
              </small>
            </div>
          ))}
        </article>
      )}
      {tab === 2 && (
        <div className="opsGrid">
          <article>
            <h2>Request leave</h2>
            <form onSubmit={submit}>
              {field('start', 'First day', '', 'date')}
              {field('finish', 'Last day', '', 'date')}
              {field('reason', 'Reason')}
              {action('leave', 'Submit request')}
            </form>
          </article>
          <article>
            <h2>Leave requests</h2>
            {!leave.length && 'No requests yet.'}
            {leave.map((l) => (
              <div className="entry" key={l.id}>
                <div>
                  <strong>{person(l.uid)}</strong> · {l.status}
                  <div>
                    {l.start} — {l.finish}
                  </div>
                  {l.reason}
                </div>
                {admin &&
                  l.status === 'Pending' &&
                  (l.uid === me.id ? (
                    <span className="muted">Needs another administrator</span>
                  ) : (
                    <div>
                      {['Approved', 'Rejected'].map((type) => (
                        <button
                          className="btn btn-light"
                          key={type}
                          disabled={busy}
                          onClick={() => {
                            reset()
                            void save({ type, id: String(l.id) })
                          }}
                        >
                          {type === 'Approved' ? 'Approve' : 'Reject'}
                        </button>
                      ))}
                    </div>
                  ))}
              </div>
            ))}
          </article>
        </div>
      )}

      {tab === 3 && (
        <div className="opsGrid" key={uid}>
          <article>
            <h2>Monthly salary</h2>
            {picker}
            {!profile ? (
              <p className="muted mt-3">An employee profile is required.</p>
            ) : admin ? (
              <form onSubmit={submit}>
                {field('currency', 'Currency code', pay?.currency)}
                {field('basic', 'Basic pay', pay ? amount(pay.basic) : '')}
                {field('extra', 'Allowances', pay ? amount(pay.extra) : '0')}
                {field('deductions', 'Deductions', pay ? amount(pay.deductions) : '0')}
                {action('salary', 'Save salary')}
              </form>
            ) : pay ? (
              <p>
                {pay.currency} {amount(pay.basic)} basic + {amount(pay.extra)} allowances −{' '}
                {amount(pay.deductions)} deductions
              </p>
            ) : (
              'No salary assigned.'
            )}
          </article>
          <div className="opsList">
            {admin && pay && (
              <article>
                <h2>Monthly calculation · {person(uid)}</h2>
                <p className="muted">
                  Uses saved salary. Review tax, leave and partial months manually. No payment is
                  sent.
                </p>
                <form
                  onSubmit={submit}
                  key={[pay.currency, pay.basic, pay.extra, pay.deductions].join('/')}
                >
                  <input
                    type="hidden"
                    name="snapshot"
                    value={[pay.currency, pay.basic, pay.extra, pay.deductions].join('/')}
                  />
                  {field('period', 'Pay month', today.slice(0, 7), 'month')}
                  <label>
                    Adjustment (+ or −)
                    <input
                      className="form-control"
                      type="number"
                      required
                      step=".01"
                      name="adjustment"
                      value={adj}
                      onChange={(e) => adjust(e.target.value)}
                    />
                  </label>
                  <label>
                    Adjustment reason
                    <input
                      className="form-control"
                      name="note"
                      required={!!Number(adj)}
                      maxLength={100}
                    />
                  </label>
                  <div className="entry">
                    Estimated net pay{' '}
                    <strong>
                      {pay.currency} {amount(total(pay) + Math.round(Number(adj) * 100))}
                    </strong>
                  </div>
                  {action('publish', 'Publish pilot statement')}
                </form>
              </article>
            )}
            <article>
              <h2>Published statements</h2>
              {!slips.some((s) => s.uid === uid) && (
                <p className="muted">No statements for this employee yet.</p>
              )}
              {slips
                .filter((s) => s.uid === uid)
                .map((s) => (
                  <div className="entry" key={s.id}>
                    <div>
                      <strong>
                        {s.period} · {person(uid)}
                      </strong>
                      <div>
                        Basic {amount(s.basic)} · Allowances {amount(s.extra)}
                      </div>
                      <div>
                        Deductions {amount(s.deductions)} · Adjustment {amount(s.adjustment)}
                      </div>
                      {s.note}
                    </div>
                    <strong>
                      Net {s.currency} {amount(total(s) + s.adjustment)}
                    </strong>
                  </div>
                ))}
            </article>
          </div>
        </div>
      )}
    </>
  )
}
