import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { overviewScale } from './viewport.js'

// Camera fly-in that plays once, after the start button is clicked:
// starts far out over the sea, sweeps around, and settles on the city.
const DURATION = 2.2 // seconds
const TARGET = [0, 3, 0]

// Where the camera starts and ends, as distance / angle / height around the target
const FROM = { distance: 85, angle: Math.PI / 4 - 1.3, height: 42 }
const TO = { distance: Math.hypot(26, 26), angle: Math.PI / 4, height: 17 }

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const lerp = (a, b, t) => a + (b - a) * t

// Until `playing` is true the camera waits at the starting point
export default function IntroZoom({ playing, onDone }) {
  const elapsed = useRef(0)
  const done = useRef(false)

  useFrame(({ camera }, delta) => {
    if (done.current) return
    // Cap the step so a slow first frame doesn't skip the animation
    if (playing) elapsed.current += Math.min(delta, 1 / 30)
    const t = Math.min(elapsed.current / DURATION, 1)
    const e = easeOutCubic(t)

    // Ends farther back on narrow screens so the whole city fits
    const scale = overviewScale(camera.aspect)
    const distance = lerp(FROM.distance, TO.distance * scale, e)
    const angle = lerp(FROM.angle, TO.angle, e)
    const height = lerp(FROM.height, TO.height * scale, e)
    camera.position.set(
      TARGET[0] + distance * Math.cos(angle),
      TARGET[1] + height,
      TARGET[2] + distance * Math.sin(angle),
    )
    camera.lookAt(...TARGET)

    if (t === 1) {
      done.current = true
      onDone()
    }
  })

  return null
}
