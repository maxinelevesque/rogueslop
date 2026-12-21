// Name is shared with the speaker portrait and the road's list of residents.
// Skin, hair, garment, lining, hand prop, height and build.
export const residents = {
  Pip: ['#ffc58f', '#a64b22', '#25825c', '#113d35', 'purse', 0.95, 0.94],
  Yara: ['#ad5e41', '#251631', '#ef9f32', '#a13f2b', 'mug', 1, 1.03],
  Rowan: ['#d89867', '#fff2cf', '#75933e', '#294525', 'bell', 1.01, 0.97],
  Rusk: ['#d58b58', '#bd541e', '#b05125', '#5f2e2b', 'purse', 0.95, 1.22],
  Calia: ['#ffbd91', '#cc5321', '#c63241', '#6b1838', 'mug', 0.97, 1.13],
  Hob: ['#a2563c', '#25152b', '#514054', '#24192b', 'hammer', 1.03, 1.12],
  Sen: ['#975139', '#241d48', '#168ba9', '#143960', 'purse', 1.02, 0.96],
  Oona: ['#de986c', '#e5e4ff', '#445297', '#22244b', 'mug', 0.96, 1.08],
  Ivar: ['#f9b788', '#b95822', '#334678', '#1b1f43', 'lamp', 1.04, 1.08],
  Fenn: ['#ffd4ad', '#973126', '#b21d48', '#531636', 'purse', 1.04, 0.93],
  Amara: ['#bd6946', '#431e2d', '#ce3f7a', '#6f204f', 'mug', 1.01, 1.01],
  Vesper: ['#eaa072', '#fff5ce', '#95307f', '#45184f', 'lute', 0.98, 0.91],
  Ashka: ['#d98657', '#441c32', '#8244b7', '#3a205e', 'purse', 1.01, 0.98],
  Toll: ['#ffc49c', '#f9f2e1', '#4541ae', '#201c52', 'mug', 0.94, 1.16],
  Lyra: ['#eeb591', '#f2eaff', '#363078', '#1f1539', 'orrery', 1.03, 0.94],
}

const ink = '#21152d',
  leather = '#69342c',
  wood = '#ae5b2b',
  gold = '#f5aa38',
  light = '#ffe693',
  linen = '#fff4dc',
  steel = '#b3c8ea',
  silver = '#e0ebff',
  ruby = '#fb2859',
  violet = '#ba6cff',
  mint = '#5efcec'

// Model in 1/16 world units. Two instanced batches let heads turn independently
// of shoulders without a draw call per lock of hair, button or stitch.
export function costume(name) {
  const [skin, hair, cloth, fold, prop, height, build] = residents[name]
  const body = [],
    head = []
  const block =
    (parts) =>
    (x, y, z, w, h, d, c, tilt = 0) =>
      parts.push([x, y, z, w, h, d, c, 0, tilt])
  const b = block(body),
    f = block(head)
  const sides = [-1, 1]
  const robe = ['bell', 'orrery', 'mug'].includes(prop)
  const smith = name === 'Hob' || name === 'Rusk'
  const bead = (x, y, z, c = light) => f(x, y, z, 1.28, 1.28, 1.08, c, 0.785)
  const gem = (x, y, z, c) => {
    f(x, y, z, 2.9, 2.9, 1.3, gold, 0.785)
    f(x, y, z + 0.5, 1.92, 1.92, 1, c, 0.785)
    f(x - 0.39, y + 0.45, z + 1, 0.6, 0.62, 0.28, linen)
  }
  const braid = (x, y, z, n) => {
    for (let i = 0; i < n; i++)
      f(x + (i % 2 ? -0.4 : 0.4), y - 1.68 * i, z, 2.1, 2.55, 2.35, hair, i % 2 ? 0.46 : -0.46)
    f(x, y - 1.68 * n + 0.9, z, 2.44, 0.92, 2.5, gold)
    f(x, y - 1.68 * n - 0.42, z, 1.95, 1.85, 2, hair)
  }
  const rose = (x, y, z) => {
    for (let i = 0; i < 6; i++)
      f(
        x + Math.cos(i * 1.048) * 1.37,
        y + Math.sin(i * 1.048) * 1.37,
        z,
        2,
        1.85,
        1.3,
        i % 2 ? ruby : '#af1247',
        i,
      )
    bead(x, y, z + 0.87, gold)
  }
  const beard = (n) => {
    for (let x = -4; x <= 4; x++) {
      const len = n - Math.abs(x) * 0.93 + (x % 2 === 0 ? 1 : 0)
      f(x, -3.09 - len / 2 + Math.abs(x) * 0.35, 4.65, 1.18, len, 2.8, hair)
      f(x, -2.79 - len / 2 + Math.abs(x) * 0.35, 6, 0.7, len * 0.8, 0.5, x % 2 ? linen : hair)
    }
  }
  const moustache = () => {
    for (const s of sides) {
      f(s * 2.1, -2.84, 5.51, 4.76, 1.9, 1.7, hair, -s * 0.18)
      f(s * 4.43, -2.64, 5.39, 1.52, 1.37, 1.55, hair, s * 0.54)
    }
  }
  const brim = (y, w, c) => f(0, y, 0, w, 1.45, 11, c)
  // Layered boots, pleats, sash, doublet and counter-facing hands.
  for (const s of sides) {
    const x = s * 2.8
    b(x, 6, 0, 4.48, 8.8, 4.6, fold)
    b(x, 3, 0, 4.84, 4.4, 5, leather)
    b(x, 4.7, 0, 5.12, 1.26, 5.4, wood)
    b(x, 1.74, 1, 5, 2.52, 7, leather)
    b(x, 0.53, 1, 5.1, 1.06, 7.12, ink)
    b(x, 2.48, 3.2, 4.77, 0.7, 2.62, smith ? steel : wood)
    b(x, 3.88, 2.62, 1.4, 0.86, 0.52, gold)
  }
  b(0, 10, 0, 11, 4.15, 6.9, fold)
  if (robe) {
    for (let i = 0; i < 3; i++)
      b(0, 8.83 - 2.2 * i, 0, 11 + i, 2.35, 7.38 + i * 0.59, i === 2 ? fold : cloth)
    b(0, 3.7, 0, 13.52, 0.92, 8.8, gold)
    b(0, 7, 4.23, 6.3, 6.9, 0.75, prop === 'mug' ? linen : fold)
    for (const s of sides) b(s * 3.4, 7.1, 4.71, 0.51, 6.82, 0.34, gold, -s * 0.1)
  }
  b(0, 15.75, 0, 10.55, 8.5, 6.64, cloth)
  b(0, 16.45, 3.33, 4.3, 7.1, 0.65, smith ? leather : linen)
  for (const s of sides) {
    b(s * 2.74, 17, 3.74, 1.85, 7.6, 0.75, fold, -s * 0.24)
    b(s * 2.35, 17, 4.12, 0.5, 7.82, 0.46, gold, -s * 0.24)
    b(s * 5.36, 15, 0, 1.56, 9, 7.1, fold)
    b(s * 6.99, 16.44, 0, 4.11, 6.2, 5.73, prop === 'mug' ? linen : cloth, s * 0.13)
    b(s * 6.78, 13.2, 0.86, 3.68, 4.03, 4.3, fold)
    b(s * 6.77, 12.36, 1.45, 4.1, 1.47, 4.5, leather)
    b(s * 6.75, 12.92, 2.12, 4.31, 0.67, 3.43, gold)
    b(s * 6.67, 11.32, 2.76, 3.2, 2.96, 3.21, skin)
    b(s * 5.13, 11.54, 3.62, 1.32, 1.71, 1.7, skin)
    if (smith || name === 'Lyra' || name === 'Ivar') {
      b(s * 6.68, 18.79, 0, 5.81, 3.93, 7.61, fold, -s * 0.19)
      b(s * 6.87, 17.42, 0, 5.94, 0.87, 7.83, smith ? gold : steel, -s * 0.19)
      b(s * 6.38, 20.35, 0, 4.61, 1.12, 6.7, smith ? wood : cloth, -s * 0.19)
      b(s * 7, 19.24, 3.93, 1.47, 1.47, 0.65, light, 0.785)
    }
  }
  if (smith) b(0, 13.56, 3.99, 8.1, 10, 0.95, leather)
  for (const y of [14.3, 16.35, 18.4]) b(0, y, 4.56, 0.88, 0.88, 0.52, gold, 0.785)
  b(0, 12, 0, 11.96, 2.22, 8.61, leather)
  b(0, 12, 4.53, 3.58, 2.41, 0.66, gold)
  b(0, 12, 4.97, 2.11, 1.06, 0.39, ink)
  b(0, 20.05, 0, 11.22, 2.3, 7.8, fold)
  b(0, 20.96, 0, 10.37, 1.02, 8.05, cloth)
  b(0, 19.57, 4.42, 2.55, 2.55, 0.94, gold, 0.785)
  b(0, 19.57, 5, 1.47, 1.47, 0.66, name === 'Lyra' ? violet : mint, 0.785)
  if (['Sen', 'Oona', 'Vesper', 'Toll'].includes(name)) {
    for (let x = -3; x <= 3; x++)
      b(1.83 * x, 19.32 + 0.63 * Math.abs(x), 3.55, 2.38, 2.6, 2.1, x % 2 ? linen : silver, x * 0.26)
  }
  // The silhouette of each carried object stays outside the face and collar.
  if (prop === 'mug') {
    b(8.72, 12, 5, 3.5, 3.6, 1.32, gold)
    b(6.34, 12.2, 5.87, 4.44, 5.68, 4.02, wood)
    for (const y of [10.12, 14.33]) b(6.34, y, 5.89, 4.69, 0.72, 4.33, gold)
    for (let i = 0; i < 3; i++) b(4.87 + i * 1.47, 15 + (i % 2) * 0.5, 6, 2.02, 1.54, 4.04, linen)
    b(7.69, 14, 7.95, 1.21, 2.28, 0.7, linen)
  } else if (prop === 'purse') {
    b(6.9, 9.35, 5, 4.88, 4.73, 3.35, wood)
    b(6.9, 9.24, 6.7, 3.8, 4, 0.82, leather)
    b(6.9, 12.41, 5, 3.17, 1.11, 3.18, gold)
    b(6.9, 9.4, 7.35, 2.33, 2.33, 0.62, gold, 0.785)
    b(6.65, 9.85, 7.75, 1.28, 0.61, 0.45, light)
    b(-6.65, 10.3, 4.91, 3, 4.14, 1.84, fold)
    b(-6.65, 10.85, 5.95, 2.96, 0.92, 0.5, gold)
  } else if (prop === 'hammer') {
    b(7.12, 14, 4.3, 1.56, 14, 1.65, wood, -0.12)
    b(7.76, 19.56, 4.3, 7.3, 4.72, 4.22, ink)
    for (const s of sides) b(7.76 + s * 3.01, 19.56, 4.3, 1.5, 5.16, 4.6, steel)
    b(7.76, 19.56, 6.52, 2.55, 2.55, 0.52, gold, 0.785)
  } else if (prop === 'lute') {
    b(-0.75, 13.48, 5.71, 14.68, 1.65, 1.45, wood, 0.48)
    b(-4.33, 11.42, 5, 6.8, 6.8, 2.55, wood, 0.785)
    b(-4.33, 11.42, 6.21, 6.61, 6.61, 0.93, gold)
    b(-3.66, 11.75, 6.81, 2.2, 2.2, 0.72, ink, 0.785)
    for (const i of [-1, 1]) b(0.06, 13.85 + i * 0.38, 7.17, 13, 0.19, 0.2, linen, 0.48)
    b(6.12, 17, 5.67, 3.01, 3.62, 1.6, wood, 0.48)
  } else {
    const lamp = prop === 'lamp'
    b(7, 14, 4, 1.19, prop === 'bell' ? 6 : 21, 1.19, wood)
    if (prop === 'bell') {
      b(7, 8.51, 4, 4.1, 3.85, 4.13, gold)
      b(7, 6.91, 4, 5.3, 1.43, 5.23, light)
      b(7, 5.89, 4, 1.46, 1.46, 1.46, leather)
    } else {
      for (const y of [19.1, 24.3]) b(7, y, 4, 5.7, 0.91, 4.65, gold)
      for (const s of sides) b(7 + s * 2.36, 21.7, 4, 0.71, 5.62, 3.6, leather)
      b(
        7,
        21.72,
        4,
        lamp ? 3.94 : 2.82,
        lamp ? 4.86 : 2.82,
        3.65,
        lamp ? light : violet,
        0.785 * Number(!lamp),
      )
      b(7, 25.3, 4, 2.2, 1.75, 2.6, gold, 0.785)
    }
  }

  // Build the expression around the bridge of the nose. Broad brows,
  // catchlights and upturned mouths still read from across the market.
  const smiling = ['Pip', 'Yara', 'Oona', 'Calia', 'Vesper', 'Amara', 'Toll'].includes(name)
  const laughing = name === 'Toll' || name === 'Yara'
  const arch = smith || name === 'Ivar' ? 0.22 : smiling ? -0.13 : 0.02
  const cheek = name === 'Yara' || name === 'Amara' ? '#b74835' : '#ef805a'
  f(0, 0, 0, 10, 9.7, 8.7, skin)
  f(0, -3.18, 0.4, 8.22, 4.35, 8.24, skin)
  f(0, 2, -1.2, 11, 8.5, 7.2, hair)
  f(0, 4.61, 0, 10.5, 3.08, 9.32, hair)
  for (const s of sides) {
    f(s * 5.07, -0.72, 0, 1.78, 3.06, 2.61, skin)
    f(s * 4.57, 1.77, 2.69, 1.57, 4.25, 3.75, hair)
    if (laughing) {
      f(s * 2.18, 0, 4.64, 2.33, 0.72, 0.6, ink, -s * 0.13)
      f(s * 3.32, -0.3, 4.62, 0.74, 0.7, 0.59, ink, -s * 0.38)
    } else {
      f(s * 2.37, 0, 4.44, 2.53, smiling ? 2.14 : 1.89, 0.44, linen)
      f(s * 2.16, 0, 4.75, 1.33, 2.05, 0.31, ink)
      f(s * 2.16 - 0.26, 0.47, 4.98, 0.55, 0.56, 0.18, linen)
    }
    if (smiling) f(s * 3.45, -1.39, 4.42, 1.6, 0.68, 0.38, cheek)
    const brow = (name === 'Pip' || name === 'Vesper') && s === 1
    f(
      s * 2.34,
      brow ? 2.1 : 1.7,
      4.63,
      3.06,
      smith ? 0.83 : 0.58,
      0.51,
      name === 'Rowan' ? leather : ink,
      brow ? 0.1 : s * arch,
    )
    if (['Yara', 'Hob', 'Ashka', 'Sen', 'Calia', 'Amara'].includes(name)) bead(s * 5.37, -2.12, 1.6)
  }
  f(0, -1.37, 4.74, 1.36, 1.47, 1.17, skin)
  if (smiling) {
    f(0, -3.23, 4.73, 3.17, 1.24, 0.48, '#662334')
    f(0, -2.94, 5.03, 2.84, 0.6, 0.41, linen)
    for (const s of sides) f(s * 1.7, -2.85, 4.68, 0.83, 0.68, 0.46, '#662334', s * 0.48)
  } else {
    f(0, -3.1, 4.73, 2.73, 0.54, 0.45, '#802743')
    if (!smith) f(1.38, -2.78, 4.71, 0.61, 0.55, 0.45, leather)
  }
  if (name === 'Pip' || name === 'Fenn') {
    const fancy = name === 'Fenn'
    brim(4.34, fancy ? 16.78 : 13.77, fold)
    f(-0.5, 5.99, 0, 11.61, 3.37, 9, cloth, 0.11)
    f(-1.22, 7.73, 0, 8, 1.62, 7.06, cloth, 0.17)
    f(0, 5.16, 4.7, 11.5, 0.87, 1.23, gold)
    if (fancy) {
      rose(3.3, 6.6, 5.6)
      moustache()
      f(0, -4.72, 4.78, 3.83, 2.34, 1.1, hair)
      f(0, -6.1, 4.8, 2.44, 1.12, 1.22, hair)
      braid(-5, -0.55, -1.39, 6)
    } else {
      for (let j = 0; j < 6; j++) {
        f(3 + j, 6.58 + 0.84 * j, 5.13, 1.9, 3.23 - j * 0.31, 1.4, j % 2 ? linen : light, -0.65)
        f(3 + j, 6.3 + 0.84 * j, 5.84, 1.73, 0.42, 0.42, gold, 0.68)
      }
      gem(2.85, 5.52, 5.56, cloth)
      for (let x = -2; x <= 2; x++)
        f(x * 1.55, 3.5 + Math.abs(x % 2) * 0.44, 4.24, 1.79, 1.96, 1.73, hair, 0.35 * x)
    }
  } else if (name === 'Yara') {
    brim(4.92, 11.78, linen)
    f(0, 5.81, -0.4, 10.42, 2.4, 8.6, linen)
    for (const s of sides) braid(s * 4.83, 1.23, 3.24, 6)
    for (let i = 0; i < 3; i++) f(4 + i, 4.14 + i, 3, 0.94, 3.12, 1.2, '#66ab42', -0.68)
  } else if (name === 'Rowan' || name === 'Toll' || name === 'Ashka') {
    const hood = name === 'Ashka',
      long = name === 'Rowan'
    for (const s of sides) f(s * 5.12, 0.65, -0.11, 2.12, 9.22, 9.52, fold, s * 0.08)
    if (hood) {
      f(0, 4.86, 0, 11.99, 4.93, 10, cloth)
      for (const s of sides) {
        f(s * 3.16, 4.11, 5.29, 6.46, 0.88, 0.67, gold, -s * 0.35)
        for (let i = 0; i < 3; i++) bead(s * (4.11 + i * 0.74), 3.61 - i * 1.76, 5.33)
      }
      gem(0, 4.81, 5.56, light)
    } else {
      brim(3.22, long ? 14.93 : 12.57, fold)
      for (let i = 0; i < 5; i++)
        f(0.4 * i + 0.14 * i * i, 4.44 + i * 1.12, 0, 12 - i * 2, 2.16, 10 - i * 1.6, cloth, -0.13 * i)
      f(5.71, 8.11, 0, 3.54, 1.77, 3.26, cloth, -0.46)
      f(7.38, 6.71, 0, 1.14, 2.67, 1.28, gold)
      f(7.45, 5.32, 0, 2.43, 2.27, 2.36, light)
      moustache()
      beard(long ? 7.88 : 5.36)
    }
  } else if (name === 'Rusk' || name === 'Hob') {
    for (let i = 0; i < 5; i++) f(i * 1.56 - 3.7, 5 + (i % 2), 0, 2.65, 3.56, 8, hair, -0.34)
    f(0, 3.94, 0, 11.5, 1.86, 9.34, leather)
    if (name === 'Rusk') {
      moustache()
      for (const s of sides) {
        f(s * 2.72, 4.21, 5.1, 4.62, 3.64, 1.58, gold)
        f(s * 2.72, 4.21, 5.97, 3.55, 2.6, 0.55, ink)
        f(s * 2.72 - 0.5, 4.58, 6.36, 1.66, 0.72, 0.34, mint, 0.24)
      }
    } else {
      f(-1, 7.48, -1, 4.59, 2.76, 7.12, hair)
      f(0, 4.44, 5.22, 9.23, 3.57, 1.14, gold, 0.08)
      f(0, 4.44, 5.97, 7.33, 2.39, 0.48, ink, 0.08)
      f(-1.33, 4.81, 6.3, 3.12, 0.51, 0.29, steel, 0.18)
    }
  } else if (name === 'Sen') {
    for (let i = 0; i < 3; i++)
      f(
        0,
        3.29 + i * 1.77,
        0,
        13.37 - i * 1.46,
        2.7,
        10.65 - i * 0.45,
        i === 1 ? fold : cloth,
        i % 2 ? 0.15 : -0.15,
      )
    for (const s of sides) f(s * 4.9, -2.67, -1.63, 3.51, 11.68, 6.62, hair)
    gem(-1, 5.31, 5.5, gold)
    for (let i = 0; i < 4; i++) bead(1.12 + 1.37 * i, 4.69 - 0.61 * i, 5.11)
  } else if (name === 'Ivar') {
    brim(3.13, 14.38, gold)
    f(0, 4.12, 0, 12.8, 3, 10.82, '#e08123')
    f(0, 6, 0, 10.83, 2.13, 8.64, gold)
    f(0, 4.8, 5.42, 12, 0.88, 0.54, wood)
    f(1.76, 4.83, 5.83, 1.55, 1.55, 0.62, light, 0.785)
    f(-2.37, 0.08, 5.26, 3.63, 3.18, 0.64, ink, -0.3)
    f(0.46, 1.04, 5.2, 9.1, 0.69, 0.52, ink, 0.3)
    moustache()
    for (const s of sides) f(s * 3.31, -3.57, 3.87, 3.12, 4.98, 3.5, hair, s * 0.33)
    f(0, -5, 4.43, 6.72, 3.49, 3.03, hair)
  } else if (name === 'Vesper') {
    for (const s of sides) {
      f(s * 2.93, 5.38, 0, 6.89, 4.3, 9, s > 0 ? cloth : '#ce4065', s * 0.3)
      f(s * 6.8, 5.98, 0, 3.27, 2.58, 4, cloth, -s * 0.5)
      f(s * 8.13, 4.36, 0, 1.86, 3.58, 2.46, fold, s * 0.28)
      bead(s * 8.44, 2.3, 0)
      f(s * 4.91, 0, 2.21, 2.02, 5.95, 4.94, hair, s * 0.12)
    }
    gem(0, 4.1, 4.76, ruby)
  } else if (name === 'Lyra') {
    for (const s of sides) {
      f(s * 4.8, -1.9, 0.03, 2.88, 13.84, 6.55, hair, s * 0.055)
      f(s * 3.14, 3.14, 4.98, 6.26, 0.73, 0.76, gold, s * 0.24)
      f(s * 2, 6.98, 3.6, 0.98, 3.64, 1.26, light, -s * 0.39)
    }
    for (const s of sides) {
      for (let i = 0; i < 3; i++) bead(s * (4.68 - 0.3 * i), 1.5 - 1.12 * i, 4.9)
      f(s * 1.38, 7.6, 4.6, 0.87, 1.65, 1.27, gold, s * 0.43)
    }
    gem(0, 4.69, 5.61, violet)
  } else {
    for (const s of sides)
      for (let i = 0; i < 4; i++) {
        f(
          s * (5.24 + 0.4 * (i % 2)),
          3.52 - 2.91 * i,
          0.14,
          3.51,
          3.78,
          6.06,
          hair,
          s * (i % 2 ? 0.23 : -0.18),
        )
        f(s * (1.34 + i), 3.81 + 0.58 * i, 3.13, 2.88, 2.62, 3.1, hair, 0.37 * s)
      }
    if (name === 'Calia') {
      f(2, 7.41, -1, 7.37, 5.45, 6.81, hair)
      brim(5.42, 12.49, cloth)
      f(5.4, 6.04, 4.55, 3, 3, 1.15, cloth, 0.32)
    } else if (name === 'Amara') {
      rose(5.09, 3.08, 4.94)
      for (let j = 0; j < 7; j++) bead(j - 3, -5.88 + 0.09 * (j - 3) ** 2, 4.66, linen)
    } else braid(4.66, -2.12, 4.38, 6)
  }
  return { body, head, height, build }
}
