import { useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import City from './components/City.jsx'
import IntroZoom from './components/IntroZoom.jsx'
import CameraFly from './components/CameraFly.jsx'
import InfoCard from './components/InfoCard.jsx'
import './App.css'

// Kept outside the component so the controls don't reset their target on re-render
const HOME_TARGET = [0, 3, 0]

function App() {
  const [selected, setSelected] = useState(null)
  const [started, setStarted] = useState(false)
  const [startScreen, setStartScreen] = useState(true)
  const [introDone, setIntroDone] = useState(false)
  const [flying, setFlying] = useState(false)

  const select = (shop) => {
    if (!introDone || shop === selected) return
    setSelected(shop)
    setFlying(true)
  }

  const close = () => {
    if (!selected) return
    setSelected(null)
    setFlying(true)
  }

  // Esc closes the panel
  useEffect(() => {
    if (!selected) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSelected(null)
        setFlying(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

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
        <City onSelect={select} />
        {!introDone && <IntroZoom playing={started} onDone={() => setIntroDone(true)} />}
        {introDone && <CameraFly goal={goal} onArrive={() => setFlying(false)} />}
        <OrbitControls
          makeDefault
          // Usable as soon as the intro starts; grabbing the view ends the intro early
          enabled={started && !flying}
          onStart={() => setIntroDone(true)}
          enablePan={false}
          target={HOME_TARGET}
          minDistance={selected || flying ? 3 : 14}
          maxDistance={introDone ? 55 : 200}
          maxPolarAngle={Math.PI / 2.3}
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

      {selected && !flying && <InfoCard key={selected.id} shop={selected} onClose={close} />}
    </>
  )
}

export default App
