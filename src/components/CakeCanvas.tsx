import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'
import * as THREE from 'three'
import { Move3d, RotateCcw, Scissors } from 'lucide-react'
import CakeModel from './CakeModel'
import { STAND_TOP, getCakeMetrics, type CakeConfig } from '../types/cake'

type ViewMode = 'overview' | 'top'

interface CameraGoal {
  position: THREE.Vector3
  target: THREE.Vector3
}

const FOV = 38

function computeGoal(config: CakeConfig, mode: ViewMode): CameraGoal {
  // Fără toppinguri, ca să nu se reîncadreze camera la fiecare activare de drip
  const m = getCakeMetrics({ ...config, toppings: [] })
  const totalHeight = STAND_TOP + m.cakeHeight
  const width = m.plateRadius * 2
  const fit = (extent: number) => (extent / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))) * 1.2

  if (mode === 'top') {
    const target = new THREE.Vector3(0, STAND_TOP + m.cakeHeight, 0)
    const d = fit(width) + 0.6
    const el = THREE.MathUtils.degToRad(80)
    const az = THREE.MathUtils.degToRad(12)
    return {
      target,
      position: new THREE.Vector3(
        target.x + d * Math.sin(az) * Math.cos(el),
        target.y + d * Math.sin(el),
        target.z + d * Math.cos(az) * Math.cos(el),
      ),
    }
  }

  const target = new THREE.Vector3(0, totalHeight * 0.46, 0)
  const d = fit(Math.max(width, totalHeight * 1.1)) + 1.1
  const el = THREE.MathUtils.degToRad(20)
  const az = THREE.MathUtils.degToRad(28)
  return {
    target,
    position: new THREE.Vector3(
      target.x + d * Math.sin(az) * Math.cos(el),
      target.y + d * Math.sin(el),
      target.z + d * Math.cos(az) * Math.cos(el),
    ),
  }
}

// ---------------------------------------------------------------------------
// Animație de cameră — se oprește imediat ce utilizatorul interacționează
// ---------------------------------------------------------------------------

function CameraRig({ goal, nonce }: { goal: CameraGoal; nonce: number }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null
  const active = useRef(false)

  useEffect(() => {
    active.current = true
  }, [goal, nonce])

  useEffect(() => {
    if (!controls) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = () => {
      active.current = false
      controls.autoRotate = false
      if (timer) clearTimeout(timer)
    }
    // După 4 secunde de inactivitate, rotația lentă reîncepe
    const resume = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        controls.autoRotate = true
      }, 4000)
    }
    controls.addEventListener('start', stop)
    controls.addEventListener('end', resume)
    return () => {
      if (timer) clearTimeout(timer)
      controls.removeEventListener('start', stop)
      controls.removeEventListener('end', resume)
    }
  }, [controls])

  useFrame((_, delta) => {
    if (!active.current || !controls) return
    const k = 1 - Math.exp(-delta * 5)
    camera.position.lerp(goal.position, k)
    controls.target.lerp(goal.target, k)
    controls.update()
    if (camera.position.distanceTo(goal.position) < 0.01 && controls.target.distanceTo(goal.target) < 0.01) {
      active.current = false
    }
  })

  return null
}

// ---------------------------------------------------------------------------
// Scenă
// ---------------------------------------------------------------------------

function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#ffffff', '#dfe5ee', 0.45]} />
      <directionalLight
        position={[4.5, 8, 5]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={6}
        shadow-camera-bottom={-3}
      />
      <directionalLight position={[-6, 4, 2]} intensity={0.6} color="#EAF0FF" />
      <directionalLight position={[0, 5, -7]} intensity={0.7} color="#ffffff" />
    </>
  )
}

function ProceduralEnvironment() {
  // Mediu de studio 100% procedural (fără HDR extern)
  return (
    <Environment resolution={256} environmentIntensity={0.85}>
      <color attach="background" args={['#cfd6e2']} />
      <Lightformer form="rect" intensity={3} position={[0, 6, 4]} scale={[12, 4, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.6} position={[-6, 3, 0]} scale={[6, 5, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.6} position={[6, 3, -1]} scale={[6, 5, 1]} target={[0, 0, 0]} />
      <Lightformer form="circle" intensity={2} position={[0, 4, -6]} scale={5} target={[0, 0, 0]} />
    </Environment>
  )
}

// ---------------------------------------------------------------------------
// Componenta principală
// ---------------------------------------------------------------------------

interface CakeCanvasProps {
  config: CakeConfig
  onChange: (patch: Partial<CakeConfig>) => void
}

export default function CakeCanvas({ config, onChange }: CakeCanvasProps) {
  const [mode, setMode] = useState<ViewMode>('overview')
  const [nonce, setNonce] = useState(0)

  const goal = useMemo(
    () => computeGoal(config, mode),
    // Se reîncadrează doar când se schimbă dimensiunea, nivelurile sau modul de vizualizare
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.size, config.tiers, mode],
  )

  const initialPosition = useMemo(
    () => computeGoal(config, 'overview').position.toArray() as [number, number, number],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const select = useCallback((next: ViewMode) => {
    setMode(next)
    setNonce((n) => n + 1)
  }, [])

  const pillBase =
    'rounded-full border px-4 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2'
  const pillOff = 'border-line bg-white text-ink hover:border-royal hover:text-royal'
  const pillOn = 'border-royal bg-royal text-white hover:bg-royal-dark'

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-[20px]"
      style={{ background: 'radial-gradient(ellipse at 50% 38%, #FFFFFF 0%, #F4F6F9 55%, #E6EAF1 100%)' }}
    >
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ fov: FOV, near: 0.1, far: 100, position: initialPosition }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
      >
        <StudioLights />
        <ProceduralEnvironment />

        <CakeModel config={config} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0005, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <shadowMaterial opacity={0.16} />
        </mesh>
        <ContactShadows position={[0, 0.002, 0]} opacity={0.4} scale={14} blur={2.6} far={3.2} resolution={1024} />

        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={3}
          maxDistance={14}
          minPolarAngle={0.12}
          maxPolarAngle={Math.PI / 2 - 0.04}
          autoRotate
          autoRotateSpeed={0.9}
        />
        <CameraRig goal={goal} nonce={nonce} />
      </Canvas>

      {/* Indiciu */}
      <div className="pointer-events-none absolute left-4 top-4 hidden items-center gap-2 text-[11px] font-medium text-slate2 sm:flex">
        <Move3d size={14} />
        Trage pentru a roti · Derulează pentru zoom
      </div>

      {/* Controale suprapuse (jos) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-2 p-3 sm:p-4">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-full border border-line bg-white/80 p-1.5 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => select('overview')}
            aria-pressed={mode === 'overview'}
            className={`${pillBase} ${mode === 'overview' ? pillOn : pillOff}`}
          >
            Vedere 3D
          </button>
          <button
            type="button"
            onClick={() => select('top')}
            aria-pressed={mode === 'top'}
            className={`${pillBase} ${mode === 'top' ? pillOn : pillOff}`}
          >
            Vedere de sus
          </button>
          <button
            type="button"
            onClick={() => select('overview')}
            className={`${pillBase} ${pillOff} flex items-center gap-1.5`}
          >
            <RotateCcw size={13} />
            Resetare
          </button>
          <span className="mx-0.5 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onChange({ showCutaway: !config.showCutaway })}
            aria-pressed={config.showCutaway}
            title={config.showCutaway ? 'Secțiune (felie lipsă) — apasă pentru tort întreg' : 'Tort întreg — apasă pentru secțiune'}
            className={`${pillBase} flex items-center gap-1.5 ${config.showCutaway ? pillOn : pillOff}`}
          >
            <Scissors size={13} />
            Secțiune interior
          </button>
        </div>
      </div>
    </div>
  )
}
