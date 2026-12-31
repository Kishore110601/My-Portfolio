import React from 'react'
import { CATEGORIES, awards, certificates, certsIn } from '../data/certs'
import { PROFILE } from '../data/profile'

const joinList = (items) =>
  items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]

const NEW_TAB = <span className='sr-only'>, PDF, opens in a new tab</span>

export function About() {
  const cis = certsIn('mainline').filter((c) => c.code.startsWith('CIS'))
  return (
    <section id='about' className='section' aria-labelledby='about-title'>
      <h2 id='about-title'>About</h2>
      <div className='prose'>
        <p>
          I’m {PROFILE.name}, a {PROFILE.role}. I build and configure applications and workflows on the ServiceNow
          platform.
        </p>
        <p>
          I hold {certificates.length} ServiceNow certifications: Certified System Administrator, Certified Application
          Developer, {cis.length} Certified Implementation Specialist exams ({joinList(cis.map((c) => c.title))}),
          {' '}{certsIn('suite').length} suite certifications and {certsIn('micro').length} micro-certifications.
        </p>
      </div>
    </section>
  )
}

export function Certifications() {
  return (
    <section id='certifications' className='section' aria-labelledby='certs-title'>
      <h2 id='certs-title'>Certifications</h2>
      {CATEGORIES.map((cat) => {
        const list = certsIn(cat.id)
        if (!list.length) return null
        const withCode = list.some((c) => c.code)
        return (
          <div key={cat.id} className='group'>
            <h3>
              {cat.label} <span className='count'>{list.length}</span>
            </h3>
            <ul className='rows'>
              {list.map((c) => (
                <li key={c.id}>
                  <a className={withCode ? 'row with-code' : 'row'} href={c.url} target='_blank' rel='noreferrer'>
                    {withCode && <span className='row-code'>{c.code}</span>}
                    <span className='row-title'>{c.title}</span>
                    <span className='row-action' aria-hidden='true'>
                      PDF ↗
                    </span>
                    {NEW_TAB}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

export function Awards() {
  return (
    <section id='awards' className='section' aria-labelledby='awards-title'>
      <h2 id='awards-title'>Awards</h2>
      <ul className='rows'>
        {awards.map((a) => (
          <li key={a.id}>
            <a className='row' href={a.url} target='_blank' rel='noreferrer'>
              <span className='row-title'>
                {a.title}
                {a.period && <span className='row-meta'>{a.period}</span>}
              </span>
              <span className='row-action' aria-hidden='true'>
                PDF ↗
              </span>
              {NEW_TAB}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Contact() {
  return (
    <section id='contact' className='section' aria-labelledby='contact-title'>
      <h2 id='contact-title'>Contact</h2>
      <p className='prose'>
        Email me at{' '}
        <a className='link' href={`mailto:`}>
          {PROFILE.email}
        </a>
        , or find me on{' '}
        <a className='link' href={PROFILE.github} target='_blank' rel='noreferrer'>
          GitHub
        </a>{' '}
        and{' '}
        <a className='link' href={PROFILE.linkedin} target='_blank' rel='noreferrer'>
          LinkedIn
        </a>
        .
      </p>
    </section>
  )
}

export function Footer() {
  return (
    <footer className='footer'>
      <p>
        © {new Date().getFullYear()} {PROFILE.name}
      </p>
    </footer>
  )
}
