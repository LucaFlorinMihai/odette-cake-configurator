// ---------------------------------------------------------------------------
// Tipuri, opțiuni, culori și structura de prețuri pentru configuratorul de tort
// Toate prețurile sunt 0 lei (placeholder) — logica de calcul este funcțională.
// ---------------------------------------------------------------------------

export type CakeShape = 'round' | 'square' | 'heart'
export type CakeSize = 'small' | 'medium' | 'large'
export type TierCount = 1 | 2 | 3
export type FlavorId = 'vanilla' | 'chocolate' | 'redvelvet' | 'caramel' | 'pistachio'
export type FrostingStyle = 'naked' | 'smooth' | 'textured'
export type FrostingColorId = 'butter' | 'pink' | 'blue' | 'sage' | 'chocolate' | 'lavender'
export type ToppingId = 'drip' | 'sprinkles' | 'cherries' | 'chocolateShards'
/** Fundalul scenei 3D: atelier de patiserie (blat de marmură) sau studio neutru */
export type BackdropMode = 'atelier' | 'studio'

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
  /** Raza în unități 3D pentru nivelul de jos */
  radius: number
}

export interface FlavorOption extends Option<FlavorId> {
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
  { id: 'round', label: 'Rotund', price: 0 },
  { id: 'square', label: 'Pătrat', price: 0 },
  { id: 'heart', label: 'Inimă', price: 0 },
]

export const SIZE_OPTIONS: SizeOption[] = [
  {
    id: 'small',
    label: 'Mic',
    description: 'Ø 18 cm · 10–12 porții (~1.5 kg)',
    diameterCm: 18,
    servings: '10–12 porții',
    weight: '~1.5 kg',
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
    radius: 1.3,
    price: 0,
  },
]

export const TIER_OPTIONS: Option<TierCount>[] = [
  { id: 1, label: '1 Nivel', price: 0 },
  { id: 2, label: '2 Niveluri', price: 0 },
  { id: 3, label: '3 Niveluri', price: 0 },
]

export const FLAVOR_OPTIONS: FlavorOption[] = [
  {
    id: 'vanilla',
    label: 'Vanilie & Fructe de pădure',
    description: 'Blat pufos de vanilie Bourbon și inserție aromată de fructe de pădure.',
    sponge: '#F3D59B',
    filling: '#C83E6B',
    price: 0,
  },
  {
    id: 'chocolate',
    label: 'Ciocolată belgiană',
    description: 'Blat umed de cacao intensă și ganache catifelat de ciocolată neagră.',
    sponge: '#4A2C1D',
    filling: '#2B170E',
    price: 0,
  },
  {
    id: 'redvelvet',
    label: 'Red Velvet',
    description: 'Blat catifelat roșu cu note fine de cacao și cremă fină de brânză.',
    sponge: '#9E1B24',
    filling: '#FAF6F0',
    price: 0,
  },
  {
    id: 'caramel',
    label: 'Caramel sărat',
    description: 'Blat caramelizat și cremă aerată de unt cu caramel sărat artizanal.',
    sponge: '#C68642',
    filling: '#E0A96D',
    price: 0,
  },
  {
    id: 'pistachio',
    label: 'Fistic & Zmeură',
    description: 'Blat fraged cu pastă pură de fistic și cremă ușor acrișoară de zmeură.',
    sponge: '#93B874',
    filling: '#D94E73',
    price: 0,
  },
]

export const FROSTING_STYLE_OPTIONS: Option<FrostingStyle>[] = [
  {
    id: 'naked',
    label: 'Naked',
    description: 'Blaturi și straturi de cremă vizibile la exterior',
    price: 0,
  },
  {
    id: 'smooth',
    label: 'Simplu / Neted',
    description: 'Finisaj neted din cremă de unt',
    price: 0,
  },
  {
    id: 'textured',
    label: 'Cu aveline / Texturat',
    description: 'Cremă netedă + aveline 3D poșate pe margini',
    price: 0,
  },
]

export const FROSTING_COLOR_OPTIONS: ColorOption[] = [
  { id: 'butter', label: 'Alb unt', hex: '#FAF7F2', price: 0 },
  { id: 'pink', label: 'Roz pudrat', hex: '#F4C2C2', price: 0 },
  { id: 'blue', label: 'Bleu pastel', hex: '#BCD4E6', price: 0 },
  { id: 'sage', label: 'Verde salvie', hex: '#B2C9AB', price: 0 },
  { id: 'chocolate', label: 'Ciocolată', hex: '#5C3A21', price: 0 },
  { id: 'lavender', label: 'Lavandă', hex: '#D1C4E9', price: 0 },
]

export const TOPPING_OPTIONS: Option<ToppingId>[] = [
  {
    id: 'drip',
    label: 'Chocolate Drip',
    description: 'Glazură lucioasă de ciocolată neagră prelinsă pe margini',
    price: 0,
  },
  {
    id: 'sprinkles',
    label: 'Sprinkles',
    description: 'Confetti fine aurii și colorate presărate deasupra',
    price: 0,
  },
  {
    id: 'cherries',
    label: 'Cireșe confiate',
    description: 'Cireșe roșii lucioase cu codiță dispuse simetric',
    price: 0,
  },
  {
    id: 'chocolateShards',
    label: 'Bucăți / Tablete de ciocolată',
    description: 'Fragmente artizanale de ciocolată așezate vertical',
    price: 0,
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
}

export interface PriceBreakdown {
  lines: PriceLine[]
  total: number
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

/**
 * Bonul live al tortului: un rând pentru fiecare selecție activă.
 * Toate prețurile sunt 0 lei (placeholder), dar suma se calculează corect din `price`.
 */
export function calculatePrice(config: CakeConfig): PriceBreakdown {
  const shape = SHAPE_OPTIONS.find((o) => o.id === config.shape)
  const size = SIZE_OPTIONS.find((o) => o.id === config.size)
  const tiers = TIER_OPTIONS.find((o) => o.id === config.tiers)
  const flavor = FLAVOR_OPTIONS.find((o) => o.id === config.flavor)
  const style = FROSTING_STYLE_OPTIONS.find((o) => o.id === config.frostingStyle)
  const color =
    config.frostingStyle === 'naked'
      ? undefined
      : FROSTING_COLOR_OPTIONS.find((o) => o.id === config.frostingColor)

  const lines: PriceLine[] = []
  const push = (group: string, detail: string, value: number) =>
    lines.push({ group, detail, label: `${group}: ${detail}`, value })

  if (shape) push('Formă', shape.label, shape.price)
  if (size) push('Dimensiune', `${size.label} (Ø ${size.diameterCm} cm)`, size.price)
  if (tiers) push('Niveluri', tiers.label, tiers.price)
  if (flavor) push('Aromă', flavor.label, flavor.price)
  if (style) push('Decor exterior', style.label, style.price)
  if (color) push('Culoare cremă', color.label, color.price)
  for (const t of config.toppings) {
    const opt = TOPPING_OPTIONS.find((o) => o.id === t)
    if (opt) push('Topping', opt.label, opt.price)
  }

  const total = lines.reduce((sum, l) => sum + l.value, 0)
  return { lines, total }
}

export function formatLei(value: number): string {
  return `${value} lei`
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
