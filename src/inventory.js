import { legacy, cutStone, legendOf } from './legends.js'
import { liftLabel } from './campaign.js'
import {
  amount,
  attributes,
  cost,
  describe,
  explanation,
  houses,
  manage,
  points,
  price,
  quality,
  rarities,
  slots,
  stats,
  swap,
  talents,
  worn,
} from './equipment.js'
import {
  callFind,
  canTrade,
  underfoot,
  findName,
  wearing,
  wornAt,
  foodRate,
  bound,
  capacity,
  effects,
  hunger,
  identify,
  labels,
  meal,
  pouchCount,
  pouchSize,
} from './survival.js'
import { vials, wands, findIcon, ringPowers, weaponType } from './catalog.js'
import { paths, specialise, artifacts, pacts } from './workshop.js'
import { giftsFor, log, supplies } from './game.js'
import { icon } from './item-art.js'
import { spriteURL } from './assets.js'

const art = (name) => '<img src="' + spriteURL(name) + '" alt="">'
const btn = (action, label, cls = '', disabled = false) =>
  '<button class="' +
  cls +
  '" data-action="inv:' +
  action +
  '"' +
  (disabled ? ' disabled' : '') +
  '>' +
  label +
  '</button>'
const format = (obj) =>
  Object.entries(obj)
    .map(([key, n]) => amount(key, n) + ' ' + attributes[key])
    .join(' · ')
const tint = (item) => 'style="--quality:' + quality[item.tier] + '"'
const frame = (item) =>
  '<span class="socket" ' + tint(item) + '>' + icon(item.slot, houses[item.house]) + '</span>'
const lock = (locked) =>
  '<svg viewBox="0 0 14 16" aria-hidden="true"><path fill-rule="evenodd" d="M1 7h12v8H1zM6 9v4h2V9z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M3 8V5a4 4 0 0 1 8 0' +
  (locked ? 'v3' : '') +
  '"/></svg>'
const compact = () => matchMedia('(max-width: 730px)').matches

function risk(g, item, current) {
  const parts = []
  if (item.slot === 'ring')
    parts.push(g.road ? 'Each ring adds 15% food use.' : 'Worn rings use 25% more food.')
  if (item.slot === 'weapon') {
    const perk = {
      Dagger: 'Deals 6 extra damage when thrown.',
      Mace: 'Ignores Ironclad melee resistance.',
      Spear: 'Strike enemies up to 3 tiles away.',
    }[weaponType(item)]
    if (perk) parts.push(perk)
  }
  if (item.ringPower && item.seal !== 'unknown') parts.push(ringPowers[item.ringPower][1])
  if (bound(current) && current !== item) parts.push('Lift the curse on your worn item before swapping.')
  if (item.seal === 'unknown') {
    parts.push('Unidentified · 1 in 3 chance of binding. A curse locks this slot and uses 50% more food.')
    parts.push(btn('appraise', 'Identify · 1 lens (' + g.lenses + ' left)', '', !g.lenses))
  } else if (bound(item)) {
    parts.push(
      (current === item ? 'Bound' : 'Cursed') +
        ' · Locks the slot and uses 50% more food. A moonwell or Release scroll lifts the curse.',
    )
    parts.push(btn('cleanse', 'Lift curse · 30g', '', g.gold < 30))
  } else if (item.seal === 'safe') parts.push('Identified · Safe to wear.')
  if (item.slot === 'ring' && !wearing(g, item)) {
    if (legendOf(g, 7) && item.legend !== 7) parts.push(btn('third', 'Wear on third finger'))
    const left = worn(g, 'leftRing')
    const caption = left ? 'Replace left · ' + describe(left).name : 'Wear on left hand'
    parts.push(
      btn(
        'offhand',
        bound(left) ? 'Left hand bound' : item.seal === 'unknown' ? 'Risk it · Left hand' : caption,
        '',
        bound(left),
      ),
    )
  }
  return parts.length ? '<div class="risk">' + parts.join(' ') + '</div>' : ''
}

function journal(g) {
  const entries = Object.entries(g.journal).filter(([, e]) => e.count || e.known)
  const held = [],
    learned = []
  for (const [label, entry] of entries) {
    const [title, color, shade] = labels[label]
    const vial = vials.includes(label)
    const wand = wands.includes(label)
    const charges = wand && entry.known && entry.count ? ' · Charges ' + entry.charges.join(' / ') : ''
    const [name, text] = entry.known
      ? effects[entry.effect]
      : [entry.note ? 'Called ' + entry.note : 'Unknown', 'Spend a lens or risk the effect.']
    const actions = []
    if (entry.count) {
      actions.push(
        btn(
          'use:' + (wand ? 'zap-' : 'try-') + label,
          wand ? 'Zap' : vial ? 'Drink' : 'Read',
          'primaryGear',
        ),
      )
      if (vial) actions.push(btn('use:throw-' + label, 'Throw'))
      if (!entry.known) actions.push(btn('identify:' + label, 'Identify', '', !g.lenses))
      if (canTrade(g, label)) actions.push(btn('use:swap-' + label, 'Swap'))
      else
        actions.push(
          btn(
            'use:drop-' + label,
            entry.known && entry.effect === 'slumber' ? 'Lay ward' : 'Drop',
            '',
            !!underfoot(g),
          ),
        )
    }
    const list = entry.count ? held : learned
    list.push(`<article class="stock mystery">${icon(findIcon(label), { color, shade })}
        <div><b>${title} <em>×${entry.count}</em></b>
        <span><strong>${name}${charges}</strong> · ${text}</span></div>
        ${!entry.known ? `<details class="note"><summary>Give this label a name</summary><div><input id="note-${label}" maxlength="24" aria-label="Name for ${title}" value="${entry.note || ''}" placeholder="e.g. Might be healing">${btn('call:' + label, 'Save')}</div></details>` : ''}
        ${actions.length ? '<div class="quickActions">' + actions.join('') + '</div>' : ''}</article>`)
  }
  return `<div class="sectionHead">Discoveries <span>Pouch ${pouchCount(g)}/${pouchSize} · Lenses ${g.lenses}</span></div>
    <div class="trainingHint">A lens identifies a find without spending a turn. Archives hold more. Using or dropping a find takes a turn.</div>
    ${underfoot(g)?.label && !underfoot(g).ward ? '<div class="keyState">Underfoot · ' + findName(g, underfoot(g)) + '. Swap leaves the selected find here and takes this one in one noisy turn.</div>' : ''}
    ${held.join('') || '<div class="keyState">Step on a vial, scroll or wand and choose Take.</div>'}
    ${learned.length ? '<details class="known"><summary>Past discoveries · ' + learned.length + '</summary>' + learned.join('') + '</details>' : ''}`
}

function provisions(g) {
  const conditions = []
  if (g.food <= 15) conditions.push('−2 melee')
  if (!g.food) conditions.push('Starving · −1 HP per turn')
  if (g.poison) conditions.push('Poison · ' + g.poison + ' turns')
  if (g.rust) conditions.push('Rust · −' + g.rust + '% armor')
  if (g.drain) conditions.push('Strength −' + g.drain + ' · Find a moonwell')
  const rate = foodRate(g)
  return `<div class="sectionHead">Food · ${hunger(g)} <span>${g.food} / ${capacity} · ${rate}% use</span></div>
    <div class="foodTrack"><div style="width:${(100 * g.food) / capacity}%"></div></div>
    ${conditions.length ? '<div class="hurt">' + conditions.join(' · ') + '</div>' : ''}
    <div class="stock">${icon('ration', { color: '#ed923b', shade: '#9d472b' })}<div>
      <b>Ration <em>×${g.rations}</em></b><span>+${meal} food. Eat at ${capacity - meal} or less.</span></div>
      ${btn('use:eat', 'Eat', 'primaryGear', !g.rations || g.food > capacity - meal)}</div>`
}

function itemDetails(g, item, s, selling) {
  if (!item)
    return (
      '<div class="noGear">' +
      art('bag') +
      'Seek treasure chests and hunt elite guards to find more gear.</div>'
    )
  const { name, stats: bonuses, family, key } = describe(item)
  const current = worn(g, wornAt(g, item))
  const equipped = item === current
  let equipLabel = equipped ? 'Unequip' : item.slot === 'ring' ? 'Right hand' : current ? 'Swap' : 'Equip'
  if (bound(current)) equipLabel = 'Bound'
  else if (item.seal === 'unknown') equipLabel = 'Risk it'
  else if (bound(item)) equipLabel = 'Bind'
  const next = stats(g, swap(g, item))
  const changes = Object.keys(attributes)
    .filter((k) => s[k] !== next[k])
    .map((k) => {
      const diff = next[k] - s[k]
      return (
        '<span class="' +
        (diff < 0 ? 'hurt' : 'heal') +
        '">' +
        amount(k, diff) +
        ' ' +
        attributes[k] +
        '</span>'
      )
    })
  const due = cost(item)
  const upgrade = due ? describe({ ...item, rank: item.rank + 1 }).stats[key] - bonuses[key] : 0
  const count = s.pieces[item.house]
  const after = next.pieces[item.house]
  const lower = next.maxHp < g.hp || next.maxMp < g.mp
  return `<article class="itemCard" ${tint(item)}>
    <div class="itemName">${frame(item)}<div><small>${rarities[item.tier]} · ${slots[item.slot]} · ${item.heirloom ? 'Heirloom' : 'F' + item.floor}</small>
      <h3>${name}</h3></div>
      <button class="lockGear" data-action="inv:pin" aria-label="${item.pinned ? 'Unlock' : 'Lock'} item" aria-pressed="${!!item.pinned}">${lock(item.pinned)}</button>
    </div>
    <div class="compare"><small>${equipped ? 'If removed' : current ? 'Replaces ' + describe(current).name : 'If equipped'}</small>
      <div>${changes.join(' ') || 'No change'}</div>
      ${lower ? '<div class="hurt">Current HP or MP will drop to fit.</div>' : ''}
    </div>
    ${risk(g, item, current)}
    <div class="flavor">${family.lore}</div>
    <div class="rolls">${Object.entries(bonuses)
      .map(([k, n]) => `<div><b>${amount(k, n)} ${attributes[k]}</b> <span>${explanation[k]}</span></div>`)
      .join('')}</div>
    ${g.road ? legacy(g, item, btn) : ''}
    ${!equipped && !item.pinned && legendOf(g, 1) && item.seal !== 'unknown' ? btn('digest', 'Devour forever · +30 food', 'sell', g.food > 90) : ''}
    <section class="setLines" style="--set:${family.color}">
      <strong>${family.name}</strong> · ${count} worn${count === after ? '' : ' → ' + after}
      ${family.sets.map(([n, perk]) => `<div class="${count >= n ? 'on' : ''}"><b>${n}</b> ${format(perk)} ${count < n && after >= n ? '<em class="heal">Unlock</em>' : count >= n && after < n ? '<em class="hurt">Lose</em>' : ''}</div>`).join('')}
    </section>
    ${!equipped && !item.pinned && !selling ? `<div class="quickActions">${btn('use:leave-' + item.id, 'Drop', '', !!underfoot(g))}${item.slot === 'weapon' ? btn('use:hurl-' + item.id, 'Throw') : ''}</div>` : ''}
    <div class="itemActions">
    ${
      selling
        ? `<div class="confirm">Sell ${name} for ${price(item)} gold? This is permanent.</div>` +
          btn('cancel', 'Keep') +
          btn('sell', 'Confirm sale', 'sell')
        : btn('equip', equipLabel, 'primaryGear', bound(current)) +
          btn(
            'forge',
            due
              ? 'Forge ' + due + 'g<small>' + amount(key, upgrade) + ' ' + attributes[key] + '</small>'
              : 'Max rank',
            '',
            !due || g.gold < due,
          ) +
          btn(
            'offer',
            item.pinned ? 'Locked' : equipped ? 'Worn' : 'Sell ' + price(item) + 'g',
            'sell',
            equipped || item.pinned,
          )
    }
    </div></article>`
}

function consumables(g, s) {
  const rows = [
    [
      'potion',
      'Blood Potion',
      'Restore ' + (16 + s.medicine) + ' HP and cure poison.',
      g.potions,
      art('potion'),
      g.hp === s.maxHp && !g.poison,
    ],
    ...Object.entries(supplies).map(([key, [name, description]]) => [
      key,
      name,
      description,
      g.supplies[key],
      icon(key, houses[{ ether: 'moon', aegis: 'thorn', bomb: 'ember' }[key]]),
      key === 'ether' ? g.mp === s.maxMp : key === 'aegis' && g.barrier > 0,
    ]),
  ]
  return `<div class="satchel">${provisions(g)}${journal(g)}<div class="sectionHead">Supplies <span>Using an item costs one turn</span></div>
    ${rows
      .map(
        ([key, name, desc, n, img, blocked]) =>
          `<div class="stock">${img}<div><b>${name} <em>×${n}</em></b><span>${desc}</span></div>${btn('use:' + key, 'Use', 'primaryGear', !n || blocked)}</div>`,
      )
      .join('')}
    <div class="sectionHead">Actions <span>${g.barrier ? 'Aegis · ' + g.barrier + ' left' : ''}</span></div>
    <div class="quickActions">${btn('use:wait', g.chill ? 'Rest · Chilled' : 'Rest · +3 MP')}${btn('use:goldstorm', 'Goldstorm · 30g<small>24 damage within 6 tiles</small>', '', g.gold < 30)}</div>
    <div class="keyState">${art('key')}${g.road ? liftLabel(g) : g.returning ? 'Heart of the Iris · Escape through the portal' : g.boss ? 'Final floor · Slay the Last Iris' : g.key ? 'Golden key · Return to the portal' : 'Golden key · Find the north vault'}</div></div>`
}

function training(g) {
  const available = points(g)
  const branches = Object.entries(paths)
    .filter(([key]) => g.talents[key] === 3)
    .map(([key, options]) => {
      const chosen = g.paths?.[key]
      return (
        '<div class="branchChoice"><b>' +
        talents[key].name +
        ' · ' +
        (chosen == null ? 'Choose one for this run' : options[chosen][0]) +
        '</b>' +
        (chosen == null
          ? options
              .map(([name, bonus], i) =>
                btn('path:' + key + '.' + i, name + ' · ' + format(bonus), 'primaryGear'),
              )
              .join('')
          : '<small>' + format(options[chosen][1]) + '</small>') +
        '</div>'
      )
    })
    .join('')
  return `<div class="training"><div class="sectionHead">Train talents <span>${available} point${available === 1 ? '' : 's'} available</span></div>
    <div class="trainingHint">Earn one point per level. Reach rank 3 to unlock mastery.</div>
    <div class="paths">${Object.entries(talents)
      .map(([key, t]) => {
        const n = g.talents[key]
        return `<section>${art(t.icon)}<div><b>${t.name} <em>${n} / 3</em></b><span>${format(t.perk)} per rank</span>
        <small class="${n === 3 ? 'heal' : ''}">Mastery · ${format(t.mastery)}</small></div>
        ${btn('learn:' + key, n === 3 ? 'Max' : 'Train', 'primaryGear', !available || n === 3)}</section>`
      })
      .join('')}</div>
    ${branches}
    ${
      g.road
        ? `<div class="sectionHead">Workshop <span>${g.shards || 0} ◆</span></div>
    <div class="trainingHint">${g.artifact != null ? artifacts[g.artifact][0] + ' · ' + artifacts[g.artifact][1] : 'Visit a market to craft and attune an artifact.'}
    ${g.pact != null ? '<p>' + pacts[g.pact][0] + ' · ' + pacts[g.pact][1] + '</p>' : ''}</div>`
        : ''
    }
    <div class="sectionHead">Relics <span>Permanent for this run</span></div>
    <div class="keepsakes">${giftsFor(g)
      .map(
        ([img, name, desc], i) =>
          `<div>${art(img)}<b>${name} ×${g.relics[i]}</b><small>${desc}</small></div>`,
      )
      .join('')}</div>
  </div>`
}

function breakdown(g, s) {
  return `<div class="breakdown"><div class="sectionHead">Attributes <span>${g.kills} slain · Floor ${g.floor} · Turn ${g.turn}</span></div>
    <div class="numbers">${Object.entries(attributes)
      .map(
        ([k, label]) =>
          `<div><b>${label} <em>${amount(k, s[k]).replace('+', '')}</em></b><span>${explanation[k]}</span></div>`,
      )
      .join('')}</div>
    <div class="sectionHead">Sets <span>Combine any matching pieces</span></div>
    <div class="setStats">${Object.entries(houses)
      .map(
        ([key, h]) =>
          `<section class="setLines" style="--set:${h.color}"><strong>${h.name} · ${s.pieces[key]}/6</strong>
        ${h.sets.map(([n, perk]) => `<div class="${s.pieces[key] >= n ? 'on' : ''}"><b>${n}</b> ${format(perk)}</div>`).join('')}</section>`,
      )
      .join('')}</div></div>`
}

// One selection follows an item by ID through a swap, upgrade or re-sort.
// The phone uses a second page for inspection so all actions stay thumb-sized.
export function inventory(g, modal, view, save, use, sounds, heroName) {
  const fresh = new Set(g.gear.filter((i) => i.fresh).map((i) => i.id))
  let tab = 'gear',
    detail = false,
    selected,
    packScroll = 0,
    loadoutScroll = 0,
    selling = false,
    filter = '',
    rotation = 0,
    notice = ''
  const pack = () =>
    g.gear
      .filter((i) => !wearing(g, i) && (!filter || i.slot === filter))
      .sort((a, b) => Number(fresh.has(b.id)) - Number(fresh.has(a.id)) || b.tier - a.tier || b.id - a.id)
  function cell(item, slot) {
    if (!item)
      return `<button class="socket vacant" data-action="inv:filter:${slot}" aria-label="Show ${slots[slot]} gear">${icon(slot)}<span>${slots[slot]}</span></button>`
    const name = describe(item).name
    return `<button class="socket" ${tint(item)} data-action="inv:item:${item.id}" aria-pressed="${item.id === selected}" aria-label="${slots[slot]} · ${name}" title="${name}">
      ${icon(slot, houses[item.house])}${item.pinned ? lock(true) : ''}${item.rank ? '<em>+' + item.rank + '</em>' : ''}
      ${fresh.has(item.id) ? '<i></i>' : ''}${item.seal === 'unknown' || bound(item) ? '<b class="seal">' + (bound(item) ? '!' : '?') + '</b>' : ''}</button>`
  }
  function gearScreen(s) {
    const bag = pack()
    const left = worn(g, 'leftRing')
    const item =
      g.gear.find((i) => i.id === selected) ||
      bag[0] ||
      (filter ? worn(g, filter) : worn(g, 'weapon') || g.gear[0])
    selected = item?.id
    const rack = (list) =>
      '<div class="rack">' + list.map((slot) => cell(worn(g, slot), slot)).join('') + '</div>'
    const delta = (title, val) => '<div>' + title + '<b>' + val + '</b></div>'
    return `<div class="gearScreen ${detail ? 'inspecting' : ''}">
      <div class="loadout">
        <div class="effigy">
          ${rack(['weapon', 'armor', 'boots'])}
          <button class="turnHero" data-action="inv:turn" aria-label="Turn hero"><canvas id="paperDoll" width="384" height="384"></canvas><span>‹ Rotate ›</span></button>
          ${rack(['helm', 'amulet', 'ring'])}
        </div>
        <div class="summaryStats">${delta('Melee', s.power)}${delta('Magic', s.magic)}${delta('Armor', s.armor + '%')}${delta('Crit', s.crit + '%')}</div>
        ${btn(left ? 'item:' + left.id : 'filter:ring', 'Left ring · ' + (left ? describe(left).name : 'Empty'), 'leftRing')}
        ${legendOf(g, 7) ? btn(g.worn.thirdRing ? 'item:' + g.worn.thirdRing : 'filter:ring', 'Third ring · ' + (g.worn.thirdRing ? describe(worn(g, 'thirdRing')).name : 'Empty'), 'leftRing') : ''}
        <div class="sectionHead">Pack · ${bag.length}
          <select id="gearFilter" aria-label="Filter gear">${Object.entries({ '': 'All slots', ...slots })
            .map(
              ([k, label]) =>
                '<option value="' + k + '"' + (k === filter ? ' selected' : '') + '>' + label + '</option>',
            )
            .join('')}</select>
        </div>
        <div class="packGrid">${bag.map((i) => cell(i, i.slot)).join('') || (filter ? btn('filter:', 'No spares · Show all', 'emptyPack') : '<span class="emptyPack">Your pack is empty.</span>')}</div>
        <div class="gearHint">Select gear to compare, equip or forge.</div>
      </div>
      <div class="inspection">${btn('back', '‹ Back to gear', 'returnGear')}${itemDetails(g, item, s, selling)}</div>
    </div>`
  }
  function draw(focus, retainPosition = false) {
    const scroll = retainPosition ? (modal.querySelector('.bagBody')?.scrollTop ?? 0) : 0
    // Wide touch layouts scroll the pack and the inspected item separately.
    const loadout = modal.querySelector('.loadout')
    if (loadout?.offsetHeight) loadoutScroll = loadout.scrollTop
    const detailScroll = retainPosition ? (modal.querySelector('.inspection')?.scrollTop ?? 0) : 0
    const s = stats(g)
    const grid = modal.querySelector('.packGrid')
    if (grid?.offsetHeight) packScroll = grid.scrollTop
    const level = g.level
    const n = points(g)
    const pages = {
      gear: 'Gear',
      supplies: 'Supplies',
      talents: 'Talents' + (n ? ' · ' + n : ''),
      stats: 'Stats',
    }
    modal.innerHTML = `<header class="invHeader"><div><h2>${heroName}</h2><small>Lv ${level} · ${g.hero.role}</small></div>
      <div class="purse">${art('coin')}${g.gold}</div>
      <button data-action="close" aria-label="Close inventory" class="closeGear">×</button></header>
      <div class="vitals"><span>${g.hp}/${s.maxHp} HP</span><span>${g.mp}/${s.maxMp} MP</span><span>${g.xp}/${g.next} XP</span><span>${g.food} food</span>${g.barrier ? '<span>Ward ' + g.barrier + '</span>' : ''}</div>
      <nav class="invNav" aria-label="Inventory">${Object.entries(pages)
        .map(
          ([id, label]) =>
            `<button data-action="inv:page:${id}" aria-pressed="${tab === id}">${label}</button>`,
        )
        .join('')}</nav>
      <div class="bagBody">${tab === 'gear' ? gearScreen(s) : tab === 'supplies' ? consumables(g, s) : tab === 'talents' ? training(g) : breakdown(g, s)}</div>
      <div class="invNotice" role="status">${notice}</div>`
    if (g.inTown) {
      for (const action of modal.querySelectorAll('[data-action^="inv:use:"]')) action.disabled = true
      if (tab === 'supplies' && !notice)
        modal.querySelector('.invNotice').textContent =
          'Use supplies in the dungeon. Rest at the inn in town.'
    }
    if (tab === 'gear') {
      modal.querySelector('#gearFilter').onchange = (e) => handle('inv:filter:' + e.target.value)
      modal.querySelector('.packGrid').scrollTop = packScroll
      modal.querySelector('.loadout').scrollTop = loadoutScroll
      modal.querySelector('.inspection').scrollTop = detailScroll
      view.inspect(modal.querySelector('#paperDoll'), rotation)
    }
    const body = modal.querySelector('.bagBody')
    body.scrollTop = scroll
    if (selling) modal.querySelector('.itemActions').scrollIntoView({ block: 'nearest' })
    if (focus) modal.querySelector('[data-action="inv:' + focus + '"]')?.focus({ preventScroll: true })
  }
  function handle(action) {
    const [, cmd, id] = action.split(':')
    notice = ''
    if (cmd === 'use') return use(id)
    if (cmd === 'turn') {
      rotation = (rotation + 1) % 4
      view.inspect(modal.querySelector('#paperDoll'), rotation)
      return
    }
    let focus
    if (cmd === 'gem') {
      const item = g.gear.find((i) => i.id === selected)
      if (!item) return
      notice = cutStone(g, item, Number(id))
      if (!notice) return
      view.dress()
      save()
    } else if (cmd === 'path') {
      const result = specialise(g, id)
      if (!result) return
      log(g, result, 'gold')
      notice = result
      save()
    } else if (cmd === 'page') {
      tab = id
      detail = false
      focus = 'page:' + id
    } else if (cmd === 'back') {
      detail = false
      focus = 'item:' + selected
    } else if (cmd === 'filter') {
      filter = id
      modal.querySelector('.packGrid').scrollTop = 0
      selected = pack()[0]?.id ?? worn(g, id)?.id
      if (filter && !pack().length) notice = 'No spare gear for this slot.'
    } else if (cmd === 'item') {
      selected = Number(id)
      fresh.delete(selected)
      detail = true
      focus = compact() ? 'back' : 'item:' + selected
    } else if (cmd === 'call') {
      notice = callFind(g, id, modal.querySelector('#note-' + id).value)
      if (!notice) return
      save()
    } else if (cmd === 'identify') {
      notice = identify(g, id)
      if (!notice) return
      log(g, notice, 'ice')
      save()
      focus = (wands.includes(id) ? 'use:zap-' : 'use:try-') + id
    } else if (
      [
        'sell',
        'digest',
        'third',
        'equip',
        'offhand',
        'forge',
        'pin',
        'learn',
        'appraise',
        'cleanse',
      ].includes(cmd)
    ) {
      if (cmd === 'sell' && !selling) return
      const message = manage(g, cmd, cmd === 'learn' ? id : selected)
      if (!message) return
      const dressing = ['equip', 'offhand', 'third'].includes(cmd)
      if (dressing) view.dress()
      if (cmd === 'appraise' && g.gear.find((i) => i.id === selected)?.legend != null) {
        sounds.play('level')
        modal.classList.remove('revelation')
        void modal.offsetWidth
        modal.classList.add('revelation')
      }
      if (cmd === 'sell' || cmd === 'digest' || dressing) {
        detail = false
        if (dressing) filter = ''
      }
      if (cmd !== 'learn') fresh.delete(selected)
      notice = message
      log(g, message, 'gold')
      save()
      focus = cmd === 'learn' ? 'learn:' + id : dressing ? 'item:' + selected : cmd
    }
    selling = cmd === 'offer'
    if (selling) focus = 'cancel'
    sounds.play(cmd === 'forge' || cmd === 'learn' ? 'level' : 'click')
    draw(
      focus,
      [
        'pin',
        'forge',
        'learn',
        'path',
        'offer',
        'cancel',
        'filter',
        'call',
        'identify',
        'appraise',
        'cleanse',
      ].includes(cmd),
    )
  }
  if (fresh.size) {
    for (const i of g.gear) delete i.fresh
    save()
  }
  draw()
  return {
    handle,
    back() {
      if (selling) handle('inv:cancel')
      else if (detail && compact()) handle('inv:back')
      else return false
      return true
    },
  }
}
