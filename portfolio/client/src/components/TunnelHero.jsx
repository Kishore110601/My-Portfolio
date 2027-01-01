import React, { useEffect, useRef, useState } from 'react'
import { DEFAULTS, TunnelFold } from '../lib/tunnel'

const SLIDERS = [
  { key: 'spacing', label: 'Card spacing', min: 0.65, max: 1.45, step: 0.01, unit: 'x' },
  { key: 'fold', label: 'Door fold', min: 0, max: 1.5, step: 0.01, unit: '' },
  { key: 'stretch', label: 'Exit stretch', min: 0, max: 1.5, step: 0.01, unit: '' },
  { key: 'fringe', label: 'Colour fringe', min: 0, max: 1.5, step: 0.01, unit: '' },
  { key: 'haze', label: 'Colour haze', min: 0, max: 1.5, step: 0.01, unit: '' },
  { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, unit: 'x' },
]

const REDUCED = '(prefers-reduced-motion: reduce)'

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

export default function TunnelHero({ items, words, theme, tuneOpen, onSelect }) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const selectRef = useRef(onSelect)
  const reduced = useReducedMotion()
  const reducedRef = useRef(reduced)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(!reduced)
  const [settings, setSettings] = useState(DEFAULTS)
  selectRef.current = onSelect
  reducedRef.current = reduced

  useEffect(() => {
    const canvas = canvasRef.current
    const engine = new TunnelFold(canvas, {
      items: items,
      reducedMotion: reducedRef.current,
      onIndexChange: setIndex,
      onSelect: (i) => selectRef.current(i),
    })
    engineRef.current = engine

    let alive = true
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (alive) engine.refreshTextures() }).catch(() => {})
    }

    let visible = true
    const sync = () => (visible && !document.hidden ? engine.start() : engine.stop())
    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting
      sync()
    })
    const ro = new ResizeObserver(() => engine.resize())
    io.observe(canvas)
    ro.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      alive = false
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', sync)
      engine.destroy()
      engineRef.current = null
    }
  }, [items])

  useEffect(() => {
    if (engineRef.current) engineRef.current.setReducedMotion(reduced)
    if (reduced) setPlaying(false)
  }, [reduced])

  useEffect(() => {
    if (engineRef.current) engineRef.current.setSettings(settings)
  }, [settings])

  useEffect(() => {
    if (engineRef.current) engineRef.current.setPlaying(playing)
  }, [playing])

  useEffect(() => {
    if (engineRef.current) engineRef.current.refreshTextures()
  }, [theme])

  const engine = () => engineRef.current
  const update = (key, value) => setSettings((prev) => Object.assign({}, prev, { [key]: value }))
  const decimals = (step) => (String(step).split('.')[1] || '').length

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      if (engine()) engine().next()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      if (engine()) engine().prev()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      onSelect(index)
    }
  }

  const current = items[index]
  const total = items.length

  return (
    <section className='hero' aria-label='Certification tunnel'>
      <canvas
        ref={canvasRef}
        className='hero-canvas'
        tabIndex={0}
        aria-roledescription='carousel'
        aria-label='Tunnel of ServiceNow certification cards. Drag, scroll sideways or use the left and right arrow keys; press Enter to open the highlighted card.'
        onKeyDown={onKeyDown}
      />

      <p className='corner-word cw-tl'>{words.tl}</p>
      <p className='corner-word cw-tr'>{words.tr}</p>
      <p className='corner-word cw-bl'>{'INDEX 01 \u2014 ' + String(total).padStart(2, '0')}</p>
      <p className='corner-word cw-br'>{words.br}</p>

      <ul className='sr-only'>
        {items.map((it, i) => (
          <li key={it.id}>{'Card ' + (i + 1) + ' of ' + total + ': ' + it.title}</li>
        ))}
      </ul>
      <p className='sr-only' aria-live='polite'>
        {current ? current.title + ', ' + current.label : ''}
      </p>

      {current && (
        <div className='hero-caption'>
          <span className='chip'>{current.chip}</span>
          <strong>{current.title}</strong>
        </div>
      )}

      <div className='orbit-nav' role='group' aria-label='Tunnel controls'>
        <button type='button' className='pill' onClick={() => engine() && engine().prev()}>
          {'\u2190 Prev'}
        </button>
        <span className='counter'>{index + 1 + ' / ' + total}</span>
        <button type='button' className='pill' onClick={() => onSelect(index)}>
          Open
        </button>
        <button type='button' className='pill' aria-pressed={!playing} onClick={() => setPlaying((v) => !v)}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type='button' className='pill' onClick={() => engine() && engine().next()}>
          {'Next \u2192'}
        </button>
      </div>

      <a className='scroll-hint' href='#about'>
        {'Scroll \u2193'}
      </a>

      {tuneOpen && (
        <div className='tune' id='tune-panel' role='group' aria-label='Tunnel settings'>
          {SLIDERS.map((s) => (
            <label key={s.key} className='tune-row'>
              <span className='tune-label'>
                <span>{s.label}</span>
                <output>{Number(settings[s.key]).toFixed(decimals(s.step)) + s.unit}</output>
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
            Reset all
          </button>
        </div>
      )}
    </section>
  )
}
