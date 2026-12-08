import { useCallback, useEffect, useState } from 'react'
import { api } from './adminApi.js'
import { squarePhoto, uploadFile } from './imageUtils.js'
import { AdminIcon, Empty, Field, Notice } from './ui.jsx'

const blank = { name: '', role: '', city: '', product: '', quote: '', stars: 5, photo: '', is_active: true }
const PRODUCT_SUGGESTIONS = ['Home Loan', 'Personal Loan', 'Business Loan', 'Loan Against Property', 'Education Loan', 'Car Loan', 'Health Insurance', 'Life Insurance', 'Motor Insurance', 'Parker’s DSA Network']

const toForm = (t) => ({
  name: t.name,
  role: t.role || '',
  city: t.city || '',
  product: t.product || '',
  quote: t.quote,
  stars: Number(t.stars) || 5,
  photo: t.photo || '',
  is_active: Boolean(t.is_active),
})

function Avatar({ item, size = 48 }) {
  return item.photo
    ? <img className="adm-team-avatar" src={item.photo} alt="" style={{ width: size, height: size }} />
    : <span className="adm-team-avatar" style={{ width: size, height: size }}>{(item.name || '?').charAt(0).toUpperCase()}</span>
}

function Stars({ value, onChange }) {
  return (
    <span className="adm-stars" role={onChange ? 'radiogroup' : undefined} aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((n) => onChange
        ? <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= value ? 'on' : ''} onClick={() => onChange(n)}>★</button>
        : <span key={n} className={n <= value ? 'on' : ''}>★</span>)}
    </span>
  )
}

export default function Testimonials() {
  const [items, setItems] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | id
  const [form, setForm] = useState(blank)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState(null)

  const load = useCallback(() => api('/testimonials').then(setItems).catch((e) => setMsg({ tone: 'error', text: e.message })), [])
  useEffect(() => { load() }, [load])

  const startNew = () => { setEditing('new'); setForm(blank); setMsg(null) }
  const startEdit = (t) => { setEditing(t.id); setForm(toForm(t)); setMsg(null) }
  const cancel = () => { setEditing(null); setForm(blank) }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const choosePhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const square = await squarePhoto(file, 300, `${(form.name || 'customer').replace(/[^\w-]+/g, '-').slice(0, 40)}.jpg`)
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
      if (editing === 'new') await api('/testimonials', { method: 'POST', body: form })
      else await api(`/testimonials/${editing}`, { method: 'PUT', body: form })
      setMsg({ tone: 'success', text: 'Saved. It’s live in the home page testimonials.' })
      cancel()
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const move = async (index, dir) => {
    const ids = items.map((t) => t.id)
    const j = index + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    await api('/testimonials/reorder', { method: 'POST', body: { ids } })
    load()
  }
  const toggle = async (t) => {
    await api(`/testimonials/${t.id}`, { method: 'PUT', body: { ...toForm(t), is_active: !t.is_active } })
    load()
  }
  const remove = async (t) => {
    if (!window.confirm(`Delete the testimonial from ${t.name}?`)) return
    await api(`/testimonials/${t.id}`, { method: 'DELETE' })
    load()
  }

  const formEl = (
    <form className="adm-card adm-form adm-team-form" onSubmit={save}>
      <h2 className="adm-subtitle">{editing === 'new' ? 'Add testimonial' : 'Edit testimonial'}</h2>
      <div className="adm-team-form-grid">
        <div className="adm-team-photo-field">
          <Avatar item={form} size={110} />
          <label className="adm-btn adm-btn-ghost">
            {uploading ? 'Uploading…' : form.photo ? 'Change photo' : 'Upload photo'}
            <input type="file" accept="image/*" hidden onChange={choosePhoto} disabled={uploading} />
          </label>
          {form.photo && <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setForm({ ...form, photo: '' })}>Remove photo</button>}
          <small className="adm-field-hint">Optional. Without a photo, the first letter of the name is shown.</small>
        </div>
        <div className="adm-form">
          <div className="adm-form-row">
            <Field label="Customer name"><input required maxLength={120} value={form.name} onChange={set('name')} placeholder="e.g. Rajesh Sharma" /></Field>
            <Field label="City"><input maxLength={80} value={form.city} onChange={set('city')} placeholder="e.g. Indore" /></Field>
          </div>
          <div className="adm-form-row">
            <Field label="Role / description"><input maxLength={120} value={form.role} onChange={set('role')} placeholder="e.g. Home Loan Borrower" /></Field>
            <Field label="Product badge" hint="Small gold label on the card">
              <input maxLength={80} value={form.product} onChange={set('product')} list="testimonial-products" placeholder="e.g. Home Loan" />
            </Field>
          </div>
          <datalist id="testimonial-products">{PRODUCT_SUGGESTIONS.map((p) => <option key={p} value={p} />)}</datalist>
          <Field label={`Testimonial (${form.quote.length}/700)`} hint="Quotation marks are added automatically.">
            <textarea rows={4} required minLength={10} maxLength={700} value={form.quote} onChange={set('quote')} />
          </Field>
          <div className="adm-field">
            <span className="adm-field-label">Star rating</span>
            <Stars value={form.stars} onChange={(n) => setForm({ ...form, stars: n })} />
          </div>
          <label className="adm-check"><input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Show on website</label>
        </div>
      </div>
      <div className="adm-actions">
        <button className="adm-btn adm-btn-primary" disabled={uploading}>Save testimonial</button>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={cancel}>Cancel</button>
      </div>
    </form>
  )

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Testimonials</h1>
        <div className="adm-actions">
          <a className="adm-btn adm-btn-ghost" href="/" target="_blank" rel="noreferrer"><AdminIcon name="external" /> View website</a>
          <button type="button" className="adm-btn adm-btn-primary" onClick={startNew}><AdminIcon name="plus" /> Add testimonial</button>
        </div>
      </div>
      <p className="adm-muted">The “Real Stories. Real Sanctions.” carousel on the home page, in this order. Hidden testimonials stay here but are not shown.</p>

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {editing === 'new' && formEl}

      {!items ? <div className="adm-loading">Loading…</div> : items.length === 0 ? <Empty>No testimonials yet. The section is hidden on the website until you add one.</Empty> : (
        <ul className="adm-team-list">
          {items.map((t, i) => (
            <li key={t.id} className={t.is_active ? '' : 'is-hidden'}>
              {editing === t.id ? formEl : (
                <>
                  <Avatar item={t} />
                  <span className="adm-team-body">
                    <b>{t.name} {t.product && <span className="adm-badge">{t.product}</span>} {!t.is_active && <span className="adm-badge adm-status-closed">Hidden</span>}</b>
                    <small><Stars value={Number(t.stars) || 5} /> {[t.role, t.city].filter(Boolean).join(' · ')}</small>
                    <small className="adm-testimonial-quote">“{t.quote}”</small>
                  </span>
                  <span className="adm-res-actions">
                    <button type="button" className="adm-icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><AdminIcon name="up" /></button>
                    <button type="button" className="adm-icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down"><AdminIcon name="down" /></button>
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => toggle(t)}>{t.is_active ? 'Hide' : 'Show'}</button>
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => startEdit(t)}>Edit</button>
                    <button type="button" className="adm-icon-btn adm-danger" onClick={() => remove(t)} aria-label={`Delete testimonial from ${t.name}`}><AdminIcon name="trash" /></button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
