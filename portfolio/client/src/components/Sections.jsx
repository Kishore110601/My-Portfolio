import React from 'react'
import { motion } from 'framer-motion'
import { FiAward, FiExternalLink, FiGithub, FiLinkedin, FiMail } from 'react-icons/fi'
import { CATEGORIES, awards, certificates, certsIn } from '../data/certs'
import { PROFILE } from '../data/profile'

const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }

function Reveal({ children, className, delay = 0 }) {
  return (
    <motion.div
      className={className}
      variants={rise}
      initial='hidden'
      whileInView='show'
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.48, ease: [0.2, 0.8, 0.2, 1], delay }}
    >
      {children}
    </motion.div>
  )
}

export function About() {
  const mainline = certsIn('mainline')
  const cis = mainline.filter((c) => c.code.startsWith('CIS')).length
  const stats = [
    { value: certificates.length, label: 'ServiceNow certifications' },
    { value: mainline.length, label: 'Mainline (CSA, CAD, CIS)' },
    { value: certsIn('suite').length, label: 'Suite certifications' },
    { value: certsIn('micro').length, label: 'Micro-certifications' },
    { value: awards.length, label: 'Awards' },
  ]
  return (
    <section id='about' className='section' aria-labelledby='about-title'>
      <Reveal>
        <p className='eyebrow'>About</p>
        <h2 id='about-title'>
          {PROFILE.name} — {PROFILE.role}
        </h2>
        <p className='lead'>
          I design and build ServiceNow solutions across ITSM, CSM, CMDB, Hardware Asset Management and App Engine,
          backed by {certificates.length} ServiceNow certifications, including CSA, CAD and {cis} CIS credentials.
        </p>
      </Reveal>
      <div className='stats'>
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.08} className='stat glass'>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

export function Certifications() {
  return (
    <section id='certifications' className='section' aria-labelledby='certs-title'>
      <Reveal>
        <p className='eyebrow'>Credentials</p>
        <h2 id='certs-title'>ServiceNow Certifications</h2>
      </Reveal>
      {CATEGORIES.map((cat) => {
        const list = certsIn(cat.id)
        if (!list.length) return null
        return (
          <div key={cat.id} className='cert-group' style={{ '--chip': cat.color }}>
            <div className='group-head'>
              <h3>{cat.label}</h3>
              <span className='muted'>
                {cat.note} · {list.length}
              </span>
            </div>
            <ul className='cert-grid'>
              {list.map((c, i) => (
                <li key={c.id}>
                  <Reveal delay={Math.min(i, 8) * 0.06} className={`cert-tile glass`}>
                    <div className='tile-top'>
                      <span className='chip'>{cat.short}</span>
                      {c.code && <span className='code'>{c.code}</span>}
                    </div>
                    <h4>{c.title}</h4>
                    <a className='tile-link' href={c.url} target='_blank' rel='noreferrer'>
                      View certificate <FiExternalLink aria-hidden='true' />
                      <span className='sr-only'> for {c.title} (PDF, opens in a new tab)</span>
                    </a>
                  </Reveal>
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
      <Reveal>
        <p className='eyebrow'>Recognition</p>
        <h2 id='awards-title'>Awards</h2>
      </Reveal>
      <ul className='award-grid'>
        {awards.map((a, i) => (
          <li key={a.id}>
            <Reveal delay={i * 0.08} className='award glass'>
              <FiAward className='award-icon' aria-hidden='true' />
              <div>
                <h3>{a.title}</h3>
                {a.period && <p className='muted'>{a.period}</p>}
                <a className='tile-link' href={a.url} target='_blank' rel='noreferrer'>
                  View award <FiExternalLink aria-hidden='true' />
                  <span className='sr-only'> {a.title} (PDF, opens in a new tab)</span>
                </a>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Contact() {
  const links = [
    { href: `mailto:`, label: PROFILE.email, Icon: FiMail, external: false },
    { href: PROFILE.github, label: 'GitHub', Icon: FiGithub, external: true },
    { href: PROFILE.linkedin, label: 'LinkedIn', Icon: FiLinkedin, external: true },
  ]
  return (
    <section id='contact' className='section' aria-labelledby='contact-title'>
      <Reveal className='contact-card glass'>
        <div>
          <p className='eyebrow'>Contact</p>
          <h2 id='contact-title'>Let’s build on ServiceNow</h2>
          <p className='muted'>Open to ServiceNow development roles and projects.</p>
        </div>
        <div className='contact-links'>
          {links.map(({ href, label, Icon, external }) => (
            <a
              key={label}
              className='pill'
              href={href}
              {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              <Icon aria-hidden='true' /> {label}
            </a>
          ))}
        </div>
      </Reveal>
    </section>
  )
}

export function Footer() {
  return (
    <footer className='footer'>
      <p>
        © {new Date().getFullYear()} {PROFILE.name} · {PROFILE.role}
      </p>
    </footer>
  )
}
