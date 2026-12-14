import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { seaHeight } from './waves.js'

const spot = new THREE.Vector3()

function Boat({ radius, angle, color, atSea }) {
  // Boats out at sea bob and rock on the waves; canal water is flat
  const hull = useRef()
  useFrame(({ clock }) => {
    if (!atSea) return
    const t = clock.elapsedTime
    hull.current.position.y = 0
    hull.current.getWorldPosition(spot)
    const here = seaHeight(spot.x, spot.z, t)
    hull.current.position.y = here
    hull.current.rotation.x = (seaHeight(spot.x, spot.z + 0.4, t) - here) * 1.2
    hull.current.rotation.z = (here - seaHeight(spot.x + 0.4, spot.z, t)) * 1.2
  })
  // Placed on the ring, pointing along the direction of travel
  return (
    <group rotation={[0, -angle, 0]}>
      <group ref={hull} position={[radius, 0, 0]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <boxGeometry args={[0.25, 0.14, 0.7]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[0, 0.08, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.12, 0.2, 4]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[0, 0.22, -0.1]}>
          <boxGeometry args={[0.18, 0.12, 0.25]} />
          <meshStandardMaterial color="#f5f0e1" />
        </mesh>
      </group>
    </group>
  )
}

// A set of boats circling one ring canal
export default function BoatRing({ radius, y, count, speed, colors }) {
  const ring = useRef()
  useFrame((_, delta) => {
    ring.current.rotation.y -= delta * speed
  })
  return (
    <group ref={ring} position={[0, y, 0]}>
      {Array.from({ length: count }, (_, i) => (
        <Boat
          key={i}
          radius={radius}
          angle={(i / count) * Math.PI * 2 + 0.2}
          color={colors[i % colors.length]}
          atSea={y === 0}
        />
      ))}
    </group>
  )
}
