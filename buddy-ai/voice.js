// Live voice over WebRTC, using OpenAI's GPT-Live. Docs read on 22 Dec 2026:
// https://developers.openai.com/api/docs/guides/voice-webrtc?api=live
// The child talks only while the talk button is on. The voice reads out replies that have already been checked.
import { strayed } from './engine.js'

const wait = ms => new Promise(r => setTimeout(r, ms))
const IDLE_MS = 60_000, MAX_MS = 5 * 60_000 // GPT-Live bills by the minute, so never leave it running

export class LiveVoice {
  /** hooks: onHeard(text), onListening(bool), onSpeaking(bool), onEnd(reason), onGuard() */
  constructor({ server, name, knowledge, hooks }) {
    Object.assign(this, { server, name, knowledge, hooks })
    this.approved = ''; this.spoken = ''; this.heard = ''; this.collecting = false; this.listening = false; this.delegation = null; this.ended = false; this.id = 0
  }

  async start() {
    this.audio = new Audio(); this.audio.autoplay = true
    this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    try {
      const pc = this.pc = new RTCPeerConnection()
      pc.addEventListener('track', e => { this.audio.srcObject = new MediaStream([e.track]); this.audio.play().catch(() => {}) })
      pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed') this.finish('lost') })
      for (const track of this.mic.getAudioTracks()) { track.enabled = false; pc.addTrack(track, this.mic) }
      this.channel = pc.createDataChannel('oai-events')
      const started = new Promise((resolve, reject) => {
        this.channel.addEventListener('message', ({ data }) => { const e = JSON.parse(data); if (e.type === 'session.started') resolve(); this.receive(e) })
        this.channel.addEventListener('close', () => { reject(new Error('closed')); this.finish('lost') })
      })
      started.catch(() => {})
      await pc.setLocalDescription(await pc.createOffer())
      if (pc.iceGatheringState !== 'complete') await Promise.race([new Promise(r => pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r())), wait(3000)])
      const res = await fetch(this.server + '/api/live', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sdp: pc.localDescription.sdp, name: this.name }) })
      if (!res.ok) throw new Error('live_' + res.status)
      await pc.setRemoteDescription({ type: 'answer', sdp: (await res.json()).sdp })
      await Promise.race([started, wait(12000).then(() => { throw new Error('live_timeout') })])
    } catch (e) { this.release(); throw e }
    this.maxTimer = setTimeout(() => this.close('idle'), MAX_MS)
    this.touch()
  }

  touch() { clearTimeout(this.idleTimer); this.idleTimer = setTimeout(() => this.close('idle'), IDLE_MS) }
  send(event) { if (this.channel?.readyState === 'open') this.channel.send(JSON.stringify({ event_id: 'buddy_' + ++this.id, ...event })) }

  say(text) {
    this.touch()
    this.approved = text; this.spoken = ''; this.audio.muted = false
    this.send({ type: 'session.instructions.append', delegation_id: this.delegation, content: `Read the following exactly, without an introduction or explanation: <say>${text}</say>` })
    this.delegation = null
  }

  /** Start listening. With handsFree, listening stops by itself after a short pause. */
  listen(handsFree) {
    if (this.listening) return
    this.touch()
    this.audio.muted = true // stop Buddy talking over the child
    this.heard = ''; this.collecting = this.listening = true; this.handsFree = handsFree
    this.mic.getAudioTracks().forEach(t => { t.enabled = true })
    this.hooks.onListening(true)
    this.quietTimer = setTimeout(() => this.stop(), handsFree ? 7000 : 15000)
  }
  async stop() {
    if (!this.listening) return
    this.listening = false; clearTimeout(this.quietTimer)
    this.hooks.onListening(false)
    await wait(250) // catch the end of the last word
    this.mic.getAudioTracks().forEach(t => { t.enabled = false })
    // Captions arrive a little late: wait until they stop growing.
    let seen = null
    for (let i = 0; i < 6 && !(seen && seen === this.heard); i++) { seen = this.heard; await wait(450) }
    this.collecting = false
    const text = this.heard.trim(); this.heard = ''
    if (!this.ended) this.hooks.onHeard(text)
  }

  receive(e) {
    switch (e.type) {
      case 'session.input_transcript.delta':
        if (!this.collecting) return
        this.heard += e.delta
        this.hooks.onCaption?.(this.heard)
        if (this.listening && this.handsFree) { clearTimeout(this.quietTimer); this.quietTimer = setTimeout(() => this.stop(), 1500) }
        return
      case 'session.delegation.created': // hush the automatic "let me check", then answer through say()
        this.delegation = e.delegation.id
        return this.send({ type: 'session.thinking.append', delegation_id: e.delegation.id, content: '' })
      case 'session.output_transcript.delta':
        this.spoken += e.delta
        this.hooks.onSpeaking(true)
        clearTimeout(this.talkTimer); this.talkTimer = setTimeout(() => this.hooks.onSpeaking(false), 1200)
        if (!this.audio.muted && strayed(this.spoken, this.approved, this.knowledge)) { this.audio.muted = true; this.hooks.onGuard() }
        return
      case 'error': return console.warn('Buddy voice:', e.error?.code || e.error?.type)
      case 'session.closed': return this.finish(e.reason === 'close_requested' ? this.closing || 'closed' : 'lost')
    }
  }

  close(reason = 'closed') {
    if (this.ended || this.closing) return
    this.closing = reason
    this.audio.muted = true
    this.send({ type: 'session.close' })
    setTimeout(() => this.finish(reason), 4000)
  }
  finish(reason) { if (this.ended) return; this.release(); this.hooks.onEnd(this.closing || reason) }
  release() {
    this.ended = true
    for (const t of [this.idleTimer, this.maxTimer, this.quietTimer, this.talkTimer]) clearTimeout(t)
    this.mic?.getTracks().forEach(t => t.stop())
    this.channel?.close(); this.pc?.close()
    this.audio.srcObject = null
  }
}
