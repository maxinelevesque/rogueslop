import test from 'node:test'
import assert from 'node:assert/strict'
import { classes } from '../src/saves.js'
import { simulate } from '../scripts/simulate.mjs'

// Keep the original Knight expedition and exercise every class on the
// same five roads. A reproducible winning route is a regression check,
// not a promise that every expedition (or every strategy) succeeds.
for (const [role, seed] of [['Knight', 7], ...classes.map((c) => [c.name, 41])]) {
  test(`${role} can bring home the Amulet with finite supplies on seed ${seed}`, () => {
    const run = simulate(role, seed)
    assert.equal(run.status, 'won', run.reason)
    assert.equal(run.depth, 69)
    assert.ok(run.attacks > 1.4 * run.kills)
    assert.ok(run.lowFood < run.turns * 0.05)
    assert.ok(run.gearDrops < run.kills * 0.15)
    if (role === 'Ranger') assert.ok(run.arrowsFired > 16)
  })
}
