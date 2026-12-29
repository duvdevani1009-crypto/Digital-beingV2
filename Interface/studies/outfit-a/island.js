'use strict'
const key = 'luma-look-a',
  now = () => Date.now() / 1000
let state = { start: now(), planted: now() - 65, harvest: 0, log: [], notes: [], plan: null },
  saved = true
try {
  Object.assign(state, JSON.parse(localStorage.getItem(key)))
} catch {
  saved = false
}
function save(msg) {
  if (msg) state.log.unshift(new Date().toLocaleString() + ' · ' + msg)
  state.log.length = Math.min(20, state.log.length)
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    saved = false
  }
}
save()
const stops = {
  shore: [0, 6.8, 'Watching the waves'],
  garden: [-1.25, 3, 'Tending the garden'],
  shrine: [-1.65, -0.45, 'Studying the crystal'],
  home: [2.56, -0.29, 'Resting on the steps'],
  meadow: [0.1, 3.5, 'Gathering wildflowers'],
}
const cycle = ['meadow', 'garden', 'shrine', 'home', 'shrine', 'garden', 'shore']
const pos = (k) => V(stops[k][0], 0, stops[k][1])
let portrait = false,
  study = '',
  started = 0,
  resetPose = false
let mode = 'orbit',
  inside = false,
  yaw = 0.015,
  pitch = 0.115,
  zoom = 1,
  dest = null,
  prev = performance.now(),
  focus = V(),
  hintTimer
function hint(t) {
  $('hint').textContent = t
  clearTimeout(hintTimer)
  hintTimer = setTimeout(() => ($('hint').textContent = ''), 4200)
}
function modeSet(m) {
  if (portrait) {
    zoom = 1
    pitch = 0.115
    yaw = 0.015
    portrait = false
  }
  if (m === 'walk' && !inside) pitch = max(0.32, pitch)
  mode = m
  dest = null
  $('panel').hidden = true
  for (let k of ['orbit', 'follow', 'walk']) {
    $(k).classList.toggle('on', k === m)
    $(k).setAttribute('aria-pressed', String(k === m))
  }
  visitor.g.visible = m === 'walk'
  if (m === 'walk' && !inside) hint('Tap the ground to move · Tap objects to interact')
}
function interior(b) {
  inside = b
  land.visible = sky.visible = resident.g.visible = !b
  room.visible = b
  $('orbitLabel').textContent = b ? 'Exit' : 'Orbit'
  visitor.g.position.set(b ? 0 : -1.12, 0, b ? 1.5 : 1)
  yaw = b ? 0 : 0.015
  pitch = b ? 0.49 : 0.115
  zoom = 1
  modeSet(b ? 'walk' : 'orbit')
  $('panel').hidden = true
}
interior(false)
$('orbit').onclick = () => (inside ? interior(false) : modeSet('orbit'))
$('follow').onclick = () => {
  if (inside) interior(false)
  modeSet('follow')
}
$('walk').onclick = () => modeSet('walk')
function magnify(f) {
  zoom = Math.max(portrait ? 0.153 : 0.56, Math.min(2.45, zoom * f))
}
$('plus').onclick = () => magnify(0.83)
$('minus').onclick = () => magnify(1.2)
canvas.onwheel = (e) => magnify(Math.exp(e.deltaY * 0.001))
function show(title, info, buttons = {}) {
  $('panel').hidden = false
  $('title').textContent = title
  $('info').style.whiteSpace = 'pre-line'
  $('info').textContent = info
  $('choices').replaceChildren()
  for (let [name, fn] of Object.entries(buttons)) {
    let b = document.createElement('button')
    b.textContent = name
    b.onclick = () => {
      $('panel').hidden = true
      fn()
    }
    $('choices').append(b)
  }
}
$('close').onclick = () => ($('panel').hidden = true)
const growth = () => Math.min(1, Math.max(0, (now() - state.planted) / 120))
function inspect(n) {
  switch (n) {
    case 'Moon cottage':
      return show(n, 'Step inside to find the writing desk.', { Enter: () => interior(true) })
    case 'Writing desk':
      return show(n, state.notes.join('\n') || 'Local notes only. Nothing is sent to Claude.', {
        'Leave note': () => {
          let t = prompt('Local note (up to 240 characters)')
          if (t?.trim()) {
            state.notes.unshift(t.slice(0, 240))
            state.notes.length = Math.min(state.notes.length, 10)
            save('Note left at desk')
            inspect(n)
          }
        },
      })
    case 'Garden':
      return show(
        n,
        'Flowers grow in two minutes, including while away. Growth ' +
          Math.floor(growth() * 100) +
          '%.',
        growth() >= 1
          ? {
              'Pick & replant': () => {
                state.harvest += 6
                state.planted = now()
                save('Picked six flowers and replanted')
                hint('Six flowers collected')
              },
            }
          : {
              Water: () => {
                state.planted -= 20
                save('Watered garden')
                inspect(n)
              },
            },
      )
    case 'Tide shrine':
      return show(
        n,
        'Offer six flowers to change the light. You have ' + state.harvest + '.',
        state.harvest >= 6
          ? {
              'Offer flowers': () => {
                state.harvest -= 6
                state.dusk = !state.dusk
                save('Shifted the sky at the shrine')
              },
            }
          : { 'Visit garden': () => inspect('Garden') },
      )
    case 'Inhabitant':
      return show(
        n,
        'A stand-in follows a timed route. Import a destination chosen in a separate session for a one-minute visit. No model connected.',
        {
          Follow: () => $('follow').click(),
          Portrait: () => {
            $('follow').click()
            portrait = true
            yaw = -0.34
            pitch = 0.043
            zoom = 0.204
          },
          'Change shirt': () => {
            if (wardrobe.coat) return hint('This build uses the chosen coat color')
            state.red = !state.red
            save('Changed preview shirt')
          },
          'Import decision': importPlan,
        },
      )
  }
}
function importPlan() {
  let raw = prompt(
    'Paste JSON from your session, e.g. {"visit":"shore"} · shore, garden, shrine, home or meadow',
  )
  if (!raw) return
  try {
    let k = JSON.parse(raw).visit
    if (typeof k !== 'string' || !Object.hasOwn(stops, k)) throw Error()
    state.plan = { k, time: now(), from: resident.g.position.toArray() }
    save('Manual import · visit ' + k)
    hint('Visiting ' + k)
  } catch {
    hint('Invalid destination. No changes made.')
  }
}
$('book').onclick = () =>
  show(
    'Island log',
    (saved ? 'Saved on this browser' : 'Storage unavailable') +
      ' · ' +
      state.harvest +
      ' flowers\n' +
      (state.log.join('\n') || 'Your interactions will appear here.'),
    {
      Inhabitant: () => inspect('Inhabitant'),
      Garden: () => inspect('Garden'),
      Cottage: () => inspect('Moon cottage'),
      Shrine: () => inspect('Tide shrine'),
    },
  )
$('help').onclick = () =>
  study
    ? show(
        'Outfit A in motion',
        'Drag to rotate the camera. Pinch or scroll to zoom. Walk runs a short animation on the stone path. The camera icon hides the controls. Tap to restore them.\n\nIsland returns to the timed simulation. The outfit is temporary and has no connection to a live agent.',
      )
    : show(
        'Visitor guide',
        'Drag to rotate. Pinch or use + and − to zoom. Follow tracks the resident. Tap the traveler and choose Portrait for a close-up. Explore adds your green visitor. Tap ground to walk or use WASD.\n\nWater the garden, harvest six flowers and offer them at the shrine. Enter the cottage to leave a local note.\n\nOne day lasts eight minutes. Growth and the simulated route catch up from your clock. No live AI or cloud saves.',
        { Inhabitant: () => inspect('Inhabitant') },
      )
$('photo').onclick = () => {
  document.body.classList.add('photo')
  $('panel').hidden = true
  hint('Tap to restore controls')
}
let fingers = new Map(),
  start,
  drag = false
const gap = () => [...fingers.values()][0].distanceTo([...fingers.values()][1])
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  start = new T.Vector2(e.clientX, e.clientY)
  fingers.set(e.pointerId, start)
  drag = fingers.size > 1
}
canvas.onpointermove = (e) => {
  let old = fingers.get(e.pointerId)
  if (!old) return
  let p = new T.Vector2(e.clientX, e.clientY),
    d = fingers.size === 2 ? gap() : 0
  fingers.set(e.pointerId, p)
  if (d) {
    magnify(d / Math.max(1, gap()))
    return
  }
  if (p.distanceTo(start) > 4) drag = true
  if (drag) {
    yaw -= (p.x - old.x) * 0.008
    if (inside) yaw = T.MathUtils.clamp(yaw, -0.82, 0.82)
    pitch = T.MathUtils.clamp(pitch + (p.y - old.y) * 0.006, 0.04, 1.32)
  }
}
canvas.onpointercancel = (e) => fingers.delete(e.pointerId)
canvas.onpointerup = (e) => {
  fingers.delete(e.pointerId)
  if (drag || fingers.size) return
  if (document.body.classList.contains('photo')) {
    document.body.classList.remove('photo')
    hint('')
    return
  }
  $('panel').hidden = true
  if (study) return
  let ray = new T.Raycaster()
  ray.setFromCamera(
    { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 },
    cam,
  )
  let hit = ray.intersectObjects(inside ? [desk] : picks.filter((g) => g !== desk && g.visible))[0]
  if (hit) {
    let p = hit.object
    while (!p.userData.place) p = p.parent
    return inspect(p.userData.place)
  }
  let pt = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), V())
  if (mode === 'walk' && pt) dest = bound(pt)
  else hint('Explore to walk · Tap the garden, shrine or cottage')
}
function bound(p) {
  if (inside) {
    p.clamp(V(-3.55, 0, -3), V(4, 0, 3.5))
    if (p.x > 1.8 && p.z < 0.4) p.z = 0.4
    if (p.x < -1.7 && p.z < -1.8) p.z = -1.8
    return p
  }
  p.y = 0
  p.clampLength(0, shoreRadius(Math.atan2(p.x, p.z)) - 1.8)
  for (let [x, z, r] of [
    [3.95, -3.45, 2.84],
    [-3, -0.7, 1.1],
    [-3, 3, 1.5],
    [-5.3, 1, 0.65],
    [7.7, 1, 0.55],
    [-2.2, -7, 0.53],
  ]) {
    let diff = p.clone().sub(V(x, 0, z))
    if (!diff.lengthSq()) diff.z = 0.01
    if (diff.length() < r)
      p.copy(
        diff
          .normalize()
          .multiplyScalar(r)
          .add(V(x, 0, z)),
      )
  }
  return p
}
let keys = {}
onkeydown = (e) => (keys[e.key.toLowerCase()] = true)
onkeyup = (e) => (keys[e.key.toLowerCase()] = false)
onblur = () => (keys = {})
const day = new T.Color('#bfefff'),
  night = new T.Color('#191e58')
const noon = new T.Color('#fff9ff')
let lastClock = '',
  lastShadow = -1000,
  prevRoom = null
function frame(ms) {
  let t = now(),
    dt = Math.min(0.1, (ms - prev) / 1000),
    age = Math.max(0, t - state.start)
  prev = ms
  let hours = study ? 10 : (10 + age / 20 + (state.dusk ? 12 : 0)) % 24,
    brightness = T.MathUtils.smoothstep(-cos((hours * pi) / 12), -0.38, 0.38)
  scene.fog.color.copy(night).lerp(day, brightness)
  sun.intensity = inside ? 0.8 : 0.26 + brightness * 1.87
  ambient.intensity = inside ? 2.2 : 0.65 + brightness * 1.28
  ambient.color.set('#829cff').lerp(noon, brightness)
  let clock =
    (brightness > 0.5 ? '<i>☀︎</i>' : '<i>☾</i>') +
    String(Math.floor(hours)).padStart(2, '0') +
    ':' +
    String(Math.floor((hours % 1) * 60)).padStart(2, '0')
  if (clock !== lastClock) $('clock').innerHTML = lastClock = clock
  let plan = state.plan,
    elapsed = plan ? t - plan.time : 1e6,
    custom = elapsed < 60
  let u = plan ? max(0, elapsed - 60) : age + 7,
    i = Math.floor(u / 16) % cycle.length
  let k = custom ? plan.k : cycle[i],
    from = custom
      ? V(...plan.from)
      : plan && u < 16
        ? pos(plan.k)
        : pos(cycle[(i + cycle.length - 1) % cycle.length])
  let f = T.MathUtils.clamp((custom ? elapsed : u % 16) / 7, 0, 1)
  if (study) {
    const walking = study === 'stride'
    const progress = walking ? min(1, (t - started) / 4.0) : 0
    const z = walking ? 1.37 + 3.39 * progress : 3.5
    const x = walking ? pathX(z) : 0.1
    const position = V(x, 0, z)
    if (resetPose) {
      resident.g.position.copy(position)
      resident.step = 0
      resident.g.rotation.y = walking ? -0.46 : -0.11
      resident.pace = walking ? 1 : 0
      resetPose = false
    }
    move(resident, position, t - started, dt)
    resident.head.rotation.x = 0.027
    resident.chest.rotation.x = 0
    $('walkLabel').textContent = progress === 1 ? 'Replay' : 'Walk'
    k = 'meadow'
    f = 1
  } else {
    move(resident, from.lerp(pos(k), f), age, dt)
    if (f === 1)
      resident.g.rotation.y = T.MathUtils.damp(
        resident.g.rotation.y,
        k === 'garden' || k === 'shrine' ? -1.6 : k === 'home' ? 2.8 : -0.19,
        6,
        dt,
      )
    if (f === 1 && k === 'garden') {
      resident.chest.rotation.x = 0.27 + 0.13 * sin(age * 2)
      resident.joints[0].elbow.rotation.x = -0.91 + 0.28 * sin(age * 2)
      resident.head.rotation.x = 0.32
    } else {
      resident.chest.rotation.x = 0
      resident.head.rotation.x = 0
    }
  }
  const note = (custom ? 'Imported · ' : '') + (f < 1 ? 'Walking to ' + k : stops[k][2])
  if ($('action').textContent !== note) $('action').textContent = note
  resident.coat.color.set(wardrobe.coat ?? (!study && state.red ? '#ac2951' : '#fff3db'))
  if (mode === 'walk') {
    let p = visitor.g.position.clone(),
      dir = V(+!!keys.d - !!keys.a, 0, +!!keys.s - !!keys.w)
    p.y = 0
    if (dir.length()) {
      dest = null
      p.add(
        dir
          .normalize()
          .applyAxisAngle(V(0, 1, 0), yaw)
          .multiplyScalar(dt * 4),
      )
    } else if (dest)
      p.add(
        dest
          .clone()
          .sub(p)
          .clampLength(0, dt * 4),
      )
    move(visitor, bound(p), age, dt)
  }
  let center =
    mode === 'orbit'
      ? V(0, 1.52, 0.2)
      : (mode === 'follow' ? resident : visitor).g.position.clone().add(V(0, 1.05, 0))
  if (study) center.y -= 0.089
  if (portrait) {
    const close = T.MathUtils.smoothstep(zoom, 0.19, 0.66)
    const target = resident.head.getWorldPosition(V())
    target.y -= 0.137
    center.lerp(target, 1 - close)
  }
  const azimuth =
    study === 'stride'
      ? yaw + 0.544 * T.MathUtils.smoothstep(resident.g.position.z, 2.73, 5.75)
      : portrait
        ? yaw + resident.g.rotation.y
        : yaw
  focus.lerp(center, portrait ? 1 : ms < 100 ? 1 : 1 - Math.exp(-dt * 8))
  let r = (mode === 'orbit' ? 11.9 : inside ? 7.8 : 5.45) * zoom * (cam.aspect < 0.8 ? 1.14 : 1)
  cam.position
    .copy(focus)
    .add(V(sin(azimuth) * cos(pitch), sin(pitch), cos(azimuth) * cos(pitch)).multiplyScalar(r))
  cam.lookAt(focus)
  // Remove blocking scenery only along the line between lens and subject.
  const sight = cam.position.clone().sub(focus)
  const blocked = (point, radius, top) => {
    const v = point.clone().sub(focus)
    const t = (v.x * sight.x + v.z * sight.z) / max(0.001, sight.x * sight.x + sight.z * sight.z)
    if (t <= 0 || t >= 1.17 || focus.y + t * sight.y > top) return false
    return hypot(v.x - t * sight.x, v.z - t * sight.z) < radius
  }
  home.visible = !blocked(home.position, 2.68, 6.8)
  for (const tree of trees)
    tree.visible = !blocked(tree.position, 2.65 * tree.scale.x, 5.9 * tree.scale.x)
  shrine.visible = !blocked(shrine.position, 1.25, 3.22)
  if (inside) bookcase.visible = cam.position.x > -3.95
  renderer.shadowMap.autoUpdate = false
  if (ms - lastShadow > 180 || prevRoom !== inside) {
    renderer.shadowMap.needsUpdate = true
    lastShadow = ms
    prevRoom = inside
  }
  weather(age, brightness)
  renderer.render(scene, cam)
  requestAnimationFrame(frame)
}
function viewStudy(view) {
  interior(false)
  study = view
  document.body.classList.toggle('study', !!study)
  if (!study) {
    focus.set(0, 1.52, 0.2)
    resident.g.position.set(0, 0, 0)
    return
  }
  modeSet('follow')
  portrait = true
  pitch = view === 'bust' ? 0.044 : 0.088
  yaw = view === 'stride' ? 0.045 : view === 'bust' ? -0.33 : -0.107
  zoom = view === 'bust' ? 0.212 : cam.aspect < 0.8 ? 0.514 : innerHeight < 530 ? 0.69 : 0.622
  started = now()
  resetPose = true
  for (let item of ['figure', 'bust', 'stride']) {
    $(item).classList.toggle('on', item === view)
    $(item).setAttribute('aria-pressed', String(item === view))
  }
}
for (let item of ['figure', 'bust', 'stride']) $(item).onclick = () => viewStudy(item)
$('isle').onclick = () => viewStudy('')
$('return').onclick = () => viewStudy('figure')
viewStudy('figure')
requestAnimationFrame(frame)
