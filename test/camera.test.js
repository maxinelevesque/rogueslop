import test from 'node:test'
import assert from 'node:assert/strict'
import { TILE, cameraArm, followCamera, movement } from '../src/camera.js'
import { id, newGame } from '../src/game.js'

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} vs ${expected}`)

test('rapid movement follows both legs of a bend with the turn at the corner', () => {
  const travel = movement({ x: 0, z: 0, dir: 0 })
  travel.push({ x: 0, z: -1, dir: 0 })
  travel.push({ x: 0, z: -1, dir: 1 })
  travel.push({ x: 1, z: -1, dir: 1 })
  const phases = new Set()
  for (let frame = 0; frame < 60; frame++) {
    const { x, z, yaw, stride, turn } = travel.advance(1 / 60, true)
    if (turn) {
      close(x, 0)
      close(z, -TILE)
      close(stride, 0)
      phases.add('turn')
    } else if (z > -TILE) {
      close(x, 0)
      close(yaw, 0)
      phases.add('walk north')
    } else {
      close(z, -TILE)
      close(yaw, -Math.PI / 2)
      if (x > 0 && x < TILE) phases.add('walk east')
    }
  }
  assert.deepEqual([...phases], ['walk north', 'turn', 'walk east'])
  close(travel.advance(0, true).x, TILE)
})

test('turns across north take the short arc and disabling motion drains queued inputs', () => {
  const travel = movement({ x: 0, z: 0, dir: 0 })
  travel.push({ x: 0, z: 0, dir: 3 })
  close(travel.advance(0.14, true).yaw, Math.PI / 4)
  travel.push({ x: -1, z: 0, dir: 3 })
  travel.push({ x: -1, z: 0, dir: 0 })
  const pose = travel.advance(0, false)
  close(pose.yaw, 0)
  close(pose.x, -TILE)
  close(pose.stride, 0)
  assert.equal(pose.turn, null)
})

test('camera clears the walls through turns and tile crossings on generated floors', () => {
  for (const seed of [8, 43, 982]) {
    const { tiles } = newGame(seed)
    const reach = cameraArm(tiles)
    for (const key of Object.keys(tiles).filter((_, i) => i % 7 === 0)) {
      const [a, b] = key.split(',').map(Number)
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [0, 1],
      ]) {
        if (!tiles[id(a + i, b + j)]) continue
        const x = (a + i / 2) * TILE,
          z = (b + j / 2) * TILE
        for (let angle = 0; angle < 32; angle++) {
          const yaw = (angle * Math.PI) / 16
          const back = reach({ x, z, yaw }, 4.5)
          assert.ok(back >= 1.08 - 1e-7 && back <= 4.5)
          for (let n = 0; n <= 10; n++) {
            const cx = x + (Math.sin(yaw) * back * n) / 10
            const cz = z + (Math.cos(yaw) * back * n) / 10
            for (const dx of [-0.31, 0.31])
              for (const dz of [-0.31, 0.31])
                assert.ok(tiles[id(Math.round((cx + dx) / TILE), Math.round((cz + dz) / TILE))])
          }
        }
      }
    }
  }
})

test('the follow camera pulls in for a side wall and holds the hero in frame', () => {
  const tiles = { '0,0': true, '0,1': true, '0,2': true }
  const chase = followCamera(tiles)
  const travel = movement({ x: 0, z: 0, dir: 0 })
  const frame = () => chase(travel.advance(1 / 60, true), 1.5, 60, 1 / 60, true)
  let last = frame().back
  close(last, 4.5)
  travel.push({ x: 0, z: 0, dir: 1 })
  for (let i = 0; i < 20; i++) {
    const { height, pitch, back } = frame()
    assert.ok(back <= last && last - back < 0.65)
    close(Math.tan(Math.atan2(height - 0.96, back) - pitch) / Math.tan(Math.PI / 6), 0.35)
    last = back
  }
  close(last, 1.08)
})
