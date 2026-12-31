import React, { useCallback, useMemo, useState } from 'react'
import SpiralHero from './components/SpiralHero'
import CertDialog from './components/CertDialog'
import { About, Awards, Certifications, Contact, Footer } from './components/Sections'
import { categoryOf, certificates } from './data/certs'
import { PROFILE } from './data/profile'

const LINKS = [
  { href: '#about', label: 'About' },
  { href: '#certifications', label: 'Certifications' },
  { href: '#awards', label: 'Awards' },
  { href: '#contact', label: 'Contact' },
]

export default function App() {
  const [tuneOpen, setTuneOpen] = useState(false)
  const [selected, setSelected] = useState(null)

  const items = useMemo(
    () =>
      certificates.map((c) => {
        const cat = categoryOf(c.category)
        return { ...c, chip: cat.short, label: cat.label }
      }),
    [],
  )

  const select = useCallback((i) => setSelected(items[i] || null), [items])
  const close = useCallback(() => setSelected(null), [])

  return (
    <>
      <a href='#main' className='skip-link'>
        Skip to content
      </a>
      <header className='site-header'>
        <div className='brand'>
          <p className='title'>{PROFILE.name}</p>
          <p className='subtitle'>{PROFILE.role}</p>
        </div>
        <nav className='toolbar' aria-label='Sections'>
          {LINKS.map((l) => (
            <a key={l.href} className='pill' href={l.href}>
              {l.label}
            </a>
          ))}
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
        <h1 className='sr-only'>
          {PROFILE.name}, {PROFILE.role}
        </h1>
        <SpiralHero items={items} tuneOpen={tuneOpen} onSelect={select} />
        <About />
        <Certifications />
        <Awards />
        <Contact />
      </main>
      <Footer />

      <CertDialog cert={selected} onClose={close} />
    </>
  )
}
