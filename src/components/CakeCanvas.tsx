import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'
import * as THREE from 'three'
import { Move3d, Play, Scissors } from 'lucide-react'
import CakeModel from './CakeModel'
import {
  FLAVOR_OPTIONS,
  STAND_TOP,
  getCakeMetrics,
  getFlavorOption,
  type BackdropMode,
  type CakeConfig,
  type CakeSize,
  type TierCount,
} from '../types/cake'

type ViewMode = 'overview' | 'top'

interface CameraGoal {
  position: THREE.Vector3
  target: THREE.Vector3
}

// ---------------------------------------------------------------------------
// Cameră: cadrul „hero” la nivelul tortului + presetări
// ---------------------------------------------------------------------------

const FOV = 34
const HERO_POSITION = new THREE.Vector3(0, 1.42, 3.35)
const HERO_TARGET = new THREE.Vector3(0, 0.72, 0)
const HERO_OFFSET = HERO_POSITION.clone().sub(HERO_TARGET)
const HERO_DIST = HERO_OFFSET.length()
const HERO_DIR = HERO_OFFSET.clone().normalize()

/**
 * Pentru tortul implicit (mediu, 1 nivel) rezultă exact cadrul hero. Pentru alte
 * dimensiuni / niveluri, camera se depărtează doar cât e nevoie ca tortul să încapă.
 */
function computeGoal(size: CakeSize, tiers: TierCount, mode: ViewMode, aspect: number): CameraGoal {
  // Fără toppinguri, ca să nu se reîncadreze camera la fiecare activare de drip
  const m = getCakeMetrics({
    shape: 'round',
    size,
    tiers,
    flavor: 'vanilla',
    frostingStyle: 'smooth',
    frostingColor: 'butter',
    toppings: [],
    showCutaway: true,
  })
  const topY = STAND_TOP + m.cakeHeight
  const tanV = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  const tanH = tanV * Math.max(aspect, 0.4)

  if (mode === 'top') {
    const target = new THREE.Vector3(0, topY - 0.12, 0)
    const extent = m.baseRadius + 0.55
    const d = Math.max(2.6, extent / tanV, extent / tanH)
    const el = THREE.MathUtils.degToRad(74)
    return {
      target,
      position: new THREE.Vector3(0, target.y + d * Math.sin(el), d * Math.cos(el)),
    }
  }

  const ty = HERO_TARGET.y + Math.max(0, topY - (STAND_TOP + 1)) * 0.5
  const needV = (topY - ty) / tanV
  const needH = (m.baseRadius * 1.12) / tanH
  const dist = Math.max(HERO_DIST, needV, needH)
  const target = new THREE.Vector3(0, ty, 0)
  return { target, position: target.clone().add(HERO_DIR.clone().multiplyScalar(dist)) }
}

/** Animație de cameră — se oprește imediat ce utilizatorul trage de OrbitControls. */
function CameraRig({ size, tiers, mode, nonce }: { size: CakeSize; tiers: TierCount; mode: ViewMode; nonce: number }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null
  const viewport = useThree((s) => s.size)
  const aspect = Math.round((viewport.width / Math.max(viewport.height, 1)) * 10) / 10
  const active = useRef(false)

  const goal = useMemo(() => computeGoal(size, tiers, mode, aspect), [size, tiers, mode, aspect])

  useEffect(() => {
    active.current = true
  }, [goal, nonce])

  useEffect(() => {
    if (!controls) return
    const stop = () => {
      active.current = false
    }
    controls.addEventListener('start', stop)
    return () => controls.removeEventListener('start', stop)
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
// Texturi procedurale pentru fundal
// ---------------------------------------------------------------------------

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Safari mai vechi nu are ctx.filter */
function supportsFilter(ctx: CanvasRenderingContext2D): boolean {
  return typeof (ctx as { filter?: string }).filter === 'string'
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D indisponibil')
  return [canvas, ctx]
}

const TAU = Math.PI * 2

let marbleTexture: THREE.CanvasTexture | null = null

/** Marmură Carrara 1024×1024: bază #F8F7F4, vene fine gri și șampanie, repetabilă fără cusături. */
function getMarbleTexture(): THREE.CanvasTexture {
  if (marbleTexture) return marbleTexture
  const S = 1024
  const [canvas, ctx] = makeCanvas(S, S)
  const rand = rng(20261212)

  ctx.fillStyle = '#F8F7F4'
  ctx.fillRect(0, 0, S, S)

  const wrapped = (draw: (dx: number, dy: number) => void) => {
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) draw(ox * S, oy * S)
  }

  // Nori de ton (gri-albăstrui și șampanie foarte deschis)
  for (let i = 0; i < 110; i++) {
    const x = rand() * S
    const y = rand() * S
    const r = 70 + rand() * 190
    const champagne = rand() < 0.45
    wrapped((dx, dy) => {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
      g.addColorStop(0, champagne ? 'rgba(226,212,188,0.10)' : 'rgba(168,176,190,0.08)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2)
    })
  }

  // Vene: poligonale aleatoare cu ramificații, desenate o dată pe un strat separat
  interface Vein {
    pts: [number, number][]
    w: number
    champagne: boolean
  }
  const veins: Vein[] = []
  const grow = (x: number, y: number, ang: number, steps: number, w: number, champagne: boolean, depth: number) => {
    const pts: [number, number][] = [[x, y]]
    for (let i = 0; i < steps; i++) {
      ang += (rand() - 0.5) * 0.75
      const len = 12 + rand() * 16
      x += Math.cos(ang) * len
      y += Math.sin(ang) * len
      pts.push([x, y])
      if (depth < 2 && rand() < 0.05) {
        grow(x, y, ang + (rand() < 0.5 ? -1 : 1) * (0.6 + rand() * 0.6), Math.floor(steps * 0.4), w * 0.55, champagne, depth + 1)
      }
    }
    veins.push({ pts, w, champagne })
  }
  for (let i = 0; i < 16; i++) {
    grow(rand() * S, rand() * S, rand() * TAU, 55 + Math.floor(rand() * 60), 0.8 + rand() * 2.2, rand() < 0.4, 0)
  }

  const [veinCanvas, vctx] = makeCanvas(S, S)
  vctx.lineJoin = 'round'
  vctx.lineCap = 'round'
  for (const v of veins) {
    vctx.strokeStyle = v.champagne ? 'rgba(196,174,140,0.55)' : 'rgba(120,128,140,0.5)'
    vctx.lineWidth = v.w
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        vctx.beginPath()
        v.pts.forEach(([px, py], i) => {
          if (i === 0) vctx.moveTo(px + ox * S, py + oy * S)
          else vctx.lineTo(px + ox * S, py + oy * S)
        })
        vctx.stroke()
      }
    }
  }

  if (supportsFilter(ctx)) {
    ctx.filter = 'blur(7px)'
    ctx.globalAlpha = 0.55
    ctx.drawImage(veinCanvas, 0, 0)
    ctx.filter = 'blur(1.1px)'
    ctx.globalAlpha = 0.85
    ctx.drawImage(veinCanvas, 0, 0)
    ctx.filter = 'none'
  } else {
    ctx.globalAlpha = 0.6
    ctx.drawImage(veinCanvas, 0, 0)
  }
  ctx.globalAlpha = 1

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4.3, 4.3)
  tex.anisotropy = 8
  marbleTexture = tex
  return tex
}

let bakeryTexture: THREE.CanvasTexture | null = null

/**
 * Interior de patiserie însorit, 1024×512, desenat și apoi estompat (blur 22px):
 * ferestre arcuite cu lumină naturală, rafturi de stejar, borcane și pendule din alamă.
 * Tonurile rămân luminoase și aproape albe, în armonie cu identitatea Odette.
 */
function getBakeryWallTexture(): THREE.CanvasTexture {
  if (bakeryTexture) return bakeryTexture
  const W = 1024
  const H = 512
  const rand = rng(1212)
  const [scene, g] = makeCanvas(W, H)

  const wall = g.createLinearGradient(0, 0, 0, H)
  wall.addColorStop(0, '#FFFFFF')
  wall.addColorStop(0.55, '#F8F7F4')
  wall.addColorStop(1, '#E9ECF2')
  g.fillStyle = wall
  g.fillRect(0, 0, W, H)

  const arch = (x: number, w: number, top: number, bottom: number) => {
    g.beginPath()
    g.moveTo(x, bottom)
    g.lineTo(x, top + w / 2)
    g.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0)
    g.lineTo(x + w, bottom)
    g.closePath()
  }

  const windows = [70, 418, 766]
  for (const x of windows) {
    arch(x - 6, 200, 140, 440)
    g.fillStyle = '#ECE9E3'
    g.fill()
    arch(x + 6, 176, 152, 440)
    const glow = g.createLinearGradient(0, 152, 0, 440)
    glow.addColorStop(0, '#FFFFFF')
    glow.addColorStop(1, '#FFFCF5')
    g.fillStyle = glow
    g.fill()
  }

  // Fascicule de lumină
  g.fillStyle = 'rgba(255,255,255,0.32)'
  for (const x of windows) {
    g.beginPath()
    g.moveTo(x + 6, 400)
    g.lineTo(x + 182, 400)
    g.lineTo(x + 340, H)
    g.lineTo(x + 120, H)
    g.closePath()
    g.fill()
  }

  // Rafturi de stejar cu borcane și vase
  const jarColors = ['#E7ECF7', '#F4EFE6', '#C9D3EA', '#FFFFFF', '#D4AF37']
  for (const sx of [282, 630, 978]) {
    for (const sy of [300, 392]) {
      g.fillStyle = '#D8CBB8'
      g.fillRect(sx, sy, 120, 12)
      g.fillStyle = '#C8B79F'
      g.fillRect(sx, sy + 12, 120, 4)
      for (let i = 0; i < 3; i++) {
        const jw = 18 + rand() * 14
        const jh = 26 + rand() * 26
        g.fillStyle = jarColors[Math.floor(rand() * jarColors.length)]
        g.fillRect(sx + 8 + i * 38, sy - jh, jw, jh)
      }
    }
  }

  // Pendule din alamă
  for (const px of [200, 520, 840]) {
    g.fillStyle = '#D4AF37'
    g.beginPath()
    g.arc(px, 96, 16, 0, TAU)
    g.fill()
    const halo = g.createRadialGradient(px, 96, 0, px, 96, 60)
    halo.addColorStop(0, 'rgba(255,248,230,0.8)')
    halo.addColorStop(1, 'rgba(255,248,230,0)')
    g.fillStyle = halo
    g.fillRect(px - 60, 36, 120, 120)
  }

  // Marginea blatului
  g.fillStyle = '#F3F1EC'
  g.fillRect(0, 468, W, H - 468)

  // Estompare (blur 22px); fallback prin reducere + mărire pentru browsere fără ctx.filter
  const [out, ctx] = makeCanvas(W, H)
  ctx.fillStyle = '#F6F5F2'
  ctx.fillRect(0, 0, W, H)
  if (supportsFilter(ctx)) {
    ctx.filter = 'blur(22px)'
    ctx.drawImage(scene, 0, 0)
    ctx.filter = 'none'
  } else {
    const [small, sctx] = makeCanvas(W / 16, H / 16)
    sctx.drawImage(scene, 0, 0, W / 16, H / 16)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(small, 0, 0, W, H)
  }

  const tex = new THREE.CanvasTexture(out)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  bakeryTexture = tex
  return tex
}

// ---------------------------------------------------------------------------
// Scenă
// ---------------------------------------------------------------------------

function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.32} />
      <hemisphereLight args={['#ffffff', '#dfe5ee', 0.42]} />
      {/* Cheia: lumină naturală de fereastră, din stânga-sus */}
      <directionalLight
        position={[-5.2, 7.5, 4.8]}
        intensity={2.1}
        color="#FFFAF3"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={6}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[6, 4, 3]} intensity={0.5} color="#EAF0FF" />
      <directionalLight position={[0, 5, -7]} intensity={0.6} color="#ffffff" />
    </>
  )
}

function ProceduralEnvironment() {
  // Mediu de studio procedural (rezervă, fără HDR extern)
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

class EnvBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** Environment „studio”; dacă se încarcă greu sau eșuează, rămâne mediul procedural. */
function SceneEnvironment() {
  return (
    <EnvBoundary fallback={<ProceduralEnvironment />}>
      <Suspense fallback={<ProceduralEnvironment />}>
        <Environment preset="studio" environmentIntensity={0.9} />
      </Suspense>
    </EnvBoundary>
  )
}

/** Fundal „Atelier”: blat de marmură Carrara + perete curbat (ciclorama) cu patiserie însorită, estompată. */
function AtelierBackdrop() {
  const marble = useMemo(() => getMarbleTexture(), [])
  const wall = useMemo(() => getBakeryWallTexture(), [])
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshPhysicalMaterial map={marble} roughness={0.22} clearcoat={0.45} clearcoatRoughness={0.2} envMapIntensity={0.7} />
      </mesh>
      {/* Ciclorama: segment de cilindru, cu cel mai apropiat punct la z = -4.5 */}
      <mesh position={[0, 3, 5.5]}>
        <cylinderGeometry args={[10, 10, 7, 72, 1, true, Math.PI - 0.95, 1.9]} />
        <meshBasicMaterial map={wall} side={THREE.BackSide} toneMapped={false} />
      </mesh>
    </>
  )
}

/** Fundal „Studio”: gri deschis #F4F6F9, doar cu umbra tortului. */
function StudioBackdrop() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0005, 0]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <shadowMaterial opacity={0.16} />
    </mesh>
  )
}

// ---------------------------------------------------------------------------
// Componenta principală
// ---------------------------------------------------------------------------

interface CakeCanvasProps {
  config: CakeConfig
  onChange: (patch: Partial<CakeConfig>) => void
}

const pillBase =
  'rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2'
const pillOff = 'border-line bg-white text-ink hover:border-royal hover:text-royal'
const pillOn = 'border-royal bg-royal text-white hover:bg-royal-dark'

export default function CakeCanvas({ config, onChange }: CakeCanvasProps) {
  const [mode, setMode] = useState<ViewMode>('overview')
  const [nonce, setNonce] = useState(0)
  const [backdrop, setBackdrop] = useState<BackdropMode>('atelier')
  const [replayNonce, setReplayNonce] = useState(0)
  const [barHeight, setBarHeight] = useState(64)
  const barRef = useRef<HTMLDivElement>(null)

  const flavor = getFlavorOption(config.flavor)

  const selectView = useCallback((next: ViewMode) => {
    setMode(next)
    setNonce((n) => n + 1)
  }, [])

  const replaySlice = useCallback(() => {
    if (!config.showCutaway) onChange({ showCutaway: true })
    else setReplayNonce((n) => n + 1)
  }, [config.showCutaway, onChange])

  // Cardul cu aroma stă mereu deasupra barei de jos, chiar dacă bara se împarte pe două rânduri
  useEffect(() => {
    const el = barRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => setBarHeight(el.offsetHeight)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const stageBackground =
    backdrop === 'studio'
      ? 'radial-gradient(ellipse at 50% 38%, #FFFFFF 0%, #F4F6F9 55%, #E6EAF1 100%)'
      : 'linear-gradient(180deg, #FBFAF8 0%, #EEF1F6 100%)'

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl" style={{ background: stageBackground }}>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ fov: FOV, near: 0.1, far: 100, position: [HERO_POSITION.x, HERO_POSITION.y, HERO_POSITION.z] }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
      >
        <StudioLights />
        <SceneEnvironment />

        {backdrop === 'atelier' ? <AtelierBackdrop /> : <StudioBackdrop />}

        <CakeModel config={config} replayNonce={replayNonce} />

        <ContactShadows position={[0, 0.003, 0]} opacity={0.4} scale={14} blur={2.6} far={3.2} resolution={1024} />

        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          target={[HERO_TARGET.x, HERO_TARGET.y, HERO_TARGET.z]}
          minDistance={2.4}
          maxDistance={10}
          minPolarAngle={0.12}
          maxPolarAngle={Math.PI / 2 - 0.04}
          minAzimuthAngle={-1.3}
          maxAzimuthAngle={1.3}
        />
        <CameraRig size={config.size} tiers={config.tiers} mode={mode} nonce={nonce} />
      </Canvas>

      {/* Indiciu */}
      <div className="pointer-events-none absolute left-4 top-4 hidden items-center gap-2 text-[11px] font-medium text-slate2 sm:flex">
        <Move3d size={14} />
        Trage pentru a roti · Derulează pentru zoom
      </div>

      {/* Șină verticală cu arome rapide */}
      <div
        className="absolute left-4 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-2.5 rounded-full border border-white/70 bg-white/70 p-2 shadow-md backdrop-blur-md sm:flex"
        role="radiogroup"
        aria-label="Aromă rapidă"
      >
        {FLAVOR_OPTIONS.map((o) => {
          const active = config.flavor === o.id
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={o.label}
              onClick={() => onChange({ flavor: o.id })}
              className={`group relative h-9 w-9 rounded-full border border-black/10 shadow-sm transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D3587] ${
                active ? 'scale-110 ring-2 ring-[#1D3587] ring-offset-2 ring-offset-white' : 'hover:scale-105'
              }`}
              style={{ background: `linear-gradient(135deg, ${o.sponge} 50%, ${o.filling} 50%)` }}
            >
              <span className="pointer-events-none absolute left-full top-1/2 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {o.label}
              </span>
            </button>
          )
        })}
      </div>

      {/* Card editorial cu descrierea aromei active */}
      <div
        key={flavor.id}
        aria-live="polite"
        className="pointer-events-none absolute bottom-16 left-4 z-10 hidden max-w-[260px] rounded-xl border border-slate-200/80 border-l-4 border-l-[#1D3587] bg-white/95 p-3.5 shadow-lg backdrop-blur-md sm:block"
        style={{ bottom: barHeight + 4 }}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D3587]">
          {flavor.label.toLocaleUpperCase('ro-RO')}
        </p>
        <p className="mt-1 text-xs leading-snug text-slate2">{flavor.description}</p>
      </div>

      {/* Controale suprapuse (jos) */}
      <div
        ref={barRef}
        className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3 sm:p-4"
      >
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-line bg-white/85 p-1.5 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => selectView('overview')}
            aria-pressed={mode === 'overview'}
            className={`${pillBase} ${mode === 'overview' ? pillOn : pillOff}`}
          >
            Vedere 3D
          </button>
          <button
            type="button"
            onClick={() => selectView('top')}
            aria-pressed={mode === 'top'}
            className={`${pillBase} ${mode === 'top' ? pillOn : pillOff}`}
          >
            Vedere de sus
          </button>
          <button type="button" onClick={() => selectView('overview')} className={`${pillBase} ${pillOff}`}>
            Resetare
          </button>

          <span className="mx-0.5 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onChange({ showCutaway: !config.showCutaway })}
            aria-pressed={config.showCutaway}
            title={config.showCutaway ? 'Secțiune activă — apasă pentru tort întreg' : 'Tort întreg — apasă pentru secțiune'}
            className={`${pillBase} flex items-center gap-1.5 ${config.showCutaway ? pillOn : pillOff}`}
          >
            <Scissors size={13} />
            Secțiune interior
          </button>
          <button
            type="button"
            onClick={replaySlice}
            aria-label="Redă din nou animația feliei"
            title="Redă din nou animația feliei"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:border-royal hover:text-royal focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
          >
            <Play size={12} fill="currentColor" className="ml-px" />
          </button>

          <span className="mx-0.5 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

          <div role="radiogroup" aria-label="Fundal" className="flex items-center rounded-full border border-line bg-white p-0.5">
            {(
              [
                ['atelier', 'Fundal: Atelier'],
                ['studio', 'Fundal: Studio'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={backdrop === id}
                onClick={() => setBackdrop(id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-royal ${
                  backdrop === id ? 'bg-royal text-white' : 'text-ink hover:text-royal'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
