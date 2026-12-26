import { glory } from './marvels.js'
import { musicState, panOf } from './sky.js'
// Synthesized effects and a slow modal sequence, unlocked by the first gesture.
export function audio(settings, current = () => null) {
  let ctx,
    master,
    timer,
    pending,
    tick = 0
  const session = window.navigator?.audioSession
  // WebKit normally treats game effects as ambient. Only claim media playback
  // on request, since it can pause music from another app.
  function route(active) {
    if (!session) return
    const type = active && settings.mediaAudio ? 'playback' : 'auto'
    try {
      if (session.type !== type) session.type = type
    } catch {
      // Some embedded browsers expose a read-only audio session.
    }
  }
  function release() {
    clearInterval(timer)
    timer = null
    pending = null
    if (master) master.gain.value = 0
    route(false)
  }
  function restore() {
    if (ctx && settings.sound && !document.hidden) start()
  }
  document.addEventListener('visibilitychange', () => document.hidden ? release() : restore())
  window.addEventListener('pagehide', release)
  window.addEventListener('pageshow', restore)
  window.addEventListener('focus', restore)
  // A browser may require a real gesture even after a foreground resume.
  function unlock() {
    if (ctx && ctx.state !== 'running') restore()
  }
  window.addEventListener('pointerup', unlock, true)
  window.addEventListener('keydown', unlock, true)
  function note(freq, end, length, volume, type = 'sine', delay = 0, pan = 0) {
    if (ctx?.state !== 'running' || !settings.sound || document.hidden) return
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length)
    amp.gain.setValueAtTime(0.001, t)
    amp.gain.exponentialRampToValueAtTime(volume, t + 0.012)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(amp)
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner()
      p.pan.value = pan
      amp.connect(p).connect(master)
    } else amp.connect(master)
    osc.start(t)
    osc.stop(t + length + 0.01)
  }
  function start(reset = false) {
    if (!settings.sound || document.hidden) return release()
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    if (ctx && (reset || ctx.state === 'closed')) {
      release()
      ctx.onstatechange = null
      if (ctx.state !== 'closed') ctx.close().catch(() => {})
      ctx = master = null
    }
    route(true)
    if (!ctx) {
      try {
        ctx = new Context()
        master = ctx.createGain()
        master.connect(ctx.destination)
      } catch {
        // Denied audio must never prevent starting a run.
        ctx = master = null
        return release()
      }
      ctx.onstatechange = () => {
        if (ctx.state !== 'running' || !pending) return
        const cue = pending
        pending = null
        if (performance.now() < cue.until) play(cue.kind, cue.event)
      }
    }
    master.gain.value = 0.5
    if (!settings.music) {
      clearInterval(timer)
      timer = null
    }
    if (ctx.state === 'interrupted' || ctx.state === 'suspended')
      ctx.resume().catch(() => {})
    if (!timer && settings.music)
      timer = setInterval(() => {
        if (document.hidden || ctx.state !== 'running') return
        const { site, intensity, night } = musicState(current())
        // A shared pulse lets combat enter mid-phrase without restarting music.
        const roots = [110, 82.407, 130.81, 98, 73.416]
        const modes = [
          [0, 3, 7, 10, 12, 7, 5, 3],
          [0, 7, 1, 7, 8, 3, 1, -5],
          [0, 7, 12, 14, 10, 7, 5, 2],
          [0, 3, 7, 11, 15, 12, 8, 7],
          [0, 1, 7, 13, 12, 8, 6, 1],
        ]
        const beat = tick++ % 32
        const root = roots[site] * 2 ** ([0, -2, 3, -5][Math.floor(beat / 8)] / 12)
        const pitch = (n) => root * 2 ** (n / 12)
        if (beat % 8 === 0) note(root / 2, root / 2, 3.8, 0.072, 'triangle')
        if (beat % 2 === 0 || intensity >= 2) {
          const index = (intensity >= 2 ? beat : beat / 2) % 8
          const tone = pitch(modes[site][index]) * (night ? 1 : 2)
          note(
            tone,
            tone * 1.002,
            intensity < 2 ? 1.4 : 0.42,
            0.038,
            site === 1 ? 'triangle' : 'sine',
            0,
            index % 2 ? 0.26 : -0.26,
          )
        }
        if (intensity === 0 && beat % 8 === 4) note(pitch(19), pitch(19), 1.7, 0.026)
        if (intensity >= 2 && beat % 2 === 0) note(99, 33, 0.2, 0.094, 'triangle')
        if (intensity === 3 || (current()?.road && glory(current()) >= 50 && intensity >= 2)) {
          note(125, 34, 0.18, 0.11, 'sine', 0.08)
          note(pitch(beat % 2 ? -12 : -7), pitch(-12), 0.13, 0.025, 'square', 0.155)
          if (beat % 4 === 2) note(8200, 760, 0.066, 0.019, 'triangle', 0.09)
        }
        if (intensity === 3) {
          note(pitch(7), pitch(6), 0.24, 0.031, 'sawtooth')
          if (beat % 4 === 3) note(180, 54, 0.14, 0.083, 'triangle', 0.14)
        }
      }, 314)
  }
  function play(kind, event) {
    if (!ctx || !settings.sound || document.hidden) return
    // Keep at most the current gesture while unlocking. Never queue a backlog
    // of effects or music on a frozen audio clock.
    if (ctx.state !== 'running') {
      pending = { kind, event, until: performance.now() + 400 }
      return
    }
    pending = null
    const pan = panOf(current(), event)
    if (kind === 'warning' || kind === 'phase') {
      note(184, 69, 0.47, 0.12, 'triangle', 0, pan)
      note(277, 138, 0.55, 0.065, 'sawtooth', 0.12, pan)
    }
    if (kind === 'summon') note(66, 392, 0.46, 0.091, 'triangle', 0, pan)
    if (kind === 'swing') note(640, 54, 0.21, 0.15, 'triangle')
    if (kind === 'hit') note(121, 31, 0.17, 0.22, 'sawtooth', 0.05, pan)
    if (kind === 'kill') note(250, 42, 0.47, 0.15, 'square', 0, pan)
    if (kind === 'cast' || kind === 'frost')
      for (let i = 0; i < 5; i++) note(200 + i * 55, 920 + i * 155, 0.42, 0.047, 'triangle', i * 0.026)
    if (kind === 'step' || kind === 'turn' || kind === 'miss')
      note(kind === 'turn' ? 108 : 82, 36, 0.14, 0.13, 'triangle')
    if (kind === 'ouch') note(77, 25, 0.38, 0.18, 'sawtooth', 0.15, pan)
    if (kind === 'bomb') note(225, 31, 0.42, 0.21, 'sawtooth')
    if (['heal', 'loot', 'level', 'descend', 'aegis', 'ether'].includes(kind))
      [440, 554, 659, 880].forEach((f, i) => note(f, f, 0.32, 0.11, 'triangle', i * 0.089))
    if (kind === 'goldstorm')
      for (let i = 0; i < 14; i++) note(790 + (i % 5) * 185, 1220, 0.32, 0.072, 'triangle', i * 0.048)
    if (kind === 'click') note(520, 720, 0.08, 0.055, 'square', 0, pan)
  }
  return { start, play, canRoute: !!session }
}
