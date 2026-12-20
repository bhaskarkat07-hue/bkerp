import React, { useState } from 'react'
import type { HiringData } from '../recruitment/Hiring'
type Invoice = {
  id: number
  app: number
  issued: string
  due: string
  fee: number
  base: number
  rate: number
  bonus: number
  currency: string
  agreement: string
  triggerAt: string
}
export type Ops = {
  interviews: { id: number; app: number; atTime: string; status: string; details: string }[]
  files: { id: number; app: number; name: string }[]
  invoices: Invoice[]
  receipts: { id: number; invoice: number; amount: number; posted: string; ref: string }[]
}
export function Operations({
  data,
  hiring,
  company,
  admin,
  busy,
  save,
  clear,
}: {
  data: Ops
  hiring: HiringData
  company: string
  admin: boolean
  busy: boolean
  save: (body: Record<string, string>) => Promise<boolean>
  clear: () => void
}) {
  const [tab, select] = useState(0),
    [mode, choose] = useState('Fixed'),
    [base, setBase] = useState(''),
    [rate, setRate] = useState(''),
    [error, warn] = useState(''),
    [print, focus] = useState(0)
  const { interviews, files, invoices, receipts } = data
  const { applications, jobs, candidates, clients } = hiring
  const choices = applications.filter((a) =>
    tab === 0
      ? !['Rejected', 'Withdrawn', 'Joined'].includes(a.stage)
      : tab === 1 || (a.stage === 'Joined' && !invoices.some((i) => i.app === a.id)),
  )
  function details(id: number) {
    const a = applications.find((a) => a.id === id)!
    const job = jobs.find((j) => j.id === a.job)!
    return {
      label:
        candidates.find((c) => c.id === a.candidate)?.name +
        ' · ' +
        job.name +
        ' · ' +
        clients.find((c) => c.id === job.client)?.name,
      recruiter: job.recruiter,
    }
  }
  const type = ['interview', 'file', 'invoice'][tab]
  const field = (key: string, label: string, input = 'text') => (
    <label>
      {label}
      <input required className="form-control" type={input} name={key} maxLength={100} />
    </label>
  )
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    clear()
    warn('')
    const form = e.currentTarget,
      fd = new FormData(form)
    const body: Record<string, string> = { type }
    for (const [k, v] of fd) if (typeof v === 'string') body[k] = v
    if (type === 'file') {
      const file = fd.get('pdf') as File
      if (file.size > 3145728 || file.name.length > 100)
        return warn('Use a PDF up to 3 MB with a name under 100 characters.')
      body.name = file.name
      const reader = new FileReader()
      try {
        body.content = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(String(reader.result).split(',')[1])
          reader.onerror = reject
          reader.readAsDataURL(file)
        })
      } catch {
        return warn('Unable to read this PDF.')
      }
    }
    if (body.atTime) body.atTime = new Date(body.atTime).toISOString()
    if (await save(body)) {
      form.reset()
      setBase('')
      setRate('')
      choose('Fixed')
    }
  }
  function bill(i: Invoice) {
    const payments = receipts.filter((r) => r.invoice === i.id)
    const paid = payments.reduce((s, r) => s + r.amount, 0)
    const left = i.fee - paid
    const eligible =
      i.triggerAt === 'Proportional' || !left ? Math.floor((paid * i.bonus + 5000) / 10000) : 0
    const money = (n: number) => i.currency + ' ' + (n / 100).toFixed(2)
    return (
      <article key={i.id} className={print === i.id ? 'paper' : ''}>
        <div className="heading">
          <h2>Invoice #{i.id}</h2>
          <small>
            {!left
              ? 'Paid'
              : i.due < new Date().toISOString().slice(0, 10)
                ? 'Overdue'
                : paid
                  ? 'Partial'
                  : 'Open'}
          </small>
        </div>
        <strong>{company}</strong>
        <p>{details(i.app).label}</p>
        <div className="muted">
          Issued {i.issued} · Due {i.due}
          <br />
          Agreement {i.agreement} · {i.rate ? i.rate / 100 + '% of ' + money(i.base) : 'Fixed fee'}
        </div>
        <div className="entry">
          Placement fee <strong>{money(i.fee)}</strong>
        </div>
        {payments.map((r) => (
          <div key={r.id} className="entry">
            {r.posted} · {r.ref}
            <span>− {money(r.amount)}</span>
          </div>
        ))}
        <div className="entry">
          Balance <strong>{money(left)}</strong>
        </div>
        <div className="d-print-none">
          <p className="mt-3">
            Incentive estimate · {details(i.app).recruiter}
            <br />
            <strong>{money(eligible)}</strong> · {i.bonus / 100}% · {i.triggerAt}
          </p>
          {!!left && (
            <form onSubmit={submit}>
              <input type="hidden" name="type" value="payment" />
              <input type="hidden" name="id" value={i.id} />
              {field('amount', 'Receipt amount')}
              {field('ref', 'Unique payment reference')}
              <button className="btn btn-primary mt-3" disabled={busy}>
                Record payment
              </button>
            </form>
          )}
          <button
            className="btn btn-light mt-3"
            onClick={() => {
              focus(i.id)
              setTimeout(() => window.print(), 100)
            }}
          >
            Print invoice
          </button>
        </div>
      </article>
    )
  }
  const fee =
    mode === 'Fixed'
      ? Number(base)
      : Math.floor(
          (Math.round(Number(base) * 100) * Math.round(Number(rate) * 100) + 5000) / 10000,
        ) / 100
  return (
    <>
      <div className="heading">
        <h1>Operations</h1>
      </div>
      <div className="hireTabs">
        {['Interviews', 'Documents', 'Billing'].slice(0, admin ? 3 : 2).map((t, i) => (
          <button
            key={t}
            className={tab === i ? 'active' : ''}
            onClick={() => {
              select(i)
              clear()
              warn('')
              choose('Fixed')
              setBase('')
              setRate('')
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="opsGrid">
        <article key={type}>
          <h2>{['Schedule interview', 'Upload document', 'Create invoice'][tab]}</h2>
          {!choices.length ? (
            <p className="muted">
              {tab === 2
                ? 'No unbilled confirmed joinings.'
                : 'No eligible applications. Add one in Recruitment.'}
            </p>
          ) : (
            <form onSubmit={submit}>
              <label>
                Application
                <select required className="form-select" name="app">
                  {choices.map((a) => (
                    <option key={a.id} value={a.id}>
                      {details(a.id).label} #{a.id}
                    </option>
                  ))}
                </select>
              </label>
              {tab === 0 && (
                <>
                  {field('atTime', 'Date and time (local)', 'datetime-local')}
                  {field('details', 'Interviewer and meeting details')}
                </>
              )}
              {tab === 1 && (
                <label>
                  PDF · up to 3 MB
                  <input className="form-control" type="file" name="pdf" accept=".pdf" required />
                </label>
              )}
              {tab === 2 && (
                <>
                  {field('agreement', 'Agreement reference')}
                  <label>
                    Currency code
                    <input
                      required
                      className="form-control"
                      name="currency"
                      placeholder="e.g. INR"
                      pattern="[A-Z]{3}"
                      maxLength={3}
                    />
                  </label>
                  <label>
                    Fee method
                    <select
                      className="form-select"
                      name="mode"
                      value={mode}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option>Fixed</option>
                      <option>Percentage</option>
                    </select>
                  </label>
                  <label>
                    {mode === 'Fixed' ? 'Placement fee' : 'Annual compensation'}
                    <input
                      className="form-control"
                      name="base"
                      required
                      type="number"
                      min=".01"
                      step=".01"
                      value={base}
                      onChange={(e) => setBase(e.target.value)}
                    />
                  </label>
                  {mode !== 'Fixed' && (
                    <label>
                      Fee %
                      <input
                        className="form-control"
                        name="rate"
                        type="number"
                        required
                        min=".01"
                        max="100"
                        step=".01"
                        value={rate}
                        onChange={(e) => setRate(e.target.value)}
                      />
                    </label>
                  )}
                  {field('due', 'Due date', 'date')}
                  {field('bonus', 'Recruiter incentive % (0 for none)')}
                  <label>
                    Incentive release
                    <select className="form-select" name="triggerAt">
                      <option>Proportional</option>
                      <option>Full payment</option>
                    </select>
                  </label>
                  <p className="mt-3">
                    Fee before tax · <strong>{fee.toFixed(2)}</strong>
                  </p>
                  <p className="muted">
                    Internal placement invoice. Tax and adjustments are not included.
                  </p>
                </>
              )}
              {error && <p role="alert">{error}</p>}
              <button className="btn btn-primary mt-3" disabled={busy}>
                {['Schedule', 'Upload PDF', 'Create invoice'][tab]}
              </button>
            </form>
          )}
        </article>
        <div className="opsList">
          {tab === 2 ? (
            invoices.map(bill)
          ) : (
            <article>
              <h2>{tab ? 'Application files' : 'Interview schedule'}</h2>
              {tab === 0
                ? interviews.map((r) => (
                    <div className="entry" key={r.id}>
                      <div>
                        <strong>{details(r.app).label}</strong>
                        <div>
                          {new Date(r.atTime).toLocaleString()} · {r.status}
                        </div>
                        {r.details}
                      </div>
                      {r.status === 'Scheduled' && (
                        <div>
                          {['finish', 'cancel'].map((t) => (
                            <button
                              key={t}
                              className="btn btn-light"
                              disabled={busy}
                              onClick={() => save({ type: t, id: String(r.id) })}
                            >
                              {t === 'finish' ? 'Complete' : 'Cancel'}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                : files.map((r) => (
                    <div className="entry" key={r.id}>
                      {details(r.app).label}
                      <a href={'/api/pdf?id=' + r.id}>{r.name}</a>
                    </div>
                  ))}
              {!(tab ? files : interviews).length && <p className="muted">No records yet.</p>}
            </article>
          )}
        </div>
      </div>
    </>
  )
}
