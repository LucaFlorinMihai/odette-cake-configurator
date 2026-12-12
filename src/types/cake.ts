// ---------------------------------------------------------------------------
// Tipuri, opțiuni, culori și structura de prețuri pentru configuratorul de tort.
// Prețurile stau în src/data/prices.json (valori PROVIZORII, de confirmat cu Odette).
// Fișierul nu depinde de React sau Three.js, ca să poată fi folosit și pe server
// (recalcularea prețului înainte de plată).
// ---------------------------------------------------------------------------

import PRICES from '../data/prices.json'

export type CakeShape = 'round' | 'square' | 'heart'
export type CakeSize = 'small' | 'medium' | 'large'
export type TierCount = 1 | 2 | 3
export type FlavorId = 'vanilla' | 'chocolate' | 'redvelvet' | 'caramel' | 'pistachio'
export type FrostingStyle = 'naked' | 'smooth' | 'textured'
export type FrostingColorId = 'butter' | 'pink' | 'blue' | 'sage' | 'chocolate' | 'lavender'
export type ToppingId = 'drip' | 'sprinkles' | 'cherries' | 'chocolateShards'

export interface CakeConfig {
  shape: CakeShape
  size: CakeSize
  tiers: TierCount
  flavor: FlavorId
  frostingStyle: FrostingStyle
  frostingColor: FrostingColorId
  toppings: ToppingId[]
  /** true = felie lipsă (secțiune prin interior), false = tort întreg */
  showCutaway: boolean
}

export interface Option<T extends string | number> {
  id: T
  label: string
  description?: string
  price: number
}

export interface SizeOption extends Option<CakeSize> {
  diameterCm: number
  servings: string
  weight: string
  /** Greutatea unui tort cu 1 nivel, în kg (baza calculului de preț) */
  weightKg: number
  servingsMin: number
  servingsMax: number
  /** Raza în unități 3D pentru nivelul de jos */
  radius: number
}

export interface FlavorOption extends Option<FlavorId> {
  /** Prețul pe kg pentru această compoziție (lei/kg) */
  pricePerKg: number
  sponge: string
  filling: string
}

export interface ColorOption extends Option<FrostingColorId> {
  hex: string
}

// ---------------------------------------------------------------------------
// Opțiuni
// ---------------------------------------------------------------------------

export const SHAPE_OPTIONS: Option<CakeShape>[] = [
  { id: 'round', label: 'Rotund', price: PRICES.shape.round },
  { id: 'square', label: 'Pătrat', price: PRICES.shape.square },
  { id: 'heart', label: 'Inimă', price: PRICES.shape.heart },
]

export const SIZE_OPTIONS: SizeOption[] = [
  {
    id: 'small',
    label: 'Mic',
    description: 'Ø 18 cm · 10–12 porții (~1.5 kg)',
    diameterCm: 18,
    servings: '10–12 porții',
    weight: '~1.5 kg',
    weightKg: 1.5,
    servingsMin: 10,
    servingsMax: 12,
    radius: 0.9,
    price: 0,
  },
  {
    id: 'medium',
    label: 'Mediu',
    description: 'Ø 22 cm · 16–20 porții (~2.3 kg)',
    diameterCm: 22,
    servings: '16–20 porții',
    weight: '~2.3 kg',
    weightKg: 2.3,
    servingsMin: 16,
    servingsMax: 20,
    radius: 1.1,
    price: 0,
  },
  {
    id: 'large',
    label: 'Mare',
    description: 'Ø 26 cm · 25–30 porții (~3.2 kg)',
    diameterCm: 26,
    servings: '25–30 porții',
    weight: '~3.2 kg',
    weightKg: 3.2,
    servingsMin: 25,
    servingsMax: 30,
    radius: 1.3,
    price: 0,
  },
]

export const TIER_OPTIONS: Option<TierCount>[] = [
  { id: 1, label: '1 Nivel', price: PRICES.tiers['1'] },
  { id: 2, label: '2 Niveluri', price: PRICES.tiers['2'] },
  { id: 3, label: '3 Niveluri', price: PRICES.tiers['3'] },
]

export const FLAVOR_OPTIONS: FlavorOption[] = [
  {
    id: 'vanilla',
    label: 'Vanilie & Fructe de pădure',
    description: 'Blat pufos de vanilie Bourbon și inserție aromată de fructe de pădure.',
    sponge: '#F3D59B',
    filling: '#C83E6B',
    pricePerKg: PRICES.flavorPerKg.vanilla,
    price: 0,
  },
  {
    id: 'chocolate',
    label: 'Ciocolată belgiană',
    description: 'Blat umed de cacao intensă și ganache catifelat de ciocolată neagră.',
    sponge: '#4A2C1D',
    filling: '#2B170E',
    pricePerKg: PRICES.flavorPerKg.chocolate,
    price: 0,
  },
  {
    id: 'redvelvet',
    label: 'Red Velvet',
    description: 'Blat catifelat roșu cu note fine de cacao și cremă fină de brânză.',
    sponge: '#9E1B24',
    filling: '#FAF6F0',
    pricePerKg: PRICES.flavorPerKg.redvelvet,
    price: 0,
  },
  {
    id: 'caramel',
    label: 'Caramel sărat',
    description: 'Blat caramelizat și cremă aerată de unt cu caramel sărat artizanal.',
    sponge: '#C68642',
    filling: '#E0A96D',
    pricePerKg: PRICES.flavorPerKg.caramel,
    price: 0,
  },
  {
    id: 'pistachio',
    label: 'Fistic & Zmeură',
    description: 'Blat fraged cu pastă pură de fistic și cremă ușor acrișoară de zmeură.',
    sponge: '#93B874',
    filling: '#D94E73',
    pricePerKg: PRICES.flavorPerKg.pistachio,
    price: 0,
  },
]

export const FROSTING_STYLE_OPTIONS: Option<FrostingStyle>[] = [
  {
    id: 'naked',
    label: 'Naked',
    description: 'Blaturi și straturi de cremă vizibile la exterior',
    price: PRICES.frostingStyle.naked,
  },
  {
    id: 'smooth',
    label: 'Simplu / Neted',
    description: 'Finisaj neted din cremă de unt',
    price: PRICES.frostingStyle.smooth,
  },
  {
    id: 'textured',
    label: 'Cu aveline / Texturat',
    description: 'Cremă netedă + aveline 3D poșate pe margini',
    price: PRICES.frostingStyle.textured,
  },
]

export const FROSTING_COLOR_OPTIONS: ColorOption[] = [
  { id: 'butter', label: 'Alb unt', hex: '#FAF7F2', price: PRICES.frostingColor.butter },
  { id: 'pink', label: 'Roz pudrat', hex: '#F4C2C2', price: PRICES.frostingColor.pink },
  { id: 'blue', label: 'Bleu pastel', hex: '#BCD4E6', price: PRICES.frostingColor.blue },
  { id: 'sage', label: 'Verde salvie', hex: '#B2C9AB', price: PRICES.frostingColor.sage },
  { id: 'chocolate', label: 'Ciocolată', hex: '#5C3A21', price: PRICES.frostingColor.chocolate },
  { id: 'lavender', label: 'Lavandă', hex: '#D1C4E9', price: PRICES.frostingColor.lavender },
]

export const TOPPING_OPTIONS: Option<ToppingId>[] = [
  {
    id: 'drip',
    label: 'Chocolate Drip',
    description: 'Glazură lucioasă de ciocolată neagră prelinsă pe margini',
    price: PRICES.topping.drip,
  },
  {
    id: 'sprinkles',
    label: 'Sprinkles',
    description: 'Confetti fine aurii și colorate presărate deasupra',
    price: PRICES.topping.sprinkles,
  },
  {
    id: 'cherries',
    label: 'Cireșe confiate',
    description: 'Cireșe roșii lucioase cu codiță dispuse simetric',
    price: PRICES.topping.cherries,
  },
  {
    id: 'chocolateShards',
    label: 'Bucăți / Tablete de ciocolată',
    description: 'Fragmente artizanale de ciocolată așezate vertical',
    price: PRICES.topping.chocolateShards,
  },
]

// ---------------------------------------------------------------------------
// Stare inițială și reguli
// ---------------------------------------------------------------------------

export const DEFAULT_CONFIG: CakeConfig = {
  shape: 'round',
  size: 'medium',
  tiers: 1,
  flavor: 'vanilla',
  frostingStyle: 'smooth',
  frostingColor: 'butter',
  toppings: [],
  showCutaway: true,
}

export const MULTI_TIER_NOTE =
  'Torturile etajate sunt disponibile exclusiv pentru forma rotundă.'

export const NAKED_COLOR_NOTE =
  'Culoarea cremei este disponibilă doar pentru stilurile „Simplu / Neted” și „Cu aveline / Texturat”.'

/** true dacă tortul este exact configurația inițială (butonul de resetare nu are ce face). */
export function isDefaultConfig(config: CakeConfig): boolean {
  return (
    config.shape === DEFAULT_CONFIG.shape &&
    config.size === DEFAULT_CONFIG.size &&
    config.tiers === DEFAULT_CONFIG.tiers &&
    config.flavor === DEFAULT_CONFIG.flavor &&
    config.frostingStyle === DEFAULT_CONFIG.frostingStyle &&
    config.frostingColor === DEFAULT_CONFIG.frostingColor &&
    config.toppings.length === 0
  )
}

export function multiTierAllowed(shape: CakeShape): boolean {
  return shape === 'round'
}

/** Aplică regulile de validare (ex.: niveluri multiple doar pentru rotund). */
export function normalizeConfig(config: CakeConfig): CakeConfig {
  if (!multiTierAllowed(config.shape) && config.tiers !== 1) {
    return { ...config, tiers: 1 }
  }
  return config
}

// ---------------------------------------------------------------------------
// Prețuri
// ---------------------------------------------------------------------------

export interface PriceLine {
  /** Categoria rândului (ex.: „Formă”, „Aromă”) */
  group: string
  /** Opțiunea aleasă (ex.: „Rotund”) */
  detail: string
  /** Etichetă completă, ex.: „Formă: Rotund” */
  label: string
  value: number
  /** true = fără cost separat (inclus în preț) */
  included: boolean
}

export interface PriceBreakdown {
  lines: PriceLine[]
  total: number
  /** Greutatea estimată a tortului, în kg */
  weightKg: number
}

export function getSizeOption(id: CakeSize): SizeOption {
  return SIZE_OPTIONS.find((o) => o.id === id) ?? SIZE_OPTIONS[1]
}

export function getFlavorOption(id: FlavorId): FlavorOption {
  return FLAVOR_OPTIONS.find((o) => o.id === id) ?? FLAVOR_OPTIONS[0]
}

export function getFrostingColorOption(id: FrostingColorId): ColorOption {
  return FROSTING_COLOR_OPTIONS.find((o) => o.id === id) ?? FROSTING_COLOR_OPTIONS[0]
}

// ---------------------------------------------------------------------------
// Greutate și porții (cresc cu numărul de niveluri)
// ---------------------------------------------------------------------------

/**
 * Greutatea fiecărui nivel, relativ la nivelul de jos: aria (raza²) × înălțimea.
 * Ex.: nivelul 2 are raza 0.76 și înălțimea 0.9 → 0.76² × 0.9 ≈ 0.52 din nivelul de jos.
 */
export function tierWeightFactor(index: number): number {
  const scale = TIER_RADIUS_SCALES[index] ?? 0
  return scale * scale * Math.pow(TIER_HEIGHT_FACTOR, index)
}

export interface CakeSpecs {
  /** Greutatea estimată, rotunjită la 0.1 kg */
  weightKg: number
  servingsMin: number
  servingsMax: number
}

const round1 = (n: number) => Math.round(n * 10) / 10

export function getCakeSpecs(config: CakeConfig): CakeSpecs {
  const size = getSizeOption(config.size)
  let factor = 0
  for (let i = 0; i < config.tiers; i++) factor += tierWeightFactor(i)
  return {
    weightKg: round1(size.weightKg * factor),
    servingsMin: Math.round(size.servingsMin * factor),
    servingsMax: Math.round(size.servingsMax * factor),
  }
}

export function formatKg(kg: number): string {
  return `${kg.toLocaleString('ro-RO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`
}

export function formatServings(specs: CakeSpecs): string {
  return `${specs.servingsMin}–${specs.servingsMax} porții`
}

// ---------------------------------------------------------------------------
// Calculul prețului
// ---------------------------------------------------------------------------

/**
 * Bonul live al tortului.
 *
 * Formula: greutate (kg) × preț/kg al aromei + suplimente fixe
 * (formă, niveluri, decor exterior, culoare, toppinguri).
 * Rândurile fără cost propriu (ex.: dimensiunea, inclusă în greutate) au `included: true`.
 *
 * Aceeași funcție trebuie rulată și pe server înainte de plată:
 * prețul trimis de browser nu este de încredere.
 */
export function calculatePrice(config: CakeConfig): PriceBreakdown {
  const shape = SHAPE_OPTIONS.find((o) => o.id === config.shape)
  const size = getSizeOption(config.size)
  const tiers = TIER_OPTIONS.find((o) => o.id === config.tiers)
  const flavor = getFlavorOption(config.flavor)
  const style = FROSTING_STYLE_OPTIONS.find((o) => o.id === config.frostingStyle)
  const color =
    config.frostingStyle === 'naked'
      ? undefined
      : FROSTING_COLOR_OPTIONS.find((o) => o.id === config.frostingColor)
  const specs = getCakeSpecs(config)

  const lines: PriceLine[] = []
  const push = (group: string, detail: string, value: number, included = false) =>
    lines.push({ group, detail, label: `${group}: ${detail}`, value, included })

  push(
    'Aromă',
    `${flavor.label} · ${formatKg(specs.weightKg)} × ${flavor.pricePerKg} lei/kg`,
    Math.round(specs.weightKg * flavor.pricePerKg),
  )
  push('Dimensiune', `${size.label} (Ø ${size.diameterCm} cm)`, 0, true)
  if (shape) push('Formă', shape.label, shape.price, shape.price === 0)
  if (tiers) push('Niveluri', tiers.label, tiers.price, tiers.price === 0)
  if (style) push('Decor exterior', style.label, style.price, style.price === 0)
  if (color) push('Culoare cremă', color.label, color.price, color.price === 0)
  for (const t of config.toppings) {
    const opt = TOPPING_OPTIONS.find((o) => o.id === t)
    if (opt) push('Topping', opt.label, opt.price)
  }

  const total = lines.reduce((sum, l) => sum + l.value, 0)
  return { lines, total, weightKg: specs.weightKg }
}

/** Prețul de bază (doar greutate × preț/kg) pentru o dimensiune, cu restul configurației neschimbat. */
export function basePriceForSize(config: CakeConfig, size: CakeSize): number {
  const specs = getCakeSpecs({ ...config, size })
  return Math.round(specs.weightKg * getFlavorOption(config.flavor).pricePerKg)
}

export function formatLei(value: number): string {
  return `${value.toLocaleString('ro-RO')} lei`
}

/** Text pentru un rând de bon: „inclus” sau suma. */
export function formatLineValue(line: PriceLine): string {
  return line.included ? 'inclus' : formatLei(line.value)
}

// ---------------------------------------------------------------------------
// Validarea unei configurații venite din exterior (ex.: corpul unei cereri pe server)
// ---------------------------------------------------------------------------

const ids = <T extends string | number>(opts: { id: T }[]) => new Set<T | unknown>(opts.map((o) => o.id))
const SHAPE_IDS = ids(SHAPE_OPTIONS)
const SIZE_IDS = ids(SIZE_OPTIONS)
const TIER_IDS = ids(TIER_OPTIONS)
const FLAVOR_IDS = ids(FLAVOR_OPTIONS)
const STYLE_IDS = ids(FROSTING_STYLE_OPTIONS)
const COLOR_IDS = ids(FROSTING_COLOR_OPTIONS)
const TOPPING_IDS = ids(TOPPING_OPTIONS)

/**
 * Transformă un obiect necunoscut într-un CakeConfig valid, sau întoarce null.
 * Toppingurile duplicate sunt eliminate; regulile din normalizeConfig se aplică.
 */
export function parseCakeConfig(input: unknown): CakeConfig | null {
  if (typeof input !== 'object' || input === null) return null
  const c = input as Record<string, unknown>
  if (
    !SHAPE_IDS.has(c.shape) ||
    !SIZE_IDS.has(c.size) ||
    !TIER_IDS.has(c.tiers) ||
    !FLAVOR_IDS.has(c.flavor) ||
    !STYLE_IDS.has(c.frostingStyle) ||
    !COLOR_IDS.has(c.frostingColor) ||
    !Array.isArray(c.toppings) ||
    !c.toppings.every((t) => TOPPING_IDS.has(t))
  ) {
    return null
  }
  return normalizeConfig({
    shape: c.shape as CakeShape,
    size: c.size as CakeSize,
    tiers: c.tiers as TierCount,
    flavor: c.flavor as FlavorId,
    frostingStyle: c.frostingStyle as FrostingStyle,
    frostingColor: c.frostingColor as FrostingColorId,
    toppings: [...new Set(c.toppings as ToppingId[])],
    showCutaway: c.showCutaway !== false,
  })
}

export function formatAddOn(value: number): string {
  return `+${value} lei`
}

// ---------------------------------------------------------------------------
// Estimare livrare: cea mai devreme dată disponibilă = azi + 2 zile
// ---------------------------------------------------------------------------

export const EARLIEST_DELIVERY_DAYS = 2

export function getEarliestDeliveryDate(from: Date = new Date()): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  d.setDate(d.getDate() + EARLIEST_DELIVERY_DAYS)
  return d
}

/** Ex.: „14 dec. 2026” */
export function formatRoDate(date: Date): string {
  return date.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function getEarliestDeliveryLabel(from: Date = new Date()): string {
  return formatRoDate(getEarliestDeliveryDate(from))
}

// ---------------------------------------------------------------------------
// Dimensiuni 3D (folosite de CakeModel și CakeCanvas)
// ---------------------------------------------------------------------------

/** Înălțimea platoului suportului de tort (unități 3D) */
export const STAND_TOP = 0.705
/** Raza fiecărui nivel, ca proporție din raza nivelului de jos (1.0 / 0.76 / 0.55) */
export const TIER_RADIUS_SCALES = [1, 0.76, 0.55] as const
/** Fiecare nivel superior este cu 10% mai scund decât cel de dedesubt */
export const TIER_HEIGHT_FACTOR = 0.9
/** Grosimea stratului de ciocolată (drip) de pe fața superioară a unui nivel */
export const DRIP_CAP = 0.05

export interface TierDims {
  index: number
  radius: number
  height: number
  /** Poziția bazei nivelului, relativ la platoul suportului */
  y: number
}

export interface CakeMetrics {
  tiers: TierDims[]
  /** Înălțimea totală a tortului deasupra platoului */
  cakeHeight: number
  baseRadius: number
  plateRadius: number
}

export function getCakeMetrics(config: CakeConfig): CakeMetrics {
  const baseRadius = getSizeOption(config.size).radius
  const hasDrip = config.toppings.includes('drip')
  const tiers: TierDims[] = []
  let y = 0
  for (let i = 0; i < config.tiers; i++) {
    const radius = baseRadius * TIER_RADIUS_SCALES[i]
    const height = Math.pow(TIER_HEIGHT_FACTOR, i)
    tiers.push({ index: i, radius, height, y })
    y += height + (hasDrip ? DRIP_CAP : 0)
  }
  return { tiers, cakeHeight: y, baseRadius, plateRadius: baseRadius + 0.5 }
}

// ---------------------------------------------------------------------------
// Secțiune (felia decupată) — definită în spațiul 2D al formei (planul XY al Shape-ului)
// ---------------------------------------------------------------------------

export interface CutWedge {
  /** Unghiul central al penei (radiani, în spațiul Shape). -π/2 = spre +Z, adică spre cameră */
  center: number
  /** Deschiderea penei (radiani) */
  width: number
}

const deg = (d: number) => (d * Math.PI) / 180

/** Pană frontală de ~58°, centrată spre camera principală (+Z), pentru toate formele. */
export const CUT_WEDGE_WIDTH = deg(58)

export const CUT_WEDGES: Record<CakeShape, CutWedge> = {
  round: { center: -Math.PI / 2, width: CUT_WEDGE_WIDTH },
  square: { center: -Math.PI / 2, width: CUT_WEDGE_WIDTH },
  heart: { center: -Math.PI / 2, width: CUT_WEDGE_WIDTH },
}

// ---------------------------------------------------------------------------
// Animația feliei (CakeModel)
// ---------------------------------------------------------------------------

/** Pauza înainte de prima redare a animației, la încărcarea paginii */
export const SLICE_INTRO_DELAY_MS = 350
/** Durata unei deplasări complete (ieșire sau intrare) */
export const SLICE_DURATION_S = 1.6
/** Distanța pe bisectoare, în unități 3D */
export const SLICE_SLIDE_DISTANCE = 1.35
/** Ridicarea feliei pe axa Y */
export const SLICE_LIFT = 0.12
/** Înclinarea feliei (radiani, ~6°) */
export const SLICE_TILT = deg(6)
/** Numărul de firimituri împrăștiate pe farfurie */
export const CRUMB_COUNT = 32
