import React, { useState } from 'react'
import { Landmark, ArrowDownLeft, ArrowUpRight, ChartNoAxesCombined } from 'lucide-react'
type Item = {
  id: number
  ref: string
  vendor: number
  currency: string
  amount: number
  posted: string
}
type Entry = {
  source: string
  day: string
  currency: string
  debit: string
  credit: string
  amount: number
}
export type Books = {
  vendors: { id: number; name: string; contact: string }[]
  orders: (Item & { status: string; description: string })[]
  bills: (Item & { category: string; due: string; balance: number; po: number | null })[]
  payments: { id: number; bill: number; amount: number; posted: string; ref: string }[]
  ar: { id: number; currency: string; name: string; due: string; balance: number }[]
  journal: Entry[]
}
const money = (n: number) =>
  (n / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const tabs = ['Reports', 'Vendors', 'Purchase orders', 'Expenses', 'Balances', 'Journal']
export function Finance({
  data,
  busy,
  save,
  clear,
  readOnly,
}: {
  readOnly: boolean
  data: Books
  busy: boolean
  save: (body: Record<string, string>) => Promise<boolean>
  clear: () => void
}) {
  const { vendors, orders, bills, payments, ar, journal } = data
  const [tab, set] = useState(0),
    [code, currency] = useState(''),
    [month, period] = useState(''),
    [po, choose] = useState(''),
    [message, notify] = useState('')
  const vendor = (id: number) => vendors.find((v) => v.id === id)?.name
  const order = orders.find((o) => o.id === Number(po))
  const currencies = Array.from(new Set(journal.map((j) => j.currency))).sort()
  const unit = code || currencies[0] || ''
  const today = new Date().toISOString().slice(0, 10)
  const rows = journal.filter((j) => j.currency === unit && j.day.startsWith(month))
  const sum = (entries: Entry[]) => entries.reduce((s, e) => s + e.amount, 0)
  const revenue = sum(rows.filter((j) => j.credit === 'Placement revenue')),
    expenses = sum(rows.filter((j) => j.debit.startsWith('Expense')))
  const incoming = sum(rows.filter((j) => j.debit === 'Cash')),
    outgoing = sum(rows.filter((j) => j.credit === 'Cash'))
  const accounts = Array.from(new Set(rows.flatMap((j) => [j.debit, j.credit]))).sort()
  const balances = accounts.map((name) => ({
    name,
    value: sum(rows.filter((j) => j.debit === name)) - sum(rows.filter((j) => j.credit === name)),
  }))
  const debit = balances.reduce((s, b) => s + Math.max(0, b.value), 0),
    credit = balances.reduce((s, b) => s + Math.max(0, -b.value), 0)
  function go(i: number) {
    clear()
    notify('')
    choose('')
    set(i)
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body = Object.fromEntries(new FormData(form)) as Record<string, string>
    notify('')
    if (await save(body)) {
      form.reset()
      choose('')
      notify(
        (
          {
            vendor: 'Vendor added',
            order: 'Order created',
            bill: 'Expense posted',
            payment: 'Payment recorded',
          } as Record<string, string>
        )[body.type],
      )
    }
  }
  const field = (key: string, label: string, optional = false) => (
    <label>
      {label}
      <input
        className="form-control"
        required={!optional}
        name={key}
        type={key === 'due' ? 'date' : key === 'amount' ? 'number' : 'text'}
        step=".01"
        min={key === 'amount' ? '.01' : undefined}
        maxLength={key === 'currency' ? 3 : 100}
        pattern={key === 'currency' ? '[A-Z]{3}' : undefined}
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
  const line = (label: string, n: number) => (
    <div className="entry" key={label}>
      {label}
      <strong>{money(n)}</strong>
    </div>
  )
  const due = (date: string) => (
    <span className={date < today ? 'text-danger' : 'muted'}>
      {date < today ? 'Overdue since' : 'Due'} {date}
    </span>
  )
  const party = (
    <>
      <label>
        Vendor
        <select required name="vendor" className="form-select">
          {vendors.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </label>
      {field('currency', 'Currency code (e.g. INR)')}
      {field('amount', 'Amount')}
    </>
  )
  const entryTab = tab === 1 || tab === 2 || tab === 3
  return (
    <>
      <div className="heading">
        <div>
          <h1>Finance</h1>
          <span className="muted">
            {readOnly ? 'Read-only finance reports' : 'Placement billing and vendor expenses'} ·
            Pilot
          </span>
        </div>
        {[0, 5].includes(tab) && unit && (
          <div className="d-flex flex-wrap gap-2">
            <select
              className="form-select w-auto"
              value={unit}
              aria-label="Currency"
              onChange={(e) => {
                currency(e.target.value)
                period('')
              }}
            >
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              className="form-select w-auto"
              aria-label="Reporting month"
              value={month}
              onChange={(e) => period(e.target.value)}
            >
              <option value="">All months</option>
              {Array.from(
                new Set(journal.filter((j) => j.currency === unit).map((j) => j.day.slice(0, 7))),
              ).map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="hireTabs">
        {tabs.map(
          (t, i) =>
            (!readOnly || i === 0 || i === 5) && (
              <button key={t} className={i === tab ? 'active' : ''} onClick={() => go(i)}>
                {t}
              </button>
            ),
        )}
      </div>
      {message && (
        <div role="status" className="alert alert-success">
          {message}
        </div>
      )}
      {(tab === 0 || tab === 5) && !unit ? (
        <article>
          <h2>Start your ledger</h2>Issue a placement invoice in Operations or add a vendor and post
          a bill here.
        </article>
      ) : tab === 0 ? (
        <>
          <div className="metrics">
            {[ChartNoAxesCombined, ArrowUpRight, Landmark, ArrowDownLeft].map((Icon, i) => (
              <article key={i}>
                <div className="d-flex gap-2 align-items-center">
                  <i>
                    <Icon size={17} />
                  </i>
                  {['Revenue', 'Expenses', 'Profit / loss', 'Net cash flow'][i]}
                </div>
                <h2 className="mt-3">
                  {unit} {money([revenue, expenses, revenue - expenses, incoming - outgoing][i])}
                </h2>
              </article>
            ))}
          </div>
          <div className="charts">
            <article>
              <h2>Profit & loss</h2>
              {line('Placement revenue', revenue)}
              {accounts
                .filter((a) => a.startsWith('Expense'))
                .map((a) => line(a.slice(10), sum(rows.filter((j) => j.debit === a))))}
              {line('Net result', revenue - expenses)}
            </article>
            <article>
              <h2>Cash flow</h2>
              {line('Client receipts', incoming)}
              {line('Vendor payments', outgoing)}
              {line('Net movement', incoming - outgoing)}
            </article>
          </div>
          <p className="muted">
            Includes recorded invoices, receipts, vendor bills and payments only. Payroll, tax and
            opening balances are excluded.
          </p>
        </>
      ) : null}
      {entryTab && (
        <div className="opsGrid" key={tab}>
          <article>
            <h2>{['', 'New vendor', 'New purchase order', 'Post vendor bill'][tab]}</h2>
            {!vendors.length && tab !== 1 ? (
              <button className="btn btn-light mt-3" onClick={() => go(1)}>
                Add a vendor first
              </button>
            ) : (
              <form onSubmit={submit}>
                {tab === 1 && (
                  <>
                    {field('name', 'Vendor name')}
                    {field('contact', 'Contact', true)}
                    {action('vendor', 'Add vendor')}
                  </>
                )}
                {tab === 2 && (
                  <>
                    {field('ref', 'Order reference')}
                    {field('description', 'Description')}
                    {party}
                    {action('order', 'Create order')}
                  </>
                )}
                {tab === 3 && (
                  <>
                    <label>
                      Purchase order
                      <select
                        className="form-select"
                        name="id"
                        value={po}
                        onChange={(e) => choose(e.target.value)}
                      >
                        <option value="">Direct expense</option>
                        {orders
                          .filter((o) => o.status === 'Open')
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.ref} · {vendor(o.vendor)}
                            </option>
                          ))}
                      </select>
                    </label>
                    {order ? (
                      <p className="mt-3">
                        {order.description} · {order.currency} {money(order.amount)}
                      </p>
                    ) : (
                      party
                    )}
                    {field('ref', 'Bill reference')}
                    <label>
                      Category
                      <select className="form-select" name="category">
                        {['Rent', 'Software', 'Travel', 'Recruitment', 'Utilities', 'Other'].map(
                          (c) => (
                            <option key={c}>{c}</option>
                          ),
                        )}
                      </select>
                    </label>
                    {field('due', 'Due date')}
                    {action('bill', 'Post expense')}
                  </>
                )}
              </form>
            )}
          </article>
          <article>
            <h2>{tabs[tab]}</h2>
            {![0, vendors.length, orders.length, bills.length][tab] && 'No entries yet.'}
            {tab === 1 &&
              vendors.map((v) => (
                <div className="entry" key={v.id}>
                  <strong>{v.name}</strong>
                  {v.contact}
                </div>
              ))}
            {tab === 2 &&
              orders.map((o) => (
                <div className="entry" key={o.id}>
                  <div>
                    <strong>
                      {vendor(o.vendor)} · {o.ref}
                    </strong>
                    <div>{o.description}</div>
                    {o.currency} {money(o.amount)} · {o.status}
                  </div>
                  {o.status === 'Open' && (
                    <div>
                      <button
                        className="btn btn-light"
                        onClick={() => {
                          go(3)
                          choose(String(o.id))
                        }}
                      >
                        Enter bill
                      </button>
                      <button
                        className="btn btn-light"
                        disabled={busy}
                        onClick={() => {
                          if (confirm('Cancel order ' + o.ref + '?'))
                            void save({ type: 'cancel', id: String(o.id) })
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            {tab === 3 &&
              bills.map((b) => (
                <div className="entry" key={b.id}>
                  <div>
                    <strong>
                      {vendor(b.vendor)} · {b.ref}
                    </strong>
                    <div>
                      {b.posted} · {b.category} · {b.currency} {money(b.amount)}
                    </div>
                    {payments
                      .filter((p) => p.bill === b.id)
                      .map((p) => (
                        <div className="muted" key={p.id}>
                          {p.posted} · {p.ref} · Paid {money(p.amount)}
                        </div>
                      ))}
                  </div>
                  {b.balance ? (
                    <button className="btn btn-light" onClick={() => go(4)}>
                      View balances
                    </button>
                  ) : (
                    <small>Paid</small>
                  )}
                </div>
              ))}
          </article>
        </div>
      )}
      {tab === 4 && (
        <div className="opsGrid">
          <article>
            <h2>Receivables</h2>
            <p className="muted">Record incoming payments in Operations → Billing.</p>
            {!ar.some((a) => a.balance) && 'No open invoices.'}
            {ar
              .filter((a) => a.balance)
              .map((a) => (
                <div className="entry" key={a.id}>
                  <div>
                    {a.name} · Invoice #{a.id}
                    <br />
                    {due(a.due)}
                  </div>
                  <strong>
                    {a.currency} {money(a.balance)}
                  </strong>
                </div>
              ))}
          </article>
          <div className="opsList">
            <article>
              <h2>Payables</h2>
              <span className="muted">Record payments already made. No money is transferred.</span>
              {!bills.some((b) => b.balance) && <p>No open bills.</p>}
            </article>
            {bills
              .filter((b) => b.balance)
              .map((b) => (
                <article key={b.id}>
                  <h2>
                    {vendor(b.vendor)} · {b.ref}
                  </h2>
                  {due(b.due)}
                  {line('Balance · ' + b.currency, b.balance)}
                  <form onSubmit={submit}>
                    <input type="hidden" name="id" value={b.id} />
                    {field('amount', 'Payment amount')}
                    {field('ref', 'Payment reference')}
                    {action('payment', 'Record vendor payment')}
                  </form>
                </article>
              ))}
          </div>
        </div>
      )}
      {tab === 5 && unit && (
        <>
          <article>
            <h2>
              {month ? 'Monthly account movements' : 'Trial balance'} · {unit}
            </h2>
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Debit</th>
                    <th>Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.map((b) => (
                    <tr key={b.name}>
                      <td>{b.name}</td>
                      <td>{money(Math.max(b.value, 0))}</td>
                      <td>{money(Math.max(-b.value, 0))}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th>Total</th>
                    <th>{money(debit)}</th>
                    <th>{money(credit)}</th>
                  </tr>
                </tfoot>
              </table>
            </div>
          </article>
          <article className="mt-3">
            <h2>Journal entries</h2>
            {rows.map((r) => (
              <div className="entry" key={r.source}>
                <div>
                  <strong>{r.source}</strong> · {r.day}
                  <div>
                    Debit {r.debit} · Credit {r.credit}
                  </div>
                </div>
                {unit} {money(r.amount)}
              </div>
            ))}
          </article>
        </>
      )}
    </>
  )
}
