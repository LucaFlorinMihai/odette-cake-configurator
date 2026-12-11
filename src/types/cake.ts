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

export interface CakeConfig {
  shape: CakeShape
  size: CakeSize
  tiers: TierCount
  flavor: FlavorId
  frostingStyle: FrostingStyle
  frostingColor: FrostingColorId
  toppings: ToppingId[]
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
    description: 'Pandișpan auriu de vanilie, cremă de fructe de pădure',
    sponge: '#E8C675',
    filling: '#B0446E',
    price: 0,
  },
  {
    id: 'chocolate',
    label: 'Ciocolată belgiană',
    description: 'Blat de cacao intens, ganache bogat de ciocolată',
    sponge: '#4A2A1A',
    filling: '#2B170E',
    price: 0,
  },
  {
    id: 'redvelvet',
    label: 'Red Velvet',
    description: 'Blat roșu închis, cremă de brânză albă',
    sponge: '#A3141E',
    filling: '#FBF6EE',
    price: 0,
  },
  {
    id: 'caramel',
    label: 'Caramel sărat',
    description: 'Blat și cremă în nuanțe de caramel',
    sponge: '#C98A44',
    filling: '#A8631F',
    price: 0,
  },
  {
    id: 'pistachio',
    label: 'Fistic & Zmeură',
    description: 'Blat verde de fistic, cremă de zmeură',
    sponge: '#A9C27A',
    filling: '#D9456B',
    price: 0,
  },
]

export const FROSTING_STYLE_OPTIONS: Option<FrostingStyle>[] = [
  {
    id: 'naked',
    label: 'Naked',
    description: 'Blaturi la vedere, cu straturi de cremă între ele',
    price: 0,
  },
  {
    id: 'smooth',
    label: 'Simplu / Neted',
    description: 'Acoperit complet cu cremă de unt netedă',
    price: 0,
  },
  {
    id: 'textured',
    label: 'Cu aveline / Texturat',
    description: 'Cremă netedă + rozete de cremă la marginile de sus și de jos',
    price: 0,
  },
]

export const FROSTING_COLOR_OPTIONS: ColorOption[] = [
  { id: 'butter', label: 'Alb unt', hex: '#FBF3DE', price: 0 },
  { id: 'pink', label: 'Roz pudrat', hex: '#F3C4CF', price: 0 },
  { id: 'blue', label: 'Bleu pastel', hex: '#BFD9EE', price: 0 },
  { id: 'sage', label: 'Verde salvie', hex: '#B5C7A8', price: 0 },
  { id: 'chocolate', label: 'Ciocolată', hex: '#5A3825', price: 0 },
  { id: 'lavender', label: 'Lavandă', hex: '#CDBFE6', price: 0 },
]

export const TOPPING_OPTIONS: Option<ToppingId>[] = [
  {
    id: 'drip',
    label: 'Chocolate Drip',
    description: 'Ciocolată lucioasă care curge peste marginea fiecărui nivel',
    price: 0,
  },
  {
    id: 'sprinkles',
    label: 'Sprinkles',
    description: 'Mărgele de zahăr colorate și aurii presărate deasupra',
    price: 0,
  },
  {
    id: 'cherries',
    label: 'Cireșe confiate',
    description: 'Cireșe lucioase cu codiță, aranjate simetric',
    price: 0,
  },
  {
    id: 'chocolateShards',
    label: 'Bucăți / Tablete de ciocolată',
    description: 'Așchii de ciocolată neagră și cu lapte, așezate vertical',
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
  frostingStyle: 'naked',
  frostingColor: 'butter',
  toppings: [],
}

export const MULTI_TIER_NOTE =
  'Torturile pe mai multe niveluri sunt disponibile exclusiv pentru forma rotundă.'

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
  if (shape) lines.push({ label: `Formă: ${shape.label}`, value: shape.price })
  if (size) lines.push({ label: `Dimensiune: ${size.label}`, value: size.price })
  if (tiers) lines.push({ label: `Niveluri: ${tiers.label}`, value: tiers.price })
  if (flavor) lines.push({ label: `Aromă: ${flavor.label}`, value: flavor.price })
  if (style) lines.push({ label: `Stil: ${style.label}`, value: style.price })
  if (color) lines.push({ label: `Culoare cremă: ${color.label}`, value: color.price })
  for (const t of config.toppings) {
    const opt = TOPPING_OPTIONS.find((o) => o.id === t)
    if (opt) lines.push({ label: opt.label, value: opt.price })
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
// Dimensiuni 3D (folosite de CakeModel și CakeCanvas)
// ---------------------------------------------------------------------------

/** Înălțimea platoului suportului de tort (unități 3D) */
export const STAND_TOP = 0.705
/** Fiecare nivel superior are raza egală cu 72% din cea a nivelului de dedesubt */
export const TIER_RADIUS_FACTOR = 0.72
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
    const radius = baseRadius * Math.pow(TIER_RADIUS_FACTOR, i)
    const height = Math.pow(TIER_HEIGHT_FACTOR, i)
    tiers.push({ index: i, radius, height, y })
    y += height + (hasDrip ? DRIP_CAP : 0)
  }
  return { tiers, cakeHeight: y, baseRadius, plateRadius: baseRadius + 0.5 }
}
