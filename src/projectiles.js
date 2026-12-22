import { bestiary, changeSpecies } from './bestiary.js'
import { effects, labels, vials, wands, weaponType } from './catalog.js'
import { describe, lootDice, stats } from './equipment.js'
import { relocate } from './expedition.js'
import { wearing } from './survival.js'

export const arrowDamage = (g) =>
  6 +
  Math.floor(stats(g).power / 2) +
  (g.hero.role === 'Ranger' ? 4 + Math.floor(((g.level - 1) * 2) / 3) : 0)

// Called after the UI or keyboard picks a direction. A failed aim costs
// neither a turn nor ammunition and never leaks an unidentified effect.
export function fire(g, action, fx, { targets, hurt, log, clear, distance, impact }, uid) {
  const [mode, key] = action.split('-')
  const entry = g.journal[key]
  const weapon = g.gear.find((i) => i.id === Number(key))
  if (mode === 'shoot' && !g.arrows) return 'Out of arrows.'
  if (mode === 'zap' && (!wands.includes(key) || !entry?.count)) return 'No wand left.'
  if (mode === 'throw' && (!vials.includes(key) || !entry?.count)) return 'No vial left.'
  if (mode === 'hurl' && (!weapon || weapon.slot !== 'weapon' || wearing(g, weapon) || weapon.pinned))
    return 'Choose an unlocked spare weapon.'
  const list = targets(g, mode === 'shoot' || mode === 'zap' ? 7 : 5, uid !== undefined)
  const u = uid === undefined ? list[0] : list.find((o) => o.uid === uid)
  if (!u) return 'No clear target ahead. Face a foe first.'
  u.awake = true
  u.disguised = false
  fx.push({ kind: 'cast' })
  const dice = lootDice(g, g.turn, u.uid, 587)
  if (mode === 'shoot' || mode === 'hurl') {
    const landing = { x: u.x, z: u.z }
    if (mode === 'shoot') {
      g.arrows--
      hurt(g, u, arrowDamage(g), fx)
      log(g, 'Arrow loosed. ' + g.arrows + ' left.', 'gold')
    } else {
      g.gear.splice(g.gear.indexOf(weapon), 1)
      hurt(g, u, 10 + weapon.tier * 3 + weapon.rank * 3 + (weaponType(weapon) === 'Dagger' ? 6 : 0), fx)
      const free = [
        landing,
        ...Object.keys(g.tiles).map((k) => {
          const [x, z] = k.split(',').map(Number)
          return { x, z }
        }),
      ]
        .filter(
          (p) =>
            distance(p, g.gate) &&
            !g.loot.some((o) => !distance(o, p)) &&
            !g.traps.some((o) => !distance(o, p)),
        )
        .sort((a, b) => distance(a, landing) - distance(b, landing))[0]
      if (free) {
        const item = { ...free, type: 'gear', gear: weapon }
        g.loot.push(item)
        fx.push({ kind: 'drop', item })
        log(g, 'Recover ' + describe(weapon).name + ' near the impact.', 'gold')
      } else g.gear.push(weapon)
    }
    return
  }
  const effect = entry.effect
  entry.known = true
  delete entry.note
  if (mode === 'zap') {
    if (--entry.charges[0] === 0) {
      entry.charges.shift()
      entry.count--
      log(g, 'The spent wand crumbles.', 'plain')
    }
  } else entry.count--
  const name = effects[effect][0]
  log(g, labels[key][0] + ' of ' + name + '!', 'ice')
  if (u.boss && ['polymorph', 'exile', 'silence'].includes(effect)) {
    log(g, 'The Iris resists the spell.', 'hurt')
    return
  }
  switch (effect) {
    case 'lightning': {
      const chain = g.units.filter((o) => o !== u && distance(o, u) <= 2.5 && clear(g, o, u))
      hurt(g, u, 16, fx)
      for (const o of chain) hurt(g, o, 8, fx)
      break
    }
    case 'frostRay':
      u.frozen = 4
      hurt(g, u, 8, fx)
      break
    case 'polymorph': {
      const pool = Object.keys(bestiary).filter((t) => t !== u.type && bestiary[t].depth <= g.floor + 1)
      changeSpecies(u, pool[Math.floor(dice() * pool.length)], g.floor)
      log(g, 'Transformed into ' + bestiary[u.type].name + '!', 'violet')
      fx.push({ kind: 'rebuild' })
      break
    }
    case 'exile':
      relocate(g, u, fx)
      break
    case 'slow':
      u.slow = 12
      break
    case 'silence':
      u.cancelled = true
      delete u.elite
      delete u.mark
      break
    case 'siphon':
      g.hp = Math.min(stats(g).maxHp, g.hp + Math.min(u.hp, 9))
      hurt(g, u, 9, fx)
      break
    case 'fire':
      u.burning = 3
      hurt(g, u, 10, fx)
      break
    case 'venom':
      u.burning = 4
      hurt(g, u, 12, fx)
      break
    case 'visions':
    case 'blindness':
      u.frozen = 4
      break
    case 'sight':
      u.revealed = true
      u.afraid = 3
      log(g, 'Revealed and startled!', 'ice')
      break
    case 'shadow':
      u.afraid = 6
      break
    case 'vitality':
    case 'healing':
    case 'remedy':
      u.hp = u.max
      u.burning = 0
      log(g, 'The creature heals!', 'hurt')
      break
    case 'haste':
    case 'strength':
    case 'insight':
      u.fury = 3
      log(g, 'The creature grows stronger!', 'hurt')
      break
    case 'nectar':
      u.frozen = 2
      break
  }
  impact?.(u, effect)
}
