import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { roadCurve } from '../lib/world'
import { woodTexture } from './assets'
import { BoxMesh } from './Props'

const ROAD_LEN = roadCurve.getLength()
const BED_Y = 0.98
const SLOTS = []
for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) SLOTS.push([(c - 0.5) * 0.62, BED_Y, -0.42 - r * 0.48])

export function Truck({ stateRef }) {
  const g = useRef()
  const wheels = useRef([])
  const boxes = useRef([])
  const mats = useMemo(() => ({
    paint: new THREE.MeshPhysicalMaterial({ color: '#2d5a3c', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    cream: new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.5 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#1d2a30', roughness: 0.05, metalness: 0.3, clearcoat: 1 }),
    tyre: new THREE.MeshStandardMaterial({ color: '#1c1c1c', roughness: 0.9 }),
    rim: new THREE.MeshStandardMaterial({ color: '#b9bcbd', roughness: 0.3, metalness: 0.8 }),
    dark: new THREE.MeshStandardMaterial({ color: '#232323', roughness: 0.7 }),
    light: new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffe9a8', emissiveIntensity: 0.6 }),
    red: new THREE.MeshStandardMaterial({ color: '#9b1b1b', emissive: '#5a0a0a', emissiveIntensity: 0.4 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.8 }),
  }), [])
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3() }), [])

  useFrame(() => {
    const s = stateRef.current
    if (!s || !g.current) return
    const u = s.truckU
    roadCurve.getPointAt(u, tmp.p)
    roadCurve.getTangentAt(u, tmp.t)
    g.current.position.copy(tmp.p)
    const yaw = Math.atan2(tmp.t.x, tmp.t.z)
    const pitch = -Math.atan2(tmp.t.y, Math.hypot(tmp.t.x, tmp.t.z))
    g.current.rotation.set(pitch, yaw, 0, 'YXZ')
    const spin = (u * ROAD_LEN) / 0.36
    wheels.current.forEach((w) => w && (w.rotation.x = spin))
    boxes.current.forEach((b, i) => {
      if (!b) return
      if (i === 6) b.visible = s.boxA === 'truck'
      else if (i === 7) b.visible = s.boxB === 'truck'
    })
  })

  const m = mats
  return (
    <group ref={g}>
      {/* chassis */}
      <mesh material={m.dark} position={[0, 0.55, -0.4]} castShadow>
        <boxGeometry args={[1.5, 0.18, 4.0]} />
      </mesh>
      {/* cab */}
      <group position={[0, 0, 1.15]}>
        <RoundedBox args={[1.72, 1.25, 1.45]} radius={0.16} smoothness={3} position={[0, 1.25, 0]} material={m.paint} castShadow receiveShadow />
        <RoundedBox args={[1.74, 0.16, 1.47]} radius={0.05} smoothness={2} position={[0, 0.95, 0]} material={m.cream} />
        <mesh material={m.glass} position={[0, 1.5, 0.73]} rotation={[-0.12, 0, 0]}>
          <planeGeometry args={[1.5, 0.55]} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={sx} material={m.glass} position={[0.87 * sx, 1.5, 0.1]} rotation={[0, (Math.PI / 2) * sx, 0]}>
            <planeGeometry args={[0.75, 0.45]} />
          </mesh>
        ))}
        <mesh material={m.dark} position={[0, 0.72, 0.76]}>
          <boxGeometry args={[1.76, 0.18, 0.12]} />
        </mesh>
        <mesh material={m.dark} position={[0, 1.02, 0.735]}>
          <boxGeometry args={[0.8, 0.2, 0.02]} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={'h' + sx} material={m.light} position={[0.66 * sx, 1.05, 0.74]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.04, 16]} />
          </mesh>
        ))}
      </group>
      {/* cargo bed */}
      <group position={[0, 0, -1.25]}>
        <mesh material={m.wood} position={[0, BED_Y - 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.76, 0.08, 2.4]} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={'s' + sx} material={m.wood} position={[0.86 * sx, BED_Y + 0.25, 0]} castShadow>
            <boxGeometry args={[0.05, 0.5, 2.4]} />
          </mesh>
        ))}
        <mesh material={m.wood} position={[0, BED_Y + 0.25, 1.18]} castShadow>
          <boxGeometry args={[1.76, 0.5, 0.05]} />
        </mesh>
        <mesh material={m.wood} position={[0, BED_Y + 0.12, -1.18]} castShadow>
          <boxGeometry args={[1.76, 0.25, 0.05]} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={'t' + sx} material={m.red} position={[0.75 * sx, 0.72, -1.22]}>
            <boxGeometry args={[0.16, 0.1, 0.04]} />
          </mesh>
        ))}
        <group position={[0, 0, 1.25]}>
          {SLOTS.map((p, i) => (
            <group key={i} ref={(o) => (boxes.current[i] = o)} position={p} rotation={[0, Math.PI / 2, 0]}>
              <BoxMesh closed />
            </group>
          ))}
        </group>
      </group>
      {/* wheels */}
      {[[0.78, 1.25], [-0.78, 1.25], [0.78, -1.7], [-0.78, -1.7]].map(([x, z], i) => (
        <group key={i} position={[x, 0.36, z]}>
          <group ref={(o) => (wheels.current[i] = o)}>
            <mesh material={m.tyre} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.36, 0.36, 0.24, 20]} />
            </mesh>
            <mesh material={m.rim} position={[x > 0 ? 0.125 : -0.125, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.18, 0.18, 0.02, 12]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
