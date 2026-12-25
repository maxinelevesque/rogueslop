import test from 'node:test'
import assert from 'node:assert/strict'
import { gamepadReader, neighbour, streetCommand } from '../src/gamepad.js'

function sampler() {
  const read = gamepadReader()
  return (now, keys = [], axes = [], screen = 'play') => read({
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: keys.includes(i) })),
    axes,
  }, now, screen)
}

test('a held controller cannot start an action on connect or across a panel change', () => {
  const frame = sampler()
  assert.equal(frame(0, [0]), 'wake')
  assert.equal(frame(500, [0]), undefined)
  frame(510)
  assert.equal(frame(540, [0]), 'south')
  assert.equal(frame(950, [0]), undefined)
  assert.equal(frame(970, [0], [], 'shop'), undefined)
  frame(1000, [], [], 'shop')
  assert.equal(frame(1010, [0], [], 'shop'), 'south')
})

test('ignore stick drift, repeat one direction slowly and never replay missed frames', () => {
  const frame = sampler()
  frame(0)
  assert.equal(frame(1, [], [0.23, -0.51]), undefined)
  assert.equal(frame(2, [], [0.61, -0.9]), 'up')
  assert.equal(frame(80, [], [0, -0.45]), undefined)
  assert.equal(frame(110, [], [0, -0.8]), undefined)
  assert.equal(frame(500, [], [0, -0.9]), 'up')
  assert.equal(frame(510, [], [0, -0.9]), undefined)
  assert.equal(frame(6000, [], [0, -1]), 'up')
  assert.equal(frame(6010, [], [0, -1]), undefined)
  frame(6020)
  assert.equal(frame(6030, [15]), 'right')
  assert.equal(frame(6600, [15]), 'right')
})

test('wobbling across a diagonal cannot alternate two moves every frame', () => {
  const frame = sampler()
  frame(0)
  assert.equal(frame(10, [], [0.69, -0.71]), 'up')
  assert.equal(frame(24, [], [0.72, -0.68]), undefined)
  assert.equal(frame(41, [], [0.68, -0.72]), undefined)
  assert.equal(frame(70, [], [0.97, -0.19]), 'right')
  assert.equal(frame(84, [], [0.68, -0.72]), undefined)
})

test('turns, spells, purchases and potions require distinct presses', () => {
  const frame = sampler()
  frame(0)
  for (const button of [0, 4, 6, 7, 10]) {
    assert.ok(frame(20, [button]))
    assert.equal(frame(900, [button]), undefined)
    frame(990)
  }
  assert.equal(frame(1000, [], [0, 0, -0.85]), 'turnLeft')
  assert.equal(frame(3000, [], [0, 0, -0.85]), undefined)
  assert.equal(streetCommand('walk', 'south'), 'interact')
  assert.equal(streetCommand('play', 'south'), 'strike')
  assert.equal(streetCommand('play', 'west', 'invoke'), 'invoke')
  assert.equal(streetCommand('play', 'west', 'take'), 'take')
  assert.equal(streetCommand('play', 'west'), 'search')
  assert.equal(streetCommand('walk', 'rt'), undefined)
  assert.equal(streetCommand('play', 'rt'), 'bolt')
})

test('menu focus follows the intended row and column without wrapping at the edge', () => {
  const boxes = [[0, 0], [80, 0], [0, 60], [80, 60]].map(([left, top]) =>
    ({ left, top, width: 65, height: 48 }))
  assert.equal(neighbour(boxes, 0, 'right'), 1)
  assert.equal(neighbour(boxes, 1, 'down'), 3)
  assert.equal(neighbour(boxes, 3, 'left'), 2)
  assert.equal(neighbour(boxes, 2, 'up'), 0)
  assert.equal(neighbour(boxes, 0, 'left'), 0)
})
