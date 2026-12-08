import * as THREE from 'three'
import { clamp, fbm, ridged, smoothstep, mulberry32, lerp } from './math'

// ── Terrain ──────────────────────────────────────────────────
// A valley floor (the orchard) ringed by Himalayan ridges.
const VALLEY_CENTER_Z = 60
export function mountainMask(x, z) {
  const r = Math.hypot(x * 0.85, z - VALLEY_CENTER_Z)
  return smoothstep(250, 720, r)
}
export function terrainHeight(x, z) {
  const r0 = Math.hypot(x, z)
  const roll = smoothstep(8, 34, r0)
  let h = fbm(x * 0.022 + 3.1, z * 0.022 - 1.7, 4) * 4.2 * roll
  const r = Math.hypot(x * 0.85, z - VALLEY_CENTER_Z)
  h += smoothstep(60, 240, r) * 22
  const m = mountainMask(x, z)
  if (m > 0) h += m * (ridged(x * 0.0036 + 11, z * 0.0036 - 4, 6) * 230 * m + 30 * m + fbm(x * 0.012, z * 0.012, 3) * 18)
  // flatten a road bed
  const rd = x > 0 || x < -42 || z < -16 || z > 205 ? 99 : roadDistance(x, z)
  if (rd < 6) {
    const k = smoothstep(6, 2, rd)
    h = lerp(h, roadBedHeight(x, z), k)
  }
  return h
}

// ── Road ─────────────────────────────────────────────────────
const roadPts2 = [
  [-11, -8], [-9.6, 2], [-10.5, 12], [-7, 24], [-14, 40], [-8, 58], [-19, 80],
  [-10, 104], [-24, 132], [-12, 160], [-30, 196],
]
const rawCurve = new THREE.CatmullRomCurve3(roadPts2.map(([x, z]) => new THREE.Vector3(x, 0, z)))
const roadSamples = rawCurve.getSpacedPoints(400)
function baseHeight(x, z) {
  // terrain without the road flattening (used to set the road bed)
  const r0 = Math.hypot(x, z)
  let h = fbm(x * 0.022 + 3.1, z * 0.022 - 1.7, 4) * 4.2 * smoothstep(8, 34, r0)
  const r = Math.hypot(x * 0.85, z - VALLEY_CENTER_Z)
  h += smoothstep(60, 240, r) * 22
  return h
}
export function roadDistance(x, z) {
  let best = 1e9
  for (let i = 0; i < roadSamples.length; i += 2) {
    const s = roadSamples[i]
    const d = (s.x - x) ** 2 + (s.z - z) ** 2
    if (d < best) best = d
  }
  return Math.sqrt(best)
}
function roadBedHeight(x, z) {
  return baseHeight(x, z) - 0.05
}
roadSamples.forEach((p) => (p.y = baseHeight(p.x, p.z) + 0.04))
export const roadCurve = new THREE.CatmullRomCurve3(roadSamples)
export const ROAD_WIDTH = 3.4

// ── Key places ───────────────────────────────────────────────
export const STATION = new THREE.Vector3(-4.4, 0, 3.2) // packing table
export const TABLE_TOP = 0.86
export const TRUCK_PARK_U = 0.044
export const HERO_SPOT = new THREE.Vector3(5.6, 0, 3.4)

export function truckAt(u) {
  const p = roadCurve.getPointAt(clamp(u, 0, 1))
  const t = roadCurve.getTangentAt(clamp(u, 0, 1))
  return { pos: p, heading: Math.atan2(t.x, t.z) }
}

// ── Orchard layout ───────────────────────────────────────────
export function orchardLayout(quality) {
  const rng = mulberry32(42)
  const out = []
  const step = 6.6
  const ext = quality === 'low' ? { x: 26, z0: -33, z1: 24 } : { x: 40, z0: -52, z1: 38 }
  for (let x = -ext.x; x <= ext.x; x += step) {
    for (let z = ext.z0; z <= ext.z1; z += step) {
      const px = x + (rng() - 0.5) * 1.2
      const pz = z + (rng() - 0.5) * 1.2
      const variant = Math.floor(rng() * 3)
      const scale = 0.85 + rng() * 0.3
      const rot = rng() * Math.PI * 2
      if (Math.hypot(px, pz) < 6.2) continue
      if (Math.hypot(px - STATION.x, pz - STATION.z) < 4.2) continue
      if (roadDistance(px, pz) < 5) continue
      if (Math.hypot(px - HERO_SPOT.x, pz - HERO_SPOT.z) < 3) continue
      out.push({ x: px, z: pz, y: terrainHeight(px, pz), variant, scale, rot })
    }
  }
  return out
}

// ── Procedural apple tree data ──────────────────────────────
/**
 * Returns branches [{start, dir, len, r0, r1, depth, parent, at}]
 * and clusters [{branch, offset (Vector3 relative to branch tip), radius}]
 * Positions are for a fully grown tree; growth is applied at render time.
 */
export function makeTreeData(seed, opts = {}) {
  const rng = mulberry32(seed)
  const branches = []
  const clusters = []
  const trunkLen = (opts.trunk ?? 1.25) + rng() * 0.25
  const lean = new THREE.Vector3((rng() - 0.5) * 0.12, 1, (rng() - 0.5) * 0.12).normalize()
  branches.push({ start: new THREE.Vector3(), dir: lean, len: trunkLen, r0: 0.15, r1: 0.1, depth: 0, parent: -1, at: 0 })
  const nScaff = 4 + Math.floor(rng() * 2)
  const up = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i < nScaff; i++) {
    const az = (i / nScaff) * Math.PI * 2 + rng() * 0.6
    const tilt = 0.6 + rng() * 0.35
    const dir = new THREE.Vector3(Math.sin(az) * Math.sin(tilt), Math.cos(tilt), Math.cos(az) * Math.sin(tilt)).normalize()
    const at = 0.72 + rng() * 0.28
    const len = 1.45 + rng() * 0.6
    const start = lean.clone().multiplyScalar(trunkLen * at)
    const bi = branches.push({ start, dir, len, r0: 0.085, r1: 0.05, depth: 1, parent: 0, at }) - 1
    const nSub = 2 + Math.floor(rng() * 2)
    for (let j = 0; j < nSub; j++) {
      const sat = 0.45 + rng() * 0.55
      const sdir = dir.clone().add(new THREE.Vector3((rng() - 0.5) * 1.1, 0.35 + rng() * 0.6, (rng() - 0.5) * 1.1)).normalize()
      const slen = 0.75 + rng() * 0.55
      const sstart = start.clone().addScaledVector(dir, len * sat)
      const si = branches.push({ start: sstart, dir: sdir, len: slen, r0: 0.05, r1: 0.022, depth: 2, parent: bi, at: sat }) - 1
      clusters.push({ branch: si, offset: new THREE.Vector3((rng() - 0.5) * 0.3, 0.1 + rng() * 0.2, (rng() - 0.5) * 0.3), radius: 0.72 + rng() * 0.32 })
    }
    clusters.push({ branch: bi, offset: new THREE.Vector3(0, 0.15, 0), radius: 0.8 + rng() * 0.3 })
    // inner cluster along scaffold for fuller canopy
    clusters.push({ branch: bi, offset: dir.clone().multiplyScalar(-len * 0.45).add(new THREE.Vector3(0, 0.35, 0)), radius: 0.65 + rng() * 0.2 })
  }
  // crown top cluster
  clusters.push({ branch: 0, offset: new THREE.Vector3(0, 1.4, 0), radius: 0.85 })
  return { branches, clusters, seed }
}

/** world-space branch starts and cluster centres for a fully grown tree */
export function treeFullPositions(data) {
  const tips = data.branches.map((b) => b.start.clone().addScaledVector(b.dir, b.len))
  const centres = data.clusters.map((c) => tips[c.branch].clone().add(c.offset))
  return { tips, centres }
}

/** Points on a cluster's surface for fruit / blossoms */
export function clusterPoints(data, count, seed, { radiusK = 0.9, lowBias = 0.4 } = {}) {
  const rng = mulberry32(seed)
  const { centres } = treeFullPositions(data)
  const pts = []
  for (let i = 0; i < count; i++) {
    const ci = Math.floor(rng() * centres.length)
    const c = data.clusters[ci]
    const u = rng() * 2 - 1
    let y = u
    if (rng() < lowBias) y = -Math.abs(y) * 0.7 // apples hang lower
    const th = rng() * Math.PI * 2
    const s = Math.sqrt(1 - y * y)
    const n = new THREE.Vector3(s * Math.cos(th), y, s * Math.sin(th))
    pts.push({ cluster: ci, local: n.multiplyScalar(c.radius * radiusK * (0.85 + rng() * 0.2)), rand: rng() })
  }
  return pts
}

export const STORY_TREE = makeTreeData(7, { trunk: 1.15 })
const _full = treeFullPositions(STORY_TREE)
export const STORY_FRUITS = clusterPoints(STORY_TREE, 64, 77, { radiusK: 1.0, lowBias: 0.7 }).map((f) => ({
  ...f,
  world: _full.centres[f.cluster].clone().add(f.local),
}))
