import { useEffect, useState } from 'react'
import { SOURCE_LABELS, api, fmtDateTime } from './adminApi.js'
import { Empty, Notice, StatusBadge } from './ui.jsx'

export default function Dashboard({ navigate }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/dashboard').then(setData).catch((e) => setError(e.message))
  }, [])

  if (error) return <Notice tone="error">{error}</Notice>
  if (!data) return <div className="adm-loading">Loading dashboard…</div>
  const { counts } = data

  const go = (to) => (e) => {
    e.preventDefault()
    navigate(to)
  }

  return (
    <div className="adm-page">
      <h1 className="adm-title">Dashboard</h1>

      {!data.mailEnabled && (
        <Notice tone="warn">Email notifications are off: SMTP is not configured on the server, so new enquiries are only visible here. See Settings.</Notice>
      )}
      {counts.email_failed > 0 && (
        <Notice tone="error">{counts.email_failed} enquiry email(s) failed to send. Open the lead and use “Resend email”, or check Settings → Test email.</Notice>
      )}

      {data.visitors && <Visitors v={data.visitors} />}

      <h2 className="adm-section-title">Enquiries (leads)</h2>
      <div className="adm-stats">
        <Stat label="New today" value={counts.today} />
        <Stat label="Last 7 days" value={counts.last7} />
        <Stat label="Last 30 days" value={counts.last30} />
        <Stat label="Awaiting first call" value={counts.open_new} href="/admin/leads?status=new" onClick={go('/admin/leads?status=new')} />
        <Stat label="Converted (all time)" value={counts.converted} />
        <Stat label="Published articles" value={data.posts.published} sub={data.posts.drafts ? `${data.posts.drafts} draft(s)` : null} />
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <h2 className="adm-subtitle">Enquiries per day <small>last 14 days</small></h2>
          <DailyBars daily={data.daily} />
        </section>
        <section className="adm-card">
          <h2 className="adm-subtitle">Top products <small>last 30 days</small></h2>
          <HBars rows={data.byProduct} />
        </section>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card-head">
            <h2 className="adm-subtitle">Latest enquiries</h2>
            <a href="/admin/leads" onClick={go('/admin/leads')} className="adm-link">View all</a>
          </div>
          {data.recent.length === 0 ? <Empty>No enquiries yet. They will appear here as soon as someone submits a form on the website.</Empty> : (
            <ul className="adm-list">
              {data.recent.map((l) => (
                <li key={l.id}>
                  <a href={`/admin/leads/${l.id}`} onClick={go(`/admin/leads/${l.id}`)}>
                    <span>
                      <b>{l.name || '(no name)'}</b>
                      <small>{l.product || 'General'}{l.city ? ` · ${l.city}` : ''} · {fmtDateTime(l.created_at)}</small>
                    </span>
                    <StatusBadge status={l.status} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="adm-card">
          <h2 className="adm-subtitle">Where enquiries come from <small>last 30 days</small></h2>
          <HBars rows={data.bySource.map((s) => ({ ...s, label: SOURCE_LABELS[s.label] || s.label }))} />
        </section>
      </div>
    </div>
  )
}

const views = (n) => `${Number(n || 0).toLocaleString('en-IN')} page view${n === 1 ? '' : 's'}`

/** Website visitors: today / this month / this year, visits per day, where they come from, first page seen. */
function Visitors({ v }) {
  const rate = v.month ? ((v.monthLeads / v.month) * 100) : 0
  const days = v.days.map((d) => ({ key: d.day, date: new Date(`${d.day}T00:00:00Z`), n: d.n }))
  return (
    <>
      <h2 className="adm-section-title">Website visitors <small>days in Indian time · bots not counted</small></h2>
      <div className="adm-stats adm-stats-5">
        <Stat label="Visitors today" value={v.today} sub={views(v.todayViews)} />
        <Stat label="Visitors this month" value={v.month} sub={views(v.monthViews)} />
        <Stat label="Visitors this year" value={v.year} sub={views(v.yearViews)} />
        <Stat label="Visitors (all time)" value={v.allTime} sub="since counting started" />
        <Stat label="Visitors who enquired" value={null} display={v.month ? `${rate.toFixed(rate < 10 ? 1 : 0)}%` : '–'} sub={`${v.monthLeads} enquiries this month`} />
      </div>
      <div className="adm-grid-2">
        <section className="adm-card">
          <h2 className="adm-subtitle">Visitors per day <small>last 14 days</small></h2>
          <DailyBars prepared={days} noun="visitors" empty="No visitors counted yet. Numbers start from the day this update went live." />
        </section>
        <section className="adm-card">
          <h2 className="adm-subtitle">Where visitors come from <small>last 30 days</small></h2>
          <HBars rows={v.sources} />
          <h2 className="adm-subtitle adm-subtitle-gap">First page they opened <small>last 30 days</small></h2>
          <HBars rows={v.pages.map((p) => ({ ...p, label: p.label === '/' ? 'Home page' : p.label }))} />
        </section>
      </div>
    </>
  )
}

function Stat({ label, value, display, sub, href, onClick }) {
  const body = (
    <>
      <small>{label}</small>
      <b>{display ?? Number(value || 0).toLocaleString('en-IN')}</b>
      {sub && <span>{sub}</span>}
    </>
  )
  return href ? <a className="adm-stat adm-stat-link" href={href} onClick={onClick}>{body}</a> : <div className="adm-stat">{body}</div>
}

/** Single-series column chart: one bar per day, value on hover and on the tallest bar. */
function DailyBars({ daily = [], prepared, noun = 'enquiries', empty = 'No enquiries in the last 14 days.' }) {
  const days = prepared ? [...prepared] : []
  const today = new Date()
  for (let i = 13; i >= 0 && !prepared; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i))
    const key = d.toISOString().slice(0, 10)
    const found = daily.find((r) => new Date(r.day).toISOString().slice(0, 10) === key)
    days.push({ key, date: d, n: found ? Number(found.n) : 0 })
  }
  const max = Math.max(1, ...days.map((d) => d.n))
  const total = days.reduce((s, d) => s + d.n, 0)
  if (!total) return <Empty>{empty}</Empty>
  const peak = days.reduce((a, b) => (b.n > a.n ? b : a))

  return (
    <div className="adm-colchart" role="img" aria-label={`${noun} per day over the last 14 days, ${total} in total`}>
      <div className="adm-colchart-plot">
        {days.map((d) => {
          const label = d.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
          return (
            <div className="adm-col" key={d.key} tabIndex={0} aria-label={`${label}: ${d.n} ${noun}`}>
              <span className="adm-col-tip">{label}: <b>{d.n}</b></span>
              <span className="adm-col-bar" style={{ height: `${(d.n / max) * 100}%` }}>
                {d === peak && <span className="adm-col-label">{d.n}</span>}
              </span>
            </div>
          )
        })}
      </div>
      <div className="adm-colchart-axis">
        <span>{days[0].date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</span>
        <span>Today</span>
      </div>
    </div>
  )
}

/** Horizontal bars for a ranked breakdown, each row labelled with its name and count. */
function HBars({ rows }) {
  if (!rows.length) return <Empty>No data yet.</Empty>
  const max = Math.max(...rows.map((r) => Number(r.n)))
  return (
    <ul className="adm-hbars">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${r.n}`}>
          <span className="adm-hbar-label">{r.label}</span>
          <span className="adm-hbar-track"><span className="adm-hbar-fill" style={{ width: `${(Number(r.n) / max) * 100}%` }} /></span>
          <span className="adm-hbar-value">{r.n}</span>
        </li>
      ))}
    </ul>
  )
}
