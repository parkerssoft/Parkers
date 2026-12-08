import { useCallback, useEffect, useState } from 'react'
import { api } from './adminApi.js'
import { AdminIcon, Empty, Field, Notice } from './ui.jsx'
import { RESOURCE_STYLES, THUMBNAIL_STYLE, cardVideoId, parseYouTube, youtubeThumb } from '../data/resourceStyles.js'

/** Card background for the admin list and preview: YouTube thumbnail when chosen and available, otherwise the colour. */
function cardBackground(style, videoId) {
  if (style === THUMBNAIL_STYLE && videoId) {
    return { backgroundImage: `linear-gradient(180deg, rgba(2,18,44,.45), rgba(2,18,44,0) 35%, rgba(2,18,44,0) 60%, rgba(2,18,44,.7)), url(${youtubeThumb(videoId).lo})`, backgroundSize: 'cover', backgroundPosition: 'center' }
  }
  return { background: (RESOURCE_STYLES[style] || RESOURCE_STYLES.navy).bg }
}

const TABS = [
  { id: 'video', label: 'Videos', hint: 'YouTube videos that play in a pop-up on the website.' },
  { id: 'posts', label: 'Social posts & reels', hint: 'Instagram, LinkedIn, Facebook or X posts. Opens the post link.' },
  { id: 'articles', label: 'Articles & insights', hint: 'Links to blog articles or pages on the website.' },
  { id: 'calculators', label: 'Calculators', hint: 'Links to tools such as the EMI calculator.' },
]
// Website tab names (the Photo Gallery tab's photos are managed on the Gallery page)
const WEBSITE_TABS = [
  { id: 'video', label: 'Videos & Explanations' },
  { id: 'posts', label: 'Social Posts & Reels' },
  { id: 'articles', label: 'Articles & Insights' },
  { id: 'calculators', label: 'Financial Calculators' },
  { id: 'gallery', label: 'Photo Gallery' },
]
const BUTTON_DEFAULT = { video: 'Play Now', posts: 'View Post', articles: 'Read Article', calculators: 'Use Tool' }
const blank = (tab) => ({ tab, tag: '', title: '', description: '', meta: '', views: '', button_text: BUTTON_DEFAULT[tab], youtube: '', url: '', style: tab === 'video' ? THUMBNAIL_STYLE : 'navy', is_active: true })

export default function Resources() {
  const [tab, setTab] = useState('video')
  const [items, setItems] = useState(null)
  const [editing, setEditing] = useState(null)
  const [msg, setMsg] = useState(null)
  const [shownTabs, setShownTabs] = useState(null) // which tabs are visible on the website
  useEffect(() => { api('/settings/site').then((s) => setShownTabs(s.resourceTabs)).catch(() => {}) }, [])
  const toggleTab = async (id) => {
    const next = { ...shownTabs, [id]: !shownTabs[id] }
    setShownTabs(next)
    try {
      await api('/settings/resource-tabs', { method: 'PUT', body: next })
      const label = WEBSITE_TABS.find((t) => t.id === id).label
      const anyShown = Object.values(next).some(Boolean)
      setMsg({ tone: 'success', text: anyShown ? `“${label}” is now ${next[id] ? 'shown' : 'hidden'} on the website.` : 'All tabs are hidden, so the whole section is hidden on the website.' })
    } catch (err) {
      setShownTabs(shownTabs)
      setMsg({ tone: 'error', text: err.message })
    }
  }

  const load = useCallback(() => api('/resources').then(setItems).catch((e) => setMsg({ tone: 'error', text: e.message })), [])
  useEffect(() => { load() }, [load])

  const list = (items || []).filter((r) => r.tab === tab)

  const move = async (index, dir) => {
    const ids = list.map((r) => r.id)
    const j = index + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    await api('/resources/reorder', { method: 'POST', body: { ids } })
    load()
  }
  const toggle = async (r) => {
    await api(`/resources/${r.id}`, { method: 'PUT', body: toBody({ ...fromRow(r), is_active: !r.is_active }) })
    load()
  }
  const remove = async (r) => {
    if (!window.confirm(`Delete “${r.title}”?`)) return
    await api(`/resources/${r.id}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Social &amp; Resources</h1>
        <button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing(blank(tab))}><AdminIcon name="plus" /> Add card</button>
      </div>
      <p className="adm-muted">These cards appear in the “Useful Resources &amp; Social Media” section on the home page. Changes go live immediately.</p>

      {shownTabs && (
        <section className="adm-card">
          <h2 className="adm-subtitle">Tabs shown on the website</h2>
          <p className="adm-field-hint" style={{ marginBottom: 12 }}>Switch off any tab to hide it from the home page; its cards stay saved here. If every tab is off, the whole section is hidden.</p>
          <div className="adm-tab-switches">
            {WEBSITE_TABS.map((t) => (
              <label className="adm-switch" key={t.id}>
                <input type="checkbox" checked={Boolean(shownTabs[t.id])} onChange={() => toggleTab(t.id)} />
                <span className="adm-switch-track" aria-hidden="true" />
                <span>
                  <b>{t.label}</b>
                  <small>{shownTabs[t.id] ? 'Shown' : 'Hidden'}{t.id === 'gallery' ? ' · photos are managed in Gallery' : ''}</small>
                </span>
              </label>
            ))}
          </div>
        </section>
      )}

      <div className="adm-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => { setTab(t.id); setEditing(null) }}>
            {t.label} <span className="adm-count">{(items || []).filter((r) => r.tab === t.id).length}</span>
            {shownTabs && !shownTabs[t.id] && <span className="adm-badge adm-status-closed">Hidden on website</span>}
          </button>
        ))}
      </div>
      <p className="adm-field-hint">{TABS.find((t) => t.id === tab).hint}</p>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      {editing && (
        <ResourceForm
          initial={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => { setEditing(null); setMsg({ tone: 'success', text: 'Saved. It’s live on the website.' }); load() }}
        />
      )}

      {!items ? <div className="adm-loading">Loading…</div> : list.length === 0 ? <Empty>No cards in this tab yet.</Empty> : (
        <ul className="adm-res-list">
          {list.map((r, i) => (
            <li key={r.id} className={r.is_active ? '' : 'is-hidden'}>
              <span className="adm-res-thumb" style={cardBackground(r.style, cardVideoId(r))}>{r.tag}</span>
              <span className="adm-res-body">
                <b>{r.title}</b>
                <small>{r.video_id ? `YouTube · ${r.video_id}${r.start_at ? ` (from ${r.start_at}s)` : ''}` : r.url}</small>
                {!r.is_active && <span className="adm-badge adm-status-closed">Hidden</span>}
              </span>
              <span className="adm-res-actions">
                <button type="button" className="adm-icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><AdminIcon name="up" /></button>
                <button type="button" className="adm-icon-btn" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Move down"><AdminIcon name="down" /></button>
                <button type="button" className="adm-btn adm-btn-ghost" onClick={() => toggle(r)}>{r.is_active ? 'Hide' : 'Show'}</button>
                <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setEditing(fromRow(r))}>Edit</button>
                <button type="button" className="adm-icon-btn adm-danger" onClick={() => remove(r)} aria-label="Delete"><AdminIcon name="trash" /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const fromRow = (r) => ({
  id: r.id, tab: r.tab, tag: r.tag || '', title: r.title, description: r.description || '', meta: r.meta || '', views: r.views || '',
  button_text: r.button_text || '', youtube: r.video_id ? `https://www.youtube.com/watch?v=${r.video_id}${r.start_at ? `&t=${r.start_at}s` : ''}` : '',
  url: r.url || '', style: r.style || 'navy', is_active: Boolean(r.is_active),
})
const toBody = (f) => {
  const { id: _id, ...body } = f
  return body
}

function ResourceForm({ initial, onCancel, onSaved }) {
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const isVideo = form.tab === 'video'
  const videoId = (form.youtube && parseYouTube(form.youtube)?.videoId) || cardVideoId({ url: form.url })

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (form.id) await api(`/resources/${form.id}`, { method: 'PUT', body: toBody(form) })
      else await api('/resources', { method: 'POST', body: toBody(form) })
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="adm-card adm-res-form" onSubmit={submit}>
      <h2 className="adm-subtitle">{form.id ? 'Edit card' : 'New card'}</h2>
      <div className="adm-res-form-grid">
        <div className="adm-form">
          <Field label="Title"><input required maxLength={200} value={form.title} onChange={set('title')} /></Field>
          <Field label="Short description"><textarea rows={3} maxLength={500} value={form.description} onChange={set('description')} /></Field>
          <div className="adm-form-row">
            <Field label="Label (top-left tag)" hint="e.g. MD’S DESK, TAX GUIDE"><input maxLength={60} value={form.tag} onChange={set('tag')} /></Field>
            <Field label="Button text"><input maxLength={40} value={form.button_text} onChange={set('button_text')} /></Field>
          </div>
          {isVideo && (
            <Field label="YouTube link" hint="Paste the video URL from YouTube (watch, youtu.be or Shorts link). A start time (&t=) is kept.">
              <input value={form.youtube} onChange={set('youtube')} placeholder="https://www.youtube.com/watch?v=…" />
            </Field>
          )}
          <Field label={isVideo ? 'Or a link instead of a video' : 'Link'} hint="https://… for other sites, /page for website pages, #emi-calc for the calculator on the home page.">
            <input value={form.url} onChange={set('url')} placeholder={form.tab === 'posts' ? 'https://www.instagram.com/p/…' : '/blog/…'} />
          </Field>
          <div className="adm-form-row">
            <Field label="Small line under the card" hint="e.g. YouTube · 6 mins, LinkedIn post"><input maxLength={120} value={form.meta} onChange={set('meta')} /></Field>
            <Field label="Views / likes (optional)"><input maxLength={60} value={form.views} onChange={set('views')} /></Field>
          </div>
          <Field
            label="Card background"
            hint={form.style === THUMBNAIL_STYLE && !videoId ? 'Add a YouTube video link to show its thumbnail. Until then the card uses navy.' : 'The video’s own YouTube thumbnail, or pick a colour.'}
          >
            <div className="adm-swatches">
              <button
                type="button"
                className={`adm-swatch-thumb${form.style === THUMBNAIL_STYLE ? ' active' : ''}`}
                style={videoId ? { backgroundImage: `url(${youtubeThumb(videoId).lo})` } : undefined}
                onClick={() => setForm({ ...form, style: THUMBNAIL_STYLE })}
                title="YouTube thumbnail"
                aria-label="YouTube thumbnail"
                aria-pressed={form.style === THUMBNAIL_STYLE}
              >
                {!videoId && '▶'}
              </button>
              {Object.entries(RESOURCE_STYLES).map(([key, s]) => (
                <button type="button" key={key} className={form.style === key ? 'active' : ''} style={{ background: s.bg }} onClick={() => setForm({ ...form, style: key })} title={s.label} aria-label={s.label} aria-pressed={form.style === key} />
              ))}
            </div>
          </Field>
          <label className="adm-check"><input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Show on website</label>
        </div>
        <div>
          <span className="adm-field-label">Preview</span>
          <div className="adm-res-preview" style={cardBackground(form.style, videoId)}>
            {form.tag && <span className="adm-res-preview-tag">{form.tag}</span>}
            <span className="adm-res-preview-btn">▶ {form.button_text || 'Open'}</span>
          </div>
          <div className="adm-res-preview-body">
            <b>{form.title || 'Card title'}</b>
            <small>{form.description || 'Short description'}</small>
          </div>
        </div>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="adm-actions">
        <button className="adm-btn adm-btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save card'}</button>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
