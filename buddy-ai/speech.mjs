import { itemReply, localReply, safetyCheck, cleanName } from './engine.js'
import { townIn } from './places.js'

// Every audible answer, including a microphone follow-up, uses this one narrator.
const NARRATOR = Object.freeze({
  model: 'gpt-audio-1.5', voice: 'marin',
  directions: 'Read the supplied text exactly once in your natural Marin speaking voice. Keep the same warm, clear tone, neutral English accent, middle register and steady conversational pace throughout. Speak as one adult narrator. Keep your voice unchanged for questions and quoted words. Do not imitate characters, change accents, sing, add an introduction or answer the text.',
})
const MAX_BYTES = 192 * 1024
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
const unavailable = status => Response.json({ error: 'speech_unavailable' }, { status, headers })

// Match complete public replies exactly. Never add user inputs, place lookups or personal greetings.
function scripts(k) {
  const allowed = new Set([localReply('hello', k).reply.lines.join(' ')])
  for (const item of k.items) {
    allowed.add(itemReply(item, k).lines.join(' '))
    if (item.bin === 'trash') allowed.add([item.why, k.whyBin.trash.lines[0]].join(' '))
  }
  for (const why of Object.values(k.whyBin)) allowed.add(why.lines.join(' '))
  for (const ask of k.asks) if (ask.lines) allowed.add(ask.lines.join(' '))
  for (const which of k.whichOne) allowed.add(which.ask)
  return allowed
}

// Only the returned transcript gets a relaxed comparison. Preserve words, order and negation.
const words = text => text.normalize('NFKC').toLowerCase().replace(/['’]/g, '')
  .replace(/[\p{P}\s]+/gu, ' ').trim().replace(/\b4\b/g, 'four').replace(/\b10\b/g, 'ten')

async function render(key, text, base) {
  const result = await fetch(base + '/chat/completions', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(6800),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: NARRATOR.model, store: false, max_completion_tokens: 512,
      modalities: ['text', 'audio'], audio: { voice: NARRATOR.voice, format: 'mp3' },
      messages: [
        { role: 'system', content: NARRATOR.directions },
        { role: 'user', content: text },
      ],
    }),
  })
  if (!result.ok || Number(result.headers.get('content-length')) > MAX_BYTES * 2) return null
  const choice = (await result.json())?.choices?.[0], audio = choice?.message?.audio
  if (choice?.finish_reason !== 'stop' || choice.message?.refusal ||
      typeof audio?.transcript !== 'string' || words(audio.transcript) !== words(text) ||
      typeof audio.data !== 'string' || audio.data.length > MAX_BYTES * 4 / 3) return null

  const raw = atob(audio.data)
  if (raw.length < 4 || !(raw.startsWith('ID3') ||
      (raw.charCodeAt(0) === 255 && (raw.charCodeAt(1) & 0xe6) === 0xe2))) return null
  return audio.data
}

// Only the server can supply a checked answer. Never narrate a question, location, name or photo here.
function generalAnswer(k, request, reply) {
  if (request?.readAloud !== true || request.photo || !request.text || reply?.checked !== 'ok' ||
      !['item', 'ask'].includes(reply.kind) || !reply.lines?.length) return null
  const text = reply.lines.join(' ')
  if (text.length > 230 || !/^[a-zA-Z ,.!?'’\-]+$/.test(text) ||
      townIn(request.text) || townIn(text) || safetyCheck(text, k) ||
      text.toLowerCase().includes(cleanName(request.name).toLowerCase()) ||
      text.toLowerCase().includes(request.text.trim().toLowerCase()) ||
      /\b(name|address|school|family|phone number|live at|stay at|call me|meet me|my|mum|dad)\b/i.test(text) ||
      /[a-z,] [A-Z]/.test(text.replaceAll('Singapore', 'singapore'))) return null
  return text
}

const baseURL = 'https://api.openai.com/v1'
const encoder = new TextEncoder()
const line = data => encoder.encode(JSON.stringify(data) + '\n')

// Both paths share an instance budget. Only public scripts may be cached or shared.
export function createSpeech(knowledge) {
  const allowed = scripts(knowledge), cache = new Map(), pending = new Map(), recent = []
  let attempts = 0, active = 0
  function generate(env, text, base) {
    const now = Date.now()
    while (recent.length && recent[0] <= now - 60_000) recent.shift()
    if (!(attempts < Number(env.BUDDY_MAX_SPEECH_CALLS ?? 40)) ||
        recent.length >= 10 || active >= 3 || !env.OPENAI_API_KEY?.trim()) return null
    attempts++
    active++
    recent.push(now)
    return render(env.OPENAI_API_KEY.trim(), text, base).catch(() => null).finally(() => { active-- })
  }

  async function script(env, body, base = baseURL) {
    if (!body || Object.keys(body).length !== 1 || !Object.hasOwn(body, 'text') ||
        typeof body.text !== 'string' || !allowed.has(body.text)) return unavailable(400)
    if (!env.OPENAI_API_KEY?.trim()) return unavailable(503)
    const { text } = body
    let bytes = cache.get(text)
    if (!bytes) {
      if (!pending.has(text)) {
        const job = generate(env, text, base)
        if (!job) return unavailable(429)
        pending.set(text, job.then(data => {
          if (!data) return null
          const clip = Uint8Array.from(atob(data), c => c.charCodeAt(0))
          if (cache.size >= 12) cache.delete(cache.keys().next().value)
          cache.set(text, clip)
          return clip
        }).finally(() => pending.delete(text)))
      }
      bytes = await pending.get(text)
    }
    return bytes ? new Response(bytes, { headers: { ...headers, 'Content-Type': 'audio/mpeg' } }) : unavailable(502)
  }

  // Only called on the server's final /api/ask result. The first line is immediately readable.
  // Audio is sent once on the same connection and is never accepted from the client.
  function answer(env, request, reply, base = baseURL) {
    const text = generalAnswer(knowledge, request, reply)
    if (!text) return null
    const job = generate(env, text, base)
    if (!job) return null
    return new Response(new ReadableStream({
      async start(controller) {
        controller.enqueue(line({ reply }))
        const audio = await job
        if (controller.desiredSize === null) return
        controller.enqueue(line({ audio }))
        controller.close()
      },
    }), { headers: { ...headers, 'Content-Type': 'application/x-ndjson; charset=utf-8' } })
  }

  return { script, answer }
}
