// Hand-drawn 16px sprites. The gem and enamel colors follow the set on the
// character model. Compile runs of the same ink to short, crisp SVG paths.
const pixels = {
  quiver: [
    '         oo  oo ',
    '      oo owoowo ',
    '     owoowhowho ',
    '     owhogowgoo ',
    '     oogogoogo  ',
    '   oooogogogo   ',
    '  ohhggggogo    ',
    '  ogaabbggo     ',
    '  ogaabbbo      ',
    ' ogaabbbo       ',
    ' ogaabbbo       ',
    ' ogabbbo        ',
    'oghhggo         ',
    'ogggso          ',
    ' ossso          ',
    '  ooo           ',
  ],
  ration: [
    '          ooo   ',
    '        oohhgo  ',
    '      oohhgago  ',
    '    oohhggaabgo ',
    '   ohhggasgbaao ',
    '  ohhggaaagabbo ',
    ' ohhgaagssgabbo ',
    ' ohggbaagagboo  ',
    ' oggaaahhaao    ',
    ' oaaasgghbo     ',
    ' oabagggbo      ',
    '  obbaabo       ',
    '   ooooo        ',
  ],
  folio: [
    '   ooooooooooo  ',
    '  ohhhhhhhhhggo ',
    '  ogoggggggoggo ',
    '   ohhhhhghoooo ',
    '   ohhaaahgo    ',
    '   ohabbahgo    ',
    '   ohhaahhgo    ',
    '  ohaaahhgo     ',
    '  ohhhhahgo     ',
    '  ohahahhgo     ',
    '  ohhhhhggo     ',
    ' ooooooooooo    ',
    'ohhhggggghggo   ',
    'ogggsssssgsgo   ',
    ' ooooooooooo    ',
  ],
  coffer: [
    '      oooo      ',
    '     ohgago     ',
    '    ohgaaago    ',
    '   ohgaabbaao   ',
    '  ohgaaabbabgo  ',
    ' ohgggggggggggo ',
    ' ogabbbbbbbabgo ',
    ' ogabggggggabgo ',
    ' ogabghwwhgabgo ',
    ' ogabghoohgabgo ',
    ' ogabghoohgabgo ',
    ' ogabggggggabgo ',
    ' ogabbbbbbbabgo ',
    ' oggggggggggggo ',
    '  oooooooooooo  ',
  ],
  weapon: [
    '            oooo',
    '           owhho',
    '          owhabo',
    '         owhabso',
    '        owhabso ',
    '   oo  owhabso  ',
    '   oggowhabso   ',
    '   oshghabso    ',
    '    osghbso     ',
    '     oahggo     ',
    '    ogsoohgo    ',
    '   obbo  oso    ',
    '  obbo    o     ',
    'oggoo           ',
    'ohgo            ',
    'ooo             ',
  ],
  staff: [
    '           oo   ',
    '          ohao  ',
    '        oohwaoo ',
    '       ogohaaogo',
    '       ohgobogso',
    '       osghggso ',
    '        oogoao  ',
    '       ogsoo oo ',
    '      ogso      ',
    '     ohgo       ',
    '    ogso        ',
    '   ogso         ',
    '  ohgo          ',
    ' obao           ',
    'ogo             ',
    'oo              ',
  ],
  helm: [
    '       oo       ',
    ' o   oohhoo   o ',
    ' og oagwwgao go ',
    ' ogoghaaaahgogo ',
    ' oggabbggbbaggo ',
    ' osghhgwwghhgso ',
    '  oggghaahgggo  ',
    '  obbsggggsbbo  ',
    '  oabooagooabo  ',
    '  oaboobboobbo  ',
    '  ohabobboabho  ',
    '  ogabobbobago  ',
    '  ogsboooobago  ',
    '   osgo  ogso   ',
    '    oo    oo    ',
  ],
  armor: [
    '   oo      oo   ',
    '  ohgo    oggo  ',
    ' ohaagoooogaabo ',
    'ohabbhgggghabbo ',
    'ohaggbabbabgghbo',
    'ogggahagghbaggo ',
    '  oabhgwaghbo   ',
    '  ohabgaagbbo   ',
    '  osabsggsbbo   ',
    '   oggabbbgo    ',
    '   ohaggggao    ',
    '   obabbbbbo    ',
    '  oghggahghgo   ',
    '  osbgggggbso   ',
    '   ooosbbsoo    ',
    '      oooo      ',
  ],
  boots: [
    '      oooooooo  ',
    '     ohhhggggo  ',
    '     ogaaaabgo  ',
    '     obbbbgso   ',
    ' oooooogggbo    ',
    'ohhhggggobbo    ',
    'ogaaaabgobbooo  ',
    'obbbbgsoogabbbo ',
    ' oggggboogggggo ',
    ' obbbabooooooo  ',
    ' oggaaboo       ',
    ' oggbbaaboo     ',
    ' obbaaabbbbo    ',
    ' ohggggggggo    ',
    ' oosssssssoo    ',
    '   ooooooo      ',
  ],
  ring: [
    '      oooo      ',
    '     ohwaao     ',
    '    oghaaago    ',
    '   oghaaabggo   ',
    '  ohggabbggsgo  ',
    ' oghogggggoogo  ',
    ' ogso oooo oggo ',
    'ohgo       oago ',
    'ohgo       ogso ',
    'ogso       ogso ',
    ' oggo     oggo  ',
    ' osgho   ohgo   ',
    '  osghooohgo    ',
    '   osggggso     ',
    '     oooo       ',
  ],
  amulet: [
    ' og          go ',
    ' ohg        gho ',
    '  ogo      ogo  ',
    '   ogo    ogo   ',
    '    oggooggo    ',
    '     ohggoo     ',
    '    oggwwggo    ',
    '   oghhaahggo   ',
    '  oghhwaaabggo  ',
    '  oggaaaabbgso  ',
    '   oggaabbgso   ',
    '    oggbbgso    ',
    '     ogggso     ',
    '      oago      ',
    '       oo       ',
  ],
  ether: [
    '     oooooo     ',
    '     ohggso     ',
    '    owwhhhho    ',
    '     oh  bo     ',
    '     oh  bo     ',
    '    ohw   bo    ',
    '   ohw    bbo   ',
    '  ohwhhaaaabbo  ',
    ' ohwaaaaaaabbbo ',
    ' ohaaaahgaaabbo ',
    ' ohaabghwgaabbo ',
    ' ohaabbbgaabbbo ',
    ' ohabbbbbbbbbbo ',
    '  ohhbbbbbbhho  ',
    '   ooohhhhooo   ',
    '      oooo      ',
  ],
  bomb: [
    '           g h  ',
    '          gwhgg ',
    '       ooooah h ',
    '      oggo  g   ',
    '     osggso     ',
    '    ogghgggo    ',
    '   ohaaaabbbo   ',
    '  ohhaaaabbbbo  ',
    '  ohaaaagbbbbo  ',
    '  oaaggghggbbo  ',
    '  oaabbbhbbbbo  ',
    '  oaabbbgbbbbo  ',
    '   obbbbbbbbo   ',
    '    obbbbbbo    ',
    '     oooooo     ',
  ],
  aegis: [
    '       oo       ',
    '      ohgo      ',
    '    oohaggoo    ',
    '  oohhaaaaggoo  ',
    ' oggaaaggaabggo ',
    ' ohabaghhgabago ',
    ' ohabaghhgabago ',
    ' ogbbaghhgabago ',
    ' ogbbaggggabago ',
    '  ogbbbaabbbgo  ',
    '  ohgbbaabbggo  ',
    '   ohgbbbbggo   ',
    '    ohgbbggo    ',
    '     ohgggo     ',
    '      oggo      ',
    '       oo       ',
  ],
}
const colors = {
  o: '#0b0619',
  w: '#fff',
  h: '#fff2b5',
  g: '#f5b54d',
  s: '#994631',
  a: 'var(--gem)',
  b: 'var(--enamel)',
}

export function paintIcon(ctx, slot, color, shade) {
  const inks = { ...colors, a: color, b: shade }
  pixels[slot].forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ' ') continue
      ctx.fillStyle = inks[row[x]]
      ctx.fillRect(x, y, 1, 1)
    }
  })
}

const sprites = {}
for (const [name, rows] of Object.entries(pixels)) {
  const paths = {}
  rows.forEach((row, y) => {
    for (const m of row.matchAll(/([^ ])\1*/g)) {
      paths[m[1]] =
        (paths[m[1]] || '') + 'M' + m.index + ' ' + y + 'h' + m[0].length + 'v1h-' + m[0].length + 'z'
    }
  })
  sprites[name] = Object.entries(paths)
    .map(([c, d]) => '<path fill="' + colors[c] + '" d="' + d + '"/>')
    .join('')
}
export function icon(slot, house) {
  const { color, shade } = house || { color: '#ada2c5', shade: '#70668e' }
  const shape = slot === 'weapon' && house?.name === 'Moonveil' ? 'staff' : slot
  return (
    '<svg class="runeArt" style="--gem:' +
    color +
    ';--enamel:' +
    shade +
    '" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
    sprites[shape] +
    '</svg>'
  )
}
