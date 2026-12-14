import Building from './Building.jsx'
import Gate from './Gate.jsx'
import House, { deskView } from './House.jsx'
import Tree from './landmarks/Tree.jsx'
import Fountain from './canal/Fountain.jsx'
import BoatRing from './canal/Boats.jsx'
import Houses from './canal/Houses.jsx'
import Shipyard from './canal/Shipyard.jsx'
import { CANAL_ANGLES, CANAL_WIDTH, PROJECT_SPOTS, RINGS, TIERS, polar } from './canal/layout.js'
import { shops } from '../data/shops.js'

const WATER = '#3fa9f5'
// The gate stands in the sea at the mouth of the front canal, facing the default view
const GATE_RADIUS = 12.9
const GATE_ANGLE = CANAL_ANGLES[0]
const FALL = '#8fd3ff'

function Tier({ radius, top }) {
  const bottom = -0.5
  return (
    <group>
      <mesh position={[0, (top + bottom) / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, top - bottom, 64]} />
        <meshStandardMaterial color="#cdb892" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, top + 0.005, 0]} receiveShadow>
        <circleGeometry args={[radius, 64]} />
        <meshStandardMaterial color="#e8dcc0" />
      </mesh>
    </group>
  )
}

// One straight canal running down the hill, with a waterfall off each tier edge
function StraightCanal({ angle }) {
  return (
    <group rotation={[0, -angle, 0]}>
      {TIERS.map(({ radius, top }, i) => {
        const inner = i === TIERS.length - 1 ? 1.6 : TIERS[i + 1].radius
        const below = i === 0 ? 0 : TIERS[i - 1].top
        return (
          <group key={i}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(inner + radius) / 2, top + 0.03, 0]}>
              <planeGeometry args={[radius - inner, CANAL_WIDTH]} />
              <meshStandardMaterial color={WATER} />
            </mesh>
            <mesh position={[radius + 0.03, (top + below) / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[CANAL_WIDTH, top - below]} />
              <meshStandardMaterial color={FALL} transparent opacity={0.85} side={2} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export default function City({ onSelect, onOpenPanel }) {
  const placed = shops.slice(0, PROJECT_SPOTS.length).map((shop, i) => {
    const [tier, angle, radius] = PROJECT_SPOTS[i]
    return {
      ...shop,
      height: shop.height ?? 2.2,
      position: shop.kind === 'gate' ? polar(GATE_RADIUS, GATE_ANGLE, 0) : polar(radius, angle, TIERS[tier].top),
    }
  })

  // Home is a gate out at sea plus a house on its spot just inside the city.
  // Clicking either one flies the camera in to the desk inside the house.
  const homeIndex = placed.findIndex((shop) => shop.kind === 'gate')
  let housePosition = null
  if (homeIndex !== -1) {
    const [tier, angle, radius] = PROJECT_SPOTS[homeIndex]
    housePosition = polar(radius, angle, TIERS[tier].top)
    placed[homeIndex].focus = deskView(housePosition)
  }

  return (
    <group>
      {/* Sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[80, 64]} />
        <meshStandardMaterial color="#2e86c1" />
      </mesh>

      {TIERS.map((tier, i) => (
        <Tier key={i} {...tier} />
      ))}

      {/* Ring canals */}
      {RINGS.map(({ inner, outer, y }, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, y + 0.02, 0]}>
          <ringGeometry args={[inner, outer, 96]} />
          <meshStandardMaterial color={WATER} />
        </mesh>
      ))}

      {CANAL_ANGLES.map((angle) => (
        <StraightCanal key={angle} angle={angle} />
      ))}

      <Fountain position={[0, TIERS[2].top, 0]} />

      <BoatRing radius={(RINGS[0].inner + RINGS[0].outer) / 2} y={RINGS[0].y} count={5} speed={0.08} colors={['#6d4c41', '#1565c0', '#c62828']} />
      <BoatRing radius={(RINGS[1].inner + RINGS[1].outer) / 2} y={RINGS[1].y} count={3} speed={-0.12} colors={['#2e7d32', '#6d4c41']} />
      <BoatRing radius={18} y={0} count={4} speed={0.04} colors={['#5d4037', '#37474f']} />

      <Houses tier={0} radius={10.5} y={TIERS[0].top} count={44} seed={11} />
      <Houses tier={1} radius={6.7} y={TIERS[1].top} count={28} seed={23} />
      <Houses tier={2} radius={3.4} y={TIERS[2].top} count={16} seed={37} />

      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a) => (
        <Tree key={a} position={polar(2.2, a, TIERS[2].top)} />
      ))}

      <Shipyard angle={0} />
      <Shipyard angle={Math.PI} />

      {housePosition && <House project={placed[homeIndex]} position={housePosition} onSelect={onSelect} onOpenPanel={onOpenPanel} />}

      {placed.map((shop) => (
        shop.kind === 'gate' ? (
          <Gate key={shop.id} project={shop} onSelect={onSelect} />
        ) : (
          <Building key={shop.id} project={shop} onSelect={onSelect} />
        )
      ))}
    </group>
  )
}
