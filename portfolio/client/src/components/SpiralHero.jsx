import React, { useEffect, useRef, useState } from 'react'
import { DEFAULTS, SpiralFlux } from '../lib/spiral'
import { PROFILE } from '../data/profile'

const SLIDERS = [
  { key: 'centerSize', label: 'Center Size', min: 130, max: 340, step: 1 },
  { key: 'radius', label: 'Cylinder Radius', min: 210, max: 500, step: 1 },
  { key: 'turnPitch', label: 'Turn Pitch', min: 120, max: 420, step: 1 },
  { key: 'edgeSmear', label: 'Edge Smear', min: 0, max: 60, step: 1 },
  { key: 'edgeFlare', label: 'Edge Flare', min: 0, max: 1, step: 0.05 },
  { key: 'autoSpeed', label: 'Auto Speed', min: 0, max: 0.01, step: 0.0005 },
]

const decimals = (step) => (String(step).split('.')[1] || '').length
const REDUCED = '(prefers-reduced-motion: reduce)'
const CANVAS_FONTS = ['500 44px Newsreader', "500 20px 'JetBrains Mono'", "500 20px 'Plus Jakarta Sans'"]

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches)
  useEffect(() => {
    const mq = window.matchMedia(REDUCED)
    const update = () => setReduced(mq.matches)
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return reduced
}

export default function SpiralHero({ items, tuneOpen, onSelect }) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const selectRef = useRef(onSelect)
  const reduced = useReducedMotion()
  const reducedRef = useRef(reduced)
  const [index, setIndex] = useState(0)
  const [settings, setSettings] = useState(DEFAULTS)
  selectRef.current = onSelect
  reducedRef.current = reduced

  useEffect(() => {
    const canvas = canvasRef.current
    const engine = new SpiralFlux(canvas, {
      items,
      initials: PROFILE.initials,
      subtitle: PROFILE.role,
      reducedMotion: reducedRef.current,
      onIndexChange: setIndex,
      onSelect: (i) => selectRef.current(i),
    })
    engineRef.current = engine
    engine.loadPhoto(PROFILE.portrait)

    // Canvas text can't swap fonts by itself, so redraw the cards once the web fonts are ready.
    let alive = true
    if (document.fonts?.load) {
      Promise.all(CANVAS_FONTS.map((f) => document.fonts.load(f)))
        .then(() => alive && engine.refreshTextures())
        .catch(() => {})
    }

    // Only animate while the hero is on screen and the tab is visible.
    let visible = true
    const sync = () => (visible && !document.hidden ? engine.start() : engine.stop())
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    const ro = new ResizeObserver(() => engine.resize())
    io.observe(canvas)
    ro.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', sync)
      alive = false
      engine.destroy()
      engineRef.current = null
    }
  }, [items])

  useEffect(() => {
    engineRef.current?.setReducedMotion(reduced)
  }, [reduced])

  useEffect(() => {
    engineRef.current?.setSettings(settings)
  }, [settings])

  const engine = () => engineRef.current
  const update = (key, value) => setSettings((prev) => ({ ...prev, [key]: value }))
  const paused = settings.autoSpeed === 0

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      engine()?.next()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      engine()?.prev()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      onSelect(index)
    }
  }

  const current = items[index]

  return (
    <section className='hero' aria-label='Certification spiral'>
      <canvas
        ref={canvasRef}
        className='hero-canvas'
        tabIndex={0}
        aria-roledescription='carousel'
        aria-label='3D spiral of ServiceNow certifications. Use the left and right arrow keys to orbit and Enter to open the front card.'
        onKeyDown={onKeyDown}
      />

      {current && (
        <div className='hero-caption'>
          <span className='chip'>{current.chip}</span>
          <strong>{current.title}</strong>
        </div>
      )}

      <div className='orbit-nav' role='group' aria-label='Orbit controls'>
        <button type='button' className='pill' onClick={() => engine()?.prev()} disabled={index === 0}>
          ← Prev
        </button>
        <span className='counter'>
          {index + 1} / {items.length}
        </span>
        <button type='button' className='pill' onClick={() => onSelect(index)}>
          Open
        </button>
        <button
          type='button'
          className='pill'
          aria-pressed={paused}
          onClick={() => update('autoSpeed', paused ? DEFAULTS.autoSpeed : 0)}
        >
          {paused ? 'Play' : 'Pause'}
        </button>
        <button
          type='button'
          className='pill'
          onClick={() => engine()?.next()}
          disabled={index === items.length - 1}
        >
          Next →
        </button>
      </div>

      <a className='scroll-hint' href='#about'>
        Scroll ↓
      </a>

      {tuneOpen && (
        <div className='tune' id='tune-panel' role='group' aria-label='Spiral settings'>
          {SLIDERS.map((s) => (
            <label key={s.key} className='tune-row'>
              <span className='tune-label'>
                <span>{s.label}</span>
                <output>{Number(settings[s.key]).toFixed(decimals(s.step))}</output>
              </span>
              <input
                type='range'
                min={s.min}
                max={s.max}
                step={s.step}
                value={settings[s.key]}
                onChange={(e) => update(s.key, Number(e.target.value))}
              />
            </label>
          ))}
          <button type='button' className='pill' onClick={() => setSettings(DEFAULTS)}>
            Reset
          </button>
        </div>
      )}
    </section>
  )
}
