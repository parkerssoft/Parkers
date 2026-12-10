import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './adminApi.js'
import { AdminIcon, Empty, Field, Notice } from './ui.jsx'

const KINDS = [['branch', 'Branch'], ['head_office', 'Head Office'], ['channel', 'Channel Partner']]
const KIND_LABEL = Object.fromEntries(KINDS)
const blank = { region: '', city: '', pincode: '', kind: 'branch', person: '', reports_to: '', email: '', address: '', is_active: true }

const toForm = (b) => ({
  region: b.region,
  city: b.city,
  pincode: b.pincode || '',
  kind: b.kind,
  person: b.person || '',
  reports_to: b.reports_to || '',
  email: b.email || '',
  address: b.address,
  is_active: Boolean(b.is_active),
})

// ---- CSV helpers ----
const CSV_COLUMNS = [
  ['region', 'State'], ['city', 'City'], ['pincode', 'Pincode'], ['kind', 'Type'], ['person', 'Contact person'],
  ['reports_to', 'Reports to'], ['email', 'Email'], ['address', 'Address'], ['is_active', 'Show on website'],
]
// Header names accepted on import, including the columns of the original branch spreadsheet
const HEADER_MAP = {
  state: 'region', region: 'region', 'state / region': 'region',
  city: 'city',
  pincode: 'pincode', pin: 'pincode', 'pin code': 'pincode',
  type: 'kind', head: 'kind',
  'contact person': 'person', person: 'person', 'assinged branch': 'person', 'assigned branch': 'person', 'branch head': 'person',
  'reports to': 'reports_to', 'name of leader': 'reports_to', leader: 'reports_to',
  email: 'email', 'email id': 'email',
  address: 'address', 'branch address': 'address',
  'show on website': 'is_active',
}

function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  const s = text.replace(/^﻿/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((v) => v.trim()))
}

function kindFrom(v) {
  const t = String(v || '').toLowerCase()
  if (t.includes('channel')) return 'channel'
  if (t.includes('head')) return 'head_office'
  return 'branch'
}

/** Turns CSV text into branch rows. Blank State cells (merged cells in Excel) repeat the state above. */
function rowsFromCsv(text) {
  const table = parseCsv(text)
  if (table.length < 2) throw new Error('The file has no rows under the header.')
  const keys = table[0].map((h) => HEADER_MAP[h.trim().toLowerCase().replace(/\s+/g, ' ')] || null)
  if (!keys.includes('city') || !keys.includes('address')) throw new Error('The header row needs at least “City” and “Address” (or “Branch Address”) columns.')
  let lastRegion = ''
  const out = []
  for (const cells of table.slice(1)) {
    const r = {}
    keys.forEach((k, i) => { if (k) r[k] = (cells[i] || '').replace(/\s+/g, ' ').trim() })
    if (!r.city && !r.address) continue
    if (r.region) lastRegion = r.region
    const person = r.person && !/^head office$/i.test(r.person) ? r.person : ''
    out.push({
      region: r.region || lastRegion,
      city: r.city || '',
      pincode: (r.pincode || '').replace(/\s/g, ''),
      kind: r.person && /^head office$/i.test(r.person) && !person ? 'head_office' : kindFrom(r.kind),
      person,
      reports_to: r.reports_to || '',
      email: r.email || '',
      address: r.address || '',
      is_active: !/^(no|false|0|hidden)$/i.test(r.is_active || ''),
    })
  }
  return out
}

function downloadCsv(rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [CSV_COLUMNS.map(([, h]) => esc(h)).join(',')]
  for (const b of rows) {
    lines.push(CSV_COLUMNS.map(([k]) => esc(k === 'kind' ? KIND_LABEL[b.kind] : k === 'is_active' ? (b.is_active ? 'Yes' : 'No') : b[k])).join(','))
  }
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `parkers-branches-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export default function Branches({ user }) {
  const [rows, setRows] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | id
  const [form, setForm] = useState(blank)
  const [msg, setMsg] = useState(null)
  const [region, setRegion] = useState('')
  const [q, setQ] = useState('')
  const [importing, setImporting] = useState(null) // { rows, mode, name }

  const load = useCallback(() => api('/branches').then(setRows).catch((e) => setMsg({ tone: 'error', text: e.message })), [])
  useEffect(() => { load() }, [load])

  const [shown, setShown] = useState(null) // whole section on the DSA page: null while loading
  const [savingShown, setSavingShown] = useState(false)
  useEffect(() => {
    api('/settings/site').then((s) => setShown(s.showBranches)).catch((e) => setMsg({ tone: 'error', text: e.message }))
  }, [])
  const saveShown = async (enabled) => {
    setSavingShown(true)
    try {
      await api('/settings/show-branches', { method: 'PUT', body: { enabled } })
      setShown(enabled)
      setMsg({ tone: 'success', text: enabled ? 'The branch section is now shown on the DSA page.' : 'The branch section is now hidden from the DSA page.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    } finally {
      setSavingShown(false)
    }
  }

  const regions = useMemo(() => [...new Set((rows || []).map((b) => b.region))], [rows])
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (rows || []).filter((b) => (!region || b.region === region)
      && (!needle || [b.city, b.pincode, b.person, b.reports_to, b.email, b.address].some((v) => v && v.toLowerCase().includes(needle))))
  }, [rows, region, q])

  const startNew = () => { setEditing('new'); setForm({ ...blank, region }); setMsg(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const startEdit = (b) => { setEditing(b.id); setForm(toForm(b)); setMsg(null) }
  const cancel = () => { setEditing(null); setForm(blank) }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const save = async (e) => {
    e.preventDefault()
    try {
      if (editing === 'new') await api('/branches', { method: 'POST', body: form })
      else await api(`/branches/${editing}`, { method: 'PUT', body: form })
      setMsg({ tone: 'success', text: shown === false ? 'Saved. The branch section is currently hidden from the DSA page.' : 'Saved. The DSA page shows the updated branch.' })
      cancel()
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const toggle = async (b) => {
    try {
      await api(`/branches/${b.id}`, { method: 'PUT', body: { ...toForm(b), is_active: !b.is_active } })
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: `${b.city}: ${err.message} Open Edit to fix it.` })
    }
  }
  const remove = async (b) => {
    if (!window.confirm(`Delete the ${b.city} branch${b.person ? ` (${b.person})` : ''}?`)) return
    await api(`/branches/${b.id}`, { method: 'DELETE' })
    load()
  }

  const chooseCsv = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = rowsFromCsv(await file.text())
      if (!parsed.length) throw new Error('No branch rows found in the file.')
      setImporting({ rows: parsed, mode: 'append', name: file.name })
      setMsg(null)
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const runImport = async () => {
    if (importing.mode === 'replace' && !window.confirm(`Replace all ${rows.length} branches with the ${importing.rows.length} in this file?`)) return
    try {
      const r = await api('/branches/import', { method: 'POST', body: { mode: importing.mode, rows: importing.rows } })
      setMsg({ tone: 'success', text: `Imported ${r.imported} branches.` })
      setImporting(null)
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: `Nothing was imported. ${err.message}` })
    }
  }

  const formEl = (
    <form className="adm-card adm-form" onSubmit={save}>
      <h2 className="adm-subtitle">{editing === 'new' ? 'Add branch' : 'Edit branch'}</h2>
      <div className="adm-form-row">
        <Field label="State / region"><input required maxLength={80} value={form.region} onChange={set('region')} list="branch-regions" placeholder="e.g. Madhya Pradesh" /></Field>
        <Field label="City"><input required maxLength={80} value={form.city} onChange={set('city')} placeholder="e.g. Indore" /></Field>
        <Field label="Pincode"><input maxLength={6} inputMode="numeric" pattern="\d{6}" value={form.pincode} onChange={set('pincode')} placeholder="452001" /></Field>
      </div>
      <datalist id="branch-regions">{regions.map((r) => <option key={r} value={r} />)}</datalist>
      <div className="adm-form-row">
        <Field label="Type">
          <select value={form.kind} onChange={set('kind')}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </Field>
        <Field label="Branch head / contact person" hint="Shown on the website"><input maxLength={160} value={form.person} onChange={set('person')} placeholder="e.g. Mr. Navdeep Singh Chouhan" /></Field>
        <Field label="Reports to" hint="Internal only, not shown on the website"><input maxLength={160} value={form.reports_to} onChange={set('reports_to')} /></Field>
      </div>
      <Field label="Email" hint="Separate several with commas. Leave empty to hide."><input maxLength={300} value={form.email} onChange={set('email')} placeholder="name@parkersconsultings.com" /></Field>
      <Field label={`Branch address (${form.address.length}/500)`}><textarea rows={2} required maxLength={500} value={form.address} onChange={set('address')} /></Field>
      <label className="adm-check"><input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Show on website</label>
      <div className="adm-actions">
        <button className="adm-btn adm-btn-primary">Save branch</button>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={cancel}>Cancel</button>
      </div>
    </form>
  )

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Branches</h1>
        <div className="adm-actions">
          <a className="adm-btn adm-btn-ghost" href="/dsa#branches" target="_blank" rel="noreferrer"><AdminIcon name="external" /> View DSA page</a>
          <button type="button" className="adm-btn adm-btn-primary" onClick={startNew}><AdminIcon name="plus" /> Add branch</button>
        </div>
      </div>
      <p className="adm-muted">The “Find a Parker’s office near you” directory on the DSA page. Phone numbers are never shown; “Reports to” stays internal.</p>

      {shown !== null && (
        <div className="adm-card adm-strip-switch">
          <label className="adm-switch">
            <input type="checkbox" checked={shown} disabled={savingShown} onChange={(e) => saveShown(e.target.checked)} />
            <span className="adm-switch-track" aria-hidden="true" />
            <span>
              <b>{shown ? 'Branch section is ON' : 'Branch section is OFF'}</b>
              <small>{shown ? 'Shown on the DSA page. Switch off to hide the whole section.' : 'The whole section is hidden from the website. Your branches are kept for later.'}</small>
            </span>
          </label>
        </div>
      )}

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {editing === 'new' && formEl}

      {importing && (
        <div className="adm-card adm-form">
          <h2 className="adm-subtitle">Import {importing.rows.length} branches from {importing.name}</h2>
          <p className="adm-field-hint">First rows: {importing.rows.slice(0, 3).map((r) => `${r.city}${r.person ? ` (${r.person})` : ''}`).join(', ')}…</p>
          <label className="adm-check"><input type="radio" name="import-mode" checked={importing.mode === 'append'} onChange={() => setImporting({ ...importing, mode: 'append' })} /> Add them to the current list</label>
          <label className="adm-check"><input type="radio" name="import-mode" checked={importing.mode === 'replace'} onChange={() => setImporting({ ...importing, mode: 'replace' })} /> Replace the whole list ({rows?.length || 0} branches are deleted first)</label>
          <div className="adm-actions">
            <button type="button" className="adm-btn adm-btn-primary" onClick={runImport}>Import</button>
            <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setImporting(null)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="adm-branch-toolbar">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city, person, email, pincode…" aria-label="Search branches" />
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Filter by state">
          <option value="">All states ({rows?.length || 0})</option>
          {regions.map((r) => <option key={r} value={r}>{r} ({rows.filter((b) => b.region === r).length})</option>)}
        </select>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={() => downloadCsv(filtered)} disabled={!filtered.length}><AdminIcon name="download" /> Export CSV</button>
        {user?.role === 'admin' && (
          <label className="adm-btn adm-btn-ghost">
            <AdminIcon name="plus" /> Import CSV
            <input type="file" accept=".csv,text/csv" hidden onChange={chooseCsv} />
          </label>
        )}
      </div>

      {!rows ? <div className="adm-loading">Loading…</div> : filtered.length === 0 ? <Empty>{rows.length ? 'No branch matches your search.' : 'No branches yet.'}</Empty> : (
        <ul className="adm-branch-list">
          {filtered.map((b) => (
            <li key={b.id} className={b.is_active ? '' : 'is-hidden'}>
              {editing === b.id ? formEl : (
                <>
                  <span className="adm-branch-body">
                    <b>
                      {b.city}{b.pincode ? ` · ${b.pincode}` : ''}
                      {' '}<span className="adm-badge">{KIND_LABEL[b.kind]}</span>
                      {!b.is_active && <> <span className="adm-badge adm-status-closed">Hidden</span></>}
                      {!b.email && <> <span className="adm-badge adm-status-new">No email</span></>}
                    </b>
                    <small><b>{b.person || '—'}</b>{b.reports_to ? ` · reports to ${b.reports_to}` : ''} · {b.region}</small>
                    {b.email && <small>{b.email}</small>}
                    <small className="adm-branch-address">{b.address}</small>
                  </span>
                  <span className="adm-res-actions">
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => toggle(b)}>{b.is_active ? 'Hide' : 'Show'}</button>
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => startEdit(b)}>Edit</button>
                    <button type="button" className="adm-icon-btn adm-danger" onClick={() => remove(b)} aria-label={`Delete ${b.city} branch`}><AdminIcon name="trash" /></button>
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
