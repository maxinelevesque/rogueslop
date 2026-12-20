import test from 'node:test'
import assert from 'node:assert/strict'
import { act, choose, dirs, id, newGame, targets, distance, visible } from '../src/game.js'

function routes(g) {
  const queue = [[g.x, g.z]],
    paths = new Map([[id(g.x, g.z), []]])
  for (const [x, z] of queue) {
    const path = paths.get(id(x, z))
    dirs.forEach(([a, b], i) => {
      const k = id(x + a, z + b)
      if (g.tiles[k] && !paths.has(k)) {
        paths.set(k, [...path, i])
        queue.push([x + a, z + b])
      }
    })
  }
  return paths
}

test('all chambers connect and spawns are valid for 500 seeds', () => {
  for (let i = 0; i < 500; i++) {
    const g = newGame(i)
    const paths = routes(g)
    assert.equal(paths.size, Object.keys(g.tiles).length)
    const occupied = new Set()
    for (const p of [...g.units, ...g.loot, g.gate, g]) {
      const here = id(p.x, p.z)
      assert.ok(paths.has(here))
      assert.ok(!occupied.has(here), 'overlapping spawn at ' + here)
      occupied.add(here)
    }
    assert.equal(g.loot.filter((o) => o.type === 'key').length, 1)
  }
})
test('turning, a blocked move and an invalid potion are free', () => {
  const g = newGame(43)
  const snapshot = structuredClone(g.units)
  act(g, 'left')
  act(g, 'left')
  assert.equal(g.dir, 2)
  act(g, 'potion')
  act(g, 'strike')
  g.x = 2
  g.z = 1
  act(g, 'forward')
  assert.equal(g.turn, 0)
  assert.equal(g.potions, 3)
  assert.deepEqual(g.units, snapshot)
})
test('moving into a foe attacks, spells cost mana and waiting recovers it', () => {
  const g = newGame(47)
  g.units = g.units.filter((u) => u.x === 0 && u.z === -2)
  act(g, 'forward')
  assert.equal(g.z, -1)
  assert.equal(g.hp, 28)
  act(g, 'forward')
  assert.equal(g.z, -1)
  assert.equal(g.units[0].hp, 2)
  act(g, 'bolt')
  assert.equal(g.mp, 9)
  assert.equal(g.kills, 1)
  assert.equal(g.units.length, 0)
  act(g, 'wait')
  assert.equal(g.mp, 12)
  act(g, 'potion')
  assert.equal(g.hp, 30)
  assert.equal(g.potions, 2)
})
test('nova freezes every nearby enemy for three enemy phases', () => {
  const g = newGame(44)
  const near = g.units.filter((u) => distance(u, g) < 3.5)
  assert.equal(near.length, 3)
  const before = near.map((u) => id(u.x, u.z))
  act(g, 'frost')
  assert.equal(g.mp, 7)
  act(g, 'wait')
  act(g, 'wait')
  assert.deepEqual(
    near.map((u) => id(u.x, u.z)),
    before,
  )
  act(g, 'wait')
  assert.notDeepEqual(
    near.map((u) => id(u.x, u.z)),
    before,
  )
})
test('the dead stay dead and cannot spend resources', () => {
  const g = newGame(888)
  g.hp = 1
  act(g, 'forward')
  assert.equal(g.status, 'dead')
  const after = structuredClone(g)
  act(g, 'potion')
  act(g, 'forward')
  choose(g, 2)
  assert.deepEqual(g, after)
})
test('treasure is collected once and a locked portal cannot skip a floor', () => {
  const g = newGame(100)
  g.units = []
  act(g, 'west')
  act(g, 'forward')
  act(g, 'forward')
  assert.equal(g.gold, 20)
  assert.equal(g.potions, 4)
  act(g, 'back')
  act(g, 'forward')
  assert.equal(g.gold, 20)
  act(g, 'east')
  act(g, 'forward')
  act(g, 'forward')
  assert.deepEqual([g.x, g.z, g.floor], [0, -4, 1])
})
test('relic choice persists across JSON save and floor transition', () => {
  const g = newGame(222)
  g.xp = g.next
  act(g, 'wait')
  assert.equal(g.status, 'level')
  const saved = JSON.parse(JSON.stringify(g))
  choose(saved, 1)
  assert.equal(saved.magic, 12)
  saved.key = true
  saved.x = 0
  saved.z = -3
  saved.units = []
  act(saved, 'forward')
  assert.equal(saved.floor, 2)
  assert.equal(saved.key, false)
  assert.equal(saved.maxMp, 15)
  assert.equal(saved.relics[1], 1)
})

// Play by the same actions as the UI. No regeneration trick, stat changes or teleports.
function run(seed) {
  const g = newGame(seed)
  for (let i = 0; i < 1500 && !['dead', 'won'].includes(g.status); i++) {
    if (g.status === 'level') {
      choose(g, g.level % 3 === 0 ? 1 : 0)
      continue
    }
    const near = g.units
      .filter((u) => distance(g, u) <= 3.5 && visible(g, u))
      .sort((a, b) => distance(a, g) - distance(b, g))
    const target = near[0]
    if ((g.hp < 14 || g.poison) && g.potions) act(g, 'potion')
    else if (g.food <= 30 && g.rations && !target) act(g, 'eat')
    else if (g.snare && !target) act(g, 'wait')
    else if (g.mp >= 5 && near.some((u) => !u.frozen) && (near.length > 1 || target.boss)) act(g, 'frost')
    else if (target && (g.mp >= 3 || distance(g, target) <= 2)) {
      if (!targets(g, 7).includes(target)) act(g, 'right')
      else act(g, distance(g, target) <= 2 ? 'strike' : 'bolt', target.uid)
    } else {
      const goal =
        target ||
        (g.boss ? g.units.find((u) => u.boss) : g.key ? g.gate : g.loot.find((o) => o.type === 'key'))
      const path = routes(g).get(id(goal.x, goal.z))
      act(g, ['forward', 'east', 'back', 'west'][(path[0] - g.dir + 4) % 4])
    }
  }
  return g
}
test('a legal route through five floors can defeat the Last Iris and escape', () => {
  for (const seed of [7, 21, 2026]) {
    const g = run(seed)
    assert.equal(g.status, 'won', 'seed ' + seed + ' floor ' + g.floor + ' at turn ' + g.turn)
    assert.equal(g.deepest, 5)
    assert.equal(g.floor, 1)
    assert.ok(g.returning)
    assert.ok(g.kills >= 5)
  }
})

test('Goldstorm needs funds and damages only enemies within reach', () => {
  const g = newGame(944)
  const outside = g.units.filter((u) => distance(g, u) > 6)
  const hp = outside.map((u) => u.hp)
  act(g, 'goldstorm')
  assert.equal(g.turn, 0)
  g.gold = 30
  const fx = act(g, 'goldstorm')
  assert.equal(fx[0].kind, 'goldstorm')
  assert.equal(g.kills, 3)
  assert.equal(g.gold, 13)
  assert.deepEqual(
    outside.map((u) => u.hp),
    hp,
  )
})

test('tapping can target a visible foe beside the hero without auto-targeting sideways or behind', () => {
  const g = newGame(888)
  const side = g.units[0],
    behind = g.units[1]
  Object.assign(side, { x: 1, z: 0 })
  Object.assign(behind, { x: 0, z: 1 })
  g.units = [side, behind]
  assert.equal(act(g, 'strike')[0].kind, 'miss')
  assert.equal(act(g, 'bolt', behind.uid)[0].kind, 'miss')
  assert.equal(act(g, 'bolt', side.uid)[0].kind, 'cast')
  assert.equal(g.kills, 1)
  assert.equal(g.turn, 1)
})
