// atlas.js
// The recycling map page. Canvas and plain JS, no libraries, no network calls, works from file://.
// Reads ECO_POINTS, ECO_GUIDES and ECO_ISLAND. Any of them can be missing and the page still opens.
;(() => {
  'use strict'
  const WEST = 103.59, NORTH = 1.49, LNG = .51, LAT = .345
  const RATIO = 38148 * Math.cos(35 * Math.PI / 180) / 56756   // image height / width
  const S0 = 300, LEVELS = 15, SMAX = 44000   // px across the whole map: first level, level count, closest zoom
  const GAP = 50                              // px between bubbles at each level
  const NAVY = '#101831'
  const ORDER = ['bluebin', 'return', 'ewaste', 'lights', 'clothes', 'giveaway', 'furniture', 'food', 'cash', 'special']
  const BASIC = {
    bluebin: ['Blue Bins', '#35B6FF'], return: ['Return Machines', '#FFD23F'], ewaste: ['E-waste Bins', '#B79CFF'],
    lights: ['Bulbs and Tubes', '#FF9D2E'], clothes: ['Clothes Drop-off', '#FF7FA8'], giveaway: ['Pass It On', '#5BE584'],
    furniture: ['Big Items', '#C98B5B'], food: ['Food Sharing', '#FF6B57'], cash: ['Cash for Trash', '#C8FF3D'], special: ['Special Drop-offs', '#4FE3D0']
  }
  // Rough town centres for the town picker and map labels. The first ones win when labels compete for space.
  const TOWNS = [['Woodlands', 1.4382, 103.7927], ['Tampines', 1.3545, 103.9449], ['Jurong East', 1.3404, 103.7393], ['City', 1.2931, 103.852], ['Yishun', 1.4266, 103.8394], ['Punggol', 1.4022, 103.9075], ['Bishan', 1.3515, 103.8481], ['Bukit Panjang', 1.3835, 103.7682], ['Changi', 1.3518, 103.9972], ['Tuas', 1.3403, 103.6368], ['Sentosa', 1.2494, 103.8303], ['Ang Mo Kio', 1.3702, 103.8469], ['Bedok', 1.33, 103.9289], ['Boon Lay', 1.3154, 103.7078], ['Bukit Batok', 1.3516, 103.7479], ['Bukit Merah', 1.2831, 103.8241], ['Bukit Timah', 1.3281, 103.7934], ['Choa Chu Kang', 1.382, 103.7455], ['Clementi', 1.314, 103.766], ['Geylang', 1.3218, 103.8881], ['Hougang', 1.3732, 103.8882], ['Jurong West', 1.3436, 103.7046], ['Kallang', 1.3166, 103.8625], ['Marine Parade', 1.3039, 103.9129], ['Novena', 1.3268, 103.8565], ['Orchard', 1.304, 103.832], ['Pasir Ris', 1.3741, 103.9475], ['Queenstown', 1.299, 103.7998], ['Sembawang', 1.4495, 103.8205], ['Sengkang', 1.3906, 103.8943], ['Serangoon', 1.3576, 103.8721], ['Tanjong Pagar', 1.2766, 103.8457], ['Toa Payoh', 1.3362, 103.8564]]

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
  const web = u => /^https?:\/\//i.test(u || '') ? esc(u) : ''
  const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1)
  const num = n => n.toLocaleString('en-SG')
  const places = n => num(n) + (n === 1 ? ' place' : ' places')
  const stroke = d => `<svg class="at-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
  const IC = {
    find: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14m5 12 5 5', me: 'M12 21s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12m0-15a3 3 0 1 0 0 6a3 3 0 0 0 0-6',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15', x: 'M6 6l12 12M18 6 6 18',
    plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', home: 'M4 9V4h5M20 9V4h-5M4 15v5h5m11-5v5h-5', out: 'M8 16 17 7m-8 0h8v8', back: 'M15 5l-7 7 7 7',
    walk: 'M13 4.5a.5.5 0 1 0 0-.1M8 21l3-6-1-6 4 1 1 3 3 1M10 9l-3 2v3m5 1 3 3v3', bus: 'M6 4h12q2 0 2 2v11H4V6q0-2 2-2M4 11h16M8 17v3m8-3v3M8 14h.01M16 14h.01',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7m10-3a3 3 0 1 0 0 6a3 3 0 0 0 0-6', photo: 'M4 7h4l2-3h4l2 3h4v13H4Zm8 3a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7', play: 'M7 4v16l13-8Z',
    clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18m0 4v5l3 2', two: 'M8 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7m9 2a2.5 2.5 0 1 0 0-5a2.5 2.5 0 0 0 0 5M2 21v-3q0-4 6-4t6 4v3m3-5q5 0 5 3v2', tick: 'm4 12 5 5L20 6', note: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18m0 5v5m0 3.5h.01', truck: 'M2 6h12v10H2ZM14 10h4l4 3v3h-8M6 16a2 2 0 1 0 0 4a2 2 0 0 0 0-4m11 0a2 2 0 1 0 0 4a2 2 0 0 0 0-4'
  }
  const ic = k => stroke(IC[k])
  const cat = id => {
    const g = window.ECO_GUIDES?.cats?.[id] || {}, b = BASIC[id] || ['Other places', '#fff']
    return { say: '', ask: '', prep: [], no: [], ...g, label: g.label || b[0], color: g.color || b[1] }
  }
  const PLAIN = '<svg viewBox="0 0 48 48" fill="none" stroke="#101831" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="m17 20 7-12 7 12M37 25l5 11H29M19 36H6l6-11"/></svg>'
  const catIcon = id => (window.ECO_GUIDES?.cats?.[id]?.icon || PLAIN).replace(/<svg(?![^>]*aria-hidden)/, '<svg aria-hidden="true"')
  const nice = d => {
    const [y, m, day] = String(d || '').split('-'), months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
    return esc([day ? +day : '', months[m - 1] || '', y].filter(Boolean).join(' '))
  }

  /* ---------- Words: a small forgiving search ---------- */
  const SMALL = new Set('a an the my our some old used empty clean new of for and to i have got is are'.split(' '))
  const CONDITION = new Set('broken spoilt shattered dirty greasy oily leaking swollen damaged cracked'.split(' '))
  const stem = w => w.length < 4 ? w : w.replace(/ies$/, 'y').replace(/(ch|sh|x|ss|z)es$/, '$1').replace(/([^s])s$/, '$1')
  const norm = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').trim().split(/\s+/).map(stem).join(' ')
  function typos(a, b) {   // edit distance with swapped neighbours counted once
    if (Math.abs(a.length - b.length) > 2) return 9
    let pp = [], p = [...Array(b.length + 1).keys()]
    for (let i = 1; i <= a.length; i++) {
      const c = [i]
      for (let j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]))
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1)
      }
      pp = p; p = c
    }
    return p[b.length]
  }
  function score(q, t) {
    if (q === t) return 100
    if (t.startsWith(q)) return 80 - (t.length - q.length) * .3
    if ((' ' + t).includes(' ' + q)) return 65
    const a = q.split(' '), b = t.split(' ')
    if (a.every(w => b.some(x => x.startsWith(w)))) return 60
    if (a.some(w => w.length > 2 && b.includes(w))) return 35 + (b.length === 1 ? 8 : 0)
    if (q.length > 3 && t.includes(q)) return 34
    if (q.length > 3 && b.concat(t).some(x => typos(q, x) <= (q.length > 6 ? 2 : 1))) return 30
    return 0
  }
  function findItems(text) {
    let q = norm(text)
    const kept = q.split(' ').filter(w => !SMALL.has(w)).join(' ')
    if (kept) q = kept
    if (!q) return []
    // A partial word match must never turn a broken bulb into a working one,
    // or suggest a broken toy for an unrelated damaged item.
    const parts = q.split(' '), conditions = parts.filter(w => CONDITION.has(w))
    const match = word => {
      const t = norm(word)
      if (conditions.length) {
        const words = t.split(' ')
        if (!conditions.every(w => words.includes(w))) return 0
        if (!words.some(w => !CONDITION.has(w) && parts.includes(w))) return 0
      }
      return score(q, t)
    }
    const all = (window.ECO_GUIDES?.items || []).concat(ORDER.map(id => ({ word: cat(id).label, also: [], cat: id, alt: [], whole: true })))
    return all.map(item => {
      const syn = (item.also || []).map(w => [match(w) * .98, w]).sort((a, b) => b[0] - a[0])[0] || [0]
      const own = match(item.word)
      return { item, s: Math.max(own, syn[0]), via: syn[0] > own ? syn[1] : '' }
    }).filter(r => r.s > 0).sort((a, b) => b.s - a.s).slice(0, 6)
  }

  /* ---------- Points, kept between visits ---------- */
  let cache = null
  function load() {
    const src = window.ECO_POINTS || { points: [], cats: ORDER, sources: [] }
    if (cache?.src === src) return cache
    const pts = src.points || [], ids = src.cats?.length ? src.cats : ORDER, n = pts.length
    const x = new Float64Array(n), y = new Float64Array(n), k = new Uint8Array(n), count = {}
    for (const id of ORDER) count[id] = 0
    for (let i = 0; i < n; i++) {
      const p = pts[i]
      x[i] = (p[0] - WEST) / LNG; y[i] = (NORTH - p[1]) / LAT
      k[i] = Math.max(0, ORDER.indexOf(ids[p[2]])); count[ORDER[k[i]]]++
    }
    return cache = { src, pts, n, x, y, k, count, sources: src.sources || [], trees: new Map() }
  }
  // Which points suit an item. Uses each place's own "accepts" list when places in the group differ.
  function choose(D, id, item) {
    const all = []
    for (let i = 0; i < D.n; i++) if (!id || ORDER[D.k[i]] === id) all.push(i)
    if (!item || !id || item.whole) return { list: all, sure: true }
    if (item.ictOnly && id === 'ewaste') {
      return { list: all.filter(i => D.pts[i][7]?.a?.includes('laptop')), sure: true }
    }
    const words = [item.word, ...(item.also || [])].map(norm), memo = new Map()
    const fits = a => {
      const key = a.join('|')
      if (!memo.has(key)) memo.set(key, a.some(v => { const t = ` ${norm(v)} `; return words.some(w => t.includes(` ${w} `) || ` ${w} `.includes(t)) }))
      return memo.get(key)
    }
    // Only list bins explicitly accepting the selected battery or bulb.
    if (['batteries', 'leaking battery', 'light bulb'].includes(item.word)) {
      return { list: all.filter(i => D.pts[i][7]?.a?.some(v => norm(v) === (item.word === 'light bulb' ? 'bulb' : 'battery'))), sure: true }
    }
    const list = all.filter(i => { const a = D.pts[i][7]?.a; return !a?.length || fits(a) })
    if (memo.size < 2 && ![...memo.values()].some(Boolean)) return { list: all, sure: true }
    return [...memo.values()].some(Boolean) ? { list, sure: true } : { list: all, sure: false }
  }

  /* ---------- Clusters: one grid per zoom level, built from close to far ---------- */
  function grid(n, x, y, cell, H) {
    const cols = Math.ceil(1 / cell) + 1, rows = Math.ceil(H / cell) + 1, start = new Int32Array(cols * rows + 1), at = new Int32Array(n), items = new Int32Array(n)
    for (let i = 0; i < n; i++) { const c = clamp(x[i] / cell | 0, 0, cols - 1) + cols * clamp(y[i] / cell | 0, 0, rows - 1); at[i] = c; start[c + 1]++ }
    for (let c = 0; c < cols * rows; c++) start[c + 1] += start[c]
    const fill = start.slice()
    for (let i = 0; i < n; i++) items[fill[at[i]]++] = i
    return { cell, cols, rows, start, items }
  }
  function cluster(D, list, H) {
    const n = list.length
    let cur = { n, x: new Float64Array(n), y: new Float64Array(n), c: new Int32Array(n).fill(1), m: new Int32Array(n), p: Int32Array.from(list), up: new Int32Array(n) }
    for (let i = 0; i < n; i++) { cur.x[i] = D.x[list[i]]; cur.y[i] = D.y[list[i]] * H; cur.m[i] = 1 << D.k[list[i]] }
    const levels = Array(LEVELS + 1)
    levels[LEVELS] = cur
    for (let l = LEVELS - 1; l >= 0; l--) {
      const r = GAP / (S0 * 2 ** (l / 2)), g = cur.grid = grid(cur.n, cur.x, cur.y, r, H), r2 = r * r
      const X = [], Y = [], C = [], M = [], P = [], up = cur.up.fill(-1)
      for (let i = 0; i < cur.n; i++) {
        if (up[i] >= 0) continue
        const id = X.length, px = cur.x[i], py = cur.y[i]
        let c = cur.c[i], sx = px * c, sy = py * c, m = cur.m[i], many = false
        up[i] = id
        const gx = clamp(px / r | 0, 0, g.cols - 1), gy = clamp(py / r | 0, 0, g.rows - 1)
        for (let b = Math.max(0, gy - 1); b <= Math.min(g.rows - 1, gy + 1); b++) for (let a = Math.max(0, gx - 1); a <= Math.min(g.cols - 1, gx + 1); a++) {
          const q = b * g.cols + a
          for (let e = g.start[q]; e < g.start[q + 1]; e++) {
            const j = g.items[e]
            if (up[j] >= 0) continue
            const dx = cur.x[j] - px, dy = cur.y[j] - py
            if (dx * dx + dy * dy > r2) continue
            const w = cur.c[j]
            up[j] = id; c += w; sx += cur.x[j] * w; sy += cur.y[j] * w; m |= cur.m[j]; many = true
          }
        }
        X.push(sx / c); Y.push(sy / c); C.push(c); M.push(m); P.push(many ? -1 : cur.p[i])
      }
      cur = levels[l] = { n: X.length, x: Float64Array.from(X), y: Float64Array.from(Y), c: Int32Array.from(C), m: Int32Array.from(M), p: Int32Array.from(P), up: new Int32Array(X.length) }
    }
    cur.grid = grid(cur.n, cur.x, cur.y, GAP / S0, H)
    return levels
  }

  /* ---------- The page ---------- */
  function create(root, { dropOff, still = false, go = () => {} } = {}) {
    const D = load(), island = window.ECO_ISLAND || null, H = island?.w && island?.h ? island.h / island.w : RATIO
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const isStill = () => (typeof still === 'function' ? still() : still) || calm.matches || document.body.classList.contains('still')
    const stop = new AbortController(), timers = new Set()
    const on = (el, type, fn, opt) => el.addEventListener(type, fn, { ...opt, signal: stop.signal })
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn() }, ms); timers.add(t); return t }
    let alive = true

    const G = window.ECO_GUIDES || {}
    const finder = id => (G.services || []).find(v => v.cat === id && web(v.url))   // where to look when we have no pins
    // One line for each page we read, with its newest date.
    const origins = [...D.sources.reduce((m, s) => { const k = s.url || s.name, o = m.get(k); if (!o || String(s.date || '') > String(o.date || '')) m.set(k, s); return m }, new Map()).values()]
    root.innerHTML = `<div class="atlas">
      <header class="at-top">
        <div><h1>What have you <span>got?</span></h1><p>Tap a picture or type a thing. We will show you where it goes.</p></div>
        <div class="at-search">
          <label for="at-q">Type a thing</label>
          <div class="at-box">${ic('find')}<input id="at-q" type="text" role="combobox" aria-expanded="false" aria-controls="at-hits" aria-autocomplete="list" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="battery, shoes, milk carton">
          <button type="button" class="at-clear" aria-label="Clear the search" hidden>${ic('x')}</button></div>
          <ul id="at-hits" role="listbox" aria-label="Things you can recycle" hidden></ul>
        </div>
      </header>
      <div class="at-main">
        <section class="at-pick" aria-label="Pick what you have">
          <div class="at-tiles">${ORDER.map(id => `<button type="button" data-cat="${id}" aria-pressed="false" style="--c:${cat(id).color}"><span class="at-pic">${catIcon(id)}</span><span class="at-lab"><strong>${esc(cat(id).label)}</strong><small>${D.count[id] ? places(D.count[id]) : finder(id) ? 'Find online' : 'Ask a grown-up'}</small></span></button>`).join('')}</div>
          <button type="button" class="at-all" data-cat="" aria-pressed="true">Show everything</button>
        </section>
        <section class="at-panel" aria-label="Map of recycling places">
          <div class="at-head">
            <div class="at-now" aria-live="polite"></div>
            <div class="at-tools"><button type="button" class="at-near">${ic('me')}Near me</button><button type="button" class="at-view" aria-pressed="false">${ic('list')}<span>List</span></button></div>
          </div>
          <div class="at-body"><div class="at-stage">
            <canvas tabindex="0" role="application" aria-label="Map of Singapore. Arrow keys move the map. Plus and minus zoom. Enter opens the place in the middle. Press L for the list."></canvas>
            <div class="at-zoom"><button type="button" data-z="in" aria-label="Zoom in">${ic('plus')}</button><button type="button" data-z="out" aria-label="Zoom out">${ic('minus')}</button><button type="button" data-z="all" aria-label="Show the whole island">${ic('home')}</button></div>
            <p class="at-osm">© OpenStreetMap contributors, HDB and data.gov.sg</p>
            <div class="at-none" hidden></div>
          </div>
          <div class="at-list" hidden></div>
          <aside class="at-side" role="dialog" aria-modal="false" aria-labelledby="at-side-title" hidden></aside></div>
          <p class="at-say" role="status"></p>
        </section>
      </div>
      <section class="at-buddy">${ic('two')}<p><strong>Go with a grown-up.</strong> Pick a place together, and let them handle batteries, glass and heavy things.</p><button type="button" class="at-done">${ic('tick')}My diary</button></section>
      <section class="at-serve" hidden></section>
      <section class="at-foot">
        <p><strong>Places can change.</strong> Bins move and shops close, so check with a grown-up before a long trip.${D.src.generated ? ` This map was made on ${nice(String(D.src.generated).slice(0, 10))}.` : ''}</p>
        <details><summary>Where the map comes from</summary><ul>${origins.map(s => `<li>${web(s.url) ? `<a href="${web(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>` : esc(s.name)}${s.date ? `, ${nice(s.date)}` : ''}</li>`).join('')}
        <li>Map shapes: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>, HDB and data.gov.sg</li></ul></details>
      </section></div>`
    const el = root.querySelector('.atlas'), $ = s => el.querySelector(s)
    const canvas = $('canvas'), stage = $('.at-stage'), side = $('.at-side'), listBox = $('.at-list'), input = $('#at-q'), hits = $('#at-hits')
    const ctx = canvas.getContext('2d', { alpha: false })
    const say = text => { const s = $('.at-say'); s.textContent = ''; later(() => s.textContent = text, 60) }

    /* ----- Camera. Screen x = world x * s + ox. World is 0..1 wide and 0..H tall. ----- */
    let W = 0, HH = 0, dpr = 1, s = S0, ox = 0, oy = 0, raf = 0, last = 0
    let fly = null, zoomTo = null, glide = null, dirty = true
    let levels = [], shown = [], level = -1, morph = null
    let picked = null, item = null, list = [], sure = true, me = null, sel = -1, hover = -1, aim = -1, keys = false, mode = ''
    const inset = { r: 0, b: 0 }
    const smin = () => Math.min(W, HH / H) * .98
    const spot = i => [D.x[i], D.y[i] * H]
    function hold(v, size, room) { return size <= room ? (room - size) / 2 : clamp(v, room - size, 0) }
    function fence() { ox = hold(ox, s, W - inset.r); oy = hold(oy, s * H, HH - inset.b) }
    function zoomAt(ns, x, y) { ns = clamp(ns, smin(), SMAX); const f = ns / s; ox = x - (x - ox) * f; oy = y - (y - oy) * f; s = ns; fence() }
    // Moves so that world point (x,y) lands in the middle of the part of the map you can see.
    function flyTo(x, y, ns, ms = 650) {
      ns = clamp(ns, smin(), SMAX)
      zoomTo = glide = null
      const tx = hold((W - inset.r) / 2 - x * ns, ns, W - inset.r), ty = hold((HH - inset.b) / 2 - y * ns, ns * H, HH - inset.b)
      if (isStill() || ms <= 0) { s = ns; ox = tx; oy = ty; fly = null } else fly = { t: 0, ms, x, y, a: s, b: ns, ax: x * s + ox, ay: y * s + oy, bx: x * ns + tx, by: y * ns + ty }
      draw()
    }
    function fit(ids, ms, near) {
      // On a small screen, frame the busy middle and let the odd far place sit near the edge.
      const n = ids.length, cut = n > 60 && W < 600 ? n * .02 | 0 : 0, X = Float64Array.from(ids, i => D.x[i]).sort(), Y = Float64Array.from(ids, i => D.y[i] * H).sort()
      let a = n ? X[cut] : 1, b = n ? X[n - 1 - cut] : 0, c = n ? Y[cut] : H, d = n ? Y[n - 1 - cut] : 0
      if (near) { a = Math.min(a, near.x); b = Math.max(b, near.x); c = Math.min(c, near.y); d = Math.max(d, near.y) }
      if (b < a) return flyTo(.5, H / 2, smin(), ms)
      flyTo((a + b) / 2, (c + d) / 2, Math.min((W - inset.r - 90) / Math.max(b - a, .002), (HH - inset.b - 110) / Math.max(d - c, .002), 26000), ms)
    }
    function nudge(dx, dy) {
      const f = fly && fly.pan ? fly : null, cx = f ? f.x : ((W - inset.r) / 2 - ox) / s, cy = f ? f.y : ((HH - inset.b) / 2 - oy) / s
      flyTo(clamp(cx + dx / s, 0, 1), clamp(cy + dy / s, 0, H), s, 220)
      if (fly) fly.pan = true
    }
    function zoomBy(f, x = (W - inset.r) / 2, y = (HH - inset.b) / 2) {
      fly = glide = null
      const goal = clamp((zoomTo ? zoomTo.s : s) * f, smin(), SMAX)
      if (isStill()) zoomAt(goal, x, y); else zoomTo = { s: goal, x, y }
      draw()
    }

    /* ----- Pictures: overview first, then only the sharp tiles in view, oldest thrown away ----- */
    let over = null, overAt = 0, sea = null
    const tiles = new Map(), T = island?.tiles
    let loading = 0, held = 0   // held: bytes of tile pixels in memory
    if (island?.overview) {
      const im = new Image()
      im.onload = () => { if (alive) { over = im; overAt = performance.now(); sea = edges(im); draw() } }
      im.src = island.overview
    }
    // Tiles come in one size. From further out we keep half or quarter size copies, so a wide view needs little memory.
    const weight = cut => (T.size / cut) ** 2 * 4
    function tile(c, r, cut, room) {
      const key = cut + '/' + c + '_' + r, t = tiles.get(key)
      if (t) { tiles.delete(key); tiles.set(key, t); return t }
      if (loading > 5) return null
      const im = new Image(), n = { im, ok: false, at: 0, cut }
      tiles.set(key, n); loading++; held += weight(cut)
      im.src = T.src.replace('{c}', c).replace('{r}', r)
      im.decode().then(() => {
        if (!alive) return
        if (cut > 1) {
          const small = n.im = document.createElement('canvas'), g = small.getContext('2d')
          small.width = Math.ceil(im.naturalWidth / cut); small.height = Math.ceil(im.naturalHeight / cut)
          g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, small.width, small.height)
        }
        n.ok = true; n.at = performance.now()
      }, () => {}).finally(() => { loading--; if (alive) draw() })
      for (const [k, old] of tiles) { if (held <= room) break; tiles.delete(k); held -= weight(old.cut) }   // Map order is oldest first
      return n
    }
    function ground(now) {
      let busy = false
      const w = s, h = s * H
      if (!over || now - overAt < 350) {
        const g = ctx.createLinearGradient(0, 0, 0, HH)
        g.addColorStop(0, '#2f9fe8'); g.addColorStop(1, '#1b6fcf')
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, HH)
        if (!island) waves()
      }
      if (over) {
        const a = isStill() ? 1 : clamp((now - overAt) / 350, 0, 1), iw = over.naturalWidth, ih = over.naturalHeight
        if (a < 1) busy = true
        ctx.globalAlpha = a
        const x0 = Math.max(0, -ox / w), x1 = Math.min(1, (W - ox) / w), y0 = Math.max(0, -oy / h), y1 = Math.min(1, (HH - oy) / h)
        const sx = x0 * iw, sw = (x1 - x0) * iw, sy = y0 * ih, sh = (y1 - y0) * ih, dx = ox + x0 * w, dy = oy + y0 * h, dw = (x1 - x0) * w, dh = (y1 - y0) * h
        if (sw > 0 && sh > 0) {
          ctx.drawImage(over, sx, sy, sw, sh, dx, dy, dw, dh)
        }
        shore(w, h, a)
        ctx.globalAlpha = 1
        if (T && s * dpr > iw * 1.4) {
          const u = T.size / T.w * w, v = T.size / T.h * h
          const c0 = clamp(Math.floor(-ox / u), 0, T.cols - 1), c1 = clamp(Math.floor((W - ox) / u), 0, T.cols - 1), r0 = clamp(Math.floor(-oy / v), 0, T.rows - 1), r1 = clamp(Math.floor((HH - oy) / v), 0, T.rows - 1)
          const cut = s * dpr > T.w / 2 ? 1 : s * dpr > T.w / 4 ? 2 : 4, room = Math.max(48e6, (c1 - c0 + 1) * (r1 - r0 + 1) * weight(cut) * 1.5)
          const rush = fly && !fly.pan && fly.t < .8 || zoomTo && Math.abs(Math.log(zoomTo.s / s)) > .4   // do not fetch what we are only passing
          const px = q => Math.round(q * dpr) / dpr, order = []
          for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) order.push([c, r, Math.hypot(c - (c0 + c1) / 2, r - (r0 + r1) / 2)])
          order.sort((a, b) => a[2] - b[2])
          for (const [c, r] of order) {
            const t = rush ? tiles.get(cut + '/' + c + '_' + r) : tile(c, r, cut, room), f = !t?.ok ? 0 : isStill() ? 1 : clamp((now - t.at) / 180, 0, 1)
            const a = px(ox + c * u), b = px(oy + r * v), e = px(ox + Math.min(1, (c + 1) * T.size / T.w) * w), g = px(oy + Math.min(1, (r + 1) * T.size / T.h) * h)
            if (f < 1) {   // until it is ready, a copy of another size beats the blurry overview
              const spare = [1, 2, 4].map(k => k !== cut && tiles.get(k + '/' + c + '_' + r)).find(q => q?.ok)
              if (spare) ctx.drawImage(spare.im, a, b, e - a, g - b)
            }
            if (!f) continue
            if (f < 1) { busy = true; ctx.globalAlpha = f }
            ctx.drawImage(t.im, a, b, e - a, g - b)
            ctx.globalAlpha = 1
          }
        }
      }
      return busy
    }
    // Soft copies of the picture's four edges. They fade over its rim and fill any gap around it.
    function edges(im) {
      const iw = im.naturalWidth, ih = im.naturalHeight, rim = .03
      const make = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); return c }
      return [[0, 0, 0, 1, rim], [0, 1 - rim, 0, 1, rim], [1, 0, 0, rim, 1], [1, 0, 1 - rim, rim, 1]].map(([up, y, x, w, h], k) => {
        const tiny = make(up ? 1 : 5, up ? 5 : 1, g => { g.imageSmoothingQuality = 'high'; g.drawImage(im, x * iw, y * ih, w * iw, h * ih, 0, 0, up ? 1 : 5, up ? 5 : 1) })
        const fade = make(up ? 32 : 96, up ? 96 : 32, g => {
          g.drawImage(tiny, 0, 0, g.canvas.width, g.canvas.height)
          const m = up ? g.createLinearGradient(0, 0, 32, 0) : g.createLinearGradient(0, 0, 0, 32)
          m.addColorStop(k % 2 ? 0 : 1, '#0000'); m.addColorStop(k % 2 ? 1 : 0, '#000')
          g.globalCompositeOperation = 'destination-in'; g.fillStyle = m; g.fillRect(0, 0, 96, 96)
        })
        return { tiny, fade }
      })
    }
    function shore(w, h, a) {
      const gaps = [oy, HH - oy - h, ox, W - ox - w], rim = Math.min(60, h * .12)
      gaps.forEach((gap, k) => {
        if (gap < .5) return
        const { tiny, fade } = sea[k]
        ctx.globalAlpha = a * Math.min(1, gap / 24)
        if (k < 2) ctx.drawImage(fade, ox, k ? oy + h - rim : oy, w, rim); else ctx.drawImage(fade, k > 2 ? ox + w - rim : ox, oy, rim, h)
        ctx.globalAlpha = a
        if (k < 2) ctx.drawImage(tiny, ox, k ? oy + h - .5 : 0, w, gap + .5); else ctx.drawImage(tiny, k > 2 ? ox + w - .5 : 0, Math.max(0, oy), gap + .5, Math.min(HH, h))
      })
    }
    function waves() {
      ctx.strokeStyle = '#ffffff30'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath()
      const mx = ((ox % 120) + 120) % 120, my = ((oy % 80) + 80) % 80
      for (let y = my - 80, r = 0; y < HH + 40; y += 40, r++) for (let x = mx - 120 + (r % 2) * 60; x < W + 60; x += 120) {
        ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 7, y + 7, x + 14, y); ctx.quadraticCurveTo(x + 21, y + 7, x + 28, y)
      }
      ctx.stroke()
    }

    /* ----- Pins and bubbles, painted once then stamped ----- */
    const icons = {}, stamps = new Map()
    for (const id of ORDER) {
      let svg = catIcon(id)
      if (!svg.includes('xmlns=')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
      const im = new Image()
      im.onload = () => { if (alive) { icons[id] = im; stamps.clear(); draw() } }
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg', '<svg width="96" height="96"'))
    }
    function stamp(key, w, h, paint) {
      let c = stamps.get(key)
      if (!c) {
        if (stamps.size > 500) stamps.clear()
        c = document.createElement('canvas'); c.width = Math.ceil(w * dpr * 1.4); c.height = Math.ceil(h * dpr * 1.4)
        const g = c.getContext('2d'); g.scale(c.width / w, c.height / h); paint(g); stamps.set(key, c)
      }
      return c
    }
    const pin = k => stamp('p' + k, 52, 64, g => {
      const id = ORDER[k]
      g.fillStyle = '#0a143355'; g.beginPath(); g.ellipse(26, 58, 11, 4, 0, 0, 7); g.fill()
      g.beginPath(); g.arc(26, 24, 21, .8 * Math.PI, 2.2 * Math.PI); g.quadraticCurveTo(38, 45, 26, 58); g.quadraticCurveTo(14, 45, 9, 36.3); g.closePath()
      g.fillStyle = cat(id).color; g.fill(); g.strokeStyle = NAVY; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke()
      g.fillStyle = '#fff'; g.beginPath(); g.arc(26, 24, 15.5, 0, 7); g.fill()
      if (icons[id]) g.drawImage(icons[id], 14, 12, 24, 24)
    })
    const radius = n => 19 + Math.min(13, 3.6 * Math.log10(n) + (n > 999 ? 2 : 0))
    const bubble = (n, m) => stamp('b' + m + '/' + n, 76, 76, g => {
      const r = radius(n), has = ORDER.map((id, k) => m >> k & 1 ? cat(id).color : 0).filter(Boolean), one = has.length === 1
      g.fillStyle = '#0a143350'; g.beginPath(); g.arc(38, 41, r, 0, 7); g.fill()
      g.fillStyle = NAVY; g.beginPath(); g.arc(38, 38, r + 1.5, 0, 7); g.fill()
      has.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(38, 38); g.arc(38, 38, r - 1, -Math.PI / 2 + i / has.length * 2 * Math.PI, -Math.PI / 2 + (i + 1) / has.length * 2 * Math.PI); g.fill() })
      if (!one) { g.fillStyle = NAVY; g.beginPath(); g.arc(38, 38, r - 5, 0, 7); g.fill() }
      g.fillStyle = one ? '#ffffff66' : '#fff'; g.beginPath(); g.arc(38, 38, r - 6, 0, 7); g.fill()
      g.fillStyle = NAVY; g.font = `700 ${n > 9999 ? 15 : n > 99 ? 16 : 19}px Fredoka, Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
      g.fillText(num(n), 38, 39.5)
    })
    const names = TOWNS.map(([name, lat, lng]) => ({ name, x: (lng - WEST) / LNG, y: (NORTH - lat) / LAT * H, a: 0, w: 0 }))

    /* ----- One frame ----- */
    function draw() { dirty = true; if (!raf && alive) raf = requestAnimationFrame(frame) }
    function frame(now) {
      raf = 0
      if (!alive) return
      if (!el.isConnected) return unmount()
      const dt = now - last > 100 ? .016 : (now - last) / 1000
      last = now; dirty = false
      if (!W) return
      if (fly) {
        fly.t = Math.min(1, fly.t + dt * 1000 / fly.ms)
        const e = 1 - (1 - fly.t) ** 3
        s = Math.exp(Math.log(fly.a) + (Math.log(fly.b) - Math.log(fly.a)) * e)
        ox = fly.ax + (fly.bx - fly.ax) * e - fly.x * s; oy = fly.ay + (fly.by - fly.ay) * e - fly.y * s
        if (fly.t === 1) fly = null
      } else if (zoomTo) {
        const gap = Math.log(zoomTo.s / s)
        if (Math.abs(gap) < .003) { zoomAt(zoomTo.s, zoomTo.x, zoomTo.y); zoomTo = null } else zoomAt(s * Math.exp(gap * (1 - Math.exp(-14 * dt))), zoomTo.x, zoomTo.y)
      } else if (glide) {
        const a = ox, b = oy
        ox += glide.x * dt; oy += glide.y * dt; fence()
        const f = Math.exp(-4.2 * dt)
        glide.x *= f; glide.y *= f
        if (Math.hypot(glide.x, glide.y) < 12 || a === ox && b === oy) glide = null
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      let busy = ground(now)
      busy = marks(now, dt) || busy
      if (fly || zoomTo || glide || busy || dirty) draw()
      else if (listBox.dataset.stale) freshList()
    }
    function marks(now, dt) {
      let busy = false
      const lv = clamp(Math.floor(2 * Math.log2(s / S0) + .001), 0, LEVELS - 1)
      if (lv !== level) { morph = level >= 0 && !isStill() ? { from: level, t: 0 } : null; level = lv }
      let e = 1
      if (morph) { morph.t = Math.min(1, morph.t + dt / .24); e = 1 - (1 - morph.t) ** 3; busy = true }
      const L = levels[lv]
      shown.length = 0
      if (L) {
        const g = L.grid, pad = 60 / s, cell = g.cell
        const a0 = clamp(Math.floor((-ox / s - pad) / cell), 0, g.cols - 1), a1 = clamp(Math.floor(((W - ox) / s + pad) / cell), 0, g.cols - 1), b0 = clamp(Math.floor((-oy / s - pad) / cell), 0, g.rows - 1), b1 = clamp(Math.floor(((HH - oy) / s + pad) / cell), 0, g.rows - 1)
        for (let b = b0; b <= b1; b++) for (let q = b * g.cols + a0; q <= b * g.cols + a1; q++) for (let j = g.start[q]; j < g.start[q + 1]; j++) {
          const i = g.items[j]
          let x = L.x[i], y = L.y[i]
          if (morph && morph.from < lv) {
            let u = i
            for (let k = lv; k > morph.from; k--) u = levels[k].up[u]
            const P = levels[morph.from]
            x = P.x[u] + (x - P.x[u]) * e; y = P.y[u] + (y - P.y[u]) * e
          }
          shown.push({ i, x: x * s + ox, y: y * s + oy, n: L.c[i], m: L.m[i], p: L.p[i] })
        }
        shown.sort((a, b) => a.y - b.y)
      }
      // Town names sit under the bubbles and step aside when something covers them.
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
      ctx.font = '700 15px Fredoka, Nunito, sans-serif'
      const taken = me ? [{ x: me.x * s + ox, y: me.y * s + oy, w: 22 }] : []
      for (const t of names) {
        if (!t.w) t.w = ctx.measureText(t.name).width / 2 + 5
        const x = t.x * s + ox, y = t.y * s + oy
        let want = x > t.w + 2 && x < W - t.w - 2 && y > 12 && y < HH - 12 ? 1 : 0
        if (want) for (const q of taken) if (Math.abs(q.x - x) < q.w + t.w + 8 && Math.abs(q.y - y) < 24) { want = 0; break }
        if (want) for (const q of shown) { const r = q.n > 1 ? radius(q.n) : 21, cy = q.n > 1 ? q.y : q.y - 32; if (Math.abs(q.x - x) < r + t.w && Math.abs(cy - y) < (q.n > 1 ? r : 34) + 8) { want = 0; break } }
        if (want) taken.push({ x, y, w: t.w })
        if (isStill()) t.a = want; else if (Math.abs(t.a - want) > .01) { t.a += (want - t.a) * (1 - Math.exp(-12 * dt)); busy = true } else t.a = want
        if (t.a < .02) continue
        ctx.globalAlpha = t.a; ctx.strokeStyle = '#0c1a40'; ctx.lineWidth = 5; ctx.strokeText(t.name, x, y); ctx.fillStyle = '#fff'; ctx.fillText(t.name, x, y)
      }
      ctx.globalAlpha = 1
      const pop = morph && morph.from > lv ? .6 + .4 * e : 1
      if (keys && document.activeElement === canvas) {
        const cx = (W - inset.r) / 2, cy = (HH - inset.b) / 2
        let best = 110 * 110, was = aim
        aim = -1
        for (const q of shown) { const d = (q.x - cx) ** 2 + (q.y - (q.n > 1 ? 0 : 26) - cy) ** 2; if (d < best) { best = d; aim = q.i } }
        if (aim !== was) tellAim()
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; cross(cx, cy); ctx.strokeStyle = NAVY; ctx.lineWidth = 3; cross(cx, cy)
      } else aim = -1
      for (const q of shown) {
        if (q.p >= 0 && q.p === sel) continue
        const big = pop * (q.i === hover ? 1.1 : 1)
        if (q.n > 1) ctx.drawImage(bubble(q.n, q.m), q.x - 38 * big, q.y - 38 * big, 76 * big, 76 * big)
        else ctx.drawImage(pin(D.k[q.p]), q.x - 26 * big, q.y - 58 * big, 52 * big, 64 * big)
        if (q.i === aim) { ctx.strokeStyle = '#ffbf47'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(q.x, q.n > 1 ? q.y : q.y - 34, (q.n > 1 ? radius(q.n) : 22) + 6, 0, 7); ctx.stroke() }
      }
      if (me) {
        const x = me.x * s + ox, y = me.y * s + oy
        ctx.fillStyle = '#ffffff55'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill()
        ctx.fillStyle = '#ff3d71'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.stroke()
      }
      if (sel >= 0) {
        const [a, b] = spot(sel), x = a * s + ox, y = b * s + oy
        ctx.fillStyle = '#ffffff66'; ctx.beginPath(); ctx.arc(x, y - 44, 38, 0, 7); ctx.fill()
        ctx.drawImage(pin(D.k[sel]), x - 36, y - 80, 72, 88.6)
      }
      if (morph && morph.t === 1) morph = null
      return busy
    }
    function cross(x, y) { ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.stroke() }
    let aimTimer = 0
    function tellAim() {
      clearTimeout(aimTimer)
      aimTimer = later(() => { const q = shown.find(q => q.i === aim); if (q) say(q.n > 1 ? `${places(q.n)} here. Press Enter to look closer.` : `${D.pts[q.p][3]}. Press Enter to open.`) }, 450)
    }

    /* ----- Fingers, mouse, wheel and keys ----- */
    const fingers = new Map()
    let moved = 0, path = [], lastTap = 0, tapX = 0, tapY = 0, gap = 0, downAt = 0, scrolled = 0
    const at = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
    const under = (x, y) => {
      let best = null, bd = 1e9
      for (const q of shown) {
        const d = Math.hypot(q.x - x, (q.n > 1 ? q.y : q.y - 32) - y)
        if (d < (q.n > 1 ? Math.max(24, radius(q.n) + 3) : 27) && d < bd) { bd = d; best = q }
      }
      return best
    }
    on(canvas, 'pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button) return
      canvas.setPointerCapture(e.pointerId)
      keys = false; fly = zoomTo = glide = null
      const [x, y] = at(e)
      fingers.set(e.pointerId, { x, y })
      if (fingers.size === 1) { moved = 0; path = []; downAt = e.timeStamp } else { moved = 99; const [a, b] = [...fingers.values()]; gap = Math.hypot(a.x - b.x, a.y - b.y) }
      draw()
    })
    on(canvas, 'pointermove', e => {
      const f = fingers.get(e.pointerId), [x, y] = at(e)
      if (!f) {
        if (e.pointerType === 'mouse') { const h = under(x, y)?.i ?? -1; if (h !== hover) { hover = h; canvas.style.cursor = h < 0 ? '' : 'pointer'; draw() } }
        return
      }
      if (fingers.size === 1) {
        moved += Math.hypot(x - f.x, y - f.y)
        if (moved > 7) { ox += x - f.x; oy += y - f.y; fence(); canvas.classList.add('at-grab'); path.push([e.timeStamp, x, y]); if (path.length > 12) path.shift() }
        f.x = x; f.y = y
      } else {
        const [a, b] = [...fingers.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
        f.x = x; f.y = y
        const nx = (a.x + b.x) / 2, ny = (a.y + b.y) / 2, d = Math.hypot(a.x - b.x, a.y - b.y)
        ox += nx - mx; oy += ny - my
        if (gap > 0) zoomAt(s * d / gap, nx, ny)
        gap = d
      }
      draw()
    })
    const lift = e => {
      if (!fingers.delete(e.pointerId)) return
      canvas.classList.remove('at-grab')
      if (fingers.size) { path = []; const [a, b] = [...fingers.values()]; gap = b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; return }
      if (e.type === 'pointercancel') return
      const [x, y] = at(e)
      if (moved <= 7 && e.timeStamp - downAt < 700) return tap(x, y, e.timeStamp)
      const recent = path.filter(p => e.timeStamp - p[0] < 90)
      if (recent.length > 1 && !isStill()) {
        const [t, a, b] = recent[0], [t2, a2, b2] = recent[recent.length - 1], w = Math.max(8, t2 - t) / 1000
        const vx = (a2 - a) / w, vy = (b2 - b) / w, v = Math.hypot(vx, vy), k = v > 3200 ? 3200 / v : 1
        if (v > 60) { glide = { x: vx * k, y: vy * k }; draw() }
      }
    }
    on(canvas, 'pointerup', lift); on(canvas, 'pointercancel', lift)
    on(canvas, 'pointerleave', () => { if (hover >= 0) { hover = -1; draw() } })
    function tap(x, y, t) {
      const twice = t - lastTap < 320 && Math.hypot(x - tapX, y - tapY) < 34
      tapX = x; tapY = y
      const q = under(x, y)
      if (q) { lastTap = 0; return open(q) }
      if (twice) { lastTap = 0; return zoomBy(2.2, x, y) }
      lastTap = t
      if (sel >= 0 && Math.hypot(sx(sel) - x, sy(sel) - 44 - y) < 38) return
      if (mode === 'place' || mode === 'stack') shut()
    }
    const sx = i => D.x[i] * s + ox, sy = i => D.y[i] * H * s + oy
    function open(q) {
      if (q.n === 1) return place(q.p)
      // Follow this bubble down through the levels until it splits.
      let inside = new Uint8Array(levels[level].n), best = -1
      inside[q.i] = 1
      for (let k = level + 1; k <= LEVELS; k++) {
        const L = levels[k], next = new Uint8Array(L.n)
        let c = 0
        for (let i = 0; i < L.n; i++) if (inside[L.up[i]]) { next[i] = 1; c++ }
        if (c > 1 && best < 0) best = k
        inside = next
      }
      const base = levels[LEVELS], ids = []
      for (let i = 0; i < base.n; i++) if (inside[i]) ids.push(base.p[i])
      let a = 1, b = 0, c = 9, d = 0
      for (const i of ids) { const [x, y] = spot(i); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y) }
      const span = Math.max(b - a, d - c)
      if (best < 0 || best >= LEVELS || span * 56756 < 18 || s >= SMAX * .97) return stack(ids)
      const ns = Math.max(S0 * 2 ** (best / 2) * 1.05, Math.min((W - inset.r - 120) / span, (HH - inset.b - 130) / span, 20000))
      if (mode === 'place' || mode === 'stack') shut(true)
      flyTo((a + b) / 2, (c + d) / 2, Math.max(ns, s * 1.3))
      say(`Zooming in on ${places(q.n)}.`)
    }
    on(window, 'scroll', () => { scrolled = performance.now() }, { passive: true })
    on(canvas, 'wheel', e => {
      // Lets a page scroll carry on over the map, and never holds the page once the zoom has run out.
      if (!e.ctrlKey && performance.now() - scrolled < 220) return
      const px = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? HH : 1), goal = zoomTo ? zoomTo.s : s
      if (px > 0 && goal <= smin() * 1.001 || px < 0 && goal >= SMAX * .999) { if (e.ctrlKey) e.preventDefault(); return }
      e.preventDefault()
      const [x, y] = at(e)
      zoomBy(Math.exp(clamp(-px * (e.ctrlKey ? .012 : .0022), -.7, .7)), x, y)
    }, { passive: false })
    on(canvas, 'keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const step = e.shiftKey ? 260 : 110
      const act = { ArrowLeft: () => nudge(-step, 0), ArrowRight: () => nudge(step, 0), ArrowUp: () => nudge(0, -step), ArrowDown: () => nudge(0, step), '+': () => zoomBy(1.6), '=': () => zoomBy(1.6), '-': () => zoomBy(1 / 1.6), _: () => zoomBy(1 / 1.6), 0: () => home(), Home: () => home(), l: () => showList(true), L: () => showList(true), Enter: hit, ' ': hit }[e.key]
      if (!act) return
      e.preventDefault(); keys = true; act()
    })
    function hit() { const q = shown.find(q => q.i === aim); if (q) open(q); else say('Nothing in the middle yet. Move the map with the arrow keys.') }
    on(canvas, 'focus', () => { if (canvas.matches(':focus-visible')) { keys = true; draw() } })
    on(canvas, 'blur', () => { keys = false; draw() })
    const home = () => flyTo(.5, H / 2, smin())
    on($('.at-zoom'), 'click', e => { const z = e.target.closest('button')?.dataset.z; if (z) z === 'all' ? home() : zoomBy(z === 'in' ? 1.9 : 1 / 1.9) })
    on(el, 'keydown', e => { if (e.key === 'Escape' && mode && !side.hidden) { e.stopPropagation(); shut() } })

    /* ----- Side card: one place, a pile of places, or near me ----- */
    let opener = null, trail = null
    const wide = () => getComputedStyle(side).position !== 'fixed'
    function dock() {   // room taken by the app's fixed bottom menu
      const nav = document.querySelector('body nav')
      el.style.setProperty('--dock', nav && getComputedStyle(nav).position === 'fixed' ? nav.offsetHeight + 'px' : '0px')
    }
    function reveal(next, html) {
      if (side.hidden) opener = document.activeElement && el.contains(document.activeElement) ? document.activeElement : canvas
      mode = next
      side.innerHTML = html; side.hidden = false; side.scrollTop = 0
      dock()
      side.querySelector('#at-side-title')?.focus({ preventScroll: true })
      room()
    }
    function room() {   // how much of the map the card covers
      inset.r = inset.b = 0
      if (side.hidden || stage.hidden) return
      const a = stage.getBoundingClientRect(), b = side.getBoundingClientRect()
      const beside = b.left > a.left + a.width * .35
      if (beside) inset.r = Math.max(0, a.right - b.left)
      if (wide()) return
      const max = document.documentElement.scrollHeight - innerHeight, to = clamp(scrollY + a.top - 8, 0, max), top = a.top - (to - scrollY)
      if (Math.abs(to - scrollY) > 4) scrollTo({ top: to, behavior: isStill() ? 'auto' : 'smooth' })
      if (!beside) inset.b = clamp(top + a.height - b.top, 0, a.height * .62)
    }
    function shut(quiet) {
      if (side.hidden) return
      const back = opener
      side.hidden = true; side.innerHTML = ''; mode = ''; sel = -1; trail = opener = null
      const cx = ((W - inset.r) / 2 - ox) / s, cy = ((HH - inset.b) / 2 - oy) / s
      inset.r = inset.b = 0
      if (!quiet) { flyTo(clamp(cx, 0, 1), clamp(cy, 0, H), s, 260); (back?.isConnected ? back : stage.hidden ? listBox.querySelector('h2') : canvas).focus({ preventScroll: true }) }
      draw()
    }
    const closeBtn = `<button type="button" class="at-x" data-do="shut" aria-label="Close">${ic('x')}</button>`
    const far = m => m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`
    const metres = i => me ? Math.hypot((D.pts[i][0] - me.lng) * 111290, (D.pts[i][1] - me.lat) * 110574) : 0
    // Real paths wind about, so walking time allows 30% extra at a child's pace of 4 km an hour.
    const stroll = i => { const m = metres(i), t = Math.max(1, Math.round(m * 1.3 / 67)); return t > 45 ? `${far(m)} away. Take a bus or train.` : `About ${t} min walk (${far(m)} away)` }
    const link = (href, icon, text, cls = '') => `<a class="at-btn ${cls}" href="${href}" target="_blank" rel="noopener">${ic(icon)}<span>${text}</span></a>`
    function place(i, from) {
      const p = D.pts[i], id = ORDER[D.k[i]], c = cat(id), x = p[7] || {}, src = D.sources[p[6]], where = p[1] + ',' + p[0]
      trail = from || trail; sel = i
      const site = web(x.u), photo = web(x.p), video = web(c.video?.url), post = p[5] && !String(p[4]).includes(p[5]) ? ' ' + p[5] : ''
      reveal('place', `<div class="at-card" style="--c:${c.color}">
        <div class="at-bar">${trail ? `<button type="button" class="at-back" data-do="back">${ic('back')}Back</button>` : `<span class="at-tag"><i>${catIcon(id)}</i>${esc(c.label)}</span>`}${closeBtn}</div>
        <div class="at-scroll">
          <h2 id="at-side-title" tabindex="-1">${esc(p[3])}</h2>
          ${x.n ? `<p class="at-note">${ic('note')}<span>${esc(x.n)}</span></p>` : ''}
          ${p[4] && p[4] !== p[3] || post ? `<p class="at-addr">${esc(p[4] === p[3] ? '' : p[4])}${esc(post)}</p>` : ''}
          ${me ? `<p class="at-dist">${ic('walk')}${stroll(i)}</p>` : ''}
          ${trail ? `<span class="at-tag"><i>${catIcon(id)}</i>${esc(c.label)}</span>` : ''}
          <h3>What goes in</h3>
          ${x.a?.length ? `<ul class="at-chips">${x.a.map(a => `<li>${esc(cap(a))}</li>`).join('')}</ul>` : `<p>${esc(c.say)} Check the label on the bin to see what it takes.</p>`}
          ${c.prep.length ? `<h3>Get it ready</h3><ol class="at-steps">${c.prep.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
          ${c.no.length ? `<h3>Leave these out</h3><ul class="at-no">${c.no.map(t => `<li>${ic('x')}${esc(t)}</li>`).join('')}</ul>` : ''}
          ${x.h ? `<p class="at-hours">${ic('clock')}<span><b>Open:</b> ${esc(x.h)}</span></p>` : ''}
          <div class="at-more">
            ${link(`https://www.google.com/maps/dir/?api=1&amp;destination=${where}&amp;travelmode=transit`, 'bus', 'Go by bus or train')}
            ${link(`https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=${where}`, 'eye', 'Look around')}
            ${photo ? link(photo, 'photo', 'See a photo') : ''}
            ${video ? link(video, 'play', 'Watch: ' + esc(c.video.title) + (c.video.by ? ` <small>by ${esc(c.video.by)}</small>` : '')) : ''}
            ${site ? link(site, 'out', 'Official page') : ''}
          </div>
          ${src ? `<p class="at-src">From: ${web(src.url) ? `<a href="${web(src.url)}" target="_blank" rel="noopener">${esc(src.name)}</a>` : esc(src.name)}${src.date ? `, ${nice(src.date)}` : ''}. Places can change, so check first.</p>` : ''}
        </div>
        <div class="at-go"><p>${ic('two')}Go with a grown-up. Check the start in Google Maps.</p>
          <div>${link(`https://www.google.com/maps/dir/?api=1&amp;destination=${where}&amp;travelmode=walking`, 'walk', 'Take me there', 'at-main-btn')}<button type="button" class="at-btn at-done">${ic('tick')}<span>My diary</span></button></div></div>
      </div>`)
      if (!stage.hidden) { const [a, b] = spot(i); const near = Math.max(s, T ? 7000 : 5000); flyTo(a, b - 34 / near, near) }
    }
    const row = i => { const p = D.pts[i], id = ORDER[D.k[i]]; return `<li><button type="button" data-p="${i}" style="--c:${cat(id).color}"><i>${catIcon(id)}</i><span><b>${esc(p[3])}</b><small>${me ? stroll(i) : esc(p[4] !== p[3] && p[4] || cat(id).label)}</small></span></button></li>` }
    function stack(ids) {
      trail = null; sel = -1; backTo = () => stack(ids)
      reveal('stack', `<div class="at-card"><div class="at-bar"><span class="at-tag">Same spot</span>${closeBtn}</div><div class="at-scroll"><h2 id="at-side-title" tabindex="-1">${places(ids.length)} here</h2><p>Tap one to see what goes in.</p><ul class="at-rows">${ids.slice(0, 40).map(row).join('')}</ul></div></div>`)
    }
    let backTo = null, asked = 0
    const pickText = () => item ? cap(item.word) : picked ? cat(picked).label : 'everything'
    const townPick = id => `<label for="${id}">Pick your town</label><select id="${id}" class="at-town"><option value="">Choose a town</option>${TOWNS.map(t => t[0]).sort().map(t => `<option${me?.name === t ? ' selected' : ''}>${t}</option>`).join('')}</select>`
    // What to say when a choice has no pins: the rubbish bin, an official finder, or a grown-up.
    function help(head, end) {
      if (item?.unknown) return `${head}We don’t know this one yet${end}<p>Try another word or tap a picture.</p>`
      if (item?.word === 'broken bulb') return `${head}Stay away from the pieces${end}<p>Let a grown-up handle them.</p>`
      if (item?.word === 'broken toy') return `${head}Does it use power?${end}<p>Yes? Ask a grown-up to find a bin for electric toys. If it has no power parts and cannot be fixed, it goes in the rubbish bin.</p>${link('https://alba-ewaste.sg/types-e-waste/', 'out', 'Electric toy guide', 'at-main-btn')}`

      const v = finder(picked), bin = item && !item.cat
      const [title, text] = bin ? ['No recycling spot for this one', 'It goes in the rubbish bin at home.']
        : v ? [picked === 'return' ? 'Find a machine near you' : 'No walk-in place yet', v.how]
        : ['No walk-in place yet', D.n ? 'Ask a grown-up to help you find one.' : 'The places are still loading. Try again soon.']
      return `${head}${title}${end}<p>${esc(text)}</p>${!bin && v ? link(web(v.url), 'out', picked === 'return' ? 'Open the finder' : 'Open the page', 'at-main-btn') : ''}`
    }
    function noPlace() {
      trail = null; sel = -1; backTo = noPlace
      reveal('near', `<div class="at-card"><div class="at-bar"><span class="at-tag">${ic('me')}Near me</span>${closeBtn}</div><div class="at-scroll">${help('<h2 id="at-side-title" tabindex="-1">', '</h2>')}</div></div>`)
      draw()
    }
    function nearMe(note = '', code = '') {
      if (!list.length) return noPlace()
      trail = null; sel = -1; backTo = () => me ? closest() : nearMe()
      const or = '<div class="at-or">or</div>', find = `<button type="button" class="at-btn${note ? '' : ' at-main-btn'}" data-do="gps">${ic('me')}<span>${note ? 'Try my location again' : 'Use my location'}</span></button>
        <p class="at-safe">Your spot stays on this device. We never save it or send it.</p>`
      const type = `${townPick('at-town1')}
        <form class="at-post"><label for="at-code">Type a postal code</label><div><input id="at-code" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="6 numbers" value="${esc(code)}"><button type="submit" class="at-btn">Go</button></div></form>`
      reveal('near', `<div class="at-card"><div class="at-bar"><span class="at-tag">${ic('me')}Near me</span>${closeBtn}</div><div class="at-scroll">
        <h2 id="at-side-title" tabindex="-1">Where are you?</h2>
        ${note ? `<p class="at-warn" role="alert">${note}</p>${type}${or}${find}` : find + or + type}</div></div>`)
    }
    function gps() {
      const mine = ++asked, b = side.querySelector('[data-do=gps] span')
      if (!navigator.geolocation) return nearMe('This device cannot share its location. Pick a town or type a postal code.')
      if (b) b.textContent = 'Looking for you...'
      const ok = () => alive && mine === asked && mode === 'near'
      navigator.geolocation.getCurrentPosition(r => {
        if (!ok()) return
        const { latitude: a, longitude: o } = r.coords
        if (o < WEST || o > WEST + LNG || a > NORTH || a < NORTH - LAT) return nearMe('You seem to be outside Singapore. Pick a town to explore.')
        here(a, o, 'you')
      }, e => { if (ok()) nearMe(e.code === 1 ? 'No problem, your location stays private. Pick a town or type a postal code.' : 'We could not find you. Pick a town or type a postal code.') }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 })
    }
    function here(lat, lng, name, guess = '') {
      asked++   // a late location answer must not replace the spot just chosen
      me = { lat, lng, name, guess, x: (lng - WEST) / LNG, y: (NORTH - lat) / LAT * H }
      if (listBox.hidden) closest(); else { shut(true); freshList(); listBox.querySelector('h2').focus({ preventScroll: true }); say('The list now starts near ' + (name === 'you' ? 'you' : name) + '.') }
    }
    function byDistance(o, n) {
      // The artwork stretches the island. Use the displayed distance for a known origin.
      const distance = me && o === me ? metres : i => (D.x[i] - o.x) ** 2 + (D.y[i] * H - o.y) ** 2
      return Array.from(list, i => [i, distance(i)]).sort((a, b) => a[1] - b[1]).slice(0, n).map(a => a[0])
    }
    function closest() {
      if (!list.length) return noPlace()
      const top = byDistance(me, 5)
      trail = null; sel = -1; backTo = closest
      reveal('near', `<div class="at-card"><div class="at-bar"><span class="at-tag">${ic('me')}Near ${esc(me.name)}</span>${closeBtn}</div><div class="at-scroll">
        <h2 id="at-side-title" tabindex="-1">${top.length} closest</h2>
        <p>For: ${esc(pickText())}.${me.guess ? ' ' + me.guess : ''}</p>
        <ol class="at-rows">${top.map(row).join('')}</ol>
        <p class="at-safe">Distances are straight lines. Walking times are a guess. In Google Maps, check where your walk starts.</p>
        <button type="button" class="at-btn" data-do="ask">Change my spot</button></div></div>`)
      if (!stage.hidden) fit(top, 650, me); else draw()
    }
    function postal(code) {
      if (!/^\d{6}$/.test(code)) return nearMe('A Singapore postal code has 6 numbers, like 529510.', code)
      for (const n of [6, 4, 3]) {
        const f = D.pts.filter(p => String(p[5] || '').padStart(6, '0').slice(0, n) === code.slice(0, n) && p[5])
        if (f.length) { const mid = k => f.map(p => p[k]).sort((a, b) => a - b)[f.length >> 1]; return here(mid(1), mid(0), code, n === 6 ? '' : 'We do not have that exact code, so this spot is a guess from codes close to it.') }
      }
      nearMe('We do not know that postal code. Try your town instead.', code)
    }

    /* ----- List view, the same places without the map ----- */
    let many = 20
    function freshList() {
      delete listBox.dataset.stale
      if (listBox.hidden) return
      if (!list.length) { listBox.innerHTML = `<div class="at-help">${help('<h2 tabindex="-1">', '</h2>')}</div>`; return }
      const c = me || { x: (W / 2 - ox) / s || .5, y: (HH / 2 - oy) / s || H / 2 }, ids = byDistance(c, many)
      listBox.innerHTML = `<div class="at-from"><h2 tabindex="-1">${places(list.length)}</h2><p>${me ? `Closest to ${esc(me.name)} first. ${me.guess || ''}` : 'Pick your town to see the closest places first.'}</p><div>${townPick('at-town2')}</div></div>
        <ol class="at-rows">${ids.map(row).join('')}</ol>${list.length > many ? `<button type="button" class="at-btn" data-do="more">Show 20 more</button>` : ''}`
    }
    function showList(yes) {
      shut(true)
      stage.hidden = yes; listBox.hidden = !yes; many = 20
      const b = $('.at-view'); b.setAttribute('aria-pressed', yes); b.querySelector('span').textContent = yes ? 'Map' : 'List'; b.querySelector('svg').outerHTML = ic(yes ? 'map' : 'list')
      if (yes) { freshList(); listBox.querySelector('h2').focus({ preventScroll: true }); bring() } else { size(); if (me) closest(); else draw() }
    }

    /* ----- Choosing a thing ----- */
    function pick(id, it = null, first = false) {
      picked = id || null; item = it
      const bin = !!it && !it.cat
      $('.at-buddy .at-done').hidden = bin
      const r = bin ? { list: [], sure: true } : choose(D, picked, it)
      list = r.list; sure = r.sure
      const key = (picked || '') + '/' + (it && !it.whole ? it.word : '')
      levels = D.trees.get(key + H)
      if (!levels) { levels = cluster(D, list, H); if (D.trees.size > 14) D.trees.delete(D.trees.keys().next().value); D.trees.set(key + H, levels) }
      level = -1; morph = null; hover = -1; shown.length = 0; aim = -1
      for (const b of el.querySelectorAll('.at-pick [data-cat]')) b.setAttribute('aria-pressed', String(!bin && b.dataset.cat === (picked || '')))
      const c = picked && cat(picked), alts = it ? (it.alt || []).filter(a => BASIC[a] && a !== picked) : [], serves = serve()
      $('.at-now').innerHTML = `${c ? `<i style="--c:${c.color}">${catIcon(picked)}</i>` : ''}<div><h2 tabindex="-1">${bin ? esc(cap(it.word)) + (it.unknown || it.advice ? '' : ': general waste') : esc(it && !it.whole ? cap(it.word) : c ? c.label : 'All recycling places')}</h2>
        <p>${bin ? '' : `<b>${it && !it.whole ? esc(c.label) + ', ' : ''}${list.length ? places(list.length) : cap(finder(picked) ? 'find one online' : 'no walk-in place yet')}.</b> `}${esc(it?.tip || c?.say || 'Tap a bubble to zoom in. Tap a pin to open it.')}${sure ? '' : ' Not every place takes this one, so check its card first.'}</p>
        ${it?.returnFinder ? '<div class="at-alts"><a style="color:#c0ff51;font-weight:800" href="https://returnright.sg/" target="_blank" rel="noopener">Deposit Mark? Find a return machine ↗</a></div>' : ''}
        ${alts.length ? `<div class="at-alts"><span>Or try</span>${alts.map(a => `<button type="button" data-alt="${a}" style="--c:${cat(a).color}">${esc(cat(a).label)}</button>`).join('')}</div>` : ''}${picked && serves && list.length && list.length < 10 ? `<div class="at-alts"><span>Or</span><button type="button" data-do="serves" style="--c:${c.color}">Get it collected</button></div>` : ''}</div>`
      $('.at-near').hidden = bin
      $('.at-view').hidden = bin
      canvas.tabIndex = bin ? -1 : 0
      const none = $('.at-none')
      none.hidden = list.length > 0
      none.innerHTML = list.length ? '' : help('<strong>', '</strong>')
      if (first) return
      many = 20
      if (!bin && mode === 'near' && me) closest()
      else { shut(true); if (!stage.hidden) me && list.length ? fit(byDistance(me, 5), 650, me) : fit(list, 650) }
      freshList()
      if (document.activeElement === document.body) $('.at-now h2').focus({ preventScroll: true })   // the thing just pressed has gone
      bring()
    }
    function bring() {   // on a phone the map sits below the pictures, so scroll it up
      const top = $('.at-panel').getBoundingClientRect().top
      if (top > innerHeight * .5 || top < -200) scrollTo({ top: scrollY + top - 10, behavior: isStill() ? 'auto' : 'smooth' })
    }
    let allServe = false
    function serve() {
      const all = (G.services || []).filter(v => item && !item.cat ? false : !picked || v.cat === picked), box = $('.at-serve'), some = allServe ? all : all.slice(0, 3)
      box.hidden = !all.length
      box.innerHTML = all.length ? `<h2 tabindex="-1">${picked === 'return' ? `${ic('find')}Find a machine</h2><p>The official finder knows where they all are.</p>` : `${ic('truck')}Someone can collect it</h2><p>For big or tricky things. A grown-up books it first.</p>`}<ul>${some.map(v => {
        const c = cat(v.cat), tel = String(v.phone || '').replace(/\D/g, '')
        return `<li style="--c:${c.color}"><i>${catIcon(v.cat)}</i><div><h3>${esc(v.name)}</h3><p><b>${esc(v.what)}</b></p><p>${esc(v.how)}</p><p class="at-links">${web(v.url) ? `<a href="${web(v.url)}" target="_blank" rel="noopener" aria-label="${picked === 'return' ? 'Open the finder' : 'Open the page'}: ${esc(v.name)}">${picked === 'return' ? 'Open the finder' : 'Open the page'}</a>` : ''}${tel.length > 7 ? `<a href="tel:${String(v.phone).startsWith('+') ? '+' : tel.length === 8 ? '+65' : ''}${tel}">${esc(v.phone)}</a>` : esc(v.phone || '')}</p></div></li>`
      }).join('')}</ul>${all.length > some.length ? `<button type="button" class="at-btn" data-do="serve">Show all ${all.length}</button>` : ''}` : ''
      return all.length
    }

    /* ----- Search box ----- */
    let found = [], mark = -1
    function drop(openIt) { hits.hidden = !openIt; input.setAttribute('aria-expanded', String(openIt)); if (!openIt) { mark = -1; input.removeAttribute('aria-activedescendant') } }
    function lookup() {
      const text = input.value.trim()
      $('.at-clear').hidden = !input.value
      if (!text) { found = []; return drop(false) }
      found = findItems(text); mark = found.length ? 0 : -1
      hits.innerHTML = found.length ? found.map((f, i) => {
        const c = f.item.cat && cat(f.item.cat)
        return `<li role="option" id="at-hit${i}" data-i="${i}" aria-selected="${i === mark}"><i style="--c:${c ? c.color : '#d6deef'}">${c ? catIcon(f.item.cat) : ic('x')}</i><span><b>${esc(cap(f.item.word))}</b><small>${f.item.whole ? 'Show all of these' : c ? esc(c.label) : f.item.advice ? 'Get a grown-up' : 'General waste'}${f.via ? `, also called ${esc(f.via)}` : ''}</small></span></li>`
      }).join('') : '<li class="at-nohit" role="option" aria-disabled="true" aria-selected="false">We do not know that one yet. Try another word, or tap a picture.</li>'
      drop(true)
      if (mark >= 0) input.setAttribute('aria-activedescendant', 'at-hit0'); else input.removeAttribute('aria-activedescendant')
    }
    function take(i) { const f = found[i]; if (!f) return; input.value = cap(f.item.word); $('.at-clear').hidden = false; drop(false); input.blur(); pick(f.item.cat, f.item) }
    const unknown = () => pick(null, { word: 'Unknown item', cat: null, unknown: true, tip: 'Ask a grown-up before you put it in a bin.' })
    on(input, 'input', lookup); on(input, 'focus', () => { if (input.value) { input.select(); lookup() } }); on(input, 'blur', () => drop(false))
    on(input, 'keydown', e => {
      if (e.key === 'Escape') { if (!hits.hidden) { e.stopPropagation(); drop(false) } return }
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault()
        if (hits.hidden) lookup()
        if (mark >= 0) return take(mark)
        if (!input.value.trim()) return
        drop(false)
        input.blur()
        return unknown()
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !found.length) return
      e.preventDefault()
      if (hits.hidden) return lookup()
      mark = (mark + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length
      hits.querySelectorAll('li').forEach((li, i) => li.setAttribute('aria-selected', String(i === mark)))
      input.setAttribute('aria-activedescendant', 'at-hit' + mark)
      hits.children[mark].scrollIntoView({ block: 'nearest' })
    })
    on(hits, 'pointerdown', e => e.preventDefault())
    on(hits, 'click', e => { const li = e.target.closest('[data-i]'); if (li) take(+li.dataset.i) })
    const wipe = () => { input.value = ''; $('.at-clear').hidden = true; drop(false) }
    on($('.at-clear'), 'click', () => { wipe(); pick(null); input.focus() })

    /* ----- Everything else you can press ----- */
    on(el, 'click', e => {
      const b = e.target.closest('button')
      if (!b) return
      if (b.matches('.at-pick [data-cat]')) { wipe(); return pick(b.dataset.cat === picked ? null : b.dataset.cat) }
      if (b.dataset.alt) { const t = item; return pick(b.dataset.alt, t && { ...t, cat: b.dataset.alt, alt: [t.cat, ...t.alt].filter(a => a !== b.dataset.alt), tip: '' }) }
      if (b.matches('.at-near, .at-view') && input.value.trim() && !found.length && !item?.unknown) return unknown()
      if (b.matches('.at-near')) return me ? closest() : nearMe()
      if (b.matches('.at-view')) return showList(listBox.hidden)
      if (b.matches('.at-done')) return go('missions', 'diary')
      if (b.dataset.p) return place(+b.dataset.p, side.contains(b) ? backTo : null)
      const act = { shut: () => shut(), back: () => { const f = trail; trail = null; f?.() }, gps, ask: () => nearMe(), more: () => { const was = many; many += 20; freshList(); listBox.querySelectorAll('.at-rows button')[was]?.focus({ preventScroll: true }) }, serves: () => { const h = $('.at-serve h2'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' }) }, serve: () => { allServe = true; serve(); $('.at-serve').querySelectorAll('a')[0]?.focus({ preventScroll: true }) } }[b.dataset.do]
      if (act) act()
    })
    on(el, 'change', e => { if (e.target.matches('.at-town')) { const t = TOWNS.find(t => t[0] === e.target.value); if (t) here(t[1], t[2], t[0]) } })
    on(el, 'submit', e => { e.preventDefault(); if (e.target.matches('.at-post')) postal(side.querySelector('#at-code').value.replace(/\s/g, '')) })

    /* ----- Size and start ----- */
    function size() {
      const w = stage.clientWidth, h = stage.clientHeight
      if (!w || !h) return
      const nd = Math.min(2, devicePixelRatio || 1), cx = W ? (W / 2 - ox) / s : 0, cy = W ? (HH / 2 - oy) / s : 0, first = !W
      if (w === W && h === HH && nd === dpr) return
      if (nd !== dpr) stamps.clear()
      const whole = W && s <= smin() * 1.05
      W = w; HH = h; dpr = nd
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      dock(); if (!first && !side.hidden && wide()) room()
      if (first || whole) fit(list, 0); else { s = clamp(s, smin(), SMAX); ox = W / 2 - cx * s; oy = HH / 2 - cy * s; fence() }
      cancelAnimationFrame(raf); frame(performance.now())   // repaint now, so a resize never flashes blank
    }
    const watch = new ResizeObserver(size)
    // Keep the guide's acceptance terms while displaying the Explore product name.
    const destinations = {
      phone: ['old phone','Phone','Back up and erase your data. Use a bin that accepts phones.'],
      laptop: ['laptop','Laptop','Erase your data first. Check the opening size before you go.'],
      mouse: ['keyboard','Wireless mouse','Use an ICT collection point. Recycle removable batteries separately.'],
      buds: ['earphones','Wireless earbuds','Bring the charging case too. Leave built-in batteries inside.'],
      lunch: ['takeaway box','Dabao lunch','Empty and rinse the plastic box and lid. Oily packaging and food go in general waste.'],
      noodles: ['plastic bag','Cup noodles · clean film only','Recycle only clean, dry single-material plastic wrap. The lined cup and sachets go in general waste.'],
      coffee: ['plastic bag','Takeaway coffee · carrier','Reuse or recycle the clean, dry plastic carrier. The lined cup goes in general waste.'],
      tea: ['plastic bag','Bubble tea · carrier','Reuse or recycle the clean, dry carrier. Put the lined cup and straw in general waste.'],
      bottle: ['mineral water bottle','Plastic bottle','Empty and rinse unmarked bottles. Keep bottles with a Deposit Mark intact for Return Right.'],
      can: ['soft drink can','Drink can','Empty and rinse unmarked cans. Keep cans with a Deposit Mark intact for Return Right.'],
      carton: ['milk carton','Drink carton','Empty, rinse and flatten the carton before recycling.'],
      bag: ['plastic bag','Plastic bag'],
      bear: ['soft toy','Bear plushie','Donate only clean, intact bears. Confirm the charity accepts soft toys first.']
    }
    const route = Object.hasOwn(destinations, dropOff) && destinations[dropOff]
    const guide = route && G.items.find(i => i.word === route[0])
    const initial = guide ? {...guide, word: route[1], also: [guide.word, ...guide.also], tip: route[2] || guide.tip} : null
    if (initial?.cat === 'ewaste') initial.ictOnly = true
    if (initial?.cat === 'return' && !D.count.return) {
      initial.cat = 'bluebin'
      initial.alt = []
      initial.word += ' · unmarked'
      initial.returnFinder = true
    }
    pick(initial?.cat, initial, true); size(); watch.observe(stage)
    if (initial) {
      $('.at-near').lastChild.textContent = 'Find nearest'
      later(bring, 50)
    }
    on(calm, 'change', draw)
    document.fonts?.load('700 18px Fredoka').then(() => { if (alive) { stamps.clear(); for (const t of names) t.w = 0; draw() } }, () => {})

    return {
      destroy() {
        alive = false; stop.abort(); cancelAnimationFrame(raf); watch.disconnect()
        for (const t of timers) clearTimeout(t)
        for (const t of tiles.values()) if (t.im.src) t.im.src = ''; else t.im.width = 0
        tiles.clear(); stamps.clear(); shown.length = 0; over = null
        canvas.width = canvas.height = 1
        el.remove()
      },
      peek: () => ({ scale: s, level, moving: !!raf, picked, item: item?.word, count: list.length, selected: sel, tiles: tiles.size, held, shown: shown.map(q => ({ x: q.x, y: q.y, n: q.n, name: q.p >= 0 ? D.pts[q.p][3] : '' })) })
    }
  }

  let live = null
  function unmount() { const l = live; live = null; l?.destroy() }
  function mount(root, options) { unmount(); live = create(root, options) }
  window.EcoAtlas = { mount, unmount, peek: () => live?.peek() }   // peek() is for tests only
})()
