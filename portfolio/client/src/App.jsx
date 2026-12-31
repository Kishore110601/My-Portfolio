import React, { useCallback, useMemo, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import SpiralHero from './components/SpiralHero'
import CertDialog from './components/CertDialog'
import { About, Awards, Certifications, Contact, Footer } from './components/Sections'
import { categoryOf, certificates } from './data/certs'
import { PROFILE } from './data/profile'

export default function App() {
  const [tuneOpen, setTuneOpen] = useState(false)
  const [selected, setSelected] = useState(null)

  const items = useMemo(
    () =>
      certificates.map((c) => {
        const cat = categoryOf(c.category)
        return { ...c, chip: cat.short, color: cat.color, label: cat.label }
      }),
    [],
  )

  const select = useCallback((i) => setSelected(items[i] || null), [items])
  const close = useCallback(() => setSelected(null), [])

  return (
    <MotionConfig reducedMotion='user'>
      <a href='#main' className='skip-link'>
        Skip to content
      </a>
      <header className='site-header'>
        <div className='brand'>
          <h1 className='title'>{PROFILE.name}</h1>
          <p className='subtitle'>{PROFILE.role} · Drag or use arrow keys to orbit</p>
        </div>
        <nav className='toolbar' aria-label='Sections'>
          <a className='pill' href='#certifications'>
            Certifications
          </a>
          <a className='pill' href='#awards'>
            Awards
          </a>
          <a className='pill' href='#contact'>
            Contact
          </a>
          <button
            type='button'
            className='pill'
            aria-expanded={tuneOpen}
            aria-controls='tune-panel'
            onClick={() => setTuneOpen((v) => !v)}
          >
            Tune
          </button>
        </nav>
      </header>

      <main id='main'>
        <SpiralHero items={items} tuneOpen={tuneOpen} onSelect={select} />
        <About />
        <Certifications />
        <Awards />
        <Contact />
      </main>
      <Footer />

      <CertDialog cert={selected} onClose={close} />
    </MotionConfig>
  )
}
