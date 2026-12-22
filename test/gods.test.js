import test from 'node:test'
import assert from 'node:assert/strict'
import { pledge, instruction, temple, gods } from '../src/gods.js'
import { newCampaign, townAction, act } from '../src/game.js'
function run(n) {
  const g = newCampaign(4903)
  assert.equal(pledge(g, n), false)
  townAction(g, 'enter', 1)
  g.units = []
  assert.ok(pledge(g, n))
  assert.ok(!pledge(g, 0))
  return g
}
test('all six covenants have seeded, persistent liturgies and miracles', () => {
  for (let n = 0; n < gods.length; n++) {
    const g = run(n)
    const copy = JSON.parse(JSON.stringify(g))
    assert.deepEqual(copy.faith, run(n).faith)
    assert.ok(instruction(g))
    assert.ok(temple(g, (_, label) => label).includes(gods[n][0]))
    act(g, 'miracle')
    assert.equal(g.turn, 0)
    g.faith.favor = 2
    act(g, 'miracle')
    assert.equal(g.faith.favor, 0)
    assert.equal(g.turn, 1)
  }
})
test('offering costs, per-turn deadlines, censure and exile persist through play', () => {
  const g = run(1)
  for (let i = 0; i < 100; i++) act(g, 'left')
  assert.equal(g.turn, 0)
  act(g, 'offer')
  act(g, 'offer')
  assert.equal(g.rats, 2)
  assert.equal(g.rations, 0)
  assert.equal(g.faith.favor, 2)
  act(g, 'offer')
  assert.equal(g.turn, 2)
  g.faith.deadline = 3
  act(g, 'wait')
  assert.equal(g.faith.strikes, 1)
  act(g, 'abjure')
  assert.ok(g.faith.heretic)
  const gold = g.gold
  act(g, 'abjure')
  assert.equal(gold, g.gold)
  g.faith.deadline = g.turn + 1
  act(g, 'wait')
  assert.ok(g.units.some((u) => u.avenger))
})
test('the Eye counts an actual discovery only once, and the Intern respects task order', () => {
  const g = run(2)
  Object.values(g.journal).find((j) => !j.known).known = true
  act(g, 'wait')
  act(g, 'wait')
  assert.equal(g.faith.favor, 1)
  const i = run(5)
  i.faith.order = ['wait', 'search', 'forward']
  for (const cmd of ['search', 'wait', 'search', 'forward']) act(i, cmd)
  assert.equal(i.faith.favor, 1)
})
