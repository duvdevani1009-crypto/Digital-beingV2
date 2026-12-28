// All fallback values are local to the illustration. Only an explicit private
// build can replace the following empty, data-only appearance object.
const wardrobe = /*appearance*/ {}
const trim = new T.MeshPhongMaterial({ color: 0xeab354, specular: 0xffda87, shininess: 26 })
const enamel = new T.MeshPhongMaterial({
  color: 0x166373,
  emissive: 0x083843,
  specular: 0xafffff,
  shininess: 16,
})
const hide = '#472937'
const cord = '#e8d4a0'
const shade = painted(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 2, 64, 64, 64)
  g.addColorStop(0, '#241c36ca')
  g.addColorStop(0.55, '#2b163884')
  g.addColorStop(1, '#2b163800')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
// An axis follows the curve tangent. A second axis controls the changing
// cross section, from near-flat embroidery to a rounded lock of hair.
function strand(p, c, points, radii, depth = 0.72, axis = [0, 0, 1], steps = 12, sides = 7) {
  const path = new T.CatmullRomCurve3(points.map((pt) => V(...pt)))
  const verts = [],
    uv = [],
    faces = []
  for (let j = 0; j <= steps; j++) {
    const t = j / steps,
      pos = path.getPoint(t),
      dir = path.getTangent(t)
    let x = V(...axis).cross(dir)
    if (x.lengthSq() < 0.0001) x = V(0, 1, 0).cross(dir)
    x.normalize()
    const z = dir.clone().cross(x)
    let n = t * (radii.length - 1),
      i = Math.min(radii.length - 2, Math.floor(n))
    const width = T.MathUtils.lerp(radii[i], radii[i + 1], n - i)
    for (let k = 0; k <= sides; k++) {
      const a = (TAU * k) / sides,
        b = j * (sides + 1) + k
      verts.push(
        ...pos
          .clone()
          .addScaledVector(x, width * cos(a))
          .addScaledVector(z, width * depth * sin(a))
          .toArray(),
      )
      uv.push(k / sides, 1 - t)
      if (j && k < sides) faces.push(b - sides - 1, b - sides, b, b - sides, b + 1, b)
    }
  }
  return surface(p, c, verts, uv, faces)
}
function piping(p, c, pts, r = 0.006) {
  return shape(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(...a))), pts.length * 3, r, 6),
    c,
  )
}
function stud(p, x, y, z, r) {
  shape(p, 'gem', trim, x, y, z, r, r * 1.36, r * 0.54)
  shape(p, 'gem', enamel, x, y, z + r * 0.144, r * 0.71, r * 1.06, r * 0.46)
}
// Front projection onto a profiled skull. The central vertices model the
// bridge, tip of the nose, orbits and lips instead of flattening the texture.
function sculpt(p, tint) {
  const rows = [
    [0, 0.008, 0.038, 0.053],
    [0.035, 0.031, 0.052, 0.045],
    [0.09, 0.052, 0.066, 0.03],
    [0.16, 0.073, 0.078, 0.016],
    [0.214, 0.085, 0.087, 0.011],
    [0.24, 0.09, 0.087, 0.008],
    [0.287, 0.096, 0.094, 0.003],
    [0.32, 0.098, 0.097, 0],
    [0.34, 0.1, 0.098, 0],
    [0.38, 0.104, 0.1, 0],
    [0.45, 0.109, 0.108, -0.005],
    [0.51, 0.11, 0.108, -0.007],
    [0.55, 0.111, 0.111, -0.008],
    [0.61, 0.113, 0.119, -0.009],
    [0.68, 0.111, 0.12, -0.009],
    [0.77, 0.105, 0.116, -0.012],
    [0.86, 0.092, 0.102, -0.016],
    [0.95, 0.061, 0.071, -0.02],
    [1, 0.005, 0.005, -0.025],
  ]
  const a = [],
    uv = [],
    faces = [],
    n = 64
  for (let i = 0; i < rows.length; i++) {
    let [v, w, d, offset] = rows[i]
    for (let j = 0; j <= n; j++) {
      let angle = (TAU * j) / n - pi,
        x = sin(angle) * w,
        z = cos(angle) * d + offset
      const bump = (x0, y0, sx, sy) => Math.exp(-(((abs(x) - x0) / sx) ** 2 + ((v - y0) / sy) ** 2))
      if (cos(angle) > 0) {
        z += 0.024 * bump(0, 0.345, 0.014, 0.047) + 0.016 * bump(0, 0.418, 0.012, 0.11)
        z += 0.007 * bump(0, 0.21, 0.034, 0.047) - 0.008 * bump(0.051, 0.55, 0.031, 0.046)
        z += 0.004 * bump(0.062, 0.45, 0.029, 0.058)
      }
      a.push(x, (v - 0.5) * 0.293, z)
      uv.push(cos(angle) >= 0 ? 0.5 + x * 3.34 : x > 0 ? 0.83 : 0.17, 0.012 + 0.983 * v)
      let b = i * (n + 1) + j
      if (i && j < n) faces.push(b - n - 1, b - n, b, b - n, b + 1, b)
    }
  }
  surface(p, new T.MeshLambertMaterial({ map: faceArt, color: tint }), a, uv, faces)
}
const fiber = painted(256, 256, (c) => {
  for (let x = 0; x < 256; x++) {
    let t = 211 + 17 * sin(x * 0.13) + 14 * cos(x * 1.4) + 7 * sin(x * 0.75)
    let gradient = c.createLinearGradient(0, 0, 0, 256)
    for (let [v, b] of [
      [0, 0.62],
      [0.27, 1.12],
      [0.5, 0.87],
      [0.68, 0.96],
      [1, 0.69],
    ]) {
      let a = t * b
      gradient.addColorStop(v, 'rgb(' + a + ',' + a + ',' + (a + 12) + ')')
    }
    c.fillStyle = gradient
    c.fillRect(x, 0, 1, 256)
  }
})
function hairstyle(p, hue, style) {
  const hair = new T.MeshPhongMaterial({
    color: hue,
    map: fiber,
    specular: 0x444655,
    shininess: 12,
    side: T.DoubleSide,
  })
  const low = hair.clone()
  low.color.multiplyScalar(0.55)
  const hi = hair.clone()
  hi.color.lerp(new T.Color(0xfff7dd), 0.18)
  ball(p, low, 0, 0.056, -0.039, 0.249, 0.236, 0.249)
  ball(p, low, 0, 0.002, -0.084, 0.224, 0.249, 0.195)
  const short = style === 'cropped'
  // Long arcs sweep off the crown, with finer flyaway strands at the part.
  for (let d of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const a = 0.38 + i * 0.23
      const x = sin(a),
        z = cos(a)
      const r = short ? 0.143 : 0.169 + 0.017 * sin(i * 2)
      strand(
        p,
        i % 3 ? hair : hi,
        [
          [0.027, 0.14, -0.054],
          [d * 0.088 * x, 0.172, 0.089 * z],
          [d * r * x, 0.119 + 0.023 * cos(i), 0.148 * z],
          [d * (r + 0.025) * x, 0.059 + 0.045 * sin(i * 0.89), 0.178 * z - 0.092],
        ],
        [0.017, 0.032, 0.021, 0.0002],
        0.39,
        [d * x, 0, z],
      )
    }
  }
  for (let i = 0; i < 6; i++) {
    strand(
      p,
      i % 2 ? hi : hair,
      [
        [0.06, 0.114, -0.029],
        [0.024, 0.181, 0.053],
        [0.002 - i * 0.014, 0.153, 0.122],
        [-0.038 - i * 0.011, 0.091, 0.154 - i * 0.003],
        [-0.052 - i * 0.014, 0.049 - i * 0.006, 0.12],
      ],
      [0.007, 0.012, 0.011, 0.004, 0.0001],
      0.47,
    )
  }

  // Radial layers, pointed locks behind the ears and a windswept part.
  for (let j = 0; j < 28; j++) {
    let angle = 1.02 + ((TAU - 2.04) * j) / 27,
      q = group(p, 0, 0, -0.018)
    q.rotation.y = angle
    let length = (short ? 0.056 : 0.119) + 0.038 * sin(j * 3.4)
    let flare = (style === 'swept' ? 0.015 : 0.008) * cos(j * 1.9)
    strand(
      q,
      j % 4 ? hair : low,
      [
        [0.018, 0.151, 0],
        [0.021, 0.128, 0.099],
        [0.009, 0.062, 0.145],
        [-0.015, 0.004, 0.144],
        [-0.04, -length, 0.154 + flare],
      ],
      [0.02, 0.049, 0.04, 0.031, 0.0005],
      0.55,
    )
    if (j % 2 === 0)
      strand(
        q,
        j % 6 ? hair : hi,
        [
          [0.023, 0.152, 0],
          [0.037, 0.149, 0.087],
          [0.014, 0.082, 0.142],
          [-0.033, 0.023 + 0.055 * cos(j), 0.153 + flare],
        ],
        [0.015, 0.048, 0.038, 0.001],
        0.42,
      )
  }
  for (let d of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      let x = d * (0.04 + i * 0.015),
        y = 0.052 + 0.021 * i,
        z = 0.139 - 0.008 * i
      strand(
        p,
        i === 1 ? hi : hair,
        [
          [0.037, 0.146, -0.07],
          [0.039, 0.176, 0.014],
          [x * 0.77, 0.13, 0.092 - i * 0.003],
          [x, 0.08, z],
          [d * (0.07 + i * 0.014), 0.032 - i * 0.014 + (short ? 0.05 : 0), z - 0.037],
        ],
        [0.012, 0.033, 0.041, 0.026, 0.001],
        0.48,
      )
    }
    strand(
      p,
      hair,
      [
        [d * 0.11, 0.086, 0.047],
        [d * 0.122, 0.043, 0.083],
        [d * 0.109, -0.018, 0.071],
        [d * 0.128, short ? -0.037 : -0.137, 0.036],
      ],
      [0.019, 0.027, 0.016, 0.001],
      0.42,
    )
  }
  for (let j = 0; j < 4; j++) {
    strand(
      p,
      j % 2 ? hi : hair,
      [
        [0.065, 0.13, -0.05],
        [0.057, 0.18 - j * 0.008, 0.041],
        [0.02 - j * 0.009, 0.125, 0.112],
        [-0.008 - j * 0.01, 0.077, 0.139],
        [-0.028 - j * 0.012, 0.028 + j * 0.018, 0.126],
      ],
      [0.012, 0.024, 0.03, 0.016, 0.0004],
      0.46,
    )
  }
  if (style === 'tied') {
    ball(p, trim, 0, 0.064, -0.174, 0.085, 0.083, 0.067)
    for (let i = -2; i <= 2; i++)
      strand(
        p,
        i % 2 ? low : hair,
        [
          [0, 0.061, -0.173],
          [i * 0.02, 0.052, -0.228],
          [i * 0.026, -0.146, -0.208],
          [i * 0.026 + 0.07, -0.323 + 0.025 * i, -0.216],
        ],
        [0.013, 0.043, 0.036, 0.001],
        0.9,
      )
  }
}

// Tailored panels follow a stack of elliptical cross sections. The narrowing
// angle at the front leaves room for the leg swing.
function panel(p, material, rows, side) {
  const a = [],
    uv = [],
    f = [],
    edge = [],
    hem = [],
    n = 18
  rows.forEach(([y, rx, rz, start, end, drop, back], i) => {
    for (let j = 0; j <= n; j++) {
      let v = j / n,
        t = T.MathUtils.lerp(start, end, v)
      let pos = [side * rx * sin(t), y - drop * sin(v * pi), rz * cos(t) - back]
      a.push(...pos)
      uv.push(v, 1 - i / (rows.length - 1))
      if (j === 0) edge.push(pos)
      if (i === rows.length - 1) hem.push(pos)
      let b = i * (n + 1) + j
      if (i && j < n) f.push(b - n - 1, b - n, b, b - n, b + 1, b)
    }
  })
  surface(p, material, a, uv, f)
  piping(p, trim, edge, 0.005)
  piping(p, trim, hem, 0.004)
}
function legs(body, d) {
  const hip = group(body, 0.094 * d, 0.97, 0),
    knee = group(hip, 0, -0.458, 0),
    foot = group(knee, 0, -0.411, 0)
  lathe(hip, 'indigo', [
    [-0.49, 0.063, 0.068],
    [-0.45, 0.075, 0.078],
    [-0.39, 0.083, 0.083],
    [-0.24, 0.092, 0.108],
    [-0.14, 0.098, 0.115],
    [0, 0.098, 0.121],
    [0.07, 0.08, 0.09],
  ])
  lathe(knee, 'indigo', [
    [-0.44, 0.052, 0.06],
    [-0.368, 0.05, 0.057],
    [-0.248, 0.064, 0.077, 0, -0.01],
    [-0.165, 0.078, 0.083, 0, -0.008],
    [-0.085, 0.067, 0.074],
    [-0.029, 0.065, 0.071],
    [0.04, 0.067, 0.071],
  ])
  lathe(knee, 'engraving', [
    [-0.355, 0.058, 0.067],
    [-0.3, 0.072, 0.085],
    [-0.22, 0.076, 0.092, 0, -0.007],
    [-0.129, 0.085, 0.094, 0, -0.009],
    [-0.099, 0.088, 0.096],
  ])
  for (let [y, r] of [
    [-0.32, 0.077],
    [-0.165, 0.088],
    [-0.104, 0.094],
  ]) {
    cyl(knee, hide, 0, y, -0.006, 2 * r, 0.031, 2 * r + 0.024)
    cyl(knee, trim, 0, y + 0.014, -0.006, 2 * r + 0.003, 0.006, 2 * r + 0.025)
  }
  ball(knee, 'indigo', 0, -0.021, 0.061, 0.134, 0.178, 0.059)
  stud(knee, 0, -0.021, 0.091, 0.061)
  for (let i = 0; i < 5; i++)
    beam(knee, cord, [-0.042, -0.172 - i * 0.027, 0.078], [0.042, -0.196 - i * 0.027, 0.078], 0.005)
  lathe(foot, hide, [
    [-0.089, 0.074, 0.16, 0, 0.062],
    [-0.065, 0.075, 0.158, 0, 0.062],
    [-0.039, 0.074, 0.142, 0, 0.048],
    [0.006, 0.066, 0.106, 0, 0.018],
    [0.064, 0.053, 0.069],
  ])
  lathe(foot, 'indigo', [
    [-0.101, 0.076, 0.163, 0, 0.062],
    [-0.082, 0.078, 0.165, 0, 0.062],
    [-0.068, 0.076, 0.164, 0, 0.06],
  ])
  ball(foot, 'engraving', 0, -0.053, 0.154, 0.137, 0.06, 0.131)
  cyl(foot, trim, 0, 0.025, 0.009, 0.137, 0.016, 0.185)
  if (d > 0) {
    for (let i = 0; i < 2; i++)
      cyl(hip, hide, 0, -0.21 + i * 0.06, 0, 0.212, 0.035, 0.236).rotation.z = 0.13
    box(hip, trim, 0.049, -0.191, 0.106, 0.059, 0.044, 0.012)
    box(hip, hide, 0.049, -0.191, 0.115, 0.041, 0.027, 0.009)
  }
  pack(foot)
  return { hip, knee, foot }
}
function arms(chest, d, skin, coat) {
  const arm = group(chest, d * 0.214, 0.371, 0),
    elbow = group(arm, 0, -0.318, 0)
  arm.rotation.z = 0.129 * d
  lathe(arm, skin, [
    [-0.351, 0.054, 0.053],
    [-0.29, 0.053, 0.054],
    [-0.184, 0.061, 0.067],
    [-0.072, 0.073, 0.078],
    [0.003, 0.081, 0.083],
    [0.053, 0.06, 0.067],
    [0.071, 0.014, 0.022],
  ])
  for (let y of [-0.215, -0.181]) cyl(arm, y < -0.2 ? trim : hide, 0, y, 0, 0.139, 0.023, 0.149)
  if (d < 0) {
    for (let i = 0; i < 3; i++) {
      let y = 0.063 - i * 0.065
      lathe(
        arm,
        i === 1 ? coat : 'engraving',
        [
          [y - 0.08, 0.13, 0.135],
          [y - 0.065, 0.125, 0.132],
          [y - 0.014, 0.116, 0.122],
          [y + 0.024, 0.088, 0.1],
          [y + 0.065, 0.002, 0.001],
        ],
        16,
      )
      cyl(arm, trim, 0, y - 0.079, 0, 0.262, 0.009, 0.27)
    }
    stud(arm, -0.04, -0.034, 0.128, 0.094)
  } else {
    lathe(arm, 'ivory', [
      [-0.16, 0.101, 0.104],
      [-0.132, 0.109, 0.101],
      [-0.066, 0.09, 0.102],
      [0.013, 0.087, 0.098],
      [0.066, 0.058, 0.075],
      [0.073, 0.001, 0.001],
    ])
    cyl(arm, trim, 0, -0.16, 0, 0.203, 0.012, 0.212)
  }
  lathe(elbow, 'indigo', [
    [-0.294, 0.044, 0.045],
    [-0.24, 0.044, 0.048],
    [-0.147, 0.055, 0.059],
    [-0.066, 0.064, 0.065],
    [0.014, 0.054, 0.057],
  ])
  lathe(elbow, d > 0 ? 'seaSilk' : 'engraving', [
    [-0.252, 0.051, 0.053],
    [-0.19, 0.058, 0.061],
    [-0.103, 0.069, 0.071],
    [-0.042, 0.078, 0.078],
    [-0.029, 0.061, 0.065],
  ])
  for (let i = 0; i < 4; i++)
    cyl(elbow, i % 2 ? hide : trim, 0, -0.228 - i * 0.014, 0, 0.116, 0.012, 0.119)
  const palm = group(elbow, 0, -0.3, 0)
  palm.rotation.z = -0.11 * d
  ball(palm, hide, 0, -0.028, 0, 0.081, 0.124, 0.101)
  for (let i = 0; i < 4; i++) {
    let z = 0.037 - i * 0.023
    strand(
      palm,
      skin,
      [
        [0, -0.058, z],
        [0, -0.1, z],
        [-0.019 * d, -0.139 + 0.004 * i, z],
        [-0.031 * d, -0.144 + 0.004 * i, z],
      ],
      [0.012, 0.012, 0.009, 0.003],
      1,
      [0, 0, 1],
      7,
    )
  }
  strand(
    palm,
    skin,
    [
      [-0.012 * d, -0.014, 0.033],
      [-0.038 * d, -0.043, 0.055],
      [-0.049 * d, -0.084, 0.043],
    ],
    [0.018, 0.016, 0.006],
  )
  pack(palm)
  return { arm, elbow, palm }
}
function actor(look) {
  const {
    style = 'swept',
    hair = '#ffedcd',
    sash = '#c83337',
    skin: tint = '#fff4f0',
    mantle = true,
  } = look
  const skin = new T.MeshLambertMaterial({
    color: new T.Color('#edb381').multiply(new T.Color(tint)),
  })
  const coat = new T.MeshLambertMaterial({ color: look.coat || '#184d76', side: T.DoubleSide })
  const ribbon = new T.MeshLambertMaterial({ color: sash, side: T.DoubleSide })
  const g = group(scene),
    body = group(g),
    chest = group(body, 0, 1.108, 0),
    head = group(chest, 0, 0.679, 0.015)
  const joints = [],
    tails = []
  const shadow = shape(
    g,
    'plane',
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: shade }),
    0,
    0.026,
    0,
    0.88,
    0.56,
    1,
  )
  shadow.rotation.x = -pi / 2
  sculpt(head, tint)
  hairstyle(head, hair, style)
  for (let d of [-1, 1]) {
    ball(head, skin, 0.109 * d, -0.026, -0.001, 0.038, 0.079, 0.036)
    ball(head, trim, 0.117 * d, -0.052, 0.015, 0.023, 0.023, 0.024)
    beam(head, trim, [0.117 * d, -0.052, 0.015], [0.124 * d, -0.099, 0.018], 0.0034)
    stud(head, 0.124 * d, -0.102, 0.021, 0.025)
  }
  // Small shell and cord ornament, attached to the hair rather than the face.
  for (let j = 0; j < 4; j++) {
    let x = 0.123 + j * 0.006,
      y = 0.053 - 0.018 * j,
      z = 0.089 - j * 0.006
    ball(head, trim, x, y, z, 0.019, 0.02, 0.02)
    if (j > 0) beam(head, cord, [x - 0.006, y + 0.018, z + 0.006], [x, y, z], 0.004)
  }
  strand(
    head,
    'seaSilk',
    [
      [0.142, -0.003, 0.068],
      [0.154, -0.054, 0.064],
      [0.149, -0.108, 0.061],
      [0.157, -0.184, 0.054],
    ],
    [0.007, 0.014, 0.012, 0.0005],
    0.5,
  )
  pack(head)
  const torso = group(chest)
  const neck = new T.MeshLambertMaterial({
    color: skin.color,
    map: painted(32, 128, (c) => {
      let grad = c.createLinearGradient(0, 0, 0, 128)
      grad.addColorStop(0, '#844942')
      grad.addColorStop(0.42, '#dbbcb5')
      grad.addColorStop(0.56, '#f9f0e5')
      grad.addColorStop(1, '#9c776c')
      c.fillStyle = grad
      c.fillRect(0, 0, 32, 128)
    }),
  })
  lathe(torso, neck, [
    [0.366, 0.148, 0.1],
    [0.427, 0.097, 0.083],
    [0.466, 0.068, 0.066],
    [0.546, 0.058, 0.06],
    [0.611, 0.073, 0.066],
  ])
  lathe(torso, 'indigo', [
    [-0.186, 0.174, 0.123],
    [-0.09, 0.172, 0.13],
    [0, 0.149, 0.107],
    [0.105, 0.148, 0.108],
    [0.254, 0.195, 0.131],
    [0.333, 0.219, 0.138],
    [0.399, 0.199, 0.108],
    [0.429, 0.137, 0.089],
    [0.445, 0.096, 0.081],
  ])
  lathe(torso, coat, [
    [0.383, 0.139, 0.113],
    [0.439, 0.112, 0.1],
    [0.48, 0.086, 0.082],
    [0.505, 0.091, 0.091],
    [0.516, 0.066, 0.06],
  ])
  for (let d of [-1, 1]) {
    panel(
      torso,
      'ivory',
      [
        [0.421, 0.158, 0.113, 0.46, 3.18, 0.012, 0],
        [0.377, 0.233, 0.133, 0.45, 3.18, 0, 0],
        [0.321, 0.23, 0.15, 0.43, 3.18, 0, 0],
        [0.264, 0.214, 0.155, 0.32, 3.18, 0, 0],
        [0.172, 0.188, 0.135, 0.148, 3.18, 0, 0],
        [0.065, 0.17, 0.119, 0.012, 3.18, 0, 0],
      ],
      d,
    )
    piping(
      torso,
      trim,
      [
        [d * 0.094, 0.437, 0.055],
        [d * 0.131, 0.368, 0.117],
        [d * 0.086, 0.28, 0.149],
        [d * 0.021, 0.121, 0.129],
      ],
      0.008,
    )
  }
  // A single leather baldric, hip cords and a shell-like clasp break symmetry.
  strand(
    torso,
    hide,
    [
      [-0.163, 0.405, -0.073],
      [-0.174, 0.442, 0.021],
      [-0.16, 0.397, 0.104],
      [-0.12, 0.347, 0.149],
      [0.023, 0.214, 0.162],
      [0.148, 0.053, 0.072],
    ],
    [0.022, 0.024, 0.025, 0.027, 0.026, 0.023],
    0.29,
  )
  for (let i = 0; i < 4; i++)
    ball(torso, trim, -0.116 + 0.03 * i, 0.338 - 0.028 * i, 0.159 + i * 0.005, 0.011, 0.011, 0.009)
  if (mantle)
    piping(
      torso,
      trim,
      [
        [0.066, 0.464, 0.094],
        [0.122, 0.417, 0.105],
        [0.202, 0.388, 0.119],
        [0.267, 0.307, 0.118],
        [0.307, 0.203, 0.04],
      ],
      0.005,
    )
  for (let k = 0; k < 2; k++) {
    const path = []
    for (let i = 0; i <= 14; i++) {
      let a = (i / 14) * pi
      path.push([cos(a) * 0.096, 0.414 - sin(a) * (0.101 + 0.036 * k), 0.086 + sin(a) * 0.101])
    }
    piping(torso, trim, path, 0.004)
  }
  stud(torso, 0, 0.295, 0.19, 0.07)
  lathe(torso, ribbon, [
    [-0.069, 0.196, 0.143],
    [-0.04, 0.195, 0.148],
    [-0.003, 0.18, 0.137],
    [0.053, 0.174, 0.123],
    [0.081, 0.174, 0.128],
  ])
  for (let i = 0; i < 2; i++) {
    let b = group(torso, 0, 0.02 - i * 0.063, 0)
    b.rotation.z = 0.15 - i * 0.21
    lathe(b, hide, [
      [-0.026, 0.195, 0.152],
      [0.023, 0.192, 0.151],
    ])
    cyl(b, trim, 0, -0.021, 0, 0.395, 0.006, 0.309)
  }
  ring(torso, trim, 0.023, -0.017, 0.158, 0.095)
  stud(torso, 0.024, -0.017, 0.16, 0.049)
  for (let i = 0; i < 2; i++)
    piping(
      torso,
      trim,
      [
        [0.038, -0.018, 0.171],
        [0.118, -0.113 - i * 0.024, 0.133],
        [0.189, -0.136 - i * 0.019, 0.078],
        [0.21, -0.055, 0.013],
      ],
      0.004,
    )
  // Sculpted hip panels and a one-sided shoulder mantle.
  for (let d of [-1, 1]) {
    const flap = group(chest, 0, -0.06, 0)
    panel(
      flap,
      d < 0 ? 'seaSilk' : coat,
      [
        [0, 0.191, 0.143, 0.48, 3.13, 0, 0],
        [-0.106, 0.213, 0.158, 0.65, 3.1, 0, 0.012],
        [-0.273, 0.257, 0.192, 0.93, 3.12, 0, 0.026],
        [-0.455, 0.27, 0.225, 1.19, 3.06, 0.052, 0.075],
        [d < 0 ? -0.68 : -0.548, 0.319, 0.285, 1.3, 2.98, 0.171, 0.117],
      ],
      d,
    )
    pack(flap)
    joints.push({ d, flap, ...legs(body, d), ...arms(chest, d, skin, coat) })
  }
  if (mantle) {
    panel(
      torso,
      coat,
      [
        [0.461, 0.115, 0.106, 0.47, 3.16, 0.008, 0],
        [0.42, 0.217, 0.135, 0.56, 3.18, 0, 0],
        [0.36, 0.292, 0.17, 0.71, 3.16, 0, 0],
        [0.194, 0.326, 0.196, 1.21, 3.03, 0.112, 0.058],
      ],
      1,
    )
    const train = group(chest, 0, 0.365, -0.124)
    panel(
      train,
      'seaSilk',
      [
        [0, 0.23, 0.049, 0.73, 3.13, 0, 0],
        [-0.23, 0.291, 0.104, 0.9, 3.11, 0.012, 0.076],
        [-0.48, 0.302, 0.123, 1.14, 3.31, 0.04, 0.194],
        [-0.86, 0.391, 0.157, 1.49, 3.72, 0.166, 0.348],
      ],
      1,
    )
    pack(train)
    tails.push(train)
  }
  for (let i = 0; i < 2; i++) {
    let tie = group(chest, -0.123, -0.012, 0.135)
    tie.rotation.z = -0.062 - i * 0.093
    strand(
      tie,
      i ? trim : ribbon,
      [
        [0, 0, 0],
        [-0.025, -0.158, 0.031],
        [-0.01, -0.315, 0.071],
        [0.026, -0.551 + i * 0.095, 0.021],
        [-0.022, -0.711 + i * 0.14, -0.05],
      ],
      [0.028, 0.063, 0.041, 0.059, 0.001],
      0.117,
    )
    tails.push(tie)
  }
  pack(torso)
  g.traverse((m) => (m.castShadow = false))
  return { g, body, chest, head, joints, tails, coat, ribbon, step: 0, pace: 0 }
}
const resident = actor(wardrobe),
  visitor = actor({ hair: '#49303e', coat: '#147553', style: 'tied', mantle: false, sash: '#d97018' })
target(resident.g, 'Inhabitant')
function move(a, p, t, dt) {
  if (!a.coat.map && materials.ivory.map) {
    for (let m of [a.coat, a.ribbon]) {
      m.map = materials.ivory.map
      m.needsUpdate = true
    }
  }
  p.y = inside ? 0.115 : height(p.x, p.z) + (abs(p.x - pathX(p.z)) < 1 ? 0.058 : 0.008)
  const delta = p.clone().sub(a.g.position)
  delta.y = 0
  const distance = delta.length()
  a.pace = T.MathUtils.damp(a.pace, distance > 0.0001 ? 1 : 0, 12, dt)
  if (distance > 0.0001) {
    let angle = Math.atan2(delta.x, delta.z) - a.g.rotation.y
    a.g.rotation.y += Math.atan2(sin(angle), cos(angle)) * (1 - Math.exp(-dt * 14))
  }
  a.g.position.copy(p)
  a.step += min(distance, 0.2) * 5.55
  const walk = a.pace,
    breath = sin(t * 2.22)
  a.body.position.y = walk * 0.027 * abs(sin(a.step))
  a.chest.position.y = 1.108 + 0.006 * breath
  a.head.rotation.y = 0.158 * sin(t * 0.93)
  a.head.rotation.z = 0.034 * cos(t * 1.56)
  a.chest.rotation.y = walk * 0.13 * sin(a.step) + 0.052 * sin(t * 1.4)
  for (let { d, hip, knee, foot, arm, elbow, palm, flap } of a.joints) {
    let swing = sin(a.step) * d * walk,
      lift = max(0, -cos(a.step) * d) * walk
    hip.rotation.x = swing * 0.42 - lift * 0.34
    hip.rotation.z = 0.042 * d
    knee.rotation.x = lift * 0.73 + 0.023
    foot.rotation.x = -swing * 0.26 - lift * 0.12
    arm.rotation.x = -swing * 0.46 + 0.038 * breath + 0.055
    elbow.rotation.x = -0.216 - 0.24 * walk + 0.048 * sin(t * 3)
    palm.rotation.x = 0.068 * cos(t * 2 + d)
    flap.rotation.x = walk * 0.18 + 0.054 * cos(t * 3 + d)
  }
  a.tails.forEach((m, i) => (m.rotation.x = 0.074 + walk * 0.267 + 0.095 * sin(t * 2 + i)))
}
