import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

function Boat({ radius, angle, color }) {
  // Placed on the ring, pointing along the direction of travel
  return (
    <group rotation={[0, -angle, 0]}>
      <group position={[radius, 0, 0]}>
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
        />
      ))}
    </group>
  )
}
