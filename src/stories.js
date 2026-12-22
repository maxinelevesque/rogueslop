import { townState, roads, openRoad } from './roads.js'
import { domains } from './regions.js'

// A local story belongs to the town. Recording a landmark before speaking
// to the merchant counts, just as it does for the original errands.
export const stories = [
  {
    title: 'The sixth bell',
    project: 'Hang a public warning bell',
    private: 'Bind the bell to your shield',
    benefit: 'Start each new floor with 5 ward',
    dawn: 'Five bells answer one another across a valley bright with new leaves.',
    ask: [
      'The watch took my father’s bell. Should I steal it back?',
      'The mill wants the last sack of flour. Who gets bread?',
      'I can hear a sixth bell under our feet. Can you?',
    ],
    answer: [
      'Tell the watch whose bell it was.',
      'Feed the street before the mill.',
      'I’ll listen beside the cairns.',
    ],
    memory: [
      'They brought it back, polished and warm.',
      'There’s a loaf cooling for the night watch.',
      'There it is again. A voice, almost.',
    ],
  },
  {
    title: 'Second shift',
    project: 'Restart the public foundry',
    private: 'Temper a private blade',
    benefit: '+2 melee',
    dawn: 'The furnaces are lit again. The harbour smells of salt instead of iron.',
    ask: [
      'The guild would buy the names of the strikers. What would you do?',
      'Our cooks sleep beside the cold oven. Where can they go?',
      'My brother wants to try the new hand on a hammer.',
    ],
    answer: ['Burn the list.', 'Open the empty guildhall.', 'Let him choose his first tool.'],
    memory: [
      'The ledger made excellent kindling.',
      'They hung aprons from every window.',
      'He chose a fiddle bow. I never guessed.',
    ],
  },
  {
    title: 'A light offshore',
    project: 'Relight the harbour beacon',
    private: 'Distil a private tideglass',
    benefit: '+2 magic',
    dawn: 'A lighthouse beam crosses the harbour. Three sails turn for home.',
    ask: [
      'My charts still show a village beneath the ice.',
      'A stranger left a place set for a drowned sailor.',
      'Some ships on the reef have no crews. Do we still guide them?',
    ],
    answer: [
      'Mark it with the names of the lost.',
      'Leave the candle burning.',
      'Light the lamp for all of them.',
    ],
    memory: [
      'I ran out of ink before I ran out of names.',
      'This morning the cup was empty.',
      'A ghost ship sounded its horn in thanks.',
    ],
  },
  {
    title: 'The unbroken mask',
    project: 'Open a hall without mirrors',
    private: 'Keep the queen’s reflection',
    benefit: '+9% critical chance',
    dawn: 'The court dances in the square. Every shadow follows its owner again.',
    ask: [
      'The queen’s tailor has ordered a second face.',
      'My mirror keeps asking for a room.',
      'Which song should I play when the queen returns?',
    ],
    answer: [
      'Give them a mask that comes off.',
      'Offer it a seat at your table.',
      'Something she can dance to alone.',
    ],
    memory: [
      'The tailor tried it on and wept.',
      'We shared a pie. Identical tastes.',
      'She tapped out the last verse on the glass.',
    ],
  },
  {
    title: 'An hour of sunlight',
    project: 'Build a public observatory',
    private: 'Pocket the smallest sun',
    benefit: '+8 maximum HP',
    dawn: 'Children crowd the observatory to watch the first sunrise in a century.',
    ask: [
      'A collector wants to buy the last scrap of daylight.',
      'Do you remember what morning tastes like?',
      'If the sun returns, will anyone still look at the stars?',
    ],
    answer: [
      'Save it for a child born at midnight.',
      'Tea, hot bread and a little smoke.',
      'I will. Keep the tower open.',
    ],
    memory: [
      'She held it like a firefly.',
      'I have kept the kettle hot.',
      'I set out a second chair for you.',
    ],
  },
]
export const renown = (s) =>
  (s.bonds || []).filter((v) => v === 'friend').length +
  s.contracts.filter((c) => c === 'done').length +
  Number(s.secured) +
  (s.choice === 'town' ? 2 : 0) +
  (s.rescue ? 1 : 0)
export const standing = (s) =>
  renown(s) >= 5 ? 'Beloved' : renown(s) >= 3 ? 'Trusted' : renown(s) ? 'Known' : 'Stranger'
export const discount = (s) => (renown(s) >= 5 ? 25 : renown(s) >= 3 ? 15 : 0)
export function respond(g, i, what) {
  if (!g.road || !g.inTown || g.status !== 'play' || ![0, 1, 2].includes(i)) return
  const s = townState(g),
    story = stories[g.road.site]
  if (what === 'friend' || what === 'tip') {
    s.bonds ??= [null, null, null]
    if (s.bonds[i]) return
    s.bonds[i] = what
    if (what === 'tip') {
      g.gold += 6
      return 'You accept a tip of 6 gold. The conversation ends.'
    }
    return story.memory[i]
  }
  if (i !== 0 || s.choice || !s.bonds?.[0]) return
  if (what === 'pledge' && !s.pledged) {
    s.pledged = true
    return 'Find two different seals here. You can keep their starshards.'
  }
  if (!s.pledged || !(s.seals >= 2) || !['town', 'self'].includes(what)) return
  s.choice = what
  if (what === 'town') {
    g.rations += 2
    return 'The neighbours bring two rations. Reputation rises by two.'
  }
  if (g.road.site === 4) {
    g.maxHp += 8
    g.hp += 8
  }
  if (g.road.site === 0) g.barrier += 5
  return story.benefit + '. The artisans go home.'
}

export function tale(g, i, btn, journal = false) {
  const s = townState(g),
    story = stories[g.road.site],
    d = domains[g.road.site]
  const bond = s.bonds?.[i]
  const trust =
    standing(s) + ' · ' + renown(s) + ' renown' + (discount(s) ? ' · ' + discount(s) + '% off' : '')
  let content = journal
    ? ''
    : '<p>“' +
      (bond === 'friend' ? story.memory[i] : bond === 'tip' ? 'Good luck down there.' : story.ask[i]) +
      '”</p>'
  if (!journal && !bond)
    content +=
      btn('reply-' + i + '-friend', story.answer[i] + ' · +1 renown', 'tab') +
      btn('reply-' + i + '-tip', 'Ask for a tip · +6g', 'tab')
  if (i === 0 && (bond || journal)) {
    content += '<strong>' + story.title + '</strong>'
    if (s.choice)
      content +=
        '<p>' +
        (s.choice === 'town'
          ? story.project + ' · The square flies your colours.'
          : story.private + ' · ' + story.benefit) +
        '</p>'
    else if (!bond) content += '<p>Speak to ' + roads[g.road.site].folk[0] + ' about the seals.</p>'
    else if (!s.pledged)
      content += journal
        ? '<p>Ask the merchant for work.</p>'
        : btn('reply-0-pledge', 'Accept · Awaken two seals', 'tab')
    else {
      content +=
        '<p>' + d.name + ' · ' + Math.min(2, s.seals || 0) + '/2. Step on a glowing seal and use it.</p>'
      if (!journal && s.seals >= 2)
        content +=
          '<p>Choose one permanent outcome.</p>' +
          btn('reply-0-town', story.project + ' · +2 renown, 2 rations', 'tab') +
          btn('reply-0-self', story.private + ' · ' + story.benefit, 'tab')
    }
  }
  return '<article class="errand"><div class="gold">' + trust + '</div>' + content + '</article>'
}

const journeys = [
  [
    'The broken cart',
    'A flour cart lists against the bridge. Its driver is trying to lift the wheel alone.',
  ],
  ['The ash caravan', 'A copper wagon sells provisions beneath a sail sewn from coal sacks.'],
  ['Last ferry', 'An exhausted family waits for passage across the freezing inlet.'],
  ['The masked peddler', 'A mute trader offers polished mirrors wrapped in velvet.'],
  ['Pilgrims in the dark', 'A line of pilgrims has lost its guide. Their lanterns have run dry.'],
]
export function crossing(g, n) {
  if (!g.inTown || g.status !== 'play' || g.returning || !openRoad(g, n) || g.road.site === n) return
  const s = g.road.towns[n]
  if (s.crossed) return
  const [name, text] = journeys[n]
  const offers = [
    ['Share a ration · +1 renown', 'rations', 1, 'rescue', 1],
    ['Buy two potions · 19g', 'gold', 19, 'potions', 2],
    ['Pay their fare · 10g, +1 renown', 'gold', 10, 'rescue', 1],
    ['Buy three lenses · 24g', 'gold', 24, 'lenses', 3],
    ['Light the way · 1 oil, +1 renown', 'oil', 1, 'rescue', 1],
  ]
  if (g.world?.freePassage && offers[n][3] === 'rescue') {
    offers[n][0] = 'Give safe passage · Free · +1 renown'
    offers[n][2] = 0
  }
  return { name, text, offer: offers[n] }
}
export function travelChoice(g, n, option) {
  const event = crossing(g, n)
  if (!event || !['accept', 'pass'].includes(option)) return false
  const s = g.road.towns[n]
  const [, cost, amount, gain, value] = event.offer
  if (option === 'accept') {
    if (g[cost] < amount) return false
    g[cost] -= amount
    if (gain === 'rescue') s.rescue = true
    else g[gain] += value
  }
  s.crossed = option
  return true
}
