import { useMemo } from 'react'
import * as THREE from 'three'
import { fbm, mulberry32, smoothstep, lerp } from '../lib/math'
import { terrainHeight, roadCurve, ROAD_WIDTH, roadDistance, STATION } from '../lib/world'
import { patchMaterial } from './assets'

const C = (hex) => new THREE.Color(hex)
const GRASS_A = C('#5f8f34'), GRASS_B = C('#7aa43f'), GRASS_DRY = C('#9aa552')
const FOREST = C('#26402a'), FOREST_B = C('#34522f'), ROCK = C('#77716b'), ROCK_D = C('#5a554f'), SNOW = C('#f3f6fa')

export function Terrain({ quality }) {
  const geo = useMemo(() => {
    const seg = quality === 'low' ? 260 : 440
    const g = new THREE.PlaneGeometry(2, 2, seg, seg)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    const SIZE = 1300
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i), v = pos.getZ(i)
      const x = Math.sign(u) * u * u * SIZE
      const z = Math.sign(v) * v * v * SIZE + 40
      pos.setXYZ(i, x, terrainHeight(x, z), z)
    }
    g.computeVertexNormals()
    const nrm = g.attributes.normal
    const col = new Float32Array(pos.count * 3)
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      const ny = nrm.getY(i)
      const n1 = fbm(x * 0.05, z * 0.05, 3)
      const n2 = fbm(x * 0.012 + 7, z * 0.012, 3)
      // valley grass
      c.copy(GRASS_A).lerp(GRASS_B, smoothstep(-0.3, 0.4, n1)).lerp(GRASS_DRY, smoothstep(0.1, 0.5, n2) * 0.45)
      // forested slopes
      const forest = smoothstep(28, 46, y) * (1 - smoothstep(85, 130, y + n1 * 30))
      c.lerp(FOREST.clone().lerp(FOREST_B, smoothstep(-0.3, 0.3, n1)), forest)
      // rock on steep / high ground
      const rock = Math.max(smoothstep(0.8, 0.55, ny) * smoothstep(34, 70, y), smoothstep(90, 130, y + n1 * 30))
      c.lerp(ROCK.clone().lerp(ROCK_D, smoothstep(-0.2, 0.4, n2)), rock)
      // snow
      const snow = smoothstep(125, 165, y + n1 * 35 + n2 * 20) * smoothstep(0.22, 0.55, ny)
      c.lerp(SNOW, snow)
      // soil patches around trees in the orchard
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  }, [quality])

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.96} metalness={0} />
    </mesh>
  )
}

export function Grass({ quality }) {
  const { geo, mat, matrices, colors, count } = useMemo(() => {
    const count = quality === 'low' ? 9000 : 34000
    const R = quality === 'low' ? 18 : 30
    const blade = new THREE.PlaneGeometry(0.045, 1, 1, 4)
    blade.translate(0, 0.5, 0)
    const p = blade.attributes.position
    const col = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      p.setX(i, p.getX(i) * (1 - y * 0.85))
      p.setZ(i, y * y * 0.18)
      const k = 0.45 + y * 0.6
      col[i * 3] = 0.42 * k; col[i * 3 + 1] = 0.62 * k; col[i * 3 + 2] = 0.24 * k
    }
    blade.setAttribute('color', new THREE.BufferAttribute(col, 3))
    blade.computeVertexNormals()
    const mat = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }), { wind: 0.16, weight: 'height', key: 'grass' })
    const rng = mulberry32(11)
    const matrices = [], colors = []
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), e = new THREE.Euler()
    let n = 0
    for (let tries = 0; n < count && tries < count * 3; tries++) {
      const r = R * Math.sqrt(rng()), a = rng() * Math.PI * 2
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      if (Math.hypot(x, z) < 0.7) continue
      if (roadDistance(x, z) < ROAD_WIDTH * 0.6) continue
      const tx = x - STATION.x, tz = z - STATION.z
      if (Math.abs(tx) < 1.3 && Math.abs(tz) < 0.55) continue
      const dens = smoothstep(-0.4, 0.3, fbm(x * 0.15, z * 0.15, 2))
      const edge = 1 - smoothstep(R * 0.55, R, r)
      if (rng() > (0.35 + dens * 0.65) * edge) continue
      v.set(x, terrainHeight(x, z), z)
      e.set((rng() - 0.5) * 0.3, rng() * Math.PI * 2, (rng() - 0.5) * 0.3)
      q.setFromEuler(e)
      const h = lerp(0.07, 0.2, rng()) * (0.75 + dens * 0.5) * (0.5 + 0.5 * edge)
      s.set(0.8 + rng() * 0.7, h, 1)
      m.compose(v, q, s)
      matrices.push(m.clone())
      const c = new THREE.Color().setHSL(0.22 + rng() * 0.06, 0.45 + rng() * 0.2, 0.45 + rng() * 0.2)
      colors.push(c)
      n++
    }
    return { geo: blade, mat, matrices, colors, count: n }
  }, [quality])

  return (
    <instancedMesh
      args={[geo, mat, count]}
      receiveShadow
      ref={(im) => {
        if (!im || im.userData.ready) return
        matrices.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, colors[i]) })
        im.instanceMatrix.needsUpdate = true
        if (im.instanceColor) im.instanceColor.needsUpdate = true
        im.computeBoundingSphere()
        im.userData.ready = true
      }}
    />
  )
}

export function Road() {
  const geo = useMemo(() => {
    const N = 500
    const pts = roadCurve.getSpacedPoints(N)
    const pos = [], col = [], idx = []
    const t = new THREE.Vector3()
    for (let i = 0; i <= N; i++) {
      roadCurve.getTangentAt(i / N, t)
      const sx = t.z, sz = -t.x
      const L = Math.hypot(sx, sz)
      for (const side of [-1, -0.42, 0.42, 1]) {
        const x = pts[i].x + (sx / L) * side * ROAD_WIDTH * 0.5
        const z = pts[i].z + (sz / L) * side * ROAD_WIDTH * 0.5
        pos.push(x, terrainHeight(x, z) + 0.06, z)
        const edge = Math.abs(side) === 1
        const n = 0.9 + 0.1 * Math.sin(i * 0.7)
        if (edge) col.push(0.52 * n, 0.46 * n, 0.38 * n)
        else col.push(0.36 * n, 0.35 * n, 0.34 * n)
      }
      if (i < N) {
        const b = i * 4
        for (let k = 0; k < 3; k++) idx.push(b + k, b + k + 4, b + k + 1, b + k + 1, b + k + 4, b + k + 5)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }, [])
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.92} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  )
}
