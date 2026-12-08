import { useEffect, useRef, useState } from 'react'
import { api, fmtDate } from './adminApi.js'
import { AdminIcon, Empty, Field, Notice } from './ui.jsx'

const CATEGORIES = ['Home Loans', 'Business Finance', 'Personal Finance', 'Insurance', 'Credit Score', 'Company News']

export function Posts({ navigate }) {
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/posts').then(setPosts).catch((e) => setError(e.message)) }, [])
  const go = (to) => (e) => { e.preventDefault(); navigate(to) }

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-title">Blog</h1>
        <a className="adm-btn adm-btn-primary" href="/admin/blog/new" onClick={go('/admin/blog/new')}><AdminIcon name="plus" /> New article</a>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {!posts ? <div className="adm-loading">Loading…</div> : posts.length === 0 ? <Empty>No articles yet. Write your first one.</Empty> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Published</th><th>Updated</th><th /></tr></thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id} className="adm-row-link" onClick={() => navigate(`/admin/blog/${p.id}`)}>
                  <td><b>{p.title}</b></td>
                  <td>{p.category || '—'}</td>
                  <td><span className={`adm-badge ${p.status === 'published' ? 'adm-status-converted' : 'adm-status-closed'}`}>{p.status === 'published' ? 'Published' : 'Draft'}</span></td>
                  <td>{p.status === 'published' ? fmtDate(p.published_at) : '—'}</td>
                  <td>{fmtDate(p.updated_at)}</td>
                  <td>{p.status === 'published' && <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="adm-link">View</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const EMPTY = { title: '', slug: '', content_md: '', excerpt: '', cover_image: '', category: '', tags: '', seo_title: '', seo_description: '', status: 'draft', published_at: '' }
const toLocalInput = (d) => (d ? new Date(new Date(d).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')

async function uploadImage(file) {
  const form = new FormData()
  form.append('file', file)
  const { url } = await api('/uploads', { method: 'POST', form })
  return url
}

export function PostEditor({ id, navigate, user }) {
  const [post, setPost] = useState(id ? null : EMPTY)
  const [preview, setPreview] = useState('')
  const [tab, setTab] = useState('write')
  const [msg, setMsg] = useState(null)
  const [saving, setSaving] = useState(false)
  const textRef = useRef(null)

  useEffect(() => {
    if (!id) return
    api(`/posts/${id}`)
      .then((p) => setPost({ ...EMPTY, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ?? ''])), published_at: toLocalInput(p.published_at) }))
      .catch((e) => setMsg({ tone: 'error', text: e.message }))
  }, [id])

  useEffect(() => {
    if (tab !== 'preview' || !post) return
    api('/posts/preview', { method: 'POST', body: { content_md: post.content_md } }).then((r) => setPreview(r.html)).catch(() => {})
  }, [tab, post])

  if (!post) return msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : <div className="adm-loading">Loading…</div>

  const set = (k) => (e) => setPost({ ...post, [k]: e.target.value })

  // Wraps the current selection in the editor with Markdown syntax
  const wrap = (before, after = '', placeholder = 'text') => {
    const el = textRef.current
    const { selectionStart: s, selectionEnd: e, value } = el
    const selected = value.slice(s, e) || placeholder
    const next = value.slice(0, s) + before + selected + after + value.slice(e)
    setPost({ ...post, content_md: next })
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(s + before.length, s + before.length + selected.length)
    })
  }
  const insertImage = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const url = await uploadImage(file)
      wrap('![', `](${url})`, 'Describe the image')
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }
  const uploadCover = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setPost({ ...post, cover_image: await uploadImage(file) })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }

  const save = async (status) => {
    setSaving(true)
    setMsg(null)
    const body = { ...post, status, published_at: post.published_at ? new Date(post.published_at).toISOString() : null }
    try {
      const r = id ? await api(`/posts/${id}`, { method: 'PUT', body }) : await api('/posts', { method: 'POST', body })
      setMsg({ tone: 'success', text: status === 'published' ? 'Published. It’s live on the website.' : 'Draft saved.' })
      if (!id) navigate(`/admin/blog/${r.id}`)
      else setPost({ ...post, status, slug: r.slug })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }
  const remove = async () => {
    if (!window.confirm('Delete this article permanently?')) return
    await api(`/posts/${id}`, { method: 'DELETE' })
    navigate('/admin/blog')
  }

  return (
    <div className="adm-page">
      <a href="/admin/blog" className="adm-back" onClick={(e) => { e.preventDefault(); navigate('/admin/blog') }}><AdminIcon name="back" /> All articles</a>
      <div className="adm-page-head">
        <h1 className="adm-title">{id ? 'Edit article' : 'New article'}</h1>
        <div className="adm-actions">
          {id && post.status === 'published' && <a className="adm-btn adm-btn-ghost" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer"><AdminIcon name="external" /> View</a>}
          <button type="button" className="adm-btn adm-btn-ghost" disabled={saving} onClick={() => save('draft')}>{post.status === 'published' ? 'Unpublish (save as draft)' : 'Save draft'}</button>
          <button type="button" className="adm-btn adm-btn-primary" disabled={saving} onClick={() => save('published')}>{post.status === 'published' ? 'Update' : 'Publish'}</button>
        </div>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <div className="adm-editor">
        <div className="adm-card adm-form">
          <Field label="Title"><input value={post.title} onChange={set('title')} placeholder="e.g. How to improve your credit score before applying for a home loan" /></Field>
          <div className="adm-editor-tabs">
            <button type="button" className={tab === 'write' ? 'active' : ''} onClick={() => setTab('write')}>Write</button>
            <button type="button" className={tab === 'preview' ? 'active' : ''} onClick={() => setTab('preview')}>Preview</button>
          </div>
          {tab === 'write' ? (
            <>
              <div className="adm-toolbar">
                <button type="button" onClick={() => wrap('\n## ', '\n', 'Heading')} title="Heading">H2</button>
                <button type="button" onClick={() => wrap('\n### ', '\n', 'Sub-heading')} title="Sub-heading">H3</button>
                <button type="button" onClick={() => wrap('**', '**')} title="Bold"><b>B</b></button>
                <button type="button" onClick={() => wrap('*', '*')} title="Italic"><i>I</i></button>
                <button type="button" onClick={() => wrap('\n- ', '\n', 'List item')} title="Bulleted list">• List</button>
                <button type="button" onClick={() => wrap('\n1. ', '\n', 'Step')} title="Numbered list">1. List</button>
                <button type="button" onClick={() => wrap('[', '](https://)', 'link text')} title="Link">Link</button>
                <button type="button" onClick={() => wrap('\n> ', '\n', 'Quote')} title="Quote">Quote</button>
                <label className="adm-toolbar-upload" title="Insert image">Image<input type="file" accept="image/*" onChange={insertImage} hidden /></label>
              </div>
              <textarea ref={textRef} className="adm-md" value={post.content_md} onChange={set('content_md')} placeholder={'Write your article here.\n\nUse ## for section headings, **bold**, - for lists.'} />
              <p className="adm-field-hint">Formatting uses Markdown. Use “Preview” to see exactly how it will look on the website.</p>
            </>
          ) : (
            <div className="adm-preview blog-content" dangerouslySetInnerHTML={{ __html: preview || '<p>Nothing to preview yet.</p>' }} />
          )}
        </div>

        <aside className="adm-editor-side">
          <div className="adm-card adm-form">
            <h2 className="adm-subtitle">Details</h2>
            <Field label="Category">
              <input list="adm-categories" value={post.category} onChange={set('category')} placeholder="e.g. Home Loans" />
              <datalist id="adm-categories">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Tags" hint="Comma-separated"><input value={post.tags} onChange={set('tags')} placeholder="home loan, EMI" /></Field>
            <Field label="Cover image">
              {post.cover_image && <img src={post.cover_image} alt="" className="adm-cover-preview" />}
              <div className="adm-actions">
                <label className="adm-btn adm-btn-ghost">{post.cover_image ? 'Replace' : 'Upload'}<input type="file" accept="image/*" onChange={uploadCover} hidden /></label>
                {post.cover_image && <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setPost({ ...post, cover_image: '' })}>Remove</button>}
              </div>
            </Field>
            <Field label="Publish date" hint="Leave empty to publish now. A future date schedules the article."><input type="datetime-local" value={post.published_at} onChange={set('published_at')} /></Field>
            <Field label="Summary (excerpt)" hint="Shown on the blog list. Leave empty to use the first lines."><textarea rows={3} maxLength={400} value={post.excerpt} onChange={set('excerpt')} /></Field>
          </div>

          <div className="adm-card adm-form">
            <h2 className="adm-subtitle">Search engine (SEO)</h2>
            <Field label="URL slug" hint={`parkersconsultings.com/blog/${post.slug || '…'}`}><input value={post.slug} onChange={set('slug')} placeholder="auto-generated from title" /></Field>
            <Field label={`SEO title (${post.seo_title.length}/60)`} hint="Shown as the Google headline. Aim for 50–60 characters."><input maxLength={200} value={post.seo_title} onChange={set('seo_title')} placeholder={post.title} /></Field>
            <Field label={`Meta description (${post.seo_description.length}/160)`} hint="Shown under the headline in Google. Aim for 140–160 characters."><textarea rows={3} maxLength={320} value={post.seo_description} onChange={set('seo_description')} /></Field>
            <div className="adm-serp">
              <span className="adm-serp-url">parkersconsultings.com › blog › {post.slug || 'your-article'}</span>
              <span className="adm-serp-title">{post.seo_title || post.title || 'Your article title'}</span>
              <span className="adm-serp-desc">{post.seo_description || post.excerpt || 'Your meta description will appear here.'}</span>
            </div>
          </div>
          {id && user?.role === 'admin' && <button type="button" className="adm-btn adm-btn-danger adm-btn-block" onClick={remove}><AdminIcon name="trash" /> Delete article</button>}
        </aside>
      </div>
    </div>
  )
}
