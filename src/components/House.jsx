import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { seededRandom } from './canal/layout.js'
import { useSignTexture } from './Building.jsx'
import { SIGN_SCALE } from './viewport.js'

// Kyle's house: solid from outside, with a furnished room inside.
// The outer walls only draw their outside faces, so once the camera is
// inside they disappear and the room's own inner walls show instead.
// Local +x is the front door, facing out toward the sea.
const DEPTH = 2.6 // front to back (x): deep enough for room between the desk and the door
const WIDTH = 2.2 // side to side (z)
const WALL = 1.6
// Home is built a size up from the shops so it stands out (the most it can be and
// still fit between the fountain and the top tier's edge)
const HOUSE_SCALE = 1.1
// The Home sign's size next to the shop signs: a bit bigger on wide screens so it
// stands out; on phones (where every sign is already scaled up) the same as theirs
const HOME_SIGN_SCALE = SIGN_SCALE > 1 ? SIGN_SCALE : 1.25
const INSET = 0.02 // inner walls sit just inside the outer shell

const DESK_TOP = 0.42
const DESK_X = -DEPTH / 2 + 0.3 // pushed against the back wall
// The desk runs along the back wall from z0 to z1; the record player sits on the -z end
const DESK_Z0 = -0.85
const DESK_Z1 = 0.45

const WALL_COLOR = '#f6d7b0'
const ROOF_COLOR = '#c0392b'
const INNER_WALL = '#fbf3e6'
const FLOOR = '#c8a27a'
const WOOD = '#8d6e63'

// Where the camera goes to look at the desk, in world space.
// `via` is a point just outside the front door, so the camera comes in
// (and goes back out) through the door rather than the roof.
export function deskView(position) {
  const [x, y, z] = position
  const angle = Math.atan2(z, x)
  const toWorld = (lx, ly, lz) =>
    new THREE.Vector3(
      x + (lx * Math.cos(angle) - lz * Math.sin(angle)) * HOUSE_SCALE,
      y + ly * HOUSE_SCALE,
      z + (lx * Math.sin(angle) + lz * Math.cos(angle)) * HOUSE_SCALE,
    )
  return {
    // Aimed a little above the desk so the TV on the wall above it is in view too
    target: toWorld(DESK_X, DESK_TOP + 0.2, 0),
    // Just behind the chair, looking down at the desk
    position: toWorld(DESK_X + 0.9, 1.05, 0.2),
    via: toWorld(DEPTH / 2 + 2.3, 1.1, 0.2),
    // Once there, dragging turns the view on the spot: the orbit point sits
    // this close in front of the camera
    orbitReach: 0.05,
    room: { origin: new THREE.Vector3(x, y, z), angle, scale: HOUSE_SCALE, ...ROOM_BOUNDS },
  }
}

// The space the camera may use inside the room, in the house's own coordinates.
// Kept 0.12 clear of every wall, the floor and the ceiling: more than the
// camera's 0.1 near plane, which would otherwise let it see through a wall.
const CLEARANCE = 0.12
const ROOM_BOUNDS = {
  min: [-DEPTH / 2 + CLEARANCE, CLEARANCE, -WIDTH / 2 + CLEARANCE],
  max: [DEPTH / 2 - CLEARANCE, WALL - CLEARANCE, WIDTH / 2 - CLEARANCE],
}

// Moves a point back inside the room if it has left it (in place).
// Works in the house's own coordinates, then converts back.
const local = new THREE.Vector3()
export function clampInsideRoom(point, room) {
  const c = Math.cos(room.angle)
  const s = Math.sin(room.angle)
  const dx = point.x - room.origin.x
  const dz = point.z - room.origin.z
  const k = room.scale ?? 1
  local.set((dx * c + dz * s) / k, (point.y - room.origin.y) / k, (-dx * s + dz * c) / k)
  local.x = THREE.MathUtils.clamp(local.x, room.min[0], room.max[0])
  local.y = THREE.MathUtils.clamp(local.y, room.min[1], room.max[1])
  local.z = THREE.MathUtils.clamp(local.z, room.min[2], room.max[2])
  point.set(
    room.origin.x + (local.x * c - local.z * s) * k,
    room.origin.y + local.y * k,
    room.origin.z + (local.x * s + local.z * c) * k,
  )
}

function Desk() {
  return (
    <group position={[DESK_X, 0, 0]}>
      {/* Top and legs */}
      <mesh position={[0, DESK_TOP - 0.02, (DESK_Z0 + DESK_Z1) / 2]}>
        <boxGeometry args={[0.42, 0.04, DESK_Z1 - DESK_Z0]} />
        <meshStandardMaterial color={WOOD} />
      </mesh>
      {[-0.18, 0.18].flatMap((lx) =>
        [DESK_Z0 + 0.03, DESK_Z1 - 0.03].map((lz) => (
          <mesh key={`${lx}${lz}`} position={[lx, (DESK_TOP - 0.04) / 2, lz]}>
            <boxGeometry args={[0.03, DESK_TOP - 0.04, 0.03]} />
            <meshStandardMaterial color="#6d4c41" />
          </mesh>
        )),
      )}

      {/* Laptop, opened toward the chair */}
      <group position={[0.02, DESK_TOP, -0.05]}>
        <mesh position={[0, 0.006, 0]}>
          <boxGeometry args={[0.2, 0.012, 0.28]} />
          <meshStandardMaterial color="#b0bec5" />
        </mesh>
        <group position={[-0.1, 0.006, 0]} rotation={[0, 0, -0.25]}>
          <mesh position={[0, 0.09, 0]}>
            <boxGeometry args={[0.01, 0.18, 0.28]} />
            <meshStandardMaterial color="#b0bec5" />
          </mesh>
          <mesh position={[0.006, 0.09, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.25, 0.15]} />
            <meshStandardMaterial color="#4fc3f7" emissive="#4fc3f7" emissiveIntensity={0.8} />
          </mesh>
        </group>
      </group>

      {/* Desk lamp with a warm light */}
      <group position={[-0.1, DESK_TOP, 0.32]}>
        <mesh position={[0, 0.01, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
          <meshStandardMaterial color="#37474f" />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.22, 8]} />
          <meshStandardMaterial color="#37474f" />
        </mesh>
        <mesh position={[0.03, 0.24, 0]} rotation={[0, 0, 0.5]}>
          <coneGeometry args={[0.06, 0.08, 16, 1, true]} />
          <meshStandardMaterial color="#ffb74d" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.04, 0.215, 0]}>
          <sphereGeometry args={[0.02, 12, 12]} />
          <meshStandardMaterial color="#fff3c4" emissive="#ffca28" emissiveIntensity={2} />
        </mesh>
        <pointLight position={[0.06, 0.18, 0]} color="#ffd180" intensity={0.6} distance={1.5} />
      </group>

      {/* Mug and a stack of books */}
      <mesh position={[0.1, DESK_TOP + 0.04, 0.22]}>
        <cylinderGeometry args={[0.03, 0.03, 0.08, 16]} />
        <meshStandardMaterial color="#ff8a65" />
      </mesh>
      {['#4fc3f7', '#aed581', '#ba68c8'].map((color, i) => (
        <mesh key={color} position={[-0.08, DESK_TOP + 0.015 + i * 0.03, -0.34]} rotation={[0, i * 0.15, 0]}>
          <boxGeometry args={[0.16, 0.028, 0.12]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  )
}

function Chair() {
  return (
    <group position={[DESK_X + 0.42, 0, -0.08]} rotation={[0, 0.2, 0]}>
      <mesh position={[0, 0.26, 0]}>
        <boxGeometry args={[0.26, 0.03, 0.26]} />
        <meshStandardMaterial color="#5d4037" />
      </mesh>
      <mesh position={[0.12, 0.42, 0]}>
        <boxGeometry args={[0.03, 0.3, 0.26]} />
        <meshStandardMaterial color="#5d4037" />
      </mesh>
      {[-0.11, 0.11].flatMap((lx) =>
        [-0.11, 0.11].map((lz) => (
          <mesh key={`${lx}${lz}`} position={[lx, 0.125, lz]}>
            <boxGeometry args={[0.025, 0.25, 0.025]} />
            <meshStandardMaterial color="#4e342e" />
          </mesh>
        )),
      )}
    </group>
  )
}

// A small bouldering wall on the back wall, beside the desk, styled like a gym wall:
// plywood with a grid of bolt holes, a slight overhang, and holds of different
// shapes set as color-coded routes with start tape. Clicking it opens the climbs panel.
const CLIMB_WALL = { z: 0.78, width: 0.5, bottom: 0.08, height: 1.35, overhang: 0.14 }
const ROUTES = [
  { color: '#e53935', z: -0.14 },
  { color: '#43a047', z: 0 },
  { color: '#1e88e5', z: 0.14 },
]
const SHAPES = ['jug', 'sloper', 'crimp', 'pinch']
const HOLD_LOOK = { flatShading: true, roughness: 0.95 }

// Plywood with grain and the grid of T-nuts holds bolt into
function usePlywoodTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#dcc093'
    ctx.fillRect(0, 0, 256, 512)
    const rand = seededRandom(9)
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(150, 110, 60, ${0.08 + rand() * 0.12})`
      ctx.lineWidth = 1 + rand() * 2
      ctx.beginPath()
      const x = rand() * 256
      ctx.moveTo(x, 0)
      ctx.bezierCurveTo(x + 10, 170, x - 10, 340, x + rand() * 10, 512)
      ctx.stroke()
    }
    ctx.fillStyle = '#4e4036'
    for (let x = 12; x < 256; x += 22) {
      for (let y = 12; y < 512; y += 22) {
        ctx.beginPath()
        ctx.arc(x, y, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
}

// One hold, sitting on the panel's face (local +x points out from the wall)
function Hold({ shape, size, spin, color, glow }) {
  const material = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} {...HOLD_LOOK} />
  const bolt = (depth) => (
    <mesh position={[depth, 0, 0]}>
      <sphereGeometry args={[0.005, 6, 6]} />
      <meshStandardMaterial color="#212121" />
    </mesh>
  )
  switch (shape) {
    // Big chunky handle
    case 'jug':
      return (
        <group rotation={[spin, 0, 0]}>
          <mesh scale={[0.8 * size, 0.75 * size, 1.4 * size]}>
            <dodecahedronGeometry args={[1, 0]} />
            {material}
          </mesh>
          {bolt(0.8 * size)}
        </group>
      )
    // Wide, smooth dome with nothing to grab
    case 'sloper':
      return (
        <group rotation={[spin, 0, 0]}>
          <mesh rotation={[0, 0, -Math.PI / 2]} scale={[1.3 * size, 0.55 * size, 1.1 * size]}>
            <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {material}
          </mesh>
          {bolt(0.55 * size)}
        </group>
      )
    // Thin edge
    case 'crimp':
      return (
        <mesh rotation={[spin * 0.3, 0, 0]} position={[0.008, 0, 0]}>
          <boxGeometry args={[0.016, 0.01, 1.6 * size]} />
          {material}
        </mesh>
      )
    // Tall knob to squeeze
    default:
      return (
        <group rotation={[spin, 0, 0]}>
          <mesh scale={[0.6 * size, 1.4 * size, 0.6 * size]}>
            <icosahedronGeometry args={[1, 0]} />
            {material}
          </mesh>
          {bolt(0.6 * size)}
        </group>
      )
  }
}

// A painted sign at the top of the climbing wall telling people to click it
// The "click me" sign sits low on the side of the wall nearest the desk (-z), which
// is the strip of wall in view from the desk; holds behind it are left off
const CLIMB_SIGN = { y: 0.45, z: -0.14, width: 0.19 }
function behindSign(hold) {
  const pad = 0.03
  return (
    Math.abs(hold.y - CLIMB_SIGN.y) < CLIMB_SIGN.width / 4 + pad &&
    Math.abs(hold.z - CLIMB_SIGN.z) < CLIMB_SIGN.width / 2 + pad
  )
}

function useClimbSignTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#263238'
    ctx.beginPath()
    ctx.roundRect(6, 6, 500, 244, 24)
    ctx.fill()
    ctx.strokeStyle = '#ffca28'
    ctx.lineWidth = 8
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffca28'
    ctx.font = '900 84px "Arial Black", Impact, sans-serif'
    ctx.fillText('CLICK ME!', 256, 112)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 44px Arial, sans-serif'
    ctx.fillText('to see my', 256, 170)
    ctx.fillText('latest climbs', 256, 220)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [])
}

function ClimbingWall({ onOpen }) {
  const [hovered, setHovered] = useState(false)
  const plywood = usePlywoodTexture()
  const sign = useClimbSignTexture()
  const { z, width, bottom, height, overhang } = CLIMB_WALL

  // Each route zig-zags up the wall in its own color; the first hold gets start tape
  const holds = useMemo(() => {
    const rand = seededRandom(5)
    return ROUTES.flatMap((route, r) =>
      Array.from({ length: 7 }, (_, i) => ({
        key: `${r}-${i}`,
        color: route.color,
        y: 0.1 + i * 0.17 + rand() * 0.05,
        z: route.z + (rand() - 0.5) * 0.09,
        shape: i === 6 ? 'jug' : SHAPES[Math.floor(rand() * SHAPES.length)],
        size: 0.014 + rand() * 0.014,
        spin: rand() * Math.PI,
        start: i === 0,
      })),
    ).filter((hold) => !behindSign(hold))
  }, [])
  const glow = hovered ? 0.35 : 0

  return (
    <group
      position={[-DEPTH / 2 + INSET, bottom, z]}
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
        onOpen()
      }}
    >
      {/* The panel leans out into the room a little (an overhang), hinged at the bottom */}
      <group rotation={[0, 0, -overhang]}>
        <mesh position={[0.02, height / 2, 0]}>
          <boxGeometry args={[0.03, height, width]} />
          <meshStandardMaterial map={plywood} emissive="#ffcc80" emissiveIntensity={hovered ? 0.25 : 0} />
        </mesh>
        {/* Painted edge trim */}
        {[-width / 2, width / 2].map((side) => (
          <mesh key={side} position={[0.025, height / 2, side]}>
            <boxGeometry args={[0.045, height, 0.02]} />
            <meshStandardMaterial color="#37474f" />
          </mesh>
        ))}

        {holds.map(({ key, ...hold }) => (
          <group key={key} position={[0.035, hold.y, hold.z]}>
            <Hold {...hold} glow={glow} />
            {hold.start && (
              // Start tape: a strip of the route's color just below the first hold
              <mesh position={[0.002, -0.045, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[0.012, 0.035]} />
                <meshStandardMaterial color={hold.color} />
              </mesh>
            )}
          </group>
        ))}

        {/* Sign on the edge nearest the desk, where you can see it when you arrive */}
        <mesh position={[0.037, CLIMB_SIGN.y, CLIMB_SIGN.z]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[CLIMB_SIGN.width, CLIMB_SIGN.width / 2]} />
          <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={hovered ? 0.5 : 0.25} />
        </mesh>

        {/* Two big triangular volumes bolted on for features */}
        {[
          { y: 0.45, z: 0.1, color: '#eceff1' },
          { y: 0.95, z: -0.08, color: '#90a4ae' },
        ].map((volume) => (
          <mesh key={volume.y} position={[0.06, volume.y, volume.z]} rotation={[0.4, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.09, 0.06, 3]} />
            <meshStandardMaterial color={volume.color} emissive={volume.color} emissiveIntensity={glow * 0.5} {...HOLD_LOOK} />
          </mesh>
        ))}
      </group>

      {/* Thick crash pad on the floor, under the overhang */}
      <mesh position={[0.25, -bottom + 0.04, 0]}>
        <boxGeometry args={[0.42, 0.07, width + 0.04]} />
        <meshStandardMaterial color="#263238" />
      </mesh>
      <mesh position={[0.25, -bottom + 0.076, 0]}>
        <boxGeometry args={[0.4, 0.004, width + 0.02]} />
        <meshStandardMaterial color="#455a64" />
      </mesh>
    </group>
  )
}

// A pirate-style "WANTED" poster: aged paper, a sea scene with a ship, and a
// bounty. Drawn on a canvas, so no image file is needed.
function useWantedTexture() {
  return useMemo(() => {
    const W = 400
    const H = 560
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')

    // Aged paper, darker toward the edges
    const paper = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 380)
    paper.addColorStop(0, '#f1e2bc')
    paper.addColorStop(1, '#c9a96e')
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, W, H)

    ctx.fillStyle = '#3b2412'
    ctx.textAlign = 'center'
    ctx.font = 'bold 84px Georgia, "Times New Roman", serif'
    ctx.fillText('WANTED', W / 2, 92)

    // Picture box: sky, sea, a ship and the straw hat
    const box = { x: 40, y: 118, w: W - 80, h: 250 }
    const sky = ctx.createLinearGradient(0, box.y, 0, box.y + box.h)
    sky.addColorStop(0, '#f6c47a')
    sky.addColorStop(0.6, '#f2dfae')
    ctx.fillStyle = sky
    ctx.fillRect(box.x, box.y, box.w, box.h)
    ctx.fillStyle = '#e9a04a'
    ctx.beginPath()
    ctx.arc(box.x + box.w * 0.72, box.y + 150, 34, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#5b86a6'
    ctx.fillRect(box.x, box.y + 165, box.w, box.h - 165)
    ctx.strokeStyle = '#3f6a8a'
    ctx.lineWidth = 2
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      const y = box.y + 180 + i * 14
      for (let x = box.x + 8; x < box.x + box.w - 8; x += 24) {
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + 6, y - 5, x + 12, y)
      }
      ctx.stroke()
    }
    // Ship silhouette on the horizon
    ctx.fillStyle = '#3b2412'
    const sx = box.x + box.w * 0.4
    const sy = box.y + 165
    ctx.beginPath()
    ctx.moveTo(sx - 40, sy - 12)
    ctx.lineTo(sx + 40, sy - 12)
    ctx.lineTo(sx + 28, sy)
    ctx.lineTo(sx - 28, sy)
    ctx.closePath()
    ctx.fill()
    ctx.fillRect(sx - 2, sy - 70, 4, 58)
    ctx.beginPath()
    ctx.moveTo(sx + 3, sy - 66)
    ctx.quadraticCurveTo(sx + 34, sy - 44, sx + 3, sy - 20)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#3b2412'
    ctx.lineWidth = 4
    ctx.strokeRect(box.x, box.y, box.w, box.h)

    ctx.fillStyle = '#3b2412'
    ctx.font = 'bold 44px Georgia, "Times New Roman", serif'
    ctx.fillText('DEAD OR ALIVE', W / 2, 432)
    ctx.font = 'bold 40px Georgia, "Times New Roman", serif'
    ctx.fillText('฿ 1,000,000,000 -', W / 2, 506)

    // A few stains for age
    const rand = seededRandom(13)
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(120, 80, 30, ${0.04 + rand() * 0.06})`
      ctx.beginPath()
      ctx.arc(rand() * W, rand() * H, 6 + rand() * 26, 0, Math.PI * 2)
      ctx.fill()
    }

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [])
}

// A Stray Kids poster: bold lettering on black with red slashes (no photos).
function useStrayKidsTexture() {
  return useMemo(() => {
    const W = 400
    const H = 560
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')

    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#1a1a1a')
    bg.addColorStop(1, '#050505')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Diagonal red slashes
    ctx.fillStyle = '#d32f2f'
    for (const [y, h] of [
      [150, 70],
      [250, 18],
      [290, 8],
    ]) {
      ctx.save()
      ctx.translate(W / 2, y)
      ctx.rotate(-0.22)
      ctx.fillRect(-W, -h / 2, W * 2, h)
      ctx.restore()
    }

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = '900 100px Impact, "Arial Black", sans-serif'
    ctx.fillText('STRAY', W / 2, 360)
    ctx.fillText('KIDS', W / 2, 460)

    ctx.font = 'bold 22px "Arial Black", sans-serif'
    ctx.fillStyle = '#d32f2f'
    ctx.fillText('SKZ', W / 2, 515)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 4
    ctx.strokeRect(14, 14, W - 28, H - 28)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [])
}

// Where each wall's inner face is, and which way it faces. `along` is the
// poster's position across the wall.
const POSTER_GAP = 0.004 // just off the wall so it doesn't flicker into it
const WALLS = {
  // To the right of the desk, above the bed
  right: (along, y) => ({ position: [along, y, -WIDTH / 2 + INSET + POSTER_GAP], turn: 0 }),
  // To the left of the desk, past the climbing wall
  left: (along, y) => ({ position: [along, y, WIDTH / 2 - INSET - POSTER_GAP], turn: Math.PI }),
  // The front wall, with the door
  front: (along, y) => ({ position: [DEPTH / 2 - INSET - POSTER_GAP, y, along], turn: -Math.PI / 2 }),
  // The back wall, behind the desk
  back: (along, y) => ({ position: [-DEPTH / 2 + INSET + POSTER_GAP, y, along], turn: Math.PI / 2 }),
}

// A poster pinned to one of the room's walls, slightly crooked
function Poster({ texture, wall, along, y, tilt }) {
  const { position, turn } = WALLS[wall](along, y)
  return (
    <group position={position} rotation={[0, turn, 0]}>
      <group rotation={[0, 0, tilt]}>
        <mesh>
          <planeGeometry args={[0.4, 0.56]} />
          <meshStandardMaterial map={texture} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.15} />
        </mesh>
        {/* Pins in the corners */}
        {[
          [-0.18, 0.26],
          [0.18, 0.26],
          [-0.18, -0.26],
          [0.18, -0.26],
        ].map(([px, py]) => (
          <mesh key={`${px}${py}`} position={[px, py, 0.004]}>
            <sphereGeometry args={[0.007, 8, 8]} />
            <meshStandardMaterial color="#c62828" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// A Laufey poster: soft cream paper, a night-blue moon and stars, and
// script-style lettering (no photos).
function useLaufeyTexture() {
  return useMemo(() => {
    const W = 400
    const H = 560
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#f6eee0'
    ctx.fillRect(0, 0, W, H)

    // Night sky arch with a crescent moon and stars
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(50, 340)
    ctx.lineTo(50, 170)
    ctx.arc(W / 2, 170, 150, Math.PI, 0)
    ctx.lineTo(350, 340)
    ctx.closePath()
    const sky = ctx.createLinearGradient(0, 20, 0, 340)
    sky.addColorStop(0, '#2b3a67')
    sky.addColorStop(1, '#8fa7cf')
    ctx.fillStyle = sky
    ctx.fill()
    ctx.clip()
    ctx.fillStyle = '#fdf6e3'
    ctx.beginPath()
    ctx.arc(W / 2 + 30, 150, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#34457a'
    ctx.beginPath()
    ctx.arc(W / 2 + 52, 136, 42, 0, Math.PI * 2)
    ctx.fill()
    const rand = seededRandom(21)
    ctx.fillStyle = '#fdf6e3'
    for (let i = 0; i < 26; i++) {
      ctx.beginPath()
      ctx.arc(60 + rand() * 280, 40 + rand() * 280, 1 + rand() * 2, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    ctx.strokeStyle = '#c9a76b'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(50, 340)
    ctx.lineTo(50, 170)
    ctx.arc(W / 2, 170, 150, Math.PI, 0)
    ctx.lineTo(350, 340)
    ctx.closePath()
    ctx.stroke()

    ctx.fillStyle = '#2b3a67'
    ctx.textAlign = 'center'
    ctx.font = 'italic 92px "Snell Roundhand", "Brush Script MT", "Apple Chancery", cursive'
    ctx.fillText('Laufey', W / 2, 440)
    ctx.strokeStyle = '#c9a76b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(110, 470)
    ctx.lineTo(290, 470)
    ctx.stroke()
    ctx.font = '18px Georgia, serif'
    ctx.fillStyle = '#6b5a3e'
    ctx.fillText('♪  ♫  ♪', W / 2, 510)
    ctx.strokeStyle = '#c9a76b'
    ctx.lineWidth = 4
    ctx.strokeRect(16, 16, W - 32, H - 32)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [])
}

// A Spider-Man poster: a big black spider emblem (drawn here, not the official
// logo) over a red-and-blue split with a web pattern, and the name below.
function useSpiderTexture() {
  return useMemo(() => {
    const W = 400
    const H = 560
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')

    // Red top, blue bottom, split on a diagonal
    ctx.fillStyle = '#1e3a8a'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#c1121f'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(W, 0)
    ctx.lineTo(W, 330)
    ctx.lineTo(0, 400)
    ctx.closePath()
    ctx.fill()

    // Web: spokes and rings from the emblem's center
    const cx = W / 2
    const cy = 210
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)'
    ctx.lineWidth = 1.5
    const spokes = 16
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(a) * 500, cy + Math.sin(a) * 500)
      ctx.stroke()
    }
    for (let r = 40; r < 520; r += 38) {
      ctx.beginPath()
      for (let i = 0; i <= spokes; i++) {
        const a = (i / spokes) * Math.PI * 2
        const x = cx + Math.cos(a) * r
        const y = cy + Math.sin(a) * r
        if (i === 0) ctx.moveTo(x, y)
        // Sag slightly between spokes, like a real web
        else {
          const mid = a - Math.PI / spokes
          ctx.quadraticCurveTo(cx + Math.cos(mid) * r * 0.92, cy + Math.sin(mid) * r * 0.92, x, y)
        }
      }
      ctx.stroke()
    }

    // The emblem: a bold black spider
    ctx.fillStyle = '#0b0b0b'
    ctx.strokeStyle = '#0b0b0b'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    // Body: head, thorax and a long tapered abdomen
    ctx.beginPath()
    ctx.ellipse(cx, cy - 62, 16, 18, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(cx, cy - 22, 24, 30, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(cx - 26, cy + 10)
    ctx.quadraticCurveTo(cx - 30, cy + 70, cx, cy + 120)
    ctx.quadraticCurveTo(cx + 30, cy + 70, cx + 26, cy + 10)
    ctx.closePath()
    ctx.fill()
    // Eight legs, bent at the knee, angular like a comic emblem
    ctx.lineWidth = 11
    const legs = [
      // [start y, knee x, knee y, foot x, foot y] for the right side; mirrored for the left
      [-40, 70, -110, 95, -40],
      [-26, 95, -60, 140, -95],
      [-10, 95, 20, 140, 70],
      [6, 70, 70, 95, 150],
    ]
    for (const side of [1, -1]) {
      for (const [sy, kx, ky, fx, fy] of legs) {
        ctx.beginPath()
        ctx.moveTo(cx + side * 18, cy + sy)
        ctx.lineTo(cx + side * kx, cy + ky)
        ctx.lineTo(cx + side * fx, cy + fy)
        ctx.stroke()
      }
    }

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = '900 62px Impact, "Arial Black", sans-serif'
    ctx.fillText('SPIDER-MAN', W / 2, 500)
    ctx.strokeStyle = '#0b0b0b'
    ctx.lineWidth = 8
    ctx.strokeRect(4, 4, W - 8, H - 8)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [])
}

// Shared setup for canvas posters: a 400x560 canvas, and the finished texture
function drawPoster(draw) {
  const canvas = document.createElement('canvas')
  canvas.width = 400
  canvas.height = 560
  draw(canvas.getContext('2d'), 400, 560)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// A Singapore travel poster: Marina Bay Sands at sunset, reflected in the bay,
// with the Singapore Flyer on the right.
const MBS = { base: 380, top: 178, towers: [118, 180, 242] }

// Marina Bay Sands: three towers, each two slabs (one straight, one curving out
// at the base), under the long boat-shaped SkyPark that juts past the last tower
function drawMarinaBaySands(ctx) {
  const { base, top, towers } = MBS
  const body = ctx.createLinearGradient(0, top, 0, base)
  body.addColorStop(0, '#3a2d5c')
  body.addColorStop(1, '#1d1533')
  for (const cx of towers) {
    // Straight west slab
    ctx.fillStyle = body
    ctx.fillRect(cx - 20, top, 16, base - top)
    // East slab, leaning out toward the base
    ctx.fillStyle = '#2c2148'
    ctx.beginPath()
    ctx.moveTo(cx - 4, top)
    ctx.lineTo(cx + 10, top)
    ctx.quadraticCurveTo(cx + 13, base - 90, cx + 26, base)
    ctx.lineTo(cx + 3, base)
    ctx.quadraticCurveTo(cx + 1, base - 100, cx - 4, top + 30)
    ctx.closePath()
    ctx.fill()
    // Floors: thin warm lines across both slabs
    ctx.fillStyle = 'rgba(255, 214, 150, 0.55)'
    for (let y = top + 10; y < base - 4; y += 9) {
      const t = (y - top) / (base - top)
      ctx.fillRect(cx - 18, y, 12, 1.5)
      ctx.fillRect(cx + 1 + t * t * 6, y, 8 + t * 6, 1.5)
    }
  }

  // SkyPark: a long hull resting on all three towers
  const left = towers[0] - 34
  const right = towers[2] + 62
  ctx.fillStyle = '#2a1f45'
  ctx.beginPath()
  ctx.moveTo(left, top - 12)
  ctx.lineTo(right, top - 16)
  ctx.quadraticCurveTo(right + 4, top - 8, right - 10, top - 2)
  ctx.quadraticCurveTo(towers[1], top + 8, left + 10, top + 2)
  ctx.quadraticCurveTo(left - 4, top - 4, left, top - 12)
  ctx.closePath()
  ctx.fill()
  // Infinity pool along the top edge, and a row of trees
  ctx.fillStyle = '#8fd3f5'
  ctx.fillRect(towers[1] + 4, top - 17, right - towers[1] - 14, 3)
  ctx.fillStyle = '#1f3d2b'
  for (let x = left + 10; x < towers[1]; x += 9) {
    ctx.beginPath()
    ctx.arc(x, top - 15, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

function useSingaporeTexture() {
  return useMemo(
    () =>
      drawPoster((ctx, W, H) => {
        const { base } = MBS
        const sky = ctx.createLinearGradient(0, 0, 0, base)
        sky.addColorStop(0, '#3d2c6b')
        sky.addColorStop(0.55, '#e0607e')
        sky.addColorStop(1, '#f9b56b')
        ctx.fillStyle = sky
        ctx.fillRect(0, 0, W, H)
        // Setting sun glowing behind the towers
        const glow = ctx.createRadialGradient(190, 300, 10, 190, 300, 140)
        glow.addColorStop(0, 'rgba(255, 228, 170, 0.9)')
        glow.addColorStop(1, 'rgba(255, 228, 170, 0)')
        ctx.fillStyle = glow
        ctx.fillRect(0, 140, W, base - 140)
        ctx.fillStyle = '#ffe2a8'
        ctx.beginPath()
        ctx.arc(190, 312, 42, 0, Math.PI * 2)
        ctx.fill()

        // Singapore Flyer: a big wheel on a stand
        const fx = 342
        const fy = 300
        ctx.strokeStyle = '#2a1f45'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(fx, fy, 40, 0, Math.PI * 2)
        ctx.stroke()
        ctx.lineWidth = 1
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2
          ctx.beginPath()
          ctx.moveTo(fx, fy)
          ctx.lineTo(fx + Math.cos(a) * 40, fy + Math.sin(a) * 40)
          ctx.stroke()
        }
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(fx - 20, base)
        ctx.lineTo(fx, fy)
        ctx.lineTo(fx + 20, base)
        ctx.stroke()

        drawMarinaBaySands(ctx)

        // The bay, with the hotel reflected in it
        const water = ctx.createLinearGradient(0, base, 0, H)
        water.addColorStop(0, '#5a3d7a')
        water.addColorStop(1, '#1f1638')
        ctx.fillStyle = water
        ctx.fillRect(0, base, W, H - base)
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, base, W, H - base)
        ctx.clip()
        ctx.globalAlpha = 0.28
        ctx.translate(0, base * 2)
        ctx.scale(1, -1)
        drawMarinaBaySands(ctx)
        ctx.restore()
        ctx.strokeStyle = 'rgba(255, 216, 155, 0.45)'
        ctx.lineWidth = 2
        for (let y = base + 10; y < H - 30; y += 11) {
          ctx.beginPath()
          ctx.moveTo(140 + ((y * 7) % 23), y)
          ctx.lineTo(240 - ((y * 5) % 29), y)
          ctx.stroke()
        }

        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.font = '900 48px "Arial Black", Impact, sans-serif'
        ctx.fillText('SINGAPORE', W / 2, 80)
        ctx.font = 'bold 20px Georgia, serif'
        ctx.fillStyle = '#ffd89b'
        ctx.fillText('MARINA BAY', W / 2, 112)
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 4
        ctx.strokeRect(14, 14, W - 28, H - 28)
      }),
    [],
  )
}

// Posters around the room
function Posters() {
  const wanted = useWantedTexture()
  const strayKids = useStrayKidsTexture()
  const laufey = useLaufeyTexture()
  const spider = useSpiderTexture()
  const singapore = useSingaporeTexture()
  return (
    <>
      <Poster texture={wanted} wall="right" along={DEPTH / 2 - 0.45} y={0.95} tilt={0.03} />
      <Poster texture={strayKids} wall="left" along={0.3} y={1.0} tilt={-0.02} />
      <Poster texture={spider} wall="front" along={0.75} y={1.0} tilt={0.02} />
      <Poster texture={laufey} wall="back" along={-0.78} y={1.0} tilt={-0.025} />
      <Poster texture={singapore} wall="right" along={-0.25} y={1.0} tilt={-0.015} />
    </>
  )
}

// A bed in the front corner, against the poster wall, headboard on the front wall
const BED = { x0: DEPTH / 2 - INSET - 0.7, x1: DEPTH / 2 - INSET, z0: -WIDTH / 2 + INSET, z1: -WIDTH / 2 + INSET + 0.5 }
function Bed() {
  const length = BED.x1 - BED.x0
  const width = BED.z1 - BED.z0
  const cx = (BED.x0 + BED.x1) / 2
  const cz = (BED.z0 + BED.z1) / 2
  return (
    <group>
      {/* Frame, mattress, then a blanket over the foot two-thirds */}
      <mesh position={[cx, 0.07, cz]}>
        <boxGeometry args={[length, 0.1, width]} />
        <meshStandardMaterial color={WOOD} />
      </mesh>
      <mesh position={[cx, 0.15, cz]}>
        <boxGeometry args={[length - 0.03, 0.07, width - 0.03]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
      <mesh position={[BED.x0 + length * 0.34, 0.165, cz]}>
        <boxGeometry args={[length * 0.68, 0.07, width + 0.01]} />
        <meshStandardMaterial color="#5c6bc0" />
      </mesh>
      {/* Folded-back top edge of the blanket */}
      <mesh position={[BED.x0 + length * 0.68, 0.2, cz]}>
        <boxGeometry args={[0.05, 0.02, width + 0.01]} />
        <meshStandardMaterial color="#e8eaf6" />
      </mesh>
      {/* Pillow and headboard */}
      <mesh position={[BED.x1 - 0.09, 0.21, cz]} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.1, 16, 12]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[BED.x1 - 0.015, 0.2, cz]}>
        <boxGeometry args={[0.03, 0.36, width]} />
        <meshStandardMaterial color="#6d4c41" />
      </mesh>
    </group>
  )
}

// The front door seen from inside, lined up with the one outside.
// Clicking it walks back out to the city; it brightens while you hover.
function Door({ onLeave }) {
  const [hovered, setHovered] = useState(false)
  const x = DEPTH / 2 - INSET
  // Faces away from the sun, so it glows a little like the inner walls
  const glow = hovered ? 0.7 : 0.35
  return (
    <group
      position={[x, 0, 0.2]}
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
        onLeave()
      }}
    >
      {/* Frame */}
      <mesh position={[-0.01, 0.42, 0]}>
        <boxGeometry args={[0.02, 0.86, 0.53]} />
        <meshStandardMaterial color="#efe6d8" emissive="#efe6d8" emissiveIntensity={0.35} />
      </mesh>
      {/* Door with two raised panels */}
      <mesh position={[-0.02, 0.4, 0]}>
        <boxGeometry args={[0.02, 0.8, 0.45]} />
        <meshStandardMaterial color="#8d6e63" emissive="#8d6e63" emissiveIntensity={glow} />
      </mesh>
      {[0.6, 0.22].map((y) => (
        <mesh key={y} position={[-0.032, y, 0]}>
          <boxGeometry args={[0.006, 0.28, 0.33]} />
          <meshStandardMaterial color="#7b5e55" emissive="#7b5e55" emissiveIntensity={glow} />
        </mesh>
      ))}
      {/* Knob */}
      <mesh position={[-0.045, 0.4, -0.17]}>
        <sphereGeometry args={[0.018, 12, 12]} />
        <meshStandardMaterial color="#d4af37" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  )
}

// The room's inside: floor, ceiling and four walls, each facing inward
// A record player on the end of the desk, with a little sign card in front.
// Clicking it opens the live Spotify panel; the record spins faster while you hover.
const RECORD = { x: DESK_X, z: -0.62 }

function useMusicSignTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#191414'
    ctx.beginPath()
    ctx.roundRect(4, 4, 504, 120, 18)
    ctx.fill()
    ctx.strokeStyle = '#1ed760'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.fillStyle = '#1ed760'
    ctx.font = '900 44px "Arial Black", Impact, sans-serif'
    ctx.fillText('CLICK ME!', 256, 58)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px Arial, sans-serif'
    ctx.fillText("to see what I'm listening to", 256, 100)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [])
}

function RecordPlayer({ onOpen }) {
  const [hovered, setHovered] = useState(false)
  const record = useRef()
  const sign = useMusicSignTexture()
  // 33⅓ rpm is about 3.5 radians a second; idle it turns slowly
  useFrame((_, delta) => {
    if (record.current) record.current.rotation.y -= delta * (hovered ? 3.5 : 0.6)
  })
  const glow = hovered ? 0.25 : 0

  return (
    <group
      position={[RECORD.x, DESK_TOP, RECORD.z]}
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
        onOpen()
      }}
    >
      {/* Turntable base */}
      <mesh position={[-0.03, 0.02, 0]}>
        <boxGeometry args={[0.22, 0.04, 0.28]} />
        <meshStandardMaterial color="#eceff1" emissive="#1ed760" emissiveIntensity={glow * 0.6} />
      </mesh>
      {/* The record, with its green label */}
      <group ref={record} position={[-0.03, 0.045, -0.03]}>
        <mesh>
          <cylinderGeometry args={[0.09, 0.09, 0.007, 40]} />
          <meshStandardMaterial color="#111" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.004, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.002, 24]} />
          <meshStandardMaterial color="#1ed760" />
        </mesh>
        {/* An off-centre stripe on the label so you can see it spin */}
        <mesh position={[0.015, 0.0055, 0]}>
          <boxGeometry args={[0.016, 0.002, 0.006]} />
          <meshStandardMaterial color="#191414" />
        </mesh>
      </group>
      {/* Tone arm resting on the record */}
      <mesh position={[-0.1, 0.055, 0.1]}>
        <cylinderGeometry args={[0.012, 0.012, 0.03, 12]} />
        <meshStandardMaterial color="#90a4ae" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[-0.07, 0.065, 0.05]} rotation={[0, -Math.PI / 3, 0]}>
        <boxGeometry args={[0.12, 0.006, 0.006]} />
        <meshStandardMaterial color="#cfd8dc" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Sign card propped up in front, facing the chair (+x) */}
      <group position={[0.13, 0.034, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh rotation={[-0.35, 0, 0]}>
          <planeGeometry args={[0.26, 0.065]} />
          <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={hovered ? 0.5 : 0.25} />
        </mesh>
      </group>
    </group>
  )
}

// A flat-screen TV mounted on the back wall above the desk, so it's in view as
// soon as you come in. Its screen shows a "click me" card; clicking it opens the
// dance videos panel. Local +z points out from the wall into the room.
const TV = { y: 0.85, z: 0, width: 0.46, height: 0.27, depth: 0.025, standoff: 0.02 }

function useDanceScreenTexture() {
  return useMemo(() => {
    const W = 512
    const H = 288
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#2a0f4a')
    bg.addColorStop(1, '#8e2470')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Spotlight cone from the top, like a stage
    const spot = ctx.createRadialGradient(W / 2, 40, 10, W / 2, 120, 260)
    spot.addColorStop(0, 'rgba(255, 255, 255, 0.18)')
    spot.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = spot
    ctx.fillRect(0, 0, W, H)

    // Music notes scattered around the edges
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.font = '34px Arial, sans-serif'
    ctx.textAlign = 'center'
    for (const [x, y, note] of [
      [44, 60, '♪'],
      [470, 74, '♫'],
      [60, 250, '♫'],
      [462, 244, '♪'],
    ]) {
      ctx.fillText(note, x, y)
    }

    // Play button
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
    ctx.beginPath()
    ctx.arc(W / 2, 70, 30, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#8e2470'
    ctx.beginPath()
    ctx.moveTo(W / 2 - 9, 54)
    ctx.lineTo(W / 2 + 15, 70)
    ctx.lineTo(W / 2 - 9, 86)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#ffca28'
    ctx.font = '900 64px "Arial Black", Impact, sans-serif'
    ctx.fillText('CLICK ME!', W / 2, 172)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 34px Arial, sans-serif'
    ctx.fillText('to see my dance videos', W / 2, 226)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [])
}

function DanceTV({ onOpen }) {
  const [hovered, setHovered] = useState(false)
  const screen = useDanceScreenTexture()
  const screenMaterial = useRef()
  // The screen flickers gently like a playing TV, and lights up on hover
  useFrame(({ clock }) => {
    if (!screenMaterial.current) return
    const t = clock.elapsedTime
    screenMaterial.current.emissiveIntensity = (hovered ? 0.75 : 0.45) + Math.sin(t * 7) * 0.03 + Math.sin(t * 2.3) * 0.04
  })
  const { width, height, depth, standoff } = TV
  const tvY = 0
  const tvZ = standoff + depth / 2

  return (
    <group
      position={[-DEPTH / 2 + INSET, TV.y, TV.z]}
      rotation={[0, Math.PI / 2, 0]}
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
        onOpen()
      }}
    >
      {/* Wall bracket holding the TV just off the wall */}
      <mesh position={[0, 0, standoff / 2]}>
        <boxGeometry args={[0.14, 0.1, standoff]} />
        <meshStandardMaterial color="#212121" metalness={0.4} roughness={0.4} />
      </mesh>

      {/* The TV: thin black body with the glowing screen on the front */}
      <mesh position={[0, tvY, tvZ]}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color="#111" roughness={0.4} />
      </mesh>
      <mesh position={[0, tvY + 0.004, tvZ + depth / 2 + 0.001]}>
        <planeGeometry args={[width - 0.03, height - 0.038]} />
        <meshStandardMaterial ref={screenMaterial} map={screen} emissive="#ffffff" emissiveMap={screen} emissiveIntensity={0.45} />
      </mesh>
      {/* Power light on the bottom bezel */}
      <mesh position={[width / 2 - 0.03, tvY - height / 2 + 0.008, tvZ + depth / 2 + 0.001]}>
        <circleGeometry args={[0.004, 10]} />
        <meshStandardMaterial color="#ff5252" emissive="#ff5252" emissiveIntensity={2} />
      </mesh>
      {/* Soft purple glow cast from the screen into the room */}
      <pointLight position={[0, tvY, tvZ + 0.2]} color="#e1a6ff" intensity={hovered ? 0.5 : 0.25} distance={1} />
    </group>
  )
}

function Room({ onOpenPanel, onLeave, onEmptyClick }) {
  // A little self-lighting so walls facing away from the sun don't turn grey
  const inner = { color: INNER_WALL, emissive: INNER_WALL, emissiveIntensity: 0.35 }
  return (
    // Hovers and clicks on anything in the room stop here, so they can't pass
    // through the walls to the shops outside. The TV, climbing wall, record player
    // and door handle their own; a click on anything else counts as empty space.
    <group
      onPointerOver={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        onEmptyClick()
      }}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[DEPTH - 2 * INSET, WIDTH - 2 * INSET]} />
        <meshStandardMaterial color={FLOOR} />
      </mesh>
      {/* Rug under the chair */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[DESK_X + 0.4, 0.015, 0]}>
        <circleGeometry args={[0.45, 32]} />
        <meshStandardMaterial color="#e57373" />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, WALL - INSET, 0]}>
        <planeGeometry args={[DEPTH - 2 * INSET, WIDTH - 2 * INSET]} />
        <meshStandardMaterial {...inner} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-DEPTH / 2 + INSET, WALL / 2, 0]}>
        <planeGeometry args={[WIDTH - 2 * INSET, WALL]} />
        <meshStandardMaterial {...inner} />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[DEPTH / 2 - INSET, WALL / 2, 0]}>
        <planeGeometry args={[WIDTH - 2 * INSET, WALL]} />
        <meshStandardMaterial {...inner} />
      </mesh>
      <mesh position={[0, WALL / 2, -WIDTH / 2 + INSET]}>
        <planeGeometry args={[DEPTH - 2 * INSET, WALL]} />
        <meshStandardMaterial {...inner} />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]} position={[0, WALL / 2, WIDTH / 2 - INSET]}>
        <planeGeometry args={[DEPTH - 2 * INSET, WALL]} />
        <meshStandardMaterial {...inner} />
      </mesh>

      <Posters />
      <Bed />
      <Door onLeave={onLeave} />
      <Desk />
      <Chair />
      <ClimbingWall onOpen={() => onOpenPanel('climbs')} />
      <RecordPlayer onOpen={() => onOpenPanel('music')} />
      <DanceTV onOpen={() => onOpenPanel('dances')} />
    </group>
  )
}

export default function House({ project, position, onSelect, onOpenPanel, onLeave, onEmptyClick }) {
  const [hovered, setHovered] = useState(false)
  const facing = -Math.atan2(position[2], position[0])
  const glow = hovered ? 0.3 : 0.1
  const sign = useSignTexture(project.name, project.color)

  return (
    <group position={position} rotation={[0, facing, 0]} scale={HOUSE_SCALE}>
      {/* The outside: clicking it goes to the house (the room inside catches its own clicks) */}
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
        {/* Outer shell: only its outside faces draw */}
        <mesh position={[0, WALL / 2, 0]} castShadow>
          <boxGeometry args={[DEPTH, WALL, WIDTH]} />
          <meshStandardMaterial color={WALL_COLOR} emissive={project.color} emissiveIntensity={hovered ? 0.15 : 0} />
        </mesh>
        <mesh position={[0, WALL + 0.35, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[WIDTH * 0.8, 0.7, 4]} />
          <meshStandardMaterial color={ROOF_COLOR} flatShading />
        </mesh>

        {/* "Home" sign over the front door, facing the sea gate */}
        <group
          position={[DEPTH / 2, WALL - 0.02 - (HOME_SIGN_SCALE - 1) * 0.3, 0]}
          scale={HOME_SIGN_SCALE / HOUSE_SCALE}
        >
          <mesh position={[0.03, 0, 0]} castShadow>
            <boxGeometry args={[0.05, 0.55, 2.1]} />
            <meshStandardMaterial color="#5d4037" />
          </mesh>
          <mesh position={[0.06, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[2, 0.5]} />
            <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={hovered ? 0.6 : 0.25} />
          </mesh>
        </group>

        {/* Door and windows on the outside */}
        <mesh position={[DEPTH / 2 + 0.01, 0.4, 0.2]}>
          <boxGeometry args={[0.02, 0.8, 0.45]} />
          <meshStandardMaterial color="#4e342e" />
        </mesh>
        {[-WIDTH / 2 - 0.01, WIDTH / 2 + 0.01].map((wz) => (
          <mesh key={wz} position={[0, 0.9, wz]}>
            <boxGeometry args={[0.5, 0.4, 0.02]} />
            <meshStandardMaterial color="#ffe082" emissive="#ffca28" emissiveIntensity={0.5 + glow} />
          </mesh>
        ))}
        <mesh position={[DEPTH / 2 + 0.01, 0.9, -0.6]}>
          <boxGeometry args={[0.02, 0.4, 0.45]} />
          <meshStandardMaterial color="#ffe082" emissive="#ffca28" emissiveIntensity={0.5 + glow} />
        </mesh>
      </group>

      <Room onOpenPanel={onOpenPanel} onLeave={onLeave} onEmptyClick={onEmptyClick} />
    </group>
  )
}
