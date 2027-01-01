// Tunnel Fold Slider: cards ride a closed ellipse seen from inside the tunnel.
// Ported to plain Canvas 2D: each card is drawn as 20 vertical slices so it can
// bend around the ellipse, fold about its leading edge and smear on the way out.

export const DEFAULTS = {
  spacing: 0.94,
  fold: 0.75,
  stretch: 1.05,
  fringe: 0.78,
  haze: 0.7,
  speed: 1,
}

const TAU = Math.PI * 2
const SLICES = 20
const RX = 5.2
const RZ = 5.4
const Z_CENTER = 2
const HALF_W = 0.54
const HALF_H = 0.62
const CULL = 1.38
const CRUISE = 0.24
const TEX_W = 420
const TEX_H = 482
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif"
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
// Card colours come from the same CSS variables the rest of the site uses,
// so the tunnel follows the light and dark themes.
function readPalette() {
  const cs = getComputedStyle(document.documentElement)
  const v = (name, fallback) => (cs.getPropertyValue(name) || '').trim() || fallback
  return {
    surface: v('--surface', '#ffffff'),
    line: v('--border', '#e5e5e0'),
    grid: v('--grid', '#eeeee9'),
    text: v('--text', '#18181b'),
    muted: v('--muted', '#71717a'),
    accent: v('--accent', '#2563eb'),
  }
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function wrapLines(g, text, maxWidth, maxLines) {
  const lines = []
  let line = ''
  const words = text.split(' ')
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i]
    if (!line || g.measureText(test).width <= maxWidth) line = test
    else {
      lines.push(line)
      line = words[i]
    }
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  let last = kept[maxLines - 1]
  while (last.length > 1 && g.measureText(last + '...').width > maxWidth) last = last.slice(0, -1)
  kept[maxLines - 1] = last + '...'
  return kept
}

// One certificate card, drawn once into an offscreen canvas and reused each frame.
function makeCardTexture(item, p, img) {
  const c = document.createElement('canvas')
  c.width = TEX_W
  c.height = TEX_H
  const g = c.getContext('2d')

  g.fillStyle = p.surface
  g.fillRect(0, 0, TEX_W, TEX_H)

  if (img) {
    const bandTop = TEX_H - 120
    const k = Math.max(TEX_W / img.naturalWidth, bandTop / img.naturalHeight)
    const iw = img.naturalWidth * k
    const ih = img.naturalHeight * k
    g.save()
    g.beginPath()
    g.rect(0, 0, TEX_W, bandTop)
    g.clip()
    g.drawImage(img, (TEX_W - iw) / 2, (bandTop - ih) / 2, iw, ih)
    g.restore()
    g.fillStyle = p.surface
    g.fillRect(0, bandTop, TEX_W, 120)
    g.fillStyle = p.accent
    g.fillRect(0, bandTop, TEX_W, 3)
    g.textBaseline = 'alphabetic'
    g.font = '600 17px ' + MONO
    g.fillStyle = p.muted
    g.fillText(String(item.chip).toUpperCase(), 32, bandTop + 34)
    if (item.code) {
      g.textAlign = 'right'
      g.fillStyle = p.accent
      g.fillText(item.code, TEX_W - 32, bandTop + 34)
      g.textAlign = 'left'
    }
    g.font = '600 28px ' + FONT
    g.fillStyle = p.text
    const band = wrapLines(g, item.title, TEX_W - 64, 2)
    for (let i = 0; i < band.length; i++) g.fillText(band[i], 32, bandTop + 72 + i * 32)
    g.strokeStyle = p.line
    g.strokeRect(0.5, 0.5, TEX_W - 1, TEX_H - 1)
    return c
  }

  // faint chart-style gridlines, like the habit tracker panels
  g.strokeStyle = p.grid
  g.lineWidth = 1
  for (let y = 96; y < TEX_H - 60; y += 48) {
    g.beginPath()
    g.moveTo(0, y + 0.5)
    g.lineTo(TEX_W, y + 0.5)
    g.stroke()
  }

  g.fillStyle = p.accent
  g.fillRect(0, 0, TEX_W, 4)

  g.textBaseline = 'alphabetic'
  g.font = '600 17px ' + MONO
  g.fillStyle = p.muted
  g.fillText(String(item.chip).toUpperCase(), 32, 52)

  if (item.code) {
    g.textAlign = 'right'
    g.fillStyle = p.accent
    g.fillText(item.code, TEX_W - 32, 52)
    g.textAlign = 'left'
  }

  g.font = '600 34px ' + FONT
  g.fillStyle = p.text
  const lines = wrapLines(g, item.title, TEX_W - 64, 4)
  for (let i = 0; i < lines.length; i++) g.fillText(lines[i], 32, 150 + i * 42)

  g.strokeStyle = p.line
  g.beginPath()
  g.moveTo(32, TEX_H - 62.5)
  g.lineTo(TEX_W - 32, TEX_H - 62.5)
  g.stroke()

  g.font = '500 16px ' + MONO
  g.fillStyle = p.muted
  g.fillText('SERVICENOW', 32, TEX_H - 32)
  g.textAlign = 'right'
  g.fillStyle = p.text
  g.fillText(item.num, TEX_W - 32, TEX_H - 32)
  g.textAlign = 'left'

  g.strokeStyle = p.line
  g.strokeRect(0.5, 0.5, TEX_W - 1, TEX_H - 1)
  return c
}

export class TunnelFold {
  constructor(canvas, options) {
    const opts = options || {}
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.items = opts.items || []
    this.palette = readPalette()
    this.imgs = {}
    this.textures = this.items.map((it) => makeCardTexture(it, this.palette))
    this.settings = Object.assign({}, DEFAULTS)
    this.reducedMotion = !!opts.reducedMotion
    this.playing = !this.reducedMotion
    this.onIndexChange = opts.onIndexChange
    this.onSelect = opts.onSelect
    this.phase = 0
    this.momentum = 0
    this.fold = 0
    this.foldVel = 0
    this.index = 0
    this.hits = []
    this.dragging = false
    this.moved = 0
    this.lastX = 0
    this.last = 0
    this.running = false
    this.raf = 0
    this.frame = this.frame.bind(this)
    this.onDown = this.onDown.bind(this)
    this.onMove = this.onMove.bind(this)
    this.onUp = this.onUp.bind(this)
    this.onWheel = this.onWheel.bind(this)
    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointermove', this.onMove)
    canvas.addEventListener('pointerup', this.onUp)
    canvas.addEventListener('pointercancel', this.onUp)
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
    this.resize()
    this.loadImages()
  }

  get step() {
    return (TAU / Math.max(1, this.items.length)) * this.settings.spacing
  }

  setSettings(partial) {
    Object.assign(this.settings, partial)
    if (!this.running) this.draw()
  }

  setPlaying(value) {
    this.playing = !!value
  }

  setReducedMotion(value) {
    this.reducedMotion = !!value
    if (value) {
      this.momentum = 0
      this.playing = false
    }
  }

  refreshTextures() {
    this.palette = readPalette()
    this.textures = this.items.map((it, i) => makeCardTexture(it, this.palette, this.imgs[i]))
    if (!this.running) this.draw()
  }

  // Certificate images load in the background; each card is redrawn when its image arrives.
  loadImages() {
    this.items.forEach((item, i) => {
      if (!item.image) return
      const img = new Image()
      img.onload = () => {
        this.imgs[i] = img
        this.textures[i] = makeCardTexture(item, this.palette, img)
        if (!this.running) this.draw()
      }
      img.src = item.image
    })
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect()
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.w = Math.max(1, rect.width)
    this.h = Math.max(1, rect.height)
    this.canvas.width = Math.round(this.w * this.dpr)
    this.canvas.height = Math.round(this.h * this.dpr)
    if (!this.running) this.draw()
  }

  start() {
    if (this.running) return
    this.running = true
    this.last = performance.now()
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
    c.removeEventListener('wheel', this.onWheel)
  }

  nudge(amount) {
    if (this.reducedMotion) {
      this.phase += amount
      this.draw()
      return
    }
    this.momentum += amount
  }

  next() {
    this.nudge(-0.14)
  }

  prev() {
    this.nudge(0.14)
  }

  onDown(e) {
    if (e.button !== 0) return
    this.dragging = true
    this.moved = 0
    this.lastX = e.clientX
    if (this.canvas.setPointerCapture) this.canvas.setPointerCapture(e.pointerId)
  }

  onMove(e) {
    if (!this.dragging) return
    const dx = e.clientX - this.lastX
    this.lastX = e.clientX
    this.moved += Math.abs(dx)
    if (this.reducedMotion) this.phase += dx * 0.0032
    else this.momentum += dx * 0.0032
  }

  onUp(e) {
    if (!this.dragging) return
    this.dragging = false
    if (this.moved < 6) {
      const hit = this.hitTest(e)
      if (hit !== null && this.onSelect) this.onSelect(hit)
    }
  }

  onWheel(e) {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0
    if (!delta) return
    e.preventDefault()
    this.nudge(-delta * 0.00045)
  }

  hitTest(e) {
    const rect = this.canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    for (let k = this.hits.length - 1; k >= 0; k--) {
      const hit = this.hits[k]
      if (x >= hit.x0 && x <= hit.x1 && y >= hit.y0 && y <= hit.y1) return hit.i
    }
    return null
  }

  frame(now) {
    if (!this.running) return
    this.update(now)
    this.draw()
    this.raf = requestAnimationFrame(this.frame)
  }

  update(now) {
    const dt = Math.min(0.05, (now - this.last) * 0.001)
    this.last = now
    const cruise = this.playing && !this.reducedMotion ? CRUISE * this.settings.speed : 0
    this.phase += (cruise + this.momentum) * dt
    this.momentum *= Math.exp(-4.2 * dt)
    if (Math.abs(this.momentum) < 0.0001) this.momentum = 0

    // critically damped spring lays the cards flat again as the track settles
    const target = clamp(this.momentum * 2.6 * this.settings.fold, -1.1, 1.1)
    const stiffness = 120
    const damping = 2 * Math.sqrt(stiffness)
    this.foldVel += ((target - this.fold) * stiffness - this.foldVel * damping) * dt
    this.fold += this.foldVel * dt

    const n = this.items.length
    if (n) {
      let i = Math.round(-this.phase / this.step) % n
      if (i < 0) i += n
      if (i !== this.index) {
        this.index = i
        if (this.onIndexChange) this.onIndexChange(i)
      }
    }
  }

  project(x, y, z, focal) {
    const scale = focal / Math.max(0.45, z)
    return { sx: this.w * 0.5 + x * scale, sy: this.h * 0.5 + y * scale }
  }

  draw() {
    const ctx = this.ctx
    const w = this.w
    const h = this.h
    const s = this.settings
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const focal = Math.min(w, h) * 0.85
    const step = this.step
    const cards = []

    for (let i = 0; i < this.items.length; i++) {
      let rel = (this.phase + i * step) % TAU
      if (rel > Math.PI) rel -= TAU
      if (rel < -Math.PI) rel += TAU
      if (Math.abs(rel) > CULL) continue
      cards.push({
        i: i,
        rel: rel,
        z: Z_CENTER + RZ * Math.cos(rel),
        exit: smoothstep(0.45, 1.32, Math.abs(rel)),
        dir: rel >= 0 ? 1 : -1,
      })
    }
    cards.sort((a, b) => b.z - a.z)
    this.hits = []

    for (let c = 0; c < cards.length; c++) this.drawCard(cards[c], focal, s)
  }

  drawCard(card, focal, s) {
    const ctx = this.ctx
    const tex = this.textures[card.i]
    const item = this.items[card.i]
    const sliceW = tex.width / SLICES
    const pts = []

    for (let k = 0; k <= SLICES; k++) {
      const u = k / SLICES
      const theta = card.rel + (((u - 0.5) * 2) * HALF_W) / RX
      let px = RX * Math.sin(theta)
      let pz = Z_CENTER + RZ * Math.cos(theta)
      const hinge = card.dir >= 0 ? u : 1 - u
      pz -= hinge * Math.sin(this.fold) * 0.75
      px += card.dir * smoothstep(0.22, 1, hinge) * card.exit * s.stretch * 2.15
      const top = this.project(px, -HALF_H, pz, focal)
      const bot = this.project(px, HALF_H, pz, focal)
      pts.push({ x: top.sx, yTop: top.sy, yBot: bot.sy, u: u })
    }

    const first = pts[0]
    const last = pts[SLICES]
    const minX = Math.min(first.x, last.x)
    const maxX = Math.max(first.x, last.x)
    const minY = Math.min(first.yTop, last.yTop)
    const maxY = Math.max(first.yBot, last.yBot)

    // colour haze bleeding off the exiting flanks
    if (card.exit > 0.08 && s.haze > 0.02) {
      ctx.save()
      ctx.globalAlpha = Math.min(0.62, card.exit * s.haze * 0.6)
      const grad = ctx.createLinearGradient(card.dir > 0 ? minX : maxX, 0, card.dir > 0 ? maxX + 64 : minX - 64, 0)
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)')
      grad.addColorStop(0.55, item.tint)
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(minX - 44, minY - 16, maxX - minX + 88, maxY - minY + 32)
      ctx.restore()
    }

    for (let k = 0; k < SLICES; k++) {
      const a = pts[k]
      const b = pts[k + 1]
      const dx = b.x - a.x
      if (dx <= 0.1) continue
      const yTop = (a.yTop + b.yTop) * 0.5
      const yBot = (a.yBot + b.yBot) * 0.5
      const sliceH = yBot - yTop
      const outer = card.dir >= 0 ? a.u : 1 - a.u
      ctx.drawImage(tex, k * sliceW, 0, sliceW + 0.5, tex.height, a.x, yTop, dx + 0.6, sliceH)

      const shade = Math.min(0.18, Math.abs(card.rel) * 0.08 * (1 - outer))
      if (shade > 0.01) {
        ctx.fillStyle = 'rgba(0, 0, 0, ' + shade.toFixed(3) + ')'
        ctx.fillRect(a.x, yTop, dx + 0.6, sliceH)
      }

      // spectral fringe on the outer exiting edge
      if (card.exit > 0.15 && s.fringe > 0.02 && outer > 0.35) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.globalAlpha = Math.min(0.52, card.exit * s.fringe * (outer - 0.35) * 0.72)
        ctx.fillStyle = outer > 0.72 ? '#ff2d55' : '#00c7be'
        ctx.fillRect(a.x + card.dir * 3, yTop, dx + 1, sliceH)
        ctx.restore()
      }

      if (card.exit > 0.15 && s.haze > 0.02 && outer > 0.3) {
        ctx.save()
        ctx.globalAlpha = Math.min(0.65, card.exit * s.haze * outer * 0.68)
        ctx.fillStyle = item.tint
        ctx.fillRect(a.x, yTop, dx + 0.6, sliceH)
        ctx.restore()
      }
    }

    // crisp 1px card edges
    ctx.save()
    ctx.strokeStyle = this.palette.line
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(first.x, first.yTop)
    ctx.lineTo(first.x, first.yBot)
    ctx.moveTo(last.x, last.yTop)
    ctx.lineTo(last.x, last.yBot)
    ctx.stroke()
    ctx.restore()

    if (card.i === this.index) {
      ctx.save()
      ctx.strokeStyle = this.palette.accent
      ctx.lineWidth = 2
      ctx.strokeRect(minX - 2, minY - 2, maxX - minX + 4, maxY - minY + 4)
      ctx.restore()
    }

    if (card.exit < 0.9) this.hits.push({ i: card.i, x0: minX, x1: maxX, y0: minY, y1: maxY })
  }
}
