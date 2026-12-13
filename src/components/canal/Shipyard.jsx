import { polar } from './layout.js'

const WOOD = '#8d6e63'

// A dock sticking out into the sea with a ship being built and a crane.
// Local +x points away from the city.
export default function Shipyard({ angle, radius = 12 }) {
  return (
    <group position={polar(radius, angle)} rotation={[0, -angle, 0]}>
      {/* Dock */}
      <mesh position={[2, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[4, 0.3, 3.4]} />
        <meshStandardMaterial color={WOOD} />
      </mesh>
      {[0.6, 1.8, 3, 3.9].map((x) =>
        [-1.6, 1.6].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0, z]}>
            <cylinderGeometry args={[0.08, 0.08, 0.7]} />
            <meshStandardMaterial color="#5d4037" />
          </mesh>
        )),
      )}

      {/* Ship hull under construction */}
      <group position={[2.2, 0.75, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.6, 0.6, 1]} />
          <meshStandardMaterial color="#a1887f" />
        </mesh>
        <mesh position={[1.6, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 1.6]} castShadow>
          <coneGeometry args={[0.32, 0.6, 4]} />
          <meshStandardMaterial color="#a1887f" />
        </mesh>
        <mesh position={[0, 1, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 1.6]} />
          <meshStandardMaterial color={WOOD} />
        </mesh>
        {/* Scaffolding */}
        {[-0.9, 0, 0.9].map((x) => (
          <mesh key={x} position={[x, 0.2, 0.7]}>
            <boxGeometry args={[0.06, 1, 0.06]} />
            <meshStandardMaterial color="#bcaaa4" />
          </mesh>
        ))}
      </group>

      {/* Crane */}
      <group position={[0.6, 0.45, -1.3]}>
        <mesh position={[0, 1.4, 0]} castShadow>
          <boxGeometry args={[0.2, 2.8, 0.2]} />
          <meshStandardMaterial color="#f9a825" />
        </mesh>
        <mesh position={[0.9, 2.75, 0.4]} rotation={[0, -0.4, 0]} castShadow>
          <boxGeometry args={[2.2, 0.15, 0.15]} />
          <meshStandardMaterial color="#f9a825" />
        </mesh>
      </group>
    </group>
  )
}
