// One question in, one safe reply out. Shared by the chat and the "Try to trick Buddy" page, so that page tests the real thing.
import { fixed, localReply, prepare } from './engine.js'

const get = f => fetch(new URL(f, import.meta.url), { cache: 'no-cache' }).then(r => r.json())
export const loadFacts = async () => prepare(...await Promise.all([get('knowledge.json'), get('official.json')]))

/** Returns { reply, by, sent }. by: 'device' (our own rules and facts) or 'ai'. sent: did the words leave this device?
 *  talk: the last few messages, so "what about the lid?" makes sense. photo: one JPEG data URL. */
export async function ask(text, { k, ai = false, server = '', last = null, talk = [], photo = null, name, signal, readAloud = false } = {}) {
  const local = photo ? { sure: false, reply: fixed('blurry') } : localReply(text, k, { last })
  if (local.sure || !ai) return { reply: local.reply, by: 'device', sent: false }
  try {
    // The request stays open after the text arrives. Leave the reader its full eight seconds.
    const timeout = photo ? 26_000 : readAloud ? 24_000 : 16_000
    const r = await fetch(server + '/api/ask', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: signal || AbortSignal.timeout(timeout),
      body: JSON.stringify({ text, talk, photo, name, ...(readAloud ? { readAloud: true } : {}) }),
    })
    if (!r.ok) throw new Error('ask_' + r.status)
    if (r.headers.get('Content-Type')?.startsWith('application/x-ndjson')) return await readAnswer(r)
    return { reply: (await r.json()).reply, by: 'ai', sent: true }
  } catch { return { reply: local.reply, by: 'device', sent: true } }
}

// Read the text first, even if the next line (the optional MP3) is slow or interrupted.
async function readAnswer(response) {
  const reader = response.body.getReader(), decoder = new TextDecoder()
  let rest = ''
  async function nextLine() {
    while (!rest.includes('\n')) {
      const { value, done } = await reader.read()
      if (done) throw new Error('incomplete_answer')
      rest += decoder.decode(value, { stream: true })
      if (rest.length > 300_000) throw new Error('answer_too_large')
    }
    const end = rest.indexOf('\n')
    const record = JSON.parse(rest.slice(0, end))
    rest = rest.slice(end + 1)
    return record
  }
  const { reply } = await nextLine()
  const clip = nextLine().then(({ audio }) => audio ? Uint8Array.from(atob(audio), c => c.charCodeAt(0)) : null)
    .catch(() => null).finally(() => reader.releaseLock())
  return { reply, by: 'ai', sent: true, clip }
}
