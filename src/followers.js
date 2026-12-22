import { heroModel } from './hero.js'
import { TILE } from './camera.js'
import { id } from './generate.js'
import { visionRange } from './survival.js'

// Followers stay to one side of the chase camera. They do not occupy a
// simulation tile, so they cannot block narrow corridors or lift landings.
export function followers(scene, g, town) {
  const figures = []
  const add = (hero, scale) => {
    const body = heroModel(hero)
    body.root.scale.multiplyScalar(scale)
    figures.push(body)
    scene.add(body.root)
    return body
  }
  const c = g.companion
  const companion =
    c &&
    add(
      { role: ['Oracle', 'Reaver', 'Arcanist', 'Ranger', 'Knight'][c.site], dye: [3, 0, 2, 1, 4][c.site] },
      0.57,
    )
  const spirit = !town && g.rooms[0].ghost
  const ghost = spirit && add(g.grave.hero, 0.68)
  if (ghost)
    ghost.root.traverse((o) => {
      if (o.material) {
        o.material.color.set('#9cf6ff')
        o.material.transparent = true
        o.material.opacity = 0.52
        o.material.depthWrite = false
      }
    })
  const elder = town && g.world?.heroes?.find((h) => h.site === g.road.site)
  const mentor = elder && add({ role: elder.role, dye: 4 }, 0.85)
  if (mentor) mentor.root.position.set(-1.9 * TILE, 0, 2 * TILE)
  return {
    update(t, hero, yaw, step, rise = 0) {
      if (companion) {
        const r = companion.root
        const x = hero.x + Math.cos(yaw) * 1.25,
          z = hero.z - Math.sin(yaw) * 1.25
        r.visible = c.hp > 0 && (town || !!g.tiles[id(Math.round(x / TILE), Math.round(z / TILE))])
        r.position.set(x, rise, z)
        r.rotation.y = yaw
        companion.pose(t, step)
      }
      if (mentor) {
        mentor.root.rotation.y = Math.atan2(
          mentor.root.position.x - hero.x,
          mentor.root.position.z - hero.z,
        )
        mentor.pose(t)
      }
      if (ghost) {
        ghost.root.position.set(spirit.x * TILE, 0.24 + 0.13 * Math.sin(t * 2), spirit.z * TILE)
        ghost.root.visible =
          !spirit.released && Math.hypot(spirit.x - g.x, spirit.z - g.z) <= visionRange(g)
        ghost.root.rotation.y = yaw + Math.PI
        ghost.pose(t)
      }
    },
    dispose() {
      for (const item of figures) item.dispose()
    },
  }
}
