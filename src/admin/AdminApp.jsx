import { useCallback, useEffect, useState } from 'react'
import './admin.css'
import { api } from './adminApi.js'
import Dashboard from './Dashboard.jsx'
import { LeadDetail, Leads } from './Leads.jsx'
import { PostEditor, Posts } from './Blog.jsx'
import Resources from './Resources.jsx'
import Announcements from './Announcements.jsx'
import Gallery from './Gallery.jsx'
import Leadership from './Leadership.jsx'
import Testimonials from './Testimonials.jsx'
import Branches from './Branches.jsx'
import Products from './Products.jsx'
import { Activity, Settings, Users } from './Team.jsx'
import { AdminIcon, Field, Notice } from './ui.jsx'

const NAV = [
  { path: '/admin', label: 'Dashboard', icon: 'grid' },
  { path: '/admin/leads', label: 'Leads & Enquiries', icon: 'inbox' },
  { path: '/admin/products', label: 'Products', icon: 'grid' },
  { path: '/admin/blog', label: 'Blog', icon: 'pen' },
  { path: '/admin/resources', label: 'Social & Resources', icon: 'play' },
  { path: '/admin/live-update', label: 'Live Update', icon: 'megaphone' },
  { path: '/admin/gallery', label: 'Gallery', icon: 'image' },
  { path: '/admin/leadership', label: 'Leadership & Companies', icon: 'briefcase' },
  { path: '/admin/testimonials', label: 'Testimonials', icon: 'quote' },
  { path: '/admin/branches', label: 'Branches', icon: 'pin' },
  { path: '/admin/users', label: 'Admin users', icon: 'users' },
  { path: '/admin/activity', label: 'Activity log', icon: 'clock' },
  { path: '/admin/settings', label: 'Website settings', icon: 'gear', adminOnly: true },
]

export default function AdminApp() {
  const [path, setPath] = useState(window.location.pathname.replace(/\/+$/, '') || '/admin')
  const [user, setUser] = useState(undefined) // undefined = checking, null = signed out
  const [navOpen, setNavOpen] = useState(false)

  const navigate = useCallback((to) => {
    window.history.pushState({}, '', to)
    setPath(to.split(/[?#]/)[0].replace(/\/+$/, '') || '/admin') // the page part only; ?status=new etc. is read by the page
    setNavOpen(false)
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    document.title = 'Admin | Parker’s'
    document.documentElement.dataset.theme = 'light'
    const onPop = () => setPath(window.location.pathname.replace(/\/+$/, '') || '/admin')
    const onUnauthorized = () => setUser(null)
    window.addEventListener('popstate', onPop)
    window.addEventListener('admin:unauthorized', onUnauthorized)
    api('/auth/me').then(setUser).catch(() => setUser(null))
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('admin:unauthorized', onUnauthorized)
    }
  }, [])

  if (user === undefined) return <div className="adm-loading">Loading…</div>
  if (!user) return <Login onLogin={setUser} />

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
  }

  const link = (to) => (e) => {
    e.preventDefault()
    navigate(to)
  }

  let page
  const m = (re) => path.match(re)
  if (path === '/admin') page = <Dashboard navigate={navigate} />
  else if (path === '/admin/leads') page = <Leads navigate={navigate} />
  else if (m(/^\/admin\/leads\/(\d+)$/)) page = <LeadDetail id={m(/^\/admin\/leads\/(\d+)$/)[1]} navigate={navigate} user={user} />
  else if (path === '/admin/blog') page = <Posts navigate={navigate} />
  else if (path === '/admin/blog/new') page = <PostEditor navigate={navigate} />
  else if (m(/^\/admin\/blog\/(\d+)$/)) page = <PostEditor id={m(/^\/admin\/blog\/(\d+)$/)[1]} navigate={navigate} user={user} />
  else if (path === '/admin/resources') page = <Resources />
  else if (path === '/admin/live-update') page = <Announcements />
  else if (path === '/admin/gallery') page = <Gallery />
  else if (path === '/admin/leadership') page = <Leadership />
  else if (path === '/admin/testimonials') page = <Testimonials />
  else if (path === '/admin/branches') page = <Branches user={user} />
  else if (path === '/admin/products') page = <Products user={user} />
  else if (path === '/admin/users') page = <Users user={user} />
  else if (path === '/admin/activity') page = <Activity />
  else if (path === '/admin/settings' && user.role === 'admin') page = <Settings />
  else if (path === '/admin/account') page = <Account user={user} />
  else page = <Notice tone="warn">Page not found.</Notice>

  return (
    <div className={`adm-shell ${navOpen ? 'nav-open' : ''}`}>
      <aside className="adm-sidebar">
        <a className="adm-brand" href="/admin" onClick={link('/admin')}>
          <span className="adm-brand-mark">P</span>
          <span>
            <b>Parker’s</b>
            <small>Admin portal</small>
          </span>
        </a>
        <nav>
          {NAV.filter((n) => !n.adminOnly || user.role === 'admin').map((n) => {
            const active = n.path === '/admin' ? path === '/admin' : path.startsWith(n.path)
            return (
              <a key={n.path} href={n.path} onClick={link(n.path)} className={active ? 'active' : ''}>
                <AdminIcon name={n.icon} /> {n.label}
              </a>
            )
          })}
        </nav>
        <a className="adm-view-site" href="/" target="_blank" rel="noreferrer">
          <AdminIcon name="external" /> View website
        </a>
      </aside>
      <div className="adm-scrim" onClick={() => setNavOpen(false)} />

      <div className="adm-main">
        <header className="adm-topbar">
          <button type="button" className="adm-menu-btn" onClick={() => setNavOpen(true)} aria-label="Open menu">
            <AdminIcon name="menu" />
          </button>
          <div className="adm-topbar-spacer" />
          <a href="/admin/account" onClick={link('/admin/account')} className="adm-user">
            <span className="adm-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
            <span>
              <b>{user.name}</b>
              <small>{user.role === 'admin' ? 'Administrator' : 'Editor'}</small>
            </span>
          </a>
          <button type="button" className="adm-btn adm-btn-ghost" onClick={logout}>Sign out</button>
        </header>
        <main className="adm-content">{page}</main>
      </div>
    </div>
  )
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onLogin(await api('/auth/login', { method: 'POST', body: { email, password } }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="adm-login">
      <form className="adm-login-card" onSubmit={submit}>
        <span className="adm-brand-mark adm-brand-mark-lg">P</span>
        <h1>Parker’s Admin</h1>
        <p>Sign in to manage enquiries, blog and website content.</p>
        <Field label="Email">
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </Field>
        <Field label="Password">
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <button className="adm-btn adm-btn-primary adm-btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  )
}

function Account({ user }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (form.next !== form.confirm) return setMsg({ tone: 'error', text: 'New passwords do not match.' })
    try {
      await api('/auth/password', { method: 'POST', body: { current: form.current, next: form.next } })
      setForm({ current: '', next: '', confirm: '' })
      setMsg({ tone: 'success', text: 'Password updated.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }

  return (
    <div className="adm-page adm-narrow">
      <h1 className="adm-title">My account</h1>
      <div className="adm-card">
        <p className="adm-muted">{user.name} · {user.email} · {user.role === 'admin' ? 'Administrator' : 'Editor'}</p>
        <h2 className="adm-subtitle">Change password</h2>
        <form onSubmit={submit} className="adm-form">
          <Field label="Current password"><input type="password" autoComplete="current-password" required value={form.current} onChange={set('current')} /></Field>
          <Field label="New password" hint="At least 10 characters."><input type="password" autoComplete="new-password" required minLength={10} value={form.next} onChange={set('next')} /></Field>
          <Field label="Confirm new password"><input type="password" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} /></Field>
          {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
          <button className="adm-btn adm-btn-primary">Update password</button>
        </form>
      </div>
    </div>
  )
}
