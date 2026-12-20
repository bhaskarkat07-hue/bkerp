import React, { useState } from 'react'
import { Download, TrendingUp, Users, Briefcase, Target } from 'lucide-react'
import type { HiringData } from '../recruitment/Hiring'
import type { Books } from '../finance/FinanceView'
import type { WorkData } from '../work/WorkHub'
import { workbook, type Report } from './workbook'

const examples = [
  'revenue forecast expected revenue projection predict income next month',
  'outstanding unpaid invoices receivables client dues collections owed balance',
  'how many joined joinings placements hired hires conversion rate',
  'which tasks overdue late overdue deadlines pending work',
  'recruiter performance recruiter results hiring team productivity',
  'open jobs positions openings vacancies vacancies',
]
// Compare the question to local intent examples using normalized word vectors.
function intent(text: string) {
  const words = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .match(/[a-z]+/g)
        ?.filter(
          (w) =>
            ![
              'how',
              'many',
              'which',
              'the',
              'are',
              'what',
              'is',
              'a',
              'my',
              'our',
              'do',
              'we',
              'have',
            ].includes(w),
        ),
    )
  const input = words(text)
  const scores = examples.map((s) => {
    const tokens = words(s)
    return (
      [...tokens].filter((w) => input.has(w)).length /
      Math.sqrt(tokens.size * Math.max(1, input.size))
    )
  })
  const best = Math.max(...scores)
  return best >= 0.2 ? scores.indexOf(best) : -1
}
function tags(text: string) {
  const alias = new Map([
    ['js', 'javascript'],
    ['reactjs', 'react'],
    ['ts', 'typescript'],
    ['ms excel', 'excel'],
    ['nodejs', 'node.js'],
  ])
  return [
    ...new Set(
      (text || '')
        .split(',')
        .map((v) => v.trim().toLowerCase())
        .filter(Boolean)
        .map((v) => alias.get(v) || v),
    ),
  ]
}
const pct = (n: number, d: number) => (d ? ((100 * n) / d).toFixed(1) + '%' : '—')
const show = (n: number) =>
  (n / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function Insights({
  hiring,
  books,
  work,
  users,
  busy,
  save,
}: {
  hiring: HiringData
  books: Books
  work: WorkData
  users: { id: number; name: string }[]
  busy: boolean
  save: (b: Record<string, string>) => Promise<boolean>
}) {
  const { applications, jobs, steps, candidates, clients } = hiring
  const [tab, set] = useState(0),
    [client, choose] = useState(''),
    [month, period] = useState(''),
    [currency, unit] = useState(''),
    [jobId, jobSelect] = useState(''),
    [cid, candidateSelect] = useState(''),
    [question, ask] = useState(''),
    [message, notify] = useState('')
  const today = new Date().toISOString().slice(0, 10)
  const start = new Date(today.slice(0, 7) + '-01T00:00:00Z')
  const months = Array.from({ length: 3 }, (_, i) =>
    new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() - 3 + i, 1))
      .toISOString()
      .slice(0, 7),
  )
  const stages = new Map<number, Set<string>>(),
    dates = new Map<number, string>()
  for (const s of steps) {
    if (!stages.has(s.application)) stages.set(s.application, new Set())
    stages.get(s.application)!.add(s.stage)
    if (s.stage === 'Applied') dates.set(s.application, s.created.slice(0, 7))
  }
  const roles = jobs.filter((j) => !client || j.client === Number(client))
  const assigned = new Map(roles.map((j) => [j.id, j.owner]))
  const cohort = applications.filter(
    (a) => assigned.has(a.job) && (!month || dates.get(a.id) === month),
  )
  const counts = (list: typeof applications) =>
    ['Applied', 'Interview', 'Offer', 'Accepted', 'Joined'].map(
      (s) => list.filter((a) => stages.get(a.id)?.has(s)).length,
    )
  const funnel = counts(cohort)
  const recruiters = users
    .filter((u) => roles.some((j) => j.owner === u.id))
    .map((u) => {
      const stats = counts(cohort.filter((a) => assigned.get(a.job) === u.id))
      return [u.name, ...stats, pct(stats[4], stats[0])]
    })
  const activity = users.map((u) => {
    const t = work.tasks.filter((t) => t.owner === u.id)
    return [
      u.name,
      t.length,
      t.filter((t) => t.status === 'Completed').length,
      t.filter((t) => t.status === 'Review').length,
      t.filter((t) => t.status !== 'Completed' && t.due < today).length,
    ]
  })
  const currencies = Array.from(new Set(books.journal.map((j) => j.currency)))
  const code = currency || currencies[0] || ''
  const invoices = books.journal.filter(
    (j) => j.currency === code && j.credit === 'Placement revenue',
  )
  const history = months.map((m) =>
    invoices.filter((j) => j.day.startsWith(m)).reduce((n, j) => n + j.amount, 0),
  )
  const estimate = invoices.some((j) => j.day.slice(0, 7) <= months[0])
    ? Math.round(history.reduce((a, b) => a + b, 0) / 3)
    : null
  const forecast = estimate === null ? 'Insufficient billing history' : code + ' ' + show(estimate)
  const unpaid = books.ar.filter((a) => a.currency === code).reduce((n, a) => n + a.balance, 0)
  const job = jobs.find((j) => j.id === Number(jobId)) || jobs[0]
  const candidate = candidates.find((c) => c.id === Number(cid)) || candidates[0]
  const required = tags(job?.skills)
  const matches = candidates
    .map((c) => {
      const skills = tags(c.skills)
      const found = required.filter((s) => skills.includes(s))
      return {
        name: c.name,
        id: c.id,
        found,
        missing: required.filter((s) => !skills.includes(s)),
        known: !!skills.length,
      }
    })
    .sort((a, b) => b.found.length - a.found.length)
  const reports: Report[] = [
    {
      name: 'Hiring',
      rows: [
        ['Application month', month || 'All'],
        ['Client', clients.find((c) => c.id === Number(client))?.name || 'All'],
        ['Recruiter', 'Applied', 'Interview', 'Offer', 'Accepted', 'Joined', 'Conversion'],
        ...recruiters,
      ],
    },
    {
      name: 'Workload',
      rows: [['Employee', 'Assigned total', 'Completed', 'Review', 'Overdue'], ...activity],
    },
    {
      name: 'Revenue',
      rows: [
        ['Month', code || 'Currency'],
        ...months.map((m, i) => [m, history[i] / 100]),
        ['Current month estimate', estimate === null ? 'Insufficient history' : estimate / 100],
        ['Outstanding', unpaid / 100],
      ],
    },
    {
      name: 'Skill coverage',
      rows: [
        ['Job', job?.name || 'None'],
        ['Candidate', 'Listed matches', 'Unverified skills'],
        ...matches.map((m) => [m.name, m.found.join(', '), m.missing.join(', ')]),
      ],
    },
  ]
  const answers = [
    forecast,
    code ? code + ' ' + show(unpaid) + ' outstanding' : 'No invoices recorded',
    funnel[4] +
      ' joined from ' +
      cohort.length +
      ' applications · ' +
      pct(funnel[4], cohort.length),
    activity.map((r) => r[0] + ': ' + r[4] + ' overdue').join(' · '),
    recruiters.map((r) => r[0] + ': ' + r[5] + ' joined').join(' · ') ||
      'No recruiters in this selection',
    roles.filter((j) => j.open).length + ' open jobs',
  ]
  async function skills(e: React.FormEvent<HTMLFormElement>, type: string, id: number) {
    e.preventDefault()
    notify('')
    if (
      await save({
        type,
        id: String(id),
        skills: String(new FormData(e.currentTarget).get('skills')),
      })
    )
      notify('Skills saved')
  }
  const table = (headers: string[], rows: (string | number)[][]) => (
    <div className="table-responsive">
      <table className="table">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && 'No records in this selection.'}
    </div>
  )
  return (
    <>
      <div className="heading">
        <div>
          <h1>Insights</h1>
          <span className="muted">Company reports · {today} UTC</span>
        </div>
        <button className="btn btn-primary" onClick={() => workbook(reports)}>
          <Download size={17} /> Export Excel
        </button>
      </div>
      <div className="hireTabs">
        {['Performance', 'Skill matching', 'Ask Work2Hire'].map((s, i) => (
          <button key={s} className={tab === i ? 'active' : ''} onClick={() => set(i)}>
            {s}
          </button>
        ))}
      </div>
      {tab !== 1 && (
        <div className="d-flex gap-2 flex-wrap mb-3">
          <select
            className="form-select w-auto mw-100"
            aria-label="Hiring client"
            value={client}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">All clients</option>
            {clients.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="form-select w-auto"
            aria-label="Application month"
            value={month}
            onChange={(e) => period(e.target.value)}
          >
            <option value="">All application months</option>
            {Array.from(new Set(dates.values())).map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          {!!code && (
            <select
              className="form-select w-auto"
              aria-label="Revenue currency"
              value={code}
              onChange={(e) => unit(e.target.value)}
            >
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {tab === 0 && (
        <>
          <div className="metrics">
            {[Users, Briefcase, Target, TrendingUp].map((Icon, i) => (
              <article key={i}>
                <div className="d-flex align-items-center gap-2">
                  <i>
                    <Icon size={17} />
                  </i>
                  {['Applications', 'Offers', 'Joined', 'Conversion'][i]}
                </div>
                <div className="stat">
                  {[cohort.length, funnel[2], funnel[4], pct(funnel[4], cohort.length)][i]}
                </div>
              </article>
            ))}
          </div>
          <div className="charts">
            <article>
              <h2>Recruitment funnel</h2>
              <span className="muted">Applications reaching each stage, including later exits</span>
              {['Applied', 'Interview', 'Offer', 'Accepted', 'Joined'].map((s, i) => (
                <div className="funnel" key={s}>
                  {s}
                  <b className="float-end">{funnel[i]}</b>
                  <div className="progress">
                    <div
                      style={{
                        width: cohort.length ? pct(funnel[i], cohort.length) : 0,
                        background: '#098979',
                      }}
                    />
                  </div>
                </div>
              ))}
            </article>
            <article>
              <h2>Revenue outlook</h2>
              <div className="muted">Company-wide · {code} · Current month estimate</div>
              <h2 className="my-3">{forecast}</h2>
              {months.map((m, i) => (
                <div className="entry" key={m}>
                  {m}
                  <strong>{show(history[i])}</strong>
                </div>
              ))}
              <p className="muted mt-2">
                Average placement fees invoiced across three full months. Months without invoices
                count as zero once history begins.
              </p>
            </article>
          </div>
          <article>
            <h2>Recruiter performance</h2>
            {table(
              ['Recruiter', 'Applied', 'Interview', 'Offer', 'Accepted', 'Joined', 'Conversion'],
              recruiters,
            )}
          </article>
          <article className="mt-3">
            <h2>Team workload</h2>
            <span className="muted">Company-wide · All tasks</span>
            {table(['Employee', 'Assigned total', 'Completed', 'Review', 'Overdue'], activity)}
          </article>
        </>
      )}
      {tab === 1 && (
        <>
          <div className="opsGrid">
            {[true, false].map((isJob) => {
              const item = isJob ? job : candidate
              return (
                <article key={String(isJob)}>
                  <h2>{isJob ? 'Job requirements' : 'Candidate skills'}</h2>
                  {item ? (
                    <form
                      key={item.id}
                      onSubmit={(e) => skills(e, isJob ? 'jobSkills' : 'candidateSkills', item.id)}
                    >
                      <label>
                        {isJob ? 'Job' : 'Candidate'}
                        <select
                          className="form-select"
                          value={item.id}
                          onChange={(e) => {
                            ;(isJob ? jobSelect : candidateSelect)(e.target.value)
                            notify('')
                          }}
                        >
                          {(isJob ? jobs : candidates).map((j) => (
                            <option value={j.id} key={j.id}>
                              {j.name} #{j.id}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        {isJob ? 'Required skills' : 'Listed skills'}
                        <input
                          className="form-control"
                          name="skills"
                          maxLength={100}
                          defaultValue={item.skills}
                          placeholder="Excel, SQL, React"
                        />
                      </label>
                      <button className="btn btn-primary mt-3" disabled={busy}>
                        {isJob ? 'Save requirements' : 'Save candidate skills'}
                      </button>
                    </form>
                  ) : (
                    'Add records in Recruitment.'
                  )}
                </article>
              )
            })}
          </div>
          <p role="status">{message}</p>
          <article>
            <h2>Skill coverage</h2>
            <p className="muted">
              Compares comma-separated skills and common aliases. Verify unlisted skills with the
              candidate. No application status changes.
            </p>
            {required.length
              ? table(
                  ['Candidate', 'Coverage', 'Matched', 'To verify'],
                  matches.map((m) => [
                    m.name + ' #' + m.id,
                    m.known ? pct(m.found.length, required.length) : 'Unknown',
                    m.found.join(', ') || '—',
                    m.missing.join(', ') || '—',
                  ]),
                )
              : 'Save job requirements to compare candidates.'}
          </article>
        </>
      )}
      {tab === 2 && (
        <article>
          <h2>Ask Work2Hire</h2>
          <p className="muted">
            Local question matching · Hiring filters apply to joinings and recruiter results.
            Finance covers the selected currency company-wide. Workload covers all tasks.
          </p>
          <form
            className="d-flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              ask(String(new FormData(e.currentTarget).get('question')))
            }}
          >
            <input
              className="form-control"
              name="question"
              aria-label="Question"
              placeholder="How many candidates joined?"
              required
            />
            <button className="btn btn-primary">Ask</button>
          </form>
          {question && (
            <div className="alert alert-light mt-3">
              <strong>{question}</strong>
              <p className="mb-0">
                {answers[intent(question)] || 'Try one of the report questions below.'}
              </p>
            </div>
          )}
          <div className="d-flex flex-wrap gap-2 mt-3">
            {[
              'Revenue forecast',
              'Outstanding invoices',
              'How many joined?',
              'Overdue tasks',
              'Recruiter results',
              'Open jobs',
            ].map((s) => (
              <button className="btn btn-light" key={s} onClick={() => ask(s)}>
                {s}
              </button>
            ))}
          </div>
        </article>
      )}
    </>
  )
}
