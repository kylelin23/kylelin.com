import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const DURATION = 1.4 // seconds
const HOME_TARGET = new THREE.Vector3(0, 3, 0)
const HOME_DISTANCE = Math.hypot(26, 26)
const HOME_HEIGHT = 17

const FOCUS_DISTANCE = 7
const FOCUS_HEIGHT = 3.5
const PANEL_WIDTH = 440 // keep in sync with .panel in App.css
const PANEL_FULL_WIDTH_BELOW = 640 // on narrow screens the panel covers everything

// How far (in 3D units) to slide the view so the target lands in the middle
// of the area left of the panel
function panelShift(camera, distance) {
  const screen = window.innerWidth
  if (screen < PANEL_FULL_WIDTH_BELOW) return 0
  const visibleWidth = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect
  return (PANEL_WIDTH / 2 / screen) * visibleWidth
}

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// Where the camera should end up for a goal
function destination(goal, camera) {
  if (goal.kind === 'focus') {
    const [x, y, z] = goal.building.position
    // Look at the shop from outside the city, a little above it
    const out = new THREE.Vector3(x, 0, z).normalize()
    const target = new THREE.Vector3(x, y + goal.building.height / 2, z)
    const position = target.clone().addScaledVector(out, FOCUS_DISTANCE).add(new THREE.Vector3(0, FOCUS_HEIGHT, 0))
    // Slide the view right so the shop sits in the open space left of the info panel
    const shift = panelShift(camera, position.distanceTo(target))
    const right = out.clone().negate().cross(new THREE.Vector3(0, 1, 0))
    target.addScaledVector(right, shift)
    position.addScaledVector(right, shift)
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
  const mounted = useRef(false)

  useEffect(() => {
    if (!controls) return
    // Don't move on mount: the camera stays wherever the intro (or the visitor) left it
    if (!mounted.current) {
      mounted.current = true
      return
    }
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
