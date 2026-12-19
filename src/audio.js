// Synthesized effects and a slow modal sequence, unlocked by the first gesture.
export function audio(settings) {
  let ctx,
    master,
    timer,
    tick = 0
  function note(freq, end, length, volume, type = 'sine', delay = 0) {
    if (!ctx || !settings.sound) return
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length)
    amp.gain.setValueAtTime(0.001, t)
    amp.gain.exponentialRampToValueAtTime(volume, t + 0.012)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(amp).connect(master)
    osc.start(t)
    osc.stop(t + length + 0.01)
  }
  function start() {
    if (!window.AudioContext) return
    if (!ctx && settings.sound) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.connect(ctx.destination)
    }
    if (!ctx) return
    master.gain.value = settings.sound ? 0.5 : 0
    if (!settings.sound || !settings.music) {
      clearInterval(timer)
      timer = null
    }
    if (!settings.sound) return
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    if (!timer && settings.music)
      timer = setInterval(() => {
        if (document.hidden) return
        const f = [110, 110, 130.81, 98, 110, 87.31, 82.41, 98][Math.floor(tick / 4) % 8]
        if (tick % 4 === 0) note(f / 2, f / 2, 4, 0.083, 'triangle')
        const v = f * [2, 3, 4, 6, 4, 3, 2, 1.5][tick++ % 8]
        note(v, v * 1.002, 1.3, 0.045)
      }, 630)
  }
  function play(kind) {
    if (kind === 'swing') note(640, 54, 0.21, 0.15, 'triangle')
    if (kind === 'hit') note(121, 31, 0.17, 0.22, 'sawtooth', 0.05)
    if (kind === 'kill') note(250, 42, 0.47, 0.15, 'square')
    if (kind === 'cast' || kind === 'frost')
      for (let i = 0; i < 5; i++) note(200 + i * 55, 920 + i * 155, 0.42, 0.047, 'triangle', i * 0.026)
    if (kind === 'step' || kind === 'turn' || kind === 'miss')
      note(kind === 'turn' ? 108 : 82, 36, 0.14, 0.13, 'triangle')
    if (kind === 'ouch') note(77, 25, 0.38, 0.18, 'sawtooth', 0.15)
    if (kind === 'bomb') note(225, 31, 0.42, 0.21, 'sawtooth')
    if (['heal', 'loot', 'level', 'descend', 'aegis', 'ether'].includes(kind))
      [440, 554, 659, 880].forEach((f, i) => note(f, f, 0.32, 0.11, 'triangle', i * 0.089))
    if (kind === 'goldstorm')
      for (let i = 0; i < 14; i++) note(790 + (i % 5) * 185, 1220, 0.32, 0.072, 'triangle', i * 0.048)
    if (kind === 'click') note(520, 720, 0.08, 0.055, 'square')
  }
  return { start, play }
}
