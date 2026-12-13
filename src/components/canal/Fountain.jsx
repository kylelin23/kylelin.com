import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { seededRandom } from './layout.js'

const WATER = '#6ec6ff'
const DROPS = 160
const TOP = 3.4 // where the spray starts (top of the water column)
const LAND = 0.4 // basin water level
const UP = 2 // upward speed
const GRAVITY = 6
// Time for a droplet to rise and fall back into the basin
const FLIGHT = (UP + Math.sqrt(UP * UP + 2 * GRAVITY * (TOP - LAND))) / GRAVITY

export default function Fountain({ position }) {
  const drops = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const seeds = useMemo(() => {
    const rand = seededRandom(7)
    return Array.from({ length: DROPS }, () => ({
      angle: rand() * Math.PI * 2,
      reach: 1 + rand() * 0.35,
      phase: rand() * FLIGHT,
    }))
  }, [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    seeds.forEach((d, i) => {
      const tau = (t + d.phase) % FLIGHT
      const r = (d.reach / FLIGHT) * tau
      dummy.position.set(
        Math.cos(d.angle) * r,
        TOP + UP * tau - 0.5 * GRAVITY * tau * tau,
        Math.sin(d.angle) * r,
      )
      dummy.updateMatrix()
      drops.current.setMatrixAt(i, dummy.matrix)
    })
    drops.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group position={position}>
      {/* Basin */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.5, 1.6, 0.4, 32]} />
        <meshStandardMaterial color="#cdbf9e" />
      </mesh>
      <mesh position={[0, 0.41, 0]}>
        <cylinderGeometry args={[1.35, 1.35, 0.02, 32]} />
        <meshStandardMaterial color={WATER} />
      </mesh>
      {/* Stone pillar */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.5, 1, 12]} />
        <meshStandardMaterial color="#e2d6b8" />
      </mesh>
      {/* Water column */}
      <mesh position={[0, 2.4, 0]}>
        <cylinderGeometry args={[0.18, 0.3, 2, 12]} />
        <meshStandardMaterial color={WATER} transparent opacity={0.8} emissive={WATER} emissiveIntensity={0.3} />
      </mesh>
      {/* Spray */}
      <instancedMesh ref={drops} args={[null, null, DROPS]}>
        <sphereGeometry args={[0.07, 6, 6]} />
        <meshStandardMaterial color={WATER} emissive={WATER} emissiveIntensity={0.4} />
      </instancedMesh>
    </group>
  )
}
