import assert from 'node:assert/strict'

// Drive the real game through the browser Gamepad API, including menu re-renders.
export async function checkController(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const pad = {
      id: 'Xbox', index: 0, connected: true, mapping: 'standard',
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0, 0, 0],
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad.connected ? pad : null] })
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    window.pressPad = async (key, frames = 1) => {
      await frame()
      if (typeof key === 'number') pad.buttons[key].pressed = true
      else if (key === 'disconnect') pad.connected = false
      else if (key === 'connect') pad.connected = true
      else pad.axes = key
      for (let i = 0; i < frames; i++) await frame()
      pad.axes = [0, 0, 0, 0]
      pad.buttons.forEach((button) => { button.pressed = false })
      await frame()
    }
  })
  const press = (key, n) => page.evaluate(([k, frames]) => window.pressPad(k, frames), [key, n ?? 1])
  const focus = (selector) => page.locator('[data-pad-focus]').evaluate((el, s) => el.matches(s), selector)
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('undercrypt-1-slots'))[0])
  async function seek(selector) {
    for (let n = 0; n < 35; n++) {
      if (await focus(selector)) return
      await press(5)
    }
    assert.fail('Controller cannot reach ' + selector)
  }
  async function verifyGuide() {
    const layout = await page.locator('#padGuide').evaluate((guide) => {
      const r = guide.getBoundingClientRect()
      const dialog = document.querySelector('dialog[open]')?.getBoundingClientRect()
      return r.left >= 0 && r.right <= innerWidth && guide.scrollWidth <= guide.clientWidth + 1 &&
        r.bottom <= innerHeight && (!dialog || dialog.bottom < r.top)
    })
    assert.ok(layout, 'Keep prompts inside the screen and clear of the dialog')
  }
  try {
    await page.goto(url)
    await page.locator('#curtain').waitFor({ state: 'hidden' })
    await press(0)
    assert.ok(await focus('[data-action=new]'))
    await press(13)
    assert.ok(await focus('[data-action=records]'))
    await press(12)
    await press(0, 3)
    assert.ok(await focus('[data-action=role-0]'))
    await press(4)
    assert.ok(await focus('#heroName'))
    await press(0)
    await press(0)
    await press(3)
    assert.equal(await page.locator('#heroName').inputValue(), 'A')
    assert.ok(await focus('#heroName'))
    await press(0)
    await press(2)
    await press(1)
    assert.equal(await page.locator('#heroName').inputValue(), 'A')
    for (let n = 0; n < 3; n++) await press(4)
    assert.ok(await focus('#slotName'))
    await press(0)
    await seek('#challengeSeed')
    await press(0)
    await press(0)
    await press(3)
    await seek('[data-action=custom-seed]')
    await press(0)
    await seek('[data-action=role-1]')
    await press(0)
    await seek('#begin')
    await press(0)
    assert.equal((await save()).hero.role, 'Arcanist')
    assert.equal((await save()).seed, 1)
    await press(8)
    await seek('[data-action=explore]')
    await press(0)
    await press(12)
    assert.equal((await save()).wild.above.z, -1)
    await press(1)
    await press([0, -0.9, 0, 0])
    assert.equal((await save()).road.towns[0].street.z, 2)
    await press(1)
    assert.ok(await focus('[data-action=talk-0]'))
    await press(0)
    await seek('[data-action=buy-rations]')
    await press(0, 4)
    assert.equal((await save()).rations, 3)
    await press(1)
    await seek('[data-action=enter-1]')
    await press(0)
    await page.locator('body.play').waitFor({ state: 'attached' })
    await verifyGuide()
    await press([0, 0, 0.9, 0])
    assert.equal((await save()).dir, 1)
    await press(4)
    assert.equal((await save()).turn, 0)
    await press(7, 4)
    assert.equal((await save()).turn, 1)
    await press(1)
    await seek('[data-action=pickup-mode]')
    await press(0)
    assert.equal((await save()).manual, true)
    await press(1)
    await press(3)
    assert.ok(await focus('[data-action="inv:page:gear"]'))
    await verifyGuide()
    await press(7)
    assert.ok(await focus('[data-action="inv:page:supplies"]'))
    await press(6)
    await seek('[data-action="inv:item:3"]')
    await press(0)
    await seek('[data-action="inv:equip"]')
    await press(0)
    assert.equal((await save()).worn.ring, 3)
    await press(1)
    await press(9)
    await seek('[data-action=couch-on]')
    await press(0)
    await press(1)
    await press('disconnect')
    assert.ok(await page.locator('#padGuide').count() === 0)
    await page.keyboard.press('i')
    assert.ok(await page.locator('.inventory').isVisible())
    await page.keyboard.press('Escape')
    await page.reload()
    await page.locator('#curtain').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('html').getAttribute('data-couch'), 'on')
    await page.setViewportSize({ width: 1920, height: 1080 })
    await press(0)
    await press(0)
    await press(3)
    await verifyGuide()
    await press(1)
    await press(8)
    await verifyGuide()
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#padGuide').count(), 0)
    assert.equal((await save()).turn, 1)
    assert.deepEqual(errors, [])
    console.log('Controller creation, shopping, combat, inventory, TV layout and input switching passed.')
  } finally {
    await page.close()
  }
}
