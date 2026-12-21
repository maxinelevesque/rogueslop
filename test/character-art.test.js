import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { classes } from '../src/saves.js'
import { roads } from '../src/roads.js'
import { monsters } from '../src/game.js'
import { looks } from '../src/creatures.js'
import { costume, residents } from '../src/residents.js'

const folk = roads.flatMap((r) => r.folk)
const guardians = roads.map((r) => r.guardianArt)

test('every monster and guardian has its own silhouette and hit colour', () => {
  assert.deepEqual(Object.keys(looks).sort(), [...Object.keys(monsters), ...guardians].sort())
  for (const [height, lift, colour] of Object.values(looks)) {
    assert.ok(height > 0 && lift >= 0 && height + lift < 4)
    assert.ok(Number.isInteger(colour) && colour >= 0 && colour <= 0xffffff)
  }
})

test('every face in the cast is a distinct, transparent, hostable PNG', () => {
  const names = [...Object.keys(looks), ...classes.map((c) => c.icon), ...folk.map((n) => n.toLowerCase())]
  const files = new Set()
  for (const name of names) {
    assert.match(name, /^[a-z]+$/)
    const data = readFileSync(new URL('../assets/' + name + '.png', import.meta.url))
    assert.equal(data.toString('hex', 0, 8), '89504e470d0a1a0a', name)
    assert.equal(data[25], 6, name + ' needs RGBA')
    const width = data.readUInt32BE(16)
    const height = data.readUInt32BE(20)
    assert.ok(Math.max(width, height) >= 160, name)
    files.add(data.toString('base64'))
  }
  assert.equal(files.size, names.length)
})

test('every town resident has a complete, renderable street model', () => {
  assert.deepEqual(Object.keys(residents).sort(), [...folk].sort())
  for (const name of folk) {
    const { body, head, height, build } = costume(name)
    assert.ok(height > 0 && build > 0 && body.length && head.length, name)
    for (const part of [...body, ...head]) {
      const [x, y, z, w, h, d, colour, ry, rz] = part
      assert.ok([x, y, z, w, h, d, ry, rz].every(Number.isFinite), name)
      assert.ok(w > 0 && h > 0 && d > 0, name)
      assert.match(colour, /^#[0-9a-f]{6}$/i, name)
    }
  }
})
