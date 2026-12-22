// One question in, one safe reply out. Shared by the chat and the "Try to trick Buddy" page, so that page tests the real thing.
import { fixed, localReply, prepare } from './engine.js'

const get = f => fetch(new URL(f, import.meta.url), { cache: 'no-cache' }).then(r => r.json())
export const loadFacts = async () => prepare(...await Promise.all([get('knowledge.json'), get('official.json')]))

/** Returns { reply, by, sent }. by: 'device' (our own rules and facts) or 'ai'. sent: did the words leave this device?
 *  talk: the last few messages, so "what about the lid?" makes sense. photo: one JPEG data URL. */
export async function ask(text, { k, ai = false, server = '', last = null, talk = [], photo = null, name, signal } = {}) {
  const local = photo ? { sure: false, reply: fixed('blurry') } : localReply(text, k, { last })
  if (local.sure || !ai) return { reply: local.reply, by: 'device', sent: false }
  try {
    const r = await fetch(server + '/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: signal || AbortSignal.timeout(photo ? 26000 : 16000), body: JSON.stringify({ text, talk, photo, name }) })
    if (!r.ok) throw new Error('ask_' + r.status)
    return { reply: (await r.json()).reply, by: 'ai', sent: true }
  } catch { return { reply: local.reply, by: 'device', sent: true } }
}
