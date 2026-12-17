import { useCallback, useEffect, useState } from 'react'
import { api, fmtDateTime } from './adminApi.js'
import { AdminIcon, Field, Notice, Pager } from './ui.jsx'

export function Users({ user }) {
  const [users, setUsers] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', role: 'editor' })
  const [msg, setMsg] = useState(null)
  const isAdmin = user.role === 'admin'

  const load = useCallback(() => api('/users').then(setUsers).catch((e) => setMsg({ tone: 'error', text: e.message })), [])
  useEffect(() => { load() }, [load])

  const create = async (e) => {
    e.preventDefault()
    try {
      const r = await api('/users', { method: 'POST', body: form })
      setMsg({ tone: 'success', text: `User created. Share this one-time password securely: ${r.temporaryPassword} (they should change it under My account).` })
      setForm({ name: '', email: '', role: 'editor' })
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const patch = async (u, body) => {
    try {
      await api(`/users/${u.id}`, { method: 'PATCH', body })
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const reset = async (u) => {
    if (!window.confirm(`Reset the password for ${u.name}?`)) return
    const r = await api(`/users/${u.id}/reset-password`, { method: 'POST' })
    setMsg({ tone: 'success', text: `New one-time password for ${u.email}: ${r.temporaryPassword}` })
  }

  return (
    <div className="adm-page">
      <h1 className="adm-title">Admin users</h1>
      <p className="adm-muted"><b>Administrators</b> can do everything, including managing users and deleting records. <b>Editors</b> can manage leads, the blog and the social section.</p>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      {isAdmin && (
        <form className="adm-card adm-form adm-inline-form" onSubmit={create}>
          <h2 className="adm-subtitle">Add a team member</h2>
          <div className="adm-form-row">
            <Field label="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email"><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Role">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="editor">Editor</option>
                <option value="admin">Administrator</option>
              </select>
            </Field>
          </div>
          <button className="adm-btn adm-btn-primary"><AdminIcon name="plus" /> Add user</button>
        </form>
      )}

      {users && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last sign-in</th>{isAdmin && <th />}</tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><b>{u.name}</b>{u.id === user.id && <span className="adm-muted"> (you)</span>}</td>
                  <td>{u.email}</td>
                  <td>
                    {isAdmin && u.id !== user.id ? (
                      <select value={u.role} onChange={(e) => patch(u, { role: e.target.value })} aria-label={`Role for ${u.name}`}>
                        <option value="editor">Editor</option>
                        <option value="admin">Administrator</option>
                      </select>
                    ) : u.role === 'admin' ? 'Administrator' : 'Editor'}
                  </td>
                  <td><span className={`adm-badge ${u.is_active ? 'adm-status-converted' : 'adm-status-closed'}`}>{u.is_active ? 'Active' : 'Disabled'}</span></td>
                  <td>{fmtDateTime(u.last_login_at)}</td>
                  {isAdmin && (
                    <td className="adm-actions">
                      {u.id !== user.id && (
                        <>
                          <button type="button" className="adm-btn adm-btn-ghost" onClick={() => patch(u, { is_active: !u.is_active })}>{u.is_active ? 'Disable' : 'Enable'}</button>
                          <button type="button" className="adm-btn adm-btn-ghost" onClick={() => reset(u)}>Reset password</button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const ACTION_LABELS = {
  login: 'Signed in',
  password_change: 'Changed their password',
  lead_update: 'Updated a lead',
  lead_note: 'Added a note to a lead',
  lead_delete: 'Deleted a lead',
  leads_export: 'Exported leads to CSV',
  post_create: 'Created a draft article',
  post_update: 'Updated an article',
  post_publish: 'Published an article',
  post_delete: 'Deleted an article',
  resource_create: 'Added a social/resource card',
  resource_update: 'Updated a social/resource card',
  resource_reorder: 'Reordered social/resource cards',
  resource_delete: 'Deleted a social/resource card',
  upload: 'Uploaded an image',
  announcement_create: 'Added a live update message',
  announcement_update: 'Updated a live update message',
  announcement_reorder: 'Reordered live update messages',
  announcement_delete: 'Deleted a live update message',
  user_create: 'Added a team member',
  user_update: 'Changed a team member',
  user_password_reset: 'Reset a team member’s password',
  settings_update: 'Updated website contact details',
  gallery_add: 'Added a gallery photo',
  team_add: 'Added a leadership team member',
  testimonial_add: 'Added a testimonial',
  branch_add: 'Added a branch',
  product_add: 'Added a product',
  product_update: 'Updated a product',
  product_show: 'Showed a product',
  product_hide: 'Hid a product',
  product_reorder: 'Reordered products',
  product_delete: 'Deleted a product',
  branch_update: 'Updated a branch',
  branch_delete: 'Deleted a branch',
  branch_import: 'Imported branches from CSV',
  testimonial_update: 'Updated a testimonial',
  testimonial_reorder: 'Reordered testimonials',
  testimonial_delete: 'Removed a testimonial',
  team_update: 'Updated a leadership team member',
  team_reorder: 'Reordered the leadership team',
  team_delete: 'Removed a leadership team member',
  group_companies_update: 'Updated the group companies list',
  stats_update: 'Updated the company figures',
  zonal_offices_update: 'Updated the zonal offices',
  md_message_update: 'Updated the Managing Director message',
  gallery_update: 'Updated a gallery photo',
  gallery_reorder: 'Reordered gallery photos',
  gallery_delete: 'Deleted a gallery photo',
  language_toggle: 'Switched the language menu on/off',
  branches_toggle: 'Switched the branch section on/off',
  live_update_toggle: 'Switched the Live Update strip on/off',
  resource_tabs_update: 'Changed which Social & Resources tabs are shown',
}

export function Activity() {
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  useEffect(() => { api(`/activity?page=${page}`).then(setData).catch(() => {}) }, [page])

  return (
    <div className="adm-page">
      <h1 className="adm-title">Activity log</h1>
      <p className="adm-muted">Every change made in the admin portal, newest first.</p>
      {!data ? <div className="adm-loading">Loading…</div> : (
        <>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead>
              <tbody>
                {data.rows.map((a) => (
                  <tr key={a.id}>
                    <td>{fmtDateTime(a.created_at)}</td>
                    <td>{a.user_name || '—'}</td>
                    <td>{ACTION_LABELS[a.action] || a.action}{a.entity_id ? ` #${a.entity_id}` : ''}</td>
                    <td className="adm-muted adm-truncate">{a.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </div>
  )
}

export function Settings() {
  const [info, setInfo] = useState(null)
  const [msg, setMsg] = useState(null)
  const [sending, setSending] = useState(false)
  useEffect(() => { api('/system').then(setInfo).catch((e) => setMsg({ tone: 'error', text: e.message })) }, [])

  const test = async () => {
    setSending(true)
    try {
      const r = await api('/system/test-email', { method: 'POST' })
      setMsg({ tone: 'success', text: `Test email sent to ${r.to.join(', ')}. Check the inbox (and spam folder).` })
    } catch (e) {
      setMsg({ tone: 'error', text: e.message })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="adm-page adm-narrow">
      <h1 className="adm-title">Website settings</h1>
      <SiteSettingsForm />
      <ZonalOfficesForm />
      <LanguageSwitch />
      <StatsForm />
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <section className="adm-card">
        <h2 className="adm-subtitle">Enquiry email notifications</h2>
        {!info ? <div className="adm-loading">Checking…</div> : (
          <>
            <dl className="adm-dl">
              <div><dt>Status</dt><dd>{info.mail.ok ? 'Connected to the mail server' : `Not working: ${info.mail.reason}`}</dd></div>
              <div><dt>Sends to</dt><dd>{info.notifyTo.join(', ')}</dd></div>
              {info.yourIp && <div><dt>Your address (as the server sees it)</dt><dd>{info.yourIp}{info.ipSource ? ` · via ${info.ipSource}` : ''}</dd></div>}
            </dl>
            <p className="adm-field-hint">Email settings (SMTP user, app password, recipients) are set in the server’s .env file for security. See the deployment guide. “Your address” should match your own internet address (search “what is my IP”); if it shows a server address instead, adjust TRUST_PROXY.</p>
            <button type="button" className="adm-btn adm-btn-primary" onClick={test} disabled={sending}>{sending ? 'Sending…' : 'Send a test email'}</button>
          </>
        )}
      </section>
    </div>
  )
}

/** Zonal offices shown after the corporate office in the "Our presence" section. */
function ZonalOfficesForm() {
  const [rows, setRows] = useState(null)
  const [msg, setMsg] = useState(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => { api('/settings/site').then((s) => setRows(s.zonalOffices || [])).catch(() => {}) }, [])
  if (!rows) return null

  const update = (i, k, v) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      await api('/settings/zonal-offices', { method: 'PUT', body: { offices: rows } })
      setMsg({ tone: 'success', text: 'Saved. The Home and About Us pages show the updated offices.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="adm-card adm-form" onSubmit={save}>
      <h2 className="adm-subtitle">Zonal offices</h2>
      <p className="adm-field-hint">Shown below the corporate office in the “Our presence” section on the Home and About Us pages.</p>
      {rows.map((r, i) => (
        <div className="adm-office-row" key={i}>
          <Field label="City"><input required minLength={2} maxLength={60} value={r.city} onChange={(e) => update(i, 'city', e.target.value)} placeholder="e.g. Mumbai" /></Field>
          <Field label="Full address"><textarea required minLength={5} rows={2} maxLength={300} value={r.address} onChange={(e) => update(i, 'address', e.target.value)} /></Field>
          <button type="button" className="adm-icon-btn adm-danger" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`Remove ${r.city || 'this'} office`}><AdminIcon name="trash" /></button>
        </div>
      ))}
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="adm-actions">
        {rows.length < 10 && <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setRows([...rows, { city: '', address: '' }])}><AdminIcon name="plus" /> Add zonal office</button>}
        <button className="adm-btn adm-btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save zonal offices'}</button>
      </div>
    </form>
  )
}

/** Language menu (Hindi, Marathi, Tamil…) shown in the website header. */
function LanguageSwitch() {
  const [on, setOn] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  useEffect(() => { api('/settings/site').then((s) => setOn(s.showLanguage)).catch((e) => setMsg({ tone: 'error', text: e.message })) }, [])
  const save = async (enabled) => {
    setSaving(true)
    try {
      await api('/settings/language', { method: 'PUT', body: { enabled } })
      setOn(enabled)
      setMsg({ tone: 'success', text: enabled ? 'The language menu is now shown on the website.' : 'The language menu is now hidden. Visitors see the English site.' })
    } catch (e) {
      setMsg({ tone: 'error', text: e.message })
    } finally {
      setSaving(false)
    }
  }
  return (
    <section className="adm-card">
      <h2 className="adm-subtitle">Language menu</h2>
      {on === null ? (msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : <div className="adm-loading">Loading…</div>) : (
        <>
          <label className="adm-switch">
            <input type="checkbox" checked={on} disabled={saving} onChange={(e) => save(e.target.checked)} />
            <span className="adm-switch-track" aria-hidden="true" />
            <span>
              <b>{on ? 'Language menu is ON' : 'Language menu is OFF'}</b>
              <small>{on ? 'Visitors can read the site in Hindi, Marathi, Gujarati, Tamil and other Indian languages (automatic Google translation).' : 'Hidden from the website. Everyone sees the English site.'}</small>
            </span>
          </label>
          {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
        </>
      )}
    </section>
  )
}

const SOCIAL_FIELDS = [
  ['youtube', 'YouTube channel', 'https://www.youtube.com/@ParkersConsulting'],
  ['linkedin', 'LinkedIn page', 'https://www.linkedin.com/company/…'],
  ['instagram', 'Instagram', 'https://www.instagram.com/…'],
  ['facebook', 'Facebook page', 'https://www.facebook.com/…'],
  ['x', 'X (Twitter)', 'https://x.com/…'],
]

/** Top bar, contact details and social links shown across the website. */
function SiteSettingsForm() {
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => { api('/settings/site').then(setForm).catch((e) => setMsg({ tone: 'error', text: e.message })) }, [])

  if (!form) return msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : <div className="adm-loading">Loading…</div>
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const setSocial = (k) => (e) => setForm({ ...form, social: { ...form.social, [k]: e.target.value } })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      const { topBadge, topTagline, phone, tollFree, email, whatsapp, address, social } = form
      await api('/settings/site', { method: 'PUT', body: { topBadge, topTagline, phone, tollFree, email, whatsapp, address, social } })
      setMsg({ tone: 'success', text: 'Saved. The website shows the new details immediately.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="adm-form" onSubmit={save}>
      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">Top bar</h2>
        <div className="adm-topbar-preview" aria-label="Preview">
          <span><b>{form.topBadge}</b>{form.topTagline && <> | {form.topTagline}</>}</span>
          <span>{form.phone} · {form.email}</span>
        </div>
        <div className="adm-form-row">
          <Field label="Badge" hint="Gold text at the far left, e.g. ★ ESTD. 2004"><input maxLength={40} value={form.topBadge} onChange={set('topBadge')} /></Field>
          <Field label="Tagline"><input maxLength={120} value={form.topTagline} onChange={set('topTagline')} /></Field>
        </div>
      </section>

      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">Contact details</h2>
        <p className="adm-field-hint">Used in the top bar, footer, Contact page, “Call Advisor” buttons and the WhatsApp button.</p>
        <div className="adm-form-row">
          <Field label="Phone"><input required value={form.phone} onChange={set('phone')} placeholder="+91 83590 77000" /></Field>
          <Field label="Toll-free (optional)"><input value={form.tollFree} onChange={set('tollFree')} placeholder="1800 1200 130" /></Field>
        </div>
        <div className="adm-form-row">
          <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} /></Field>
          <Field label="WhatsApp number" hint="Leave empty to hide WhatsApp links."><input value={form.whatsapp} onChange={set('whatsapp')} placeholder="+91 83590 77000" /></Field>
        </div>
        <Field label="Corporate office address" hint="Footer, Contact page and the “Our presence” section."><textarea rows={2} maxLength={300} value={form.address} onChange={set('address')} /></Field>
      </section>

      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">Social links</h2>
        <p className="adm-field-hint">Paste the full page address. Leave a field empty to hide that icon.</p>
        {SOCIAL_FIELDS.map(([key, label, ph]) => (
          <Field key={key} label={label}><input value={form.social[key] || ''} onChange={setSocial(key)} placeholder={ph} /></Field>
        ))}
      </section>

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="adm-actions">
        <button className="adm-btn adm-btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save website settings'}</button>
      </div>
    </form>
  )
}

const STAT_FIELDS = [
  ['foundedYear', 'Founded in (year)', 'Shown as “Since 2004” and “ESTD. 2004”.', 'number'],
  ['years', 'Years of experience', 'Home strip, About Us.', 'number'],
  ['cities', 'Cities served', 'Home strip, map, About Us, loan pages.', 'number'],
  ['states', 'States', 'Map, About Us.', 'number'],
  ['branches', 'Branch offices', 'Map section.', 'number'],
  ['partnerBanks', 'Partner banks & NBFCs', 'Home hero, strips, About Us, loan & DSA pages.', 'number'],
  ['insurancePartners', 'Insurance partners', 'Home strip, About Us.', 'number'],
  ['rating', 'Customer rating (out of 5)', 'e.g. 4.9', 'text'],
  ['borrowers', 'Borrowers served', 'e.g. 50,000 (shown as 50,000+)', 'text'],
  ['dsaPartners', 'DSA / channel partners', 'e.g. 5,000 (shown as 5,000+)', 'text'],
]

/** Company figures shown in many places across the website. */
function StatsForm() {
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState(null)
  useEffect(() => { api('/settings/site').then((s) => setForm(s.stats)).catch(() => {}) }, [])
  if (!form) return null

  const save = async (e) => {
    e.preventDefault()
    try {
      await api('/settings/stats', { method: 'PUT', body: form })
      setMsg({ tone: 'success', text: 'Saved. Every page shows the new figures immediately.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }

  return (
    <form className="adm-card adm-form" onSubmit={save}>
      <h2 className="adm-subtitle">Company figures</h2>
      <p className="adm-field-hint">These numbers appear in several places on the website; change them once here. Numbers are shown with a “+”, e.g. 250 → 250+.</p>
      <div className="adm-stats-form">
        {STAT_FIELDS.map(([key, label, hint, type]) => (
          <Field key={key} label={label} hint={hint}>
            <input
              type={type}
              inputMode={type === 'number' ? 'numeric' : undefined}
              min={type === 'number' ? 0 : undefined}
              required
              value={form[key] ?? ''}
              onChange={(e) => setForm({ ...form, [key]: type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value })}
            />
          </Field>
        ))}
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="adm-actions"><button className="adm-btn adm-btn-primary">Save figures</button></div>
    </form>
  )
}
