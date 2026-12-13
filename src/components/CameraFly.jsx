import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const DURATION = 1.4 // seconds
const HOME_TARGET = new THREE.Vector3(0, 3, 0)
const HOME_DISTANCE = Math.hypot(26, 26)
const HOME_HEIGHT = 17

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// Where the camera should end up for a goal
function destination(goal, camera) {
  if (goal.kind === 'focus') {
    const [x, y, z] = goal.building.position
    const target = new THREE.Vector3(x, y + goal.building.height / 2, z)
    // Look at the building from outside the city, a little above it
    const out = new THREE.Vector3(x, 0, z).normalize()
    const position = target.clone().addScaledVector(out, 7).add(new THREE.Vector3(0, 3.5, 0))
    return { position, target }
  }
  // Back to the overview, keeping the current viewing direction
  const angle = Math.atan2(camera.position.z, camera.position.x)
  const position = new THREE.Vector3(
    HOME_DISTANCE * Math.cos(angle),
    HOME_TARGET.y + HOME_HEIGHT,
    HOME_DISTANCE * Math.sin(angle),
  )
  return { position, target: HOME_TARGET.clone() }
}

// Smoothly moves the camera (and what it looks at) whenever `goal` changes
export default function CameraFly({ goal, onArrive }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls)
  const flight = useRef(null)

  useEffect(() => {
    if (!controls) return
    const to = destination(goal, camera)
    flight.current = {
      elapsed: 0,
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPosition: to.position,
      toTarget: to.target,
    }
  }, [goal, camera, controls])

  useFrame((_, delta) => {
    const f = flight.current
    if (!f || !controls) return
    f.elapsed += Math.min(delta, 1 / 30)
    const t = Math.min(f.elapsed / DURATION, 1)
    const e = easeInOutCubic(t)
    camera.position.lerpVectors(f.fromPosition, f.toPosition, e)
    controls.target.lerpVectors(f.fromTarget, f.toTarget, e)
    controls.update()
    if (t === 1) {
      flight.current = null
      onArrive()
    }
  })

  return null
}
