// Textures for the city, drawn in code so there are no image files to load.
// Each one is made once and shared; callers clone() when they need their own repeat.
import * as THREE from 'three'
import { seededRandom } from './layout.js'

const cache = new Map()
function once(key, make) {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}

function canvasTexture(size, draw, { srgb = true } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  draw(canvas.getContext('2d'), size)
  const texture = new THREE.CanvasTexture(canvas)
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

// Rippled water normals: a sum of sine waves with whole-number frequencies,
// so the pattern tiles seamlessly when repeated and scrolled.
export function waterNormals() {
  return once('water', () => {
    const size = 256
    const waves = [
      [3, 1, 0.9, 0],
      [-2, 4, 0.7, 1.3],
      [5, -3, 0.45, 2.1],
      [-7, -2, 0.3, 0.4],
      [1, 9, 0.22, 4.2],
      [11, 5, 0.15, 3.3],
    ]
    return canvasTexture(
      size,
      (ctx) => {
        const image = ctx.createImageData(size, size)
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            // Slope of the height field in x and y
            let dx = 0
            let dy = 0
            for (const [fx, fy, amp, phase] of waves) {
              const t = ((fx * x + fy * y) / size) * Math.PI * 2 + phase
              const c = Math.cos(t) * amp
              dx += c * fx
              dy += c * fy
            }
            const nx = -dx * 0.04
            const ny = -dy * 0.04
            const len = Math.hypot(nx, ny, 1)
            const i = (y * size + x) * 4
            image.data[i] = ((nx / len) * 0.5 + 0.5) * 255
            image.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255
            image.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255
            image.data[i + 3] = 255
          }
        }
        ctx.putImageData(image, 0, 0)
      },
      { srgb: false },
    )
  })
}

// Sandstone blocks in staggered courses, for the tier walls
export function stoneWall() {
  return once('stone', () =>
    canvasTexture(256, (ctx, size) => {
      const rand = seededRandom(7)
      ctx.fillStyle = '#b39f7a' // mortar
      ctx.fillRect(0, 0, size, size)
      const rows = 8
      const rowH = size / rows
      const cols = 4
      const colW = size / cols
      for (let r = 0; r < rows; r++) {
        const shift = r % 2 ? colW / 2 : 0
        for (let c = -1; c < cols; c++) {
          const x = c * colW + shift
          const tone = 196 + Math.floor(rand() * 30)
          ctx.fillStyle = `rgb(${tone}, ${tone - 18}, ${tone - 52})`
          ctx.fillRect(x + 2, r * rowH + 2, colW - 4, rowH - 4)
          // A soft highlight along the top edge of each block
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
          ctx.fillRect(x + 2, r * rowH + 2, colW - 4, 3)
        }
      }
    }),
  )
}

// Square paving stones for the tier tops
export function paving() {
  return once('paving', () =>
    canvasTexture(256, (ctx, size) => {
      const rand = seededRandom(19)
      ctx.fillStyle = '#d4c5a3' // joints
      ctx.fillRect(0, 0, size, size)
      const n = 8
      const cell = size / n
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const tone = 226 + Math.floor(rand() * 18)
          ctx.fillStyle = `rgb(${tone}, ${tone - 10}, ${tone - 34})`
          ctx.fillRect(x * cell + 1.5, y * cell + 1.5, cell - 3, cell - 3)
        }
      }
    }),
  )
}

// House fronts: white walls (the material color tints them) with shuttered
// windows, and a door on the ground floor. `floors` is 1 or 2.
export function facade(floors) {
  return once(`facade-${floors}`, () =>
    canvasTexture(128, (ctx, size) => {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, size, size)
      const pane = '#4a5d6e'
      const frame = '#f2ede4'
      const windowRow = (y, h) => {
        for (const x of [22, 78]) {
          ctx.fillStyle = frame
          ctx.fillRect(x - 3, y - 3, 34, h + 6)
          ctx.fillStyle = pane
          ctx.fillRect(x, y, 28, h)
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)' // reflection
          ctx.fillRect(x + 3, y + 3, 7, h - 6)
          ctx.fillStyle = frame
          ctx.fillRect(x + 13, y, 2, h)
        }
      }
      if (floors === 2) windowRow(14, 30)
      // Ground floor: one window and an arched door
      ctx.fillStyle = frame
      ctx.fillRect(19, 70, 34, 32)
      ctx.fillStyle = pane
      ctx.fillRect(22, 73, 28, 26)
      ctx.fillStyle = '#6d4c41'
      ctx.beginPath()
      ctx.moveTo(76, size)
      ctx.lineTo(76, 82)
      ctx.arc(90, 82, 14, Math.PI, 0)
      ctx.lineTo(104, size)
      ctx.fill()
      ctx.fillStyle = '#ffd54f'
      ctx.beginPath()
      ctx.arc(99, 108, 2, 0, Math.PI * 2)
      ctx.fill()
      // Base trim
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)'
      ctx.fillRect(0, size - 6, size, 6)
    }),
  )
}

// Vertical sky gradient for the sky dome; the horizon matches the fog color
export function skyGradient() {
  return once('sky', () => {
    const canvas = document.createElement('canvas')
    canvas.width = 2
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const gradient = ctx.createLinearGradient(0, 0, 0, 256)
    gradient.addColorStop(0, '#4f9fe0')
    gradient.addColorStop(0.42, '#8cc8f2')
    gradient.addColorStop(0.5, '#9fd3f5')
    gradient.addColorStop(1, '#9fd3f5')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 2, 256)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  })
}
