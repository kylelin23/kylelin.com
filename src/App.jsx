import { useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import City from './components/City.jsx'
import IntroZoom from './components/IntroZoom.jsx'
import CameraFly from './components/CameraFly.jsx'
import InfoCard from './components/InfoCard.jsx'
import './App.css'

// Things in the house open these panels: the climbing wall and the record player
const HOME_PANELS = {
  climbs: { id: 'climbs', name: 'Latest Climbs', color: '#e57373' },
  music: { id: 'music', name: "What I'm Listening To", color: '#1ed760' },
}

// Kept outside the component so the controls don't reset their target on re-render
const HOME_TARGET = [0, 3, 0]

function App() {
  const [selected, setSelected] = useState(null)
  const [started, setStarted] = useState(false)
  const [startScreen, setStartScreen] = useState(true)
  const [introDone, setIntroDone] = useState(false)
  const [flying, setFlying] = useState(false)
  // Which house panel is open: 'climbs', 'music' or null
  const [homePanel, setHomePanel] = useState(null)

  const select = (shop) => {
    if (!introDone || shop.id === selected?.id) return
    setSelected(shop)
    setFlying(true)
  }

  // Esc and clicking empty space. Inside the house they only hide the open panel:
  // the "Back to the city" button is the only way out of the house.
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

  const goal = useMemo(
    () => (selected ? { kind: 'focus', building: selected } : { kind: 'home' }),
    [selected],
  )

  return (
    <>
      <Canvas shadows camera={{ position: [26, 20, 26], fov: 45 }} onPointerMissed={close}>
        <color attach="background" args={['#9fd3f5']} />
        <fog attach="fog" args={['#9fd3f5', 25, 75]} />
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[14, 20, 8]}
          intensity={1.4}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-20}
          shadow-camera-right={20}
          shadow-camera-top={20}
          shadow-camera-bottom={-20}
        />
        <City onSelect={select} onOpenPanel={(id) => atHome && !flying && setHomePanel(id)} />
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
          <h1>Kyle Lin</h1>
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
        <button
          className="back-to-city"
          onClick={() => {
            setHomePanel(null)
            setSelected(null)
            setFlying(true)
          }}
        >
          ← Back to the city
        </button>
      )}
    </>
  )
}

export default App
