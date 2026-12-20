import React, { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { HiringData } from './Hiring'
export function ActivityChart({ data }: { data: HiringData }) {
  const [days, range] = useState(7),
    [picked, focus] = useState(-1)
  const points = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - 1 - i) * 86400000)
    return { date: date.toISOString().slice(0, 10), n: 0 }
  })
  const index = new Map(points.map((p) => [p.date, p]))
  for (const s of data.steps)
    if (s.stage === 'Applied') {
      const p = index.get(s.created.slice(0, 10))
      if (p) p.n++
    }
  const max = Math.max(1, ...points.map((p) => p.n))
  const current = points[picked]
  const total = points.reduce((a, p) => a + p.n, 0)
  const label = (date: string) =>
    new Date(date).toLocaleDateString('en', { timeZone: 'UTC', month: 'short', day: 'numeric' })
  return (
    <article className="trendPanel">
      <div className="heading">
        <div>
          <h2>Application volume</h2>
          <span className="muted">New applications per day · UTC</span>
        </div>
        <select
          className="form-select w-auto"
          aria-label="Activity window"
          value={days}
          onChange={(e) => {
            range(Number(e.target.value))
            focus(-1)
          }}
        >
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              {n} days
            </option>
          ))}
        </select>
      </div>
      <div className="readout">
        <ArrowUpRight size={20} />
        {current
          ? label(current.date) + ' · ' + current.n
          : total + (total === 1 ? ' application' : ' applications')}
      </div>
      <div className="bars">
        {points.map((p, i) => (
          <button
            key={p.date}
            aria-label={label(p.date) + ': ' + p.n}
            aria-pressed={picked === i}
            onMouseEnter={() => focus(i)}
            onFocus={() => focus(i)}
            onClick={() => focus(i)}
            style={{ backgroundSize: '100% ' + (p.n ? Math.max(2, (p.n / max) * 100) : 0) + '%' }}
          />
        ))}
      </div>
      <div className="d-flex justify-content-between muted mt-2">
        <span>{label(points[0].date)}</span>
        <button onClick={() => focus(-1)}>Show total</button>
        <span>Today</span>
      </div>
    </article>
  )
}
