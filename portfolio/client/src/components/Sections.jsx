import React from 'react'
import { CATEGORIES, awards, certificates, certsIn } from '../data/certs'
import { PROFILE } from '../data/profile'

const pad2 = (n) => String(n).padStart(2, '0')
const joinList = (items) =>
  items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]
const NEW_TAB = <span className='sr-only'>, PDF, opens in a new tab</span>

export function About() {
  const mainline = certsIn('mainline')
  const cis = mainline.filter((c) => c.code.startsWith('CIS'))
  const facts = [
    { term: 'Role', value: PROFILE.role },
    { term: 'Certifications', value: certificates.length + ' in total' },
    { term: 'Mainline', value: mainline.map((c) => c.code).join(' · ') },
    { term: 'Suite', value: certsIn('suite').length + ' professional' },
    { term: 'Micro', value: certsIn('micro').length + ' feature-level' },
    { term: 'Awards', value: String(awards.length) },
  ]
  return (
    <section id='about' className='section split' aria-labelledby='about-title'>
      <div>
        <h2 id='about-title'>About</h2>
        <div className='prose'>
          <p>
            I’m {PROFILE.name}, a {PROFILE.role}. I build and configure applications and workflows on the
            ServiceNow platform.
          </p>
          <p>
            My certifications cover the System Administrator and Application Developer tracks, plus {cis.length}{' '}
            implementation specialist exams: {joinList(cis.map((c) => c.title))}.
          </p>
        </div>
      </div>
      <aside className='note' aria-label='Key facts'>
        <dl className='facts'>
          {facts.map((f) => (
            <div key={f.term} className='fact'>
              <dt className='label'>{f.term}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </section>
  )
}

export function Certifications() {
  const groups = CATEGORIES.map((cat) => ({ ...cat, list: certsIn(cat.id) })).filter((g) => g.list.length)
  return (
    <section id='certifications' className='section with-rail' aria-labelledby='certs-title'>
      <div className='rail'>
        <h2 id='certs-title'>Certifications</h2>
        <nav aria-label='Certification groups'>
          <ul className='rail-links'>
            {groups.map((g) => (
              <li key={g.id}>
                <a href={'#group-' + g.id}>
                  <span>{g.label}</span>
                  <span className='num'>{pad2(g.list.length)}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className='rail-content'>
        {groups.map((g) => {
          const withCode = g.list.some((c) => c.code)
          return (
            <div key={g.id} id={'group-' + g.id} className='group'>
              <h3 className='label'>
                {g.label} <span className='num'>{pad2(g.list.length)}</span>
              </h3>
              <p className='group-note'>{g.note}</p>
              <ul className='rows'>
                {g.list.map((c) => (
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
      </div>
    </section>
  )
}

export function Awards() {
  return (
    <section id='awards' className='band' aria-labelledby='awards-title'>
      <div className='band-inner'>
        <h2 id='awards-title'>Awards</h2>
        <ol className='award-list'>
          {awards.map((a, i) => (
            <li key={a.id} className='award'>
              <span className='num'>{pad2(i + 1)}</span>
              <h3>{a.title}</h3>
              {a.period && <p className='label'>{a.period}</p>}
              <a className='link' href={a.url} target='_blank' rel='noreferrer'>
                View award
                {NEW_TAB}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Contact() {
  return (
    <section id='contact' className='section' aria-labelledby='contact-title'>
      <h2 id='contact-title'>Contact</h2>
      <p className='contact-line'>
        <a className='link' href={'mailto:' + PROFILE.email}>
          {PROFILE.email}
        </a>
      </p>
      <ul className='contact-links'>
        <li>
          <a className='link' href={PROFILE.github} target='_blank' rel='noreferrer'>
            GitHub
          </a>
        </li>
        <li>
          <a className='link' href={PROFILE.linkedin} target='_blank' rel='noreferrer'>
            LinkedIn
          </a>
        </li>
      </ul>
    </section>
  )
}

export function Footer() {
  return (
    <footer className='footer'>
      <p>
        © {new Date().getFullYear()} {PROFILE.name}
      </p>
      <a className='footer-top' href='#main'>
        Back to top ↑
      </a>
    </footer>
  )
}
