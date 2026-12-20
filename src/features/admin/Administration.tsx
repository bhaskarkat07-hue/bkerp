import React from 'react'
import type { State, Person } from '../../app/types'

type AdminProps = {
  state: State
  user: Person
  page: number
  busy: boolean
  code: string
  setCode: (code: string) => void
  show: (modal: string) => void
  run: (action: string, body: Record<string, string>) => Promise<boolean>
}
export function Administration({ state, user, page, busy, code, setCode, show, run }: AdminProps) {
  const { users, branches, audit, company } = state
  const admin = user.role === 'Admin'
  return (
    <>
      {user && page === 10 && (
        <div className="opsGrid">
          <article>
            <h2>Password</h2>
            <p>{user.email}</p>
            <p>Changing your password signs out other sessions and clears your recovery code.</p>
            <button className="btn btn-primary" onClick={() => show('password')}>
              Change password
            </button>
          </article>
          <article>
            <h2>Single-use recovery code</h2>
            <p>
              {state.hasRecovery
                ? 'A code is active. Generating another replaces it.'
                : 'Create a code now so you can reset a forgotten password.'}
            </p>
            {code ? (
              <div className="alert alert-warning">
                Save this code privately before leaving this page.
                <code className="d-block my-3 text-break">{code}</code>
                <button className="btn btn-light" onClick={() => setCode('')}>
                  Hide code
                </button>
              </div>
            ) : (
              <button className="btn btn-light" onClick={() => show('recovery')}>
                Generate recovery code
              </button>
            )}
          </article>
        </div>
      )}
      {page === 1 && admin && (
        <article>
          {users.map((p) => (
            <div className="entry" key={p.id}>
              <div>
                <strong>
                  {p.name} · {p.role}
                </strong>
                {!p.active && ' (inactive)'}
                <div className="muted">
                  {p.email} · {branches.find((b) => b.id === p.branch)?.name}
                </div>
              </div>
              {user.id !== p.id && (
                <div>
                  {(p.role === 'Member' ? ['role', 'toggle', 'grant'] : ['role', 'toggle']).map(
                    (a) => (
                      <button
                        key={a}
                        className="btn btn-light"
                        disabled={busy}
                        onClick={() => {
                          if (confirm('Change access for ' + p.email + '?'))
                            run(a, { id: String(p.id) })
                        }}
                      >
                        {a === 'grant'
                          ? p.finance
                            ? 'Revoke finance view'
                            : 'Grant finance view'
                          : a === 'role'
                            ? 'Make ' + (p.role === 'Admin' ? 'member' : 'admin')
                            : p.active
                              ? 'Disable'
                              : 'Enable'}
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          ))}
        </article>
      )}
      {page === 2 && (
        <article>
          <div className="entry">
            <h2>{company}</h2>
            {admin && (
              <button className="btn btn-light" onClick={() => show('company')}>
                Rename
              </button>
            )}
          </div>
          <div className="eyebrow">Branches</div>
          {branches.map((b) => (
            <div className="entry" key={b.id}>
              {b.name}
            </div>
          ))}
        </article>
      )}
      {page === 3 && admin && (
        <article>
          {audit.map((a) => (
            <div key={a.id} className="entry">
              {a.event}
              <span className="muted">
                {a.actor} · {a.time} UTC
              </span>
            </div>
          ))}
        </article>
      )}
    </>
  )
}
