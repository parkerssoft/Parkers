import { useCallback, useEffect, useState } from 'react'
import { api } from './adminApi.js'
import { AdminIcon, Empty, Field, Notice } from './ui.jsx'

const blank = { text: '', url: '', is_active: true }

export default function Announcements() {
  const [items, setItems] = useState(null)
  const [strip, setStrip] = useState(null) // { enabled, ctaText }
  useEffect(() => { api('/settings/site').then((s) => setStrip(s.liveUpdate)).catch(() => {}) }, [])
  const saveStrip = async (next) => {
    setStrip(next)
    try {
      await api('/settings/live-update', { method: 'PUT', body: next })
      setMsg({ tone: 'success', text: next.enabled ? 'The Live Update strip is now shown on the website.' : 'The Live Update strip is now hidden on the website.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const [editing, setEditing] = useState(null) // null | 'new' | id
  const [form, setForm] = useState(blank)
  const [msg, setMsg] = useState(null)

  const load = useCallback(() => api('/announcements').then(setItems).catch((e) => setMsg({ tone: 'error', text: e.message })), [])
  useEffect(() => { load() }, [load])

  const startNew = () => { setEditing('new'); setForm(blank) }
  const startEdit = (a) => { setEditing(a.id); setForm({ text: a.text, url: a.url || '', is_active: Boolean(a.is_active) }) }
  const cancel = () => { setEditing(null); setForm(blank) }

  const save = async (e) => {
    e.preventDefault()
    try {
      if (editing === 'new') await api('/announcements', { method: 'POST', body: form })
      else await api(`/announcements/${editing}`, { method: 'PUT', body: form })
      setMsg({ tone: 'success', text: 'Saved. It’s live on the website.' })
      cancel()
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const toggle = async (a) => {
    await api(`/announcements/${a.id}`, { method: 'PUT', body: { text: a.text, url: a.url, is_active: !a.is_active } })
    load()
  }
  const move = async (index, dir) => {
    const ids = items.map((a) => a.id)
    const j = index + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    await api('/announcements/reorder', { method: 'POST', body: { ids } })
    load()
  }
  const remove = async (a) => {
    if (!window.confirm(`Delete “${a.text}”?`)) return
    await api(`/announcements/${a.id}`, { method: 'DELETE' })
    load()
  }

  const live = (items || []).filter((a) => a.is_active)

  const formEl = (
    <form className="adm-card adm-form adm-ann-form" onSubmit={save}>
      <h2 className="adm-subtitle">{editing === 'new' ? 'New message' : 'Edit message'}</h2>
      <Field label={`Message (${form.text.length}/200)`} hint="Keep it short: one line that people can read as it scrolls.">
        <input required maxLength={200} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="e.g. Festive offer: zero processing fee on select home loans" autoFocus />
      </Field>
      <Field label="Link (optional)" hint="Where the message goes when clicked: /home-loan for a page on this website, or https://… for another site.">
        <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="/home-loan" />
      </Field>
      <label className="adm-check"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Show on website</label>
      <div className="adm-actions">
        <button className="adm-btn adm-btn-primary">Save message</button>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={cancel}>Cancel</button>
      </div>
    </form>
  )

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Live Update</h1>
        <button type="button" className="adm-btn adm-btn-primary" onClick={startNew}><AdminIcon name="plus" /> Add message</button>
      </div>
      <p className="adm-muted">The scrolling “Live Update” strip at the top of every page. Messages appear in this order; changes go live immediately.</p>

      {strip && (
        <div className="adm-card adm-strip-switch">
          <label className="adm-switch">
            <input type="checkbox" checked={strip.enabled} onChange={(e) => saveStrip({ ...strip, enabled: e.target.checked })} />
            <span className="adm-switch-track" aria-hidden="true" />
            <span>
              <b>{strip.enabled ? 'Live Update strip is ON' : 'Live Update strip is OFF'}</b>
              <small>{strip.enabled ? 'Shown at the top of every page.' : 'Hidden from the website. Your messages are kept for later.'}</small>
            </span>
          </label>
          <form className="adm-strip-cta" onSubmit={(e) => { e.preventDefault(); saveStrip(strip) }}>
            <Field label="Button text (right side)" hint="Leave empty to hide the button.">
              <input maxLength={30} value={strip.ctaText} onChange={(e) => setStrip({ ...strip, ctaText: e.target.value })} />
            </Field>
            <button className="adm-btn adm-btn-ghost">Save</button>
          </form>
        </div>
      )}

      <div className="adm-ann-preview" aria-label="Preview">
        <span className="adm-ann-label">LIVE UPDATE</span>
        <span className="adm-ann-strip">
          {live.length ? live.map((a) => <span key={a.id}>{a.text}<i>★</i></span>) : <em>No messages are shown. The strip will be empty.</em>}
        </span>
      </div>

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {editing === 'new' && formEl}

      {!items ? <div className="adm-loading">Loading…</div> : items.length === 0 ? <Empty>No messages yet. Add one to show it in the strip.</Empty> : (
        <ul className="adm-ann-list">
          {items.map((a, i) => (
            <li key={a.id} className={a.is_active ? '' : 'is-hidden'}>
              {editing === a.id ? formEl : (
                <>
                  <span className="adm-ann-body">
                    <b>{a.text}</b>
                    <small>{a.url ? `Links to ${a.url}` : 'No link'}{a.is_active ? '' : ' · Hidden'}</small>
                  </span>
                  <span className="adm-res-actions">
                    <button type="button" className="adm-icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><AdminIcon name="up" /></button>
                    <button type="button" className="adm-icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down"><AdminIcon name="down" /></button>
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => toggle(a)}>{a.is_active ? 'Hide' : 'Show'}</button>
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => startEdit(a)}>Edit</button>
                    <button type="button" className="adm-icon-btn adm-danger" onClick={() => remove(a)} aria-label="Delete"><AdminIcon name="trash" /></button>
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
