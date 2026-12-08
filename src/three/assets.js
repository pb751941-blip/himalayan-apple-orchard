import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { mulberry32 } from '../lib/math'
import { treeFullPositions } from '../lib/world'

// ── Shared uniforms ──────────────────────────────────────────
export const shared = {
  uTime: { value: 0 },
  uWind: { value: 1 },
}

/**
 * Patch a built-in material with wind sway and/or a growth scale.
 * weight: 'height' (grass: sway grows with local y), 'leaf' (uniform + flutter), 'none'
 */
export function patchMaterial(material, { wind = 0, weight = 'leaf', grow = null, key = '', nearFade = 0 } = {}) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = shared.uTime
    sh.uniforms.uWind = shared.uWind
    if (grow) sh.uniforms.uGrow = grow
    let head = 'uniform float uTime;\nuniform float uWind;\n'
    if (grow) head += 'uniform float uGrow;\n'
    if (nearFade) head += 'varying vec3 vNearWP;\n'
    const w = weight === 'height' ? 'pow(max(position.y,0.0),2.0)' : '1.0'
    sh.vertexShader = head + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      ${grow ? 'transformed *= uGrow;' : ''}
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      wp = modelMatrix * wp;
      float ph = wp.x * 0.31 + wp.z * 0.27;
      float sway = (sin(uTime * 1.6 + ph) * 0.6 + sin(uTime * 2.9 + ph * 1.9) * 0.25) * uWind * ${wind.toFixed(4)} * ${w};
      ${weight === 'leaf' ? 'sway += sin(uTime * 7.0 + position.x * 23.0 + position.z * 17.0) * 0.012 * uWind;' : ''}
      transformed.x += sway;
      transformed.z += sway * 0.55;
      ${nearFade ? 'vNearWP = wp.xyz;' : ''}`,
    )
    if (nearFade) {
      sh.fragmentShader = 'varying vec3 vNearWP;\n' + sh.fragmentShader.replace(
        'void main() {',
        `void main() {
        float nfD = distance(vNearWP, cameraPosition) / ${nearFade.toFixed(2)};
        if (nfD < 1.0) {
          float nfN = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          if (nfN > nfD * nfD) discard;
        }`,
      )
    }
  }
  material.customProgramCacheKey = () => `patch-${wind}-${weight}-${grow ? 'g' : ''}-${nearFade}-${key}`
  return material
}

// ── Canvas textures ──────────────────────────────────────────
function canvasTex(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

let _leafTex
export function leafTexture() {
  if (_leafTex) return _leafTex
  _leafTex = canvasTex(256, 256, (g, w, h) => {
    const rng = mulberry32(3)
    const leaf = (x, y, len, wid, rot, col) => {
      g.save(); g.translate(x, y); g.rotate(rot)
      const gr = g.createLinearGradient(-wid, 0, wid, 0)
      gr.addColorStop(0, col[0]); gr.addColorStop(0.5, col[1]); gr.addColorStop(1, col[0])
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(wid, -len * 0.25, wid * 0.8, -len * 0.8, 0, -len)
      g.bezierCurveTo(-wid * 0.8, -len * 0.8, -wid, -len * 0.25, 0, 0)
      g.fill()
      g.strokeStyle = 'rgba(220,240,170,0.35)'; g.lineWidth = 1.4
      g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -len * 0.92); g.stroke()
      g.restore()
    }
    const cols = [['#2f5a1e', '#5f9634'], ['#36662a', '#79a843'], ['#284d1b', '#4e8a2c'], ['#3d6d22', '#8bb54b']]
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + rng() * 0.4
      leaf(w / 2 + Math.cos(a) * 20, h / 2 + Math.sin(a) * 20, 95 + rng() * 25, 32 + rng() * 8, a + Math.PI / 2, cols[i % 4])
    }
  })
  return _leafTex
}

let _kraft
export function kraftTexture() {
  if (_kraft) return _kraft
  _kraft = canvasTex(512, 320, (g, w, h) => {
    g.fillStyle = '#c39565'; g.fillRect(0, 0, w, h)
    const rng = mulberry32(9)
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(90,60,30,0.08)' : 'rgba(255,240,210,0.08)'
      g.fillRect(rng() * w, rng() * h, 1 + rng() * 6, 1)
    }
    // apple stamp
    g.save(); g.translate(w / 2, h / 2 - 22)
    g.fillStyle = '#a3171d'
    g.beginPath(); g.arc(-16, 8, 34, 0, Math.PI * 2); g.arc(16, 8, 34, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#2c5a24'
    g.beginPath(); g.ellipse(14, -34, 16, 7, -0.5, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#4a3020'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -20); g.lineTo(4, -42); g.stroke()
    g.restore()
    g.fillStyle = '#5a3a22'
    g.font = '700 30px Georgia, serif'; g.textAlign = 'center'
    g.fillText('HIMALAYAN APPLES', w / 2, h - 66)
    g.font = '20px Georgia, serif'
    g.fillText('Grown in Manali · Handle with care', w / 2, h - 34)
  })
  return _kraft
}

let _dot
export function dotTexture() {
  if (_dot) return _dot
  _dot = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  })
  return _dot
}

let _wood
export function woodTexture() {
  if (_wood) return _wood
  _wood = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#8a5a34'; g.fillRect(0, 0, w, h)
    const rng = mulberry32(5)
    for (let i = 0; i < 120; i++) {
      const y = rng() * h
      g.strokeStyle = rng() > 0.5 ? 'rgba(60,35,18,0.25)' : 'rgba(190,140,90,0.18)'
      g.lineWidth = 0.5 + rng() * 2
      g.beginPath(); g.moveTo(0, y)
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 2.5)
      g.stroke()
    }
    for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(40,22,10,0.55)'; g.fillRect(0, (i * h) / 4 - 1, w, 2) }
  })
  _wood.wrapS = _wood.wrapT = THREE.RepeatWrapping
  return _wood
}

// ── Geometry builders ────────────────────────────────────────
const ni = (g) => (g.index ? g.toNonIndexed() : g)
export function appleGeometry(radius = 0.06, segs = 20) {
  const prof = [[0, -0.74], [0.2, -0.84], [0.48, -0.8], [0.76, -0.56], [0.94, -0.18], [0.99, 0.18], [0.92, 0.52], [0.72, 0.78], [0.42, 0.9], [0.16, 0.8], [0, 0.66]]
  const body = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x * radius, y * radius)), segs)
  const pos = body.attributes.position
  const col = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i) / radius, z = pos.getZ(i)
    const a = Math.atan2(z, x)
    const streak = 0.86 + 0.14 * Math.sin(a * 11 + y * 2.5) * Math.sin(a * 3.7 + 1)
    const shoulder = y > 0.6 ? 0.85 : 1
    const v = streak * shoulder
    col[i * 3] = v; col[i * 3 + 1] = v; col[i * 3 + 2] = v
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const stem = new THREE.CylinderGeometry(radius * 0.05, radius * 0.07, radius * 0.55, 5)
  stem.rotateZ(0.25)
  stem.translate(radius * 0.06, radius * 0.95, 0)
  const sc = new Float32Array(stem.attributes.position.count * 3).fill(0.18)
  stem.setAttribute('color', new THREE.BufferAttribute(sc, 3))
  const g = mergeGeometries([body, stem])
  g.computeVertexNormals()
  return g
}

export function blossomGeometry(size = 0.05, flowers = 2, seed = 1) {
  const rng = mulberry32(seed)
  const parts = []
  for (let f = 0; f < flowers; f++) {
    const petals = []
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const shape = new THREE.Shape()
      shape.moveTo(0, 0)
      shape.bezierCurveTo(size * 0.45, size * 0.2, size * 0.45, size * 0.9, 0, size)
      shape.bezierCurveTo(-size * 0.45, size * 0.9, -size * 0.45, size * 0.2, 0, 0)
      const g = new THREE.ShapeGeometry(shape, 3)
      g.rotateX(-1.2)
      g.rotateY(a)
      petals.push(g)
    }
    const centre = new THREE.SphereGeometry(size * 0.16, 5, 4)
    centre.translate(0, size * 0.12, 0)
    let g = mergeGeometries([...petals.map((p) => ni(p)), ni(centre)])
    const pos = g.attributes.position
    const col = new Float32Array(pos.count * 3)
    const centreStart = pos.count - ni(centre).attributes.position.count
    for (let i = 0; i < pos.count; i++) {
      if (i >= centreStart) { col[i * 3] = 1; col[i * 3 + 1] = 0.85; col[i * 3 + 2] = 0.35; continue }
      const d = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)) / size
      const pink = Math.max(0, 1 - d * 1.6)
      col[i * 3] = 1; col[i * 3 + 1] = 0.97 - pink * 0.35; col[i * 3 + 2] = 0.97 - pink * 0.22
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.rotateX((rng() - 0.5) * 1.2)
    g.rotateZ((rng() - 0.5) * 1.2)
    g.translate((rng() - 0.5) * size * 2.2, (rng() - 0.5) * size * 1.4, (rng() - 0.5) * size * 2.2)
    parts.push(g)
  }
  const out = mergeGeometries(parts)
  out.computeVertexNormals()
  return out
}

/** Many leaf cards scattered through a sphere shell (one canopy cluster) */
export function leafCardsGeometry(count, radius, seed, cardSize = 0.42) {
  const rng = mulberry32(seed)
  const pos = [], uv = [], col = [], idx = []
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3()
  const corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]
  for (let i = 0; i < count; i++) {
    const u = rng() * 2 - 1, th = rng() * Math.PI * 2, s = Math.sqrt(1 - u * u)
    const r = radius * Math.cbrt(0.25 + rng() * 0.75)
    const c = new THREE.Vector3(s * Math.cos(th) * r, u * r * 0.82, s * Math.sin(th) * r)
    e.set(rng() * Math.PI, rng() * Math.PI * 2, rng() * Math.PI)
    q.setFromEuler(e)
    const sz = cardSize * (0.75 + rng() * 0.5)
    const shade = 0.72 + rng() * 0.35 + (u > 0 ? 0.12 : -0.08)
    const tint = [shade * (0.92 + rng() * 0.1), shade, shade * (0.85 + rng() * 0.15)]
    const base = pos.length / 3
    corners.forEach(([x, y]) => {
      v.set(x * sz, y * sz, 0).applyQuaternion(q).add(c)
      pos.push(v.x, v.y, v.z)
      uv.push(x + 0.5, y + 0.5)
      col.push(...tint)
    })
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  // point normals outward for nicer canopy lighting
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) {
    v.set(g.attributes.position.getX(i), g.attributes.position.getY(i) + radius * 0.3, g.attributes.position.getZ(i)).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

const _up = new THREE.Vector3(0, 1, 0)
export function branchGeometry(b, radial = 7) {
  const g = new THREE.CylinderGeometry(b.r1, b.r0, b.len, radial, 2, false)
  g.translate(0, b.len / 2, 0)
  const q = new THREE.Quaternion().setFromUnitVectors(_up, b.dir)
  g.applyQuaternion(q)
  g.translate(b.start.x, b.start.y, b.start.z)
  return g
}
/** unit branch (pivot at base, along +Y) for animated growth */
export function unitBranch(r0, r1, radial = 8) {
  const g = new THREE.CylinderGeometry(r1, r0, 1, radial, 3, false)
  g.translate(0, 0.5, 0)
  return g
}

function colorize(g, rgbFn) {
  const pos = g.attributes.position
  const col = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const c = rgbFn(pos.getX(i), pos.getY(i), pos.getZ(i), i)
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}
export const barkColor = (x, y, z) => {
  const n = 0.85 + 0.15 * Math.sin(y * 31 + x * 17) * Math.sin(z * 23)
  return [0.32 * n, 0.24 * n, 0.18 * n]
}

/** Full-grown template for instanced orchard trees */
export function buildTreeTemplate(data, { leavesPerCluster = 60, seed = 1 } = {}) {
  const wood = mergeGeometries(data.branches.map((b) => colorize(ni(branchGeometry(b, 6)), barkColor)))
  wood.computeVertexNormals()
  const { centres } = treeFullPositions(data)
  const leafParts = [], blobParts = []
  data.clusters.forEach((c, i) => {
    const lg = leafCardsGeometry(leavesPerCluster, c.radius, seed * 100 + i)
    lg.translate(centres[i].x, centres[i].y, centres[i].z)
    leafParts.push(lg)
    const bg = new THREE.IcosahedronGeometry(c.radius * 0.6, 2)
    bg.translate(centres[i].x, centres[i].y, centres[i].z)
    blobParts.push(ni(bg))
  })
  const leaves = mergeGeometries(leafParts)
  const blob = mergeGeometries(blobParts)
  blob.computeVertexNormals()
  return { wood, leaves, blob, centres }
}
