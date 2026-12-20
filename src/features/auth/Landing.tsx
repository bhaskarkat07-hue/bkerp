import React, { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import './landing.css'

export function Landing({
  setup,
  error,
  busy,
  run,
  clear,
}: {
  setup: boolean
  error: string
  busy: boolean
  run: (action: string, body: Record<string, string>) => Promise<boolean>
  clear: () => void
}) {
  const [reset, recover] = useState(false),
    [visible, reveal] = useState(false)
  const mode = setup ? 'setup' : reset ? 'reset' : 'login'
  const title = setup ? 'Create workspace' : reset ? 'Reset password' : 'Sign in'
  return (
    <div className="goldPage">
      <div className="goldArch leftArch" />
      <div className="goldArch rightArch" />
      <div className="goldBrand">
        <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
          <rect x="1" y="1" width="38" height="38" rx="12" fill="none" stroke="currentColor" />
          <path
            d="M8 13l6 15 6-13 6 13 6-16"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3.5"
          />
        </svg>
        Work2Hire
      </div>
      <div className="goldLayout">
        <div className="goldIntro">
          <svg className="ribbons" viewBox="0 0 600 450" aria-hidden="true">
            <defs>
              <linearGradient id="foil">
                <stop stopColor="#71400c" />
                <stop offset=".22" stopColor="#febc39" />
                <stop offset=".4" stopColor="#fff7ca" />
                <stop offset=".58" stopColor="#9c5e0e" />
                <stop offset=".82" stopColor="#ffdf75" />
                <stop offset="1" stopColor="#693700" />
              </linearGradient>
              <path
                id="curl"
                fill="url(#foil)"
                d="M0 90C21 61 66 96 56 45C41 -18 114 -2 94 14C87 -2 53 4 61 40C76 101 26 65 0 90Z"
              />
              <path id="spark" fill="#f6c15c" d="M0 -9L2 -2L9 0L2 2L0 9L-2 2L-9 0L-2 -2Z" />
            </defs>
            <use href="#curl" x="426" y="0" />
            <use href="#curl" transform="translate(86 350) rotate(23) scale(-.8 .8)" />
            {[
              [32, 125],
              [115, 45],
              [353, 49],
              [535, 190],
              [489, 358],
              [220, 405],
              [60, 310],
            ].map(([x, y]) => (
              <use key={x} href="#spark" x={x} y={y} />
            ))}
          </svg>
          <span className="goldRibbon">Business workspace</span>
          <h1>
            Work2Hire <em>ERP</em>
          </h1>
          <p>Recruitment, people and finance</p>
        </div>
        <div className="goldCard">
          <div className="goldTitle">
            <LockKeyhole size={24} />
            <h2>{setup ? 'Get started' : reset ? 'Account recovery' : 'Welcome back'}</h2>
          </div>
          <form
            key={mode}
            onSubmit={(e) => {
              e.preventDefault()
              void run(
                mode,
                Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>,
              )
            }}
          >
            {setup && (
              <>
                <label>
                  Company
                  <input required name="company" maxLength={100} defaultValue="Work2Hire" />
                </label>
                <label>
                  Your name
                  <input required name="name" maxLength={100} autoComplete="name" />
                </label>
              </>
            )}
            <label>
              Email address
              <span className="goldInput">
                <Mail size={17} />
                <input
                  required
                  type="email"
                  autoComplete="username"
                  name="email"
                  placeholder="you@company.com"
                  maxLength={100}
                />
              </span>
            </label>
            {reset && (
              <label>
                Recovery code
                <input required name="code" autoComplete="off" maxLength={100} />
              </label>
            )}
            <label htmlFor="goldPass">{reset ? 'New password' : 'Password'}</label>
            <div className="goldInput">
              <LockKeyhole size={17} />
              <input
                id="goldPass"
                name="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                type={visible ? 'text' : 'password'}
                placeholder={mode === 'login' ? 'Enter your password' : 'At least 12 characters'}
                minLength={mode === 'login' ? 1 : 12}
                maxLength={100}
              />
              <button
                type="button"
                aria-label={visible ? 'Hide password' : 'Show password'}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
            <button disabled={busy} className="btn btn-primary">
              {title}
              <ArrowRight size={18} />
            </button>
            {!setup && (
              <button
                className="goldLink"
                type="button"
                onClick={() => {
                  clear()
                  reveal(false)
                  recover(!reset)
                }}
              >
                {reset ? 'Back to sign in' : 'Use recovery code'}
              </button>
            )}
          </form>
        </div>
      </div>
      <div className="goldFoot">
        <ShieldCheck size={16} /> Work2Hire · Authorized access only
      </div>
    </div>
  )
}
