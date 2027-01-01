import React, { useEffect, useRef } from 'react'

// Accessible details dialog for one certificate: focus trap, Esc to close, focus returns afterwards.
export default function CertDialog({ cert, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!cert) return undefined
    const previous = document.activeElement
    const node = ref.current
    const focusables = () => node.querySelectorAll('a[href], button:not([disabled])')
    focusables()[0]?.focus()

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (!list.length) return
      const first = list[0]
      const last = list[list.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [cert, onClose])

  if (!cert) return null

  return (
    <div
      className='dialog-backdrop'
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div ref={ref} className='dialog' role='dialog' aria-modal='true' aria-labelledby='cert-dialog-title'>
        <span className='chip'>
          {cert.chip}
        </span>
        <h2 id='cert-dialog-title'>{cert.title}</h2>
        {cert.code && (
          <p className='muted'>
            Credential: <strong className='code'>{cert.code}</strong>
          </p>
        )}
        <p className='muted'>{cert.label} · ServiceNow</p>
        {cert.image && <img className='dialog-image' src={cert.image} alt={'Certificate for ' + cert.title} />}
        <div className='dialog-actions'>
          <a className='pill accent' href={cert.url} target='_blank' rel='noreferrer'>
            View certificate (PDF)
          </a>
          <button type='button' className='pill' onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
