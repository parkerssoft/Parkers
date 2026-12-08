import { useCallback, useEffect, useState } from 'react'
import { SOURCE_LABELS, STATUS_LABELS, api, exportUrl, fmtDateTime } from './adminApi.js'
import { AdminIcon, Empty, Field, Notice, Pager, StatusBadge } from './ui.jsx'

const readFilters = () => {
  const p = new URLSearchParams(window.location.search)
  return { q: p.get('q') || '', status: p.get('status') || '', product: p.get('product') || '', source: p.get('source') || '', from: p.get('from') || '', to: p.get('to') || '', page: Number(p.get('page')) || 1 }
}

export function Leads({ navigate }) {
  const [filters, setFilters] = useState(readFilters)
  const [search, setSearch] = useState(filters.q)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
    window.history.replaceState({}, '', `/admin/leads${Object.keys(params).length ? `?${new URLSearchParams(params)}` : ''}`)
    api(`/leads?${new URLSearchParams(params)}`).then(setData).catch((e) => setError(e.message))
  }, [filters])

  useEffect(() => { load() }, [load])

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value, page: 1 })
  const exportParams = Object.fromEntries(Object.entries(filters).filter(([k, v]) => v && k !== 'page'))

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Leads &amp; Enquiries</h1>
        <a className="adm-btn adm-btn-ghost" href={exportUrl(exportParams)}><AdminIcon name="download" /> Export CSV</a>
      </div>

      <form className="adm-filters" onSubmit={(e) => { e.preventDefault(); setFilters({ ...filters, q: search, page: 1 }) }}>
        <input type="search" placeholder="Search name, phone, city, email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search leads" />
        <select value={filters.status} onChange={set('status')} aria-label="Status">
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={filters.product} onChange={set('product')} aria-label="Product">
          <option value="">All products</option>
          {data?.products.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={filters.source} onChange={set('source')} aria-label="Form">
          <option value="">All forms</option>
          {data?.sources.map((s) => <option key={s} value={s}>{SOURCE_LABELS[s] || s}</option>)}
        </select>
        <input type="date" value={filters.from} onChange={set('from')} aria-label="From date" />
        <input type="date" value={filters.to} onChange={set('to')} aria-label="To date" />
        <button className="adm-btn adm-btn-primary">Search</button>
      </form>

      {error && <Notice tone="error">{error}</Notice>}
      {!data ? <div className="adm-loading">Loading…</div> : data.leads.length === 0 ? (
        <Empty>No enquiries match these filters.</Empty>
      ) : (
        <>
          <p className="adm-muted">{data.total.toLocaleString('en-IN')} enquiries</p>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Received</th><th>Name</th><th>Mobile</th><th>Product</th><th>City</th><th>Form</th><th>Assigned</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.leads.map((l) => (
                  <tr key={l.id} onClick={() => navigate(`/admin/leads/${l.id}`)} className="adm-row-link">
                    <td>{fmtDateTime(l.created_at)}</td>
                    <td><a href={`/admin/leads/${l.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate(`/admin/leads/${l.id}`) }}><b>{l.name || '(no name)'}</b></a></td>
                    <td>{l.phone}</td>
                    <td>{l.product || '—'}</td>
                    <td>{l.city || '—'}</td>
                    <td>{SOURCE_LABELS[l.source] || l.source}</td>
                    <td>{l.assigned_name || '—'}</td>
                    <td><StatusBadge status={l.status} />{l.email_status === 'failed' && <span className="adm-badge adm-badge-warn" title="Notification email failed">Email failed</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} onPage={(page) => setFilters({ ...filters, page })} />
        </>
      )}
    </div>
  )
}

export function LeadDetail({ id, navigate, user }) {
  const [lead, setLead] = useState(null)
  const [users, setUsers] = useState([])
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState(null)

  const load = useCallback(() => api(`/leads/${id}`).then(setLead).catch((e) => setMsg({ tone: 'error', text: e.message })), [id])
  useEffect(() => {
    load()
    api('/users').then(setUsers).catch(() => {})
  }, [load])

  if (!lead) return msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : <div className="adm-loading">Loading…</div>

  const update = async (body) => {
    try {
      await api(`/leads/${id}`, { method: 'PATCH', body })
      setMsg({ tone: 'success', text: 'Saved.' })
      load()
    } catch (e) {
      setMsg({ tone: 'error', text: e.message })
    }
  }
  const addNote = async (e) => {
    e.preventDefault()
    if (!note.trim()) return
    try {
      await api(`/leads/${id}/notes`, { method: 'POST', body: { note } })
      setNote('')
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const resend = async () => {
    try {
      const r = await api(`/leads/${id}/resend-email`, { method: 'POST' })
      setMsg({ tone: r.status === 'sent' ? 'success' : 'warn', text: r.status === 'sent' ? 'Notification email sent.' : 'Email is not configured on the server.' })
      load()
    } catch (e) {
      setMsg({ tone: 'error', text: e.message })
    }
  }
  const remove = async () => {
    if (!window.confirm('Delete this enquiry permanently? This cannot be undone.')) return
    await api(`/leads/${id}`, { method: 'DELETE' })
    navigate('/admin/leads')
  }

  const details = [
    ['Mobile', lead.phone], ['Email', lead.email], ['Interested in', lead.product], ['City', lead.city], ['Amount', lead.amount],
    ['Message', lead.message], ['Form', SOURCE_LABELS[lead.source] || lead.source], ['Page', lead.page], ['Came from', lead.referrer],
    ['Campaign', [lead.utm_source, lead.utm_medium, lead.utm_campaign].filter(Boolean).join(' / ')], ['Received', fmtDateTime(lead.created_at)],
    ['Notification email', { sent: 'Sent', failed: `Failed: ${lead.email_error || ''}`, skipped: 'Not configured', pending: 'Pending' }[lead.email_status]],
  ].filter(([, v]) => v)

  return (
    <div className="adm-page">
      <a href="/admin/leads" className="adm-back" onClick={(e) => { e.preventDefault(); navigate('/admin/leads') }}><AdminIcon name="back" /> All enquiries</a>
      <div className="adm-page-head">
        <h1 className="adm-title">{lead.name || '(no name)'} <StatusBadge status={lead.status} /></h1>
        <div className="adm-actions">
          <a className="adm-btn adm-btn-primary" href={`tel:+91${lead.phone}`}><AdminIcon name="phone" /> Call</a>
          <a className="adm-btn adm-btn-ghost" href={`https://wa.me/91${lead.phone}`} target="_blank" rel="noreferrer"><AdminIcon name="whatsapp" /> WhatsApp</a>
        </div>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <div className="adm-grid-2 adm-grid-wide">
        <section className="adm-card">
          <h2 className="adm-subtitle">Enquiry details</h2>
          <dl className="adm-dl">
            {details.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <div className="adm-actions">
            <button type="button" className="adm-btn adm-btn-ghost" onClick={resend}>Resend email</button>
            {user.role === 'admin' && <button type="button" className="adm-btn adm-btn-danger" onClick={remove}><AdminIcon name="trash" /> Delete</button>}
          </div>
        </section>

        <section className="adm-card">
          <h2 className="adm-subtitle">Follow-up</h2>
          <div className="adm-form">
            <Field label="Status">
              <select value={lead.status} onChange={(e) => update({ status: e.target.value })}>
                {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Assigned to">
              <select value={lead.assigned_to || ''} onChange={(e) => update({ assigned_to: e.target.value ? Number(e.target.value) : null })}>
                <option value="">Unassigned</option>
                {users.filter((u) => u.is_active).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </Field>
          </div>
          <form onSubmit={addNote} className="adm-form adm-note-form">
            <Field label="Add a note">
              <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Call summary, next steps, documents pending…" />
            </Field>
            <button className="adm-btn adm-btn-primary" disabled={!note.trim()}>Add note</button>
          </form>
          <ul className="adm-notes">
            {lead.notes.length === 0 && <li className="adm-muted">No notes yet.</li>}
            {lead.notes.map((n) => (
              <li key={n.id}>
                <p>{n.note}</p>
                <small>{n.author || 'System'} · {fmtDateTime(n.created_at)}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
