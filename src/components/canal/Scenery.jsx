// Atmosphere and small details around the canal city: animated water, sky,
// clouds, seagulls, street lamps, trees, footbridges and a lighthouse.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CANAL_ANGLES, CANAL_WIDTH, PROJECT_SPOTS, TIERS, angleGap, polar, seededRandom } from './layout.js'
import { skyGradient, waterNormals } from './textures.js'
import { WAVE_GLSL } from './waves.js'

function addWaves(shader, material) {
  shader.uniforms.uTime = { value: 0 }
  material.userData.shader = shader
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${WAVE_GLSL}`)
    .replace(
      '#include <beginnormal_vertex>',
      `#include <beginnormal_vertex>
      // Tilt the normal to follow the wave slope
      float e = 0.15;
      float hx = waveHeight(position.xy + vec2(e, 0.0)) - waveHeight(position.xy - vec2(e, 0.0));
      float hy = waveHeight(position.xy + vec2(0.0, e)) - waveHeight(position.xy - vec2(0.0, e));
      objectNormal = normalize(vec3(-hx / (2.0 * e), -hy / (2.0 * e), 1.0));`,
    )
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n      transformed.z += waveHeight(position.xy);')
}

// Shimmering water: a scrolling ripple normal map on a glossy surface, so the
// sun and sky glint off it. `repeat` sets the ripple size for this surface,
// `speed` how fast the ripples drift, and `waves` adds a rolling swell (needs a
// finely divided plane).
export function WaterMaterial({ color = '#3fa9f5', repeat = [4, 4], speed = 1, opacity = 1, waves = false }) {
  const normals = useMemo(() => {
    const texture = waterNormals().clone()
    texture.repeat.set(...repeat)
    return texture
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repeat[0], repeat[1]])
  const material = useRef()
  useFrame(({ clock }, delta) => {
    const { offset } = material.current.normalMap
    offset.x += delta * 0.05 * speed
    offset.y += delta * 0.032 * speed
    const shader = material.current.userData.shader
    if (shader) shader.uniforms.uTime.value = clock.elapsedTime
  })
  return (
    <meshStandardMaterial
      ref={material}
      color={color}
      normalMap={normals}
      normalScale={[0.6, 0.6]}
      roughness={0.12}
      metalness={0.15}
      transparent={opacity < 1}
      opacity={opacity}
      onBeforeCompile={waves ? (shader) => addWaves(shader, material.current) : undefined}
      customProgramCacheKey={() => (waves ? 'water-waves' : 'water')}
    />
  )
}

// Big sky dome behind everything; its horizon blends into the fog
export function SkyDome() {
  return (
    <mesh scale={160} renderOrder={-1}>
      <sphereGeometry args={[1, 32, 16]} />
      <meshBasicMaterial map={skyGradient()} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

// Puffy low-poly clouds drifting slowly around the city
export function Clouds() {
  const group = useRef()
  const clouds = useMemo(() => {
    const rand = seededRandom(41)
    return Array.from({ length: 9 }, (_, i) => {
      const angle = (i / 9) * Math.PI * 2 + rand() * 0.4
      return {
        position: polar(62 + rand() * 16, angle, 26 + rand() * 8),
        scale: 2.6 + rand() * 1.8,
        puffs: Array.from({ length: 4 + Math.floor(rand() * 3) }, (_, j) => ({
          position: [(j - 2) * 1.1 + rand() * 0.4, rand() * 0.5, (rand() - 0.5) * 1.2],
          size: 0.8 + rand() * 0.7,
        })),
      }
    })
  }, [])
  useFrame((_, delta) => {
    group.current.rotation.y += delta * 0.006
  })
  return (
    <group ref={group}>
      {clouds.map((cloud, i) => (
        <group key={i} position={cloud.position} scale={cloud.scale}>
          {cloud.puffs.map((puff, j) => (
            <mesh key={j} position={puff.position} scale={[puff.size, puff.size * 0.7, puff.size]}>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.3} flatShading fog={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

// Seagulls gliding in loose circles above the city, flapping now and then
function Gull({ radius, height, speed, phase }) {
  const body = useRef()
  const left = useRef()
  const right = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase
    body.current.position.set(Math.cos(t) * radius, height + Math.sin(t * 2.3) * 0.4, Math.sin(t) * radius)
    // Face along the circle, banking into the turn
    body.current.rotation.set(0, -t - (speed > 0 ? 0 : Math.PI), speed > 0 ? 0.25 : -0.25)
    // Flap in bursts, glide in between
    const flap = Math.sin(clock.elapsedTime * 9 + phase) * Math.max(0, Math.sin(clock.elapsedTime * 0.7 + phase)) * 0.6
    left.current.rotation.x = 0.15 + flap
    right.current.rotation.x = -0.15 - flap
  })
  return (
    <group ref={body}>
      <mesh>
        <boxGeometry args={[0.07, 0.06, 0.26]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
      <group ref={left}>
        <mesh position={[0, 0, 0.18]}>
          <boxGeometry args={[0.1, 0.01, 0.34]} />
          <meshStandardMaterial color="#eceff1" />
        </mesh>
      </group>
      <group ref={right}>
        <mesh position={[0, 0, -0.18]}>
          <boxGeometry args={[0.1, 0.01, 0.34]} />
          <meshStandardMaterial color="#eceff1" />
        </mesh>
      </group>
    </group>
  )
}

export function Seagulls() {
  return (
    <group>
      {[
        [9, 9.5, 0.22, 0],
        [11, 10.5, 0.2, 2],
        [7.5, 11, -0.26, 4],
        [14, 8.5, 0.16, 1],
        [12.5, 12, -0.18, 3],
      ].map(([radius, height, speed, phase]) => (
        <Gull key={phase} radius={radius} height={height} speed={speed} phase={phase} />
      ))}
    </group>
  )
}

// White foam lapping at the foot of the city wall
export function Foam() {
  const ring = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    ring.current.material.opacity = 0.45 + Math.sin(t * 1.4) * 0.15
    ring.current.scale.setScalar(1 + Math.sin(t * 1.4) * 0.006)
  })
  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <ringGeometry args={[TIERS[0].radius - 0.05, TIERS[0].radius + 0.55, 96]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.5} depthWrite={false} />
    </mesh>
  )
}

// Spots kept clear of lamps and trees: canals, shop and home spots, shipyards
function isClear(angle, radius, tier, room) {
  if (CANAL_ANGLES.some((a) => angleGap(a, angle) * radius < CANAL_WIDTH / 2 + room)) return false
  if (PROJECT_SPOTS.some(([t, a]) => t === tier && angleGap(a, angle) * radius < 1.6 + room)) return false
  if (tier === 0 && [0, Math.PI].some((a) => angleGap(a, angle) * radius < 1.9 + room)) return false
  return true
}

// Draws many copies of one mesh in a single draw call
function Instanced({ positions, geometry, material, castShadow }) {
  const mesh = useRef()
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4()
    positions.forEach(({ position, scale = 1, rotation = 0 }, i) => {
      matrix.compose(
        new THREE.Vector3(...position),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotation),
        new THREE.Vector3(scale, scale, scale),
      )
      mesh.current.setMatrixAt(i, matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [positions])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, positions.length]} castShadow={castShadow}>
      {geometry}
      {material}
    </instancedMesh>
  )
}

// Street lamps along the edge of the lower two tiers, with warm glowing lanterns
export function StreetLamps() {
  const lamps = useMemo(() => {
    const result = []
    for (const [tier, radius, count] of [
      [0, 11.75, 40],
      [1, 7.78, 26],
    ]) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + 0.05
        if (isClear(angle, radius, tier, 0.2)) result.push({ position: polar(radius, angle, TIERS[tier].top) })
      }
    }
    return result
  }, [])
  const heads = useMemo(() => lamps.map(({ position: [x, y, z] }) => ({ position: [x, y + 0.62, z] })), [lamps])
  return (
    <group>
      <Instanced
        positions={lamps}
        castShadow
        geometry={<cylinderGeometry args={[0.025, 0.035, 0.6, 6]} />}
        material={<meshStandardMaterial color="#37474f" metalness={0.5} roughness={0.4} />}
      />
      <Instanced
        positions={lamps.map(({ position: [x, y, z] }) => ({ position: [x, y + 0.31, z] }))}
        geometry={<cylinderGeometry args={[0.05, 0.05, 0.04, 6]} />}
        material={<meshStandardMaterial color="#263238" />}
      />
      <Instanced
        positions={heads}
        geometry={<sphereGeometry args={[0.065, 10, 8]} />}
        material={<meshStandardMaterial color="#fff3c4" emissive="#ffc94d" emissiveIntensity={1.6} />}
      />
    </group>
  )
}

// Round trees dotted along the promenades and around the top plaza
export function Trees() {
  const trees = useMemo(() => {
    const rand = seededRandom(73)
    const result = []
    for (const [tier, radius, count] of [
      [0, 11.35, 22],
      [1, 7.45, 14],
      [2, 1.55, 6],
    ]) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + 0.17 + rand() * 0.05
        if (tier < 2 && !isClear(angle, radius, tier, 0.35)) continue
        if (tier === 2 && CANAL_ANGLES.some((a) => angleGap(a, angle) < 0.3)) continue
        result.push({ position: polar(radius, angle, TIERS[tier].top), scale: 0.75 + rand() * 0.4, rotation: rand() * 6 })
      }
    }
    return result
  }, [])
  const canopies = useMemo(
    () => trees.map(({ position: [x, y, z], scale, rotation }) => ({ position: [x, y + 0.55 * scale, z], scale, rotation })),
    [trees],
  )
  return (
    <group>
      <Instanced
        positions={trees}
        castShadow
        geometry={<cylinderGeometry args={[0.04, 0.06, 0.5, 6]} />}
        material={<meshStandardMaterial color="#795548" />}
      />
      <Instanced
        positions={canopies}
        castShadow
        geometry={<icosahedronGeometry args={[0.28, 0]} />}
        material={<meshStandardMaterial color="#5fa04e" flatShading />}
      />
      <Instanced
        positions={canopies.map(({ position: [x, y, z], scale, rotation }) => ({
          position: [x + 0.08 * scale, y + 0.16 * scale, z - 0.05 * scale],
          scale: scale * 0.7,
          rotation: rotation + 1,
        }))}
        geometry={<icosahedronGeometry args={[0.28, 0]} />}
        material={<meshStandardMaterial color="#7cbf5e" flatShading />}
      />
    </group>
  )
}

// Little arched footbridges across each straight canal on the lower two tiers
function Footbridge({ angle, radius, y }) {
  const span = CANAL_WIDTH + 0.3
  const rise = 0.14
  // Three planks tilted into a shallow arch
  const pieces = [
    { x: -span / 3, tilt: 0.38, lift: rise * 0.55 },
    { x: 0, tilt: 0, lift: rise },
    { x: span / 3, tilt: -0.38, lift: rise * 0.55 },
  ]
  return (
    // Local x runs across the canal, z along it
    <group position={polar(radius, angle, y)} rotation={[0, -angle + Math.PI / 2, 0]}>
      {pieces.map(({ x, tilt, lift }) => (
        <mesh key={x} position={[x, lift, 0]} rotation={[0, 0, tilt]} castShadow receiveShadow>
          <boxGeometry args={[span / 3 + 0.04, 0.05, 0.36]} />
          <meshStandardMaterial color="#d7c4a0" />
        </mesh>
      ))}
      {/* Railings */}
      {[-0.17, 0.17].map((z) => (
        <group key={z}>
          {pieces.map(({ x, tilt, lift }) => (
            <mesh key={x} position={[x, lift + 0.12, z]} rotation={[0, 0, tilt]}>
              <boxGeometry args={[span / 3 + 0.04, 0.03, 0.03]} />
              <meshStandardMaterial color="#8d6e63" />
            </mesh>
          ))}
          {[-span / 2, 0, span / 2].map((x) => (
            <mesh key={x} position={[x, (x === 0 ? rise : 0.02) + 0.06, z]}>
              <boxGeometry args={[0.03, 0.12, 0.03]} />
              <meshStandardMaterial color="#8d6e63" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

export function Footbridges() {
  return (
    <group>
      {CANAL_ANGLES.flatMap((angle) => [
        <Footbridge key={`0-${angle}`} angle={angle} radius={9.7} y={TIERS[0].top} />,
        <Footbridge key={`1-${angle}`} angle={angle} radius={6.1} y={TIERS[1].top} />,
      ])}
    </group>
  )
}

// A striped lighthouse on a rocky islet, its beam sweeping across the sea
export function Lighthouse({ angle = CANAL_ANGLES[0] + 0.5, radius = 17.5 }) {
  const beam = useRef()
  useFrame((_, delta) => {
    beam.current.rotation.y += delta * 0.7
  })
  const stripes = [0, 1, 2, 3]
  return (
    <group position={polar(radius, angle, 0)}>
      {/* Rocks */}
      {[
        [0, 0, 0, 1.3],
        [0.9, -0.1, 0.4, 0.7],
        [-0.7, -0.1, -0.6, 0.8],
        [0.3, -0.15, -1, 0.55],
      ].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s, s * 0.55, s]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#8a8f93" flatShading />
        </mesh>
      ))}
      {/* Tower in red and white bands */}
      {stripes.map((i) => (
        <mesh key={i} position={[0, 0.85 + i * 0.6, 0]} castShadow>
          <cylinderGeometry args={[0.42 - (i + 1) * 0.04, 0.42 - i * 0.04, 0.6, 20]} />
          <meshStandardMaterial color={i % 2 ? '#fafafa' : '#d84339'} />
        </mesh>
      ))}
      {/* Gallery, lantern room and cap */}
      <mesh position={[0, 3.2, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.06, 20]} />
        <meshStandardMaterial color="#37474f" />
      </mesh>
      <mesh position={[0, 3.45, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.42, 12]} />
        <meshStandardMaterial color="#fff8e1" emissive="#ffe082" emissiveIntensity={2} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 3.8, 0]} castShadow>
        <coneGeometry args={[0.28, 0.32, 12]} />
        <meshStandardMaterial color="#37474f" />
      </mesh>
      <pointLight position={[0, 3.45, 0]} color="#ffe082" intensity={3} distance={6} />
      {/* Sweeping beam: a long faint cone pointing out sideways */}
      <group ref={beam} position={[0, 3.45, 0]}>
        <mesh position={[3, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.7, 6, 20, 1, true]} />
          <meshBasicMaterial
            color="#fff3c4"
            transparent
            opacity={0.07}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  )
}
