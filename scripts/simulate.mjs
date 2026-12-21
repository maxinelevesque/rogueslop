import assert from 'node:assert/strict'
import {
  newCampaign,
  townAction,
  act as play,
  choose,
  targets,
  visible,
  distance,
  id,
  dirs,
} from '../src/game.js'
import { manage, stats, points } from '../src/equipment.js'
import { purchase } from '../src/campaign.js'
import { townState, region } from '../src/roads.js'
import { arrowDamage } from '../src/projectiles.js'
import { underfoot } from '../src/survival.js'

// Only navigation knows the generated map. Equipment, combat, shopping,
// escape and retirement all use the same actions as a human player.
function move(g, to) {
  const a = [[g.x, g.z, -1]],
    seen = new Set([id(g.x, g.z)])
  for (const [x, z, first] of a) {
    if (x === to.x && z === to.z) return first
    for (let i = 0; i < 4; i++) {
      const [dx, dz] = dirs[i],
        key = id(x + dx, z + dz)
      if (!g.tiles[key] || seen.has(key)) continue
      seen.add(key)
      a.push([x + dx, z + dz, first === -1 ? i : first])
    }
  }
  return -1
}
export function simulate(role, seed) {
  const g = newCampaign(seed, { role })
  let arrowsFired = 0,
    potions = 0,
    meals = 0,
    received = 0,
    damage = 0,
    rests = 0,
    gearDrops = 0
  function act(g, cmd, ...args) {
    const next = g.nextItem,
      rations = g.rations,
      arrows = g.arrows
    const effects = play(g, cmd, ...args)
    if (cmd === 'eat' && g.rations < rations) meals++
    if (cmd === 'shoot' && g.arrows < arrows) arrowsFired++
    gearDrops += g.nextItem - next
    for (const e of effects) {
      if (e.kind === 'ouch') {
        received++
        damage += e.amount
      }
      if (e.kind === 'heal' && cmd === 'potion') potions++
    }
    return effects
  }
  let gear = 0,
    attacks = 0,
    lowFood = 0,
    stalled = 0,
    last = -1
  manage(g, 'equip', 2)
  for (let i = 0; i < 20000; i++) {
    if (g.status === 'dead') break
    if (g.status === 'level') {
      choose(g, g.level % 3 === 0 ? 2 : 1)
      for (const skill of ['mystic', 'warden', 'alchemist', 'duelist'])
        if (points(g)) manage(g, 'learn', skill)
      continue
    }
    if (g.inTown) {
      if (townState(g).secured) {
        if (g.road.site === 4) {
          assert.ok(townAction(g, 'retire'))
          break
        }
        assert.ok(townAction(g, 'travel', g.road.site + 1))
      }
      if (g.hp < stats(g).maxHp && purchase(g, 'rest')) rests++
      while (g.gold >= 16 && g.potions < 10 + g.road.site * 2) assert.ok(purchase(g, 'potions'))
      while (g.gold >= 8 && g.rations < 3) assert.ok(purchase(g, 'rations'))
      assert.ok(townAction(g, 'enter', g.floor))
      continue
    }
    stalled = last === g.turn ? stalled + 1 : 0
    assert.ok(stalled < 10, 'no turn spent for ten consecutive inputs')
    last = g.turn
    if (g.food <= 15) lowFood++
    if (g.gear.length !== gear) {
      gear = g.gear.length
      for (const v of g.gear) if (!g.worn[v.slot] && !v.seal) manage(g, 'equip', v.id)
    }
    const foes = g.units
      .filter((u) => distance(g, u) <= 4 && visible(g, u))
      .sort((a, b) => distance(g, a) - distance(g, b))
    const u = foes[0],
      item = underfoot(g),
      s = stats(g)
    if (g.hp < s.maxHp * 0.6 && g.potions) {
      act(g, 'potion')
      continue
    }
    if (g.food < 40 && g.rations && !u) {
      act(g, 'eat')
      continue
    }
    if (item && ['relic', 'errand'].includes(item.type)) {
      act(g, 'take')
      continue
    }
    if (!u && item?.type === 'ration' && g.rations < 2) {
      act(g, 'take')
      continue
    }
    if (
      !u &&
      !g.returning &&
      g.gold >= 50 &&
      (g.hp < s.maxHp * 0.6 ||
        (g.food < 24 && !g.rations) ||
        g.potions < 3 ||
        (g.floor === region(g).depth && g.potions < 6))
    ) {
      act(g, 'lift')
      if (g.inTown) continue
    }
    if (g.snare && !u) {
      act(g, 'wait')
      continue
    }
    if (g.gold >= 30 && foes.length >= 3 && u && !u.frozen && distance(g, u) <= 2) {
      act(g, 'goldstorm')
      attacks++
      continue
    }
    if (
      g.mp >= 5 &&
      foes.some((e) => !e.frozen && distance(g, e) <= 3.5) &&
      (foes.length > 1 || u.boss || distance(g, u) <= 1)
    ) {
      act(g, 'frost')
      attacks++
      continue
    }
    const shot =
      u &&
      role === 'Ranger' &&
      g.arrows > 0 &&
      distance(g, u) > 2 &&
      (g.mp < 3 || s.magic <= arrowDamage(g))
    if (u && (shot || g.mp >= 3 || distance(g, u) <= 2)) {
      if (!targets(g, 7).includes(u)) {
        act(g, 'right')
        continue
      }
      act(
        g,
        shot ? 'shoot' : g.mp >= 3 && (distance(g, u) > 2 || s.magic >= s.power) ? 'bolt' : 'strike',
        u.uid,
      )
      attacks++
      continue
    }
    const to = u || (g.key ? g.gate : g.loot.find((o) => o.type === (g.boss ? 'relic' : 'key')))
    const iMove = move(g, to)
    assert.notEqual(iMove, -1)
    act(g, ['forward', 'east', 'back', 'west'][(iMove - g.dir + 4) % 4])
  }
  return {
    role,
    seed,
    status: g.status,
    site: g.road.site,
    floor: g.floor,
    depth: g.road.towns.reduce((n, t) => n + t.deep, 0),
    turns: g.turn,
    kills: g.kills,
    attacks,
    arrowsFired,
    received,
    damage,
    gearDrops,
    potions,
    meals,
    rests,
    lowFood,
    reason: g.status === 'dead' ? g.messages.at(-1).text : '',
  }
}
