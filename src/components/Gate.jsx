import { useState } from 'react'
import { useSignTexture } from './Building.jsx'

const SPAN = 1.4 // half the distance between the pillars: wide enough for boats
const PILLAR = 0.45
const PILLAR_HEIGHT = 2.6
const STONE = '#efe4c8'
const TRIM = '#cdb892'
const TOP = PILLAR_HEIGHT + SPAN + 0.25 // the flat top resting on the arch

// The city's sea gate: two stone pillars standing in the water at the mouth of a
// canal, with an arch and a name sign. Local +x faces out toward the sea.
export default function Gate({ project, onSelect }) {
  const [hovered, setHovered] = useState(false)
  const { position, color, name } = project
  const facing = -Math.atan2(position[2], position[0])
  const sign = useSignTexture(name, color)
  const glow = hovered ? 0.25 : 0

  return (
    <group position={position} rotation={[0, facing, 0]}>
      <group
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = 'auto'
        }}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(project)
        }}
      >
        {[-SPAN, SPAN].map((z) => (
          <group key={z} position={[0, 0, z]}>
            {/* Stone footing in the water, then the pillar */}
            <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
              <boxGeometry args={[PILLAR + 0.3, 0.3, PILLAR + 0.3]} />
              <meshStandardMaterial color={TRIM} />
            </mesh>
            <mesh position={[0, PILLAR_HEIGHT / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[PILLAR, PILLAR_HEIGHT, PILLAR]} />
              <meshStandardMaterial color={STONE} emissive={color} emissiveIntensity={glow} />
            </mesh>

            {/* Upper pillar, so the flat top rests on both sides */}
            <mesh position={[0, (PILLAR_HEIGHT + TOP) / 2, 0]} castShadow>
              <boxGeometry args={[PILLAR - 0.06, TOP - PILLAR_HEIGHT, PILLAR - 0.06]} />
              <meshStandardMaterial color={STONE} emissive={color} emissiveIntensity={glow} />
            </mesh>

            {/* Banner hanging on the sea side */}
            <mesh position={[PILLAR / 2 + 0.01, PILLAR_HEIGHT - 0.6, 0]} castShadow>
              <boxGeometry args={[0.03, 0.8, 0.24]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hovered ? 0.4 : 0.1} />
            </mesh>

            {/* Lantern at each end of the flat top */}
            <mesh position={[0, TOP + 0.19, 0]}>
              <boxGeometry args={[0.16, 0.22, 0.16]} />
              <meshStandardMaterial color="#ffe082" emissive="#ffca28" emissiveIntensity={hovered ? 1.4 : 0.7} />
            </mesh>
          </group>
        ))}

        {/* Rounded arch joining the pillars */}
        <mesh position={[0, PILLAR_HEIGHT, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[SPAN, 0.17, 8, 32, Math.PI]} />
          <meshStandardMaterial color={STONE} emissive={color} emissiveIntensity={glow} />
        </mesh>

        {/* Flat top over the arch, holding the sign */}
        <mesh position={[0, TOP, 0]} castShadow>
          <boxGeometry args={[PILLAR + 0.1, 0.16, SPAN * 2 + PILLAR + 0.2]} />
          <meshStandardMaterial color={TRIM} />
        </mesh>
        <group position={[0, TOP + 0.4, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.08, 0.6, 2.2]} />
            <meshStandardMaterial color="#5d4037" />
          </mesh>
          {/* Sign faces both ways: out to sea and into the city */}
          {[1, -1].map((side) => (
            <mesh key={side} position={[side * 0.045, 0, 0]} rotation={[0, (side * Math.PI) / 2, 0]}>
              <planeGeometry args={[2.1, 0.52]} />
              <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={hovered ? 0.6 : 0.25} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}
