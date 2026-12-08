import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { orchardLayout, makeTreeData, clusterPoints, treeFullPositions } from '../lib/world'
import { buildTreeTemplate, leafTexture, patchMaterial, appleGeometry, blossomGeometry } from './assets'
import { lerp } from '../lib/math'
import { cameraSamples } from '../lib/story'

function clearOfCamera(layout) {
  const samples = cameraSamples()
  const segDist = (px, pz, a, b) => {
    const abx = b.x - a.x, abz = b.z - a.z
    const L = abx * abx + abz * abz || 1
    const t = Math.max(0, Math.min(0.75, ((px - a.x) * abx + (pz - a.z) * abz) / L))
    return Math.hypot(px - (a.x + abx * t), pz - (a.z + abz * t))
  }
  return layout.filter((tr) => !samples.some(({ c, t }) => c.y < 9 && (Math.hypot(tr.x - c.x, tr.z - c.z) < 2.4 || (Math.hypot(c.x - t.x, c.z - t.z) < 18 && segDist(tr.x, tr.z, c, t) < 1.7))))
}

export const GREEN = new THREE.Color('#8db33a')
export const RED = new THREE.Color('#b3141c')
export const DEEP_RED = new THREE.Color('#7e0c14')

/** Background orchard: instanced trees + shared apple & blossom instances */
export function Orchard({ quality, stateRef }) {
  const built = useMemo(() => {
    const layout = clearOfCamera(orchardLayout(quality))
    const variants = [11, 23, 37].map((seed) => {
      const data = makeTreeData(seed)
      const tpl = buildTreeTemplate(data, { leavesPerCluster: quality === 'low' ? 34 : 54, seed })
      const fruit = clusterPoints(data, quality === 'low' ? 26 : 40, seed + 1, { radiusK: 0.95, lowBias: 0.55 })
      const blossom = clusterPoints(data, quality === 'low' ? 26 : 44, seed + 2, { radiusK: 1.0, lowBias: 0.1 })
      return { data, tpl, fruit, blossom, centres: treeFullPositions(data).centres }
    })
    const leafMat = patchMaterial(
      new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, roughness: 0.82 }),
      { wind: 0.05, weight: 'leaf', key: 'oleaf', nearFade: 4.5 },
    )
    const blobMat = patchMaterial(new THREE.MeshStandardMaterial({ color: '#2c4d1f', roughness: 1 }), { wind: 0.04, weight: 'none', key: 'oblob', nearFade: 4.5 })
    const woodMat = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { wind: 0, weight: 'none', key: 'owood', nearFade: 4.5 })
    const groups = variants.map((_, vi) => layout.filter((t) => t.variant === vi))

    // Fruit & blossom instances (world matrices precomputed)
    const appleGrow = { value: 1 }
    const appleMat = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.02 }), { wind: 0.05, weight: 'leaf', grow: appleGrow, key: 'oapple', nearFade: 4.5 })
    const bloomGrow = { value: 0 }
    const bloomMat = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), { wind: 0.05, weight: 'leaf', grow: bloomGrow, key: 'obloom', nearFade: 4.5 })
    const appleMats = [], bloomMats = [], appleTone = []
    const m = new THREE.Matrix4(), tm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
    const rng = (() => { let s = 5; return () => ((s = (s * 16807) % 2147483647) / 2147483647) })()
    layout.forEach((t) => {
      const v = variants[t.variant]
      tm.compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot), new THREE.Vector3(t.scale, t.scale, t.scale))
      v.fruit.forEach((f) => {
        const lp = v.centres[f.cluster].clone().add(f.local)
        e.set((rng() - 0.5) * 0.6, rng() * 6.28, (rng() - 0.5) * 0.6)
        m.compose(lp, q.setFromEuler(e), new THREE.Vector3(1, 1, 1).multiplyScalar(0.85 + rng() * 0.35))
        appleMats.push(m.clone().premultiply(tm))
        appleTone.push(rng())
      })
      v.blossom.forEach((f) => {
        const lp = v.centres[f.cluster].clone().add(f.local)
        e.set(rng() * 6.28, rng() * 6.28, rng() * 6.28)
        m.compose(lp, q.setFromEuler(e), new THREE.Vector3(1, 1, 1))
        bloomMats.push(m.clone().premultiply(tm))
      })
    })
    return {
      variants, groups, leafMat, blobMat, woodMat,
      appleGeo: appleGeometry(0.075, 12), appleMat, appleGrow, appleMats, appleTone,
      bloomGeo: blossomGeometry(0.12, 3, 4), bloomMat, bloomGrow, bloomMats,
    }
  }, [quality])

  const appleRef = useRef()
  const last = useRef({ ripe: -1 })
  const col = useMemo(() => new THREE.Color(), [])

  useFrame(() => {
    const s = stateRef.current
    if (!s) return
    built.appleGrow.value = Math.max(0.0001, s.oFruit)
    built.bloomGrow.value = Math.max(0.0001, s.oBloom)
    if (appleRef.current) appleRef.current.visible = s.oFruit > 0.01
    const ripe = Math.round(s.oRipe * 60) / 60
    if (appleRef.current && ripe !== last.current.ripe) {
      last.current.ripe = ripe
      const im = appleRef.current
      built.appleTone.forEach((tone, i) => {
        const r = Math.min(1, ripe * (1.05 + tone * 0.35) - tone * 0.08)
        col.copy(GREEN).lerp(tone > 0.5 ? RED : DEEP_RED, Math.max(0, r))
        im.setColorAt(i, col)
      })
      im.instanceColor.needsUpdate = true
    }
  })

  const setup = (arr) => (im) => {
    if (!im || im.userData.ready) return
    arr.forEach((mm, i) => im.setMatrixAt(i, mm))
    im.instanceMatrix.needsUpdate = true
    im.computeBoundingSphere()
    im.userData.ready = true
  }

  return (
    <group>
      {built.variants.map((v, vi) => {
        const g = built.groups[vi]
        if (!g.length) return null
        const mats = g.map((t) => new THREE.Matrix4().compose(
          new THREE.Vector3(t.x, t.y, t.z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot),
          new THREE.Vector3(t.scale, t.scale, t.scale),
        ))
        return (
          <group key={vi}>
            <instancedMesh args={[v.tpl.wood, built.woodMat, g.length]} ref={setup(mats)} castShadow receiveShadow />
            <instancedMesh args={[v.tpl.blob, built.blobMat, g.length]} ref={setup(mats)} castShadow />
            <instancedMesh args={[v.tpl.leaves, built.leafMat, g.length]} ref={setup(mats)} castShadow receiveShadow />
          </group>
        )
      })}
      <instancedMesh ref={(im) => { appleRef.current = im; setup(built.appleMats)(im); if (im && !im.instanceColor) { im.setColorAt(0, RED) } }} args={[built.appleGeo, built.appleMat, built.appleMats.length]} castShadow />
      <instancedMesh ref={setup(built.bloomMats)} args={[built.bloomGeo, built.bloomMat, built.bloomMats.length]} />
    </group>
  )
}

export function appleColor(out, ripe, tone) {
  const r = Math.min(1, ripe * (1.05 + tone * 0.35) - tone * 0.08)
  return out.copy(GREEN).lerp(tone > 0.5 ? RED : DEEP_RED, Math.max(0, r))
}
export { lerp }
