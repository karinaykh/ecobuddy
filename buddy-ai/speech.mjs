import { itemReply, localReply } from './engine.js'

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
      model: 'gpt-audio-1.5', store: false, max_completion_tokens: 512,
      modalities: ['text', 'audio'], audio: { voice: 'marin', format: 'mp3' },
      messages: [
        { role: 'system', content: 'Read the script exactly once, including any questions. Speak warmly and clearly to a child in natural Singapore English, with gentle energy and short pauses. Do not answer, introduce, change or add words.' },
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
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

// Caps are per server or Worker instance. Duplicate requests share one paid generation.
export function createSpeech(knowledge) {
  const allowed = scripts(knowledge), cache = new Map(), pending = new Map(), recent = []
  let attempts = 0
  return async function speech(env, body, base = 'https://api.openai.com/v1') {
    if (!body || Object.keys(body).length !== 1 || !Object.hasOwn(body, 'text') ||
        typeof body.text !== 'string' || !allowed.has(body.text)) return unavailable(400)
    const key = env.OPENAI_API_KEY?.trim()
    if (!key) return unavailable(503)
    const { text } = body
    let bytes = cache.get(text)
    if (!bytes) {
      if (!pending.has(text)) {
        const now = Date.now()
        while (recent.length && recent[0] <= now - 60_000) recent.shift()
        if (!(attempts < Number(env.BUDDY_MAX_SPEECH_CALLS ?? 40)) ||
            recent.length >= 10 || pending.size >= 3) return unavailable(429)
        attempts++
        recent.push(now)
        pending.set(text, render(key, text, base).then(clip => {
          if (clip) {
            if (cache.size >= 12) cache.delete(cache.keys().next().value)
            cache.set(text, clip)
          }
          return clip
        }).catch(() => null).finally(() => pending.delete(text)))
      }
      bytes = await pending.get(text)
    }
    return bytes ? new Response(bytes, { headers: { ...headers, 'Content-Type': 'audio/mpeg' } }) : unavailable(502)
  }
}
