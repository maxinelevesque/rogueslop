// Use a disposable browser profile and the same read-only handler as the private host.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { act, newCampaign, newGame, townAction } from '../src/game.js'
import { gameServer } from '../hosting/serve.mjs'

const root = new URL('../dist/', import.meta.url)
const server = gameServer(root)
const errors = []
let browser

async function checkTouchLayout(page, width, height) {
  await page.setViewportSize({ width, height })
  const sizes = await page.evaluate(() => {
    const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
    const font = (selector) => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)
    const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    const groups = ['#hero', '#location', '#utilities', '#touch', '#belt', '#feed'].map(rect)
    return {
      collision: groups.some((a, i) => groups.slice(i + 1).some((b) => overlaps(a, b))),
      movement: rect('#touch button').width,
      attack: rect('#belt [data-action="strike"]').width,
      settings: rect('#settings').width,
      health: font('#hp'),
    }
  })
  assert.ok(!sizes.collision, 'HUD overlap at ' + width + '×' + height)
  return sizes
}

async function checkInventory(page) {
  const layout = await page.locator('#modal').evaluate((modal) => {
    const font = (selector) => parseFloat(getComputedStyle(modal.querySelector(selector)).fontSize)
    const rect = (selector) => modal.querySelector(selector).getBoundingClientRect()
    const details = modal.querySelector('.inspection')
    const pack = modal.querySelector('.loadout')
    const start = pack.scrollTop
    const visible = rect('.compare').top < rect('.itemActions').top
    details.scrollTop = details.scrollHeight
    const independent = details.scrollTop > 0 && pack.scrollTop === start
    const actionsFit = rect('.itemActions').bottom <= rect('.inspection').bottom + 1
    return {
      visible,
      independent,
      actionsFit,
      overflow: [modal, pack, details]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
      tab: font('.invNav button'),
      text: font('.rolls span'),
    }
  })
  assert.ok(layout.visible, 'Show the gear comparison above the action buttons')
  assert.ok(layout.actionsFit, 'Keep item actions within the inspection panel')
  assert.deepEqual(layout.overflow, [], 'Inventory panels should fit without horizontal scrolling')
  assert.ok(layout.independent, 'Scrolling an item must keep the pack in place')
  assert.ok(layout.tab >= 21 && layout.text >= 25, 'Unfolded menus need larger labels and descriptions')
  return layout.text
}

async function checkPortraits(page, selector, count) {
  const images = page.locator(selector)
  await images.first().waitFor()
  const widths = await images.evaluateAll((list) =>
    Promise.all(
      list.map(async (img) => {
        await img.decode()
        return img.naturalWidth
      }),
    ),
  )
  if (count) assert.equal(widths.length, count, selector)
  assert.ok(
    widths.every((w) => w >= 120),
    selector,
  )
}

async function checkSurvival(page, mobile, press, ready, save) {
  // Put a real generated vial in reach without a fight interrupting the layout
  // checks. Start just one step from the hunger warning.
  const run = newGame(8)
  const label = Object.keys(run.journal).find((k) => run.journal[k].effect === 'vitality')
  const { mouth, path } = run.secrets.find((s) => !s.exit)
  const end = path.at(-1)
  Object.assign(
    run.loot.find((o) => o.type === 'vial'),
    mouth,
    { label },
  )
  run.food = 36
  run.digest = 10
  run.units = []
  run.encounters.dragon = true
  run.x = mouth.x - 1
  run.z = mouth.z
  run.dir = 1
  await page.evaluate((run) => {
    localStorage.setItem('undercrypt-1-slots', JSON.stringify([run]))
  }, run)
  await page.reload()
  await ready()
  await press('#menu [data-action="load-0"]')
  const move = () => (mobile ? press('#touch [data-action="forward"]') : page.keyboard.press('w'))
  await move()
  assert.equal((await save()).journal[label].count, 0)
  await page.locator('#take').waitFor()
  await press('#field')
  assert.ok(await page.locator('[data-action="inspect-find"]').isVisible())
  await press('[data-action="pickup-mode"]')
  assert.equal((await save()).manual, true)
  assert.equal((await save()).turn, 1)
  if (mobile) {
    await press('[data-action="inspect-find"]')
    assert.match(await page.locator('.onGround').innerText(), /Vitality/)
    assert.equal((await save()).journal[label].count, 0)
  }
  await press('#modal .exit')
  if (mobile) {
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [568, 320],
      [796, 704],
      [643, 583],
    ]) {
      await page.setViewportSize({ width, height })
      const fits = await page.evaluate(() => {
        const box = (id) => document.getElementById(id).getBoundingClientRect()
        const controls = ['take', 'hunger', 'belt', 'touch', 'utilities', 'hero'].map(box)
        const clear = (a, b) =>
          a.right <= b.left || b.right <= a.left || a.top >= b.bottom || b.top >= a.bottom
        return controls
          .slice(0, 2)
          .every(
            (a, i) =>
              a.height >= 44 &&
              a.left >= 0 &&
              a.right <= innerWidth &&
              a.top >= 0 &&
              a.bottom <= innerHeight &&
              controls.slice(i + 1).every((b) => clear(a, b)),
          )
      })
      assert.ok(fits, 'Survival controls overlap at ' + width + '×' + height)
      await press('#field')
      assert.ok(
        await page
          .locator('.fieldPanel')
          .evaluate(
            (el) =>
              el.scrollWidth <= el.clientWidth + 1 &&
              [...el.querySelectorAll('button')].every((b) => b.offsetHeight >= 44),
          ),
      )
      await press('#modal .exit')
    }
    await press('#take')
  } else await page.keyboard.press(',')
  assert.equal((await save()).journal[label].count, 1)
  if (mobile) await press('#hunger')
  else await page.keyboard.press('f')
  assert.ok(await page.locator('#hunger').isHidden())
  assert.equal((await save()).rations, 0)
  const supplies = async () => {
    await press('#portrait')
    await press('[data-action="inv:page:supplies"]')
  }
  await supplies()
  if (!mobile) {
    await press('.note summary')
    await page.locator('.note input').fill('maybe helpful')
    await press('[data-action="inv:call:' + label + '"]')
    assert.match(await page.locator('.mystery').innerText(), /maybe helpful/)
    await press('[data-action="inv:identify:' + label + '"]')
  }
  assert.equal((await save()).turn, 3)
  assert.equal((await save()).lenses, 1)
  assert.match(await page.locator('.mystery').innerText(), /Vitality/)
  await press('[data-action="inv:use:drop-' + label + '"]')
  await page.locator('#take').waitFor()
  assert.match(await page.locator('#take').innerText(), /Vitality/)
  await press('#take')
  await supplies()
  await press('[data-action="inv:use:try-' + label + '"]')
  const result = await save()
  assert.equal(result.maxHp, 32)
  assert.equal(result.turn, 6)
  assert.equal(result.journal[label].count, 0)
  assert.ok(result.journal[label].known)
  await press('#field')
  await press('[data-action="bestiary"]')
  await checkPortraits(page, '.guide img')
  await press('#modal .exit')
  if (mobile) {
    await press('#field')
    await press('[data-action="search"]')
  } else await page.keyboard.press('c')
  const searched = await save()
  assert.equal(searched.turn, 7)
  assert.equal(searched.secrets.length, 0)
  assert.ok(searched.loot.some((item) => item.type === 'cache' && item.x === end.x && item.z === end.z))
  console.log('Hunger, optional pickup, identification, drop, recovery and use passed.')
}

// Start at the last vault, then exercise the final homecoming using the real HUD.
async function checkFinale(page, press, ready, save) {
  const run = newCampaign(308)
  for (let i = 0; i < 4; i++) run.road.towns[i].secured = true
  townAction(run, 'travel', 4)
  townAction(run, 'enter', 1)
  const portal = () => Object.assign(run, { units: [], key: true, x: 0, z: -3, dir: 0 })
  for (let n = 1; n < 26; n++) {
    portal()
    act(run, 'forward')
  }
  const relic = run.loot.find((o) => o.type === 'relic')
  Object.assign(run, { x: relic.x, z: relic.z, units: [] })
  async function load() {
    await page.evaluate((g) => localStorage.setItem('undercrypt-1-slots', JSON.stringify([g])), run)
    await page.reload()
    await ready()
    await press('#menu [data-action="load-0"]')
  }
  await load()
  assert.match(await page.locator('#take').innerText(), /Amulet of Daybreak/i)
  await press('#take')
  assert.ok((await save()).returning)
  act(run, 'take')
  for (let n = 26; n > 1; n--) {
    portal()
    act(run, 'forward')
  }
  portal()
  await load()
  await press('#touch [data-action="forward"]')
  await press('#modal [data-action="retirement"]')
  await press('#modal [data-action="retire"]')
  assert.equal((await save()).status, 'won')
  await press('#modal [data-action="honors"]')
  assert.match(await page.locator('#modal').innerText(), /Retired/)
  console.log('Floor 26, Amulet, homecoming and Hall of Heroes passed.')
  act(run, 'forward')
  assert.ok(run.inTown)
  for (const t of run.road.towns.slice(0, 4)) t.eclipse = true
  await load()
  await press('#town [data-action="town"]')
  await press('#town [data-action="retirement"]')
  await press('#modal [data-action="explore"]')
  assert.match(await page.locator('.trailTitle').innerText(), /Devouring Star/)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await press('.trailActions [data-action="port-4"]')
  const battle = await save()
  assert.equal(battle.side.slot, 'mirror')
  assert.equal(battle.units.find((u) => u.boss).mortal, 4)
  await page.locator('body.play #world').waitFor()
  run.road.towns[4].eclipse = true
  await load()
  await press('#town [data-action="town"]')
  await press('#town [data-action="retirement"]')
  await press('#modal [data-action="destiny-0"]')
  await press('#modal [data-action="fate-0"]')
  assert.equal((await save()).ending, 'Ascension')
  await press('#modal [data-action="home"]')
  await press('#menu [data-action="new"]')
  await press('[data-action="role-6"]')
  await press('#begin')
  await page.locator('body.walking #world').waitFor()
  await press('#town [data-action="town"]')
  await press('#town [data-action="enter-1"]')
  await press('#field')
  await press('.pantheon > summary')
  await press('[data-action="venerate"]')
  const heir = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('undercrypt-1-slots')).find((s) => s?.hero?.role === 'Seraph'),
  )
  assert.equal(heir.faith.ancestor, run.hero.name)
  console.log('Mirror vault, Ascension, Seraph and inherited worship passed.')
}

// Measure the actual game mix delivered to Web Audio in a disposable profile.
// This catches silent graphs even if the browser reports a running context.
async function checkAudio(page, press) {
  await page.evaluate(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (node, ...args) {
      if (node === this.context.destination) {
        const meter = this.context.createAnalyser()
        meter.fftSize = 32768
        connect.call(this, meter)
        window.gameOutput = meter
      }
      return connect.call(this, node, ...args)
    }
    window.stopMeter = () => { AudioNode.prototype.connect = connect }
  })
  await press('#menu [data-action="settings"]')
  await press('[data-action="toggle-sound"]')
  assert.match(await page.locator('[data-action="test-sound"]').innerText(), /Enable/i)
  await press('[data-action="test-sound"]')
  await page.waitForFunction(() => {
    const meter = window.gameOutput
    if (meter?.context.state !== 'running') return false
    const samples = new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(samples)
    return samples.some((value) => Math.abs(value) > 0.005)
  })
  await page.evaluate(() => window.stopMeter())
  await press('.settingsActions [data-action="close"]')
  console.log('Touch mute, restore and audible Web Audio output passed.')
}

async function play(url, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1120, height: 720 },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: 'reduce',
    offline: !mobile,
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 500))
  })
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url().slice(0, 150))
  })
  page.on('requestfailed', (request) => errors.push('Request failed ' + request.url().slice(0, 150)))
  const press = (selector) => (mobile ? page.locator(selector).tap() : page.locator(selector).click())
  const ready = () => page.locator('#curtain').waitFor({ state: 'hidden' })
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('undercrypt-1-slots'))[0])
  try {
    await page.goto(url)
    await ready()
    if (mobile) await checkAudio(page, press)
    await press('#menu [data-action="new"]')
    await checkPortraits(page, '.role img', 5)
    await press('#slotName')
    await press('[data-action="daily"]')
    assert.match(await page.locator('#slotName').innerText(), /\d{8}/)
    await press('#slotName')
    await page.locator('#challengeSeed').fill('0')
    await press('[data-action="custom-seed"]')
    assert.match(await page.locator('#slotName').innerText(), /· 0 /)
    await press('#slotName')
    await press('[data-action="random-seed"]')
    await press('[data-action="role-3"]')
    assert.match(await page.locator('#specialty').innerText(), /Ranger/)
    await press('[data-action="role-4"]')
    assert.match(await page.locator('#specialty').innerText(), /Oracle/)
    await page.locator('#heroName').fill('Ember')
    await press('[data-action="role-1"]')
    await press('#begin')
    await page.locator('body.walking #world').waitFor()
    if (mobile) {
      await press('#town [data-action="approach-0"]')
      await page.locator('#modal [data-action="buy-rations"]').waitFor()
      assert.equal((await save()).road.towns[0].street.z, 1)
      await press('.hearth summary')
      await press('[data-action="reply-0-friend"]')
      await press('[data-action="reply-0-pledge"]')
      assert.equal((await save()).road.towns[0].pledged, true)
      await press('[data-action="workshop"]')
      await press('[data-action="pledge-0"]')
      await press('[data-action="workshop"]')
      assert.equal((await save()).pact, undefined)
      await press('#modal .exit')
      await press('#touch [data-action="right"]')
    } else {
      await page.keyboard.press('w')
      await page.keyboard.press('w')
      await page.keyboard.press('q')
      await page.keyboard.press('Space')
      await page.locator('#modal [data-action="buy-rations"]').waitFor()
      await press('#modal .exit')
      await page.keyboard.press('e')
    }
    const walked = await save()
    assert.equal(walked.food, 120)
    assert.equal(walked.turn, 0)
    assert.deepEqual(walked.road.towns[0].street, { x: 0, z: 1, dir: 0 })
    await press('#town [data-action="town"]')
    await page.locator('#town .village').waitFor()
    await checkPortraits(page, '.resident .townFace', 3)
    if (mobile) {
      const back = await page.locator('#town .walkAgain').boundingBox()
      const label = await page.locator('.village .roadLabel').boundingBox()
      assert.ok(back.y + back.height <= label.y, 'Town heading overlaps the return button')
    }
    await press('#town [data-action="talk-1"]')
    await press('#modal [data-action="herald"]')
    await page.locator('.herald').waitFor()
    await press('#modal .exit')
    await press('#town [data-action="talk-2"]')
    await checkPortraits(page, '#modal .speaker .townFace', 1)
    await press('[data-action="contract-0"]')
    assert.equal((await save()).road.towns[0].contracts[0], 'active')
    await press('#modal .exit')
    await press('#town [data-action="talk-0"]')
    await press('[data-action="buy-rations"]')
    assert.equal((await save()).rations, 3)
    assert.equal((await save()).gold, 22)
    await press('#modal .exit')
    await press('#town [data-action="roads"]')
    await press('#town [data-action="explore"]')
    await page.locator('body.onTrail #world').waitFor()
    for (const [dir, key] of [
      [0, 'w'],
      [0, 'ArrowUp'],
      [1, 'd'],
    ]) {
      if (mobile) await press('#town [data-action="stride-' + dir + '"]')
      else await page.keyboard.press(key)
    }
    assert.match(await page.locator('.trailTitle').innerText(), /Moss Abbey/)
    await press('.trailActions [data-action="port-0"]')
    assert.equal((await save()).side.name, 'Moss Abbey')
    await press('#field')
    await press('[data-action="lift"]')
    assert.equal((await save()).inTown, true)
    await press('#town [data-action="roads"]')
    await press('[data-action="inspect-4"]')
    assert.ok(await page.locator('[data-action="travel-4"]').isDisabled())
    await press('#town [data-action="walk"]')
    await press('#town [data-action="town"]')
    await press('#town [data-action="enter-1"]')
    await press('#field')
    await press('.pantheon > summary')
    await press('[data-action="faith-1"]')
    assert.equal((await save()).faith.god, 1)
    assert.equal((await save()).turn, 0)
    await press('#field')
    await press('[data-action="lift"]')
    assert.equal((await save()).inTown, true)
    assert.deepEqual((await save()).road.towns[0].street, walked.road.towns[0].street)
    await press('#town [data-action="interact"]')
    await page.locator('body.play #world').waitFor()
    assert.equal((await save()).turn, 0)
    await page.locator('body.play #world').waitFor()
    await page.waitForFunction(() => {
      const gl = document.querySelector('#world').getContext('webgl2')
      return gl && !gl.isContextLost() && gl.drawingBufferWidth > 0
    })
    if (mobile) {
      await press('#belt [data-action="bolt"]')
      const earned = await save()
      const armor = earned.gear.find((i) => i.slot === 'armor')
      assert.ok(armor?.fresh)
      await press('#portrait')
      await press('[data-action="inv:item:' + armor.id + '"]')
      await press('[data-action="inv:equip"]')
      await press('[data-action="inv:item:2"]')
      await press('[data-action="inv:equip"]')
      await press('[data-action="inv:item:3"]')
      await press('[data-action="inv:offhand"]')
      assert.equal((await save()).worn.leftRing, 3)
      await press('.leftRing')
      await press('[data-action="inv:equip"]')
      assert.ok(!(await save()).worn.leftRing)
      await press('[data-action="inv:turn"]')
      assert.ok(
        await page.locator('#paperDoll').evaluate((canvas) => {
          const pixels = canvas.getContext('2d').getImageData(120, 120, 144, 144).data
          return pixels.some((channel, i) => i % 4 === 3 && channel === 255)
        }),
        'The equipment preview should contain an opaque hero',
      )
      const run = await save()
      assert.equal(run.worn.armor, armor.id)
      assert.equal(run.worn.ring, 2)
      assert.equal(run.turn, 1)
      assert.equal(run.kills, 1)
      assert.equal(run.hero.role, 'Arcanist')
      assert.equal(run.hero.name, 'Ember')
      await page.reload()
      await ready()
      await press('#menu [data-action="load-0"]')
      const resumed = await save()
      delete run.savedAt
      delete resumed.savedAt
      assert.deepEqual(resumed, run)
      await press('#portrait')
      await press('[data-action="inv:page:supplies"]')
      await press('[data-action="inv:use:aegis"]')
      const protectedRun = await save()
      assert.equal(protectedRun.turn, 2)
      assert.equal(protectedRun.supplies.aegis, 0)
      assert.ok(protectedRun.barrier > 0)

      const auto = await checkTouchLayout(page, 796, 704)
      assert.ok(auto.movement >= 84 && auto.attack >= 96 && auto.settings >= 52 && auto.health >= 24)
      await press('#portrait')
      await press('[data-action="inv:item:3"]')
      const autoText = await checkInventory(page)
      await press('.closeGear')
      await press('#settings')
      assert.ok(
        await page
          .locator('.sizes button')
          .first()
          .evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 26),
      )
      await press('[data-action="size-compact"]')
      const compact = await checkTouchLayout(page, 796, 704)
      assert.ok(compact.movement < auto.movement && compact.health < auto.health)
      await press('[data-action="size-large"]')
      await press('.settingsActions [data-action="close"]')
      const large = await checkTouchLayout(page, 796, 704)
      assert.ok(large.movement > auto.movement && large.health > auto.health)
      await press('#portrait')
      await press('[data-action="inv:item:3"]')
      assert.ok((await checkInventory(page)) > autoText)
      await page.setViewportSize({ width: 710, height: 785 })
      await press('[data-action="inv:back"]')
      await press('[data-action="inv:item:3"]')
      await page.locator('.compare').waitFor()
      for (const tab of ['supplies', 'talents', 'stats']) {
        await press('[data-action="inv:page:' + tab + '"]')
        assert.ok(await page.locator('.bagBody').evaluate((el) => el.scrollWidth <= el.clientWidth))
      }
      await press('.closeGear')
      await checkTouchLayout(page, 710, 785)
      await checkTouchLayout(page, 643, 583)
      await page.reload()
      await ready()
      await press('#menu [data-action="settings"]')
      assert.equal(await page.locator('[data-action="size-large"]').getAttribute('aria-pressed'), 'true')
      await press('[data-action="size-auto"]')
      await press('.settingsActions [data-action="close"]')
      await press('#menu [data-action="load-0"]')
      await press('#touch [data-action="right"]')
      await press('#touch [data-action="left"]')
      assert.equal((await save()).dir, protectedRun.dir)
      assert.equal((await save()).turn, protectedRun.turn)
    } else {
      await press('#settings')
      await press('[data-action="toggle-motion"]')
      await press('.settingsActions [data-action="close"]')
      await page.waitForFunction(() => !document.body.classList.contains('still'))
      await page.keyboard.press('v')
      await page.locator('#arms').waitFor({ state: 'visible' })
      await page.keyboard.press('2')
      await page.waitForFunction(() => document.querySelector('#mp').textContent === '15 / 18')
      await page.keyboard.press('i')
      await page.locator('#paperDoll').waitFor()
      await press('[data-action="inv:item:3"]')
      await press('[data-action="inv:equip"]')
      assert.equal((await save()).worn.ring, 3)
      await page.keyboard.press('Escape')
      await page.locator('#modal').waitFor({ state: 'hidden' })
    }
    await checkSurvival(page, mobile, press, ready, save)
    if (mobile) await checkFinale(page, press, ready, save)
    assert.deepEqual(errors, [])
    console.log(
      mobile
        ? 'Touch, unfolded layouts, interface size, spell and save reload passed.'
        : 'Offline play, camera and keyboard passed.',
    )
  } catch (error) {
    console.error('Browser diagnostics', errors)
    throw error
  } finally {
    await page.close()
  }
}

try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  for (const path of ['/package.json', '/src/main.js', '/.env']) {
    assert.equal((await fetch(url + path)).status, 404, path)
  }
  assert.equal((await fetch(url, { method: 'POST' })).status, 404)
  assert.equal((await fetch(url + '/main.js', { method: 'HEAD' })).status, 200)
  console.log('Production file allowlist passed.')
  browser = await chromium.launch({
    channel: process.env.ROGUESLOP_CHROMIUM === 'bundled' ? undefined : 'chrome',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  await play(url, true)
  await play(new URL('Rogueslop.html', root).href, false)
} finally {
  server.close()
  await browser?.close()
}
