import * as THREE from 'three'
import { clamp, ease, eseg, lerp, seg } from './math'
import { HERO_SPOT, STATION, STORY_TREE, STORY_FRUITS, TRUCK_PARK_U, treeFullPositions, truckAt } from './world'

export { store, TOTAL, scenes } from './store'
import { store, TOTAL } from './store'

// ── Places derived from the world ────────────────────────────
const park = truckAt(TRUCK_PARK_U)
const fwd = new THREE.Vector3(Math.sin(park.heading), 0, Math.cos(park.heading))
const side = new THREE.Vector3(fwd.z, 0, -fwd.x)
export const TRUCK_REAR = park.pos.clone().addScaledVector(fwd, -2.75).addScaledVector(side, 0.0)
const TABLE_BACK = new THREE.Vector3(STATION.x + 0.15, 0, STATION.z - 0.85)
const TABLE_FRONT = new THREE.Vector3(STATION.x - 0.3, 0, STATION.z + 0.8)
const WAVE_SPOT = park.pos.clone().addScaledVector(side, -3.2).addScaledVector(fwd, 1.2)

const polar = (r, a) => [r * Math.sin(a), r * Math.cos(a)]

// ── Farmer route (scroll-driven) ─────────────────────────────
const route = [
  [0, HERO_SPOT.x, HERO_SPOT.z],
  [0.92, HERO_SPOT.x, HERO_SPOT.z],
  [1.12, 1.0, 0.35],
  [1.98, 1.0, 0.35],
]
for (let i = 0; i <= 6; i++) {
  const t = i / 6
  route.push([2.06 + t * 0.42, ...polar(1.45, 0.3 + t * 2.1)])
}
route.push([2.56, ...polar(1.55, 2.6)], [2.98, ...polar(1.55, 2.6)])
route.push([3.14, ...polar(2.7, 1.62)], [3.98, ...polar(2.7, 1.62)])
for (let i = 0; i <= 6; i++) {
  const t = i / 6
  route.push([4.1 + t * 0.8, ...polar(1.5, 0.9 + t * 1.8)])
}
route.push([5.42, ...polar(1.5, 2.7)], [5.56, 1.45, 0.95], [5.98, 1.45, 0.95])
route.push([6.13, TABLE_BACK.x, TABLE_BACK.z], [7.0, TABLE_BACK.x, TABLE_BACK.z])
route.push([7.03, TABLE_FRONT.x, TABLE_FRONT.z])
route.push([7.15, TRUCK_REAR.x - side.x * 0.0, TRUCK_REAR.z], [7.18, TRUCK_REAR.x, TRUCK_REAR.z])
route.push([7.28, TABLE_FRONT.x, TABLE_FRONT.z], [7.3, TABLE_FRONT.x, TABLE_FRONT.z])
route.push([7.4, TRUCK_REAR.x, TRUCK_REAR.z], [7.43, TRUCK_REAR.x, TRUCK_REAR.z])
route.push([7.52, WAVE_SPOT.x, WAVE_SPOT.z], [8, WAVE_SPOT.x, WAVE_SPOT.z])

// cumulative distances for scroll-driven walk cycle
const routeDist = [0]
for (let i = 1; i < route.length; i++) {
  routeDist.push(routeDist[i - 1] + Math.hypot(route[i][1] - route[i - 1][1], route[i][2] - route[i - 1][2]))
}

function farmerPos(p) {
  for (let i = 1; i < route.length; i++) {
    if (p <= route[i][0]) {
      const a = route[i - 1], b = route[i]
      const t = seg(p, a[0], b[0])
      const len = routeDist[i] - routeDist[i - 1]
      const moving = len > 0.05
      const tt = moving ? smoothMove(t) : t
      return {
        x: lerp(a[1], b[1], tt),
        z: lerp(a[2], b[2], tt),
        dist: routeDist[i - 1] + len * tt,
        dx: b[1] - a[1],
        dz: b[2] - a[2],
        moving: moving && t > 0.001 && t < 0.999,
      }
    }
  }
  const l = route[route.length - 1]
  return { x: l[1], z: l[2], dist: routeDist[routeDist.length - 1], dx: 0, dz: 0, moving: false }
}
const smoothMove = (t) => t * t * (3 - 2 * t)

const actions = [
  [0.92, 'admire', 'apple'],
  [1.12, 'walk', 'shovel'],
  [1.36, 'dig', 'shovel'],
  [1.48, 'plant', 'sapling'],
  [1.72, 'cover', null],
  [2.0, 'water', 'can'],
  [2.52, 'scatter', 'sack'],
  [3.0, 'water', 'can'],
  [4.0, 'lookup', null],
  [5.0, 'inspect', null],
  [5.56, 'idle', null],
  [6.0, 'pick', null],
  [6.13, 'carry', 'basket'],
  [7.02, 'sort', null],
  [7.17, 'carry', 'box'],
  [7.28, 'idle', null],
  [7.4, 'carry', 'box'],
  [7.5, 'idle', null],
  [9, 'wave', null],
]

// Where the farmer looks when standing still
function faceTarget(p) {
  if (p < 0.92) return null // faces camera (set below)
  if (p >= 6.13 && p < 7.02) return [STATION.x + 0.15, STATION.z + 2]
  if (p >= 7.15 && p < 7.19) return [park.pos.x, park.pos.z]
  if (p >= 7.4 && p < 7.45) return [park.pos.x, park.pos.z]
  if (p >= 7.45) return [park.pos.x + fwd.x * 6, park.pos.z + fwd.z * 6]
  if (p >= 7.0) return [STATION.x, STATION.z]
  return [0, 0]
}

/** Story tree: the apples within the farmer's reach that get picked */
export const PICK_REACH = 2.55

/** Everything the 3D scene needs for a given progress value */
export function computeState(p) {
  const s = {}
  // Story tree
  s.planted = p >= 1.47
  s.growth = s.planted ? 0.035 + 0.965 * eseg(p, 2.04, 2.96) : 0
  s.bloom = eseg(p, 3.06, 3.62) * (1 - eseg(p, 4.02, 4.6))
  s.petalFall = seg(p, 4.0, 4.75)
  s.fruit = p < 4.2 ? 0 : 0.5 * eseg(p, 4.25, 4.95) + 0.5 * eseg(p, 5.0, 5.45)
  s.ripe = eseg(p, 5.02, 5.5)
  s.picked = seg(p, 5.58, 5.97)
  // Background orchard
  s.oFruit = p < 2 ? 1 - eseg(p, 0.7, 1.15) : s.fruit
  s.oRipe = p < 2 ? 1 : s.ripe
  s.oBloom = s.bloom
  // Soil & planting
  s.hole = eseg(p, 1.14, 1.34) * (1 - eseg(p, 1.52, 1.7))
  s.mound = eseg(p, 1.14, 1.34) * (1 - eseg(p, 1.52, 1.7))
  s.ring = p > 1.5 ? 1 - eseg(p, 2.6, 3.2) : 0
  s.water = (p > 1.74 && p < 2.0) || (p > 2.55 && p < 3.0)
  s.heroBasket = p < 0.98
  // Harvest basket (on ground while picking, carried, then on the table)
  s.pickBasket = p >= 5.0 && p < 6.0
  s.basketFill = Math.round(seg(p, 5.58, 5.97) * 24)
  // Packing
  s.sort = seg(p, 6.15, 6.86)
  s.tableBasket = p >= 6.13
  s.flaps = eseg(p, 6.84, 6.96)
  s.boxA = p < 7.02 ? 'table' : p < 7.17 ? 'carried' : 'truck'
  s.boxB = p < 7.28 ? 'table' : p < 7.4 ? 'carried' : 'truck'
  // Truck
  s.truckU = TRUCK_PARK_U + (1 - TRUCK_PARK_U) * eseg(p, 7.46, 8.0) * 0.6
  // Farmer
  const fp = farmerPos(p)
  s.farmer = fp
  let action = 'idle', prop = null
  for (const [end, a, pr] of actions) {
    if (p < end) { action = a; prop = pr; break }
  }
  s.action = action
  s.prop = prop
  const ft = faceTarget(p)
  if (fp.moving) s.face = Math.atan2(fp.dx, fp.dz)
  else if (ft) s.face = Math.atan2(ft[0] - fp.x, ft[1] - fp.z)
  else s.face = 0.55
  // Light & season
  s.sunElev = p < 1 ? lerp(24, 30, p) : p < 6 ? lerp(30, 46, seg(p, 1, 4)) - seg(p, 4, 6) * 6 : lerp(40, 15, seg(p, 6, 8))
  s.sunAzim = lerp(-38, -62, seg(p, 0, 8))
  s.warmth = p < 1 ? 0.35 : seg(p, 6.2, 8) * 0.9 + (p > 5 && p < 6.2 ? 0.2 : 0)
  s.focus = p < 6.05 ? [0, 0] : [STATION.x - 2, STATION.z + 1.5]
  return s
}

// ── Camera path ──────────────────────────────────────────────
const { centres } = treeFullPositions(STORY_TREE)
// Close-up: an apple on the outside of the canopy, facing the camera's side of the tree
const APPLE_SIDE = new THREE.Vector3(0.75, 0, 0.66).normalize()
let closeApple = STORY_FRUITS[0].world
{
  let best = -1e9
  STORY_FRUITS.forEach((f) => {
    const w = f.world
    if (w.y < 1.6 || w.y > 2.7) return
    const score = w.x * APPLE_SIDE.x + w.z * APPLE_SIDE.z - Math.abs(w.y - 2.1) * 0.5
    if (score > best) { best = score; closeApple = w }
  })
}
export const CLOSEUP = closeApple.clone()
const CLOSEUP_DIR = new THREE.Vector3(closeApple.x, 0, closeApple.z).normalize().lerp(APPLE_SIDE, 0.5).normalize().add(new THREE.Vector3(0, 0.18, 0)).normalize()
const CLOSEUP_CAM = CLOSEUP.clone().addScaledVector(CLOSEUP_DIR, 1.15)

const V = (x, y, z) => new THREE.Vector3(x, y, z)
function buildKeys() {
  const k = []
  const add = (p, pos, tgt) => k.push({ p, pos, tgt })
  add(0.0, V(6.6, 2.15, 11.6), V(-0.5, 5.2, -40))
  add(0.6, V(6.2, 2.0, 10.2), V(-0.5, 4.6, -40))
  add(1.0, V(-1.6, 1.55, 4.2), V(0.45, 0.75, 0))
  add(1.35, V(-1.5, 1.4, 3.6), V(0.4, 0.6, 0))
  add(1.6, V(-1.2, 1.15, 2.9), V(0.3, 0.45, 0))
  add(2.0, V(-1.6, 1.5, 3.7), V(0.4, 0.7, 0))
  add(2.5, V(5.2, 2.3, 6.4), V(0, 1.4, 0))
  add(3.0, V(6.6, 2.8, 6.0), V(0, 2.1, 0))
  for (let i = 1; i <= 6; i++) {
    const t = i / 6
    const a = 0.83 + t * 1.8
    const r = lerp(8.8, 6.4, t)
    add(3.0 + t, V(r * Math.sin(a), lerp(2.8, 3.3, Math.sin(t * Math.PI)), r * Math.cos(a)), V(0, 2.2, 0))
  }
  add(4.45, V(5.6, 2.2, 3.4), V(0.4, 2.0, 0))
  const cu = CLOSEUP
  add(4.85, CLOSEUP_CAM.clone().add(CLOSEUP_DIR.clone().multiplyScalar(1.1)), cu.clone())
  add(5.05, CLOSEUP_CAM.clone(), cu.clone())
  add(5.38, CLOSEUP_CAM.clone().addScaledVector(CLOSEUP_DIR, -0.12).add(V(0, 0.05, 0)), cu.clone().add(V(0, -0.04, 0)))
  add(5.62, V(2.9, 1.85, 4.7), V(0.8, 1.45, 0.4))
  add(6.0, V(3.2, 1.8, 4.9), V(0.9, 1.15, 0.5))
  const S = STATION
  add(6.18, V(S.x + 2.9, 2.2, S.z + 4.4), V(S.x - 0.1, 0.95, S.z))
  add(6.6, V(S.x + 2.0, 1.85, S.z + 3.1), V(S.x - 0.3, 0.9, S.z))
  add(6.95, V(S.x + 1.6, 1.75, S.z + 2.6), V(S.x - 0.5, 0.95, S.z))
  add(7.08, V(S.x + 3.0, 2.3, S.z + 5.6), V(-7.0, 1.0, 3.6))
  add(7.38, V(-2.6, 2.5, 10.4), V(-9.0, 1.1, 4.8))
  // follow the truck as it leaves
  const samples = [7.5, 7.62, 7.74, 7.86, 8.0]
  samples.forEach((p, i) => {
    const t = i / (samples.length - 1)
    const u = TRUCK_PARK_U + (1 - TRUCK_PARK_U) * ease(seg(p, 7.46, 8.0)) * 0.6
    const { pos, heading } = truckAt(u)
    const f = V(Math.sin(heading), 0, Math.cos(heading))
    const sd = V(f.z, 0, -f.x)
    const camPos = pos.clone()
      .addScaledVector(f, -lerp(10, 40, t))
      .addScaledVector(sd, lerp(5, 9, t))
      .add(V(0, lerp(3.5, 14, ease(t)), 0))
    const tgt = pos.clone().addScaledVector(f, lerp(8, 70, ease(t))).add(V(0, lerp(1, 5, ease(t)), 0))
    add(p, camPos, tgt)
  })
  return k
}
const keys = buildKeys()

function hermite(arr, p, field, out) {
  if (p <= arr[0].p) return out.copy(arr[0][field])
  const n = arr.length
  if (p >= arr[n - 1].p) return out.copy(arr[n - 1][field])
  let i = 0
  while (arr[i + 1].p < p) i++
  const k0 = arr[Math.max(0, i - 1)], k1 = arr[i], k2 = arr[i + 1], k3 = arr[Math.min(n - 1, i + 2)]
  const dt = k2.p - k1.p
  const t = (p - k1.p) / dt
  const m1 = k2[field].clone().sub(k0[field]).multiplyScalar(dt / Math.max(1e-4, k2.p - k0.p))
  const m2 = k3[field].clone().sub(k1[field]).multiplyScalar(dt / Math.max(1e-4, k3.p - k1.p))
  const t2 = t * t, t3 = t2 * t
  const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2
  return out.copy(k1[field]).multiplyScalar(h00)
    .addScaledVector(m1, h10)
    .addScaledVector(k2[field], h01)
    .addScaledVector(m2, h11)
}

export function cameraAt(p, pos, tgt) {
  hermite(keys, clamp(p, 0, TOTAL), 'pos', pos)
  hermite(keys, clamp(p, 0, TOTAL), 'tgt', tgt)
}

/** Camera positions along the path (for keeping trees out of the way) */
export function cameraSamples() {
  const out = []
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3()
  for (let p = 0; p <= 7.5; p += 0.02) {
    cameraAt(p, pos, tgt)
    for (const k of [1, 1.25]) {
      const c = tgt.clone().add(pos.clone().sub(tgt).multiplyScalar(k))
      out.push({ c, t: tgt.clone() })
    }
  }
  return out
}
