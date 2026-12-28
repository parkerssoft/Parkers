import { useCallback, useEffect, useState } from 'react'
import { api } from './adminApi.js'
import { AdminIcon, Field, Notice } from './ui.jsx'
import { BANKS, INSURERS } from '../categoryData.js'
import { PRODUCT_GROUPS, PRODUCT_ICONS } from '../data/productCatalog.js'

// Formatting the website understands in the banner text and guide sections
const FORMAT_HINT = 'Leave a blank line between paragraphs. Start a line with "- " for a bullet point ("Label: text" makes the label bold). Put **two stars** around a line to make it a bold closing line.'

const KIND_LABEL = { loan: 'Loans', insurance: 'Insurance' }
const ICON_LABEL = { home: 'House', user: 'Person', briefcase: 'Briefcase', car: 'Car', shield: 'Shield', heart: 'Heart', percent: 'Percent', award: 'Award', clock: 'Clock', star: 'Star' }
const ALL_PARTNERS = [...Object.values(BANKS), ...Object.values(INSURERS)]
const logoUrl = (logo) => (!logo ? null : logo.startsWith('/') ? encodeURI(logo) : `/partner-logos/${logo}`)
const slugify = (s) => '/' + s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70)

const blankProduct = (kind) => ({
  kind,
  slug: '',
  name: '',
  shortName: '',
  group: PRODUCT_GROUPS[kind][0],
  icon: kind === 'loan' ? 'briefcase' : 'shield',
  tag: '',
  cardDesc: '',
  features: ['', ''],
  shortDesc: '',
  heroTag: '',
  heroTitle: '',
  heroTitleEm: '',
  heroDesc: '',
  badges: ['', '', '', ''],
  highlights: [{ label: '', value: '', suffix: '' }, { label: '', value: '', suffix: '' }, { label: '', value: '', suffix: '' }, { label: 'Advisory fee', value: 'Zero', suffix: kind === 'loan' ? 'for borrowers' : 'for customers' }],
  guide: [{ heading: '', body: '' }],
  eligibilitySalaried: [''],
  eligibilitySelfEmployed: [''],
  documents: [''],
  faqs: [{ q: '', a: '' }],
  partners: [],
  emiPreset: kind === 'loan' ? { min: 100000, max: 10000000, defaultAmount: 2500000, defaultYears: 5, defaultRate: 10.5 } : null,
  seo: { title: '', description: '' },
  is_active: true,
})

// Make sure every list has at least one editable row
const withRows = (p) => ({
  ...blankProduct(p.kind),
  ...p,
  features: p.features?.length ? p.features : [''],
  badges: p.badges?.length ? p.badges : [''],
  highlights: p.highlights?.length ? p.highlights : [{ label: '', value: '', suffix: '' }],
  guide: p.guide?.length ? p.guide : [{ heading: '', body: '' }],
  eligibilitySalaried: p.eligibilitySalaried?.length ? p.eligibilitySalaried : [''],
  eligibilitySelfEmployed: p.eligibilitySelfEmployed?.length ? p.eligibilitySelfEmployed : [''],
  documents: p.documents?.length ? p.documents : [''],
  faqs: p.faqs?.length ? p.faqs : [{ q: '', a: '' }],
  partners: p.partners || [],
  seo: { title: '', description: '', ...(p.seo || {}) },
})

export default function Products({ user }) {
  const [rows, setRows] = useState(null)
  const [tab, setTab] = useState('loan')
  const [editing, setEditing] = useState(null) // null | { id?, product }
  const [msg, setMsg] = useState(null)

  const load = useCallback(() => api('/products').then(setRows).catch((e) => setMsg({ tone: 'error', text: e.message })), [])
  useEffect(() => { load() }, [load])

  if (editing) {
    return (
      <ProductEditor
        initial={editing}
        onCancel={() => setEditing(null)}
        onSaved={(text) => { setEditing(null); setMsg({ tone: 'success', text }); load() }}
      />
    )
  }

  const list = (rows || []).filter((r) => r.kind === tab)
  const move = async (index, dir) => {
    const ids = list.map((r) => r.id)
    const j = index + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    await api('/products/reorder', { method: 'POST', body: { ids } })
    load()
  }
  const toggle = async (r) => {
    await api(`/products/${r.id}`, { method: 'PATCH', body: { is_active: !r.is_active } })
    load()
  }
  const remove = async (r) => {
    if (!window.confirm(`Delete ${r.name}? Its page ${r.slug} will stop working. Tip: “Hide” keeps the content so you can bring it back.`)) return
    try {
      await api(`/products/${r.id}`, { method: 'DELETE' })
      setMsg({ tone: 'success', text: `${r.name} was deleted.` })
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Products</h1>
        <div className="adm-actions">
          <a className="adm-btn adm-btn-ghost" href="/products" target="_blank" rel="noreferrer"><AdminIcon name="external" /> View products page</a>
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => { setMsg(null); setEditing({ product: blankProduct(tab) }) }}>
            <AdminIcon name="plus" /> Add {tab === 'loan' ? 'loan' : 'insurance'} product
          </button>
        </div>
      </div>
      <p className="adm-muted">Each product has a card (home page, All Products, menus) and its own page. The order here is the order on the website.</p>

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <div className="adm-tabs" role="tablist">
        {['loan', 'insurance'].map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
            {KIND_LABEL[k]} <span>{(rows || []).filter((r) => r.kind === k).length}</span>
          </button>
        ))}
      </div>

      {!rows ? <div className="adm-loading">Loading…</div> : (
        <ul className="adm-branch-list adm-product-list">
          {list.map((r, i) => (
            <li key={r.id} className={r.is_active ? '' : 'is-hidden'}>
              <span className="adm-branch-body">
                <b>
                  {r.name}
                  {r.shortName && <small className="adm-product-short"> (menu: {r.shortName})</small>}
                  {' '}<span className="adm-badge">{r.group}</span>
                  {!r.is_active && <> <span className="adm-badge adm-status-closed">Hidden</span></>}
                </b>
                <small>{r.slug} · {r.cardDesc}</small>
              </span>
              <span className="adm-res-actions">
                <button type="button" className="adm-icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><AdminIcon name="up" /></button>
                <button type="button" className="adm-icon-btn" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Move down"><AdminIcon name="down" /></button>
                <a className="adm-icon-btn" href={r.slug} target="_blank" rel="noreferrer" aria-label={`Open ${r.name} page`}><AdminIcon name="external" /></a>
                <button type="button" className="adm-btn adm-btn-ghost" onClick={() => toggle(r)}>{r.is_active ? 'Hide' : 'Show'}</button>
                <button type="button" className="adm-btn adm-btn-ghost" onClick={() => { setMsg(null); setEditing({ id: r.id, product: withRows(r) }) }}>Edit</button>
                {user?.role === 'admin' && <button type="button" className="adm-icon-btn adm-danger" onClick={() => remove(r)} aria-label={`Delete ${r.name}`}><AdminIcon name="trash" /></button>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------
function TextList({ label, hint, items, onChange, max = 10, maxLength = 300, placeholder, multiline }) {
  const set = (i, v) => onChange(items.map((x, j) => (j === i ? v : x)))
  return (
    <div className="adm-field">
      <span className="adm-field-label">{label}</span>
      {hint && <small className="adm-field-hint">{hint}</small>}
      {items.map((v, i) => (
        <div className="adm-company-row adm-cred-row" key={i}>
          {multiline
            ? <textarea rows={2} value={v} maxLength={maxLength} onChange={(e) => set(i, e.target.value)} placeholder={placeholder} aria-label={`${label} ${i + 1}`} />
            : <input value={v} maxLength={maxLength} onChange={(e) => set(i, e.target.value)} placeholder={placeholder} aria-label={`${label} ${i + 1}`} />}
          <button type="button" className="adm-icon-btn adm-danger" onClick={() => onChange(items.length > 1 ? items.filter((_, j) => j !== i) : [''])} aria-label="Remove"><AdminIcon name="trash" /></button>
        </div>
      ))}
      {items.length < max && <button type="button" className="adm-btn adm-btn-ghost adm-add-row" onClick={() => onChange([...items, ''])}><AdminIcon name="plus" /> Add</button>}
    </div>
  )
}

function ProductEditor({ initial, onCancel, onSaved }) {
  const [p, setP] = useState(initial.product)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id))
  const isNew = !initial.id
  const set = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setVal = (k, v) => setP({ ...p, [k]: v })
  const setRow = (k, i, field, v) => setP({ ...p, [k]: p[k].map((x, j) => (j === i ? { ...x, [field]: v } : x)) })
  const addRow = (k, row) => setP({ ...p, [k]: [...p[k], row] })
  const delRow = (k, i, blank) => setP({ ...p, [k]: p[k].length > 1 ? p[k].filter((_, j) => j !== i) : [blank] })

  const onName = (e) => {
    const name = e.target.value
    setP((cur) => ({ ...cur, name, ...(slugTouched ? {} : { slug: slugify(name) }) }))
  }
  const togglePartner = (partner) => {
    const has = p.partners.some((x) => x.name === partner.name)
    setVal('partners', has ? p.partners.filter((x) => x.name !== partner.name) : [...p.partners, { name: partner.name, logo: partner.logo || null, type: partner.type || '' }])
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    const body = {
      ...p,
      features: p.features.map((s) => s.trim()).filter(Boolean),
      emiPreset: p.kind === 'loan' && p.emiPreset ? p.emiPreset : null,
    }
    try {
      if (isNew) await api('/products', { method: 'POST', body })
      else await api(`/products/${initial.id}`, { method: 'PUT', body })
      onSaved(`${p.name} saved. It’s live on the website${p.is_active ? '' : ' (hidden)'}.`)
    } catch (err) {
      setError(err.message)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSaving(false)
    }
  }

  const partnerOptions = ALL_PARTNERS.filter((x) => (p.kind === 'loan' ? !x.type?.includes('Insurance') && x.type !== 'General, Health & Life' : x.type?.includes('Insurance') || x.type === 'General, Health & Life'))

  return (
    <form className="adm-page adm-product-editor" onSubmit={save}>
      <div className="adm-page-head">
        <h1 className="adm-title">{isNew ? `New ${p.kind === 'loan' ? 'loan' : 'insurance'} product` : p.name || 'Edit product'}</h1>
        <div className="adm-actions">
          {!isNew && <a className="adm-btn adm-btn-ghost" href={initial.product.slug} target="_blank" rel="noreferrer"><AdminIcon name="external" /> View page</a>}
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel}>Back to products</button>
        </div>
      </div>
      {error && <Notice tone="error">{error}</Notice>}

      {/* 1. Card & menu */}
      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">1. Name, card &amp; menu</h2>
        <div className="adm-form-row">
          <Field label="Product name" hint="Page heading and breadcrumb, e.g. Machinery & Equipment Loan"><input required maxLength={80} value={p.name} onChange={onName} /></Field>
          <Field label="Short name (optional)" hint="Used on cards and in the footer if the name is long, e.g. Machinery Loan"><input maxLength={60} value={p.shortName} onChange={set('shortName')} /></Field>
        </div>
        <div className="adm-form-row">
          <Field label="Page address" hint={isNew ? 'Filled in from the name; you can change it.' : 'Changing this breaks old links to the page.'}>
            <input required maxLength={80} value={p.slug} onChange={(e) => { setSlugTouched(true); setVal('slug', e.target.value) }} placeholder="/home-loan" />
          </Field>
          <Field label="Section on All Products">
            <select value={p.group} onChange={set('group')}>{PRODUCT_GROUPS[p.kind].map((g) => <option key={g}>{g}</option>)}</select>
          </Field>
          <Field label="Icon">
            <select value={p.icon} onChange={set('icon')}>{PRODUCT_ICONS.map((i) => <option key={i} value={i}>{ICON_LABEL[i] || i}</option>)}</select>
          </Field>
        </div>
        <div className="adm-form-row">
          <Field label="Card label" hint="Small gold tag, e.g. Most Popular"><input maxLength={30} value={p.tag} onChange={set('tag')} /></Field>
          <Field label="Menu description" hint="One line under the name in the Loans / Insurance menu"><input maxLength={80} value={p.shortDesc} onChange={set('shortDesc')} /></Field>
        </div>
        <Field label={`Card description (${p.cardDesc.length}/200)`}><textarea rows={2} required maxLength={200} value={p.cardDesc} onChange={set('cardDesc')} /></Field>
        <TextList label="Card features (2–4 short points)" items={p.features} onChange={(v) => setVal('features', v)} max={4} maxLength={40} placeholder="e.g. Quick approval" />
        <label className="adm-check"><input type="checkbox" checked={p.is_active} onChange={set('is_active')} /> Show on website</label>
      </section>

      {/* 2. Banner */}
      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">2. Page banner</h2>
        <Field label="Small line above the title" hint="e.g. QUICK SANCTION · DOORSTEP SERVICE"><input maxLength={80} value={p.heroTag} onChange={set('heroTag')} /></Field>
        <div className="adm-form-row">
          <Field label="Banner title"><input required maxLength={90} value={p.heroTitle} onChange={set('heroTitle')} placeholder="e.g. Home Loans for" /></Field>
          <Field label="Highlighted words (gold)"><input maxLength={60} value={p.heroTitleEm} onChange={set('heroTitleEm')} placeholder="e.g. Your Dream Home" /></Field>
        </div>
        <Field label={`Banner text (${p.heroDesc.length}/1000)`} hint={FORMAT_HINT}><textarea rows={5} maxLength={1000} value={p.heroDesc} onChange={set('heroDesc')} /></Field>
        <TextList label="Banner badges (up to 6)" items={p.badges} onChange={(v) => setVal('badges', v)} max={6} maxLength={40} placeholder="e.g. Doorstep service" />
      </section>

      {/* 3. Highlights */}
      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">3. Key facts strip (up to 4)</h2>
        <p className="adm-field-hint">Shown under the banner. Avoid exact rates or amounts: they change with each lender and customer.</p>
        {p.highlights.map((h, i) => (
          <div className="adm-product-triple" key={i}>
            <input value={h.label} maxLength={30} onChange={(e) => setRow('highlights', i, 'label', e.target.value)} placeholder="Label, e.g. Tenure" aria-label={`Fact ${i + 1} label`} />
            <input value={h.value} maxLength={30} onChange={(e) => setRow('highlights', i, 'value', e.target.value)} placeholder="Value, e.g. Long" aria-label={`Fact ${i + 1} value`} />
            <input value={h.suffix} maxLength={40} onChange={(e) => setRow('highlights', i, 'suffix', e.target.value)} placeholder="Small text, e.g. as per lender" aria-label={`Fact ${i + 1} text`} />
            <button type="button" className="adm-icon-btn adm-danger" onClick={() => delRow('highlights', i, { label: '', value: '', suffix: '' })} aria-label="Remove"><AdminIcon name="trash" /></button>
          </div>
        ))}
        {p.highlights.length < 4 && <button type="button" className="adm-btn adm-btn-ghost adm-add-row" onClick={() => addRow('highlights', { label: '', value: '', suffix: '' })}><AdminIcon name="plus" /> Add fact</button>}
      </section>

      {/* 4. Guide */}
      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">4. Guide sections</h2>
        <p className="adm-field-hint">{FORMAT_HINT}</p>
        {p.guide.map((g, i) => (
          <div className="adm-product-block" key={i}>
            <div className="adm-product-block-head">
              <input value={g.heading} maxLength={120} onChange={(e) => setRow('guide', i, 'heading', e.target.value)} placeholder="Heading, e.g. How home loans work" aria-label={`Guide ${i + 1} heading`} />
              <button type="button" className="adm-icon-btn adm-danger" onClick={() => delRow('guide', i, { heading: '', body: '' })} aria-label="Remove section"><AdminIcon name="trash" /></button>
            </div>
            <textarea rows={8} value={g.body} maxLength={2000} onChange={(e) => setRow('guide', i, 'body', e.target.value)} placeholder="Paragraph" aria-label={`Guide ${i + 1} text`} />
          </div>
        ))}
        {p.guide.length < 8 && <button type="button" className="adm-btn adm-btn-ghost adm-add-row" onClick={() => addRow('guide', { heading: '', body: '' })}><AdminIcon name="plus" /> Add section</button>}
      </section>

      {/* 5. Eligibility & documents */}
      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">5. Eligibility &amp; documents</h2>
        <TextList label="Eligibility: salaried" items={p.eligibilitySalaried} onChange={(v) => setVal('eligibilitySalaried', v)} multiline />
        <TextList label="Eligibility: self-employed / business" items={p.eligibilitySelfEmployed} onChange={(v) => setVal('eligibilitySelfEmployed', v)} multiline />
        <TextList label="Documents required" items={p.documents} onChange={(v) => setVal('documents', v)} max={12} multiline />
      </section>

      {/* 6. Partners */}
      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">6. Partner {p.kind === 'loan' ? 'banks & NBFCs' : 'insurers'} on this page ({p.partners.length} selected)</h2>
        <p className="adm-field-hint">Shown in the partner table, in the order you tick them. Leave all unticked to hide the table.</p>
        <div className="adm-partner-grid">
          {partnerOptions.map((x) => {
            const on = p.partners.some((s) => s.name === x.name)
            return (
              <label key={x.name} className={`adm-partner-option${on ? ' on' : ''}`}>
                <input type="checkbox" checked={on} onChange={() => togglePartner(x)} />
                {logoUrl(x.logo) ? <img src={logoUrl(x.logo)} alt="" /> : <span className="adm-partner-noimg">{x.name.split(' ').map((w) => w[0]).join('').slice(0, 3)}</span>}
                <span>{x.name}</span>
              </label>
            )
          })}
        </div>
      </section>

      {/* 7. EMI */}
      {p.kind === 'loan' && p.emiPreset && (
        <section className="adm-card adm-form">
          <h2 className="adm-subtitle">7. EMI calculator on this page</h2>
          <p className="adm-field-hint">Slider range and starting values only; customers adjust them.</p>
          <div className="adm-form-row">
            {[['min', 'Minimum amount (₹)'], ['max', 'Maximum amount (₹)'], ['defaultAmount', 'Starting amount (₹)'], ['defaultYears', 'Starting tenure (years)'], ['defaultRate', 'Starting rate (%)']].map(([k, label]) => (
              <Field key={k} label={label}>
                <input type="number" min="0" step={k === 'defaultRate' ? '0.1' : '1'} required value={p.emiPreset[k]} onChange={(e) => setVal('emiPreset', { ...p.emiPreset, [k]: e.target.value === '' ? '' : Number(e.target.value) })} />
              </Field>
            ))}
          </div>
        </section>
      )}

      {/* 8. SEO */}
      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">{p.kind === 'loan' ? '8' : '7'}. Google search listing</h2>
        <Field label={`Title (${p.seo.title.length}/90, best under 60)`}><input required maxLength={90} value={p.seo.title} onChange={(e) => setVal('seo', { ...p.seo, title: e.target.value })} /></Field>
        <Field label={`Description (${p.seo.description.length}/200, best under 160)`}><textarea rows={2} required maxLength={200} value={p.seo.description} onChange={(e) => setVal('seo', { ...p.seo, description: e.target.value })} /></Field>
        <div className="adm-serp-preview">
          <span className="adm-serp-url">parkersconsultings.com{p.slug}</span>
          <b>{p.seo.title || 'Page title'}</b>
          <small>{p.seo.description || 'Page description'}</small>
        </div>
      </section>

      <div className="adm-sticky-save">
        <button className="adm-btn adm-btn-primary" disabled={saving}>{saving ? 'Saving…' : isNew ? 'Create product' : 'Save changes'}</button>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
