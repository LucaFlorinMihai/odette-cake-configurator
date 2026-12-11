import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  CUT_FACING_ANGLE,
  CUT_WEDGES,
  DRIP_CAP,
  FROSTING_COLOR_OPTIONS,
  STAND_TOP,
  getCakeMetrics,
  getFlavorOption,
  type CakeConfig,
  type CakeShape,
  type CutWedge,
  type FlavorOption,
  type FrostingStyle,
  type TierDims,
} from '../types/cake'

// ---------------------------------------------------------------------------
// Utilitare: random determinist, contururi, geometrii
// ---------------------------------------------------------------------------

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Conturul 2D (în planul XY) pentru o formă. După rotateX(-π/2) devine contur în planul XZ (z = -y). */
function makeOutlineShape(shape: CakeShape, r: number): THREE.Shape {
  const s = new THREE.Shape()
  if (shape === 'round') {
    s.absarc(0, 0, r, 0, Math.PI * 2, false)
    return s
  }
  if (shape === 'square') {
    const h = r * 0.95
    const c = h * 0.16
    s.moveTo(-h + c, -h)
    s.lineTo(h - c, -h)
    s.absarc(h - c, -h + c, c, -Math.PI / 2, 0, false)
    s.lineTo(h, h - c)
    s.absarc(h - c, h - c, c, 0, Math.PI / 2, false)
    s.lineTo(-h + c, h)
    s.absarc(-h + c, h - c, c, Math.PI / 2, Math.PI, false)
    s.lineTo(-h, -h + c)
    s.absarc(-h + c, -h + c, c, Math.PI, Math.PI * 1.5, false)
    return s
  }
  // Inimă (curbă parametrică clasică), centrată și scalată la lățimea 2r
  const k = (r / 16) * 1.02
  const steps = 160
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2
    const x = 16 * Math.pow(Math.sin(t), 3)
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    const px = x * k
    const py = (y + 2.5) * k
    if (i === 0) s.moveTo(px, py)
    else s.lineTo(px, py)
  }
  s.closePath()
  return s
}

interface OutlinePoint {
  x: number
  z: number
  nx: number
  nz: number
}

/** Puncte echidistante pe conturul formei (în planul XZ) împreună cu normalele exterioare. */
function outlinePoints(shape: CakeShape, r: number, count: number): OutlinePoint[] {
  const s = makeOutlineShape(shape, r)
  const raw = s.getSpacedPoints(count).slice(0, count)
  const pts = raw.map((p) => ({ x: p.x, z: -p.y }))
  let cx = 0
  let cz = 0
  for (const p of pts) {
    cx += p.x
    cz += p.z
  }
  cx /= pts.length
  cz /= pts.length
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + pts.length) % pts.length]
    const next = pts[(i + 1) % pts.length]
    const tx = next.x - prev.x
    const tz = next.z - prev.z
    const len = Math.hypot(tx, tz) || 1
    let nx = tz / len
    let nz = -tx / len
    if (nx * (p.x - cx) + nz * (p.z - cz) < 0) {
      nx = -nx
      nz = -nz
    }
    return { x: p.x, z: p.z, nx, nz }
  })
}

function outlineLength(shape: CakeShape, r: number): number {
  return makeOutlineShape(shape, r).getLength()
}

function pointInPolygon(x: number, z: number, poly: { x: number; z: number }[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) {
      inside = !inside
    }
  }
  return inside
}

// ---------------------------------------------------------------------------
// Secțiune: contururi 2D solide (watertight) cu pana lipsă
// ---------------------------------------------------------------------------

const TAU = Math.PI * 2

interface V2 {
  x: number
  y: number
}

function wrapPi(a: number): number {
  let r = (a + Math.PI) % TAU
  if (r < 0) r += TAU
  return r - Math.PI
}

/** true dacă punctul (x, z) din spațiul local al tortului cade în pana lipsă (cu o marjă). */
function inCut(x: number, z: number, cut: CutWedge | null, margin = 0): boolean {
  if (!cut) return false
  const ang = Math.atan2(-z, x) // spațiul Shape: y = -z
  return Math.abs(wrapPi(ang - cut.center)) < cut.width / 2 + margin
}

function densePoints(shape: CakeShape, r: number, count = 288): V2[] {
  const pts = makeOutlineShape(shape, r).getSpacedPoints(count)
  pts.pop()
  return pts.map((p) => ({ x: p.x, y: p.y }))
}

/** Primul punct în care raza din origine (unghi `ang`) iese din contur. */
function rayHit(poly: V2[], ang: number): V2 {
  const dx = Math.cos(ang)
  const dy = Math.sin(ang)
  let best = Infinity
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const ex = b.x - a.x
    const ey = b.y - a.y
    const den = dx * ey - dy * ex
    if (Math.abs(den) < 1e-9) continue
    const t = (a.x * ey - a.y * ex) / den
    const u = (a.x * dy - a.y * dx) / den
    if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9 && t < best) best = t
  }
  return { x: dx * best, y: dy * best }
}

/** Punctele conturului care rămân (în afara penei), în ordine crescătoare a unghiului, începând de la muchia th2. */
function keptArc(poly: V2[], cut: CutWedge): V2[] {
  const th2 = cut.center + cut.width / 2
  const span = TAU - cut.width
  return poly
    .map((p) => {
      let rel = (Math.atan2(p.y, p.x) - th2) % TAU
      if (rel < 0) rel += TAU
      return { p, rel }
    })
    .filter((i) => i.rel > 1e-4 && i.rel < span - 1e-4)
    .sort((a, b) => a.rel - b.rel)
    .map((i) => i.p)
}

/** Contur solid cu pana lipsă: capetele penei se unesc în (0, 0) → secțiune 100% plină. */
function wedgeShape(shape: CakeShape, r: number, cut: CutWedge): THREE.Shape {
  const th1 = cut.center - cut.width / 2
  const th2 = cut.center + cut.width / 2
  const s = new THREE.Shape()
  if (shape === 'round') {
    s.moveTo(0, 0)
    s.absarc(0, 0, r, th2, th1 + TAU, false)
    s.lineTo(0, 0)
    return s
  }
  const poly = densePoints(shape, r)
  const h2 = rayHit(poly, th2)
  const h1 = rayHit(poly, th1)
  s.moveTo(0, 0)
  s.lineTo(h2.x, h2.y)
  for (const p of keptArc(poly, cut)) s.lineTo(p.x, p.y)
  s.lineTo(h1.x, h1.y)
  s.lineTo(0, 0)
  return s
}

/** Coajă de cremă în formă de „C": ocolește secțiunea, iar fețele tăiate rămân solide. */
function ringShape(shape: CakeShape, ro: number, ri: number, cut: CutWedge): THREE.Shape {
  const th1 = cut.center - cut.width / 2
  const th2 = cut.center + cut.width / 2
  const outer = densePoints(shape, ro)
  const inner = densePoints(shape, ri)
  const s = new THREE.Shape()
  const o2 = rayHit(outer, th2)
  s.moveTo(o2.x, o2.y)
  for (const p of keptArc(outer, cut)) s.lineTo(p.x, p.y)
  const o1 = rayHit(outer, th1)
  s.lineTo(o1.x, o1.y)
  const i1 = rayHit(inner, th1)
  s.lineTo(i1.x, i1.y)
  for (const p of keptArc(inner, cut).reverse()) s.lineTo(p.x, p.y)
  const i2 = rayHit(inner, th2)
  s.lineTo(i2.x, i2.y)
  s.closePath()
  return s
}

/** Geometrie de strat cu baza la y = 0 și vârful la y = height (ExtrudeGeometry, margini rotunjite). */
function createSlabGeometry(
  shape: CakeShape,
  r: number,
  height: number,
  bevel: number,
  cut: CutWedge | null,
  innerRadius: number | null,
): THREE.BufferGeometry {
  const ro = r - bevel
  let outline: THREE.Shape
  if (innerRadius !== null && cut) outline = ringShape(shape, ro, innerRadius + bevel, cut)
  else if (cut) outline = wedgeShape(shape, ro, cut)
  else outline = makeOutlineShape(shape, ro)

  const extruded = new THREE.ExtrudeGeometry(outline, {
    depth: Math.max(height - 2 * bevel, 0.001),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 96,
    steps: 1,
  })
  extruded.rotateX(-Math.PI / 2)
  extruded.translate(0, bevel, 0)
  const smooth = toCreasedNormals(extruded, Math.PI / 4)
  extruded.dispose()
  return smooth
}

// ---------------------------------------------------------------------------
// Primitive reutilizabile
// ---------------------------------------------------------------------------

interface SlabProps {
  shape: CakeShape
  radius: number
  height: number
  y?: number
  color: string
  roughness?: number
  clearcoat?: number
  bevel?: number
  /** Pana lipsă (null = strat întreg) */
  cut?: CutWedge | null
  /** Dacă e setat împreună cu `cut`, se generează o coajă în formă de „C" */
  innerRadius?: number | null
}

function Slab({
  shape,
  radius,
  height,
  y = 0,
  color,
  roughness = 0.7,
  clearcoat = 0,
  bevel = 0.015,
  cut = null,
  innerRadius = null,
}: SlabProps) {
  const geometry = useMemo(
    () => createSlabGeometry(shape, radius, height, bevel, cut, innerRadius),
    [shape, radius, height, bevel, cut, innerRadius],
  )
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} position={[0, y, 0]} castShadow receiveShadow>
      {clearcoat > 0 ? (
        <meshPhysicalMaterial color={color} roughness={roughness} clearcoat={clearcoat} clearcoatRoughness={0.12} />
      ) : (
        <meshStandardMaterial color={color} roughness={roughness} />
      )}
    </mesh>
  )
}

interface InstancedProps {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  matrices: THREE.Matrix4[]
  colors?: THREE.Color[]
}

function Instanced({ geometry, material, matrices, colors }: InstancedProps) {
  const ref = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
    if (colors) colors.forEach((c, i) => mesh.setColorAt(i, c))
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [matrices, colors])

  if (matrices.length === 0) return null
  return (
    <instancedMesh
      key={matrices.length}
      ref={ref}
      args={[geometry, material, matrices.length]}
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  )
}

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()
const _e = new THREE.Euler()
const _up = new THREE.Vector3(0, 1, 0)

function compose(px: number, py: number, pz: number, yaw: number, sx: number, sy: number, sz: number): THREE.Matrix4 {
  _p.set(px, py, pz)
  _q.setFromAxisAngle(_up, yaw)
  _s.set(sx, sy, sz)
  return _m.clone().compose(_p, _q, _s)
}

function composeEuler(
  px: number,
  py: number,
  pz: number,
  rx: number,
  ry: number,
  rz: number,
  sc = 1,
): THREE.Matrix4 {
  _p.set(px, py, pz)
  _e.set(rx, ry, rz, 'YXZ')
  _q.setFromEuler(_e)
  _s.set(sc, sc, sc)
  return _m.clone().compose(_p, _q, _s)
}

// ---------------------------------------------------------------------------
// Geometrii și materiale partajate
// ---------------------------------------------------------------------------

const ROSETTE_BASE_GEO = new THREE.SphereGeometry(0.085, 20, 14)
const ROSETTE_RING_GEO = new THREE.TorusGeometry(0.058, 0.026, 12, 24)
const ROSETTE_TIP_GEO = new THREE.SphereGeometry(0.03, 12, 10)

const DRIP_BODY_GEO = new THREE.CylinderGeometry(0.04, 0.04, 1, 14, 1)
const DRIP_BULB_GEO = new THREE.SphereGeometry(0.052, 14, 12)

const SPRINKLE_GEO = (() => {
  const g = new THREE.CapsuleGeometry(0.011, 0.05, 4, 8)
  g.rotateZ(Math.PI / 2)
  return g
})()

const CHERRY_GEO = new THREE.SphereGeometry(1, 32, 24)

const DRIP_MATERIAL = new THREE.MeshPhysicalMaterial({
  color: '#2A140B',
  roughness: 0.3,
  clearcoat: 0.6,
  clearcoatRoughness: 0.15,
  envMapIntensity: 0.35,
})
const SPRINKLE_MATERIAL = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0.1 })
const CHERRY_MATERIAL = new THREE.MeshPhysicalMaterial({
  color: '#B0101F',
  roughness: 0.18,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
})
const STEM_MATERIAL = new THREE.MeshStandardMaterial({ color: '#5B6B2E', roughness: 0.7 })
const SHARD_DARK = new THREE.MeshPhysicalMaterial({
  color: '#34190E',
  roughness: 0.35,
  clearcoat: 0.6,
  clearcoatRoughness: 0.2,
  envMapIntensity: 0.4,
})
const SHARD_MILK = new THREE.MeshPhysicalMaterial({
  color: '#8A5632',
  roughness: 0.4,
  clearcoat: 0.5,
  clearcoatRoughness: 0.25,
  envMapIntensity: 0.4,
})
const SPRINKLE_PALETTE = ['#E94B6A', '#F6C945', '#4FB3E8', '#7AC74F', '#FFFFFF', '#D4AF37', '#FF8FB1', '#D4AF37'].map(
  (c) => new THREE.Color(c),
)

// ---------------------------------------------------------------------------
// Suportul de tort din porțelan
// ---------------------------------------------------------------------------

function CakeStand({ plateRadius }: { plateRadius: number }) {
  const geometry = useMemo(() => {
    // Profil (r, y) pentru un platou cu raza 1.6; scalat pe XZ în funcție de tort
    const pts: [number, number][] = [
      [0, 0],
      [0.82, 0],
      [0.86, 0.02],
      [0.86, 0.05],
      [0.78, 0.08],
      [0.5, 0.11],
      [0.3, 0.16],
      [0.2, 0.24],
      [0.23, 0.3],
      [0.15, 0.36],
      [0.13, 0.46],
      [0.2, 0.52],
      [0.2, 0.56],
      [0.55, 0.57],
      [1.4, 0.585],
      [1.55, 0.62],
      [1.6, 0.67],
      [1.6, 0.7],
      [1.57, 0.725],
      [1.5, 0.725],
      [1.47, STAND_TOP],
      [0, STAND_TOP],
    ]
    return new THREE.LatheGeometry(
      pts.map(([x, y]) => new THREE.Vector2(x, y)),
      128,
    )
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])

  const s = plateRadius / 1.6
  return (
    <mesh geometry={geometry} scale={[s, 1, s]} castShadow receiveShadow>
      <meshPhysicalMaterial
        color="#FFFFFF"
        roughness={0.18}
        clearcoat={1}
        clearcoatRoughness={0.08}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

// ---------------------------------------------------------------------------
// Rozete de cremă (stil „Cu aveline / Texturat")
// ---------------------------------------------------------------------------

/** Marjă (radiani) față de muchiile penei lipsă în care nu se plasează decorațiuni */
const DECOR_MARGIN = 0.1

interface RosettesProps {
  shape: CakeShape
  radius: number
  y: number
  color: string
  cut: CutWedge | null
}

function Rosettes({ shape, radius, y, color, cut }: RosettesProps) {
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.5 }), [color])
  useEffect(() => () => material.dispose(), [material])

  const { bases, rings, tips } = useMemo(() => {
    const count = Math.max(10, Math.round(outlineLength(shape, radius) / 0.19))
    const pts = outlinePoints(shape, radius, count).filter((p) => !inCut(p.x, p.z, cut, DECOR_MARGIN))
    const b: THREE.Matrix4[] = []
    const r: THREE.Matrix4[] = []
    const t: THREE.Matrix4[] = []
    for (const p of pts) {
      const x = p.x + p.nx * 0.005
      const z = p.z + p.nz * 0.005
      b.push(compose(x, y + 0.05, z, 0, 1, 0.8, 1))
      r.push(composeEuler(x, y + 0.075, z, Math.PI / 2, 0, 0))
      t.push(compose(x, y + 0.115, z, 0, 1, 1.1, 1))
    }
    return { bases: b, rings: r, tips: t }
  }, [shape, radius, y, cut])

  return (
    <>
      <Instanced geometry={ROSETTE_BASE_GEO} material={material} matrices={bases} />
      <Instanced geometry={ROSETTE_RING_GEO} material={material} matrices={rings} />
      <Instanced geometry={ROSETTE_TIP_GEO} material={material} matrices={tips} />
    </>
  )
}

// ---------------------------------------------------------------------------
// Chocolate Drip
// ---------------------------------------------------------------------------

interface DripProps {
  shape: CakeShape
  radius: number
  height: number
  topY: number
  seed: number
  cut: CutWedge | null
}

function ChocolateDrip({ shape, radius, height, topY, seed, cut }: DripProps) {
  const { bodies, bulbs } = useMemo(() => {
    const rand = mulberry32(seed)
    const count = Math.max(14, Math.round(outlineLength(shape, radius) / 0.105))
    const pts = outlinePoints(shape, radius, count)
    const b: THREE.Matrix4[] = []
    const u: THREE.Matrix4[] = []
    const maxLen = height * 0.55
    for (const p of pts) {
      const len = 0.1 + Math.pow(rand(), 1.6) * (maxLen - 0.1)
      const w = 0.85 + rand() * 0.35
      if (inCut(p.x, p.z, cut, DECOR_MARGIN)) continue
      const yaw = Math.atan2(p.nx, p.nz)
      const top = topY + 0.02
      b.push(compose(p.x, top - len / 2, p.z, yaw, w, len, 0.55))
      u.push(compose(p.x, top - len, p.z, yaw, w, 1, 0.55))
    }
    return { bodies: b, bulbs: u }
  }, [shape, radius, height, topY, seed, cut])

  return (
    <>
      <Slab
        shape={shape}
        radius={radius + 0.018}
        height={DRIP_CAP}
        y={topY}
        color="#2A140B"
        roughness={0.38}
        clearcoat={0.4}
        bevel={0.016}
        cut={cut}
      />
      <Instanced geometry={DRIP_BODY_GEO} material={DRIP_MATERIAL} matrices={bodies} />
      <Instanced geometry={DRIP_BULB_GEO} material={DRIP_MATERIAL} matrices={bulbs} />
    </>
  )
}

// ---------------------------------------------------------------------------
// Toppinguri pe fața superioară
// ---------------------------------------------------------------------------

interface SprinklesProps {
  shape: CakeShape
  radius: number
  innerExclusion: number
  inset: number
  y: number
  seed: number
  cut: CutWedge | null
}

function Sprinkles({ shape, radius, innerExclusion, inset, y, seed, cut }: SprinklesProps) {
  const { matrices, colors } = useMemo(() => {
    const rand = mulberry32(seed)
    const poly = outlinePoints(shape, Math.max(radius - inset, 0.1), 90)
    const area = Math.PI * (radius * radius - innerExclusion * innerExclusion)
    const target = Math.round(Math.min(130, Math.max(24, area * 26)))
    const m: THREE.Matrix4[] = []
    const c: THREE.Color[] = []
    let guard = 0
    while (m.length < target && guard < target * 80) {
      guard++
      const x = (rand() * 2 - 1) * radius
      const z = (rand() * 2 - 1) * radius
      if (!pointInPolygon(x, z, poly)) continue
      if (Math.hypot(x, z) < innerExclusion) continue
      if (inCut(x, z, cut, DECOR_MARGIN)) continue
      m.push(composeEuler(x, y + 0.012, z, 0, rand() * Math.PI, 0))
      c.push(SPRINKLE_PALETTE[Math.floor(rand() * SPRINKLE_PALETTE.length)])
    }
    return { matrices: m, colors: c }
  }, [shape, radius, innerExclusion, inset, y, seed, cut])

  return <Instanced geometry={SPRINKLE_GEO} material={SPRINKLE_MATERIAL} matrices={matrices} colors={colors} />
}

/** Poziții simetrice (x, z) în raport cu raza nivelului superior. */
function cherryLayout(shape: CakeShape, r: number): [number, number][] {
  if (shape === 'heart') {
    return [
      [-0.42 * r, -0.22 * r],
      [0.42 * r, -0.22 * r],
      [-0.2 * r, 0.25 * r],
      [0.2 * r, 0.25 * r],
      [0, 0.56 * r],
    ]
  }
  const ringCount = r >= 0.8 ? 6 : r >= 0.6 ? 5 : 4
  const ring = r * 0.62
  const out: [number, number][] = []
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2 + Math.PI / 2
    out.push([Math.cos(a) * ring, Math.sin(a) * ring])
  }
  if (r >= 0.8) out.push([0, 0])
  return out
}

function Cherries({ shape, radius, y, cut }: { shape: CakeShape; radius: number; y: number; cut: CutWedge | null }) {
  const cherryR = Math.min(0.1, Math.max(0.06, (0.1 * radius) / 0.9))
  const positions = useMemo(
    () => cherryLayout(shape, radius).filter(([x, z]) => !(cut && (Math.hypot(x, z) < 0.05 || inCut(x, z, cut, DECOR_MARGIN + 0.1)))),
    [shape, radius, cut],
  )
  const stemGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.85, 0),
      new THREE.Vector3(0.18, 1.7, 0.05),
      new THREE.Vector3(0.55, 2.4, 0.02),
    ])
    return new THREE.TubeGeometry(curve, 14, 0.08, 6, false)
  }, [])
  useEffect(() => () => stemGeo.dispose(), [stemGeo])

  return (
    <>
      {positions.map(([x, z], i) => (
        <group key={i} position={[x, y + cherryR * 0.9, z]} rotation={[0, (i * 2.4) % (Math.PI * 2), 0]}>
          <mesh geometry={CHERRY_GEO} material={CHERRY_MATERIAL} scale={[cherryR, cherryR * 0.92, cherryR]} castShadow />
          <mesh geometry={stemGeo} material={STEM_MATERIAL} scale={[cherryR, cherryR, cherryR]} castShadow />
        </group>
      ))}
    </>
  )
}

function ChocolateShards({ radius, y, seed, cut }: { radius: number; y: number; seed: number; cut: CutWedge | null }) {
  const shards = useMemo(() => {
    const rand = mulberry32(seed)
    const scale = Math.min(1, Math.max(0.55, radius / 0.9))
    const items: { x: number; z: number; angle: number; w: number; h: number; tilt: number; spin: number; milk: boolean }[] = []
    const ringCount = radius >= 0.8 ? 5 : 4
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2
      const rho = radius * 0.2
      items.push({
        x: Math.cos(a) * rho,
        z: Math.sin(a) * rho,
        angle: a,
        w: (0.18 + rand() * 0.06) * scale,
        h: (0.34 + rand() * 0.18) * scale,
        tilt: 0.3 + rand() * 0.25,
        spin: (rand() - 0.5) * 0.5,
        milk: i % 2 === 1,
      })
    }
    items.push({ x: 0, z: 0, angle: 0.4, w: 0.2 * scale, h: 0.62 * scale, tilt: 0.08, spin: 0.2, milk: false })
    // Bucățile din apropierea penei lipsă nu se plasează (ar atârna în aer)
    return cut ? items.filter((it) => Math.hypot(it.x, it.z) > 0.05 && !inCut(it.x, it.z, cut, DECOR_MARGIN + 0.25)) : items
  }, [radius, seed, cut])

  return (
    <>
      {shards.map((s, i) => (
        <group key={i} position={[s.x, y - 0.015, s.z]} rotation={[0, -s.angle, 0]}>
          <group rotation={[s.spin, 0, -s.tilt]}>
            <mesh
              position={[0, s.h / 2, 0]}
              material={s.milk ? SHARD_MILK : SHARD_DARK}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.035, s.h, s.w]} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  )
}

// ---------------------------------------------------------------------------
// Un nivel de tort
// ---------------------------------------------------------------------------

interface TierProps {
  dims: TierDims
  shape: CakeShape
  flavor: FlavorOption
  style: FrostingStyle
  frostingHex: string
  hasDrip: boolean
  isTop: boolean
  /** Raza nivelului superior (0 dacă nu există) */
  upperRadius: number
  toppings: CakeConfig['toppings']
  /** Pana lipsă (null = tort întreg) */
  cut: CutWedge | null
}

/** Grosimea cojii de cremă de pe pereți */
const SKIN = 0.05
/** Grosimea capacului de cremă de pe fața superioară */
const CAP = 0.05
const BEVEL = 0.015

function Tier({ dims, shape, flavor, style, frostingHex, hasDrip, isTop, upperRadius, toppings, cut }: TierProps) {
  const { radius: r, height: H, y, index } = dims
  const frosted = style !== 'naked'
  const topY = H

  // Straturi interioare: 3 blaturi + 2 straturi de cremă (alternate)
  const layers = useMemo(() => {
    const total = frosted ? H - CAP * 0.5 : H
    const spongeH = 0.24 * total
    const creamH = 0.14 * total
    const out: { kind: 'sponge' | 'cream'; y: number; h: number }[] = []
    let cursor = 0
    for (let i = 0; i < 5; i++) {
      const kind = i % 2 === 0 ? 'sponge' : 'cream'
      const h = kind === 'sponge' ? spongeH : creamH
      out.push({ kind, y: cursor, h })
      cursor += h
    }
    return out
  }, [H, frosted])

  const seed = 1000 + index * 97
  const showLayers = !frosted || cut !== null
  const coreRadius = frosted ? r - SKIN : r

  return (
    <group position={[0, y, 0]}>
      {showLayers &&
        layers.map((l, i) => (
          <Slab
            key={i}
            shape={shape}
            radius={!frosted && l.kind === 'cream' ? coreRadius + 0.018 : coreRadius}
            height={l.h}
            y={l.y}
            color={l.kind === 'sponge' ? flavor.sponge : flavor.filling}
            roughness={l.kind === 'sponge' ? 0.92 : 0.45}
            bevel={BEVEL}
            cut={cut}
          />
        ))}

      {frosted && cut && (
        <>
          {/* Coajă de cremă în formă de „C" + capac: fețele tăiate rămân solide */}
          <Slab
            shape={shape}
            radius={r}
            height={H - CAP * 0.5}
            color={frostingHex}
            roughness={0.55}
            bevel={BEVEL}
            cut={cut}
            innerRadius={coreRadius}
          />
          <Slab
            shape={shape}
            radius={r - 0.003}
            height={CAP}
            y={H - CAP}
            color={frostingHex}
            roughness={0.55}
            bevel={BEVEL}
            cut={cut}
          />
        </>
      )}

      {frosted && !cut && (
        <Slab shape={shape} radius={r} height={H} color={frostingHex} roughness={0.55} bevel={0.035} />
      )}

      {style === 'textured' && (
        <>
          <Rosettes shape={shape} radius={r} y={H} color={frostingHex} cut={cut} />
          <Rosettes shape={shape} radius={r} y={0.0} color={frostingHex} cut={cut} />
        </>
      )}

      {hasDrip && <ChocolateDrip shape={shape} radius={r} height={H} topY={topY} seed={seed} cut={cut} />}

      {toppings.includes('sprinkles') && (
        <Sprinkles
          shape={shape}
          radius={r}
          innerExclusion={isTop ? 0 : upperRadius + 0.1}
          inset={style === 'textured' ? 0.26 : 0.12}
          y={topY + (hasDrip ? DRIP_CAP : 0)}
          seed={seed + 7}
          cut={cut}
        />
      )}

      {isTop && toppings.includes('cherries') && (
        <Cherries shape={shape} radius={r} y={topY + (hasDrip ? DRIP_CAP : 0)} cut={cut} />
      )}
      {isTop && toppings.includes('chocolateShards') && (
        <ChocolateShards radius={r} y={topY + (hasDrip ? DRIP_CAP : 0)} seed={seed + 13} cut={cut} />
      )}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Modelul complet
// ---------------------------------------------------------------------------

export default function CakeModel({ config }: { config: CakeConfig }) {
  const metrics = useMemo(
    () => getCakeMetrics(config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.shape, config.size, config.tiers, config.toppings],
  )
  const flavor = getFlavorOption(config.flavor)
  const frostingHex = (FROSTING_COLOR_OPTIONS.find((c) => c.id === config.frostingColor) ?? FROSTING_COLOR_OPTIONS[0]).hex
  const hasDrip = config.toppings.includes('drip')
  const cut = config.showCutaway ? CUT_WEDGES[config.shape] : null
  // Rotește tortul astfel încât felia lipsă să se deschidă spre cameră
  const yaw = cut ? -cut.center - CUT_FACING_ANGLE : 0

  return (
    <group>
      <CakeStand plateRadius={metrics.plateRadius} />
      <group position={[0, STAND_TOP, 0]} rotation={[0, yaw, 0]}>
        {metrics.tiers.map((t, i) => (
          <Tier
            key={t.index}
            dims={t}
            shape={config.shape}
            flavor={flavor}
            style={config.frostingStyle}
            frostingHex={frostingHex}
            hasDrip={hasDrip}
            isTop={i === metrics.tiers.length - 1}
            upperRadius={metrics.tiers[i + 1]?.radius ?? 0}
            toppings={config.toppings}
            cut={cut}
          />
        ))}
      </group>
    </group>
  )
}
