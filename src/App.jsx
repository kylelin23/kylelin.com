import { useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import City from './components/City.jsx'
import IntroZoom from './components/IntroZoom.jsx'
import CameraFly from './components/CameraFly.jsx'
import InfoCard from './components/InfoCard.jsx'
import { fovFor, isTouchScreen } from './components/viewport.js'
import './App.css'

// Things in the house open these panels: the climbing wall, the record player and the TV
const HOME_PANELS = {
  climbs: { id: 'climbs', name: 'Latest Climbs', color: '#e57373' },
  music: { id: 'music', name: "What I'm Listening To", color: '#1ed760' },
  dances: { id: 'dances', name: 'Dance Videos', color: '#ce93d8' },
}

// Kept outside the component so the controls don't reset their target on re-render
const HOME_TARGET = [0, 3, 0]

// Widens the camera's view on tall, narrow screens so the sides aren't cut off
// (laptops and other wide screens keep the normal view)
function ResponsiveFov() {
  const get = useThree((s) => s.get)
  const { width, height } = useThree((s) => s.size)
  useEffect(() => {
    const { camera } = get()
    camera.fov = fovFor(width / height)
    camera.updateProjectionMatrix()
  }, [get, width, height])
  return null
}

function App() {
  const [selected, setSelected] = useState(null)
  const [started, setStarted] = useState(false)
  const [startScreen, setStartScreen] = useState(true)
  const [introDone, setIntroDone] = useState(false)
  const [flying, setFlying] = useState(false)
  // Which house panel is open: 'climbs', 'music', 'dances' or null
  const [homePanel, setHomePanel] = useState(null)

  const select = (shop) => {
    if (!introDone || shop.id === selected?.id) return
    setSelected(shop)
    setFlying(true)
  }

  // Out of the house and back to the city (the button, or clicking the front door)
  const leaveHome = () => {
    if (!atHome || flying) return
    setHomePanel(null)
    setSelected(null)
    setFlying(true)
  }

  // Esc and clicking empty space. Inside the house they only hide the open panel:
  // the way out is the "Back to the city" button or the front door.
  const close = () => {
    if (homePanel) {
      setHomePanel(null)
      return
    }
    if (!selected || atHome) return
    setSelected(null)
    setFlying(true)
  }

  // Esc closes the panel
  useEffect(() => {
    if (!selected) return
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Home has no info panel: the camera goes inside the house to the desk instead
  const atHome = selected?.id === 'home'

  // At the desk you look around on the spot: dragging right turns you right (the reverse of
  // orbiting), and CameraFly handles scrolling forward and back and keeps you inside the room
  const limitDesk = atHome && !flying

  // Counts trips back to the overview, so asking again flies there even when
  // nothing is selected (say the view has drifted with auto-rotate)
  const [homeTrips, setHomeTrips] = useState(0)
  const goal = useMemo(
    () => (selected ? { kind: 'focus', building: selected } : { kind: 'home', trip: homeTrips }),
    [selected, homeTrips],
  )

  // Clicking the name: back to the overview with Home centered, from anywhere
  const goHome = () => {
    if (flying) return
    setHomePanel(null)
    setSelected(null)
    setHomeTrips((n) => n + 1)
    setFlying(true)
  }

  return (
    <>
      <Canvas
        shadows
        // Phones render at a slightly lower resolution to stay smooth and cool
        dpr={[1, isTouchScreen ? 1.5 : 2]}
        camera={{ position: [26, 20, 26], fov: 45 }}
        onPointerMissed={close}
      >
        <ResponsiveFov />
        <color attach="background" args={['#9fd3f5']} />
        <fog attach="fog" args={['#9fd3f5', 25, 75]} />
        {/* Reflections and soft fill light from a sky made of light panels, built here (nothing to download) */}
        <Environment resolution={128} environmentIntensity={0.55}>
          <color attach="background" args={['#9fd3f5']} />
          <Lightformer form="rect" intensity={1.4} color="#d6ecff" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
          <Lightformer form="rect" intensity={0.8} color="#ffe6c2" position={[8, 2, 4]} rotation-y={Math.atan2(-8, -4)} scale={[10, 4, 1]} />
          <Lightformer form="rect" intensity={0.5} color="#bfe0ff" position={[-8, 2, -4]} rotation-y={Math.atan2(8, 4)} scale={[10, 4, 1]} />
        </Environment>
        <hemisphereLight args={['#d8eeff', '#d9c39a', 0.45]} />
        <ambientLight intensity={0.2} />
        <directionalLight
          position={[14, 20, 8]}
          intensity={1.7}
          color="#fff1dc"
          castShadow
          shadow-mapSize={isTouchScreen ? [1024, 1024] : [2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-19}
          shadow-camera-right={19}
          shadow-camera-top={19}
          shadow-camera-bottom={-19}
        />
        <City
          onSelect={select}
          onOpenPanel={(id) => atHome && !flying && setHomePanel(id)}
          onLeaveHome={leaveHome}
          // Clicks on the room's walls, floor and furniture act like clicking empty space
          onRoomClick={close}
        />
        {!introDone && <IntroZoom playing={started} onDone={() => setIntroDone(true)} />}
        {introDone && <CameraFly goal={goal} onArrive={() => setFlying(false)} />}
        <OrbitControls
          makeDefault
          // Usable as soon as the intro starts; grabbing the view ends the intro early
          enabled={started && !flying}
          onStart={() => setIntroDone(true)}
          enablePan={false}
          target={HOME_TARGET}
          // No limits mid-flight (they'd make the camera jump); tight ones at the desk
          minDistance={flying || limitDesk ? 0.01 : selected ? 3 : 14}
          maxDistance={!introDone || flying ? 200 : limitDesk ? 0.2 : 55}
          enableZoom={!limitDesk}
          rotateSpeed={limitDesk ? -0.5 : 1}
          minPolarAngle={limitDesk ? 0.15 : 0}
          maxPolarAngle={limitDesk ? Math.PI - 0.15 : Math.PI / 2.3}
          autoRotate={introDone && !selected && !flying}
          autoRotateSpeed={0.4}
        />
      </Canvas>

      {introDone && (
        <header className="title">
          <h1>
            <button className="title-home" onClick={goHome} title="Back to the city">
              Kyle Lin
            </button>
          </h1>
          <p>Click a shop to explore</p>
        </header>
      )}

      {startScreen && (
        <div
          className={`start ${started ? 'start-leaving' : ''}`}
          onTransitionEnd={(e) => {
            // Ignore the button's own hover transition
            if (e.target === e.currentTarget && started) setStartScreen(false)
          }}
        >
          <div className="fog" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span className="fog-front" />
            <span className="fog-front" />
          </div>
          <button className="start-name" onClick={() => setStarted(true)}>
            Kyle Lin
          </button>
        </div>
      )}

      {selected && !flying && !atHome && <InfoCard key={selected.id} shop={selected} onClose={close} />}

      {atHome && !flying && homePanel && (
        <InfoCard key={homePanel} shop={HOME_PANELS[homePanel]} onClose={() => setHomePanel(null)} />
      )}

      {atHome && !flying && (
        // On phones the panels cover the screen, so these hide while one is open
        <div className={`home-actions ${homePanel ? 'behind-panel' : ''}`}>
          {/* Phones can't see the signs from the desk, so they get buttons too */}
          <div className="home-shortcuts">
            <button onClick={() => setHomePanel('climbs')}>🧗 Latest Climbs</button>
            <button onClick={() => setHomePanel('music')}>🎵 What I'm Listening To</button>
            <button onClick={() => setHomePanel('dances')}>💃 Dance Videos</button>
          </div>
          <button
            className="back-to-city"
            onClick={leaveHome}
          >
            ← Back to the city
          </button>
        </div>
      )}
    </>
  )
}

export default App
