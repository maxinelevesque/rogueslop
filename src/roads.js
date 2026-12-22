// Each road is opened by bringing the local relic back to daylight.
export const roads = [
  {
    town: 'Briarwick',
    dungeon: 'The Undercrypt',
    depth: 5,
    color: '#8ef4b0',
    shade: '#299873',
    relic: 'Iris Pendant',
    guardian: 'The Last Iris',
    guardianArt: 'iris',
    sentinel: 'eye',
    theme: 1,
    sky: ['#161640', '#754686', '#f5a170', '#ffe6a7'],
    roofs: ['#164040', '#307165', '#8ac085'],
    folk: ['Pip', 'Yara', 'Rowan'],
    trade: 'Hedge market',
    inn: 'The Fox & Finch',
    office: 'Bell keeper',
    greeting: 'Five bells used to ring across the valley. Only ours still has a tongue.',
    lost: 'Silver clapper',
    room: 'library',
    on: 2,
    quest: 'The silent bell',
    plea: 'I lent the archivist our silver clapper. The whole archive sank that winter.',
    task: 'Light the hearths',
    request: 'Clear the roads for my flour cart. Every creature you fell down there helps.',
    event: 'kills',
    amount: 5,
    verb: 'Defeat 5 creatures',
    specialty: 'aegis',
  },
  {
    town: 'Emberport',
    dungeon: 'The Brass Furnace',
    depth: 8,
    color: '#ffac63',
    shade: '#bc3937',
    relic: 'Emberheart Seal',
    guardian: 'The Kiln King',
    guardianArt: 'kilnking',
    sentinel: 'troll',
    theme: 2,
    sky: ['#30183d', '#a0374b', '#fe7a39', '#ffdf83'],
    roofs: ['#4d1831', '#a5342e', '#ff8044'],
    folk: ['Rusk', 'Calia', 'Hob'],
    trade: 'Coal exchange',
    inn: 'The Copper Pot',
    office: 'Foundry master',
    greeting: 'The harbour boils at night. See the old furnace? Nobody has fed it in years.',
    lost: 'Bronze mould',
    room: 'forge',
    on: 3,
    quest: 'A casting for the king',
    plea: 'Bring my old mould home. I want to cast a new hand for my little brother.',
    task: 'Hidden stores',
    request: 'The old crews hid their pay behind loose walls. Crack two caches and I’ll cut you in.',
    event: 'caches',
    amount: 2,
    verb: 'Open 2 caches',
    specialty: 'bomb',
  },
  {
    town: 'Rimehaven',
    dungeon: 'The Drowned Choir',
    depth: 12,
    color: '#81eaff',
    shade: '#4773c9',
    relic: 'Tidal Lens',
    guardian: 'The Snow Cantor',
    guardianArt: 'cantor',
    sentinel: 'ice',
    theme: 3,
    sky: ['#061d45', '#246c98', '#60cccb', '#efffff'],
    roofs: ['#17365b', '#367ca2', '#bcf5ff'],
    folk: ['Sen', 'Oona', 'Ivar'],
    trade: 'Salt & sail',
    inn: 'The Blue Lantern',
    office: 'Lighthouse keeper',
    greeting: 'We sail by the sound of the choir. One by one, the voices are going out.',
    lost: 'Storm lantern',
    room: 'spring',
    on: 4,
    quest: 'Light for the lost',
    plea: 'The beacon blew dark last night. Find the lantern I left at the moonwell before the water rose.',
    task: 'The midnight watch',
    request: 'My shipmates sleep beneath us. Check three chapels for their names.',
    event: 'chapels',
    amount: 3,
    verb: 'Visit 3 Bone Chapels',
    specialty: 'ether',
  },
  {
    town: 'Rosefall',
    dungeon: 'The Glass Ossuary',
    depth: 18,
    color: '#ff96b5',
    shade: '#bf335a',
    relic: 'Thorn Diadem',
    guardian: 'The Mirror Widow',
    guardianArt: 'widow',
    sentinel: 'medusa',
    theme: 4,
    sky: ['#210e37', '#80205c', '#f65977', '#fff0ba'],
    roofs: ['#3d193f', '#933159', '#ee7390'],
    folk: ['Fenn', 'Amara', 'Vesper'],
    trade: 'Rose bazaar',
    inn: 'The Last Waltz',
    office: 'Court musician',
    greeting: 'Our queen vanished into her own reflection. Every mirror in town still bows at noon.',
    lost: 'Ivory flute',
    room: 'treasury',
    on: 6,
    quest: 'A song for glass',
    plea: 'My flute is the one thing that can shatter a royal mirror. The hoard guards mistook it for a jewel.',
    task: 'The red patrol',
    request: 'The queen’s elite guard still patrol the treasuries. I need safe passage for our children.',
    event: 'elites',
    amount: 4,
    verb: 'Defeat 4 elite guards',
    specialty: 'aegis',
  },
  {
    town: 'Starhollow',
    dungeon: 'The Starless Vault',
    depth: 26,
    color: '#d2a8ff',
    shade: '#794ee0',
    relic: 'Amulet of Daybreak',
    guardian: 'The Eclipse Wyrm',
    guardianArt: 'wyrm',
    sentinel: 'dragon',
    theme: 5,
    sky: ['#08072c', '#442588', '#be65e3', '#fff0d3'],
    roofs: ['#221244', '#633991', '#c893fa'],
    folk: ['Ashka', 'Toll', 'Lyra'],
    trade: 'Night market',
    inn: 'The Falling Star',
    office: 'Astronomer',
    greeting: 'We have forgotten the colour of morning. The last road ends where the missing sun is kept.',
    lost: 'Star chart',
    room: 'cavern',
    on: 9,
    quest: 'A map of morning',
    plea: 'I dropped my star chart in the grotto. Recover it and I can plot the first sunrise in a century.',
    task: 'Last descent',
    request: 'No scout has reached the twentieth landing. Mark it for the next travellers.',
    event: 'depth',
    amount: 20,
    verb: 'Reach floor 20',
    specialty: 'bomb',
  },
]
export const region = (g) => roads[g.road?.site ?? 0]
export const townState = (g) => g.road.towns[g.road.site]
export const openRoad = (g, n) =>
  Number.isInteger(n) && !!roads[n] && (n === 0 || g.road.towns[n - 1].secured)
export const campaignDepth = (g) => (g.road ? region(g).depth : 5)
export const regionSeed = (g) => (g.road ? g.seed ^ Math.imul(g.road.site, 0x68e31da4) : g.seed)
export const rank = (g) => (g.road ? Math.min(5, g.floor + g.road.site) : g.floor)
export const theme = (g) => (g.road ? region(g).theme : g.floor)
export const place = (g) =>
  g.road
    ? g.inTown
      ? region(g).town
      : g.side?.name || region(g).dungeon + ' · ' + g.floor + '/' + region(g).depth
    : 'Floor ' + g.floor
export const completed = (g) => g.road.towns.filter((s) => s.secured).length
export const allHome = (g) => completed(g) === roads.length
export function newRoad() {
  return {
    site: 0,
    towns: roads.map(() => ({
      deep: 0,
      secured: false,
      floors: {},
      contracts: ['new', 'new'],
      found: false,
      work: 0,
    })),
  }
}
export function progress(g, event, amount = 1) {
  if (!g.road) return
  const r = region(g),
    s = townState(g)
  if (r.event === event)
    s.work = Math.min(r.amount, event === 'depth' ? Math.max(s.work, amount) : s.work + amount)
}
export function quest(g, i) {
  const s = townState(g),
    r = region(g)
  return i === 0
    ? {
        title: r.quest,
        story: r.plea,
        goal: r.lost + ' · F' + r.on,
        ready: s.found,
        reward: '60 gold · 2 lenses',
      }
    : {
        title: r.task,
        story: r.request,
        goal: r.verb + ' · ' + s.work + '/' + r.amount,
        ready: s.work >= r.amount,
        reward: '40 gold · +4 max HP',
      }
}
export function contract(g, i) {
  if (!g.inTown || g.status !== 'play' || ![0, 1].includes(i)) return
  const s = townState(g)
  if (s.missing && i === 0) return
  if (s.contracts[i] === 'new') {
    s.contracts[i] = 'active'
    return 'Quest accepted. Check your journal for directions.'
  }
  if (s.contracts[i] !== 'active' || !quest(g, i).ready) return
  s.contracts[i] = 'done'
  if (i === 0) {
    g.gold += 60
    g.lenses += 2
  } else {
    g.gold += 40
    g.hp += 4
    g.maxHp += 4
  }
  return 'Quest complete! ' + quest(g, i).reward
}
export const deliveries = (g) => g.road.towns.flatMap((s) => s.contracts).filter((c) => c === 'done').length

// Keep a compact tile list for inactive floors. Current layouts use coordinates
// within ±32. Store explicit pairs if a future generator exceeds that range.
function pack(cells) {
  const points = Object.keys(cells).map((key) => key.split(',').map(Number))
  if (points.some((p) => p.some((n) => n < -32 || n > 31))) return cells
  return points.map(([x, z]) => String.fromCharCode(0x4000 + (x + 32) * 64 + z + 32)).join('')
}
function unpack(data) {
  if (typeof data !== 'string') return data
  return Object.fromEntries(
    Array.from(data, (c) => {
      const n = c.charCodeAt(0) - 0x4000
      return [Math.floor(n / 64) - 32 + ',' + ((n % 64) - 32), true]
    }),
  )
}
export function storeFloor(g) {
  townState(g).last = g.floor
  const {
    rooms,
    loot,
    units,
    traps,
    secrets,
    visited,
    floorTurns,
    lit,
    key,
    boss,
    x,
    z,
    dir,
    tiles,
    seen,
  } = g
  townState(g).floors[g.floor] = {
    rooms,
    loot,
    units,
    traps,
    secrets,
    visited,
    floorTurns,
    lit,
    key,
    boss,
    x,
    z,
    dir,
    tiles: pack(tiles),
    seen: pack(seen),
  }
}
export function restoreFloor(g, n) {
  const s = townState(g),
    saved = s.floors[n]
  if (!saved) return false
  delete s.floors[n]
  Object.assign(g, saved, { floor: n, tiles: unpack(saved.tiles), seen: unpack(saved.seen) })
  return true
}
export function retreatBlock(g) {
  if (g.returning) return 'The relic seals the lift. Walk back through the portals.'
  if (g.snare || g.sleep) return 'Break free before calling the lift.'
  if (g.units.some((u) => u.mark || (u.awake && !u.frozen && Math.hypot(g.x - u.x, g.z - u.z) <= 3)))
    return 'Lose nearby pursuers or freeze them before calling the lift.'
  return ''
}
export function retireValue(g) {
  const gear = g.gear.reduce((n, i) => n + (i.heirloom ? 0 : 8 + 5 * i.tier + 6 * i.rank), 0)
  const supplies =
    4 * g.potions +
    3 * g.rations +
    g.arrows +
    5 * g.lenses +
    3 * g.oil +
    Object.values(g.supplies).reduce((a, v) => a + 6 * v, 0) +
    Object.values(g.journal).reduce((a, e) => a + e.count * 10, 0)
  return { gear, supplies, total: g.gold + gear + supplies }
}

export const carriers = ['bat', 'emu', 'orc', 'griffin']
export const enemyPower = (g) =>
  g.road
    ? Math.floor((rank(g) - 1) / 2) + g.road.site + Math.floor(g.floor / 12)
    : Math.floor((g.floor - 1) / 2)
