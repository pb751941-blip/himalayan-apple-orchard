import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { damp, lerp } from '../lib/math'
import { terrainHeight } from '../lib/world'
import { appleGeometry, leafCardsGeometry, leafTexture, woodTexture } from './assets'
import { Basket, BoxMesh } from './Props'

/** Shared effect anchors written by the farmer, read by particle systems */
export const fx = {
  spout: new THREE.Vector3(),
  hand: new THREE.Vector3(),
  watering: false,
  scattering: false,
}

const SKIN = '#a8714b'

function topiTexture() {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 32
  const g = c.getContext('2d')
  g.fillStyle = '#7a1c22'; g.fillRect(0, 0, 256, 32)
  const cols = ['#e2b33c', '#2f6b3a', '#d9d2c3', '#1f4f7a']
  for (let i = 0; i < 16; i++) {
    g.fillStyle = cols[i % 4]
    g.beginPath(); g.moveTo(i * 16, 16); g.lineTo(i * 16 + 8, 6); g.lineTo(i * 16 + 16, 16); g.lineTo(i * 16 + 8, 26); g.fill()
  }
  g.fillStyle = '#e2b33c'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 29, 256, 3)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  return t
}

const Limb = ({ r, len, mat }) => (
  <mesh position={[0, -len / 2, 0]} material={mat} castShadow>
    <capsuleGeometry args={[r, len - r * 2 + 0.02, 4, 10]} />
  </mesh>
)

export function Farmer({ stateRef }) {
  const mats = useMemo(() => ({
    skin: new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.7 }),
    shirt: new THREE.MeshStandardMaterial({ color: '#e7e0d0', roughness: 0.9 }),
    vest: new THREE.MeshStandardMaterial({ color: '#3d3a35', roughness: 0.95 }),
    pants: new THREE.MeshStandardMaterial({ color: '#5b4633', roughness: 0.92 }),
    boot: new THREE.MeshStandardMaterial({ color: '#2a211b', roughness: 0.7 }),
    hair: new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.9 }),
    capTop: new THREE.MeshStandardMaterial({ color: '#284230', roughness: 0.75 }),
    capBand: new THREE.MeshStandardMaterial({ map: topiTexture(), roughness: 0.7 }),
    eye: new THREE.MeshStandardMaterial({ color: '#1b1410', roughness: 0.4 }),
    metal: new THREE.MeshStandardMaterial({ color: '#8d9396', roughness: 0.35, metalness: 0.75 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTexture(), color: '#b8875a', roughness: 0.8 }),
    can: new THREE.MeshStandardMaterial({ color: '#5f7d6a', roughness: 0.45, metalness: 0.55 }),
    sack: new THREE.MeshStandardMaterial({ color: '#b99b6b', roughness: 1 }),
    apple: new THREE.MeshPhysicalMaterial({ color: '#b3141c', vertexColors: true, roughness: 0.3, clearcoat: 0.6 }),
    leaf: new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true }),
  }), [])
  const geos = useMemo(() => ({
    apple: appleGeometry(0.045, 18),
    tuft: leafCardsGeometry(18, 0.12, 4, 0.12),
  }), [])

  const J = useRef({})
  const reg = (k) => (o) => (J.current[k] = o)
  const root = useRef()
  const props = useRef({})
  const regP = (k) => (o) => (props.current[k] = o)
  const pose = useRef(null)
  const tmpV = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const s = stateRef.current
    if (!s || !root.current) return
    dt = Math.min(dt, 0.05)
    const t = state.clock.elapsedTime
    const f = s.farmer
    const j = J.current
    root.current.position.set(f.x, terrainHeight(f.x, f.z), f.z)
    // face
    let cur = root.current.rotation.y
    let d = s.face - cur
    d = Math.atan2(Math.sin(d), Math.cos(d))
    root.current.rotation.y = cur + d * (1 - Math.exp(-8 * dt))

    // ── target pose ────────────────────────────────
    const P = {
      py: 0, spine: 0.03 + Math.sin(t * 1.4) * 0.01, neck: 0.05, turn: 0,
      lSh: 0.05, lSp: 0.1, lEl: -0.15, rSh: 0.05, rSp: 0.1, rEl: -0.15,
      lHip: 0, lKn: 0.04, rHip: 0, rKn: 0.04,
    }
    const a = s.action
    if (a === 'admire') Object.assign(P, { rSh: -0.75, rSp: 0.05, rEl: -1.55, neck: 0.32, turn: -0.15, spine: 0.08 })
    if (a === 'dig') {
      const c = Math.sin(t * 2.4)
      Object.assign(P, { spine: 0.4 + c * 0.14, neck: 0.15, lSh: -0.95 + c * 0.2, lSp: 0.05, lEl: -0.5, rSh: -0.55 + c * 0.25, rSp: -0.05, rEl: -0.95, lHip: -0.28, lKn: 0.45, rHip: 0.1, rKn: 0.2, py: -0.05 })
    }
    if (a === 'plant' || a === 'cover') {
      const pat = a === 'cover' ? Math.sin(t * 7) * 0.12 : 0
      Object.assign(P, { py: -0.46, spine: 0.62, neck: 0.3, lSh: -0.85 + pat, lSp: 0.12, lEl: -0.45, rSh: -0.95 - pat, rSp: 0.08, rEl: -0.35, lHip: -1.55, lKn: 2.35, rHip: -0.95, rKn: 1.95 })
    }
    if (a === 'water') Object.assign(P, { spine: 0.12, neck: 0.38, rSh: -1.05, rSp: 0.08, rEl: -0.25, lSh: 0.1, lSp: 0.12, lEl: -0.2 })
    if (a === 'scatter') {
      const c = Math.sin(t * 3.2)
      Object.assign(P, { spine: 0.14, neck: 0.25, rSh: -0.7 + c * 0.45, rSp: 0.35 + c * 0.25, rEl: -0.5 - c * 0.2, lSh: -0.15, lSp: 0.15, lEl: -0.9 })
    }
    if (a === 'lookup') Object.assign(P, { neck: -0.42, spine: -0.03, lSp: 0.16, rSp: 0.16 })
    if (a === 'inspect') {
      const c = Math.sin(t * 1.3)
      Object.assign(P, { neck: -0.4, rSh: -2.55 + c * 0.12, rSp: 0.15, rEl: -0.35, lSh: -0.3, lEl: -0.5 })
    }
    if (a === 'pick') {
      const c = (t * 0.55) % 1
      const up = c < 0.55 ? Math.sin((c / 0.55) * Math.PI) : 0
      const down = c >= 0.55 ? Math.sin(((c - 0.55) / 0.45) * Math.PI) : 0
      Object.assign(P, {
        neck: lerp(0, -0.45, up) + down * 0.4, spine: down * 0.55,
        rSh: lerp(-0.4, -2.6, up) - down * 0.5, rSp: 0.15, rEl: -0.3 - down * 0.4,
        lSh: -0.2 - up * 0.6, lEl: -0.4, lKn: down * 0.4, rKn: down * 0.4, py: -down * 0.06,
      })
    }
    if (a === 'carry') Object.assign(P, { spine: -0.06, neck: 0.1, lSh: -0.95, lSp: 0.22, lEl: -0.85, rSh: -0.95, rSp: 0.22, rEl: -0.85 })
    if (a === 'sort') {
      const c = Math.sin(t * 2.6)
      Object.assign(P, { spine: 0.34, neck: 0.35, lSh: -0.8 + c * 0.22, lSp: 0.15, lEl: -0.55, rSh: -0.8 - c * 0.22, rSp: 0.15, rEl: -0.55 })
    }
    if (a === 'wave') Object.assign(P, { rSh: -0.25, rSp: 2.5, rEl: -0.55 + Math.sin(t * 6.5) * 0.4, neck: -0.05 })

    if (f.moving) {
      const ph = f.dist * 4.4
      const sw = Math.sin(ph)
      P.lHip = -sw * 0.5; P.rHip = sw * 0.5
      P.lKn = Math.max(0, Math.cos(ph)) * 0.75 + 0.08
      P.rKn = Math.max(0, -Math.cos(ph)) * 0.75 + 0.08
      P.py = -Math.abs(Math.cos(ph)) * 0.035
      P.spine = Math.max(P.spine, 0.05)
      if (a !== 'carry') {
        P.lSh = sw * 0.38; P.rSh = -sw * 0.38; P.lEl = -0.3; P.rEl = -0.3; P.lSp = 0.08; P.rSp = 0.08
        P.neck = 0.05
      }
    }

    if (!pose.current) pose.current = { ...P }
    const L = f.moving ? 16 : 7
    for (const k in P) pose.current[k] = damp(pose.current[k], P[k], L, dt)
    const q = pose.current
    j.pelvis.position.y = 0.95 + q.py
    j.spine.rotation.x = q.spine
    j.neck.rotation.x = q.neck
    j.neck.rotation.y = q.turn
    j.lSh.rotation.set(q.lSh, 0, q.lSp)
    j.rSh.rotation.set(q.rSh, 0, -q.rSp)
    j.lEl.rotation.x = q.lEl
    j.rEl.rotation.x = q.rEl
    j.lHip.rotation.x = q.lHip
    j.rHip.rotation.x = q.rHip
    j.lKn.rotation.x = q.lKn
    j.rKn.rotation.x = q.rKn
    // keep feet on the ground when crouching
    j.lAnk.rotation.x = -(q.lHip + q.lKn) * 0.9
    j.rAnk.rotation.x = -(q.rHip + q.rKn) * 0.9

    // ── props ──────────────────────────────────────
    const pr = props.current
    const show = (k, v) => pr[k] && (pr[k].visible = v)
    show('apple', s.prop === 'apple')
    show('sapling', s.prop === 'sapling')
    show('shovel', s.prop === 'shovel')
    show('can', s.prop === 'can')
    show('sack', s.prop === 'sack')
    show('basket', s.prop === 'basket')
    show('box', s.prop === 'box')
    if (pr.shovel) {
      if (a === 'dig') {
        const c = Math.sin(t * 2.4)
        pr.shovel.position.set(0.05, 0.55 + c * 0.12, 0.62 + c * 0.05)
        pr.shovel.rotation.set(0.42 + c * 0.18, 0, 0)
      } else {
        pr.shovel.position.set(0.32, 0.95, 0.05)
        pr.shovel.rotation.set(-0.15, 0, -0.25)
      }
    }
    if (pr.can) {
      const pour = a === 'water' ? 0.75 + Math.sin(t * 2) * 0.08 : 0
      pr.can.position.set(-0.15, a === 'water' ? 0.95 : 0.55, a === 'water' ? 0.56 : 0.1)
      pr.can.rotation.set(pour, 0, 0)
      if (pr.spout) pr.spout.getWorldPosition(fx.spout)
    }
    fx.watering = s.prop === 'can' && a === 'water' && s.water
    fx.scattering = a === 'scatter'
    if (j.rHand) j.rHand.getWorldPosition(fx.hand)
    void tmpV
  })

  const m = mats
  return (
    <group ref={root}>
      <group ref={reg('pelvis')} position={[0, 0.95, 0]}>
        {/* hips & trousers top */}
        <mesh material={m.pants} position={[0, 0.02, 0]} castShadow>
          <capsuleGeometry args={[0.13, 0.08, 4, 12]} />
        </mesh>
        {/* legs */}
        {[['l', 0.095], ['r', -0.095]].map(([s, x]) => (
          <group key={s} ref={reg(s + 'Hip')} position={[x, 0, 0]}>
            <Limb r={0.068} len={0.45} mat={m.pants} />
            <group ref={reg(s + 'Kn')} position={[0, -0.45, 0]}>
              <Limb r={0.058} len={0.44} mat={m.pants} />
              <group ref={reg(s + 'Ank')} position={[0, -0.44, 0]}>
                <mesh material={m.boot} position={[0, -0.035, 0.05]} castShadow>
                  <boxGeometry args={[0.11, 0.08, 0.26]} />
                </mesh>
              </group>
            </group>
          </group>
        ))}
        {/* upper body */}
        <group ref={reg('spine')} position={[0, 0.06, 0]}>
          <mesh material={m.shirt} position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.165, 0.15, 0.56, 14]} />
          </mesh>
          {/* shirt hem */}
          <mesh material={m.shirt} position={[0, -0.04, 0]} castShadow>
            <cylinderGeometry args={[0.152, 0.158, 0.16, 14, 1, true]} />
          </mesh>
          {/* sleeveless wool jacket */}
          <mesh material={m.vest} position={[0, 0.3, -0.004]} castShadow>
            <cylinderGeometry args={[0.172, 0.163, 0.5, 14, 1, false, 0.35, Math.PI * 2 - 0.7]} />
          </mesh>
          {/* shoulders */}
          <mesh material={m.shirt} position={[0, 0.54, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.07, 0.3, 4, 10]} />
          </mesh>
          {/* arms */}
          {[['l', 0.22], ['r', -0.22]].map(([s, x]) => (
            <group key={s} ref={reg(s + 'Sh')} position={[x, 0.53, 0]}>
              <Limb r={0.052} len={0.31} mat={m.shirt} />
              <group ref={reg(s + 'El')} position={[0, -0.3, 0]}>
                <Limb r={0.045} len={0.27} mat={m.shirt} />
                <group ref={reg(s + 'Hand')} position={[0, -0.29, 0]}>
                  <mesh material={m.skin} castShadow>
                    <sphereGeometry args={[0.045, 10, 8]} />
                  </mesh>
                  {s === 'r' && (
                    <>
                      <mesh ref={regP('apple')} geometry={geos.apple} material={m.apple} position={[0, -0.03, 0.06]} />
                      <group ref={regP('sapling')} position={[0, -0.02, 0.04]}>
                        <mesh material={m.wood} position={[0, 0.05, 0]}>
                          <cylinderGeometry args={[0.008, 0.012, 0.5, 5]} />
                        </mesh>
                        <mesh geometry={geos.tuft} material={m.leaf} position={[0, 0.3, 0]} />
                      </group>
                    </>
                  )}
                </group>
              </group>
            </group>
          ))}
          {/* neck & head */}
          <group ref={reg('neck')} position={[0, 0.6, 0]}>
            <mesh material={m.skin} position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.045, 0.05, 0.08, 10]} />
            </mesh>
            <group position={[0, 0.15, 0.005]}>
              <mesh material={m.skin} scale={[1, 1.12, 1.02]} castShadow>
                <sphereGeometry args={[0.1, 20, 16]} />
              </mesh>
              <mesh material={m.skin} position={[0, -0.005, 0.1]}>
                <sphereGeometry args={[0.018, 8, 6]} />
              </mesh>
              {[-1, 1].map((sx) => (
                <group key={sx}>
                  <mesh material={m.eye} position={[0.035 * sx, 0.02, 0.088]}>
                    <sphereGeometry args={[0.0105, 8, 6]} />
                  </mesh>
                  <mesh material={m.hair} position={[0.036 * sx, 0.045, 0.09]} rotation={[0, 0, -0.15 * sx]}>
                    <boxGeometry args={[0.032, 0.007, 0.008]} />
                  </mesh>
                  <mesh material={m.skin} position={[0.1 * sx, 0.0, 0]}>
                    <sphereGeometry args={[0.022, 8, 6]} />
                  </mesh>
                </group>
              ))}
              {/* moustache */}
              <mesh material={m.hair} position={[0, -0.035, 0.095]} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.009, 0.05, 3, 6]} />
              </mesh>
              {/* hair at back */}
              <mesh material={m.hair} position={[0, 0.01, -0.02]} scale={[1.03, 0.9, 1]}>
                <sphereGeometry args={[0.1, 14, 10, 0, Math.PI * 2, 0.9, 1.2]} />
              </mesh>
              {/* Himachali topi */}
              <group position={[0, 0.085, -0.008]} rotation={[-0.08, 0, 0]}>
                <mesh material={m.capBand} castShadow>
                  <cylinderGeometry args={[0.107, 0.104, 0.05, 24, 1, true]} />
                </mesh>
                <mesh material={m.capTop} position={[0, 0.035, 0.005]} scale={[1, 0.32, 1.06]} castShadow>
                  <sphereGeometry args={[0.112, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* Root-space props (animated in useFrame) */}
      <group ref={regP('shovel')}>
        <mesh material={m.wood} position={[0, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.02, 1.15, 8]} />
        </mesh>
        <mesh material={m.wood} position={[0, 0.58, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.018, 0.018, 0.14, 8]} />
        </mesh>
        <mesh material={m.metal} position={[0, -0.68, 0.0]} castShadow>
          <boxGeometry args={[0.2, 0.26, 0.015]} />
        </mesh>
      </group>
      <group ref={regP('can')}>
        <mesh material={m.can} castShadow>
          <cylinderGeometry args={[0.1, 0.11, 0.22, 16]} />
        </mesh>
        <mesh material={m.can} position={[0, 0.08, 0.15]} rotation={[0.9, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.022, 0.3, 8]} />
        </mesh>
        <object3D ref={regP('spout')} position={[0, 0.18, 0.27]} />
        <mesh material={m.can} position={[0, 0.13, -0.02]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.08, 0.01, 6, 16, Math.PI]} />
        </mesh>
      </group>
      <group ref={regP('sack')} position={[0.3, 0.62, 0.08]}>
        <mesh material={m.sack} scale={[1, 1.2, 0.8]} castShadow>
          <sphereGeometry args={[0.13, 12, 10]} />
        </mesh>
        <mesh material={m.sack} position={[0, 0.17, 0]}>
          <cylinderGeometry args={[0.04, 0.07, 0.08, 10]} />
        </mesh>
      </group>
      <group ref={regP('basket')} position={[0, 1.02, 0.36]}>
        <Basket fill={24} />
      </group>
      <group ref={regP('box')} position={[0, 1.0, 0.34]}>
        <BoxMesh closed />
      </group>
    </group>
  )
}

