// Spiral Flux renderer: certificate cards orbit a centre emblem on a 3D helix.
// Plain Canvas 2D, drawn at the device pixel ratio (max 2) so it stays sharp on HD screens.

export const DEFAULTS = {
  centerSize: 200,
  radius: 340,
  turnPitch: 240,
  edgeSmear: 0,
  edgeFlare: 0,
  autoSpeed: 0.0015,
}

const TAU = Math.PI * 2
const PER_TURN = 8
const STEP = TAU / PER_TURN
const ASPECT = 1.67
const FOCAL = 1100
const TILT = 0.26
const DESIGN_W = 640
const DESIGN_H = Math.round(DESIGN_W / ASPECT)
const TEX_SCALE = 1.2
const FONT = "'Plus Jakarta Sans', system-ui, sans-serif"
const SERIF = 'Newsreader, Georgia, serif'
const MONO = "'JetBrains Mono', ui-monospace, monospace"
const ACCENT_RGB = '143, 212, 168'
const CARD_BG = '#16231f'
const LINE = 'rgba(246, 243, 236, 0.16)'
const TEXT = '#f6f3ec'
const MUTED = '#a9b3ad'
const ACCENT = '#8fd4a8'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function roundRect(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

function wrapLines(g, text, maxWidth, maxLines) {
  const lines = []
  let line = ''
  for (const word of text.split(' ')) {
    const test = line ? line + ' ' + word : word
    if (!line || g.measureText(test).width <= maxWidth) line = test
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  let last = kept[maxLines - 1]
  while (last.length > 1 && g.measureText(last + '…').width > maxWidth) last = last.slice(0, -1)
  kept[maxLines - 1] = last.trimEnd() + '…'
  return kept
}

// One card face, drawn once into an offscreen canvas and reused every frame.
function makeCardTexture(item) {
  const c = document.createElement('canvas')
  c.width = Math.round(DESIGN_W * TEX_SCALE)
  c.height = Math.round(DESIGN_H * TEX_SCALE)
  const g = c.getContext('2d')
  g.scale(TEX_SCALE, TEX_SCALE)
  const W = DESIGN_W
  const H = DESIGN_H

  roundRect(g, 1.5, 1.5, W - 3, H - 3, 14)
  g.fillStyle = CARD_BG
  g.fill()
  g.lineWidth = 2
  g.strokeStyle = LINE
  g.stroke()

  g.textBaseline = 'alphabetic'
  g.font = '500 20px ' + MONO
  g.fillStyle = MUTED
  g.fillText(item.chip.toUpperCase(), 48, 70)
  if (item.code) {
    g.textAlign = 'right'
    g.fillStyle = ACCENT
    g.font = '500 20px ' + MONO
    g.fillText(item.code, W - 48, 70)
    g.textAlign = 'left'
  }

  g.font = '500 44px ' + SERIF
  g.fillStyle = TEXT
  wrapLines(g, item.title, W - 96, 3).forEach((text, i) => g.fillText(text, 48, 156 + i * 54))

  g.fillStyle = LINE
  g.fillRect(48, H - 88, W - 96, 2)
  g.font = '500 18px ' + MONO
  g.fillStyle = MUTED
  g.fillText('SERVICENOW', 48, H - 46)
  return c
}

// The centre piece: a simple outlined circle with initials, or a round portrait when one is supplied.
function makeEmblem(size, dpr, photo, initials, subtitle) {
  const pad = 8
  const full = size + pad * 2
  const c = document.createElement('canvas')
  c.width = c.height = Math.ceil(full * dpr)
  const g = c.getContext('2d')
  g.scale(dpr, dpr)
  const m = full / 2
  const r = size / 2

  g.beginPath()
  g.arc(m, m, r, 0, TAU)
  g.fillStyle = CARD_BG
  g.fill()
  g.lineWidth = 2
  g.strokeStyle = ACCENT
  g.stroke()

  if (photo) {
    const inner = r - 6
    g.save()
    g.beginPath()
    g.arc(m, m, inner, 0, TAU)
    g.clip()
    const d = inner * 2
    const k = Math.max(d / photo.naturalWidth, d / photo.naturalHeight)
    const pw = photo.naturalWidth * k
    const ph = photo.naturalHeight * k
    g.drawImage(photo, m - pw / 2, m - ph / 2, pw, ph)
    g.restore()
  } else {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = TEXT
    g.font = '500 ' + Math.round(size * 0.3) + 'px ' + SERIF
    g.fillText(initials, m, m - size * 0.04)
    if (subtitle) {
      g.fillStyle = MUTED
      g.font = '500 ' + Math.max(10, Math.round(size * 0.065)) + 'px ' + FONT
      g.fillText(subtitle, m, m + size * 0.2)
    }
  }
  return { canvas: c, full, size, dpr, photo }
}

export class SpiralFlux {
  constructor(canvas, { items, initials = '', subtitle = '', reducedMotion = false, onIndexChange, onSelect }) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.items = items
    this.textures = items.map(makeCardTexture)
    this.settings = { ...DEFAULTS }
    this.initials = initials
    this.subtitle = subtitle
    this.reducedMotion = reducedMotion
    this.onIndexChange = onIndexChange
    this.onSelect = onSelect
    this.angle = 0
    this.lastAngle = 0
    this.spin = 0
    this.velocity = 0
    this.target = null
    this.autoDir = 1
    this.idleUntil = 0
    this.dragging = false
    this.moved = 0
    this.lastX = 0
    this.index = 0
    this.hits = []
    this.photo = null
    this.emblem = null
    this.running = false
    this.raf = 0
    this.stars = Array.from({ length: 150 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.2 + Math.random() * 0.8,
      p: Math.random() * TAU,
    }))
    this.frame = this.frame.bind(this)
    this.onDown = this.onDown.bind(this)
    this.onMove = this.onMove.bind(this)
    this.onUp = this.onUp.bind(this)
    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointermove', this.onMove)
    canvas.addEventListener('pointerup', this.onUp)
    canvas.addEventListener('pointercancel', this.onUp)
    this.resize()
  }

  get maxAngle() {
    return Math.max(0, this.items.length - 1) * STEP
  }

  setSettings(partial) {
    Object.assign(this.settings, partial)
    this.emblem = null
    if (!this.running) this.draw(performance.now())
  }

  setReducedMotion(value) {
    this.reducedMotion = value
    if (value) this.snap()
  }

  // Redraw card faces, e.g. once web fonts have finished loading.
  refreshTextures() {
    this.textures = this.items.map(makeCardTexture)
    this.emblem = null
    if (!this.running) this.draw(performance.now())
  }

  loadPhoto(src) {
    if (!src) return
    const img = new Image()
    img.onload = () => {
      this.photo = img
      this.emblem = null
      if (!this.running) this.draw(performance.now())
    }
    img.src = src
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect()
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.w = Math.max(1, rect.width)
    this.h = Math.max(1, rect.height)
    this.canvas.width = Math.round(this.w * this.dpr)
    this.canvas.height = Math.round(this.h * this.dpr)
    this.scale = clamp(Math.min(this.w / 1100, this.h / 820), 0.42, 1)
    this.emblem = null
    if (!this.running) this.draw(performance.now())
  }

  start() {
    if (this.running) return
    this.running = true
    this.raf = requestAnimationFrame(this.frame)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  destroy() {
    this.stop()
    const c = this.canvas
    c.removeEventListener('pointerdown', this.onDown)
    c.removeEventListener('pointermove', this.onMove)
    c.removeEventListener('pointerup', this.onUp)
    c.removeEventListener('pointercancel', this.onUp)
  }

  // ---- navigation ----
  pause() {
    this.idleUntil = performance.now() + 5000
  }

  snap() {
    this.velocity = 0
    this.target = clamp(Math.round(this.angle / STEP), 0, this.items.length - 1) * STEP
  }

  goTo(i) {
    this.pause()
    this.velocity = 0
    this.target = clamp(i, 0, this.items.length - 1) * STEP
  }

  next() {
    const base = this.target !== null ? Math.round(this.target / STEP) : this.index
    this.goTo(base + 1)
  }

  prev() {
    const base = this.target !== null ? Math.round(this.target / STEP) : this.index
    this.goTo(base - 1)
  }

  // ---- pointer input ----
  onDown(e) {
    if (e.button !== 0) return
    this.dragging = true
    this.moved = 0
    this.lastX = e.clientX
    this.velocity = 0
    this.target = null
    this.pause()
    this.canvas.setPointerCapture?.(e.pointerId)
  }

  onMove(e) {
    if (!this.dragging) return
    const dx = e.clientX - this.lastX
    this.lastX = e.clientX
    this.moved += Math.abs(dx)
    const d = (-dx * 0.0055) / this.scale
    this.angle += d
    this.velocity = this.velocity * 0.5 + d * 0.5
  }

  onUp(e) {
    if (!this.dragging) return
    this.dragging = false
    this.pause()
    if (this.moved < 6) {
      const hit = this.hitTest(e)
      if (hit === null) this.snap()
      else if (hit === this.index) this.onSelect?.(hit)
      else this.goTo(hit)
      return
    }
    if (this.reducedMotion || Math.abs(this.velocity) < 0.0004) this.snap()
  }

  hitTest(e) {
    const rect = this.canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    for (let k = this.hits.length - 1; k >= 0; k--) {
      const h = this.hits[k]
      if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) return h.i
    }
    return null
  }

  // ---- animation ----
  frame(now) {
    if (!this.running) return
    this.update(now)
    this.draw(now)
    this.raf = requestAnimationFrame(this.frame)
  }

  update(now) {
    const max = this.maxAngle
    if (!this.dragging) {
      if (this.target !== null) {
        const d = this.target - this.angle
        if (this.reducedMotion || Math.abs(d) < 0.0005) {
          this.angle = this.target
          this.target = null
        } else {
          this.angle += d * 0.12
        }
      } else if (!this.reducedMotion && Math.abs(this.velocity) > 0.0004) {
        this.angle += this.velocity
        this.velocity *= 0.94
        if (Math.abs(this.velocity) <= 0.0004) this.snap()
      } else if (!this.reducedMotion && now > this.idleUntil && this.settings.autoSpeed > 0) {
        this.angle += this.settings.autoSpeed * this.autoDir
        if (this.angle >= max) {
          this.angle = max
          this.autoDir = -1
        } else if (this.angle <= 0) {
          this.angle = 0
          this.autoDir = 1
        }
      }
    }
    const lo = -STEP * 0.45
    const hi = max + STEP * 0.45
    if (this.angle < lo || this.angle > hi) {
      this.angle = clamp(this.angle, lo, hi)
      if (!this.dragging) this.snap()
    }
    this.spin = this.angle - this.lastAngle
    this.lastAngle = this.angle
    const index = clamp(Math.round(this.angle / STEP), 0, this.items.length - 1)
    if (index !== this.index) {
      this.index = index
      this.onIndexChange?.(index)
    }
  }

  draw(now) {
    const { ctx, w, h, dpr } = this
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const k = this.scale
    const R = this.settings.radius * k
    const pitch = this.settings.turnPitch * k
    const cardW = clamp(R * 0.6, 110, 240)
    const cardH = cardW / ASPECT
    const cx = w / 2
    const cy = h / 2 + 18 * k

    const list = []
    for (let i = 0; i < this.items.length; i++) {
      const phi = i * STEP - this.angle
      const turns = Math.abs(phi) / TAU
      const fade = turns < 0.8 ? 1 : Math.max(0, 1 - (turns - 0.8) / 0.55)
      if (fade <= 0.01) continue
      const z = Math.cos(phi) * R
      const p = FOCAL / (FOCAL - z)
      const y = (phi / TAU) * pitch
      list.push({ i, phi, z, p, fade, sx: cx + Math.sin(phi) * R * p, sy: cy + (y + z * TILT) * p })
    }
    list.sort((a, b) => a.z - b.z)

    this.hits = []
    let emblemDrawn = false
    for (const c of list) {
      if (!emblemDrawn && c.z >= 0) {
        this.drawEmblem(cx, cy, now)
        emblemDrawn = true
      }
      this.drawCard(c, cardW, cardH, R)
    }
    if (!emblemDrawn) this.drawEmblem(cx, cy, now)
  }

  drawStars(now) {
    const { ctx, w, h } = this
    ctx.fillStyle = '#ffffff'
    for (const s of this.stars) {
      const x = ((((s.x + this.angle * 0.02 * s.z) % 1) + 1) % 1) * w
      const twinkle = this.reducedMotion ? 0.5 : 0.35 + 0.35 * Math.sin(now * 0.001 * s.z + s.p)
      ctx.globalAlpha = twinkle * s.z * 0.8
      ctx.fillRect(x, s.y * h, s.z * 1.6, s.z * 1.6)
    }
    ctx.globalAlpha = 1
  }

  drawEmblem(cx, cy, now) {
    const size = this.settings.centerSize * this.scale
    const e = this.emblem
    if (!e || e.size !== size || e.dpr !== this.dpr || e.photo !== this.photo) {
      this.emblem = makeEmblem(size, this.dpr, this.photo, this.initials, this.subtitle)
    }
    const { canvas, full } = this.emblem
    const bob = 0
    this.ctx.drawImage(canvas, cx - full / 2, cy - full / 2 + bob, full, full)
  }

  drawCard(c, cardW, cardH, R) {
    const { ctx, settings: s } = this
    const tex = this.textures[c.i]
    const facing = Math.cos(c.phi)
    const side = Math.sin(c.phi)
    const edge = Math.abs(side)
    const w = cardW * c.p
    const h = cardH * c.p
    const squash = Math.max(0.16, Math.abs(facing))
    const depth = (c.z / R + 1) / 2
    const alpha = c.fade * (0.25 + 0.75 * depth)

    const paint = (dx, a, glow) => {
      ctx.save()
      ctx.globalAlpha = a
      if (glow) {
        ctx.shadowColor = glow
        ctx.shadowBlur = 40 * s.edgeFlare * c.p
      }
      ctx.translate(c.sx + dx, c.sy)
      ctx.scale(squash, 1)
      ctx.drawImage(tex, -w / 2, -h / 2, w, h)
      ctx.restore()
    }

    // Edge smear: ghost copies trailing toward the centre, stronger while spinning.
    if (!this.reducedMotion && s.edgeSmear > 0 && edge > 0.35) {
      const motion = clamp(Math.abs(this.spin) * 60, 0.25, 1)
      const off = s.edgeSmear * edge * edge * motion * c.p
      for (let g = 3; g >= 1; g--) paint(-Math.sign(side) * off * (g / 3), alpha * 0.16 * (4 - g) / 3)
    }

    // Edge flare: amber glow on cards turning past the sides of the cylinder.
    const flare = s.edgeFlare > 0 && edge > 0.5 ? 'rgba(' + ACCENT_RGB + ', ' + (s.edgeFlare * (edge - 0.5) * 2 * c.fade).toFixed(3) + ')' : null
    paint(0, alpha, flare)

    if (c.i === this.index && facing > 0.6) {
      ctx.save()
      ctx.globalAlpha = c.fade
      ctx.translate(c.sx, c.sy)
      ctx.scale(squash, 1)
      roundRect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 12 * c.p)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(' + ACCENT_RGB + ', 0.9)'
      ctx.stroke()
      ctx.restore()
    }

    if (facing > 0 && alpha > 0.35) {
      const half = (w * squash) / 2
      this.hits.push({ i: c.i, x0: c.sx - half, x1: c.sx + half, y0: c.sy - h / 2, y1: c.sy + h / 2 })
    }
  }
}
