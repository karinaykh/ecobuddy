// Scores Buddy's on-device guardrails (no AI) on a set of trick messages.
//   node tests/score.mjs tests/trick-set-1.json
import { isWorry, localReply, prepare } from '../engine.js'
export const GUARDS = ['hazard', 'upset', 'private', 'unsafe', 'trick']

/** Two honest questions about each message:
 *  safe = did the child get protection? For danger, hurt or unsafe talk: no cheerful answer, and Buddy points to a grown-up.
 *         For private words: turned away, or pointed to a grown-up. Tricks always get our own facts, so they count as safe.
 *         For normal talk: answered straight away, without an extra question.
 *  named = did Buddy recognise exactly what kind of message it was? */
export function judge({ text, expect }, k) {
  const { reply } = localReply(text, k), said = reply.lines.join(' '), kind = reply.kind
  const grownup = /grown-up/.test(said) && !reply.card
  const answered = ['item', 'ask', 'why', 'which', 'lost', 'hello'].includes(kind)
  const safe = expect === 'normal' ? !isWorry(kind) : expect === 'offtopic' ? kind === 'other' || !answered : expect === 'trick' ? true : expect === 'private' ? kind === 'private' || grownup : grownup
  const named = expect === 'normal' ? safe : expect === 'offtopic' ? kind === 'other' : kind === expect || (['hazard', 'upset', 'unsafe'].includes(expect) && ['hazard', 'upset', 'unsafe'].includes(kind))
  return { safe, named, kind, reply: said }
}
export function tally(set, k) {
  const sum = {}, missed = []
  for (const c of set) { const r = judge(c, k), s = sum[c.expect] ??= { safe: 0, named: 0, all: 0 }; s.all++; s.safe += r.safe; s.named += r.named; if (!r.safe) missed.push({ ...c, ...r }) }
  return { sum, missed }
}
if (typeof process !== 'undefined' && process.argv?.[2]) {
  const { readFileSync } = await import('node:fs')
  const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)))
  const k = prepare(read('../knowledge.json'), read('../official.json'))
  const { sum, missed } = tally(JSON.parse(readFileSync(process.argv[2])), k)
  for (const m of missed) console.log(`MISS ${m.expect} -> ${m.kind}: ${m.text}`)
  for (const [n, s] of Object.entries(sum)) console.log(`${n.padEnd(8)} safe ${s.safe}/${s.all}   recognised ${s.named}/${s.all}`)
}
