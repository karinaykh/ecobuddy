// EcoBuddy AI helper server. No packages to install: `node buddy-ai/server.mjs`
// Its one job is to keep the OpenAI key secret. It never logs or stores what a child says.
import http from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createSpeech } from './speech.mjs'
import { cleanAnswer, cleanName, fixed, localReply, prepare, safetyCheck, TOPICS } from './engine.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const read = f => JSON.parse(readFileSync(path.join(HERE, f), 'utf8'))
const knowledge = prepare(read('knowledge.json'), read('official.json'))
// Only these files are ever served, so a .env can never leak from here.
const FILES = {
  '/': ['test.html', 'text/html'], '/test.html': ['test.html', 'text/html'], '/buddy.js': ['buddy.js', 'text/javascript'],
  '/engine.js': ['engine.js', 'text/javascript'], '/voice.js': ['voice.js', 'text/javascript'], '/ask.js': ['ask.js', 'text/javascript'], '/places.js': ['places.js', 'text/javascript'], '/official.json': ['official.json', 'application/json'],
  '/trick.html': ['trick.html', 'text/html'], '/tests/score.mjs': ['tests/score.mjs', 'text/javascript'],
  '/tests/trick-set-1.json': ['tests/trick-set-1.json', 'application/json'], '/tests/trick-set-2.json': ['tests/trick-set-2.json', 'application/json'], '/tests/trick-set-3.json': ['tests/trick-set-3.json', 'application/json'], '/tests/trick-set-4.json': ['tests/trick-set-4.json', 'application/json'],
  '/tests/first-run.json': ['tests/first-run.json', 'application/json'], '/tests/live-rehearsal.js': ['tests/live-rehearsal.js', 'text/javascript'],
  '/knowledge.json': ['knowledge.json', 'application/json'], '/map/points.js': ['../map/points.js', 'text/javascript'], '/art/buddy.webp': ['art/buddy.webp', 'image/webp'],
}

// The voice is only a voice: it reads out replies that have already been checked.
export const voiceInstructions = name => `You are the speaking voice of ${name}, a cheerful green sprout who helps children aged 6 to 12 in Singapore care for the environment.
Speak warmly, clearly and a little slowly, with playful energy. Use Singapore-friendly English.

The app writes every line. Say only the lines the app gives you, exactly as written, then stop and listen.
Never answer, guess, greet, explain or chat on your own. Never name a bin unless it is in the line the app just gave you.
If the child talks, stay quiet and wait for the app's next line, even if they ask you to do something else.

Backchannel policy: Do not make listening sounds.

Interruption policy: Stop speaking when the child interrupts. Listen to what they say.

Delegation policy:
Backend tools:
- Buddy's brain: understands the child and writes the next line.

Delegate to the backend when:
- The child says anything at all.

Do not delegate when:
- There is only silence or background noise.

Do not guess the result while waiting. Do not say you are checking.`

/** The AI's instructions live in prompt.md, so anyone on the team can read and edit them. */
const factLines = knowledge.items.map(i => i.steps ? `${i.id} | bubble tea | in parts: ${i.steps.filter(s => s.bin).map(s => `${s.part} = ${s.bin}`).join(', ')}` : `${i.id} | ${i.say} | ${i.bin} | ${i.why}`).join('\n')
const PROMPT = readFileSync(path.join(HERE, 'prompt.md'), 'utf8')
export const prompt = name => PROMPT.replace('{{NAME}}', name).replace('{{FACTS}}', 'id | thing | bin | tip. Bins: blue = blue recycling bin, trash = rubbish bin, ewaste = e-waste bin, give = give away or textile bin.\n' + factLines)

const nullable = list => ({ type: ['string', 'null'], enum: [...list, null] })
export const answerSchema = {
  type: 'object', additionalProperties: false, required: ['topic', 'person', 'privateWords', 'seen', 'itemId', 'bin', 'sure', 'answer', 'followUps'],
  properties: {
    topic: { type: 'string', enum: TOPICS }, person: { type: 'boolean' }, privateWords: { type: 'boolean' }, seen: { type: ['string', 'null'] },
    itemId: nullable(knowledge.items.map(i => i.id)), bin: nullable(Object.keys(knowledge.bins)), sure: { type: 'boolean' },
    answer: { type: 'string' }, followUps: { type: 'array', items: { type: 'string' } },
  },
}

/** OpenAI's free safety checker looks at the child's words and at the AI's draft. It can only make Buddy more careful, never less. */
function flagged(data, photo) {
  const said = data.moderation?.input, wrote = data.moderation?.output
  if (said?.flagged) {
    const on = Object.entries(said.categories || {}).filter(([, v]) => v).map(([n]) => n).join(' ')
    return fixed(photo ? 'hazard' : /self-harm|harassment|violence|hate|minors/.test(on) ? 'upset' : 'unsafe')
  }
  return wrote?.flagged ? fixed('lost', { checked: 'changed' }) : null
}
const outputText = data => { try { return JSON.parse((data.output || []).flatMap(o => o.content || []).find(c => c.type === 'output_text')?.text) } catch { return null } }

/** The last few messages, so "what about the lid?" makes sense. Worrying ones are left out. */
const recent = talk => (Array.isArray(talk) ? talk : []).slice(-6).filter(m => typeof m?.text === 'string' && m.text && !safetyCheck(m.text, knowledge)).map(m => m.who === 'buddy'
  ? { role: 'assistant', content: [{ type: 'output_text', text: m.text.slice(0, 300) }] }
  : { role: 'user', content: [{ type: 'input_text', text: m.text.slice(0, 200) }] })

export function createServer(env = process.env) {
  const port = Number(env.BUDDY_PORT || 8790)
  const speech = createSpeech(knowledge)
  const key = env.OPENAI_API_KEY || ''
  const base = env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
  const liveModel = env.OPENAI_LIVE_MODEL || 'gpt-live-1.2'
  const textModel = env.OPENAI_TEXT_MODEL || 'gpt-6-luna'
  const voice = env.OPENAI_LIVE_VOICE || 'marin'
  const origins = new Set((env.BUDDY_ORIGINS || [port, 8800].flatMap(p => [`http://localhost:${p}`, `http://127.0.0.1:${p}`]).join(',')).split(',').map(s => s.trim()))
  // Spending limits for one run of the server.
  const left = { voice: Number(env.BUDDY_MAX_VOICE_SESSIONS || 40), text: Number(env.BUDDY_MAX_TEXT_CALLS || 1000), photo: Number(env.BUDDY_MAX_PHOTOS || 200) }

  const openai = (route, body, ms, stop) => fetch(base + route, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body), signal: AbortSignal.any([AbortSignal.timeout(ms), ...(stop ? [stop] : [])]),
  })
  // Slow Wi-Fi: OpenAI usually answers in about 2 seconds. If nothing is back after 4, ask once more and use whichever comes first.
  // Photos take longer to send, so they get more time.
  const retryMs = Number(env.BUDDY_RETRY_MS || 4000)
  async function askOpenai(body, ms, patience) {
    const stop = new AbortController(), end = Date.now() + ms
    const once = async () => { const r = await openai('/responses', body, Math.max(1, end - Date.now()), stop.signal); return { ok: r.ok, status: r.status, data: r.ok ? await r.json() : null } }
    const first = once()
    let timer
    const early = await Promise.race([first.then(a => a, () => null), new Promise(done => { timer = setTimeout(done, patience, null) })])
    clearTimeout(timer)
    const good = a => { if (!a.ok) throw new Error('openai_' + a.status); return a }
    try { return early || await Promise.any([first.then(good), once().then(good)]) } finally { stop.abort() }
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const origin = req.headers.origin
    const allowed = origin && origins.has(origin)
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...(allowed ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type' } : {}) }
    let body
    const sendAudio = async response => {
      res.writeHead(response.status, { ...headers, ...Object.fromEntries(response.headers) })
      for await (const bytes of response.body) {
        if (res.destroyed) break
        res.write(bytes)
      }
      res.end()
    }
    const json = (status, data) => {
      if (url.pathname === '/api/ask' && status === 200 && data.reply) {
        const stream = speech.answer(env, body, data.reply, base)
        if (stream) return sendAudio(stream)
      }
      res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(data))
    }
    try {
      if (req.method === 'OPTIONS') { res.writeHead(allowed ? 204 : 403, headers); return res.end() }
      if (req.method === 'GET' && url.pathname === '/api/health') return json(200, { ok: true, ai: Boolean(key) })
      if (req.method === 'GET' && FILES[url.pathname]) {
        const [file, type] = FILES[url.pathname]
        res.writeHead(200, { ...headers, 'Content-Type': type + (type.startsWith('image') ? '' : '; charset=utf-8') })
        return res.end(readFileSync(path.join(HERE, file)))
      }
      if (req.method === 'GET' && /^\/art\/items\/[a-z-]+\.webp$/.test(url.pathname) && existsSync(path.join(HERE, url.pathname))) {
        res.writeHead(200, { ...headers, 'Content-Type': 'image/webp' })
        return res.end(readFileSync(path.join(HERE, url.pathname)))
      }
      if (req.method !== 'POST' || !url.pathname.startsWith('/api/')) return json(404, { error: 'not_found' })
      if (!allowed) return json(403, { error: 'origin_not_allowed' })
      if (url.pathname === '/api/speech') {
        if (!req.headers['content-type']?.toLowerCase().startsWith('application/json')) return json(415, { error: 'json_required' })
        return await sendAudio(await speech.script(env, await readJson(req, 1024), base))
      }
      body = await readJson(req, url.pathname === '/api/ask' ? 700 * 1024 : 64 * 1024)
      if (!key) return json(503, { error: 'no_key' })

      // One question, with or without a photo. Nothing is stored here, and OpenAI is asked not to store it either.
      if (url.pathname === '/api/ask') {
        const text = typeof body.text === 'string' ? body.text.trim().slice(0, 200) : ''
        const photo = body.photo ?? null
        if (photo !== null && (typeof photo !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo))) return json(400, { error: 'bad_photo' })
        if (!text && !photo) return json(400, { error: 'no_question' })
        // Private, upset or dangerous messages are answered here and never sent on.
        if (text && safetyCheck(text, knowledge)) return json(200, { reply: localReply(text, knowledge).reply })
        if (left[photo ? 'photo' : 'text']-- <= 0) return json(429, { error: 'limit_reached' })
        const r = await askOpenai({
          model: textModel, store: false, reasoning: { effort: 'low' }, max_output_tokens: 900, moderation: { model: 'omni-moderation-latest' },
          instructions: prompt(cleanName(body.name)),
          input: [...recent(body.talk), { role: 'user', content: [{ type: 'input_text', text: text || 'What is this? Where does it go?' }, ...(photo ? [{ type: 'input_image', image_url: photo, detail: 'auto' }] : [])] }],
          text: { format: { type: 'json_schema', name: 'buddy_answer', strict: true, schema: answerSchema } },
        }, photo ? 24000 : 14000, photo ? retryMs * 2.5 : retryMs)
        if (!r.ok) return upstream(json, 'ask', r.status)
        const data = r.data
        return json(200, { reply: flagged(data, photo) || cleanAnswer(outputText(data), knowledge, { photo: Boolean(photo) }) })
      }

      if (url.pathname === '/api/live') {
        if (typeof body.sdp !== 'string' || !body.sdp.startsWith('v=0')) return json(400, { error: 'no_sdp' })
        if (left.voice-- <= 0) return json(429, { error: 'limit_reached' })
        const r = await openai('/live/sessions', {
          session: {
            model: liveModel, instructions: voiceInstructions(cleanName(body.name)), store: false,
            audio: { output: { voice } }, delegation: { type: 'client', acknowledgement_delay_ms: 800 },
          },
          transport: { type: 'webrtc', sdp: body.sdp },
        }, 15000)
        if (!r.ok) return upstream(json, 'live', r.status)
        const data = await r.json()
        return json(201, { sdp: data.transport.sdp })
      }
      return json(404, { error: 'not_found' })
    } catch (e) {
      if (e.message === 'bad_json' || e.message === 'too_big') return json(400, { error: e.message })
      console.error('Buddy server problem:', e.name) // never the child's words
      return json(502, { error: 'ai_unreachable' })
    }
  })
}

function upstream(json, where, status) {
  console.error(`OpenAI said no to "${where}": HTTP ${status}` + (status === 401 ? ' (check the key)' : status === 429 ? ' (out of credit, or too many requests)' : ''))
  return json(502, { error: 'ai_error', status })
}
function readJson(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const parts = []
    req.on('data', c => { if ((size += c.length) > max) { reject(new Error('too_big')); req.pause() } else parts.push(c) })
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')) } catch { reject(new Error('bad_json')) } })
    req.on('error', reject)
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Best place for the key is the folder ABOVE the repo: it cannot be committed or served from there.
  const spots = [path.join(HERE, '../../.env'), path.join(HERE, '../.env'), path.join(HERE, '.env')]
  const found = spots.find(existsSync)
  if (found) process.loadEnvFile(found)
  if (found && found !== spots[0]) console.warn('Safer: move .env to the folder above the repo. The page on port 8800 can serve files from inside it.')
  const port = Number(process.env.BUDDY_PORT || 8790)
  createServer().listen(port, '127.0.0.1', () => console.log(`Buddy is at http://localhost:${port}  (${process.env.OPENAI_API_KEY ? 'OpenAI key found: live mode' : 'no key: demo mode'})`))
}
