import { useMemo } from 'react'
import { CANAL_ANGLES, PROJECT_SPOTS, angleGap, polar, seededRandom } from './layout.js'
import { facade } from './textures.js'

const WALLS = ['#f6d7b0', '#f4b6a6', '#fbe7a1', '#cfe3f0', '#e8d3ec', '#fffaf0']
const ROOFS = ['#d9643a', '#c0392b', '#e67e22', '#5d8aa8']

// A ring of Venetian-style houses on one tier.
// Skips canals and project spots so nothing overlaps.
export default function Houses({ tier, radius, y, count, seed }) {
  const houses = useMemo(() => {
    const rand = seededRandom(seed)
    const blocked = PROJECT_SPOTS.filter(([t]) => t === tier).map(([, a]) => a)
    const result = []
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const width = 0.7 + rand() * 0.3
      const height = 0.8 + rand() * 0.9
      const wall = WALLS[Math.floor(rand() * WALLS.length)]
      const roof = ROOFS[Math.floor(rand() * ROOFS.length)]
      const chimney = rand() < 0.45
      const nearCanal = CANAL_ANGLES.some((a) => angleGap(a, angle) * radius < 0.9)
      const nearProject = blocked.some((a) => angleGap(a, angle) * radius < 1.6)
      if (nearCanal || nearProject) continue
      result.push({ angle, width, height, wall, roof, chimney })
    }
    return result
  }, [tier, radius, count, seed])

  return (
    <group>
      {houses.map(({ angle, width, height, wall, roof, chimney }) => (
        <group key={angle} position={polar(radius, angle, y)} rotation={[0, -angle, 0]}>
          {/* Walls with windows and a door painted on every side; taller houses get two floors */}
          <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, height, width]} />
            <meshStandardMaterial color={wall} map={facade(height > 1.25 ? 2 : 1)} roughness={0.85} />
          </mesh>
          <mesh position={[0, height + 0.18, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[width * 0.8, 0.36, 4]} />
            <meshStandardMaterial color={roof} flatShading roughness={0.7} />
          </mesh>
          {chimney && (
            <mesh position={[width * 0.2, height + 0.25, width * 0.15]} castShadow>
              <boxGeometry args={[0.1, 0.28, 0.1]} />
              <meshStandardMaterial color="#a1887f" />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}
