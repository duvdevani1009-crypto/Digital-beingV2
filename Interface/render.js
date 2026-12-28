'use strict'
const T = THREE,
  $ = (id) => document.getElementById(id),
  V = (...args) => new T.Vector3(...args)
const { PI: pi, cos, sin, sqrt, abs, hypot, max, min } = Math,
  TAU = 2 * pi
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(49, 1, 0.045, 360)
const renderer = new T.WebGLRenderer({ antialias: true, alpha: false }),
  canvas = renderer.domElement
document.body.prepend(canvas)
function resize() {
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, 1.5, Math.sqrt(1520000 / (innerWidth * innerHeight))),
  )
  renderer.setSize(innerWidth, innerHeight)
  cam.aspect = innerWidth / innerHeight
  cam.fov = cam.aspect < 0.8 ? 60 : 49
  cam.updateProjectionMatrix()
}
onresize = resize
resize()
let seed = 731
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function group(p, x = 0, y = 0, z = 0) {
  let g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
const land = group(scene),
  room = group(scene),
  sky = group(scene),
  picks = []
function target(g, name) {
  g.userData.place = name
  picks.push(g)
  return g
}
const gold = '#f1b553',
  dark = '#352643',
  wood = '#794134',
  leaf = '#248469',
  lime = '#98cf60',
  light = '!#fff3a2'
const geo = {
  box: new T.BoxGeometry(),
  gem: new T.OctahedronGeometry(0.5),
  rock: new T.DodecahedronGeometry(0.5),
  ball: new T.SphereGeometry(0.5, 16, 12),
  ring: new T.TorusGeometry(0.5, 0.022, 6, 40),
  cone: new T.CylinderGeometry(0, 0.5, 1, 16),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 24),
  plane: new T.PlaneGeometry(),
}
const materials = {}
function mat(c) {
  if (c.isMaterial) return c
  return (materials[c] ??=
    c[0] === '!'
      ? new T.MeshBasicMaterial({ color: c.slice(1) })
      : new T.MeshLambertMaterial({ color: c }))
}
function shape(p, k, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, rot = 0) {
  let m = new T.Mesh(geo[k] || k, mat(c))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.rotation.z = rot
  m.castShadow = m.receiveShadow = !m.material.isMeshBasicMaterial
  p.add(m)
  return m
}
const box = (p, c, ...a) => shape(p, 'box', c, ...a),
  rock = (p, c, ...a) => shape(p, 'rock', c, ...a)
const cyl = (p, c, ...a) => shape(p, 'cyl', c, ...a),
  ball = (p, c, ...a) => shape(p, 'ball', c, ...a)
function beam(p, c, a, b, w, top = w, k = 10) {
  let u = V(...a),
    v = V(...b),
    mid = u.clone().lerp(v, 0.5)
  let m = shape(p, new T.CylinderGeometry(top, w, u.distanceTo(v), k), c, ...mid.toArray())
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.sub(u).normalize())
  return m
}
function ring(p, c, x, y, z, r, horizontal = false) {
  let m = shape(p, 'ring', c, x, y, z, r, r, r)
  if (horizontal) m.rotation.x = pi / 2
  return m
}
// Horizontal rings define a surface, with optional offsets and elliptical depth.
function lathe(p, c, rows, n = 24, repeat = 1) {
  let coords = [],
    uv = [],
    faces = []
  rows.forEach(([y, r, d = r, x = 0, z = 0], i) => {
    for (let j = 0; j <= n; j++) {
      let a = (j / n) * TAU - pi,
        b = i * (n + 1) + j
      coords.push(x + sin(a) * r, y, z + cos(a) * d)
      uv.push((j / n) * repeat, i / (rows.length - 1))
      if (j < n && i) faces.push(b - n - 1, b - n, b, b - n, b + 1, b)
    }
  })
  return surface(p, c, coords, uv, faces)
}
function surface(p, c, coords, uv, faces) {
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return shape(p, g, c)
}
function texture(canvas) {
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 2
  return t
}
function painted(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  return texture(c)
}
function tiles(src, names, transparent) {
  let image = new Image()
  image.onerror = () => {
    $('hint').textContent = 'Texture unavailable. Reopen the complete game bundle.'
  }
  for (let name of names)
    materials[name] = new T.MeshLambertMaterial({
      side: T.DoubleSide,
      alphaTest: transparent ? 0.44 : 0,
    })
  image.onload = () => {
    let w = image.width / 2,
      h = image.height / 2
    names.forEach((name, i) => {
      let m = materials[name]
      m.map = painted(512, 512, (ctx) =>
        ctx.drawImage(image, (i % 2) * w + 5, (i >> 1) * h + 5, w - 10, h - 10, 0, 0, 512, 512),
      )
      m.needsUpdate = true
    })
  }
  image.src = src
}
tiles('assets/surfaces.webp', ['grass', 'stone', 'tiles', 'timber'], false)
tiles('assets/grove.webp', ['sakura', 'leaves', 'hibiscus', 'flowers'], true)
materials.grass.color.set('#bbddd3')
materials.timber.color.set('#bdaabd')
const sun = new T.DirectionalLight(0xffebc7, 2.2),
  ambient = new T.HemisphereLight(0xfff9ff, 0xd4c2ee, 1.8)
sun.position.set(-8, 13, 6)
scene.add(sun, ambient)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.1, far: 42 })
sun.shadow.normalBias = 0.014
sun.shadow.bias = -0.00018
scene.background = new T.Color('#99dcff')
scene.fog = new T.FogExp2(0xbbeaff, 0.019)
const time = { value: 0 },
  daylight = { value: 1 }
const horizon = new T.TextureLoader().load('assets/sky.webp')
horizon.colorSpace = T.SRGBColorSpace
horizon.wrapS = T.MirroredRepeatWrapping
const dome = new T.Mesh(
  new T.SphereGeometry(230, 64, 36),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { art: { value: horizon }, daylight },
    vertexShader: `varying vec3 direction;
 void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 direction;
 uniform sampler2D art; uniform float daylight;
 void main(){
 vec3 d=normalize(direction);
 vec2 st=vec2(.145+atan(d.x,-d.z)/3.14159,.474+asin(d.y)*.66);
 vec3 sky=texture2D(art,st).rgb;
 float sunset=4.*daylight*(1.-daylight);
 sky=mix(sky*vec3(.055,.08,.23),sky,daylight);
 sky+=sunset*vec3(.72,.17,.04)*exp(-abs(d.y)*3.);
 vec2 cell=floor(st*520.);
 float s=fract(sin(dot(cell,vec2(42.56,5.332)))*25352.);
 sky+=step(.994,s)*(1.-daylight)*(1.-smoothstep(.1,.45,length(fract(st*520.)-.5)));
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`,
  }),
)
dome.renderOrder = -2
sky.add(dome)
// Static chunks retain their root object for interaction and camera occlusion.
function pack(parent) {
  parent.updateWorldMatrix(true, true)
  let inv = parent.matrixWorld.clone().invert(),
    groups = new Map()
  parent.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.userData.dynamic) return
    let key = m.material.uuid + ':' + m.castShadow
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(m)
  })
  for (let items of groups.values()) {
    if (items.length < 2) continue
    let points = [],
      normals = [],
      uv = [],
      faces = []
    for (let m of items) {
      let g = m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
      let offset = points.length / 3
      for (let n of g.attributes.position.array) points.push(n)
      for (let n of g.attributes.normal.array) normals.push(n)
      for (let n of g.attributes.uv.array) uv.push(n)
      if (g.index) for (let n of g.index.array) faces.push(offset + n)
      else for (let n = 0; n < g.attributes.position.count; n++) faces.push(offset + n)
      m.removeFromParent()
      g.dispose()
    }
    let geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(faces)
    let first = items[0],
      mesh = new T.Mesh(geo, first.material)
    mesh.castShadow = first.castShadow
    mesh.receiveShadow = first.receiveShadow
    parent.add(mesh)
  }
}
const glowTex = painted(96, 96, (c) => {
  let grad = c.createRadialGradient(48, 48, 0, 48, 48, 48)
  grad.addColorStop(0, '#ffffffff')
  grad.addColorStop(0.28, '#ffffff68')
  grad.addColorStop(1, '#ffffff00')
  c.fillStyle = grad
  c.fillRect(0, 0, 96, 96)
})
function halo(p, x, y, z, r, color, opacity = 0.6) {
  let h = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color,
      opacity,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  h.position.set(x, y, z)
  h.scale.setScalar(r)
  p.add(h)
  return h
}

// Texture maps for the demonstration figure only.
tiles('assets/regalia.webp', ['ivory', 'indigo', 'engraving', 'seaSilk'], false)
const faceArt = new T.TextureLoader().load('assets/portrait.webp')
faceArt.colorSpace = T.SRGBColorSpace
