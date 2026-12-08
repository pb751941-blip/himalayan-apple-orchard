import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mulberry32, seg, clamp } from '../lib/math'
import { store } from '../lib/story'
import { storyBlossoms } from './StoryTree'
import { fx } from './Farmer'
import { dotTexture, leafTexture } from './assets'

function petalGeo(size = 0.03) {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.bezierCurveTo(size * 0.5, size * 0.2, size * 0.5, size * 0.9, 0, size)
  s.bezierCurveTo(-size * 0.5, size * 0.9, -size * 0.5, size * 0.2, 0, 0)
  const g = new THREE.ShapeGeometry(s, 3)
  g.translate(0, -size / 2, 0)
  return g
}

export function FallingPetals({ stateRef }) {
  const N = 160
  const ref = useRef()
  const data = useMemo(() => {
    const rng = mulberry32(31)
    return Array.from({ length: N }, (_, i) => {
      const b = storyBlossoms[Math.floor((i / N) * storyBlossoms.length)]
      return { o: b.world.clone(), d: rng() * 0.55, dx: (rng() - 0.5) * 2.2, dz: (rng() - 0.5) * 2.2 + 0.6, spin: rng() * 6, ph: rng() * 6 }
    })
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fbe3ea', side: THREE.DoubleSide, roughness: 0.6 }), [])
  const geo = useMemo(() => petalGeo(0.034), [])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), s: new THREE.Vector3() }), [])
  useFrame((st) => {
    const s = stateRef.current, im = ref.current
    if (!s || !im) return
    const p = store.p
    im.visible = p > 3.95 && p < 5.3
    if (!im.visible) return
    const t = st.clock.elapsedTime
    data.forEach((d, i) => {
      const f = seg(s.petalFall, d.d, d.d + 0.45)
      const vis = f > 0 && p < 5.3
      const y = d.o.y * (1 - f) + 0.02
      tmp.v.set(d.o.x + d.dx * f + Math.sin(f * 9 + d.ph) * 0.15 * (1 - f), y, d.o.z + d.dz * f)
      tmp.e.set(d.spin + f * 8 + t * (1 - f), d.spin * 2 + f * 5, f < 1 ? Math.sin(t * 2 + d.ph) : Math.PI / 2)
      tmp.m.compose(tmp.v, tmp.q.setFromEuler(tmp.e), tmp.s.setScalar(vis ? 1 : 0.0001))
      im.setMatrixAt(i, tmp.m)
    })
    im.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, mat, N]} frustumCulled={false} />
}

/** Leaves (or petals in blossom season) drifting through the frame */
export function DriftingLeaves({ stateRef, quality, focusRef }) {
  const N = quality === 'low' ? 18 : 42
  const ref = useRef()
  const data = useMemo(() => {
    const rng = mulberry32(8)
    return Array.from({ length: N }, () => ({ x: rng(), y: rng(), z: rng(), sp: 0.4 + rng() * 0.6, ph: rng() * 6.28, r: rng() }))
  }, [N])
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.1, 0.1)
    return g
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.4, side: THREE.DoubleSide, color: '#ffffff', roughness: 0.8 }), [])
  const pink = useMemo(() => new THREE.Color('#ffd6e2'), [])
  const white = useMemo(() => new THREE.Color('#ffffff'), [])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), s: new THREE.Vector3() }), [])
  useFrame((st) => {
    const im = ref.current, s = stateRef.current
    if (!im || !s) return
    if (store.reduced || store.p > 7.5) { im.visible = false; return }
    im.visible = true
    const t = st.clock.elapsedTime
    const f = focusRef.current
    mat.color.copy(white).lerp(pink, s.bloom)
    const box = 9
    data.forEach((d, i) => {
      const k = (d.x + t * 0.04 * d.sp) % 1
      const y = 4.5 - ((d.y + t * 0.06 * d.sp) % 1) * 4.5
      tmp.v.set(f.x + (k - 0.5) * box + Math.sin(t * d.sp + d.ph) * 0.5, y, f.z + (d.z - 0.5) * box)
      tmp.e.set(t * d.sp * 2 + d.ph, t * d.sp + d.r * 6, Math.sin(t * 1.5 + d.ph))
      tmp.m.compose(tmp.v, tmp.q.setFromEuler(tmp.e), tmp.s.setScalar(0.8 + d.r * 0.6))
      im.setMatrixAt(i, tmp.m)
    })
    im.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, mat, N]} frustumCulled={false} />
}

export function WaterAndSeed() {
  const W = 46, F = 32
  const water = useRef(), seed = useRef()
  const wMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.75, roughness: 0.05, metalness: 0.1 }), [])
  const sMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a3d22', roughness: 1 }), [])
  const geo = useMemo(() => new THREE.SphereGeometry(0.012, 6, 4), [])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), dir: new THREE.Vector3() }), [])
  const rng = useMemo(() => mulberry32(77), [])
  const rnd = useMemo(() => Array.from({ length: 64 }, () => [rng() - 0.5, rng() - 0.5, rng()]), [rng])
  useFrame((st) => {
    const t = st.clock.elapsedTime
    if (water.current) {
      water.current.visible = fx.watering
      if (fx.watering) {
        for (let i = 0; i < W; i++) {
          const ph = (t * 1.4 + i / W) % 1
          const r = rnd[i]
          tmp.v.copy(fx.spout)
          const dt = ph * 0.55
          // spout points away from the tree centre-ish; aim toward origin
          tmp.dir.set(-fx.spout.x, 0, -fx.spout.z).normalize()
          tmp.v.addScaledVector(tmp.dir, dt * 0.9 + r[0] * 0.05)
          tmp.v.y -= 4.9 * dt * dt
          tmp.v.x += r[1] * 0.04
          const vis = tmp.v.y > 0.02
          tmp.m.compose(tmp.v, tmp.q, tmp.s.set(1, vis ? 2.2 : 0.0001, 1))
          water.current.setMatrixAt(i, tmp.m)
        }
        water.current.instanceMatrix.needsUpdate = true
      }
    }
    if (seed.current) {
      seed.current.visible = fx.scattering
      if (fx.scattering) {
        for (let i = 0; i < F; i++) {
          const ph = (t * 0.9 + i / F) % 1
          const r = rnd[i + 20]
          tmp.dir.set(-fx.hand.x, 0, -fx.hand.z).normalize()
          tmp.v.copy(fx.hand).addScaledVector(tmp.dir, ph * (0.7 + r[2] * 0.4))
          tmp.v.x += r[0] * ph * 0.6
          tmp.v.z += r[1] * ph * 0.6
          tmp.v.y += ph * 0.6 - ph * ph * 2.2
          tmp.m.compose(tmp.v, tmp.q, tmp.s.setScalar(tmp.v.y > 0.01 ? 0.9 : 0.0001))
          seed.current.setMatrixAt(i, tmp.m)
        }
        seed.current.instanceMatrix.needsUpdate = true
      }
    }
  })
  return (
    <>
      <instancedMesh ref={water} args={[geo, wMat, W]} frustumCulled={false} />
      <instancedMesh ref={seed} args={[geo, sMat, F]} frustumCulled={false} />
    </>
  )
}

/** Sunlit dust motes around the tree */
export function Motes({ quality }) {
  const N = quality === 'low' ? 90 : 220
  const ref = useRef()
  const { geo, base } = useMemo(() => {
    const rng = mulberry32(55)
    const base = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const r = 0.5 + rng() * 4.5, a = rng() * 6.28
      base[i * 3] = Math.cos(a) * r; base[i * 3 + 1] = 0.3 + rng() * 4.5; base[i * 3 + 2] = Math.sin(a) * r
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3))
    return { geo: g, base }
  }, [N])
  const mat = useMemo(() => new THREE.PointsMaterial({ map: dotTexture(), size: 0.05, color: '#ffe7b0', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }), [])
  useFrame((st) => {
    const p = store.p
    const vis = clamp(1 - Math.abs(p - 3) / 1.6)
    mat.opacity = vis * 0.7
    if (!ref.current) return
    ref.current.visible = vis > 0.01
    if (!ref.current.visible || store.reduced) return
    const t = st.clock.elapsedTime
    const a = geo.attributes.position
    for (let i = 0; i < N; i++) {
      a.array[i * 3] = base[i * 3] + Math.sin(t * 0.3 + i) * 0.15
      a.array[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.21 + i * 1.7) * 0.2
      a.array[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.27 + i) * 0.15
    }
    a.needsUpdate = true
  })
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
}
