import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { SIGN_SCALE } from './viewport.js'

const WIDTH = 2 // along the street
const DEPTH = 1.4 // front to back
const STRIPES = 6

// Draws the project name onto a texture for the shop sign
export function useSignTexture(text, color) {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(0, 0, 512, 128)
    ctx.strokeStyle = color
    ctx.lineWidth = 12
    ctx.strokeRect(6, 6, 500, 116)
    let size = 64
    ctx.font = `bold ${size}px system-ui, sans-serif`
    while (ctx.measureText(text).width > 460 && size > 20) {
      size -= 2
      ctx.font = `bold ${size}px system-ui, sans-serif`
    }
    ctx.fillStyle = '#3e2723'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 256, 66)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [text, color])
}

// A shop: colored walls, striped awning, glowing windows and a name sign.
// Local +x is the shop front, turned to face out toward the sea.
export default function Building({ project, onSelect }) {
  const [hovered, setHovered] = useState(false)
  const { position, height, color, name } = project
  const facing = -Math.atan2(position[2], position[0])
  const sign = useSignTexture(name, color)
  const front = DEPTH / 2
  const glow = hovered ? 0.45 : 0.12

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
        {/* Walls */}
        <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[DEPTH, height, WIDTH]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} />
        </mesh>

        {/* Flat roof with a trim */}
        <mesh position={[0, height + 0.06, 0]} castShadow>
          <boxGeometry args={[DEPTH + 0.15, 0.12, WIDTH + 0.15]} />
          <meshStandardMaterial color="#5d4037" />
        </mesh>

        {/* Door and glowing windows */}
        <mesh position={[front + 0.01, 0.4, 0]}>
          <boxGeometry args={[0.02, 0.8, 0.45]} />
          <meshStandardMaterial color="#4e342e" />
        </mesh>
        {[-0.65, 0.65].map((z) => (
          <mesh key={z} position={[front + 0.01, 0.55, z]}>
            <boxGeometry args={[0.02, 0.5, 0.45]} />
            <meshStandardMaterial color="#ffe082" emissive="#ffca28" emissiveIntensity={hovered ? 1.2 : 0.6} />
          </mesh>
        ))}
        {[-0.5, 0, 0.5].map((z) => (
          <mesh key={z} position={[front + 0.01, height - 0.5, z]}>
            <boxGeometry args={[0.02, 0.35, 0.3]} />
            <meshStandardMaterial color="#ffe082" emissive="#ffca28" emissiveIntensity={0.5} />
          </mesh>
        ))}

        {/* Striped awning over the door */}
        <group position={[front + 0.28, 1.15, 0]} rotation={[0, 0, -0.45]}>
          {Array.from({ length: STRIPES }, (_, i) => (
            <mesh key={i} position={[0, 0, -WIDTH / 2 + (WIDTH / STRIPES) * (i + 0.5)]} castShadow>
              <boxGeometry args={[0.6, 0.04, WIDTH / STRIPES]} />
              <meshStandardMaterial color={i % 2 ? '#ffffff' : color} />
            </mesh>
          ))}
        </group>

        {/* Name sign standing on the roof (bigger on phones, raised so its posts still meet the roof) */}
        <group position={[front - 0.1, height + 0.5 + (SIGN_SCALE - 1) * 0.45, 0]} scale={SIGN_SCALE}>
          {[-0.8, 0.8].map((z) => (
            <mesh key={z} position={[0, -0.25, z]}>
              <boxGeometry args={[0.05, 0.4, 0.05]} />
              <meshStandardMaterial color="#5d4037" />
            </mesh>
          ))}
          <mesh position={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[0.06, 0.55, 2.1]} />
            <meshStandardMaterial color="#5d4037" />
          </mesh>
          <mesh position={[0.035, 0.12, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[2, 0.5]} />
            <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={hovered ? 0.6 : 0.25} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
