// Card background presets for the Social & Resources section (brand palette only: navy, blue, gold).
export const RESOURCE_STYLES = {
  navy: { label: 'Navy', bg: 'linear-gradient(155deg, #0A2E63 0%, #031C45 60%, #02122C 100%)' },
  midnight: { label: 'Midnight', bg: 'linear-gradient(155deg, #0D2D68 0%, #072252 60%, #02122C 100%)' },
  royal: { label: 'Royal blue', bg: 'linear-gradient(155deg, #1764D2 0%, #0E489E 60%, #062254 100%)' },
  blue: { label: 'Blue', bg: 'linear-gradient(155deg, #1A56DB 0%, #0A2E63 60%, #031C45 100%)' },
  goldNavy: { label: 'Gold to navy', bg: 'linear-gradient(155deg, #C8A65A 0%, #8A6A2A 45%, #031C45 100%)' },
  gold: { label: 'Gold', bg: 'linear-gradient(155deg, #E2BF65 0%, #C8A65A 50%, #A68435 100%)' },
}

export const styleFromBackground = (bg = '') =>
  Object.entries(RESOURCE_STYLES).find(([, s]) => s.bg === bg)?.[0] || 'navy'

/** Extracts a YouTube video id (and optional start time) from a URL or a bare id. */
export function parseYouTube(input = '') {
  const value = String(input).trim()
  if (/^[\w-]{11}$/.test(value)) return { videoId: value, startAt: null }
  try {
    const url = new URL(value)
    let id = null
    if (url.hostname.includes('youtu.be')) id = url.pathname.slice(1, 12)
    else if (url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/embed/') || url.pathname.startsWith('/live/')) id = url.pathname.split('/')[2]
    else id = url.searchParams.get('v')
    if (!id || !/^[\w-]{11}$/.test(id)) return null
    const t = url.searchParams.get('t') || url.searchParams.get('start')
    let startAt = null
    if (t) {
      const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t)
      if (m) startAt = (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0) || null
    }
    return { videoId: id, startAt }
  } catch {
    return null
  }
}

// Card "style" value meaning: show the YouTube video's own thumbnail instead of a colour
export const THUMBNAIL_STYLE = 'thumbnail'

/** YouTube video id for a card: its video, or a YouTube video link in its URL. */
export function cardVideoId({ videoId, video_id: vid, url } = {}) {
  const id = videoId || vid
  if (id) return id
  if (url && /youtu\.?be/.test(url)) return parseYouTube(url)?.videoId || null
  return null
}

/** YouTube thumbnail URLs: high-res first, standard fallback (always exists). */
export const youtubeThumb = (id) => ({
  hi: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
  lo: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
})
