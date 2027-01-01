import React, { useCallback, useEffect, useMemo, useState } from 'react'
import TunnelHero from './components/TunnelHero'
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

const TINT = '#2563eb'

export default function App() {
  const [tuneOpen, setTuneOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [theme, setTheme] = useState(() => (localStorage.getItem('kr_theme') === 'dark' ? 'dark' : 'light'))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('kr_theme', theme)
    const meta = document.querySelector('meta[name=theme-color]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#111113' : '#f8f8f6')
  }, [theme])

  const items = useMemo(
    () =>
      certificates.map((c, i) => {
        const cat = categoryOf(c.category)
        return Object.assign({}, c, {
          chip: cat.short,
          label: cat.label,
          tint: TINT,
          num: String(i + 1).padStart(2, '0') + ' / ' + String(certificates.length).padStart(2, '0'),
        })
      }),
    [],
  )

  const words = useMemo(
    () => ({
      tl: PROFILE.name,
      tr: 'SERVICENOW CERTIFICATIONS',
      br: 'DRAG OR SCROLL',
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
            aria-pressed={theme === 'dark'}
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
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
          {PROFILE.name + ', ' + PROFILE.role}
        </h1>
        <TunnelHero items={items} words={words} theme={theme} tuneOpen={tuneOpen} onSelect={select} />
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
