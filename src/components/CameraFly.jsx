import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { clampInsideRoom } from './House.jsx'
import { overviewScale } from './viewport.js'

const DURATION = 1.4 // seconds
const HOME_TARGET = new THREE.Vector3(0, 3, 0)
const HOME_DISTANCE = Math.hypot(26, 26)
const HOME_HEIGHT = 17
// Going back to the overview always ends facing the Home gate, the same view the intro ends on
const HOME_ANGLE = Math.PI / 4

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
  if (goal.kind === 'focus' && goal.building.focus) {
    // A set viewpoint, such as the desk inside the house
    const { position, target, via } = goal.building.focus
    const { orbitReach, room } = goal.building.focus
    return { position: position.clone(), target: target.clone(), via, orbitReach, room }
  }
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
  // Back to the overview, with the Home gate in the middle of the view
  const angle = HOME_ANGLE
  const scale = overviewScale(camera.aspect)
  const position = new THREE.Vector3(
    HOME_DISTANCE * scale * Math.cos(angle),
    HOME_TARGET.y + HOME_HEIGHT * scale,
    HOME_DISTANCE * scale * Math.sin(angle),
  )
  // Swing around the city to get there, rather than cutting straight through it
  return { position, target: HOME_TARGET.clone(), swing: true }
}

// Angle, distance from the centre line and height of a point, for swinging around the city
const aroundCity = (point) => ({
  angle: Math.atan2(point.z, point.x),
  radius: Math.hypot(point.x, point.z),
  y: point.y,
})

// Smoothly moves the camera (and what it looks at) whenever `goal` changes
// Scrolling inside a room: how far one notch moves you, and how quickly the
// move is eased in (higher is snappier)
const ROOM_SCROLL_SPEED = 0.003
const ROOM_SCROLL_EASE = 14
// Pinching on a touch screen: how far one pixel of finger spread moves you
const ROOM_PINCH_SPEED = 0.006

export default function CameraFly({ goal, onArrive }) {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls)
  const flight = useRef(null)
  const mounted = useRef(false)
  // The doorway we last flew in through, so the way out uses it too
  const exitVia = useRef(null)

  useEffect(() => {
    if (!controls) return
    // Don't move on mount: the camera stays wherever the intro (or the visitor) left it
    if (!mounted.current) {
      mounted.current = true
      return
    }
    const to = destination(goal, camera)
    const via = to.via ?? exitVia.current
    exitVia.current = to.via ?? null
    const from = aroundCity(camera.position)
    const end = aroundCity(to.position)
    // Shortest way around, so it never spins more than half a turn
    let turn = end.angle - from.angle
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    flight.current = {
      via,
      swing: to.swing && !via ? { from, end, turn } : null,
      orbitReach: to.orbitReach,
      elapsed: 0,
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPosition: to.position,
      toTarget: to.target,
    }
  }, [goal, camera, controls])

  // Inside a room (the house), you look around on the spot and scroll to move
  // forward and back; the camera may not leave the room
  const room = goal.kind === 'focus' ? goal.building.focus?.room : null
  const reach = goal.kind === 'focus' ? goal.building.focus?.orbitReach : null

  // Scrolling adds to a pending move toward wherever the mouse points;
  // useFrame below eases it in over the next few frames
  const pendingMove = useRef(new THREE.Vector3())
  useEffect(() => {
    if (!room || !controls) return
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const canvas = gl.domElement
    const onWheel = (e) => {
      if (flight.current) return
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      const amount = THREE.MathUtils.clamp(-e.deltaY, -200, 200) * ROOM_SCROLL_SPEED
      pendingMove.current.addScaledVector(raycaster.ray.direction, amount)
    }
    // On touch screens, pinching apart walks forward (toward the middle of the
    // view) and pinching together walks back
    let pinch = null
    const spread = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY)
    const onTouchStart = (e) => {
      if (e.touches.length === 2) pinch = spread(e.touches)
    }
    const onTouchMove = (e) => {
      if (flight.current || pinch === null || e.touches.length !== 2) return
      const now = spread(e.touches)
      const forward = controls.target.clone().sub(camera.position).normalize()
      pendingMove.current.addScaledVector(forward, (now - pinch) * ROOM_PINCH_SPEED)
      pinch = now
    }
    const onTouchEnd = (e) => {
      if (e.touches.length < 2) pinch = null
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('touchstart', onTouchStart, { passive: true })
    canvas.addEventListener('touchmove', onTouchMove, { passive: true })
    canvas.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchmove', onTouchMove)
      canvas.removeEventListener('touchend', onTouchEnd)
      pendingMove.current.set(0, 0, 0)
    }
  }, [room, controls, camera, gl])

  // Runs after OrbitControls has moved the camera this frame
  useFrame((_, delta) => {
    const f = flight.current
    if (!controls) return
    if (!f) {
      if (!room) return
      const pending = pendingMove.current
      if (pending.lengthSq() > 1e-8) {
        // Move part of the way this frame, keeping the view direction the same
        const forward = controls.target.clone().sub(camera.position).normalize()
        const step = pending.clone().multiplyScalar(1 - Math.exp(-ROOM_SCROLL_EASE * delta))
        const before = camera.position.clone()
        camera.position.add(step)
        clampInsideRoom(camera.position, room)
        pending.sub(step)
        // Hit a wall: drop the rest of the move
        if (camera.position.distanceToSquared(before) < step.lengthSq() * 0.25) pending.set(0, 0, 0)
        controls.target.copy(camera.position).addScaledVector(forward, reach)
        controls.update()
      } else {
        clampInsideRoom(camera.position, room)
      }
      return
    }
    f.elapsed += Math.min(delta, 1 / 30)
    const t = Math.min(f.elapsed / DURATION, 1)
    const e = easeInOutCubic(t)
    if (f.via) {
      // Curve through the doorway: a quadratic Bezier with `via` as its control point
      const a = (1 - e) * (1 - e)
      const b = 2 * (1 - e) * e
      const c = e * e
      camera.position.set(0, 0, 0).addScaledVector(f.fromPosition, a).addScaledVector(f.via, b).addScaledVector(f.toPosition, c)
    } else if (f.swing) {
      // Arc around the city's centre line while easing in distance and height
      const { from, end, turn } = f.swing
      const angle = from.angle + turn * e
      const radius = THREE.MathUtils.lerp(from.radius, end.radius, e)
      camera.position.set(Math.cos(angle) * radius, THREE.MathUtils.lerp(from.y, end.y, e), Math.sin(angle) * radius)
    } else {
      camera.position.lerpVectors(f.fromPosition, f.toPosition, e)
    }
    controls.target.lerpVectors(f.fromTarget, f.toTarget, e)
    controls.update()
    if (t === 1) {
      if (f.orbitReach) {
        // Same view, but now orbiting a point in the middle of the room
        const forward = f.toTarget.clone().sub(f.toPosition).normalize()
        controls.target.copy(camera.position).addScaledVector(forward, f.orbitReach)
        controls.update()
      }
      flight.current = null
      onArrive()
    }
  })

  return null
}
