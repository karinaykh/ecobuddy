// mountBuddy(root, { name, ask, onEvent, onGo, server, sound }) puts Buddy's chat on any page. See README.md.
import { cleanName, DEFAULT_NAME, fixed, greeting, isWorry, localReply, placeOf, starters, unheard } from './engine.js'
import { loadPlaces, locate, nearest, onlyTown, showOnMap, TOWNS, townIn, townSpot, walk } from './places.js'
import { ask as askBuddy, loadFacts } from './ask.js'
import { LiveVoice } from './voice.js'

const here = new URL('.', import.meta.url)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const INK = '#0c4a20'
// Checked on tinklefriend.sg on 22 Dec 2026. Check the number and hours again before children use this.
const HELPLINE = `<div class="line"><b>Tinkle Friend</b><span>For children in primary school</span><a href="tel:18002744788">Call 1800 2744 788</a><span>Monday to Friday, 2.30pm to 5pm</span><span>Any other time, call <a href="tel:1771">1771</a>. In danger now? Call <a href="tel:999">999</a>.</span></div>`
let myTown = null // the town or spot the child picked. Kept only until the page closes, never saved or sent.

// Things that have their own picture in art/items/.
const PICTURES = { 'milk-carton': 1, 'plastic-bottle': 1, 'drink-can': 1, 'snack-packet': 1, tissue: 1, 'food-container': 1, 'plastic-bag': 1, paper: 1, battery: 1, toy: 1, straw: 1, 'cardboard-box': 1 }
const sign = { // white pictures on the bins
  blue: '<path d="M43 47h14v7l5 7v25a4 4 0 0 1-4 4H42a4 4 0 0 1-4-4V61l5-7z"/>',
  trash: '<path d="M44 50q6 5 12 0l-3 8q14 8 12 22-1 9-15 9t-15-9q-2-14 12-22z"/>',
  ewaste: '<path d="M54 45 36 71h12l-4 20 20-28H52z"/>',
  give: '<path d="M50 88C28 72 32 54 42 54q6 0 8 7 2-7 8-7c10 0 14 18-8 34z"/>',
}
const binColor = { blue: '#1f7cf2', trash: '#66717d', ewaste: '#8a4be0', give: '#f2559a' }
const binPic = id => `<svg viewBox="0 0 100 104" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" fill="${binColor[id]}"><path d="M18 32h64l-6 62a6 6 0 0 1-6 5H30a6 6 0 0 1-6-5z"/><path d="M38 18v-8h24v8"/><rect x="10" y="17" width="80" height="16" rx="7"/></g><g fill="#fff">${sign[id]}</g></svg>`
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const I = {
  camera: ic('<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H7l1.5-2.5h7L17 6h1.5A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><circle cx="12" cy="12.3" r="3.7"/>'),
  mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
  send: ic('<path d="M12 19V5m-6 6 6-6 6 6"/>'), pin: ic('<path d="M12 21.5s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.6"/>'), right: ic('<path d="M4 12h16m-7-7 7 7-7 7"/>'),
  sound: ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'), mute: ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>'),
}

const css = `
:host{display:block;font-family:Fredoka,Nunito,ui-rounded,system-ui,sans-serif;color:${INK};font-weight:600}
*{box-sizing:border-box}[hidden]{display:none!important}
button,input{font:inherit;color:inherit}button{border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:transform .2s,background-color .2s}button:active{transform:scale(.96)}
:focus-visible{outline:3px solid #ff8a1f;outline-offset:3px}svg{display:block}
.app{position:relative;overflow:hidden;isolation:isolate;border-radius:36px;height:clamp(560px,calc(100dvh - 150px),800px);display:grid;grid-template-columns:clamp(190px,25%,300px) 1fr;background:linear-gradient(#cdf5f0,#eafcf5)}
.app:before{content:"";position:absolute;z-index:-1;left:-22%;width:62%;bottom:-150px;height:330px;border-radius:50%;background:linear-gradient(#a5df6b,#7cc955)}
.side{display:flex;flex-direction:column;justify-content:flex-end;padding:22px 0 30px 22px;min-width:0}.me{height:min(380px,58%);width:100%}::slotted(*){display:block;width:100%;height:100%}
.tools{position:absolute;left:20px;top:20px;display:flex;gap:8px}
.voiceNote{position:absolute;top:calc(100% + 5px);left:6px;font-size:13px;color:#33693f;white-space:nowrap}
.tool{height:46px;min-width:46px;border-radius:24px;background:#ffffffb8;display:grid;place-items:center}.tool svg{width:24px}
.chat{display:flex;flex-direction:column;min-width:0;min-height:0;padding:20px 24px 20px 14px;gap:14px}
.log{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;display:flex;flex-direction:column;gap:14px;padding:4px 6px 4px 2px}.log>:first-child{margin-top:auto}
.msg{max-width:min(620px,94%);border-radius:28px;padding:18px 24px;font-size:clamp(20px,1.9vw,26px);line-height:1.25;animation:in .25s ease-out}@keyframes in{from{transform:translateY(12px);opacity:0}}
.msg p{margin:0;text-wrap:pretty}.msg p+p{margin-top:6px}
.buddy{align-self:flex-start;background:#fff;border-bottom-left-radius:8px}.buddy p:not(:first-child){font-size:.86em;color:#33693f}
.child{align-self:flex-end;background:#0f4a22;color:#fff;border-bottom-right-radius:8px}.child img{display:block;width:170px;aspect-ratio:1;border-radius:18px;object-fit:cover}.child:has(img){padding:10px}
.msg.care{background:#ffe27a}.msg.care p{color:${INK}}
.card{display:flex;align-items:center;gap:14px;margin-top:14px;padding:12px 18px;border-radius:22px;background:#e3f8f3;width:fit-content;max-width:100%}
.card figure{margin:0;display:grid;justify-items:center;gap:4px;font-size:17px;line-height:1.1;text-align:center;min-width:0}.card figure>*:first-child{height:84px;width:auto;max-width:120px}.card .emoji{font-size:62px;line-height:84px}.card .go{width:34px;flex:none;color:#2f8a4a}
.parts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:100%}.parts figure>*:first-child{height:58px}.parts b{font-weight:700}
.foot{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-top:14px;font-size:18px}.foot:empty{display:none}
.foot button{background:#bbff55;border-radius:30px;padding:9px 18px;display:flex;align-items:center;gap:8px;min-height:44px}.foot button svg{width:20px}.foot a{color:#33693f;font-size:15px;text-underline-offset:3px;padding:10px 0}
.foot .go2{background:#fff;border:2px solid #0f4a22}.pick{position:relative;display:flex}.pick select{appearance:none;font:inherit;color:inherit;background:#fff;border:2px solid #0f4a22;border-radius:30px;padding:9px 42px 9px 18px;min-height:48px;max-width:100%;cursor:pointer}.pick:after{content:"";position:absolute;right:20px;top:17px;width:9px;height:9px;border:solid #0f4a22;border-width:0 3px 3px 0;transform:rotate(45deg);pointer-events:none}
.spots{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:8px}.spots li{display:flex;gap:12px;align-items:center;background:#e3f8f3;border-radius:20px;padding:10px 14px;font-size:clamp(17px,1.5vw,20px);line-height:1.2}.spots svg{width:30px;flex:none;color:#2f8a4a}.spots b,.spots small{display:block;overflow-wrap:anywhere}.spots small{font-size:15px;color:#33693f;margin-top:3px}.tiny{font-size:15px;color:#33693f;flex-basis:100%}
.line{display:grid;gap:4px;margin-top:14px;padding:14px 18px;border-radius:22px;background:#fff;font-size:17px;width:fit-content;max-width:100%}.line b{font-size:21px}.line>a{background:#0f4a22;color:#fff;border-radius:30px;padding:11px 20px;margin:6px 0;text-decoration:none;font-size:20px;text-align:center}.line span a{color:inherit;font-weight:700;display:inline-block;padding:4px 0}
.dots{display:flex;gap:8px;padding:8px 2px}.dots i{width:13px;height:13px;border-radius:50%;background:#5bb46d;animation:dot 1s infinite alternate}.dots i:nth-child(2){animation-delay:.25s}.dots i:nth-child(3){animation-delay:.5s}@keyframes dot{to{transform:translateY(-7px);opacity:.5}}
.chips{display:flex;flex-wrap:wrap;gap:10px}.chips:empty{display:none}
.chip{background:#ffffffc9;border:2px solid #0f4a22;border-radius:30px;padding:10px 20px;font-size:clamp(17px,1.5vw,20px);min-height:48px;text-align:left;line-height:1.15}
@media(hover:hover){.chip:hover,.round:hover{background:#d9ffa0}.main:hover{background:#17652f}}
.bar{display:flex;align-items:center;gap:8px;background:#fff;border-radius:40px;padding:8px;box-shadow:0 6px 20px #0c4a2018}
.bar:focus-within{box-shadow:0 0 0 3px #0f4a22}
.bar input{flex:1;min-width:0;border:0;outline:0;background:none;font-size:clamp(18px,1.7vw,22px);padding:10px 8px}.bar input::placeholder{color:#5f8a6b;opacity:1}
.round{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;flex:none;background:#e3f8f3}.round svg{width:28px}.main{background:#0f4a22;color:#fff}.round.on{background:#e0245e;color:#fff;animation:pulse 1s infinite alternate}@keyframes pulse{to{box-shadow:0 0 0 9px #e0245e33}}
.cam{position:absolute;inset:0;z-index:2;background:#0c4a20;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;text-align:center;padding:20px;font-size:clamp(21px,2.4vw,28px)}
.view{width:min(420px,78vw,52vh);aspect-ratio:1;border-radius:50%;overflow:hidden;border:8px solid #bbff55;background:#123}.view video{width:100%;height:100%;object-fit:cover}.cam p{margin:0}.cam div:last-of-type{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}.cam.still .view,.cam.still [data-do=snap]{display:none}
.cam button{border-radius:40px;padding:14px 34px;min-height:58px;background:#bbff55;color:${INK}}.cam button+button{background:none;color:#fff;border:2px solid #ffffff88}
@media(max-width:720px){.app{height:calc(100dvh - 158px - env(safe-area-inset-bottom));min-height:355px;grid-template-columns:1fr;grid-template-rows:auto 1fr;border-radius:26px}.app:before{left:-20%;width:140%;bottom:-210px}
.side{height:104px;padding:10px 0 0 12px;flex-direction:row;justify-content:flex-start;align-items:flex-end}.me{width:92px;height:94px}.tools{left:auto;right:12px;top:14px}
.chat{padding:4px 12px 12px;gap:10px}.log{padding:4px 0}.msg{padding:14px 18px;border-radius:24px}.chips{flex-wrap:nowrap;overflow-x:auto;margin:0 -12px;padding:2px 12px;scrollbar-width:none}.chip{flex:none;padding:9px 16px}
.round{width:46px;height:46px}.bar{gap:5px;padding:7px}.bar input{font-size:17px;padding:10px 4px}.card{gap:8px;padding:10px 12px}.card figure>*:first-child{height:66px}.card .emoji{font-size:48px;line-height:66px}.parts{grid-template-columns:repeat(2,minmax(0,1fr))}.parts figure>*:first-child{height:52px}}
@media(max-width:720px) and (max-height:640px){.side{height:76px}.me{width:66px;height:66px}.tools{top:6px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`

// Open answers may carry their own audio. Only public facts can use the separate speech endpoint.
function speechRequest({ reply, by, sent, clip }, k) {
  if (by === 'ai' && clip && reply.checked === 'ok') return { clip }
  if (by !== 'device' || sent || !['item', 'why', 'ask', 'which', 'hello'].includes(reply.kind)) return null
  if (reply.kind === 'ask' && !k.asks.some(a => a.lines === reply.lines)) return null
  return { text: reply.lines.join(' ') }
}

function deviceVoice(voices) {
  const english = voices.filter(v => v.localService && /^en([-_]|$)/i.test(v.lang))
  const rank = v => {
    const region = ['en-us', 'en-au', 'en-gb', 'en-sg'].indexOf(v.lang.toLowerCase().replace('_', '-')) + 1
    const quality = /premium|enhanced|natural|siri/i.test(v.name) ? 10 : /samantha|serena|karen|daniel|moira|zira/i.test(v.name) ? 5 : 0
    return quality + region + (v.default ? 1 : 0)
  }
  return english.sort((a, b) => rank(b) - rank(a))[0]
}

// One reader per open chat. Unlock Web Audio inside the tap, before waiting for the answer.
function createReader(server, talking) {
  const synth = window.speechSynthesis
  synth?.getVoices() // start loading the local voices
  let context, resumed, active
  function prepare() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      if (!AudioContext) return
      context ||= new AudioContext()
      if (context.state !== 'running') resumed = context.resume().catch(() => {})
      return true
    } catch {} // device read-aloud still works without Web Audio
  }
  function stop() {
    const job = active
    if (!job) return
    active = null
    clearTimeout(job.timer)
    job.request?.abort()
    if (job.ready) synth.removeEventListener?.('voiceschanged', job.ready)
    if (job.source) {
      job.source.onended = null
      job.source.stop()
      job.source.disconnect()
    }
    if (job.utterance) synth.cancel()
    if (job.speaking) talking(false)
  }
  async function read(text, body) {
    stop()
    const job = active = {}
    const start = () => { if (active === job) { job.speaking = true; talking(true) } }
    const finish = () => {
      if (active !== job) return
      job.source?.disconnect()
      job.source = job.utterance = null
      stop()
    }
    const local = () => {
      if (active !== job || job.request?.signal.aborted) return
      job.request?.abort()
      clearTimeout(job.timer)
      if (!synth || !window.SpeechSynthesisUtterance) return finish()
      // Never let the browser pick a remote default for a private reply.
      job.ready = () => {
        if (active !== job || job.utterance) return
        const voice = deviceVoice(synth.getVoices())
        if (!voice) return
        clearTimeout(job.timer)
        const u = job.utterance = new SpeechSynthesisUtterance(text)
        u.voice = voice; u.lang = voice.lang; u.rate = 1; u.pitch = 1
        u.onstart = start; u.onend = u.onerror = finish
        try { synth.speak(u) } catch { finish() }
      }
      job.timer = setTimeout(finish, 1500)
      synth.addEventListener?.('voiceschanged', job.ready)
      job.ready()
    }
    if (!body || !context) return local()
    const { signal } = job.request = new AbortController()
    try {
      if (context.state !== 'running') {
        job.timer = setTimeout(local, 500)
        await resumed
        if (signal.aborted) return
        if (context.state !== 'running') return local()
        clearTimeout(job.timer)
      }
      job.timer = setTimeout(local, 8000)
      let bytes
      if (body.clip) {
        const clip = await body.clip
        if (!clip) return local()
        bytes = clip.slice().buffer // decodeAudioData takes ownership. Preserve the original for replay.
      } else {
        const response = await fetch(server + '/api/speech', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
        })
        if (!response.ok || !/^audio\/(wav|mpeg)\b/i.test(response.headers.get('Content-Type'))) return local()
        bytes = await response.arrayBuffer()
      }
      if (signal.aborted) return
      const buffer = await context.decodeAudioData(bytes)
      if (signal.aborted) return // a later question or a timeout can win during decoding
      if (context.state !== 'running') return local()
      clearTimeout(job.timer)
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      source.onended = finish
      source.start()
      job.source = source
      start()
    } catch { local() }
  }
  return { prepare, read, stop, destroy() { stop(); context?.close().catch(() => {}) } }
}

export async function mountBuddy(root, { name, ask: firstQuestion, onEvent = () => {}, onGo, sound = true, server } = {}) {
  server ??= location.port === '8790' ? location.origin : 'http://localhost:8790'
  const k = await loadFacts()
  const me = cleanName(name || DEFAULT_NAME)
  const smallScreen = window.matchMedia('(max-width: 400px)')
  const inputHint = () => smallScreen.matches ? 'Ask me' : 'Ask me anything'
  let ai = false, voice = null, waking = false, turn = 0, dead = false, last = null, talk = [], spoken = null, looking = null, sad = 0
  const report = (type, detail = {}) => { try { onEvent(type, detail) } catch (e) { console.error(e) } }

  const host = document.createElement('div'), dom = host.attachShadow({ mode: 'open' })
  dom.innerHTML = `<style>${css}</style><section class="app" aria-label="Ask ${esc(me)}">
    <div class="side"><div class="me"><slot name="me"></slot></div></div>
    <div class="chat"><div class="log" role="log" aria-label="Your chat" tabindex="0"></div><div class="chips" aria-label="Questions to tap"></div>
      <form class="bar" autocomplete="off"><button type="button" class="round" data-do="camera" aria-label="Show it with the camera">${I.camera}</button><input maxlength="200" enterkeyhint="send" aria-label="Your question" placeholder="${inputHint()}"><button type="button" class="round" data-do="mic" aria-label="Talk">${I.mic}</button><button class="round main" aria-label="Send">${I.send}</button></form></div>
    <div class="tools"><button class="tool" data-do="sound"></button><button class="tool" data-do="help" style="padding:0 16px">I need help</button><small class="voiceNote" hidden>Buddy uses an AI voice.</small></div>
    <div class="cam" hidden><p>Hold it up close, inside the circle.</p><div class="view"><video playsinline muted></video></div><div><button data-do="snap">Take picture</button><button data-do="pick">Choose a photo</button><button data-do="nocam">Go back</button></div><input type="file" accept="image/*" hidden></div>
  </section>`
  root.replaceChildren(host)
  const $ = s => dom.querySelector(s), log = $('.log'), input = $('.bar input'), mic = $('[data-do=mic]')

  const resizeHint = () => { if (!voice?.listening) input.placeholder = inputHint() }
  smallScreen.addEventListener?.('change', resizeHint)

  // ---------- the moving mascot from the main app, or a picture when the page has none ----------
  const figure = document.createElement('div'); figure.slot = 'me'; host.append(figure)
  let posed = ''
  function pose(p) {
    if (p === posed) return
    posed = p
    try {
      const svg = figure.querySelector('svg')
      if (svg) window.setPose(svg, { pose: p, view: 'front' })
      else { figure.innerHTML = window.mascot({ pose: p, view: 'front' }); figure.firstElementChild.style.cssText = 'display:block;width:100%;height:100%' }
    } catch { if (!figure.firstChild) figure.innerHTML = `<img src="${new URL('art/buddy.webp', here)}" alt="" style="display:block;width:100%;height:100%;object-fit:contain">` }
  }
  let resting; const settle = (p, ms) => { clearTimeout(resting); resting = setTimeout(() => !dead && pose(p), ms) }

  // ---------- speaking ----------
  const reader = createReader(server, on => {
    if (dead) return
    if (on && posed !== 'cheer') { clearTimeout(resting); pose('talk') }
    if (!on && posed === 'talk') pose('stand')
  })
  function hush() {
    reader.stop()
    if (voice) voice.audio.muted = true
  }
  function beginTurn() {
    ++turn; spoken = null; hush()
    if (voice?.listening) voice.stop()
    log.querySelectorAll('.wait').forEach(d => d.remove())
    return turn
  }
  function speak(lines, request = null, fromMic = false) {
    if (dead) return
    spoken = { lines, request, fromMic }
    if (!sound) return
    const text = lines.join(' ')
    if (fromMic && voice && !voice.ended && !voice.closing) return voice.say(text)
    reader.read(text, ai ? request : null)
  }
  const drawSound = () => { const b = $('[data-do=sound]'); b.innerHTML = sound ? I.sound : I.mute; b.setAttribute('aria-label', sound ? 'Turn sound off' : 'Turn sound on') }

  // ---------- drawing the chat ----------
  function bubble(who, html) {
    const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; log.append(d)
    while (log.children.length > 40) log.firstChild.remove()
    log.scrollTop = log.scrollHeight
    return d
  }
  const thing = c => PICTURES[c.itemId] ? `<img src="${new URL(`art/items/${c.itemId}.webp`, here)}" alt="">` : k.items.find(i => i.id === c.itemId)?.emoji ? `<span class="emoji" aria-hidden="true">${k.items.find(i => i.id === c.itemId).emoji}</span>` : ''
  function card(c) {
    if (!c) return ''
    if (c.parts) return `<div class="card"><div class="parts">${c.parts.map(p => `<figure>${binPic(p.bin)}<b>${esc(p.name)}</b><span>${esc(k.bins[p.bin].label)}</span></figure>`).join('')}</div></div>`
    const pic = thing(c)
    return `<div class="card">${pic ? `<figure>${pic}<span>${esc(c.name)}</span></figure><span class="go">${I.right}</span>` : ''}<figure>${binPic(c.bin)}<b>${esc(k.bins[c.bin].label)}</b></figure></div>`
  }
  function drawChips(list) {
    $('.chips').innerHTML = list.map(q => `<button class="chip">${esc(q)}</button>`).join('')
    $('.chips').scrollLeft = 0
    requestAnimationFrame(() => {
      // On short screens, start a long answer at its first line, with the rest below it.
      const height = log.lastElementChild?.offsetHeight || 0
      log.scrollTop = log.scrollHeight - Math.max(log.clientHeight, height + 8)
    })
  }
  function show(reply, request = null, fromMic = false) {
    if (dead) return
    if (reply.kind === 'where') { if (reply.about) last = reply.about; return findPlace(reply.place, reply.town) }
    if (reply.kind === 'upset' && ++sad > 1) reply = unheard() // told us twice: "tell a grown-up" was not enough
    looking = null
    const care = ['hazard', 'upset', 'unsafe', 'checkIn', 'help'].includes(reply.kind), foot = [], spot = reply.place || placeOf(reply.card)
    if (spot) foot.push(`<button data-do="place">${I.pin}${esc(spot.button)}</button>`)
    if (reply.link) foot.push(`<button data-page="${esc(reply.link.page)}" data-index="${reply.link.index ?? ''}" data-find="${esc(reply.link.find || '')}"${spot ? ' class="go2"' : ''}>${esc(reply.link.label)}${I.right}</button>`)
    if (reply.source) foot.push(`<a href="${esc(reply.source)}" target="_blank" rel="noopener noreferrer">${esc(new URL(reply.source).hostname.replace('www.', ''))} ↗</a>`)
    const said = bubble('buddy' + (care ? ' care' : ''), reply.lines.map(l => `<p>${esc(l)}</p>`).join('') + card(reply.card) + (['upset', 'help'].includes(reply.kind) ? HELPLINE : '') + `<div class="foot">${foot.join('')}</div>`)
    if (spot) said.place = spot
    drawChips([...reply.chips, ...(reply.photo && (reply.card || reply.kind === 'ask') ? ["That's not it"] : [])])
    pose(care ? 'stand' : ['lost', 'blurry', 'person', 'privatePhoto', 'notIt'].includes(reply.kind) ? 'oops' : reply.card ? 'cheer' : reply.kind === 'hello' ? 'hello' : 'talk')
    settle('stand', 2600)
    speak(reply.lines, request, fromMic)
    if (reply.card?.itemId || reply.about) last = reply.card?.itemId || reply.about
    report(isWorry(reply.kind) ? (reply.kind === 'private' || reply.kind === 'trick' ? reply.kind : 'grownup') : 'answered', { kind: reply.kind, ...(reply.card?.itemId ? { itemId: reply.card.itemId } : {}) })
  }

  // ---------- real places, found on this device ----------
  function findPlace(place, town = null) {
    if (place.note) { beginTurn(); return show({ kind: 'ask', lines: place.note, chips: starters(k).slice(0, 3), source: place.source }) }
    if (town) myTown = townSpot(town)
    if (myTown) return listPlaces(place)
    askTown(place, ['Which town should I look in?'])
  }
  function askTown(place, lines) {
    const mine = beginTurn()
    looking = place
    bubble('buddy', lines.map(l => `<p>${esc(l)}</p>`).join('') + `<div class="foot"><div class="pick"><select aria-label="Pick a town"><option value="">Pick a town</option>${TOWNS.map(t => `<option>${t[0]}</option>`).join('')}</select></div><button data-do="near">${I.pin}Near me</button><span class="tiny">Your spot stays on this device.</span></div>`).place = place
    drawChips([]); pose('talk'); settle('stand', 2600); speak(lines)
    return mine
  }
  async function nearMe(place) {
    const mine = beginTurn(); pose('think'); clearTimeout(resting)
    bubble('buddy wait', '<div class="dots" role="status" aria-label="Looking"><i></i><i></i><i></i></div>')
    let found = null, why; try { found = await locate() } catch (e) { why = e.message }
    if (dead || mine !== turn) return
    log.querySelectorAll('.wait').forEach(d => d.remove())
    if (!found) return askTown(place, [why === 'outside' ? 'You seem to be outside Singapore.' : "I can't see where you are.", 'Pick a town and I will look there.'])
    myTown = found; listPlaces(place)
  }
  async function listPlaces(place) {
    const mine = beginTurn(), spot = myTown; looking = null; drawChips([])
    let data; try { data = await loadPlaces() } catch {}
    if (dead || mine !== turn) return
    const list = data ? nearest(data, place, spot) : []
    if (!list.length) return show({ kind: 'ask', lines: ["I can't open my list of places.", 'Ask a grown-up to help you look.'], chips: starters(k).slice(0, 3) })
    const lines = [`Here are the closest ${place.name}.`, "Go with a grown-up. Check it's still there first."], me = spot.name === 'you'
    const rows = list.map(p => `<li>${I.pin}<div><b>${esc(p.name)}</b>${me ? `<small>${esc(walk(p.metres))}</small>` : ''}${p.address ? `<small>${esc(p.address)}</small>` : ''}${p.hours ? `<small>Open: ${esc(p.hours)}</small>` : ''}${p.note ? `<small>${esc(p.note)}</small>` : ''}</div></li>`).join('')
    const from = [...new Map(list.filter(p => /^https:/.test(p.url)).map(p => [p.from, p])).values()].map(p => `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${p.from === 'data.gov.sg' ? `Contains information from data.gov.sg (${esc(p.year)}), Singapore Open Data Licence` : `${esc(p.from)}, ${esc(p.year)}`} ↗</a>`).join(' ')
    const said = bubble('buddy', lines.map(l => `<p>${esc(l)}</p>`).join('') + `<ol class="spots" aria-label="Near ${esc(spot.name)}">${rows}</ol><div class="foot"><button data-do="map">See them on the map${I.right}</button><button data-do="town" class="go2">${me ? 'Near me' : 'Near ' + esc(spot.name)}. Change?</button>${from}</div>`)
    said.place = place
    if (said.offsetHeight > log.clientHeight) log.scrollTop = said.offsetTop - log.offsetTop // start at the top of a long list
    pose('cheer'); settle('stand', 2600); speak(lines)
    report('places', { cat: place.cat }) // never the town
  }

  // ---------- one question in, one answer out ----------
  async function send(text, photo = null, fromMic = false) {
    text = text.trim(); if (dead || (!text && !photo)) return
    const town = looking && !photo && onlyTown(text)
    if (town) { bubble('child', `<p>${esc(text)}</p>`); return findPlace(looking, town) }
    const mine = beginTurn(), canRead = ai && !photo && !fromMic && !townIn(text)
    const readAloud = canRead && sound && reader.prepare()
    const privately = text && localReply(text, k).reply.kind === 'private'
    drawChips([])
    bubble('child', photo ? `<img src="${photo}" alt="Your picture">` : `<p>${privately ? '•••••' : esc(text)}</p>`)
    pose('think'); clearTimeout(resting)
    const wait = setTimeout(() => mine === turn && bubble('buddy wait', '<div class="dots" role="status" aria-label="Thinking"><i></i><i></i><i></i></div>'), 250)
    const answer = await askBuddy(text, { k, ai, server, last, talk, photo, name: me, readAloud })
    clearTimeout(wait); if (dead) return
    if (mine !== turn) return // the child has already asked something else
    log.querySelectorAll('.wait').forEach(d => d.remove())
    const { reply } = answer
    if (!isWorry(reply.kind) && reply.kind !== 'where') talk = [...talk, { who: 'child', text: text || 'What is this?' }, { who: 'buddy', text: reply.lines.join(' ') }].slice(-6)
    const request = canRead && reply.lines.join(' ') !== text ? speechRequest(answer, k) : null
    show({ ...reply, photo: Boolean(photo) }, request, fromMic)
  }

  // ---------- camera: one photo of one thing ----------
  let film = null
  const closeCamera = () => { film?.getTracks().forEach(t => t.stop()); film = null; $('video').srcObject = null; $('.cam').hidden = true }
  const cannot = line => show({ kind: 'lost', lines: [line, 'Type what it is, and I can help.'], chips: starters(k).slice(0, 3) })
  async function openCamera() {
    beginTurn()
    if (!ai) return cannot("My camera eyes are resting.")
    try { film = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }) } catch { // no camera, or it was not allowed: a photo from the device still works
      $('.cam p').textContent = "I can't use the camera here."; $('.cam').classList.add('still'); $('.cam').hidden = false; return
    }
    if (dead) return closeCamera()
    $('.cam p').textContent = 'Hold it up close, inside the circle.'; $('.cam').classList.remove('still')
    const v = $('video'); v.srcObject = film; $('.cam').hidden = false; v.play().catch(() => {})
  }
  async function snap() {
    const v = $('video'); if (!v.videoWidth) return
    // Keep only what was inside the circle, small. People standing around it are mostly left out.
    const side = Math.min(v.videoWidth, v.videoHeight), c = document.createElement('canvas'); c.width = c.height = 512
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.beginPath(); g.arc(256, 256, 256, 0, 7); g.clip()
    g.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, 512, 512)
    closeCamera(); look(c)
  }
  async function upload(file) {
    let pic; try { pic = await createImageBitmap(file) } catch { closeCamera(); return show({ kind: 'lost', lines: ["I can't open that one.", 'Try a different photo.'], chips: [] }) }
    // Drawing it afresh makes it small, and drops hidden details such as where it was taken.
    const s = Math.min(1, 640 / Math.max(pic.width, pic.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(pic.width * s)); c.height = Math.max(1, Math.round(pic.height * s))
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height); pic.close()
    closeCamera(); look(c)
  }
  async function look(c) {
    try { // some browsers can spot a close-up face on the device: then the photo never leaves
      if ('FaceDetector' in window && (await new FaceDetector().detect(c)).some(f => f.boundingBox.width > c.width * 0.4)) return show(fixed('person'))
    } catch {}
    if (!dead) send('', c.toDataURL('image/jpeg', 0.72))
  }

  // ---------- voice: starts only when the child taps the microphone ----------
  async function wake() {
    waking = true; mic.disabled = true
    const v = new LiveVoice({ server, name: me, knowledge: k, hooks: {
      onHeard: t => { if (micTurn !== turn) return; input.value = ''; t ? send(t, null, true) : show({ kind: 'lost', lines: ["I didn't hear that. Try again!"], chips: starters(k).slice(0, 3) }, null, true) },
      onCaption: t => { if (micTurn === turn) input.value = t }, onSpeaking: on => { if (sound && !voice?.audio.muted) on ? pose('talk') : posed === 'talk' && pose('stand') },
      onListening: on => { mic.classList.toggle('on', on); mic.setAttribute('aria-label', on ? 'Stop' : 'Talk'); input.placeholder = on ? 'Listening…' : inputHint(); if (on) { clearTimeout(resting); pose('listen') } },
      onGuard: () => report('voiceStopped'), onEnd: () => { voice = null; mic.classList.remove('on'); input.placeholder = inputHint() },
    } })
    try { await v.start(); if (dead) return v.close(); voice = v } catch (e) { console.warn('Buddy voice did not start:', e.name) } finally { waking = false; mic.disabled = false }
  }
  let downAt = 0, micTurn = 0
  async function press() {
    if (waking) return
    if (voice?.listening) { downAt = 0; return voice.stop() }
    micTurn = beginTurn()
    downAt = Date.now()
    if (!voice && ai) { pose('listen'); await wake() }
    if (dead || micTurn !== turn) return
    voice ? voice.listen(true) : cannot("I can't hear you right now.")
  }
  mic.addEventListener('pointerdown', e => { mic.setPointerCapture?.(e.pointerId); press() })
  for (const up of ['pointerup', 'pointercancel']) mic.addEventListener(up, () => { if (voice?.listening && downAt && Date.now() - downAt > 900) voice.stop(); downAt = 0 })
  mic.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press() } })

  // ---------- buttons ----------
  dom.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return
    if (b.classList.contains('chip')) {
      if (b.textContent !== "That's not it") return send(b.textContent)
      beginTurn()
      return show(fixed('notIt'))
    }
    if (b.dataset.page) { const at = b.dataset.index === '' ? undefined : Number(b.dataset.index); report('go', { page: b.dataset.page }); (onGo || window.go)?.(b.dataset.page, at); if (b.dataset.find) showOnMap(b.dataset.find); return }
    const place = b.closest('.msg')?.place
    switch (b.dataset.do) {
      case 'place': return findPlace(place)
      case 'near': return nearMe(place)
      case 'town': return askTown(place, ['Which town should I look in?'])
      case 'map': { const spot = myTown; report('go', { page: 'map' }); (onGo || window.go)?.('map'); return void showOnMap(place.word, spot) }
      case 'camera': return openCamera()
      case 'snap': return snap()
      case 'nocam': return closeCamera()
      case 'pick': return $('.cam input').click()
      case 'help': beginTurn(); return show(fixed('help', { chips: starters(k).slice(0, 2) }))
      case 'sound':
        sound = !sound; drawSound()
        if (!sound) return hush()
        if (ai) reader.prepare()
        if (spoken) speak(spoken.lines, spoken.request, spoken.fromMic)
    }
  })
  dom.addEventListener('change', e => { if (e.target.matches('.pick select') && e.target.value) findPlace(e.target.closest('.msg').place, e.target.value) })
  $('.cam input').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) upload(f) })
  $('.bar').addEventListener('submit', e => { e.preventDefault(); const t = input.value; input.value = ''; send(t) })

  try { ai = (await (await fetch(server + '/api/health', { signal: AbortSignal.timeout(2500) })).json()).ai === true } catch {}
  if (!ai) console.info('Buddy: no AI connected, so only built-in answers work. Start buddy-ai/server.mjs with a key.')
  $('.voiceNote').hidden = !ai
  drawSound(); pose('hello')
  const hi = greeting(me)
  bubble('buddy', hi.lines.map(l => `<p>${esc(l)}</p>`).join('')); drawChips(starters(k))
  report('ready', { ai })
  if (firstQuestion) send(firstQuestion)

  return { get ai() { return ai }, ask: send, destroy() { dead = true; turn++; closeCamera(); clearTimeout(resting); reader.destroy(); smallScreen.removeEventListener?.('change', resizeHint); voice?.close(); host.remove() } }
}
