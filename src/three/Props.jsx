import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mulberry32, lerp, seg, clamp } from '../lib/math'
import { STATION, TABLE_TOP, HERO_SPOT, terrainHeight } from '../lib/world'
import { appleGeometry, kraftTexture, woodTexture } from './assets'
import { appleColor } from './Orchard'

// ── shared resources ─────────────────────────────────────────
let _res
function res() {
  if (_res) return _res
  const basketGeo = (() => {
    const prof = [[0, 0], [0.15, 0], [0.16, 0.02], [0.19, 0.12], [0.215, 0.22], [0.225, 0.235], [0.205, 0.235], [0.195, 0.22], [0.17, 0.12], [0.14, 0.025], [0, 0.025]]
    const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 40)
    const p = g.attributes.position
    const col = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i)
      const w = (Math.floor(a * 7) + Math.floor(y * 45)) % 2 === 0 ? 1 : 0.78
      col[i * 3] = 0.62 * w; col[i * 3 + 1] = 0.45 * w; col[i * 3 + 2] = 0.26 * w
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })()
  const pile = []
  {
    const rng = mulberry32(21)
    const layers = [[0.0, 7, 0.1], [0.07, 7, 0.11], [0.14, 6, 0.1], [0.2, 4, 0.07]]
    layers.forEach(([y, n, r], li) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + li * 0.4
        pile.push(new THREE.Vector3(Math.cos(a) * r, 0.07 + y, Math.sin(a) * r))
      }
    })
    if (pile.length < 24) pile.push(new THREE.Vector3(0, 0.29, 0))
    pile.forEach((p) => { p.x += (rng() - 0.5) * 0.02; p.z += (rng() - 0.5) * 0.02 })
  }
  _res = {
    basketGeo,
    basketMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }),
    handleMat: new THREE.MeshStandardMaterial({ color: '#7a5532', roughness: 0.9 }),
    appleGeo: appleGeometry(0.046, 16),
    appleMat: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    pile,
    kraftSide: new THREE.MeshStandardMaterial({ map: kraftTexture(), roughness: 0.85 }),
    kraft: new THREE.MeshStandardMaterial({ color: '#c39565', roughness: 0.9 }),
    kraftIn: new THREE.MeshStandardMaterial({ color: '#a77e52', roughness: 0.95 }),
    tape: new THREE.MeshStandardMaterial({ color: '#d8c7a4', roughness: 0.5 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.78 }),
    soil: new THREE.MeshStandardMaterial({ color: '#4b3525', roughness: 1 }),
    soilDark: new THREE.MeshStandardMaterial({ color: '#2f2118', roughness: 1 }),
  }
  return _res
}
export const BASKET_PILE = () => res().pile

const tone = (i) => ((i * 0.618) % 1)

/** Apples instanced at given local positions */
function AppleSet({ positions, count, ripe = 1 }) {
  const r = res()
  const ref = useRef()
  const n = positions.length
  useFrame(() => {
    const im = ref.current
    if (!im) return
    const m = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler()
    for (let i = 0; i < n; i++) {
      const vis = i < count
      e.set(tone(i) * 2, tone(i) * 9, tone(i))
      m.compose(positions[i], q.setFromEuler(e), new THREE.Vector3().setScalar(vis ? 0.9 + tone(i) * 0.25 : 0.0001))
      im.setMatrixAt(i, m)
      im.setColorAt(i, appleColor(c, ripe, tone(i)))
    }
    im.instanceMatrix.needsUpdate = true
    im.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={(im) => { ref.current = im; if (im && !im.instanceColor) im.setColorAt(0, new THREE.Color()) }} args={[r.appleGeo, r.appleMat, n]} castShadow frustumCulled={false} />
}

export function Basket({ fill = 24, showApples = true }) {
  const r = res()
  return (
    <group>
      <mesh geometry={r.basketGeo} material={r.basketMat} castShadow receiveShadow />
      <mesh material={r.handleMat} position={[0, 0.235, 0]} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[0.2, 0.012, 6, 24, Math.PI]} />
      </mesh>
      {showApples && <AppleSet positions={r.pile} count={fill} />}
    </group>
  )
}

// ── Cardboard box with animated flaps ────────────────────────
export const BOX = { w: 0.46, d: 0.32, h: 0.26 }
export const BOX_SLOTS = (() => {
  const s = []
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s.push(new THREE.Vector3(-0.165 + c * 0.11, 0.065, -0.1 + r * 0.1))
  return s
})()

export function BoxMesh({ closed = false, closeRef = null }) {
  const r = res()
  const { w, d, h } = BOX
  const flaps = useRef([])
  useFrame(() => {
    const c = closed ? 1 : clamp(closeRef?.current ?? 0)
    // long flaps (front/back) close last; short flaps first
    const cs = seg(c, 0, 0.55), cl = seg(c, 0.4, 1)
    const set = (i, ang) => flaps.current[i] && (flaps.current[i].rotation[i < 2 ? 'x' : 'z'] = ang)
    set(0, lerp(2.1, -Math.PI / 2 + 0.03, cl))
    set(1, lerp(-2.1, Math.PI / 2 - 0.03, cl))
    set(2, lerp(-2.1, Math.PI / 2, cs))
    set(3, lerp(2.1, -Math.PI / 2, cs))
    if (flaps.current[4]) flaps.current[4].visible = c > 0.97
  })
  const T = 0.008
  return (
    <group>
      <mesh material={r.kraftIn} position={[0, T / 2, 0]} receiveShadow><boxGeometry args={[w, T, d]} /></mesh>
      <mesh material={r.kraftSide} position={[0, h / 2, d / 2]} castShadow receiveShadow><boxGeometry args={[w, h, T]} /></mesh>
      <mesh material={r.kraftSide} position={[0, h / 2, -d / 2]} rotation={[0, Math.PI, 0]} castShadow receiveShadow><boxGeometry args={[w, h, T]} /></mesh>
      <mesh material={r.kraft} position={[w / 2, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[T, h, d]} /></mesh>
      <mesh material={r.kraft} position={[-w / 2, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[T, h, d]} /></mesh>
      {/* flaps: 0 front, 1 back (hinge along x), 2 right, 3 left (hinge along z) */}
      <group position={[0, h, d / 2]} ref={(o) => (flaps.current[0] = o)}>
        <mesh material={r.kraft} position={[0, d / 4, 0]} castShadow><boxGeometry args={[w, d / 2, T]} /></mesh>
      </group>
      <group position={[0, h, -d / 2]} ref={(o) => (flaps.current[1] = o)}>
        <mesh material={r.kraft} position={[0, d / 4, 0]} castShadow><boxGeometry args={[w, d / 2, T]} /></mesh>
      </group>
      <group position={[w / 2, h, 0]} ref={(o) => (flaps.current[2] = o)}>
        <mesh material={r.kraftIn} position={[0, d / 4, 0]} castShadow><boxGeometry args={[T, d / 2, d * 0.95]} /></mesh>
      </group>
      <group position={[-w / 2, h, 0]} ref={(o) => (flaps.current[3] = o)}>
        <mesh material={r.kraftIn} position={[0, d / 4, 0]} castShadow><boxGeometry args={[T, d / 2, d * 0.95]} /></mesh>
      </group>
      <mesh ref={(o) => (flaps.current[4] = o)} material={r.tape} position={[0, h + 0.012, 0]}><boxGeometry args={[0.07, 0.004, d + 0.02]} /></mesh>
    </group>
  )
}

// ── Planting: hole, soil mound, mulch ring ──────────────────
export function Soil({ stateRef }) {
  const r = res()
  const hole = useRef(), mound = useRef(), ring = useRef()
  useFrame(() => {
    const s = stateRef.current
    if (!s) return
    hole.current.scale.setScalar(Math.max(0.001, s.hole))
    hole.current.visible = s.hole > 0.01
    mound.current.scale.set(Math.max(0.001, s.mound), Math.max(0.001, s.mound) * 0.55, Math.max(0.001, s.mound))
    mound.current.visible = s.mound > 0.01
    ring.current.scale.setScalar(Math.max(0.001, s.ring))
    ring.current.visible = s.ring > 0.01
  })
  return (
    <group position={[0, terrainHeight(0, 0), 0]}>
      <mesh ref={hole} material={r.soilDark} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.26, 24]} />
      </mesh>
      <mesh ref={mound} material={r.soil} position={[0.42, 0, -0.38]} castShadow receiveShadow>
        <sphereGeometry args={[0.28, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh ref={ring} material={r.soil} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.5, 28]} />
      </mesh>
    </group>
  )
}

export function HeroBasket({ stateRef }) {
  const g = useRef()
  useFrame(() => { if (g.current && stateRef.current) g.current.visible = stateRef.current.heroBasket })
  const x = HERO_SPOT.x + 0.55, z = HERO_SPOT.z + 0.3
  return (
    <group ref={g} position={[x, terrainHeight(x, z), z]} rotation={[0, 0.4, 0]}>
      <Basket fill={24} />
    </group>
  )
}

export const PICK_BASKET_POS = new THREE.Vector3(1.0, 0, 1.38)
export function PickBasket({ stateRef }) {
  const g = useRef()
  const fill = useRef(0)
  const r = res()
  const ref = useRef()
  useFrame(() => {
    const s = stateRef.current
    if (!s || !g.current) return
    g.current.visible = s.pickBasket
    fill.current = s.basketFill
    const im = ref.current
    if (!im) return
    const m = new THREE.Matrix4(), c = new THREE.Color()
    r.pile.forEach((p, i) => {
      m.compose(p, new THREE.Quaternion(), new THREE.Vector3().setScalar(i < fill.current ? 1 : 0.0001))
      im.setMatrixAt(i, m)
      im.setColorAt(i, appleColor(c, 1, tone(i)))
    })
    im.instanceMatrix.needsUpdate = true
    im.instanceColor.needsUpdate = true
  })
  return (
    <group ref={g} position={[PICK_BASKET_POS.x, terrainHeight(PICK_BASKET_POS.x, PICK_BASKET_POS.z), PICK_BASKET_POS.z]}>
      <Basket showApples={false} />
      <instancedMesh ref={(im) => { ref.current = im; if (im && !im.instanceColor) im.setColorAt(0, new THREE.Color()) }} args={[r.appleGeo, r.appleMat, r.pile.length]} castShadow frustumCulled={false} />
    </group>
  )
}

// ── Packing station ──────────────────────────────────────────
const TB = new THREE.Vector3(STATION.x + 0.78, TABLE_TOP, STATION.z + 0.02)
const BOX_A = new THREE.Vector3(STATION.x - 0.22, TABLE_TOP, STATION.z + 0.05)
const BOX_B = new THREE.Vector3(STATION.x - 0.78, TABLE_TOP, STATION.z + 0.05)
const SPREAD = Array.from({ length: 24 }, (_, i) => new THREE.Vector3(STATION.x + 0.08 + (i % 4) * 0.1, TABLE_TOP + 0.045, STATION.z - 0.27 + Math.floor(i / 4) * 0.1))

export function PackingStation({ stateRef }) {
  const r = res()
  const gy = terrainHeight(STATION.x, STATION.z)
  const basket = useRef(), boxA = useRef(), boxB = useRef(), apples = useRef()
  const closeA = useRef(0)
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color(), a: new THREE.Vector3(), b: new THREE.Vector3() }), [])
  useFrame(() => {
    const s = stateRef.current
    if (!s) return
    basket.current.visible = s.tableBasket
    boxA.current.visible = s.boxA === 'table'
    boxB.current.visible = s.boxB === 'table'
    closeA.current = s.flaps
    const im = apples.current
    if (!im) return
    for (let i = 0; i < 24; i++) {
      const inA = i < 12
      const slot = BOX_SLOTS[i % 12]
      const boxPos = inA ? BOX_A : BOX_B
      const onTable = inA ? s.boxA === 'table' : s.boxB === 'table'
      const vis = s.tableBasket && onTable
      const t1 = seg(s.sort, 0.02 + i * 0.013, 0.12 + i * 0.013)
      const t2 = seg(s.sort, 0.44 + i * 0.019, 0.53 + i * 0.019)
      tmp.a.copy(r.pile[i]).add(TB).setY(TB.y + gy + r.pile[i].y)
      tmp.b.copy(SPREAD[i]).setY(SPREAD[i].y + gy)
      if (t2 > 0) {
        tmp.a.copy(tmp.b)
        tmp.b.copy(slot).add(boxPos).setY(boxPos.y + gy + slot.y)
        tmp.v.lerpVectors(tmp.a, tmp.b, t2)
        tmp.v.y += Math.sin(t2 * Math.PI) * 0.22
      } else {
        tmp.v.lerpVectors(tmp.a, tmp.b, t1)
        tmp.v.y += Math.sin(t1 * Math.PI) * 0.18
      }
      tmp.m.compose(tmp.v, tmp.q, tmp.s.setScalar(vis ? 0.95 + tone(i) * 0.15 : 0.0001))
      im.setMatrixAt(i, tmp.m)
      im.setColorAt(i, appleColor(tmp.c, 1, tone(i)))
    }
    im.instanceMatrix.needsUpdate = true
    im.instanceColor.needsUpdate = true
  })
  return (
    <group>
      <group position={[STATION.x, gy, STATION.z]}>
        <mesh material={r.wood} position={[0, TABLE_TOP - 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.06, 0.86]} />
        </mesh>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
          <mesh key={i} material={r.wood} position={[x * 1.0, (TABLE_TOP - 0.06) / 2, z * 0.36]} castShadow>
            <boxGeometry args={[0.07, TABLE_TOP - 0.06, 0.07]} />
          </mesh>
        ))}
        <mesh material={r.wood} position={[0, 0.18, 0]}>
          <boxGeometry args={[2.0, 0.04, 0.05]} />
        </mesh>
        {/* a few flattened boxes leaning on a leg, for life */}
        <mesh material={r.kraft} position={[0.6, 0.25, -0.5]} rotation={[0.25, 0.1, 0]} castShadow>
          <boxGeometry args={[0.7, 0.5, 0.012]} />
        </mesh>
      </group>
      <group ref={basket} position={[TB.x, TB.y + gy, TB.z]}>
        <Basket showApples={false} />
      </group>
      <group ref={boxA} position={[BOX_A.x, BOX_A.y + gy, BOX_A.z]}>
        <BoxMesh closeRef={closeA} />
      </group>
      <group ref={boxB} position={[BOX_B.x, BOX_B.y + gy, BOX_B.z]}>
        <BoxMesh closeRef={closeA} />
      </group>
      <instancedMesh ref={(im) => { apples.current = im; if (im && !im.instanceColor) im.setColorAt(0, new THREE.Color()) }} args={[r.appleGeo, r.appleMat, 24]} castShadow frustumCulled={false} />
    </group>
  )
}
