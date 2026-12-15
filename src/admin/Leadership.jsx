import { useCallback, useEffect, useState } from 'react'
import { api } from './adminApi.js'
import { squarePhoto, uploadFile } from './imageUtils.js'
import { AdminIcon, Empty, Field, Notice } from './ui.jsx'
import { groupTeam, initialsOf, teamSections } from '../data/teamDefaults.js'

const blank = { name: '', designation: '', bio: '', category: 'leader', photo: '', spotlight: false, is_active: true }

function Avatar({ member, size = 56 }) {
  return member.photo
    ? <img className="adm-team-avatar" src={member.photo} alt="" style={{ width: size, height: size }} />
    : <span className="adm-team-avatar" style={{ width: size, height: size }}>{initialsOf(member.name) || '?'}</span>
}

export default function Leadership() {
  const [team, setTeam] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | id
  const [form, setForm] = useState(blank)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState(null)

  const load = useCallback(() => api('/team').then(setTeam).catch((e) => setMsg({ tone: 'error', text: e.message })), [])
  useEffect(() => { load() }, [load])

  const startNew = () => { setEditing('new'); setForm(blank); setMsg(null) }
  const startEdit = (m) => {
    setEditing(m.id)
    setForm({ name: m.name, designation: m.designation || '', bio: m.bio || '', category: m.category || 'leader', photo: m.photo || '', spotlight: Boolean(m.spotlight), is_active: Boolean(m.is_active) })
    setMsg(null)
  }
  const cancel = () => { setEditing(null); setForm(blank) }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const choosePhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const square = await squarePhoto(file, 600, `${(form.name || 'member').replace(/[^\w-]+/g, '-').slice(0, 40)}.jpg`)
      setForm((f) => ({ ...f, photo: '' }))
      const url = await uploadFile(square)
      setForm((f) => ({ ...f, photo: url }))
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    } finally {
      setUploading(false)
    }
  }

  const save = async (e) => {
    e.preventDefault()
    try {
      if (editing === 'new') await api('/team', { method: 'POST', body: form })
      else await api(`/team/${editing}`, { method: 'PUT', body: form })
      setMsg({ tone: 'success', text: 'Saved. It’s live on the About Us and Team pages.' })
      cancel()
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const sections = groupTeam(team || [])
  // Moves someone within their own section
  const move = async (sectionId, index, dir) => {
    const ids = sections.flatMap((s) => {
      const list = s.members.map((m) => m.id)
      if (s.id === sectionId) [list[index], list[index + dir]] = [list[index + dir], list[index]]
      return list
    })
    await api('/team/reorder', { method: 'POST', body: { ids } })
    load()
  }
  const toggle = async (m) => {
    await api(`/team/${m.id}`, { method: 'PUT', body: { name: m.name, designation: m.designation, bio: m.bio, category: m.category, photo: m.photo, spotlight: Boolean(m.spotlight), is_active: !m.is_active } })
    load()
  }
  const remove = async (m) => {
    if (!window.confirm(`Remove ${m.name} from the website?`)) return
    await api(`/team/${m.id}`, { method: 'DELETE' })
    load()
  }

  const formEl = (
    <form className="adm-card adm-form adm-team-form" onSubmit={save}>
      <h2 className="adm-subtitle">{editing === 'new' ? 'Add team member' : 'Edit team member'}</h2>
      <div className="adm-team-form-grid">
        <div className="adm-team-photo-field">
          <Avatar member={form} size={120} />
          <label className="adm-btn adm-btn-ghost">
            {uploading ? 'Uploading…' : form.photo ? 'Change photo' : 'Upload photo'}
            <input type="file" accept="image/*" hidden onChange={choosePhoto} disabled={uploading} />
          </label>
          {form.photo && <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setForm({ ...form, photo: '' })}>Remove photo</button>}
          <small className="adm-field-hint">Cropped to a square automatically. Without a photo, initials are shown.</small>
        </div>
        <div className="adm-form">
          <div className="adm-form-row">
            <Field label="Name"><input required maxLength={120} value={form.name} onChange={set('name')} placeholder="e.g. Mr. Pankaj Shukla" /></Field>
            <Field label="Designation"><input maxLength={120} value={form.designation} onChange={set('designation')} placeholder="e.g. Director & Head of Operations" /></Field>
          </div>
          <Field label={`Short bio (${form.bio.length}/500)`}><textarea rows={3} maxLength={500} value={form.bio} onChange={set('bio')} /></Field>
          <Field label="Section" hint="The heading this person appears under on the website">
            <select value={form.category} onChange={set('category')}>
              {teamSections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </Field>
          <label className="adm-check"><input type="checkbox" checked={form.spotlight} onChange={set('spotlight')} /> Show in the Managing Director spotlight on About Us (only one person)</label>
          <label className="adm-check"><input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Show on website</label>
        </div>
      </div>
      <div className="adm-actions">
        <button className="adm-btn adm-btn-primary" disabled={uploading}>Save team member</button>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={cancel}>Cancel</button>
      </div>
    </form>
  )

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Leadership &amp; Companies</h1>
        <div className="adm-actions">
          <a className="adm-btn adm-btn-ghost" href="/about-us" target="_blank" rel="noreferrer"><AdminIcon name="external" /> View About Us</a>
          <button type="button" className="adm-btn adm-btn-primary" onClick={startNew}><AdminIcon name="plus" /> Add team member</button>
        </div>
      </div>
      <p className="adm-muted">The “Board of Directors &amp; Core Leadership” cards on the About Us and Team pages, in this order. To move someone to another section, click Edit and change “Section”.</p>

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {editing === 'new' && formEl}

      {!team ? <div className="adm-loading">Loading…</div> : team.length === 0 ? <Empty>No team members yet.</Empty> : sections.map((s) => s.members.length > 0 && (
        <section key={s.id} className="adm-team-section">
          <h2 className="adm-subtitle">{s.title} <small>({s.members.length})</small></h2>
          <ul className="adm-team-list">
            {s.members.map((m, i) => (
              <li key={m.id} className={m.is_active ? '' : 'is-hidden'}>
                {editing === m.id ? formEl : (
                  <>
                    <Avatar member={m} />
                    <span className="adm-team-body">
                      <b>{m.name} {m.spotlight ? <span className="adm-badge adm-status-converted">MD spotlight</span> : null} {!m.is_active && <span className="adm-badge adm-status-closed">Hidden</span>}</b>
                      <small>{m.designation}</small>
                    </span>
                    <span className="adm-res-actions">
                      <button type="button" className="adm-icon-btn" onClick={() => move(s.id, i, -1)} disabled={i === 0} aria-label="Move up"><AdminIcon name="up" /></button>
                      <button type="button" className="adm-icon-btn" onClick={() => move(s.id, i, 1)} disabled={i === s.members.length - 1} aria-label="Move down"><AdminIcon name="down" /></button>
                      <button type="button" className="adm-btn adm-btn-ghost" onClick={() => toggle(m)}>{m.is_active ? 'Hide' : 'Show'}</button>
                      <button type="button" className="adm-btn adm-btn-ghost" onClick={() => startEdit(m)}>Edit</button>
                      <button type="button" className="adm-icon-btn adm-danger" onClick={() => remove(m)} aria-label={`Remove ${m.name}`}><AdminIcon name="trash" /></button>
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <MdMessageForm />
      <GroupCompanies />
    </div>
  )
}

/** Footer "Group of Companies" list. */
function GroupCompanies() {
  const [rows, setRows] = useState(null)
  const [msg, setMsg] = useState(null)
  useEffect(() => { api('/settings/site').then((s) => setRows(s.groupCompanies || [])).catch(() => {}) }, [])
  if (!rows) return null

  const update = (i, k, v) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const save = async (e) => {
    e.preventDefault()
    try {
      await api('/settings/group-companies', { method: 'PUT', body: { companies: rows.filter((r) => r.name.trim()) } })
      setMsg({ tone: 'success', text: 'Saved. The footer shows the updated list.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }

  return (
    <form className="adm-card adm-form" onSubmit={save}>
      <h2 className="adm-subtitle">Group of companies</h2>
      <p className="adm-field-hint">Listed in the website footer. Add a website link to make a name clickable.</p>
      {rows.map((r, i) => (
        <div className="adm-company-row" key={i}>
          <input value={r.name} onChange={(e) => update(i, 'name', e.target.value)} placeholder="Company name" maxLength={120} aria-label="Company name" />
          <input value={r.url || ''} onChange={(e) => update(i, 'url', e.target.value)} placeholder="https://… (optional)" maxLength={300} aria-label="Company website" />
          <button type="button" className="adm-icon-btn adm-danger" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label="Remove company"><AdminIcon name="trash" /></button>
        </div>
      ))}
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="adm-actions">
        <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setRows([...rows, { name: '', url: '' }])}><AdminIcon name="plus" /> Add company</button>
        <button className="adm-btn adm-btn-primary">Save companies</button>
      </div>
    </form>
  )
}

/** Managing Director message on About Us (photo and name come from the spotlight team member). */
function MdMessageForm() {
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState(null)
  useEffect(() => {
    api('/settings/site').then((s) => {
      const creds = [...(s.mdMessage?.credentials || [])]
      while (creds.length < 3) creds.push('')
      setForm({ quote: s.mdMessage?.quote || '', credentials: creds })
    }).catch(() => {})
  }, [])
  if (!form) return null

  const setCred = (i, v) => setForm({ ...form, credentials: form.credentials.map((c, j) => (j === i ? v : c)) })
  const save = async (e) => {
    e.preventDefault()
    try {
      await api('/settings/md-message', { method: 'PUT', body: { quote: form.quote.replace(/^[“"]|[”"]$/g, ''), credentials: form.credentials } })
      setMsg({ tone: 'success', text: 'Saved. The About Us page shows the new message.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }

  return (
    <form className="adm-card adm-form" onSubmit={save}>
      <h2 className="adm-subtitle">Message from the Managing Director</h2>
      <p className="adm-field-hint">Shown on About Us next to the photo of the team member marked “MD spotlight”. Quotation marks are added automatically.</p>
      <Field label={`Message (${form.quote.length}/2000)`}>
        <textarea rows={6} maxLength={2000} required value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} />
      </Field>
      <span className="adm-field-label">Highlights under the message (optional, up to 5)</span>
      {form.credentials.map((c, i) => (
        <div className="adm-company-row adm-cred-row" key={i}>
          <input value={c} maxLength={120} onChange={(e) => setCred(i, e.target.value)} placeholder="e.g. 20+ Years in Retail Lending" aria-label={`Highlight ${i + 1}`} />
          <button type="button" className="adm-icon-btn adm-danger" onClick={() => setForm({ ...form, credentials: form.credentials.filter((_, j) => j !== i) })} aria-label="Remove highlight"><AdminIcon name="trash" /></button>
        </div>
      ))}
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="adm-actions">
        {form.credentials.length < 5 && <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setForm({ ...form, credentials: [...form.credentials, ''] })}><AdminIcon name="plus" /> Add highlight</button>}
        <button className="adm-btn adm-btn-primary">Save message</button>
      </div>
    </form>
  )
}
