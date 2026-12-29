// Luma's shore. Mesh height and movement share the same terrain function.
const terrain = group(land),
  floral = group(land),
  ruins = group(land),
  walls = group(room)
const shoreRadius = (a) => 10.7 + 1.16 * sin(3 * a + 0.2) + 0.59 * cos(7 * a) + 0.42 * sin(9 * a)
function height(x, z) {
  let d = hypot(x, z),
    r = shoreRadius(Math.atan2(x, z))
  return (
    0.045 * sin(x * 1.4) * cos(z * 1.15) +
    0.55 * T.MathUtils.smoothstep(d, 5.3, 8) * max(0, -z / 8) -
    1.48 * T.MathUtils.smoothstep(d, r - 3.5, r + 0.5)
  )
}
function ground(outer, c, scale) {
  let xyz = [],
    uv = [],
    ix = [],
    n = 96
  for (let j = 0; j <= 36; j++)
    for (let i = 0; i <= n; i++) {
      let a = (TAU * i) / n,
        r = shoreRadius(a),
        d = outer ? r - 4 + j / 6 : ((r - 2.8 + 0.22 * sin(15 * a)) * j) / 36,
        x = d * sin(a),
        z = d * cos(a)
      xyz.push(x, height(x, z) - (outer ? 0.055 : 0), z)
      uv.push(x / scale, z / scale)
      let b = j * (n + 1) + i
      if (i < n && j) ix.push(b - n - 1, b, b + 1, b - n - 1, b + 1, b - n)
    }
  let m = surface(land, c, xyz, uv, ix)
  m.castShadow = false
  return m
}
ground(false, 'grass', 4.3)
ground(true, '#fbd49d', 4)
const ocean = new T.Mesh(
  new T.PlaneGeometry(290, 290, 96, 96),
  new T.ShaderMaterial({
    uniforms: { time, daylight, art: { value: horizon } },
    vertexShader: `
 uniform float time; varying vec3 pos;
 void main(){
 vec3 v=position;v.z=.045*sin(v.x*1.54+time)*cos(v.y*.8-time)+.03*sin(v.y*3.3-time);
 pos=(modelMatrix*vec4(v,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,
    fragmentShader: `
 varying vec3 pos;uniform float time,daylight;uniform sampler2D art;
 float wave(vec2 p){return sin(p.x+sin(p.y*1.4)+time)*cos(p.y*.86-time*.65)+.35*sin(2.*p.x+p.y+time);}
 void main(){
 vec2 p=pos.xz;float a=atan(p.x,p.y);
 float dist=length(p)-10.7-1.16*sin(3.*a+.2)-.59*cos(7.*a)-.42*sin(9.*a);
 float w=wave(p*vec2(2.,5.));float angle=length(cameraPosition-pos);
 float foam=dist+.91+.16*w+.16*sin(time*1.7);
 vec3 base=mix(vec3(.12,.95,.78),vec3(.012,.31,.60),smoothstep(-1.,8.,dist+.35*w));
 base+=.08*wave(p*vec2(.85,2.))+.06*w;
 base=mix(base,vec3(.84,1.,.98),.9*(1.-smoothstep(.04,.28,abs(foam))));
 base+=smoothstep(.96,1.27,w)*.53;
 base+=.16*(1.-smoothstep(.0,.065,abs(fract(foam*.74)-.5)))*exp(-abs(foam)*.56);
 vec3 dir=normalize(pos-cameraPosition);
 vec2 st=vec2(.145+atan(dir.x,-dir.z)/3.14159,.474+asin(dir.y)*.66);
 vec3 reflection=texture2D(art,st+vec2(.002*w,-2.*asin(dir.y)*.66+.019*w)).rgb;
 base=mix(base,reflection,.22*smoothstep(4.,24.,angle));
 base=mix(base,texture2D(art,st).rgb,smoothstep(18.,100.,angle));
 base*=mix(vec3(.055,.08,.23),vec3(1.),daylight);
 base+=4.*daylight*(1.-daylight)*vec3(.72,.17,.04)*exp(-abs(dir.y)*3.);
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
 }`,
  }),
)
ocean.rotation.x = -pi / 2
ocean.position.y = -1.03
land.add(ocean)
const pathX = (z) => 1.82 - 1.68 * Math.sin(0.46 * z + 0.24)
for (let i = 0; i < 27; i++) {
  let z = 7.9 - i * 0.58,
    x = z < -2 ? 3.4 + (z + 2) * 0.88 : pathX(z)
  for (let k = -1; k <= 1; k++) {
    let px = x + 0.57 * k + rand() * 0.09,
      pz = z + 0.11 * rand()
    let stone = shape(
      terrain,
      new T.CylinderGeometry(0.49, 0.54, 1, 7),
      'stone',
      px,
      height(px, pz) + 0.006,
      pz,
      0.61 + rand() * 0.22,
      0.09,
      0.72,
    )
    stone.rotation.y = rand() * 2
  }
}
for (let i = 0; i < 90; i++) {
  let a = i * 2.4,
    r = shoreRadius(a) - 1.8 + rand() * 2,
    x = r * sin(a),
    z = r * cos(a)
  if (z > 3 && abs(x) < 5) continue
  let s = 0.45 + rand() * 1.6
  let m = rock(
    terrain,
    i % 3 ? '#807f8a' : '#9c9b94',
    x,
    height(x, z) - 0.12,
    z,
    s,
    s * (0.44 + rand()),
    s * 0.84,
  )
  m.rotation.set(rand(), rand(), rand())
}
// Bent stems, layered crossed crowns and low flowering ground cover.
function cards(p, name, x, y, z, w, h, n = 3, tilt = 0.16) {
  let yaw = rand() * pi
  for (let i = 0; i < n; i++) {
    let m = shape(p, 'plane', name, x, y, z, w, h, 1)
    m.rotation.order = 'YXZ'
    m.rotation.y = yaw + (pi * i) / n
    m.rotation.x = (i % 2 ? 1 : -1) * tilt
    m.castShadow = n > 2 || w > 1.2
  }
}
const canopies = [],
  trees = []
function tree(x, z, s, pink = false) {
  let g = group(land, x, height(x, z) - 0.18, z)
  g.scale.setScalar(s)
  let trunk = group(g),
    crown = group(g)
  canopies.push(crown)
  trees.push(g)
  lathe(
    trunk,
    'timber',
    [
      [0, 0.6],
      [0.34, 0.38],
      [1.4, 0.24, 0.26, 0.2],
      [2.5, 0.22, 0.19, 0],
      [3.6, 0.1, 0.1, 0.3],
    ],
    10,
    2,
  )
  for (let i = 0; i < 9; i++) {
    let a = 2.4 * i,
      dx = sin(a),
      dz = cos(a)
    let b = [dx * 1.04, 2.3 + rand(), dz],
      t = [dx * 1.68, b[1] + 0.89, dz * 1.7]
    beam(trunk, wood, [0.1, 1.6 + rand(), 0], b, 0.135, 0.085)
    beam(trunk, wood, b, t, 0.085, 0.026)
    beam(trunk, wood, [0.13, 0.77, 0], [dx, 0.09, dz], 0.19, 0.05)
    cards(crown, pink ? 'sakura' : 'leaves', t[0], t[1] + 0.22, t[2], 2.95, 2.65, 3, 0.55)
  }
  cards(crown, pink ? 'sakura' : 'leaves', 0, 4.7, 0, 4.6, 3.5, 4, 0.41)
  pack(crown)
  pack(trunk)
}
tree(-5.3, 1, 1.38, true)
tree(7.7, 1, 0.9)
tree(6.65, -5.9, 0.85, true)
tree(-6, -4.4, 0.87)
tree(-2.2, -7, 0.68)
function palm(x, z, s, rot) {
  let g = group(terrain, x, height(x, z), z)
  g.scale.setScalar(s)
  g.rotation.y = rot
  lathe(
    g,
    'timber',
    [
      [-0.2, 0.22],
      [1, 0.16, 0.16, 0.18],
      [2, 0.13, 0.13, 0.54],
      [3, 0.11, 0.11, 0.62],
      [4, 0.1, 0.1, 0.52],
    ],
    10,
  )
  for (let j = 0; j < 13; j++) {
    let b = group(g, 0.52, 4, 0)
    b.rotation.y = j * 2.4
    let slope = 0.35 + rand() * 1.2
    for (let i = 0; i < 14; i++) {
      let t = i / 14,
        x = t * 2.65,
        y = 2.6 * t * (slope - t)
      let w = 0.41 * sin(pi * t) + 0.079
      for (let side of [-1, 1]) {
        let x2 = x + 0.45,
          y2 = y - 0.17 + rand() * 0.09
        let green = j % 3 ? '#278659' : '#75bd56'
        surface(
          b,
          green,
          [
            x,
            y,
            0,
            x + 0.23,
            y + 0.19 * (slope - 2 * t),
            0,
            x2,
            y2,
            side * w,
            x2 - 0.2,
            y2 + 0.03,
            side * w * 0.89,
          ],
          [0, 0, 1, 0, 1, 1, 0, 1],
          side < 0 ? [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0] : [2, 1, 0, 3, 2, 0, 0, 1, 2, 0, 2, 3],
        )
      }
    }
  }
}
palm(-7, 4, 1.05, 2.6)
palm(-4.3, -6.6, 1.15, 2)
palm(8, 3, 0.91, 0.85)
palm(8, -2, 0.8, 0.3)
for (let i = 0; i < 390; i++) {
  let a = i * 2.4,
    d = 2.4 + rand() * 7,
    x = sin(a) * d,
    z = cos(a) * d
  if (
    d > shoreRadius(a) - 2.5 ||
    abs(pathX(z) - x) < 1.16 ||
    hypot(x + 3, z - 3) < 1.59 ||
    hypot(x - 3.7, z + 3) < 2.7
  )
    continue
  let size = 0.2 + rand() * 0.44
  if (abs(x) > 4.4) size *= 1.6
  cards(
    floral,
    i % 7 ? 'flowers' : 'hibiscus',
    x,
    height(x, z) + size * 0.38,
    z,
    size * 1.28,
    size,
    2,
  )
}
for (let [x, z] of [
  [-2, 5],
  [2.4, 5.6],
  [-3, 0.8],
  [4, 1.6],
  [-5, 3.7],
  [-1.6, -3],
  [5.7, 3.1],
]) {
  for (let j = 0; j < 6; j++)
    cards(
      floral,
      j % 3 ? 'leaves' : 'hibiscus',
      x + rand() - 0.5,
      0.32 + rand() * 0.24,
      z + rand(),
      1.36,
      1.18,
      3,
    )
}
// Limestone outcrops, a broken arcade and a distant cascade.
for (let i = 0; i < 24; i++) {
  let a = (TAU * i) / 24,
    x = sin(a) * 39,
    z = cos(a) * 39,
    h = 1.3 + rand() * 7
  if (i >= 9 && i <= 14) continue
  let g = group(ruins, x, -1.5, z)
  lathe(
    g,
    '#77829a',
    [
      [0, 6],
      [h * 0.6, 4],
      [h, 3.3, 3.7, 1],
    ],
    9,
  )
  rock(g, leaf, 1, h, 0, 7.1, 1.2, 7)
  for (let k = 0; k < 5; k++)
    shape(g, 'cone', '#38887c', rand() * 4 - 1, h + 1, rand() * 3 - 1, 1.4, 1 + rand() * 3, 1.4)
}
function arch(p, x, y, z, r, h, c) {
  for (let d of [-1, 1]) {
    cyl(p, c, x + d * r, y + h * 0.5, z, 0.43 * r, h, 0.43 * r)
    for (let q of [0.12, h - 0.14]) cyl(p, c, x + d * r, y + q, z, 0.66 * r, 0.32, 0.66 * r)
  }
  let m = shape(p, new T.TorusGeometry(r, 0.23 * r, 6, 24, pi), c, x, y + h, z)
}
for (let i = 0; i < 4; i++) {
  let x = -14 + 3.5 * i
  arch(ruins, x, -1.6, -18, 1.75, 4.5, 'stone')
  box(ruins, 'stone', x, 4.73, -18, 3.5, 0.26, 0.84)
  cards(ruins, 'leaves', x, 4.55, -17.5, 3.45, 1.25)
}
for (let j = 0; j < 10; j++) {
  let w = rand() * 2 + 1
  rock(ruins, '#798495', -10 + rand() * 5, 1, -15 + rand() * 3, w, 8 + rand() * 3, w * 2)
}
const cascade = new T.Mesh(
  new T.PlaneGeometry(2.55, 6.4),
  new T.ShaderMaterial({
    uniforms: { time, daylight },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `varying vec2 v; void main(){
 v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `varying vec2 v;uniform float time,daylight;
 void main(){
  float x=v.x+.011*sin(12.*v.y+time*2.);
  float flow=v.y+time*.65;
  float b=.5+.28*sin(x*158.+2.*sin(x*89.+flow*11.))+.15*sin(x*460.+flow*21.);
  float spray=smoothstep(.65,.99,1.-v.y);
  vec3 color=mix(vec3(.13,.72,1.),vec3(.9,1.,1.),b+spray);
  float alpha=smoothstep(.0,.14,min(x,1.-x))*(.4+.55*b+spray);
  gl_FragColor=vec4(color*(.22+.78*daylight),alpha);
  #include <colorspace_fragment>
 }`,
  }),
)
cascade.position.set(-8.38, 2, -11.38)
cascade.rotation.x = -0.11
land.add(cascade)
let mist = group(land)
for (let j = 0; j < 18; j++) {
  let x = -9.55 + j * 0.14

  rock(mist, '!#ddffff', x, -0.85, -11.35, 0.88, 0.6, 0.8)
}
pack(mist)
for (let j = 0; j < 3; j++) halo(mist, -9 + j, -0.8, -11, 3, '#aaffff')
pack(ruins)
pack(terrain)
pack(floral)
// Gilded eaves, an orrery finial and twelve timber-framed bays.
const home = target(group(land, 3.95, 0, -3.45), 'Moon cottage')
home.rotation.y = -0.37
function spire(parent, x, y, z, s) {
  let b = group(parent, x, y, z)
  b.scale.setScalar(s)
  lathe(
    b,
    'tiles',
    [
      [0, 2.96],
      [0.26, 2.51],
      [0.7, 1.99],
      [1.2, 1.53],
      [1.68, 1.08],
      [2.29, 0.68],
      [2.9, 0.4],
      [3.51, 0.21],
    ],
    36,
    5,
  )
  for (let i = 0; i < 12; i++) {
    let a = (i * pi) / 6,
      rib = group(b)
    rib.rotation.y = a
    let pts = [
      [0, 0.02, 2.97],
      [0, 0.7, 2.02],
      [0, 1.7, 1.11],
      [0, 2.9, 0.43],
      [0, 3.5, 0.21],
    ]
    for (let j = 0; j < 4; j++) beam(rib, gold, pts[j], pts[j + 1], 0.032)
    shape(rib, 'gem', gold, 0, -0.15, 2.91, 0.2, 0.46, 0.21)
  }
  cyl(b, 'timber', 0, -0.08, 0, 5.85, 0.15, 5.85)
  cyl(b, gold, 0, 0.015, 0, 5.98, 0.074, 5.98)
  lathe(b, gold, [
    [3.1, 0.35],
    [3.65, 0.14],
    [3.82, 0.27],
    [4.26, 0],
  ])
  ring(b, gold, 0, 4.33, 0, 0.85)
  shape(b, 'gem', light, 0, 4.33, 0, 0.24, 0.52, 0.24)
}
cyl(home, 'stone', 0, 0.21, 0, 4.95, 0.41, 4.95)
cyl(home, '#ffe7bf', 0, 1.53, 0, 4.5, 2.44, 4.5)
for (let i = 0; i < 12; i++) {
  let b = group(home)
  b.rotation.y = (i * pi) / 6
  box(b, 'timber', 0.57, 1.56, 2.2, 0.16, 2.45, 0.19)
  beam(b, wood, [0.57, 2, 2.23], [0.12, 2.67, 2.23], 0.07)
  beam(b, wood, [-0.57, 2, 2.23], [-0.12, 2.67, 2.23], 0.07)
  let y = i ? 1.5 : 1.11,
    h = i ? 1.06 : 1.52
  for (let [depth, c, width] of [
    [2.202, wood, 0.98],
    [2.23, gold, 0.86],
    [2.26, i ? light : 'timber', 0.77],
  ]) {
    box(b, c, 0, y, depth, width, h, 0.04)
    ball(b, c, 0, y + h / 2, depth, width, width, 0.065)
  }
  box(b, wood, 0, y + h * 0.42, 2.32, 0.86, 0.062, 0.07)
  box(b, wood, 0, y + h * 0.58, 2.31, 0.04, 0.6, 0.05)
  if (!i) ball(b, gold, 0.25, y, 2.39, 0.15, 0.15, 0.16)
  else {
    box(b, wood, 0, y, 2.3, 0.05, h, 0.06)
    box(b, 'timber', 0, 0.89, 2.32, 1, 0.2, 0.28)
    cards(b, i % 3 ? 'leaves' : 'hibiscus', 0, 0.99, 2.51, 1.17, 0.51, 2)
  }
}
for (let i = 0; i < 4; i++)
  box(home, 'stone', 0, 0.34 - i * 0.1, 2.3 + i * 0.27, 1.68 + i * 0.16, 0.17, 0.4)
spire(home, 0, 2.78, 0, 1)
cyl(home, 'stone', -1.8, 2.16, -0.9, 1.85, 4.53, 1.85)
for (let j = 0; j < 8; j++) {
  let q = group(home, -1.8, 3.8, -0.9)
  q.rotation.y = j * 0.7854
  box(q, wood, 0, 0, 0.92, 0.42, 0.92, 0.06)
  box(q, light, 0, 0, 0.96, 0.29, 0.78, 0.03)
}
spire(home, -1.8, 4.5, -0.9, 0.5)
pack(home)
let shrine = target(group(land, -3, 0, -0.7), 'Tide shrine')
for (let i = 0; i < 4; i++)
  cyl(shrine, i % 2 ? gold : 'stone', 0, 0.1 + i * 0.16, 0, 2.28 - i * 0.26, 0.17, 2.28 - i * 0.26)
for (let j = 0; j < 8; j++) {
  let g = group(shrine)
  g.rotation.y = (j * pi) / 4
  shape(g, 'gem', gold, 0, 0.87, 0.72, 0.26, 0.74, 0.21)
}
arch(shrine, 0, 0.04, -0.3, 1.28, 1.96, 'stone')
ring(shrine, gold, 0, 1.84, 0, 2.12)
pack(shrine)
const jewel = shape(
  shrine,
  'gem',
  new T.MeshPhongMaterial({ color: 0x45ffff, emissive: 0x11777e, flatShading: true }),
  0,
  1.88,
  0,
  0.91,
  1.9,
  0.91,
)
halo(shrine, 0, 1.9, 0.49, 2.6, '#55fff9')
const aqua = new T.PointLight(0x50ffff, 1.8, 5)
aqua.position.set(0, 1.7, 0.67)
shrine.add(aqua)
const porch = new T.PointLight(0xffac43, 4, 5)
porch.position.set(0.3, 1.64, 3.3)
home.add(porch)
const facets = [
  '#00a2dd',
  '#50ffe5',
  '#ffffff',
  '#4dc0ff',
  '#237abb',
  '#00d7da',
  '#71e7ff',
  '#beeaff',
]
const prism = jewel.geometry.clone()
let colors = []
for (const tint of facets) {
  let c = new T.Color(tint)
  colors.push(
    ...c.toArray(),
    ...c.clone().multiplyScalar(0.45).toArray(),
    ...c.clone().lerp(new T.Color('white'), 0.55).toArray(),
  )
}
prism.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
jewel.geometry = prism
jewel.material = new T.MeshBasicMaterial({ vertexColors: true })
let garden = target(group(land, -3, 0, 3), 'Garden')
box(garden, 'timber', 0, 0.12, 0, 2.6, 0.34, 1.8)
box(garden, '#563440', 0, 0.29, 0, 2.38, 0.1, 1.58)
for (let d of [-1, 1])
  for (let j of [-1, 1]) {
    let x = 1.23 * d,
      z = 0.84 * j
    box(garden, wood, x, 0.19, z, 0.2, 0.56, 0.2)
    shape(garden, 'gem', gold, x, 0.5, z, 0.2, 0.3, 0.2)
  }
pack(garden)
let plants = []
for (let i = 0; i < 6; i++) {
  let g = group(garden, (i % 3) * 0.76 - 0.76, 0.3, i < 3 ? -0.4 : 0.4)
  plants.push(g)
  cards(g, i % 2 ? 'hibiscus' : 'flowers', 0, 0.61, 0, 1.16, 1.35, 3)
  pack(g)
}
const fixtures = group(land)
for (let [x, z] of [
  [2, 0.65],
  [-1.5, -2.7],
  [-2.38, 4.7],
  [4.6, 3],
  [6.3, -0.1],
  [-4.6, 1.8],
]) {
  let b = group(fixtures, x, height(x, z), z)
  lathe(
    b,
    wood,
    [
      [0, 0.15],
      [0.26, 0.1],
      [0.37, 0.06],
      [1.28, 0.046],
      [1.32, 0.22],
    ],
    8,
  )
  lathe(
    b,
    gold,
    [
      [1.32, 0.23],
      [1.4, 0.24],
      [1.42, 0.2],
    ],
    8,
  )
  cyl(b, light, 0, 1.62, 0, 0.35, 0.48, 0.35)
  for (let i = 0; i < 4; i++)
    cyl(b, wood, 0.174 * sin((i * pi) / 2), 1.64, 0.174 * cos((i * pi) / 2), 0.039, 0.5, 0.039)
  lathe(
    b,
    dark,
    [
      [1.86, 0.32],
      [2, 0.14],
      [2.18, 0],
    ],
    8,
  )
  ball(b, gold, 0, 2.13, 0, 0.1, 0.12, 0.1)
  halo(b, 0, 1.62, 0, 1.8, '#ffb14e')
}
pack(fixtures)
// Cutaway interior
box(walls, 'timber', 0, -0.15, 0, 9, 0.3, 8)
for (let j = -4; j <= 4; j++) box(walls, 'timber', j, 0, 0, 0.99, 0.04, 8)
box(walls, 'stone', 0, 2, -4, 9, 4, 0.2)
box(walls, 'timber', -4.5, 1.2, 0, 0.2, 2.4, 8)
// A framed sea view uses the same painted sky as the exterior.
const vista = new T.MeshBasicMaterial({ map: horizon })
let view = shape(walls, 'plane', vista, 0, 2, -3.84, 2, 2, 1)
view.geometry = view.geometry.clone()
const windowUV = view.geometry.attributes.uv
for (let j = 0; j < windowUV.count; j++)
  windowUV.setXY(j, 0.02 + 0.24 * windowUV.getX(j), 0.32 + 0.49 * windowUV.getY(j))
for (let y of [1, 2, 3]) box(walls, wood, 0, y, -3.73, 2.12, 0.083, 0.1)
for (let i = 0; i < 8; i++) box(walls, wood, 0, i * 0.58, -3.9, 9, 0.056, 0.11)
box(walls, 'timber', 0, 3.97, -3.9, 9, 0.23, 0.41)
const bookcase = group(room, -4.13, 0, -0.91)
for (let i = 0; i < 5; i++) {
  box(bookcase, wood, 0, 0.27 + i * 0.53, 0, 0.56, 0.064, 2.8)
  if (i === 4) break
  for (let j = 0; j < 16; j++) {
    const z = -1.23 + j * 0.166,
      h = 0.29 + 0.19 * rand()
    box(
      bookcase,
      ['#4e6570', '#a35839', '#234047', '#473256', '#7f3546'][Math.floor(rand() * 5)],
      0,
      0.32 + h / 2 + i * 0.53,
      z,
      0.41,
      h,
      0.14,
    )
    for (let t of [0.36, 0.53]) box(bookcase, gold, 0.206, t + i * 0.53, z, 0.019, 0.017, 0.14)
  }
}
for (let side of [-1, 1]) box(bookcase, wood, 0, 1.24, 1.42 * side, 0.53, 2.43, 0.09)
pack(bookcase)
for (let i = 0; i < 4; i++) {
  const post = group(walls, 2.05 + 1.9 * (i % 2), 0, i < 2 ? -3.56 : -0.04)
  cyl(post, wood, 0, 0.75, 0, 0.116, 1.5, 0.116)
  ball(post, gold, 0, 1.54, 0, 0.185, 0.185, 0.185)
}
for (let d of [-1, 1]) {
  box(walls, '#7c3046', 1.14 * d, 2.18, -3.66, 0.31, 2.99, 0.23)
  box(walls, gold, 1.14 * d, 1.53, -3.53, 0.32, 0.13, 0.08)
}

for (let j of [-1, 0, 1]) box(walls, dark, j, 2, -3.75, 0.09, 2.2, 0.1)
for (let d of [-1, 1]) {
  box(walls, 'timber', d * 3, 2, -3.8, 0.2, 4, 0.2)
  lathe(group(walls, d * 1.46, 0, -3.6), '#285474', [
    [0, 0.35],
    [0.45, 0.5],
    [0.8, 0.22],
    [1, 0.27],
  ])
  cards(walls, 'hibiscus', d * 1.46, 1.36, -3.6, 1.45, 1.1)
}
cyl(walls, '#245680', 0, 0.05, 0, 5, 0.06, 5)
for (let r of [4.75, 4.3, 2.2]) ring(walls, gold, 0, 0.1, 0, r, true)
for (let j = 0; j < 12; j++) {
  let q = group(walls)
  q.rotation.y = (j * pi) / 6
  shape(q, 'gem', gold, 0, 0.09, 1.58, 0.58, 0.031, 0.96)
}
let desk = target(group(room, -2.9, 0, -2.7), 'Writing desk')
box(desk, 'timber', 0, 0.65, 0, 2, 1.3, 1)
box(desk, '#fffddd', 0, 1.33, 0, 1, 0.06, 0.7)
cyl(desk, light, 0.68, 1.6, 0, 0.2, 0.53, 0.2)
halo(desk, 0.68, 1.9, 0, 1.47, '#ffbe59')
box(walls, dark, 3, 0.4, -1.8, 2, 0.8, 3.8)
box(walls, '#f7dbb8', 3, 0.91, -1.8, 2, 0.27, 3.8)
box(walls, '#3d5974', 3, 1.04, -1.33, 2.02, 0.19, 2.85)
for (let z of [-2.66, -2.59, -0.24, -0.17]) box(walls, gold, 3, 1.14, z, 2.01, 0.018, 0.042)
for (let j = 0; j < 5; j++)
  shape(walls, 'gem', '#b48453', 3, 1.14, -0.59 - 0.43 * j, 0.39, 0.018, 0.36)
for (let i = 0; i < 3; i++) {
  box(
    desk,
    ['#9b4550', '#375c69', wood][i],
    -0.67,
    1.36 + i * 0.086,
    0,
    0.43,
    0.08,
    0.62,
  ).rotation.y = 0.21 * i
}
for (let i = 0; i < 3; i++) box(desk, wood, 0, 0.27 + i * 0.41, 0.51, 1.94, 0.34, 0.036)
for (let j = 0; j < 3; j++) ball(desk, gold, 0, 0.27 + j * 0.41, 0.55, 0.129, 0.082, 0.052)
for (let j = 0; j < 8; j++)
  box(desk, '#644a3a', 0, 1.365, j * 0.061 - 0.23, 0.55 + rand() * 0.29, 0.013, 0.01)
const candle = new T.PointLight(0xffb359, 2.75, 4)
candle.position.set(0.66, 1.97, 0)
desk.add(candle)

ball(walls, '#ffe5ce', 3, 1.15, -3, 1.7, 0.6, 1)
pack(walls)
pack(desk)
const petals = new T.InstancedMesh(geo.gem, mat('!#ffd1de'), 100),
  dummy = new T.Object3D()
land.add(petals)
const dust = new T.BufferGeometry(),
  coords = []
for (let j = 0; j < 150; j++) coords.push(rand() * 20 - 10, rand() * 6, rand() * 20 - 10)
dust.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
const sparks = new T.Points(
  dust,
  new T.PointsMaterial({
    size: 0.077,
    color: 0xfff3a6,
    map: glowTex,
    transparent: true,
    depthWrite: false,
  }),
)
land.add(sparks)
function weather(age, b) {
  scene.background.set(inside ? '#222139' : '#99dcff')
  candle.intensity = 2.65 + 0.22 * sin(13 * age)
  vista.color.setScalar(0.32 + 0.68 * b)
  daylight.value = b
  time.value = age % 3600
  dome.position.copy(cam.position)
  sparks.rotation.y = age * 0.04
  sparks.position.y = sin(age) * 0.3
  mist.position.y = 0.09 * cos(age * 4)
  porch.intensity = 1 + 8 * (1 - b)
  aqua.intensity = 1.2 + 3 * (1 - b)
  for (let j = 0; j < petals.count; j++) {
    let q = j * 23.724 + age * 0.38
    dummy.position.set(
      -5 + sin(j) * 3.9 + 1.7 * sin(q),
      6 - ((j * 2.51 + age * 0.52) % 6),
      1 + 3.6 * cos(j * 8) + cos(q),
    )
    dummy.rotation.set(q * 2, j + q, q)
    dummy.scale.set(0.095, 0.034, 0.059)
    dummy.updateMatrix()
    petals.setMatrixAt(j, dummy.matrix)
  }
  petals.instanceMatrix.needsUpdate = true
  canopies.forEach((g, i) => (g.rotation.z = 0.02 * sin(i + age * 0.84)))
  plants.forEach((g, i) => {
    g.scale.setScalar(0.12 + 0.88 * growth())
    g.rotation.z = 0.08 * sin(age * 2 + i)
  })
  jewel.rotation.y = age
  jewel.position.y = 1.88 + 0.14 * sin(age * 2)
}
