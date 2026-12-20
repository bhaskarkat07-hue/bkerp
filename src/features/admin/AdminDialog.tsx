import React, { type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { State } from '../../app/types'
export const labels: Record<string, string> = {
  company: 'Rename company',
  branch: 'Add branch',
  user: 'Add member',
  password: 'Change password',
  recovery: 'Generate recovery code',
}
export function AdminDialog({
  modal,
  company,
  branches,
  run,
  busy,
  error,
  warn,
  show,
}: {
  modal: string
  company: string
  branches: State['branches']
  run: (action: string, body: Record<string, string>) => Promise<boolean>
  busy: boolean
  error: string
  warn: (message: string) => void
  show: (name: string) => void
}) {
  function form(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const body: Record<string, string> = {}
    for (const [key, value] of new FormData(e.currentTarget)) {
      if (typeof value === 'string') body[key] = value
    }
    void run(modal, body)
  }
  const field = (key: string, label: string, type = 'text', value = '') => (
    <label>
      {label}
      <input
        className="form-control"
        name={key}
        type={type}
        required
        minLength={type === 'password' ? 12 : 1}
        maxLength={100}
        defaultValue={value}
      />
    </label>
  )
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal()
      }}
      onCancel={() => {
        show('')
        warn('')
      }}
    >
      <form onSubmit={form}>
        <button
          type="button"
          className="btn float-end"
          aria-label="Close"
          onClick={() => {
            show('')
            warn('')
          }}
        >
          <X />
        </button>
        <h2>{labels[modal]}</h2>

        {['branch', 'company', 'user'].includes(modal) &&
          field('name', 'Name', 'text', modal === 'company' ? company : '')}
        {modal === 'user' && (
          <>
            {field('email', 'Email', 'email')}
            {field('password', 'Password (12+ characters)', 'password')}
          </>
        )}
        {['password', 'recovery'].includes(modal) &&
          field('current', 'Current password', 'password')}
        {modal === 'password' && field('password', 'New password (12+ characters)', 'password')}
        {modal === 'user' && (
          <>
            <label>
              Role
              <select name="role" className="form-select">
                <option>Member</option>
                <option>Admin</option>
              </select>
            </label>
            <label>
              Branch
              <select name="branch" className="form-select">
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {error && (
          <div role="alert" className="text-danger">
            {error}
          </div>
        )}
        <button disabled={busy} className="btn btn-primary mt-4 w-100">
          {labels[modal]}
        </button>
      </form>
    </dialog>
  )
}
