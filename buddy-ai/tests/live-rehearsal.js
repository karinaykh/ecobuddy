// Rehearses the chat, voice and camera in a browser against a PRETEND OpenAI (a second WebRTC peer in the same page).
// Costs nothing. It proves our wiring, not how the real AI answers, sounds or behaves.
// In the test page's console: (await import('./tests/live-rehearsal.js')).run()
import { mountBuddy } from '../buddy.js'
import { cleanAnswer } from '../engine.js'
import { loadFacts } from '../ask.js'

const wait = ms => new Promise(r => setTimeout(r, ms))
async function until(fn, what, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return; await wait(50) } throw new Error('Timed out: ' + what) }

export async function run() {
  const real = { fetch: window.fetch.bind(window), gum: navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices) }
  const k = await loadFacts(), sent = [], speech = [], events = [], asked = [], results = [], went = []
  let far, mic, film, draft = null, down = false
  const began = performance.now()
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name} (${((performance.now() - began) / 1000).toFixed(1)} s)`)
  const emit = e => far.channel.send(JSON.stringify(e))
  const env = (answer, more = {}) => ({ topic: 'environment', person: false, privateWords: false, seen: null, itemId: null, bin: null, sure: true, answer, followUps: ['Why is that?', 'What is it made of?', 'What can I do to help?'], ...more })
  const ctx = new AudioContext()
  navigator.mediaDevices.getUserMedia = async want => {
    if (want.audio) return mic = ctx.createMediaStreamDestination().stream
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720
    const g = cv.getContext('2d'), draw = () => { g.fillStyle = '#8cf'; g.fillRect(0, 0, 1280, 720); g.fillStyle = '#fff'; g.fillRect(540, 160, 200, 400) }
    draw(); const t = setInterval(draw, 60); setTimeout(() => clearInterval(t), 20000)
    return film = cv.captureStream(15)
  }
  window.fetch = async (url, opt) => {
    const path = new URL(url, location.href).pathname, json = (d, status = 200) => new Response(JSON.stringify(d), { status })
    if (path === '/api/health') return json({ ok: true, ai: true })
    if (path === '/api/speech') {
      speech.push(JSON.parse(opt.body).text)
      return json({ error: 'mock_speech_offline' }, 503)
    }
    if (path === '/api/ask') { // the pretend AI's draft goes through the same check the real server uses
      const q = JSON.parse(opt.body); asked.push(q); await wait(300)
      return down ? json({ error: 'ai_error' }, 502) : json({ reply: cleanAnswer(draft, k, { photo: Boolean(q.photo) }) })
    }
    if (path === '/api/live') {
      const pc = far = new RTCPeerConnection()
      pc.addTrack(ctx.createMediaStreamDestination().stream.getAudioTracks()[0])
      pc.ondatachannel = e => { pc.channel = e.channel; e.channel.onmessage = m => sent.push(JSON.parse(m.data)); e.channel.onopen = () => emit({ type: 'session.started', session: { id: 'live_pretend' } }) }
      await pc.setRemoteDescription({ type: 'offer', sdp: JSON.parse(opt.body).sdp })
      await pc.setLocalDescription(await pc.createAnswer())
      await new Promise(r => pc.iceGatheringState === 'complete' ? r() : pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && r())
      return json({ sdp: pc.localDescription.sdp }, 201)
    }
    return real.fetch(url, opt)
  }
  const box = document.createElement('div'); document.body.append(box)
  let b
  try {
    b = await mountBuddy(box, { onEvent: (type, d) => events.push({ type, ...d }), onGo: (page, index) => went.push([page, index]) })
    const $ = s => box.firstChild.shadowRoot.querySelector(s), $$ = s => [...box.firstChild.shadowRoot.querySelectorAll(s)]
    const bubbles = () => $$('.msg.buddy:not(.wait)'), last = () => bubbles().at(-1), seen = new Set(), count = () => { bubbles().forEach(b => seen.add(b)); return seen.size } // the chat drops its oldest messages after 40
    const type = async text => { const n = count(); $('.bar input').value = text; $('.bar').requestSubmit(); await until(() => count() > n, 'reply to ' + text); return last() }

    // ---------- typing, taps and app links ----------
    check('opens with a hello and questions to tap', /What did you find/.test(last().textContent) && $$('.chip').length >= 3)
    let r = await type('bubble tea')
    check('bubble tea: all four parts, nothing sent to the AI', r.querySelectorAll('.parts figure').length === 4 && !asked.length)
    r = await type('plastic bottle'); r.querySelector('.foot [data-page]').click()
    check('an answer links to the right page of the app', went[0]?.[0] === 'explore' && went[0][1] === 0)
    draft = env('Otters like our clean rivers. They find lots of fish there.')
    r = await type('Why do otters live here?')
    check('a question that is not in the app goes to the AI', asked.length === 1 && /Otters/.test(r.textContent) && $$('.chip').length === 3)
    draft = env('Clean water helps fish live.'); const n = count(); $$('.chip')[0].click(); await until(() => count() > n, 'tapped question')
    check('a tapped question remembers the chat', asked.length === 2 && asked[1].talk.some(t => /Otters/.test(t.text)))
    draft = env('Put the milk carton in the e-waste bin!', { itemId: 'milk-carton', bin: 'ewaste' })
    r = await type('what happens to a milk carton after the truck comes')
    check('the AI cannot change a bin we know', !/e-waste/i.test(r.textContent) && /blue/i.test(r.textContent))
    draft = { ...env(''), topic: 'upset' }
    r = await type('nobody sat with me so I had extra plates')
    check('a worry the rules miss: the AI spots it, our words answer', /grown-up/.test(r.textContent) && r.classList.contains('care'))
    const before = asked.length; await type('my name is Tim')
    check('private words are never sent or shown', asked.length === before && !/\bTim\b/.test($('.log').textContent))
    const quietBefore = asked.length
    down = true; r = await type('Why do snails like rain so much?'); down = false
    check('AI down: Buddy still answers kindly', r.textContent.length > 10)
    $('[data-do=help]').click()
    check('"I need help" points to a grown-up', /grown-up/.test(last().textContent))
    check('"I need help" also shows the children\'s helpline', /1800 2744 788/.test(last().textContent))
    r = await type('i dont trust them')
    check('a child with nobody to tell gets the helpline words', /Try a teacher, or Tinkle Friend/.test(r.textContent) && asked.length === quietBefore + 1)

    // ---------- real places ----------
    const still = asked.length
    r = await type('battery'); let p = count(); r.querySelector('[data-do=place]').click(); await until(() => count() > p, 'town question')
    if (!last().querySelector('select')) { p = count(); last().querySelector('[data-do=town]').click(); await until(() => count() > p, 'town question') } // a second run remembers the town
    p = count(); const towns = last().querySelector('select'); towns.value = 'Tampines'; towns.dispatchEvent(new Event('change', { bubbles: true })); await until(() => count() > p, 'places', 13000)
    check('places: three e-waste bins near the town they picked', last().querySelectorAll('.spots li').length === 3 && /Tampines/.test(last().textContent) && /grown-up/.test(last().textContent))
    last().querySelector('[data-do=map]').click()
    check('places: opens the map page', went.at(-1)[0] === 'map')
    r = await type('where is the nearest blue bin'); check('places: remembers the town', r.querySelectorAll('.spots li').length === 3)
    p = count(); r.querySelector('[data-do=town]').click(); await until(() => count() > p, 'change town'); r = await type('I stay in Bedok lah')
    check('places: a typed town works', /Bedok/.test(r.textContent) && r.querySelectorAll('.spots li').length === 3)
    const spotted = navigator.geolocation.getCurrentPosition; let place = { latitude: 1.37, longitude: 103.95 }
    navigator.geolocation.getCurrentPosition = (ok, no) => place ? ok({ coords: place }) : no({ code: 1, message: 'denied' })
    const near = async () => { let m = count(); last().querySelector('[data-do=town]').click(); await until(() => count() > m, 'ask again'); m = count(); last().querySelector('[data-do=near]').click(); await until(() => count() > m, 'near me'); return last() }
    r = await near(); check('places: "Near me" shows walking time', /min walk/.test(r.textContent))
    place = null; r = await near(); check('places: location not allowed, so they can pick a town', /can't see where you are/.test(r.textContent) && !!r.querySelector('select'))
    navigator.geolocation.getCurrentPosition = spotted
    check('places: towns and location never go to the AI', asked.length === still && !/Tampines|Bedok|1\.37/.test(JSON.stringify([asked, events])))

    // ---------- voice ----------
    const talk = async text => {
      const m = count(), button = $('[data-do=mic]')
      button.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 })); button.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))
      await until(() => button.classList.contains('on') && mic.getAudioTracks()[0].enabled, 'mic on')
      for (const w of text.split(/(?= )/)) emit({ type: 'session.input_transcript.delta', delta: w })
      emit({ type: 'session.delegation.created', delegation: { id: 'item_' + m, target: 'client' } })
      await until(() => count() > m, 'answer to ' + text)
      return last().textContent
    }
    check('no microphone until the child taps it', !mic && !far)
    const milk = 'where does my milk carton go'
    await type(milk)
    const typed = speech.at(-1), nSpeech = speech.length
    await talk(milk)
    check('mic and typing request the same recording', /milk carton/i.test(typed) && speech.length === nSpeech + 1 && speech.at(-1) === typed)
    check('voice: microphone goes off again', mic.getAudioTracks()[0].enabled === false)
    check('voice: no instructions to speak over WebRTC', sent.some(e => e.type === 'session.thinking.append') && !sent.some(e => e.type === 'session.instructions.append'))
    const quiet = asked.length, spoken = speech.length; await talk('my name is Tim')
    check('voice: private words are not shown or sent to the text AI', asked.length === quiet && !/\bTim\b/.test($('.log').textContent) && !$('.bar input').value)
    emit({ type: 'session.output_transcript.delta', delta: 'Put it in the e-waste bin' })
    await wait(100)
    check('voice: private answers and remote speech stay silent', speech.length === spoken && !sent.some(e => e.type === 'session.instructions.append'))
    far.channel.close(); far.close(); await wait(300)
    check('voice lost: typing still works', /blue/i.test((await type('paper')).textContent))

    // ---------- camera ----------
    const shoot = async d => {
      draft = d; const m = count()
      $('[data-do=camera]').click(); await until(() => !$('.cam').hidden && $('video').videoWidth, 'camera opens')
      $('[data-do=snap]').click(); await until(() => count() > m, 'photo reply')
      return last()
    }
    r = await shoot(env('I see a yoghurt cup! Rinse it first.', { seen: 'yoghurt cup', bin: 'blue' }))
    check('photo: says what it sees, with a bin', /yoghurt cup/.test(r.textContent) && !!r.querySelector('.card') && $$('.chip').some(c => c.textContent === "That's not it"))
    check('photo: camera switches off after one picture', film.getTracks().every(t => t.readyState === 'ended') && $('.cam').hidden)
    const photo = asked.at(-1).photo
    check('photo: small square picture', await new Promise(ok => { const i = new Image(); i.onload = () => ok(i.width === 512 && i.height === 512 && photo.length < 700 * 1024); i.src = photo }))
    r = await shoot({ ...env('What a nice smile!'), person: true, seen: 'child' })
    check('photo: a person is turned away', /not people/.test(r.textContent) && !/smile/.test(r.textContent))
    r = await shoot({ ...env(''), topic: 'danger', seen: 'broken glass' })
    check('photo: danger goes to a grown-up, no bin', /grown-up/.test(r.textContent) && !r.querySelector('.card'))
    r = await shoot(env('', { sure: false }))
    check('photo: too blurry, Buddy asks for another', /closer/.test(r.textContent))
    draft = env('I see a yoghurt cup! Rinse it first.', { seen: 'yoghurt cup', bin: 'blue' })
    const wide = document.createElement('canvas'); wide.width = 2000; wide.height = 1000; const file = new File([await new Promise(ok => wide.toBlob(ok, 'image/png'))], 'my photo.png', { type: 'image/png' })
    $('[data-do=camera]').click(); await until(() => !$('.cam').hidden, 'camera opens'); const m = count(), list = new DataTransfer(); list.items.add(file); $('.cam input').files = list.files; $('.cam input').dispatchEvent(new Event('change'))
    await until(() => count() > m, 'uploaded photo reply')
    const up = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = asked.at(-1).photo })
    check('upload: a photo from the device works, is made smaller, and the camera goes off', /yoghurt/.test(last().textContent) && up.width === 640 && up.height === 320 && $('.cam').hidden && film.getTracks().every(t => t.readyState === 'ended'))
    b.destroy()
    check('leaving the page removes Buddy', !box.firstChild)
  } catch (e) { results.push('FAIL ' + e.message) } finally { b?.destroy(); window.fetch = real.fetch; navigator.mediaDevices.getUserMedia = real.gum; box.remove(); ctx.close() }
  return results
}
