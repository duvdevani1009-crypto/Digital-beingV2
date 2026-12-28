// A temporary, articulated costume model. Local +Z is forward.
const skin = '#ffd1ac',
  brass = '#ffc860',
  leather = '#5b3042',
  ink = '#23182f',
  cream = '#ffefd5'
const paintedFace = new T.MeshLambertMaterial({
  map: painted(768, 384, (c, w, h) => {
    let wash = c.createLinearGradient(0, 0, 0, h)
    wash.addColorStop(0, '#c46962')
    wash.addColorStop(0.43, skin)
    wash.addColorStop(0.85, '#ffc39f')
    wash.addColorStop(1, '#d7866f')
    c.fillStyle = wash
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, 190)
    function ellipse(x, y, rx, ry, color) {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, TAU)
      c.fill()
    }
    function line(color, width, start, ...curve) {
      c.strokeStyle = color
      c.lineWidth = width
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(...start)
      c.quadraticCurveTo(...curve)
      c.stroke()
    }
    for (let d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      ellipse(64, 51, 23, 9, '#fdad95')
      ellipse(46, 19, 26, 21, '#fffce9')
      ellipse(44, 18, 15, 22, '#1d193b')
      ellipse(44, 22, 12, 16, '#168591')
      ellipse(44, 16, 9, 14, '#17213d')
      ellipse(40, 8, 6, 6, '#ffffff')
      ellipse(49, 29, 3, 3, '#b1ffff')
      line(ink, 7, [19, 10], 35, -12, 74, 1)
      line(ink, 4, [68, 1], 78, -2, 80, -6)
      line(ink, 4, [19, -20], 55, -40, 76, -26)
      c.restore()
    }
    line('#c36e5e', 3, [0, 47], -6, 53, 1, 54)
    line('#9e4c4d', 3, [-14, 76], 1, 81, 15, 73)
  }),
})
// Painted braid, pleats and embroidery repeat around the coat.
const silk = painted(256, 256, (ctx, w, h) => {
  for (let i = 0; i < w; i++) {
    let v = Math.round(212 + 21 * cos((i * pi) / 32) + 18 * sin((i * pi) / 16))
    ctx.fillStyle = 'rgb(' + v + ',' + v + ',255)'
    ctx.fillRect(i, 0, 1, h)
  }
  for (let j = 0; j < 3; j++) {
    ctx.strokeStyle = '#c5caff'
    ctx.lineWidth = j === 0 ? 4 : 1.5
    ctx.beginPath()
    for (let i = 0; i <= 256; i++) ctx.lineTo(i, 233 + j * 7 - 10 * cos((i * pi) / 32))
    ctx.stroke()
  }
})
const brocade = painted(128, 256, (ctx, w, h) => {
  ctx.fillStyle = '#e9eaff'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#d9dcf6' : '#f3f1ff'
    ctx.fillRect(i * 10, 0, 2, 256)
  }
})
const shade = painted(128, 128, (ctx) => {
  let g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64)
  g.addColorStop(0, '#241c36ca')
  g.addColorStop(0.55, '#2b163884')
  g.addColorStop(1, '#2b163800')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
})
function actor(color) {
  materials[color] = new T.MeshPhongMaterial({ color, map: silk, shininess: 12, specular: 0x1c1c31 })
  materials[leather] ??= new T.MeshPhongMaterial({
    color: leather,
    map: brocade,
    specular: 0x302322,
    shininess: 18,
  })
  materials[brass] ??= new T.MeshPhongMaterial({ color: brass, specular: 0xffde82, shininess: 18 })

  let g = group(scene),
    body = group(g),
    chest = group(body, 0, 1.04, 0),
    head = group(chest, 0, 0.68, 0.012)
  let hair = color === '#3443a5' ? '#4d2440' : '#96512c',
    shine = color === '#3443a5' ? '#904448' : '#d68c41'
  const joints = [],
    tails = []
  const shadow = shape(
    g,
    'plane',
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: shade }),
    0,
    0.026,
    0,
    1.32,
    0.79,
    1,
  )
  shadow.rotation.x = -pi / 2
  for (let j = 0; j < 10; j++) {
    let q = group(head)
    q.rotation.y = pi + 0.33 * (j - 5)
    lathe(
      q,
      j % 2 ? hair : shine,
      [
        [-0.14, 0.005, 0.003, 0.009, 0.245],
        [-0.062, 0.059, 0.033, 0.03, 0.212],
        [0.095, 0.069, 0.051, 0.01, 0.218],
        [0.232, 0.042, 0.042, 0, 0.125],
        [0.296, 0.016, 0.016, 0, 0.05],
      ],
      7,
    )
  }
  // Tapered jaw and painted eyes on a wraparound UV strip.
  lathe(
    head,
    paintedFace,
    [
      [-0.213, 0.008, 0.024, 0, 0.102],
      [-0.185, 0.098, 0.105, 0, 0.055],
      [-0.133, 0.157, 0.14, 0, 0.037],
      [-0.065, 0.184, 0.177, 0, 0.02],
      [0.01, 0.196, 0.193, 0, 0.006],
      [0.084, 0.192, 0.195],
      [0.151, 0.165, 0.161],
      [0.194, 0.11, 0.11],
      [0.22, 0.005],
    ],
    32,
  )
  ball(head, hair, 0, 0.084, -0.056, 0.482, 0.465, 0.47)
  for (let j = 0; j < 18; j++) {
    let a = (j * TAU) / 18,
      q = group(head)
    q.rotation.y = a
    let front = cos(a) > 0.45,
      len = front ? 0.135 + 0.085 * sin(j * 7) : 0.46 + 0.056 * cos(j * 3)
    let lock = group(q, 0, 0.255, 0)
    lock.rotation.z = 0.25 * sin(j * 3 + 0.2)
    lathe(
      lock,
      j % 3 ? hair : shine,
      [
        [-len, 0.003, 0.003, 0.041, front ? 0.239 : 0.291],
        [-len * 0.68, 0.058, 0.035, 0.015, 0.208],
        [-len * 0.33, 0.065, 0.049, 0, 0.151],
        [0.027, 0.025, 0.02, 0, 0.036],
      ],
      7,
    )
  }
  for (let d of [-1, 1]) {
    ball(head, skin, d * 0.189, -0.054, -0.007, 0.064, 0.1, 0.05)
    shape(head, 'gem', brass, d * 0.205, -0.145, 0.01, 0.038, 0.13, 0.04)
    lathe(
      head,
      hair,
      [
        [-0.156, 0.005, 0.005, d * 0.174, 0.11],
        [0.01, 0.042, 0.054, d * 0.175, 0.119],
        [0.131, 0.066, 0.075, d * 0.143, 0.081],
      ],
      8,
    )
  }
  // Swept forelock and small gilt hair clasp.
  lathe(
    head,
    hair,
    [
      [-0.017, 0.004, 0.008, -0.021, 0.223],
      [0.089, 0.071, 0.051, 0.034, 0.194],
      [0.24, 0.098, 0.065, 0.07, 0.061],
      [0.3, 0.014, 0.01, 0.15, -0.04],
    ],
    9,
  )
  for (let j = 0; j < 2; j++)
    beam(head, brass, [-0.208, 0.074 + j * 0.034, 0.102], [-0.14, 0.101 + j * 0.034, 0.19], 0.009)
  pack(head)
  cyl(chest, skin, 0, 0.47, 0, 0.168, 0.19, 0.16)
  lathe(
    chest,
    color,
    [
      [-0.14, 0.196, 0.133],
      [0, 0.16, 0.104],
      [0.23, 0.211, 0.137],
      [0.36, 0.236, 0.113],
      [0.419, 0.091, 0.081],
    ],
    18,
  )
  for (let d of [-1, 1]) {
    beam(chest, brass, [0, 0.06, 0.121], [d * 0.16, 0.35, 0.095], 0.015)
    beam(chest, cream, [0, 0.06, 0.112], [d * 0.08, 0.38, 0.104], 0.04)
  }
  for (let i = 0; i < 4; i++) ball(chest, brass, 0, 0.11 + i * 0.076, 0.146, 0.031, 0.031, 0.022)
  lathe(chest, leather, [
    [-0.047, 0.185, 0.133],
    [0.04, 0.18, 0.128],
  ])
  box(chest, brass, 0, -0.006, 0.14, 0.105, 0.072, 0.026)
  box(chest, ink, 0, -0.006, 0.158, 0.068, 0.044, 0.02)
  for (let j = 0; j < 3; j++)
    ball(chest, '#c92e46', 0, 0.4 + j * 0.034, 0, 0.5 - j * 0.034, 0.102, 0.34).rotation.z =
      0.13 * sin(j * 2)
  shape(chest, 'gem', brass, 0, 0.369, 0.182, 0.121, 0.15, 0.042)
  shape(chest, 'gem', '!#84fff4', 0, 0.37, 0.208, 0.071, 0.11, 0.028)
  for (let d of [-1, 1]) {
    let hip = group(body, 0.104 * d, 0.953, 0),
      knee = group(hip, 0, -0.425, 0)
    lathe(hip, ink, [
      [-0.45, 0.08, 0.079],
      [-0.34, 0.084, 0.089],
      [-0.14, 0.108, 0.113],
      [0.045, 0.103, 0.093],
    ])
    lathe(hip, leather, [
      [-0.21, 0.103, 0.108],
      [-0.153, 0.11, 0.117],
    ])
    lathe(knee, leather, [
      [-0.445, 0.081, 0.091],
      [-0.35, 0.068, 0.076],
      [-0.11, 0.094, 0.101],
      [0.013, 0.09, 0.099],
    ])
    for (let j of [-0.334, -0.095, -0.044])
      cyl(knee, brass, 0, j, 0, j < -0.3 ? 0.164 : 0.2, 0.022, j < -0.3 ? 0.17 : 0.21)
    lathe(knee, ink, [
      [-0.523, 0.106, 0.19, 0, 0.067],
      [-0.47, 0.111, 0.194, 0, 0.066],
      [-0.42, 0.097, 0.168, 0, 0.061],
      [-0.372, 0.081, 0.088],
    ])
    ball(knee, leather, 0, -0.433, 0.124, 0.216, 0.133, 0.281)
    let arm = group(chest, d * 0.215, 0.323, 0),
      elbow = group(arm, 0, -0.294, 0)
    arm.rotation.z = d * 0.16
    lathe(arm, cream, [
      [-0.33, 0.06],
      [-0.24, 0.073],
      [-0.05, 0.091],
      [0.05, 0.067],
    ])
    lathe(arm, color, [
      [-0.178, 0.112],
      [-0.023, 0.128],
      [0.055, 0.09],
      [0.089, 0.024],
    ])
    shape(arm, 'gem', brass, 0.108 * d, -0.064, 0, 0.052, 0.146, 0.135)
    shape(arm, 'gem', '!#6ae6ef', 0.126 * d, -0.06, 0, 0.039, 0.082, 0.075)
    cyl(arm, brass, 0, -0.165, 0, 0.231, 0.034, 0.231)
    lathe(elbow, leather, [
      [-0.25, 0.048],
      [-0.19, 0.052],
      [-0.031, 0.079],
      [0.025, 0.068],
    ])
    cyl(elbow, brass, 0, -0.209, 0, 0.122, 0.031, 0.122)
    ball(elbow, skin, 0, -0.306, 0, 0.104, 0.147, 0.116)
    for (let n = 0; n < 4; n++)
      ball(elbow, skin, 0.009, -0.355 + 0.004 * n, -0.041 + n * 0.027, 0.063, 0.067, 0.029)
    ball(elbow, skin, -d * 0.041, -0.28, 0.049, 0.052, 0.077, 0.06)
    let flap = group(chest, d * 0.129, -0.049, -0.045)
    lathe(flap, color, [
      [-0.484, 0.025, 0.094, d * 0.139, -0.206],
      [-0.387, 0.082, 0.163, d * 0.114, -0.164],
      [-0.144, 0.078, 0.154, d * 0.049, -0.071],
      [0, 0.052, 0.139],
    ])
    beam(flap, brass, [d * 0.04, -0.03, 0.087], [d * 0.147, -0.476, -0.118], 0.013)
    shape(flap, 'gem', brass, d * 0.17, -0.283, -0.079, 0.026, 0.123, 0.085)
    let tail = group(chest, d * 0.046, 0.4, -0.12)
    tail.rotation.z = d * 0.27
    lathe(
      tail,
      '#d92544',
      [
        [-0.69, 0.002, 0.006, 0.05, -0.397],
        [-0.53, 0.057, 0.015, 0, -0.344],
        [-0.33, 0.059, 0.011, -0.024, -0.264],
        [0, 0.064, 0.018, 0, 0],
      ],
      7,
    )
    for (let v of [-0.14, -0.08]) beam(knee, brass, [-0.06, v, 0.102], [0.06, v - 0.05, 0.102], 0.008)
    pack(knee)
    pack(elbow)
    pack(flap)
    joints.push({ d, hip, knee, arm, elbow, flap })
    tails.push(tail)
  }
  g.traverse((m) => {
    m.castShadow = false
  })
  return { g, body, chest, head, joints, tails, color, step: 0, pace: 0 }
}
const resident = actor('#3443a5'),
  visitor = actor('#15867e')
target(resident.g, 'Inhabitant')
function move(a, p, t, dt) {
  let groundY = inside ? 0.115 : height(p.x, p.z) + (abs(p.x - pathX(p.z)) < 1 ? 0.064 : 0.012)
  p.y = groundY
  let delta = p.clone().sub(a.g.position)
  delta.y = 0
  let distance = delta.length()
  a.pace = T.MathUtils.damp(a.pace, distance > 0.0001 ? 1 : 0, 12, dt)
  if (distance > 0.0001) {
    let angle = Math.atan2(delta.x, delta.z) - a.g.rotation.y
    a.g.rotation.y += Math.atan2(sin(angle), cos(angle)) * (1 - Math.exp(-dt * 14))
  }
  a.g.position.copy(p)
  a.step += min(distance, 0.2) * 4.9
  const walk = a.pace
  a.body.position.y = 0.013 * sin(t * 2.1) + walk * 0.034 * abs(sin(a.step))
  a.head.rotation.y = 0.18 * sin(t * 0.93)
  a.head.rotation.z = 0.062 * cos(t * 1.56)
  a.chest.rotation.y = walk * 0.116 * sin(a.step) + 0.045 * sin(t * 1.4)
  for (let { d, hip, knee, arm, elbow, flap } of a.joints) {
    let swing = sin(a.step) * d * walk
    hip.rotation.x = swing * 0.52 - 0.11 * walk
    knee.rotation.x = max(0, -cos(a.step) * d) * walk * 0.82 + 0.043
    arm.rotation.x = -swing * 0.41 + 0.06 * cos(t * 2)
    elbow.rotation.x = -0.17 - 0.22 * walk + 0.041 * sin(t * 3)
    flap.rotation.x = walk * 0.26 + 0.048 * cos(t * 3 + d)
  }
  a.tails.forEach((m, i) => (m.rotation.x = 0.35 + walk * 0.38 + 0.22 * sin(t * 2 + i)))
}
