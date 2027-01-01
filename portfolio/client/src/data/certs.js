// Certificates and awards, collected from src/assets at build time.
// To add a certificate, drop its PDF into the matching folder and rebuild.
const certFiles = import.meta.glob('../assets/certificates/**/*.pdf', { eager: true, query: '?url', import: 'default' })
const awardFiles = import.meta.glob('../assets/awards/*.pdf', { eager: true, query: '?url', import: 'default' })
const certImages = import.meta.glob('../assets/certificates/**/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' })
const awardImages = import.meta.glob('../assets/awards/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' })

export const CATEGORIES = [
  { id: 'mainline', label: 'Mainline certifications', short: 'Mainline', note: 'System Administrator, Application Developer and Implementation Specialist exams.' },
  { id: 'suite', label: 'Suite certifications', short: 'Suite', note: 'Professional certifications that span a whole product line.' },
  { id: 'micro', label: 'Micro-certifications', short: 'Micro', note: 'Short assessments on individual platform features.' },
]

const FOLDERS = {
  'mainline certificates': 'mainline',
  'suite certifications': 'suite',
  'micro certificates': 'micro',
}

// CSA and CAD lead the list; everything else is alphabetical within its group.
const PRIORITY = ['CSA', 'CAD']

// "Name (CODE)" or "Name (CODE (detail))" -> { title: 'Name', code: 'CODE' }
const CODE_RX = /^(.*?)\s*\(([A-Z][A-Z0-9-]*)(?:\s*\([^()]*\))?\)$/

const baseName = (path) => decodeURIComponent(path.split('/').pop()).replace(/\.pdf$/i, '').replace(/\s+/g, ' ').trim()
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// Images are matched to their PDF by file name, ignoring case, spaces, underscores and brackets,
// so 'Certified_System_Administrator_CSA.png' pairs with 'Certified System Administrator (CSA).pdf'.
const fileKey = (path) => decodeURIComponent(path.split('/').pop()).replace(/\.[a-z0-9]+$/i, '').toLowerCase().replace(/[^a-z0-9]/g, '')

const imageIndex = {}
for (const [path, url] of Object.entries(Object.assign({}, certImages, awardImages))) imageIndex[fileKey(path)] = url
const imageFor = (path) => imageIndex[fileKey(path)] || ''

function toCert([path, url]) {
  const parts = path.split('/')
  const category = FOLDERS[(parts[parts.length - 2] || '').toLowerCase()]
  if (!category) return null
  const name = baseName(path)
  const m = name.match(CODE_RX)
  const title = m ? m[1].trim() : name
  const code = m ? m[2] : ''
  return { id: slug(category + '-' + title), title, code, category, url, image: imageFor(path) }
}

function rank(c) {
  const i = PRIORITY.indexOf(c.code)
  return i === -1 ? PRIORITY.length : i
}

const order = CATEGORIES.map((c) => c.id)

export const certificates = Object.entries(certFiles)
  .map(toCert)
  .filter(Boolean)
  .sort((a, b) =>
    order.indexOf(a.category) - order.indexOf(b.category) ||
    rank(a) - rank(b) ||
    a.title.localeCompare(b.title))

export const awards = Object.entries(awardFiles)
  .map(([path, url]) => {
    const [title, period = ''] = baseName(path).split(' - ')
    return { id: slug('award-' + title), title: title.trim(), period: period.trim(), url, image: imageFor(path) }
  })
  .sort((a, b) => a.title.localeCompare(b.title))

export const certsIn = (category) => certificates.filter((c) => c.category === category)
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[0]
