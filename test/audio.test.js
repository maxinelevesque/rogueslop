import test from 'node:test'
import assert from 'node:assert/strict'
import { audio } from '../src/audio.js'

function device(t, options = {}) {
  const sessions = []
  const intervals = new Set()
  class Context {
    state = 'running'
    currentTime = 0
    notes = 0
    resumes = 0
    constructor() {
      sessions.push(this)
    }
    createGain() {
      return {
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      }
    }
    createOscillator() {
      return {
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        start: () => this.notes++,
        stop() {},
      }
    }
    async resume() {
      this.resumes++
      if (this.blocked) throw new Error('Gesture required')
      this.state = 'running'
      this.onstatechange?.()
    }
    async close() {
      this.state = 'closed'
    }
  }
  const session = { type: 'auto' }
  globalThis.window = Object.assign(new EventTarget(), {
    AudioContext: Context,
    navigator: { audioSession: session },
  })
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  t.mock.method(globalThis, 'setInterval', (callback) => {
    intervals.add(callback)
    return callback
  })
  t.mock.method(globalThis, 'clearInterval', (timer) => intervals.delete(timer))
  const settings = { sound: true, music: false, ...options }
  const game = audio(settings)
  function hide(hidden) {
    document.hidden = hidden
    document.dispatchEvent(new Event('visibilitychange'))
  }
  return { game, settings, sessions, intervals, session, hide }
}

test('restore interrupted audio after returning to the page without duplicating music', (t) => {
  const { game, sessions, intervals, hide } = device(t, { music: true })
  hide(true)
  hide(false)
  assert.equal(sessions.length, 0, 'Stay silent until the first action')
  game.start()
  const ctx = sessions[0]
  game.play('click')
  assert.equal(ctx.notes, 1)
  ctx.state = 'interrupted'
  for (const beat of intervals) beat()
  game.play('hit')
  assert.equal(ctx.notes, 1, 'Never schedule into a frozen clock')
  hide(true)
  assert.equal(intervals.size, 0)
  hide(false)
  window.dispatchEvent(new Event('pageshow'))
  window.dispatchEvent(new Event('focus'))
  assert.equal(ctx.resumes, 1)
  assert.equal(intervals.size, 1)
  assert.equal(ctx.notes, 1, 'Old actions do not play on return')
  game.play('click')
  assert.equal(ctx.notes, 2)
})

test('a denied resume can retry on a gesture without replaying a burst of effects', (t) => {
  const { game, sessions } = device(t)
  game.start()
  const ctx = sessions[0]
  ctx.state = 'suspended'
  ctx.blocked = true
  game.start()
  for (let i = 0; i < 10; i++) game.play('click')
  assert.equal(ctx.notes, 0)
  ctx.blocked = false
  window.dispatchEvent(new Event('pointerup'))
  assert.equal(ctx.resumes, 2)
  assert.equal(ctx.notes, 1)
})

test('replace a closed context and let Test sound rebuild a stalled running context', async (t) => {
  const { game, sessions, intervals } = device(t, { music: true })
  game.start()
  await sessions[0].close()
  game.start()
  game.play('click')
  assert.equal(sessions[1].notes, 1)
  game.start(true)
  assert.equal(sessions[1].state, 'closed')
  game.play('loot')
  assert.equal(sessions[2].notes, 4)
  assert.equal(intervals.size, 1)
})

test('media output is opt-in and releases while muted or hidden', (t) => {
  const { game, settings, session, sessions, hide, intervals } = device(t, { music: true })
  game.start()
  assert.equal(session.type, 'auto')
  settings.mediaAudio = true
  game.start()
  assert.equal(session.type, 'playback')
  hide(true)
  assert.equal(session.type, 'auto')
  hide(false)
  assert.equal(session.type, 'playback')
  settings.sound = false
  game.start()
  hide(true)
  hide(false)
  game.play('click')
  assert.equal(sessions[0].notes, 0)
  assert.equal(intervals.size, 0)
  assert.equal(session.type, 'auto')
})

test('unavailable audio leaves game input usable', (t) => {
  const { game, session } = device(t, { mediaAudio: true })
  Object.freeze(session)
  window.AudioContext = class { constructor() { throw new Error('No device') } }
  game.start()
  game.play('click')
  delete window.AudioContext
  game.start()
  game.play('click')
})
