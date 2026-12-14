// India presence map (interactive SVG: shaded states, HQ arcs, city pins) with its legend.
// Loaded on its own, after the first paint, so its map data is not part of the main download.
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useInView } from 'react-intersection-observer'
import { INDIA_VIEWBOX, indiaStates, presenceCities, presenceStates, project } from '../indiaMap.js'

const mapEase = [0.22, 1, 0.36, 1]
const presentStates = new Set(presenceStates)
const chipWidth = (text) => text.length * 6.3 + 14

function IndiaMap() {
  const { ref, inView } = useInView({ triggerOnce: true, rootMargin: '0px 0px -120px 0px' })
  const [hover, setHover] = useState(null)
  const hq = presenceCities.find((c) => c.hq) || presenceCities[0]
  const hqPt = project(hq.lat, hq.lon)
  const hoveredState = indiaStates.find((s) => s.name === hover)

  return (
    <svg
      ref={ref}
      viewBox={INDIA_VIEWBOX}
      role="img"
      aria-label={`Map of India showing Parker's presence in ${presenceStates.length} states, including ${presenceCities.map((c) => c.name).join(', ')}`}
      className="india-svg-map"
    >
      <defs>
        <radialGradient id="pin-glow">
          <stop offset="0" stopColor="#2f6fed" stopOpacity=".55" />
          <stop offset="1" stopColor="#2f6fed" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="state-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--map-on-a)" />
          <stop offset="1" stopColor="var(--map-on-b)" />
        </linearGradient>
      </defs>

      <g strokeLinejoin="round">
        {indiaStates.map((s, i) => (
          <motion.path
            key={s.id}
            d={s.path}
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : undefined}
            transition={{ duration: 0.6, delay: (i % 12) * 0.03 }}
            className={presentStates.has(s.id) ? 'map-state map-state-on' : 'map-state'}
            strokeWidth={0.8}
            onMouseEnter={() => setHover(s.name)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </g>

      <g fill="none" stroke="#6fa3ff" strokeWidth={0.9} strokeLinecap="round" style={{ pointerEvents: 'none' }}>
        {presenceCities.filter((c) => c !== hq).map((c, i) => {
          const p = project(c.lat, c.lon)
          const dist = Math.hypot(p.x - hqPt.x, p.y - hqPt.y)
          const d = `M${hqPt.x} ${hqPt.y} Q${(hqPt.x + p.x) / 2} ${(hqPt.y + p.y) / 2 - dist * 0.25} ${p.x} ${p.y}`
          return (
            <motion.path
              key={c.name}
              d={d}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={inView ? { pathLength: 1, opacity: 0.55 } : undefined}
              transition={{ duration: 1.4, ease: mapEase, delay: 0.5 + i * 0.05 }}
            />
          )
        })}
      </g>

      <text x={18} y={676} fontSize={15} fontWeight={700} className="map-hover-label" style={{ opacity: hover ? 1 : 0 }}>
        {hover || ''}
        {hoveredState && presentStates.has(hoveredState.id) ? " · Parker's presence" : ''}
      </text>

      {presenceCities.map((c, i) => <MapPin key={c.name} c={c} index={i} show={inView} />)}
    </svg>
  )
}

function MapPin({ c, index, show }) {
  const { x, y } = project(c.lat, c.lon)
  const text = c.hq ? `${c.name} · HQ` : c.name
  const w = chipWidth(text)
  const h = 18
  const gap = c.hq ? 9 : 7
  const side = c.side || 'r'
  const cx = side === 'l' ? x - gap - w : side === 'r' ? x + gap : x - w / 2
  const cy = side === 'b' ? y + gap + 2 : side === 't' ? y - gap - 2 - h : y - h / 2
  const chipClass = c.hq ? 'map-chip' : c.label ? 'map-chip map-chip-label' : 'map-chip map-chip-hover'

  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.4 }}
      animate={show ? { opacity: 1, scale: 1 } : undefined}
      transition={{ duration: 0.5, ease: mapEase, delay: c.hq ? 0.3 : 0.9 + index * 0.04 }}
      style={{ transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' }}
      className="map-pin"
    >
      <circle cx={x} cy={y} r={10} fill="transparent" />
      <circle cx={x} cy={y} r={c.hq ? 16 : 9} fill="url(#pin-glow)" />
      {c.hq && <circle cx={x} cy={y} r={6} className="map-ping" fill="none" stroke="#6fa3ff" strokeWidth={1.5} />}
      <circle cx={x} cy={y} r={c.hq ? 5.5 : 3.4} className="map-pin-dot" stroke="#fff" strokeWidth={c.hq ? 2 : 1.4} />
      <g className={chipClass}>
        <rect x={cx} y={cy} width={w} height={h} rx={4} className={c.hq ? 'map-chip-bg-hq' : 'map-chip-bg'} />
        <text x={cx + w / 2} y={cy + h / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} className={c.hq ? 'map-chip-text-hq' : 'map-chip-text'}>
          {text}
        </text>
      </g>
    </motion.g>
  )
}

export default function IndiaMapCard() {
  return (
    <>
      <IndiaMap />
      <div className="map-legend-row">
        <span><i className="lg-state"></i> {presenceStates.length} states with presence</span>
        <span><i className="lg-city"></i> Branch city</span>
        <span><i className="lg-hq"></i> Indore HQ</span>
      </div>
    </>
  )
}
