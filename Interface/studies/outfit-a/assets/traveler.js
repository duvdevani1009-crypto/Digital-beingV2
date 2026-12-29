// This is a temporary model. No saved preferences or private files are loaded.
const wardrobe = {}
const trim = new T.MeshPhongMaterial({ color: 0xeab354, specular: 0xffda87, shininess: 26 })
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
// Front projection onto a profiled skull. The central vertices model the
// bridge, tip of the nose, orbits and lips instead of flattening the texture.
function sculpt(p, tint) {
  const rows = [
    [0, 0.008, 0.038, 0.053],
    [0.035, 0.031, 0.047, 0.045],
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
        z += 0.017 * bump(0, 0.345, 0.014, 0.047) + 0.013 * bump(0, 0.418, 0.012, 0.11)
        z += 0.007 * bump(0, 0.21, 0.034, 0.047) - 0.005 * bump(0.051, 0.55, 0.031, 0.046)
        z += 0.005 * bump(0.062, 0.45, 0.029, 0.058)
      }
      a.push(x, (v - 0.5) * 0.284, z)
      uv.push(cos(angle) >= 0 ? 0.5 + x * 3.1 : x > 0 ? 0.83 : 0.17, 0.0 + v)
      let b = i * (n + 1) + j
      if (i && j < n) faces.push(b - n - 1, b - n, b, b - n, b + 1, b)
    }
  }
  surface(p, new T.MeshLambertMaterial({ map: faceArt, color: tint }), a, uv, faces)
}
const fiber = painted(256, 256, (c) => {
  for (let x = 0; x < 256; x++) {
    let t = 217 + 17 * sin(x * 0.13) + 14 * cos(x * 1.4) + 7 * sin(x * 0.75)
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
// Wavy lengths built along individual comb lines, with a dense underlayer.
function waves(p, base) {
  const swatches = [0.69, 0.92, 1, 1.19, 1.43].map(
    (f) =>
      new T.MeshPhongMaterial({
        color: new T.Color(base).multiplyScalar(f),
        map: fiber,
        specular: 0x17100c,
        shininess: 9,
        side: T.DoubleSide,
      }),
  )
  const lock = (pts, r, i = 2, v = [0, 0.26, 1], dep = 0.66) =>
    strand(p, swatches[i], pts, r, dep, v, 16, 9)
  lathe(
    p,
    swatches[0],
    [
      [-0.112, 0.04, 0.04, 0, -0.078],
      [-0.084, 0.096, 0.065, 0, -0.071],
      [-0.035, 0.125, 0.085, 0, -0.067],
      [0.045, 0.129, 0.113, 0, -0.028],
      [0.083, 0.116, 0.117, 0, -0.014],
      [0.13, 0.096, 0.096, 0, -0.012],
      [0.159, 0.056, 0.062],
      [0.17, 0.01],
    ],
    32,
  )
  for (let d of [-1, 1]) {
    // Behind the ears. Tips lift away from the nape.
    for (let j = 0; j < 14; j++) {
      const a = 1.32 + j * 0.133,
        X = d * sin(a),
        Z = cos(a),
        v = [X, 0, Z],
        s = sin(67 * j + d),
        h = -0.072 - 0.04 * (1 - Z) * 0.5 + 0.025 * s
      lock(
        [
          [0.031 * X, 0.105, 0.033 * Z - 0.015],
          [0.111 * X, 0.037 + s * 0.032, 0.118 * Z - 0.018],
          [0.107 * X, -0.048, 0.122 * Z - 0.031],
          [0.12 * X + 0.016 * s, h, 0.125 * Z - 0.028],
          [0.145 * X + 0.016 * s, h - 0.019, 0.148 * Z - 0.027],
        ],
        [0.02, 0.035, 0.029, 0.014, 0.0004],
        (j % 3) + 1,
        v,
      )
    }
    for (let j = 0; j < 15; j++) {
      const a = 1.15 + j * 0.145,
        X = d * sin(a),
        Z = cos(a),
        s = cos(6 + j * 7.9 + d),
        h = -0.035 + s * 0.026 + 0.026 * Z
      lock(
        [
          [-0.022, 0.121, 0.021],
          [0.069 * X, 0.146 + 0.018 * s, 0.075 * Z],
          [0.122 * X, 0.089 + s * 0.023, 0.131 * Z - 0.011],
          [0.129 * X, 0.01 + s * 0.022, 0.143 * Z - 0.021],
          [0.148 * X + 0.013 * s, h, 0.168 * Z - 0.025],
          [0.163 * X + 0.019 * s, h + 0.015 * s, 0.18 * Z - 0.028],
        ],
        [0.011, 0.035, 0.033, 0.022, 0.009, 0.0002],
        1 + (j % 4),
        [X, 0.65, Z],
        0.64,
      )
    }
    // Temple curls
    lock(
      [
        [0.077 * d, 0.099, 0.065],
        [0.116 * d, 0.059, 0.05],
        [0.112 * d, 0.01, 0.046],
        [0.112 * d, -0.04, 0.059],
        [0.1 * d, -0.076, 0.048],
      ],
      [0.022, 0.028, 0.018, 0.009, 0.001],
      1,
      [d, 0.1, 0.25],
    )
  }
  const curls = [
    [
      [-0.062, 0.135, 0.025],
      [-0.012, 0.161, 0.081],
      [0.052, 0.131, 0.115],
      [0.083, 0.091, 0.106],
      [0.132, 0.078, 0.057],
      [0.158, 0.085, 0.021],
    ],
    [
      [-0.053, 0.116, 0.071],
      [-0.011, 0.136, 0.117],
      [0.045, 0.103, 0.126],
      [0.086, 0.07, 0.103],
      [0.112, 0.037, 0.087],
      [0.143, 0.026, 0.052],
    ],
    [
      [-0.052, 0.114, 0.084],
      [-0.02, 0.118, 0.121],
      [0.025, 0.08, 0.13],
      [0.071, 0.053, 0.108],
      [0.099, 0.003, 0.083],
      [0.098, -0.021, 0.083],
    ],
    [
      [-0.038, 0.12, 0.091],
      [-0.023, 0.096, 0.121],
      [0.011, 0.063, 0.125],
      [0.026, 0.049, 0.12],
      [0.037, 0.032, 0.113],
      [0.04, 0.013, 0.11],
    ],
    [
      [-0.059, 0.13, 0.031],
      [-0.097, 0.13, 0.067],
      [-0.1, 0.103, 0.085],
      [-0.12, 0.056, 0.071],
      [-0.142, 0.033, 0.048],
      [-0.157, 0.036, 0.023],
    ],
    [
      [-0.041, 0.123, 0.07],
      [-0.073, 0.121, 0.11],
      [-0.092, 0.081, 0.108],
      [-0.114, 0.045, 0.081],
      [-0.136, 0.033, 0.055],
      [-0.149, 0.031, 0.043],
    ],
    [
      [-0.043, 0.121, 0.068],
      [-0.063, 0.098, 0.111],
      [-0.067, 0.057, 0.115],
      [-0.091, 0.017, 0.092],
      [-0.097, -0.02, 0.079],
      [-0.089, -0.046, 0.076],
    ],
    [
      [-0.049, 0.12, 0.071],
      [-0.048, 0.1, 0.117],
      [-0.046, 0.062, 0.121],
      [-0.055, 0.04, 0.115],
      [-0.072, 0.021, 0.099],
      [-0.078, 0.003, 0.087],
    ],
    [
      [-0.056, 0.139, -0.005],
      [-0.005, 0.172, 0.041],
      [0.063, 0.151, 0.07],
      [0.088, 0.116, 0.089],
      [0.122, 0.106, 0.061],
      [0.149, 0.115, 0.042],
    ],
    [
      [-0.05, 0.114, 0.076],
      [-0.032, 0.101, 0.106],
      [-0.025, 0.078, 0.119],
      [-0.022, 0.059, 0.122],
      [-0.014, 0.042, 0.117],
      [0.003, 0.028, 0.11],
    ],
  ]
  curls.forEach((points, i) => {
    let k = [1.15, 1, 0.9, 0.47, 0.98, 0.94, 0.73, 0.46, 1.11, 0.33][i]
    lock(
      points,
      [0.016, 0.031, 0.032, 0.023, 0.012, 0.0003].map((a) => k * a),
      (i % 3) + 1,
    )
    for (let j = 0; j < 3; j++) {
      let pts = points.map(([x, y, z], n) => [
        x + 0.012 * sin(i + j + n * 0.61),
        y + 0.012 * k * (j - 1) + 0.007 * sin(n * 0.85 + i),
        z + 0.015 * k * (1 - 0.026 * n * n) + 0.003 * j,
      ])
      lock(
        pts,
        [0.003, 0.009, 0.009, 0.007, 0.004, 0.00015].map((a) => k * a),
        [2, 4, 1][j],
      )
    }
  })
  for (let j = 0; j < 9; j++) {
    let d = j % 2 ? 1 : -1
    lock(
      [
        [-0.031, 0.134, 0.011],
        [-0.033 + d * 0.04, 0.157 + 0.007 * cos(j), 0.02],
        [0.087 * d, 0.136 + 0.024 * sin(j), 0.039 + 0.008 * j],
        [0.123 * d, 0.082 + 0.021 * sin(j), 0.077],
        [0.131 * d, 0.048 + 0.037 * cos(j), 0.072],
        [0.155 * d, 0.052 + 0.04 * sin(2 * j), 0.054],
      ],
      [0.003, 0.008, 0.008, 0.004, 0.002, 0.0001],
      (j % 3) + 2,
    )
  }
}
const weave = painted(512, 256, (c, w, h) => {
  c.fillStyle = '#fff'
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < 512; j++) {
    c.fillStyle = 'rgba(75,43,31,' + (0.024 + 0.021 * cos(j * 1163)) + ')'
    c.fillRect(j, 0, 0.85, h)
    c.fillRect(0, j, w, 0.65)
  }
  for (let j = 0; j < 16000; j++) {
    c.fillStyle = 'rgba(67,43,21,' + (0.049 + 0.04 * sin(667 * j)) + ')'
    c.fillRect(256 + 256 * cos(904 * j), 128 + 128 * sin(161 * j), 1 + (j % 5), 0.8)
  }
})
const cloth = (color, dyed = false) =>
  new T.MeshLambertMaterial({ color, map: weave, side: T.DoubleSide, vertexColors: dyed })
// The skeleton starts in a relaxed A-line bind pose, with the limbs straight down.
// Each slice controls the garment pattern, overlap, shading and bone blend.
function tailor(g) {
  let bones = [],
    pieces = []
  function bone(parent, name, x = 0, y = 0, z = 0) {
    let b = new T.Bone()
    b.position.set(x, y, z)
    b.name = name
    bones.push(b)
    parent.add(b)
    return b
  }
  function form(material, rows, lower, upper = lower, fold = 0, n = 48, style = null) {
    let pos = [],
      uv = [],
      col = [],
      idx = [],
      wgt = [],
      faces = []
    rows.forEach(([y, rx, rz, x = 0, z = 0, t = 0, ao = 1, cut = 0], i) => {
      for (let j = 0; j <= n; j++) {
        let u = j / n,
          a = cut + u * (TAU - 2 * cut),
          f = i / (rows.length - 1)
        let r =
          1 +
          fold *
            (0.048 * sin(a * 9 + 2 * f + z * 31) +
              0.019 * sin(a * 16 - f * 5 + x * 17) +
              0.013 * cos(a * 22 + f * 12))
        let v = V(x + rx * r * sin(a), y + 0.006 * fold * sin(5 * a + f * 4), z + rz * r * cos(a))
        if (style) style(v, a, i, f)
        let shade = ao * (1 + (r - 1) * 2.9)
        pos.push(...v.toArray())
        uv.push(u, f)
        col.push(shade, shade, shade)
        idx.push(bones.indexOf(lower), bones.indexOf(upper), 0, 0)
        wgt.push(1 - t, t, 0, 0)
        let b = i * (n + 1) + j
        if (i && j < n) faces.push(b - n - 1, b - n, b, b - n, b + 1, b)
      }
    })
    let geometry = new T.BufferGeometry()
    for (let [name, arr, k] of [
      ['position', pos, 3],
      ['uv', uv, 2],
      ['color', col, 3],
      ['skinWeight', wgt, 4],
    ])
      geometry.setAttribute(name, new T.Float32BufferAttribute(arr, k))
    geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(idx, 4))
    geometry.setIndex(faces)
    geometry.computeVertexNormals()
    let mesh = new T.SkinnedMesh(geometry, material)
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    g.add(mesh)
    pieces.push(mesh)
  }
  function bind() {
    g.updateMatrixWorld(true)
    const rig = new T.Skeleton(bones)
    pieces.forEach((m) => m.bind(rig))
    return rig
  }
  return { bone, form, bind }
}
// A folded ribbon between two curved seams.
function ribbonPanel(p, material, edges, camber = 0.004, n = 6) {
  let points = [],
    uv = [],
    faces = []
  edges.forEach(([l, r], i) => {
    for (let j = 0; j <= n; j++) {
      let f = j / n,
        b = i * (n + 1) + j,
        v = V(...l).lerp(V(...r), f)
      v.z += sin(pi * f) * camber
      points.push(...v.toArray())
      uv.push(f, 1 - i / (edges.length - 1))
      if (i && j < n) faces.push(b - n - 1, b, b - n, b - n, b, b + 1)
    }
  })
  return surface(p, material, points, uv, faces)
}
function hand(p, d, skin, grip) {
  const h = group(p)
  lathe(
    h,
    skin,
    [
      [-0.093, 0.012, 0.022, 0, 0.003],
      [-0.079, 0.02, 0.04, 0, 0.004],
      [-0.053, 0.023, 0.041],
      [-0.02, 0.025, 0.033],
      [0.008, 0.026, 0.032],
      [0.025, 0.024, 0.027],
    ],
    20,
  )
  for (let i = 0; i < 4; i++) {
    let z = 0.031 - i * 0.0195,
      l = [0.073, 0.083, 0.078, 0.064][i],
      x = -0.008 * d
    let pts = [
      [0, -0.068, z],
      [0, -0.084, z],
      [x, -0.084 - l * 0.39, z],
      [x * 3, -0.084 - l * 0.75, z],
      [x * 4, -0.084 - l * 0.88, z],
    ]
    if (grip)
      pts = [
        [0, -0.067, z],
        [x * 0.7, -0.089, z],
        [x * 4, -0.107, z],
        [x * 6.6, -0.093, z],
        [x * 7.2, -0.076, z],
      ]
    strand(h, skin, pts, [0.0108, 0.0102, 0.0093, 0.0087, 0.005], 0.94, [0, 0, 1], 9, 7)
  }
  strand(
    h,
    skin,
    [
      [0, -0.022, 0.016],
      [-d * 0.014, -0.044, 0.034],
      [-d * 0.034, -0.065, grip ? 0.035 : 0.046],
      [-d * 0.048, -0.083, grip ? 0.019 : 0.04],
    ],
    [0.018, 0.018, 0.014, 0.006],
    0.97,
  )
  pack(h)
}
function feet(p, d, skin) {
  lathe(
    p,
    skin,
    [
      [-0.093, 0.041, 0.087, 0, 0.044],
      [-0.086, 0.049, 0.106, 0, 0.048],
      [-0.068, 0.051, 0.112, 0, 0.05],
      [-0.051, 0.05, 0.099, 0, 0.04],
      [-0.034, 0.042, 0.077, 0, 0.018],
      [-0.002, 0.036, 0.043],
      [0.025, 0.034, 0.039],
      [0.074, 0.033, 0.038],
    ],
    20,
  )
  for (let i = 0; i < 5; i++)
    ball(
      p,
      skin,
      d * (-0.036 + 0.019 * i),
      -0.072,
      0.16 - 0.002 * i * i,
      0.025 - i * 0.0016,
      0.039 - i * 0.002,
      0.06 - 0.003 * i,
      -d * 0.14,
    )
  pack(p)
}
function trousers(form, d, knee, hip, legwear) {
  let x = d * 0.1
  form(
    legwear,
    [
      [0.319, 0.057, 0.061, x, 0, 0, 0.41],
      [0.324, 0.067, 0.069, x, 0, 0, 0.81],
      [0.342, 0.069, 0.073, x, 0, 0, 0.95],
      [0.36, 0.067, 0.072, x, 0, 0, 0.54],
      [0.375, 0.081, 0.088, x, 0, 0, 0.55],
      [0.391, 0.095, 0.099, x, -0.004, 0, 1],
      [0.405, 0.1, 0.105, x, 0, 0, 0.83],
      [0.439, 0.091, 0.099, x, 0, 0.06, 0.64],
      [0.452, 0.099, 0.11, x, 0, 0.15, 0.96],
      [0.476, 0.097, 0.108, x, 0.005, 0.29, 0.86],
      [0.508, 0.094, 0.104, x, 0.011, 0.45, 0.75],
      [0.532, 0.092, 0.11, x, 0.007, 0.6, 0.95],
      [0.555, 0.088, 0.109, x, 0.002, 0.83, 0.73],
      [0.614, 0.095, 0.113, x, 0, 0.98, 1],
      [0.7, 0.102, 0.12, x, 0, 1, 1],
      [0.765, 0.106, 0.133, x, -0.005, 1, 0.85],
      [0.828, 0.106, 0.124, x * 0.94, -0.005, 1, 0.81],
      [0.857, 0.085, 0.096, x * 0.9, 0, 1, 0.7],
      [0.913, 0.063, 0.078, x * 0.86, 0, 1, 0.36],
      [1.037, 0.061, 0.075, x * 0.84, 0, 1, 0.32],
    ],
    knee,
    hip,
    0.98,
    44,
    (v, a, i) => {
      v.y += 0.013 * sin(2 * a + d + i * 0.91) * sin((pi * i) / 19)
    },
  )
}
function actor(look) {
  const g = group(scene),
    { bone, form, bind } = tailor(g),
    body = bone(g, 'pelvis'),
    chest = bone(body, 'spine', 0, 1.108, 0),
    head = bone(chest, 'head', 0, 0.621, 0.031)
  const joints = [],
    tails = []
  const skin = new T.MeshLambertMaterial({
    color: new T.Color('#db945e').multiply(new T.Color(look.skin || '#ffffff')),
  })
  const coat = cloth(look.coat || '#f5ebce', true),
    cuff = cloth('#ebdab6'),
    lapel = cloth('#fff3d5'),
    legwear = cloth('#303758', true),
    ribbon = cloth(look.sash || '#167f86')
  const shadow = shape(
    g,
    'plane',
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: shade }),
    0,
    0.019,
    0,
    0.83,
    0.48,
  )
  shadow.rotation.x = -pi / 2
  sculpt(head, look.skin || '#fffaf7')
  for (let d of [-1, 1]) {
    ball(head, skin, 0.106 * d, -0.024, 0.001, 0.047, 0.08, 0.04, d * -0.29)
    ball(head, '#b56845', 0.115 * d, -0.024, 0.014, 0.019, 0.043, 0.018, d * -0.21)
    if (d < 0) {
      ring(head, trim, 0.117 * d, -0.068, 0.015, 0.031).rotation.y = 0.75
      ball(head, trim, 0.117 * d, -0.054, 0.018, 0.011, 0.011, 0.011)
    }
  }
  waves(head, look.hair || '#472e28')
  head.scale.setScalar(0.971)
  pack(head)
  // Collarbone and throat
  const top = group(chest, 0, -1.108, 0)
  const throat = skin.clone()
  throat.vertexColors = true
  const neck = lathe(
    top,
    throat,
    [
      [1.276, 0.119, 0.096, 0, 0.015],
      [1.347, 0.171, 0.117, 0, 0.006],
      [1.428, 0.187, 0.124, 0, 0.001],
      [1.472, 0.184, 0.118],
      [1.514, 0.161, 0.099],
      [1.54, 0.105, 0.077],
      [1.557, 0.071, 0.066],
      [1.601, 0.065, 0.06, 0, 0.002],
      [1.653, 0.07, 0.069, 0, 0.011],
      [1.69, 0.073, 0.06, 0, 0.009],
    ],
    36,
  )
  const neckColor = []
  for (let k = 0; k < neck.geometry.attributes.position.count; k++) {
    const y = neck.geometry.attributes.position.getY(k),
      darken = T.MathUtils.smoothstep(y, 1.52, 1.626)
    neckColor.push(1 - 0.37 * darken, 1 - 0.55 * darken, 1 - 0.54 * darken)
  }
  neck.geometry.setAttribute('color', new T.Float32BufferAttribute(neckColor, 3))
  // Shirt skirt, open front and gathered waist
  form(
    coat,
    [
      [0.87, 0.236, 0.181, 0, -0.003, 0, 0.82],
      [0.889, 0.234, 0.179, 0, -0.003, 0, 1],
      [0.961, 0.218, 0.153, 0, 0, 0, 0.92],
      [1, 0.184, 0.126, 0, 0, 0, 0.68],
      [1.026, 0.168, 0.109, 0, 0, 0.08, 0.4],
      [1.104, 0.157, 0.105, 0, 0, 0.5, 0.45],
      [1.124, 0.164, 0.112, 0, 0, 0.63, 0.65],
      [1.15, 0.181, 0.129, 0, 0, 0.75, 0.99],
      [1.173, 0.171, 0.127, 0, 0, 0.8, 0.85],
      [1.233, 0.165, 0.128, 0, 0, 0.97, 0.9],
      [1.3, 0.183, 0.133, 0, 0, 1, 1],
      [1.334, 0.192, 0.139, 0, 0, 1, 0.9, 0.004],
      [1.381, 0.199, 0.147, 0, 0, 1, 0.96, 0.111],
      [1.43, 0.204, 0.148, 0, 0, 1, 0.97, 0.203],
      [1.479, 0.209, 0.132, 0, 0, 1, 1, 0.33],
      [1.509, 0.209, 0.114, 0, 0, 1, 1, 0.386],
      [1.536, 0.176, 0.095, 0, 0, 1, 0.84, 0.55],
      [1.55, 0.111, 0.08, 0, 0, 1, 0.86, 0.87],
      [1.559, 0.073, 0.062, 0, 0, 1, 0.84, 1.16],
    ],
    body,
    chest,
    0.78,
    68,
    (v, a, i, f) => {
      if (i < 4) v.y += 0.016 * sin(3 * a + 0.6) + 0.011 * cos(6 * a) * cos(f * 6)
      if (i > 10) v.z += 0.005 * cos(a * 3 + i * 0.31)
    },
  )
  for (let d of [-1, 1]) {
    const mirror = (pts) => pts.map(([x, y, z]) => [d * x, y, z])
    let edge = mirror([
      [0, 1.333, 0.144],
      [0.019, 1.385, 0.157],
      [0.043, 1.431, 0.151],
      [0.069, 1.477, 0.131],
      [0.084, 1.525, 0.102],
      [0.074, 1.558, 0.037],
    ])
    let outer = mirror([
      [0.012, 1.331, 0.147],
      [0.035, 1.386, 0.158],
      [0.061, 1.432, 0.15],
      [0.092, 1.478, 0.126],
      [0.113, 1.525, 0.082],
      [0.089, 1.558, 0.021],
    ])
    ribbonPanel(
      top,
      lapel,
      edge.map((p, i) => [p, outer[i]]),
    )
    piping(top, '#cfad78', edge, 0.002)
    let flap = mirror([
      [0.064, 1.57, -0.046],
      [0.073, 1.571, 0.006],
      [0.075, 1.549, 0.057],
      [0.064, 1.506, 0.119],
      [0.067, 1.485, 0.135],
      [0.126, 1.432, 0.128],
    ])
    let points = mirror([
      [0.101, 1.535, -0.058],
      [0.113, 1.538, 0.002],
      [0.125, 1.513, 0.065],
      [0.136, 1.482, 0.098],
      [0.132, 1.46, 0.118],
      [0.126, 1.432, 0.128],
    ])
    ribbonPanel(
      top,
      lapel,
      flap.map((p, i) => [p, points[i]]),
      0.009,
    )
    piping(top, cuff, points, 0.0025)
    piping(
      top,
      '#5a3422',
      mirror([
        [0.054, 1.545, -0.041],
        [0.072, 1.567, 0.004],
        [0.054, 1.526, 0.086],
        [0.036, 1.48, 0.122],
        [0.023, 1.452, 0.135],
        [0, 1.423, 0.134],
      ]),
      0.0028,
    )
    for (let i = 1; i <= 3; i++)
      ball(
        top,
        i === 3 ? trim : '#bd482a',
        d * 0.0048 * i,
        1.423 + 0.0063 * i,
        0.136,
        0.011,
        0.013,
        0.011,
      )
  }
  ball(top, trim, 0, 1.417, 0.135, 0.014, 0.018, 0.011)
  for (let i = 0; i < 3; i++)
    ball(top, '#855339', -0.007, 1.315 - i * 0.058, 0.145 - 0.006 * i, 0.014, 0.014, 0.008)
  for (let d of [-1, 1]) {
    let x = 0.205 * d,
      hip = bone(body, 'hip' + d, 0.1 * d, 0.954, 0),
      knee = bone(hip, 'knee' + d, 0, -0.442, 0),
      foot = bone(knee, 'ankle' + d, 0, -0.418, 0)
    trousers(form, d, knee, hip, legwear)
    lathe(
      knee,
      skin,
      [
        [-0.424, 0.035, 0.04],
        [-0.377, 0.033, 0.038],
        [-0.319, 0.035, 0.041],
        [-0.243, 0.044, 0.051, 0, -0.009],
        [-0.185, 0.055, 0.066, 0, -0.01],
        [-0.127, 0.057, 0.066],
      ],
      24,
    )
    lathe(
      knee,
      '#22243d',
      [
        [-0.192, 0.061, 0.066],
        [-0.185, 0.069, 0.073],
        [-0.164, 0.068, 0.074],
        [-0.151, 0.066, 0.068],
      ],
      28,
    )
    lathe(
      knee,
      '#787591',
      [
        [-0.18, 0.069, 0.074],
        [-0.176, 0.069, 0.074],
      ],
      28,
    )
    feet(foot, d, skin)
    const arm = bone(chest, 'shoulder' + d, x, 0.374, 0),
      elbow = bone(arm, 'elbow' + d, 0, -0.32, 0),
      palm = bone(elbow, 'wrist' + d, 0, -0.275, 0)
    form(
      coat,
      [
        [1.223, 0.062, 0.064, x, 0, 1, 0.57],
        [1.234, 0.068, 0.071, x, 0, 1, 0.86],
        [1.251, 0.071, 0.076, x, 0, 1, 0.78],
        [1.265, 0.076, 0.08, x, 0, 1, 1],
        [1.289, 0.076, 0.084, x, 0, 1, 0.78],
        [1.315, 0.085, 0.093, x, 0, 1, 1],
        [1.352, 0.084, 0.093, x, 0, 0.97, 1],
        [1.411, 0.083, 0.101, x, 0, 0.91, 0.95],
        [1.454, 0.087, 0.104, x * 0.973, 0, 0.79, 0.98],
        [1.486, 0.084, 0.1, x * 0.934, 0, 0.68, 1],
        [1.511, 0.079, 0.089, x * 0.9, 0, 0.46, 1],
        [1.532, 0.064, 0.07, x * 0.856, 0, 0.29, 1],
        [1.541, 0.032, 0.044, x * 0.819, 0, 0.18, 1],
        [1.544, 0.006, 0.007, x * 0.816, 0, 0.05, 0.92],
      ],
      chest,
      arm,
      0.83,
      36,
    )
    const roll = group(arm, 0, 0.051)
    lathe(
      roll,
      cuff,
      [
        [-0.343, 0.056, 0.059],
        [-0.341, 0.071, 0.075],
        [-0.333, 0.078, 0.082],
        [-0.313, 0.08, 0.083],
        [-0.306, 0.076, 0.079],
        [-0.298, 0.088, 0.092],
        [-0.266, 0.089, 0.096],
        [-0.258, 0.073, 0.08],
      ],
      36,
    )
    lathe(
      roll,
      lapel,
      [
        [-0.297, 0.089, 0.094],
        [-0.289, 0.089, 0.094],
        [-0.283, 0.088, 0.093],
      ],
      32,
    )
    ball(arm, skin, 0, -0.294, 0, 0.107, 0.144, 0.11)
    form(
      skin,
      [
        [0.843, 0.024, 0.028, x, 0, 0],
        [0.894, 0.025, 0.03, x, 0, 0],
        [0.94, 0.028, 0.032, x, 0, 0],
        [1.014, 0.039, 0.042, x, 0, 0],
        [1.068, 0.046, 0.048, x, 0, 0.02],
        [1.105, 0.046, 0.05, x, 0, 0.13],
        [1.139, 0.046, 0.047, x, 0, 0.41],
        [1.164, 0.052, 0.053, x, 0, 0.56],
        [1.193, 0.054, 0.056, x, 0, 0.82],
        [1.305, 0.062, 0.063, x, 0, 1],
      ],
      elbow,
      arm,
      0,
      24,
    )
    if (d > 0) {
      for (let i = 0; i < 3; i++)
        lathe(
          elbow,
          [hide, trim, '#157d81'][i],
          [
            [-0.268 + i * 0.017, 0.03 + i * 0.001, 0.035 + i * 0.001],
            [-0.254 + i * 0.017, 0.03 + i * 0.001, 0.036 + i * 0.001],
          ],
          24,
        )
    }
    lathe(
      elbow,
      hide,
      [
        [-0.28, 0.026, 0.031],
        [-0.272, 0.029, 0.034],
        [-0.242, 0.03, 0.034],
      ],
      24,
    )
    hand(palm, d, skin, d > 0)
    joints.push({ d, hip, knee, foot, arm, elbow, palm })
  }
  const bag = accessories(body, top, ribbon, tails)
  const rig = bind()
  // Warm grazing light separates the silhouette from the sky in the island shader.
  const lit = new Set()
  g.traverse((o) => {
    if (!o.isMesh || o.material.isMeshBasicMaterial || lit.has(o.material)) return
    lit.add(o.material)
    let m = o.material
    if (m !== skin && m.map !== faceArt && m.map !== fiber && m.map !== weave) return
    const strength = m.map === fiber ? 0.104 : m.map === weave ? 0.048 : 0.083
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       float rim = pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.), 2.65);
       outgoingLight += vec3(1.,.68,.395)*rim*${strength.toFixed(3)}*smoothstep(-.58,.74,normal.y-normal.x*.5);
       #include <opaque_fragment>`,
      )
    }
    m.customProgramCacheKey = () => String(strength)
  })
  g.traverse((m) => (m.castShadow = false))
  return { g, body, chest, head, joints, tails, coat, ribbon, bag, rig, step: 0, pace: 0 }
}
function accessories(body, top, silk, tails) {
  const waist = group(body, 0, 1.057, 0),
    shadeSilk = cloth('#115963'),
    glint = cloth('#49a1a0')
  waist.rotation.z = -0.087
  lathe(
    waist,
    silk,
    [
      [-0.08, 0.199, 0.144],
      [-0.066, 0.207, 0.153],
      [-0.04, 0.2, 0.149],
      [-0.011, 0.192, 0.138],
      [0.037, 0.187, 0.137],
      [0.056, 0.194, 0.144],
      [0.068, 0.185, 0.137],
    ],
    48,
  )
  for (let i = 0; i < 5; i++) {
    let pts = []
    for (let j = 0; j <= 48; j++) {
      let a = (j * pi) / 24
      pts.push([
        (0.209 - i * 0.0036) * sin(a),
        -0.05 + i * 0.023 + 0.013 * cos(2 * a + i * 0.67),
        (0.154 - i * 0.0031) * cos(a),
      ])
    }
    piping(
      waist,
      [shadeSilk, glint, silk, shadeSilk, silk][i],
      pts,
      [0.005, 0.004, 0.009, 0.004, 0.008][i],
    )
  }
  const knot = group(waist, 0.169, 0.002, 0.085)
  for (let i = 0; i < 2; i++) {
    let tie = group(knot),
      d = i ? -1 : 1
    let path = [
      [0, 0, 0.014],
      [0.019 * d, -0.073, 0.044],
      [0.036 * d, -0.163, 0.058],
      [0.065 * d, -0.246, 0.063],
      [0.077 * d, -0.32 - 0.09 * i, 0.054],
      [0.121 * d, -0.374 - 0.12 * i, 0.051],
    ]
    let points = path.map(([x, y, z], j) => [
      [x - 0.045, y, z],
      [x + 0.044, y + 0.024 * sin(j), z - 0.023],
    ])
    ribbonPanel(tie, i ? silk : shadeSilk, points, 0.013)
    for (let t of [0, 0.064, 0.31]) {
      let row = []
      for (let j = 0; j <= 12; j++) {
        let u = j / 12
        let pt = V(...points[5][0]).lerp(V(...points[5][1]), u)
        pt.lerp(V(...points[4][0]).lerp(V(...points[4][1]), u), t)
        pt.z += 0.014 * sin(pi * u) + 0.002
        if (t > 0.2) pt.y += 0.006 * sin(4 * pi * u)
        row.push(pt.toArray())
      }
      piping(tie, cord, row, t > 0.2 ? 0.002 : 0.0017)
    }
    for (let j = 0; j <= 8; j++) {
      let u = j / 8,
        pt = V(...points[5][0]).lerp(V(...points[5][1]), u)
      pt.z += 0.014 * sin(pi * u)
      let end = pt.clone().add(V(0.008 * d, -0.013 - 0.006 * sin(j), 0.003))
      beam(tie, cord, pt.toArray(), end.toArray(), 0.002, 0.0015, 5)
    }
    let fold = points.map(([a, b]) =>
      V(...a)
        .lerp(V(...b), 0.17)
        .add(V(0, 0, 0.006))
        .toArray(),
    )
    piping(tie, glint, fold, 0.002)
    tails.push(tie)
  }
  ball(knot, silk, 0, 0, 0.021, 0.107, 0.104, 0.099)
  ball(knot, glint, -0.006, 0.008, 0.036, 0.061, 0.111, 0.089, 0.31)
  for (let i = 0; i < 3; i++) {
    let pts = [
      [-0.049, 0.028 - i * 0.012, 0.03],
      [-0.019, 0.02 - i * 0.012, 0.073],
      [0.012, 0.007 - i * 0.012, 0.072],
      [0.042, -0.01 - i * 0.01, 0.041],
    ]
    piping(knot, i == 0 ? glint : silk, pts, 0.006)
  }
  let leather = cloth('#77412b'),
    edge = cloth('#45241a'),
    stitch = '#cc9359'
  const strap = [
    [-0.226, 1.023, 0.095],
    [-0.16, 1.125, 0.111],
    [-0.098, 1.19, 0.128],
    [-0.035, 1.267, 0.147],
    [0.03, 1.349, 0.158],
    [0.082, 1.411, 0.161],
    [0.14, 1.48, 0.128],
    [0.152, 1.513, 0.099],
    [0.161, 1.541, 0.063],
    [0.154, 1.555, 0.001],
    [0.14, 1.547, -0.053],
    [0.127, 1.529, -0.09],
    [0.076, 1.457, -0.143],
    [0.016, 1.352, -0.159],
    [-0.055, 1.233, -0.144],
    [-0.146, 1.119, -0.113],
    [-0.221, 1.03, -0.107],
  ]
  const seams = strap.map(([x, y, z], i) => {
    let dx = 0.018,
      dy = i < 7 ? -0.014 : i >= 12 ? -0.012 : 0
    return [
      [x - dx, y - dy, z],
      [x + dx, y + dy, z],
    ]
  })
  ribbonPanel(top, leather, seams)
  for (let i of [0, 1])
    piping(
      top,
      edge,
      seams.map((v) => v[i]),
      0.003,
    )
  for (let t of [0.115, 0.885])
    piping(
      top,
      stitch,
      seams.map(([a, b]) =>
        V(...a)
          .lerp(V(...b), t)
          .toArray(),
      ),
      0.0009,
    )
  for (let i of [1, 4]) {
    let [x, y, z] = strap[i]
    let buckle = group(top, x, y, z + 0.007)
    buckle.rotation.z = -0.67
    for (let d of [-1, 1]) {
      box(buckle, trim, 0, 0.019 * d, 0, 0.05, 0.005, 0.006)
      box(buckle, trim, 0.022 * d, 0, 0, 0.005, 0.042, 0.006)
    }
    box(buckle, trim, 0, 0, 0.002, 0.004, 0.03, 0.004)
  }
  let bag = group(body, -0.237, 1.057, -0.026)
  bag.rotation.y = -1.03
  const pouch = group(bag)
  // Soft rectangular gusset
  function pouchPart(m, rows) {
    let geo = lathe(pouch, m, rows, 40).geometry
    const a = geo.attributes.position
    for (let i = 0; i < a.count; i++) {
      let [y, rx, rz, , z = 0] = rows[Math.floor(i / 41)]
      const rounded = (v) => Math.sign(v) * abs(v) ** 0.43
      a.setX(i, rx * rounded(a.getX(i) / rx))
      a.setZ(i, z + rz * rounded((a.getZ(i) - z) / rz))
    }
    geo.computeVertexNormals()
  }
  pouchPart(leather, [
    [-0.229, 0.096, 0.038],
    [-0.218, 0.128, 0.047],
    [-0.198, 0.138, 0.052],
    [-0.071, 0.141, 0.049],
    [-0.029, 0.133, 0.041],
    [-0.022, 0.111, 0.031],
  ])
  pouchPart(edge, [
    [-0.155, 0.077, 0.03, 0, 0.035],
    [-0.144, 0.119, 0.032, 0, 0.036],
    [-0.122, 0.132, 0.036, 0, 0.034],
    [-0.024, 0.132, 0.041, 0, 0.02],
    [-0.008, 0.123, 0.049],
  ])
  pouchPart(cloth('#a25932'), [
    [-0.139, 0.082, 0.027, 0, 0.043],
    [-0.131, 0.114, 0.03, 0, 0.043],
    [-0.106, 0.131, 0.035, 0, 0.04],
    [-0.024, 0.135, 0.047, 0, 0.022],
    [-0.002, 0.117, 0.046],
    [0.002, 0.101, 0.024],
  ])
  piping(
    pouch,
    stitch,
    [
      [-0.119, -0.048, 0.069],
      [-0.112, -0.111, 0.07],
      [-0.067, -0.129, 0.072],
      [0.067, -0.129, 0.072],
      [0.112, -0.111, 0.07],
      [0.119, -0.048, 0.069],
    ],
    0.002,
  )
  box(pouch, leather, 0, -0.121, 0.079, 0.038, 0.145, 0.011)
  for (let d of [-1, 1]) {
    box(pouch, trim, 0.024 * d, -0.136, 0.087, 0.007, 0.045, 0.007)
    box(pouch, trim, 0, -0.136 + d * 0.02, 0.087, 0.052, 0.006, 0.007)
    ball(pouch, trim, 0, -0.137 + d * 0.034, 0.087, 0.013, 0.013, 0.008)
  }
  pack(top)
  pack(pouch)
  return bag
}
const resident = actor(wardrobe),
  visitor = actor({ hair: '#4e312c', coat: '#268469', sash: '#c46b34' })
target(resident.g, 'Inhabitant')
function move(a, p, t, dt) {
  p.y = inside ? 0.115 : height(p.x, p.z) + (abs(p.x - pathX(p.z)) < 1 ? 0.058 : 0.008)
  const delta = p.clone().sub(a.g.position)
  delta.y = 0
  const distance = delta.length()
  a.pace = T.MathUtils.damp(a.pace, distance > 0.0001 ? 1 : 0, 12, dt)
  if (distance > 0.0001) {
    let angle = Math.atan2(delta.x, delta.z) - a.g.rotation.y
    a.g.rotation.y += Math.atan2(sin(angle), cos(angle)) * (1 - Math.exp(-dt * 14))
  }
  if (a.g.position.lengthSq() === 0) {
    a.g.rotation.y = -0.19
    a.pace = 0
  }
  a.g.position.copy(p)
  a.step += min(distance, 0.2) * 5.6
  const walk = a.pace,
    breath = sin(t * 2.1),
    s = sin(a.step) * walk
  a.body.position.set(0.017 * (1 - walk) + 0.021 * s, -0.004 - 0.045 * walk * sin(a.step) ** 2, 0)
  a.chest.position.y = 1.108 + 0.0042 * breath
  a.head.rotation.y = 0.148 * sin(t * 0.986) + 0.074 * cos(0.33 * t)
  a.head.rotation.z = -0.026 + 0.031 * cos(t * 1.65)
  a.chest.rotation.y = 0.114 * s + 0.028 * sin(t * 1.56)
  a.chest.rotation.z = 0.032 * (1 - walk) + 0.018 * s
  for (let { d, hip, knee, foot, arm, elbow, palm } of a.joints) {
    let swing = s * d,
      lift = max(0, -cos(a.step) * d) * walk
    hip.rotation.x =
      (0.282 * Math.asin(Math.max(-1, Math.min(1, sin(a.step) * d))) * 0.63662 +
        0.051 * sin(a.step) * d) *
        walk -
      lift * 0.33 -
      0.038 +
      (1 - walk) * 0.093 * d
    hip.rotation.z = (d < 0 ? -0.101 : 0.038) * (1 - walk) + 0.036 * d * walk
    knee.rotation.x = lift * 0.72 + 0.055
    foot.rotation.x = -swing * 0.28 - lift * 0.08 - 0.017 - (1 - walk) * 0.093 * d
    foot.rotation.y = d * 0.14
    arm.rotation.order = 'ZXY'
    if (d < 0) {
      arm.rotation.set(
        -swing * 0.34 + 0.02 * breath + 0.052,
        0,
        -0.268 - 0.048 * walk - 0.022 * breath,
      )
      elbow.rotation.x = -0.246 - 0.136 * walk + 0.047 * sin(t * 2)
      palm.rotation.set(0.08, -0.16, 0.098)
    } else {
      arm.rotation.set(-0.173 + 0.007 * breath + 0.012 * swing, 0, 0.28)
      const vec = V(-0.173, 0.175, 0.134).normalize()
      elbow.quaternion
        .copy(arm.quaternion)
        .invert()
        .multiply(new T.Quaternion().setFromUnitVectors(V(0, -1, 0), vec))
      let wy = V(0.408, -0.889, 0.193).normalize(),
        wz = V(0.3, 0.04, 1).cross(wy).normalize(),
        wx = wy.clone().cross(wz)
      palm.quaternion
        .copy(elbow.quaternion)
        .invert()
        .multiply(arm.quaternion.clone().invert())
        .multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(wx, wy, wz)))
    }
  }
  a.bag.rotation.x = 0.03 + 0.034 * breath + 0.123 * walk
  a.bag.rotation.z = 0.08 + 0.116 * s
  a.tails.forEach((m, i) => {
    m.rotation.x = -0.219 - 0.11 * sin(t * 2.81 + i) - 0.535 * max(-s, 0)
    m.rotation.z = 0.037 * cos(t * 2 + i) + 0.1 * walk
  })
}
