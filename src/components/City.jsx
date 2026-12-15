import Building from './Building.jsx'
import Gate from './Gate.jsx'
import House, { deskView } from './House.jsx'
import Tree from './landmarks/Tree.jsx'
import Fountain from './canal/Fountain.jsx'
import BoatRing from './canal/Boats.jsx'
import Houses from './canal/Houses.jsx'
import Shipyard from './canal/Shipyard.jsx'
import { CANAL_ANGLES, CANAL_WIDTH, PROJECT_SPOTS, RINGS, TIERS, polar } from './canal/layout.js'
import { Clouds, Foam, Footbridges, Lighthouse, Seagulls, SkyDome, StreetLamps, Trees, WaterMaterial } from './canal/Scenery.jsx'
import { paving, stoneWall } from './canal/textures.js'
import { shops } from '../data/shops.js'
import { useMemo } from 'react'

const WATER = '#3fa9f5'
// The gate stands in the sea at the mouth of the front canal, facing the default view
const GATE_RADIUS = 12.9
const GATE_ANGLE = CANAL_ANGLES[0]
const FALL = '#8fd3ff'

// One round tier: a sandstone block wall with a paved plaza on top
function Tier({ radius, top }) {
  const bottom = -0.5
  const height = top - bottom
  const [stone, stones] = useMemo(() => {
    // Blocks about 0.7 wide and 0.25 tall, whatever the tier's size
    const wall = stoneWall().clone()
    wall.repeat.set(Math.round((Math.PI * 2 * radius) / 2.8), height / 2)
    const plaza = paving().clone()
    plaza.repeat.set(radius / 1.4, radius / 1.4)
    return [wall, plaza]
  }, [radius, height])
  return (
    <group>
      <mesh position={[0, (top + bottom) / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, height, 96, 1, true]} />
        <meshStandardMaterial map={stone} roughness={0.9} />
      </mesh>
      {/* Coping stones along the top edge */}
      <mesh position={[0, top - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius, 0.06, 6, 96]} />
        <meshStandardMaterial color="#e3d3ad" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, top + 0.005, 0]} receiveShadow>
        <circleGeometry args={[radius, 96]} />
        <meshStandardMaterial map={stones} roughness={0.95} />
      </mesh>
    </group>
  )
}

// One straight canal running down the hill, with a waterfall off each tier edge.
// `fromSpring` starts it on the second tier instead, welling out of a stone spout at
// the foot of the top tier's wall (the front canal: Home stands above it).
function StraightCanal({ angle, fromSpring = false }) {
  const spring = TIERS[TIERS.length - 1].radius
  return (
    <group rotation={[0, -angle, 0]}>
      {fromSpring && (
        <group position={[spring, TIERS[TIERS.length - 2].top, 0]}>
          {/* Arched stone spout in the wall, with water pouring into a little pool */}
          <mesh position={[0.06, 0.32, 0]} castShadow>
            <boxGeometry args={[0.16, 0.5, CANAL_WIDTH + 0.22]} />
            <meshStandardMaterial color="#cdb892" />
          </mesh>
          <mesh position={[0.15, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.2, 12]} />
            <meshStandardMaterial color="#a89470" />
          </mesh>
          <mesh position={[0.26, 0.22, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.12, 0.38]} />
            <WaterMaterial color={FALL} repeat={[0.1, 0.3]} speed={-4} opacity={0.85} />
          </mesh>
          <mesh position={[0.28, 0.05, 0]} scale={[1, 0.4, 1]}>
            <sphereGeometry args={[0.16, 12, 8]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.6} roughness={0.3} />
          </mesh>
        </group>
      )}
      {TIERS.map(({ radius, top }, i) => {
        if (fromSpring && i === TIERS.length - 1) return null
        const inner = i === TIERS.length - 1 ? 1.6 : TIERS[i + 1].radius
        const below = i === 0 ? 0 : TIERS[i - 1].top
        return (
          <group key={i}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(inner + radius) / 2, top + 0.03, 0]} receiveShadow>
              <planeGeometry args={[radius - inner, CANAL_WIDTH]} />
              <WaterMaterial color={WATER} repeat={[(radius - inner) / 2, 0.3]} />
            </mesh>
            {/* Stone edging along both banks */}
            {[-1, 1].map((side) => (
              <mesh key={side} position={[(inner + radius) / 2, top + 0.03, side * (CANAL_WIDTH / 2 + 0.03)]} castShadow>
                <boxGeometry args={[radius - inner, 0.06, 0.06]} />
                <meshStandardMaterial color="#e3d3ad" />
              </mesh>
            ))}
            <mesh position={[radius + 0.03, (top + below) / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[CANAL_WIDTH, top - below]} />
              <WaterMaterial color={FALL} repeat={[0.3, (top - below) / 1.5]} speed={-4} opacity={0.85} />
            </mesh>
            {/* Splash where the fall meets the water below */}
            <mesh position={[radius + 0.25, below + 0.06, 0]} scale={[1, 0.4, 1]}>
              <sphereGeometry args={[0.32, 12, 8]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.6} roughness={0.3} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export default function City({ onSelect, onOpenPanel, onLeaveHome, onRoomClick }) {
  const placed = shops.slice(0, PROJECT_SPOTS.length).map((shop, i) => {
    const [tier, angle, radius] = PROJECT_SPOTS[i]
    return {
      ...shop,
      height: shop.height ?? 2.2,
      position: shop.kind === 'gate' ? polar(GATE_RADIUS, GATE_ANGLE, 0) : polar(radius, angle, TIERS[tier].top),
    }
  })

  // Home is a gate out at sea plus a house on the top tier, in front of the fountain.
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
      <SkyDome />
      {/* Open sea: a finely divided plane so it can roll with waves */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[170, 170, 170, 170]} />
        <WaterMaterial color="#2f8fcc" repeat={[42, 42]} waves />
      </mesh>
      <Foam />

      {TIERS.map((tier, i) => (
        <Tier key={i} {...tier} />
      ))}

      {/* Ring canals */}
      {RINGS.map(({ inner, outer, y }, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, y + 0.02, 0]}>
          <ringGeometry args={[inner, outer, 96]} />
          <WaterMaterial color={WATER} repeat={[(outer * 2) / 2, (outer * 2) / 2]} />
        </mesh>
      ))}

      {CANAL_ANGLES.map((angle, i) => (
        <StraightCanal key={angle} angle={angle} fromSpring={i === 0} />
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

      <StreetLamps />
      <Trees />
      <Footbridges />
      <Lighthouse />
      <Clouds />
      <Seagulls />

      <Shipyard angle={0} />
      <Shipyard angle={Math.PI} />

      {housePosition && <House project={placed[homeIndex]} position={housePosition} onSelect={onSelect} onOpenPanel={onOpenPanel} onLeave={onLeaveHome} onEmptyClick={onRoomClick} />}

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
