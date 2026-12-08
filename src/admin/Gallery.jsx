import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './adminApi.js'
import { resizeImage, uploadFile } from './imageUtils.js'
import { AdminIcon, Empty, Field, Notice } from './ui.jsx'

const SUGGESTED_ALBUMS = ['Events', 'Achievements', 'Awards', 'Partner Meets', 'Office', 'Team']

export default function Gallery() {
  const [photos, setPhotos] = useState(null)
  const [album, setAlbum] = useState('')
  const [queue, setQueue] = useState([]) // { name, status: 'waiting'|'uploading'|'done'|'error', error }
  const [msg, setMsg] = useState(null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  const load = useCallback(() => api('/gallery').then(setPhotos).catch((e) => setMsg({ tone: 'error', text: e.message })), [])
  useEffect(() => { load() }, [load])

  const albums = [...new Set([...SUGGESTED_ALBUMS, ...(photos || []).map((p) => p.album).filter(Boolean)])]

  const addFiles = async (fileList) => {
    const files = [...fileList].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return setMsg({ tone: 'warn', text: 'Choose image files (JPG, PNG or WebP).' })
    setMsg(null)
    const items = files.map((f) => ({ name: f.name, status: 'waiting' }))
    setQueue(items)
    let done = 0
    for (const [i, f] of files.entries()) {
      setQueue((q) => q.map((x, j) => (j === i ? { ...x, status: 'uploading' } : x)))
      try {
        const base = f.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 40) || 'photo'
        const large = await resizeImage(f, 1600, 0.82, `${base}.jpg`)
        const small = await resizeImage(f, 600, 0.78, `${base}-thumb.jpg`)
        const image = await uploadFile(large.file)
        const thumb = await uploadFile(small.file)
        await api('/gallery', { method: 'POST', body: { image, thumb, width: large.width, height: large.height, album: album || null, caption: null } })
        done++
        setQueue((q) => q.map((x, j) => (j === i ? { ...x, status: 'done' } : x)))
      } catch (err) {
        setQueue((q) => q.map((x, j) => (j === i ? { ...x, status: 'error', error: err.message } : x)))
      }
    }
    setMsg({ tone: done === files.length ? 'success' : 'warn', text: `${done} of ${files.length} photo(s) added. Add captions below.` })
    load()
  }

  const update = async (p, changes) => {
    const next = { caption: p.caption || '', album: p.album || '', is_active: Boolean(p.is_active), ...changes }
    try {
      await api(`/gallery/${p.id}`, { method: 'PUT', body: next })
      load()
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const move = async (index, dir) => {
    const ids = photos.map((p) => p.id)
    const j = index + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    await api('/gallery/reorder', { method: 'POST', body: { ids } })
    load()
  }
  const remove = async (p) => {
    if (!window.confirm('Delete this photo from the gallery?')) return
    await api(`/gallery/${p.id}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Gallery</h1>
        <a className="adm-btn adm-btn-ghost" href="/gallery" target="_blank" rel="noreferrer"><AdminIcon name="external" /> View gallery</a>
      </div>
      <p className="adm-muted">The first 3 photos appear in the “Photo Gallery” tab on the home page; all photos appear on the Gallery page. New photos are added at the top.</p>

      <section className="adm-card adm-form">
        <h2 className="adm-subtitle">Add photos</h2>
        <Field label="Album for these photos (optional)" hint="Visitors can filter the gallery by album.">
          <input list="adm-albums" value={album} onChange={(e) => setAlbum(e.target.value)} placeholder="e.g. Events" maxLength={60} />
          <datalist id="adm-albums">{albums.map((a) => <option key={a} value={a} />)}</datalist>
        </Field>
        <div
          className={`adm-dropzone${dragging ? ' is-dragging' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        >
          <AdminIcon name="plus" size={26} />
          <b>Drop photos here or click to choose</b>
          <small>JPG, PNG or WebP. Several at once is fine; large photos are resized automatically.</small>
          <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
        </div>
        {queue.length > 0 && (
          <ul className="adm-upload-queue">
            {queue.map((q, i) => (
              <li key={i} className={`is-${q.status}`}>
                <span>{q.name}</span>
                <small>{{ waiting: 'Waiting', uploading: 'Uploading…', done: 'Added', error: q.error || 'Failed' }[q.status]}</small>
              </li>
            ))}
          </ul>
        )}
      </section>

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      {!photos ? <div className="adm-loading">Loading…</div> : photos.length === 0 ? <Empty>No photos yet. Add some above.</Empty> : (
        <ul className="adm-gallery-grid">
          {photos.map((p, i) => (
            <li key={p.id} className={p.is_active ? '' : 'is-hidden'}>
              <a href={p.image} target="_blank" rel="noreferrer" className="adm-gallery-img"><img src={p.thumb || p.image} alt={p.caption || ''} loading="lazy" /></a>
              {i < 3 && p.is_active ? <span className="adm-badge adm-status-converted adm-gallery-home">On home page</span> : null}
              <div className="adm-form adm-gallery-fields">
                <input defaultValue={p.caption || ''} placeholder="Caption (optional)" maxLength={200} onBlur={(e) => e.target.value !== (p.caption || '') && update(p, { caption: e.target.value })} aria-label="Caption" />
                <input list="adm-albums" defaultValue={p.album || ''} placeholder="Album" maxLength={60} onBlur={(e) => e.target.value !== (p.album || '') && update(p, { album: e.target.value })} aria-label="Album" />
              </div>
              <div className="adm-res-actions">
                <button type="button" className="adm-icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier"><AdminIcon name="up" /></button>
                <button type="button" className="adm-icon-btn" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label="Move later"><AdminIcon name="down" /></button>
                <button type="button" className="adm-btn adm-btn-ghost" onClick={() => update(p, { is_active: !p.is_active })}>{p.is_active ? 'Hide' : 'Show'}</button>
                <button type="button" className="adm-icon-btn adm-danger" onClick={() => remove(p)} aria-label="Delete photo"><AdminIcon name="trash" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
