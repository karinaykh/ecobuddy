// Real places for real things, from the team's recycling map (../map/points.js).
// Everything here happens on the child's device. Their town or location is never saved and never sent to the AI.

// Rough town centres, the same ones the map page uses.
export const TOWNS = [['Ang Mo Kio', 1.3702, 103.8469], ['Bedok', 1.33, 103.9289], ['Bishan', 1.3515, 103.8481], ['Boon Lay', 1.3154, 103.7078], ['Bukit Batok', 1.3516, 103.7479], ['Bukit Merah', 1.2831, 103.8241], ['Bukit Panjang', 1.3835, 103.7682], ['Bukit Timah', 1.3281, 103.7934], ['Changi', 1.3518, 103.9972], ['Choa Chu Kang', 1.382, 103.7455], ['City', 1.2931, 103.852], ['Clementi', 1.314, 103.766], ['Geylang', 1.3218, 103.8881], ['Hougang', 1.3732, 103.8882], ['Jurong East', 1.3404, 103.7393], ['Jurong West', 1.3436, 103.7046], ['Kallang', 1.3166, 103.8625], ['Marine Parade', 1.3039, 103.9129], ['Novena', 1.3268, 103.8565], ['Orchard', 1.304, 103.832], ['Pasir Ris', 1.3741, 103.9475], ['Punggol', 1.4022, 103.9075], ['Queenstown', 1.299, 103.7998], ['Sembawang', 1.4495, 103.8205], ['Sengkang', 1.3906, 103.8943], ['Sentosa', 1.2494, 103.8303], ['Serangoon', 1.3576, 103.8721], ['Tampines', 1.3545, 103.9449], ['Tanjong Pagar', 1.2766, 103.8457], ['Toa Payoh', 1.3362, 103.8564], ['Tuas', 1.3403, 103.6368], ['Woodlands', 1.4382, 103.7927], ['Yishun', 1.4266, 103.8394]]
const ALSO = { jurong: 'Jurong East', amk: 'Ang Mo Kio', cck: 'Choa Chu Kang', 'toa payo': 'Toa Payoh', tpy: 'Toa Payoh', 'pasir rris': 'Pasir Ris', tampinese: 'Tampines' }
const plain = s => String(s || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const NAMES = [...TOWNS.map(t => [plain(t[0]), t[0]]), ...Object.entries(ALSO)].sort((a, b) => b[0].length - a[0].length)
export const townIn = text => NAMES.find(([n]) => ` ${plain(text)} `.includes(` ${n} `))?.[1] || null
/** "tampines", "I stay in Tampines lah": a town and nothing else. Only used right after Buddy asks for a town. */
export const onlyTown = text => { const town = townIn(text); return town && !plain(text).replace(NAMES.find(n => n[1] === town && plain(text).includes(n[0]))[0], ' ').split(' ').some(w => w && !/^(i|im|am|we|live|stay|in|at|near|around|the|my|town|is|its|it|lah|leh|please|to|look)$/.test(w)) ? town : null }

// Which kind of place suits a thing. "takes" is checked against each place's own list of what it accepts. "word" is typed into the map's search box.
const cats = {
  bluebin: { cat: 'bluebin', word: 'Blue Bins', name: 'blue bins', button: 'Find a blue bin' },
  ewaste: { cat: 'ewaste', word: 'E-waste Bins', name: 'e-waste bins', button: 'Find an e-waste bin' },
  lights: { cat: 'lights', takes: 'bulb', word: 'light bulb', name: 'bulb bins', button: 'Find a bulb bin' },
  clothes: { cat: 'clothes', takes: 'clothes', word: 'clothes', name: 'drop-off places', button: 'Find a drop-off place' },
  giveaway: { cat: 'giveaway', takes: 'toys', word: 'toy', name: 'places that take it', button: 'Find a place to give it' },
}
const NEA = 'https://www.nea.gov.sg/ways-to-get-involved/recycle-e-waste'
const note = (lines, source) => ({ note: lines, source, button: 'Where can it go?' })
const HOME = note(['This one is too big for a bin.', 'A grown-up can book a free pick-up from home.'], 'https://alba-ewaste.sg/doorstep-collection/')
const TUBE = note(['Long tubes do not fit in bulb bins.', 'A grown-up can bring it to a collection day.'], 'https://alba-ewaste.sg/drop-off-at-collection-events/')
const ASK = note(['Many e-waste bins do not take this one.', 'Ask a grown-up to check where it can go.'], NEA)
const is = (list, make) => list.split(' ').map(id => [id, make])
const BY_ITEM = Object.fromEntries([
  ...is('battery alkaline-battery rechargeable-battery', { ...cats.ewaste, takes: 'battery', word: 'batteries' }),
  ...is('phone mobile-phone', { ...cats.ewaste, takes: 'phone', word: 'old phone' }), ...is('tablet tablet-computer', { ...cats.ewaste, takes: 'tablet', word: 'tablet' }),
  ...is('laptop docking-station hard-disk-drive', { ...cats.ewaste, takes: 'laptop', word: 'laptop' }), ...is('printer router', { ...cats.ewaste, takes: 'printer', word: 'printer' }),
  ...is('charger electronic-cables earphones headphones airpods keyboard computer-mouse portable-charger power-bank smart-watch', { ...cats.ewaste, takes: 'phone', word: 'old phone' }), // bins for phones take small gadgets
  ...is('light-bulb', cats.lights), ...is('light-tube', TUBE), ...is('refrigerator washing-machine television dryer air-conditioner desktop-monitor', HOME),
  ...is('shoes shoe school-shoes sports-shoes', { ...cats.clothes, takes: 'shoes', word: 'school shoes' }), ...is('bag', { ...cats.clothes, takes: 'bags', word: 'handbag' }), ...is('bedsheet blanket pillow-case', { ...cats.clothes, takes: 'bedsheets', word: 'bedsheet' }),
  ...is('clothes cap clean-bras-and-underwear dress hat jacket jeans pants shirt shorts skirt socks t-shirt', cats.clothes),
  ...is('toy soft-toy', cats.giveaway), ...is('book', { ...cats.giveaway, takes: 'books', word: 'book' }),
])
export const placeFor = (id, bin) => BY_ITEM[id] || (bin === 'blue' ? cats.bluebin : bin === 'ewaste' ? ASK : null)
export const placeKind = name => cats[name] || null

// ---------- finding the closest ones ----------
const metres = (p, here) => Math.hypot((p[0] - here.lng) * 111290, (p[1] - here.lat) * 110574)
export function nearest(data, place, here, n = 3) {
  const cat = data.cats.indexOf(place.cat), seen = new Set(), out = []
  const list = data.points.filter(p => p[2] === cat && (!place.takes || p[7]?.a?.includes(place.takes))).map(p => [metres(p, here), p]).sort((a, b) => a[0] - b[0])
  for (const [m, p] of list) {
    const key = plain(p[3]); if (seen.has(key)) continue
    seen.add(key); const src = data.sources[p[6]] || {}
    out.push({ name: p[3], address: p[4] === p[3] || plain(p[3]).includes(plain(p[4])) ? '' : p[4], hours: p[7]?.h || '', note: ['clothes', 'giveaway'].includes(place.cat) ? p[7]?.n || '' : '', metres: m, from: src.name || '', url: src.url || '', year: String(src.date || '').slice(0, 4) })
    if (out.length === n) break
  }
  return out
}
/** Same sums as the map page: real paths wind about, so walking time allows 30% extra at a child's pace. */
export function walk(m) {
  const far = m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`, t = Math.max(1, Math.round(m * 1.3 / 67))
  return t > 45 ? `${far} away, by bus or train` : `About ${t} min walk`
}
export const townSpot = name => { const t = TOWNS.find(t => t[0] === name); return t && { name, lat: t[1], lng: t[2] } }

let loading
/** The list is big, so it is fetched only when a child first looks for a place. */
export const loadPlaces = () => loading ||= new Promise((ok, fail) => {
  if (window.ECO_POINTS) return ok(window.ECO_POINTS)
  const s = document.createElement('script'); s.src = new URL('../map/points.js', import.meta.url)
  s.onload = () => window.ECO_POINTS ? ok(window.ECO_POINTS) : fail(new Error('no_places')); s.onerror = () => fail(new Error('no_places'))
  setTimeout(fail, 12000, new Error('places_slow')); document.head.append(s)
}).catch(e => { loading = undefined; throw e })

/** Asks the browser, only after the child taps "Near me". */
export const locate = () => new Promise((ok, fail) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(({ coords: c }) =>
  c.latitude > 1.145 && c.latitude < 1.49 && c.longitude > 103.59 && c.longitude < 104.1 ? ok({ name: 'you', lat: c.latitude, lng: c.longitude }) : fail(new Error('outside')), fail, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }) : fail(new Error('none')))

/** Shows the same thing on the map page: types it into the map's own search box, then picks the same spot. If the map changes, it simply opens as normal. */
export async function showOnMap(word, here) {
  const until = async find => { for (let i = 0; i < 80; i++) { const el = find(); if (el) return el; await new Promise(r => setTimeout(r, 150)) } }
  const box = await until(() => document.querySelector('#at-q')); if (!box || !word) return
  box.value = word; box.dispatchEvent(new Event('input', { bubbles: true })); box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
  const near = document.querySelector('.atlas .at-near'); if (!here || !near) return
  near.click()
  if (here.name === 'you') return document.querySelector('.atlas [data-do=gps]')?.click()
  const town = document.querySelector('#at-town1'); if (town) { town.value = here.name; town.dispatchEvent(new Event('change', { bubbles: true })) }
}
