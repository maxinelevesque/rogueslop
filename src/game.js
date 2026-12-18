import { adventurer, classes } from './saves.js'
import { provision, stats, award, describe, lootDice } from './equipment.js'
import { generate, chambers, id, roomAt } from './generate.js'
export { id, random } from './generate.js'
// One tile is one move. Orientation is independent of the turn clock.
export const dirs = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
export const floors = [
  'The Violet Crypt',
  'Ember Vaults',
  'The Drowned Halls',
  'Blood Cathedral',
  'The Last Iris',
]
export const monsters = {
  slime: { name: 'Acid Slime', hp: 8, power: 2, xp: 4 },
  skeleton: { name: 'Bone Knight', hp: 13, power: 3, xp: 6 },
  bat: { name: 'Dusk Bat', hp: 6, power: 2, xp: 3 },
  eye: { name: 'Void Eye', hp: 16, power: 4, xp: 8 },
}
export const gifts = [
  ['sword', 'Whetstone', 'Deal 2 more damage with every melee strike.'],
  ['bolt', 'Black Star', 'Spells deal 3 more damage. Gain 3 max mana.'],
  ['potion', 'Vital Blood', 'Gain 8 max health and heal 16 HP.'],
]
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function newGame(seed = Math.floor(Math.random() * 4294967296), identity) {
  const hero = adventurer(identity)
  const { hp, mp, power, magic } = classes.find((c) => c.name === hero.role)
  const g = {
    seed,
    floor: 1,
    turn: 0,
    kills: 0,
    level: 1,
    xp: 0,
    next: 12,
    gold: 0,
    hero,
    hp,
    maxHp: hp,
    mp,
    maxMp: mp,
    power,
    magic,
    potions: 3,
    messages: [],
    status: 'play',
    relics: [0, 0, 0],
  }
  provision(g)
  makeFloor(g)
  log(g, 'Tap your portrait to choose a ring.', 'ice')
  return g
}
function makeFloor(g) {
  const boss = g.floor === floors.length
  Object.assign(g, {
    ...generate(g.seed, g.floor, boss, monsters),
    x: 0,
    z: 0,
    dir: 0,
    seen: {},
    key: false,
    gate: { x: 0, z: -4 },
    boss,
    visited: {},
  })
  reveal(g)
  log(g, 'You enter ' + floors[g.floor - 1] + '.', 'violet')
  log(g, boss ? 'Slay the Last Iris.' : 'Find the golden key.', 'gold')
}
export function clear(g, a, b) {
  const n = Math.ceil(distance(a, b) * 4)
  for (let i = 1; i < n; i++) {
    if (!g.tiles[id(Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.z + ((b.z - a.z) * i) / n))])
      return false
  }
  return true
}
function reveal(g) {
  for (let x = g.x - 5; x <= g.x + 5; x++)
    for (let z = g.z - 5; z <= g.z + 5; z++)
      if (g.tiles[id(x, z)] && clear(g, g, { x, z })) g.seen[id(x, z)] = true
}
export function log(g, text, tone = 'plain') {
  g.messages.push({ text, tone })
  if (g.messages.length > 40) g.messages.shift()
}
export function nameOf(u) {
  return u.boss ? 'The Last Iris' : (u.elite ? u.elite + ' ' : '') + monsters[u.type].name
}
export const targets = (g, range, aimed = false) => {
  const [x, z] = dirs[g.dir]
  return g.units
    .filter((u) => {
      // A side-on enemy can be tapped in the wide third-person view. Automatic
      // targeting still picks a foe ahead, and neither can shoot behind a wall.
      const ahead = (u.x - g.x) * x + (u.z - g.z) * z
      return (ahead > 0 || (aimed && ahead === 0)) && distance(u, g) <= range && clear(g, u, g)
    })
    .sort((a, b) => distance(a, g) - distance(b, g))
}
export const supplies = {
  ether: ['Moon Ether', 'Refill mana.'],
  bomb: ['Cinder Bomb', 'Deal 12 damage within 3.5 tiles.'],
  aegis: ['Aegis Salt', 'Absorb the next 8 damage.'],
}

function findGear(g, dice, options, fx) {
  const item = award(g, dice, options)
  log(g, 'Found ' + describe(item).name + '!', item.tier >= 2 ? 'violet' : 'gold')
  if (!fx.some((e) => e.kind === 'loot')) fx.push({ kind: 'loot' })
}

function attack(g, u, bolt, fx) {
  const s = stats(g)
  const crit = lootDice(g, g.turn, u.uid, 99)() * 100 < s.crit
  const bonus = u.frozen ? s.shatter : 0
  const resist = bolt ? (u.elite === 'Hexproof' ? 3 : 0) : u.elite === 'Ironclad' ? 2 : 0
  const damage = Math.max(1, (bolt ? s.magic : s.power) + bonus - resist)
  if (crit || bonus)
    log(g, (crit ? 'Critical hit! ' : '') + (bonus ? 'Shatter +' + bonus + '!' : ''), 'ice')
  hurt(g, u, crit ? damage * 2 : damage, fx, crit)
}

function hurt(g, u, damage, fx, crit = false) {
  u.hp -= damage
  u.awake = true
  fx.push({ kind: 'hit', uid: u.uid, amount: damage, crit, x: u.x, z: u.z })
  if (u.hp > 0) {
    log(g, nameOf(u) + ' takes ' + damage + ' damage.')
    return
  }
  g.units.splice(g.units.indexOf(u), 1)
  const s = stats(g)
  const xp = monsters[u.type].xp + (u.elite ? 4 : 0)
  g.xp += xp
  g.gold += xp + s.bonus
  g.hp = Math.min(s.maxHp, g.hp + s.leech)
  g.mp = Math.min(s.maxMp, g.mp + s.siphon)
  g.kills++
  log(g, nameOf(u) + ' slain! +' + xp + ' XP', 'gold')
  fx.push({ kind: 'kill', uid: u.uid, x: u.x, z: u.z })
  if (u.boss) g.status = 'won'
  else {
    const dice = lootDice(g, u.uid, 0, 17)
    if (u.elite) findGear(g, dice, { minTier: g.floor >= 4 ? 3 : 2 }, fx)
    else if (u.uid === 0) findGear(g, dice, { slot: 'armor', minTier: 1 }, fx)
    else if (dice() < 0.23) findGear(g, dice, {}, fx)
  }
}
function collect(g, fx) {
  const item = g.loot.find((o) => distance(o, g) === 0)
  if (!item) return
  g.loot.splice(g.loot.indexOf(item), 1)
  const dice = lootDice(g, item.x, item.z, 37)
  const supply = (key) => {
    g.supplies[key]++
    log(g, 'Found ' + supplies[key][0] + '.', 'ice')
  }
  fx.push({ kind: 'loot' })
  if (item.type === 'key') {
    g.key = true
    log(g, 'Key found! Return to the portal.', 'gold')
  } else if (item.type === 'potion') {
    g.potions++
    log(g, 'Found a healing potion.', 'heal')
    supply(dice() < 0.5 ? 'aegis' : 'bomb')
  } else if (item.type === 'sword') {
    g.power++
    log(g, 'Forge steel! +1 melee damage.', 'gold')
    findGear(g, dice, { slot: 'weapon', minTier: 1 }, fx)
  } else if (item.type === 'scroll') {
    g.magic++
    g.maxMp += 2
    g.mp = stats(g).maxMp
    log(g, 'Arcane scroll! +1 magic, +2 max mana.', 'ice')
    findGear(g, dice, { slot: 'amulet' }, fx)
  } else if (item.type === 'spring') {
    g.hp = Math.min(stats(g).maxHp, g.hp + 12)
    g.mp = stats(g).maxMp
    fx.push({ kind: 'heal' })
    log(g, 'Moonwell restores health and mana.', 'heal')
    supply('ether')
  } else if (item.type === 'coin') {
    g.gold += 15
    log(g, 'Found a purse of 15 gold.', 'gold')
    if (roomAt(g)?.kind === 'roost') findGear(g, dice, { slot: 'boots' }, fx)
  } else {
    g.potions++
    g.gold += 20
    g.mp = stats(g).maxMp
    log(g, '+20 gold, +1 potion, mana filled!', 'gold')
    const entry = roomAt(g)?.kind === 'entry'
    findGear(g, dice, { slot: entry ? 'helm' : undefined, minTier: entry ? 1 : 2 }, fx)
    supply(['ether', 'bomb', 'aegis'][Math.floor(dice() * 3)])
  }
}
function takeDamage(g, damage, fx, attacker) {
  const blocked = Math.min(g.barrier, damage)
  g.barrier -= blocked
  damage -= blocked
  if (blocked) log(g, 'Aegis absorbs ' + blocked + ' damage.', 'ice')
  if (!damage) return
  g.hp = Math.max(0, g.hp - damage)
  log(g, (attacker ? nameOf(attacker) : 'Blood rune') + ' hits you for ' + damage + '.', 'hurt')
  fx.push({ kind: 'ouch', uid: attacker?.uid, amount: damage })
  if (!g.hp) g.status = 'dead'
}

function triggerRune(g, actor, fx) {
  const trap = g.traps?.find((p) => p.x === actor.x && p.z === actor.z)
  if (!trap) return
  g.traps.splice(g.traps.indexOf(trap), 1)
  if (actor !== g) {
    log(g, 'A foe steps on a blood rune!', 'gold')
    hurt(g, actor, 12, fx)
    return
  }
  const damage = 4 - stats(g).warding
  if (!damage) log(g, 'Your boots dispel the rune!', 'ice')
  takeDamage(g, damage, fx)
}
function enemyTurn(g, fx) {
  const s = stats(g)
  // Build a distance field once for all pursuing monsters.
  const steps = { [id(g.x, g.z)]: 0 },
    queue = [[g.x, g.z]]
  for (const [x, z] of queue)
    for (const [a, b] of dirs) {
      const key = id(x + a, z + b)
      if (g.tiles[key] && steps[key] === undefined) {
        steps[key] = steps[id(x, z)] + 1
        queue.push([x + a, z + b])
      }
    }
  for (const u of [...g.units]) {
    if (u.frozen > 0) {
      u.frozen--
      continue
    }
    const dist = distance(g, u)
    if (!u.awake) {
      if (dist > (u.type === 'bat' ? 3 : 3.3) || !clear(g, u, g)) continue
      u.awake = true
    }
    if (dist <= 1 || (u.type === 'eye' && dist <= 3.1 && clear(g, u, g) && g.turn % 2 === 0)) {
      const dmg = monsters[u.type].power + Math.floor((g.floor - 1) / 2) + (u.boss ? 2 : 0)
      // Keep fractions between hits so even 5% armor matters against slimes.
      // Use integer hundredths so a save and reload never change the outcome.
      const guard = (g.armorRemainder ?? 0) + dmg * s.armor
      g.armorRemainder = guard % 100
      takeDamage(g, dmg - Math.floor(guard / 100), fx, u)
      if (!g.hp) return
      if (u.elite === 'Hollow' && g.mp) {
        g.mp = Math.max(0, g.mp - 2)
        log(g, 'Hollow touch drains mana.', 'violet')
      }
      if (s.thorns) hurt(g, u, s.thorns, fx)
      if (g.status === 'won') return
    } else {
      let best = steps[id(u.x, u.z)],
        dest
      for (const [a, b] of dirs) {
        const x = u.x + a,
          z = u.z + b,
          d = steps[id(x, z)]
        if (d && d < best && !g.units.some((v) => v.x === x && v.z === z)) {
          dest = { x, z }
          best = d
        }
      }
      if (dest) {
        Object.assign(u, dest)
        triggerRune(g, u, fx)
        if (g.status === 'won') return
      }
    }
  }
}
export function choose(g, i) {
  if (g.status !== 'level' || !gifts[i]) return
  if (i === 0) g.power += 2
  if (i === 1) {
    g.magic += 3
    g.maxMp += 3
    g.mp = stats(g).maxMp
  }
  if (i === 2) {
    g.maxHp += 8
    g.hp = Math.min(stats(g).maxHp, g.hp + 16)
  }
  g.relics[i]++
  g.status = 'play'
  log(g, gifts[i][1] + ' acquired.', 'violet')
}
export function act(g, action, uid) {
  const fx = []
  if (g.status !== 'play') return fx
  const s = stats(g)
  const fail = (text) => {
    log(g, text)
    return [{ kind: 'miss' }]
  }
  if (action === 'left' || action === 'right') {
    g.dir = (g.dir + (action === 'left' ? 3 : 1)) % 4
    return [{ kind: 'turn' }]
  }
  const offset = ['forward', 'east', 'back', 'west'].indexOf(action)
  if (offset !== -1) {
    const [a, b] = dirs[(g.dir + offset) % 4]
    const x = g.x + a,
      z = g.z + b
    if (!g.tiles[id(x, z)]) return fail('A solid wall blocks your path.')
    const u = g.units.find((v) => v.x === x && v.z === z)
    if (u) {
      fx.push({ kind: 'swing' })
      attack(g, u, false, fx)
    } else {
      g.x = x
      g.z = z
      fx.push({ kind: 'step' })
      const room = roomAt(g)
      if (room?.kind && room.kind !== 'entry' && !g.visited[id(room.x, room.z)]) {
        g.visited[id(room.x, room.z)] = true
        log(g, chambers[room.kind].name + ' discovered.', 'violet')
      }
      collect(g, fx)
      triggerRune(g, g, fx)
      reveal(g)
    }
  } else if (action === 'strike' || action === 'bolt') {
    const bolt = action === 'bolt'
    if (bolt && g.mp < 3) return fail('Need 3 mana. Wait to recharge.')
    const options = targets(g, bolt ? 7 : 2.01, uid !== undefined)
    const u = uid === undefined ? options[0] : options.find((o) => o.uid === uid)
    if (!u) return fail(bolt ? 'No visible enemy ahead.' : 'Out of reach. Move closer.')
    if (bolt) g.mp -= 3
    fx.push({ kind: bolt ? 'cast' : 'swing' })
    attack(g, u, bolt, fx)
  } else if (action === 'goldstorm') {
    if (g.gold < 30) return fail('Goldstorm needs 30 gold.')
    const list = g.units.filter((u) => distance(u, g) <= 6 && clear(g, u, g))
    if (!list.length) return fail('No foes in Goldstorm range.')
    g.gold -= 30
    fx.push({ kind: 'goldstorm' })
    for (const u of list) hurt(g, u, 24, fx)
    log(g, 'Goldstorm! The coins demand blood.', 'gold')
  } else if (action === 'frost') {
    if (g.mp < 5) return fail('Need 5 mana. Wait to recharge.')
    const list = g.units.filter((u) => distance(u, g) <= 3.5 && clear(g, u, g))
    if (!list.length) return fail('No enemies in frost range.')
    g.mp -= 5
    fx.push({ kind: 'frost' })
    for (const u of list) {
      u.frozen = 3 + s.freeze
      hurt(g, u, Math.max(1, s.magic - 5 - (u.elite === 'Hexproof' ? 3 : 0)), fx)
    }
    log(g, 'Frost Nova freezes nearby foes!', 'ice')
  } else if (Object.hasOwn(supplies, action)) {
    if (!g.supplies[action]) return fail('None left.')
    if (action === 'ether') {
      if (g.mp === s.maxMp) return fail('Mana is full.')
      g.mp = s.maxMp
      fx.push({ kind: 'ether' })
      log(g, 'Moon Ether restores your mana.', 'ice')
    } else if (action === 'aegis') {
      if (g.barrier) return fail('Aegis is already active.')
      g.barrier = 8
      fx.push({ kind: 'aegis' })
      log(g, 'Aegis shields you for 8 damage.', 'ice')
    } else {
      const near = g.units.filter((u) => distance(u, g) <= 3.5 && clear(g, u, g))
      if (!near.length) return fail('No enemies in blast range.')
      fx.push({ kind: 'bomb' })
      for (const u of near) hurt(g, u, 12, fx)
    }
    g.supplies[action]--
  } else if (action === 'potion') {
    if (!g.potions) return fail('No potions left.')
    if (g.hp === s.maxHp) return fail('Already at full health.')
    g.potions--
    const amount = Math.min(s.maxHp - g.hp, 16 + s.medicine)
    g.hp += amount
    log(g, 'Restored ' + amount + ' health.', 'heal')
    fx.push({ kind: 'heal' })
  } else if (action === 'wait') {
    log(g, 'You wait and recover mana.', 'ice')
  } else return fx
  g.turn++
  if (!['bolt', 'frost'].includes(action)) g.mp = Math.min(s.maxMp, g.mp + (action === 'wait' ? 3 : 1))
  if (g.status !== 'play') return fx
  if (distance(g, g.gate) === 0 && !g.boss) {
    if (g.key) {
      g.floor++
      g.hp = Math.min(s.maxHp, g.hp + 10)
      g.mp = s.maxMp
      makeFloor(g)
      return [{ kind: 'descend' }]
    }
    log(g, 'Portal sealed. Search the north vault.', 'gold')
  }
  enemyTurn(g, fx)
  if (g.status === 'play' && g.xp >= g.next) {
    g.xp -= g.next
    g.next += 5
    g.level++
    g.status = 'level'
    fx.push({ kind: 'level' })
  }
  return fx
}
