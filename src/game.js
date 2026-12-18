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
  ['sword', 'Whetstone', 'Deal 2 more damage with every sword strike.'],
  ['bolt', 'Black Star', 'Spells deal 3 more damage. Gain 3 max mana.'],
  ['potion', 'Vital Blood', 'Gain 8 max health and heal 16 HP.'],
]
export const id = (x, z) => x + ',' + z
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function newGame(seed = Math.floor(Math.random() * 4294967296)) {
  const g = {
    seed,
    floor: 1,
    turn: 0,
    kills: 0,
    level: 1,
    xp: 0,
    next: 12,
    gold: 0,
    hp: 30,
    maxHp: 30,
    mp: 12,
    maxMp: 12,
    power: 6,
    magic: 9,
    potions: 3,
    messages: [],
    status: 'play',
    relics: [0, 0, 0],
  }
  makeFloor(g)
  return g
}
function makeFloor(g) {
  const rand = random(g.seed + 997 * g.floor)
  const roll = (n) => Math.floor(n * rand())
  const tiles = {},
    units = [],
    loot = [],
    rooms = []
  const carve = (x, z) => {
    tiles[id(x, z)] = true
  }
  const room = (x, z, w, d) => {
    const r = { x, z, w, d }
    rooms.push(r)
    for (let a = x - w; a <= x + w; a++) for (let b = z - d; b <= z + d; b++) carve(a, b)
    return r
  }
  const passage = (a, b, axis) => {
    const other = axis === 'x' ? 'z' : 'x'
    const p = { ...a }
    const walk = (which, dest) => {
      while (p[which] !== dest) {
        p[which] += Math.sign(dest - p[which])
        carve(p.x, p.z)
      }
    }
    walk(axis, Math.round((a[axis] + b[axis]) / 2))
    walk(other, b[other])
    walk(axis, b[axis])
  }
  const foe = (type, x, z, boss = false) => {
    const hp = monsters[type].hp + 2 * (g.floor - 1) + (boss ? 48 : 0)
    units.push({ type, x, z, hp, max: hp, boss, frozen: 0, awake: false, uid: units.length })
  }
  // A recognizable entry hall and two routes around a ring of irregular vaults.
  room(0, -2, 2, 2)
  for (let x = -2; x <= 2; x++) carve(x, 1)
  const shrine = room(roll(3) - 1, -11 - roll(3), 2, 2)
  const side = roll(2) ? 1 : -1
  for (const s of [-1, 1]) {
    const near = room(s * (7 + roll(3)), -2 + roll(3), 1 + roll(2), 1 + roll(2))
    const far = room(s * (7 + roll(3)), -10 - roll(3), 1 + roll(2), 1 + roll(2))
    passage({ x: 0, z: -3 }, near, 'x')
    passage(near, far, 'z')
    passage(far, shrine, 'x')
    loot.push({ x: near.x + s, z: near.z, type: 'chest' }, { x: far.x, z: far.z - 1, type: 'potion' })
    foe(roll(2) ? 'skeleton' : 'slime', near.x, near.z)
    foe(roll(2) ? 'bat' : 'skeleton', far.x, far.z)
    if (s === side || g.floor >= 3) foe('eye', far.x - s, far.z + 1)
    if (g.floor > 1) foe('bat', near.x, near.z + 1)
  }
  const flank = g.floor % 2 ? 1 : -1
  foe(['slime', 'bat', 'skeleton', 'eye', 'eye'][g.floor - 1], 0, -2)
  foe(g.floor > 2 ? 'slime' : 'bat', -flank, -3)
  foe(g.floor === 5 ? 'eye' : 'skeleton', flank, -3)
  loot.push({ type: 'chest', x: -flank, z: -2 })
  const boss = g.floor === floors.length
  foe(boss ? 'eye' : 'skeleton', shrine.x, shrine.z + 1, boss)
  if (g.floor > 1) foe('eye', shrine.x - 1, shrine.z)
  if (!boss) loot.push({ type: 'key', x: shrine.x, z: shrine.z })
  Object.assign(g, {
    x: 0,
    z: 0,
    dir: 0,
    units,
    loot,
    tiles,
    rooms,
    seen: {},
    key: false,
    gate: { x: 0, z: -4 },
    boss,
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
  return u.boss ? 'The Last Iris' : monsters[u.type].name
}
export const targets = (g, range) => {
  const [x, z] = dirs[g.dir]
  return g.units
    .filter((u) => (u.x - g.x) * x + (u.z - g.z) * z > 0 && distance(u, g) <= range && clear(g, u, g))
    .sort((a, b) => distance(a, g) - distance(b, g))
}
function hurt(g, u, damage, fx) {
  u.hp -= damage
  u.awake = true
  fx.push({ kind: 'hit', uid: u.uid, amount: damage, x: u.x, z: u.z })
  if (u.hp > 0) {
    log(g, nameOf(u) + ' takes ' + damage + ' damage.')
    return
  }
  g.units.splice(g.units.indexOf(u), 1)
  const xp = monsters[u.type].xp
  g.xp += xp
  g.gold += xp
  g.kills++
  log(g, nameOf(u) + ' slain! +' + xp + ' XP', 'gold')
  fx.push({ kind: 'kill', uid: u.uid, x: u.x, z: u.z })
  if (u.boss) g.status = 'won'
}
function collect(g, fx) {
  const item = g.loot.find((o) => distance(o, g) === 0)
  if (!item) return
  g.loot.splice(g.loot.indexOf(item), 1)
  fx.push({ kind: 'loot' })
  if (item.type === 'key') {
    g.key = true
    log(g, 'Key found! Return to the portal.', 'gold')
  } else if (item.type === 'potion') {
    g.potions++
    log(g, 'Found a healing potion.', 'heal')
  } else {
    g.potions++
    g.gold += 20
    g.mp = g.maxMp
    log(g, '+20 gold, +1 potion, mana filled!', 'gold')
  }
}
function enemyTurn(g, fx) {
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
  for (const u of g.units) {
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
      g.hp = Math.max(0, g.hp - dmg)
      log(g, nameOf(u) + ' hits you for ' + dmg + '.', 'hurt')
      fx.push({ kind: 'ouch', uid: u.uid, amount: dmg })
      if (!g.hp) {
        g.status = 'dead'
        return
      }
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
      if (dest) Object.assign(u, dest)
    }
  }
}
export function choose(g, i) {
  if (g.status !== 'level' || !gifts[i]) return
  if (i === 0) g.power += 2
  if (i === 1) {
    g.magic += 3
    g.maxMp += 3
    g.mp = g.maxMp
  }
  if (i === 2) {
    g.maxHp += 8
    g.hp = Math.min(g.maxHp, g.hp + 16)
  }
  g.relics[i]++
  g.status = 'play'
  log(g, gifts[i][1] + ' acquired.', 'violet')
}
export function act(g, action, uid) {
  const fx = []
  if (g.status !== 'play') return fx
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
      hurt(g, u, g.power, fx)
    } else {
      g.x = x
      g.z = z
      fx.push({ kind: 'step' })
      collect(g, fx)
      reveal(g)
    }
  } else if (action === 'strike' || action === 'bolt') {
    const bolt = action === 'bolt'
    if (bolt && g.mp < 3) return fail('Need 3 mana. Wait to recharge.')
    const options = targets(g, bolt ? 7 : 2.01)
    const u = uid === undefined ? options[0] : options.find((o) => o.uid === uid)
    if (!u) return fail(bolt ? 'No visible enemy ahead.' : 'Out of reach. Move closer.')
    if (bolt) g.mp -= 3
    fx.push({ kind: bolt ? 'cast' : 'swing' })
    hurt(g, u, bolt ? g.magic : g.power, fx)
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
      u.frozen = 3
      hurt(g, u, g.magic - 5, fx)
    }
    log(g, 'Frost Nova freezes nearby foes!', 'ice')
  } else if (action === 'potion') {
    if (!g.potions) return fail('No potions left.')
    if (g.hp === g.maxHp) return fail('Already at full health.')
    g.potions--
    const amount = Math.min(g.maxHp - g.hp, 16)
    g.hp += amount
    log(g, 'Restored ' + amount + ' health.', 'heal')
    fx.push({ kind: 'heal' })
  } else if (action === 'wait') {
    log(g, 'You wait and recover mana.', 'ice')
  } else return fx
  g.turn++
  if (!['bolt', 'frost'].includes(action)) g.mp = Math.min(g.maxMp, g.mp + (action === 'wait' ? 3 : 1))
  if (g.status === 'won') return fx
  if (distance(g, g.gate) === 0 && !g.boss) {
    if (g.key) {
      g.floor++
      g.hp = Math.min(g.maxHp, g.hp + 10)
      g.mp = g.maxMp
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
