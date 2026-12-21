// Time belongs to the expedition. Walking in town moves the sun without
// spending a combat turn, waking monsters or draining food.
export const clock = (g) => Math.floor(((g.turn || 0) + (g.skySteps || 0)) / 40) % 4
export const hours = ['Dusk', 'Night', 'Dawn', 'Day']
export const weather = ['Fireflies', 'Ashfall', 'Snow', 'Rose petals', 'Starfall']
export const forecast = (g) => hours[clock(g)] + ' · ' + weather[g.road.site]
export function musicState(g) {
  if (!g) return { site: 0, intensity: 0, night: false }
  const site = g.road?.site ?? 0
  let intensity = g.inTown ? 0 : g.returning ? 2 : 1
  if (!g.inTown)
    for (const u of g.units)
      if (u.awake && Math.hypot(g.x - u.x, g.z - u.z) <= 6) intensity = Math.max(intensity, u.boss ? 3 : 2)
  return { site, intensity, night: clock(g) === 1 }
}
export function panOf(g, p) {
  if (!g || p?.x == null || p?.z == null || g.inTown) return 0
  const x = p.x - g.x,
    z = p.z - g.z
  return ([x, z, -x, -z][g.dir] / Math.max(1, Math.hypot(x, z))) * 0.87
}
