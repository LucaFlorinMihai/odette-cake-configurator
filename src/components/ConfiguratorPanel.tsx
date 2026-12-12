import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { CalendarDays, Candy, Check, Cherry, ChevronDown, ChevronUp, Droplets, Info, Lock, RotateCcw, Sparkles } from 'lucide-react'
import {
  FLAVOR_OPTIONS,
  FROSTING_COLOR_OPTIONS,
  FROSTING_STYLE_OPTIONS,
  MULTI_TIER_NOTE,
  NAKED_COLOR_NOTE,
  SHAPE_OPTIONS,
  SIZE_OPTIONS,
  TIER_OPTIONS,
  TOPPING_OPTIONS,
  basePriceForSize,
  calculatePrice,
  formatAddOn,
  formatKg,
  formatLei,
  formatLineValue,
  formatServings,
  getCakeSpecs,
  getEarliestDeliveryLabel,
  isDefaultConfig,
  multiTierAllowed,
  type CakeConfig,
  type CakeShape,
  type FrostingStyle,
  type ToppingId,
  type TierCount,
} from '../types/cake'

interface ConfiguratorPanelProps {
  config: CakeConfig
  onChange: (patch: Partial<CakeConfig>) => void
  onOpenSummary: () => void
  /** Readuce tortul la configurația inițială */
  onReset: () => void
}

const STEPS = [
  { step: 1, label: 'Formă' },
  { step: 2, label: 'Niveluri' },
  { step: 3, label: 'Aromă' },
  { step: 4, label: 'Decor' },
  { step: 5, label: 'Extra' },
] as const

const stepId = (step: number) => `pas-${step}`

// ---------------------------------------------------------------------------
// Elemente de interfață
// ---------------------------------------------------------------------------

/** Bară lipicioasă de navigare rapidă între pași; evidențiază pasul vizibil la derulare. */
function StepNav() {
  const [active, setActive] = useState(1)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const visible = new Set<number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const n = Number(e.target.id.replace('pas-', ''))
          if (e.isIntersecting) visible.add(n)
          else visible.delete(n)
        }
        if (visible.size > 0) setActive(Math.min(...visible))
      },
      { rootMargin: '-15% 0px -65% 0px' },
    )
    for (const s of STEPS) {
      const el = document.getElementById(stepId(s.step))
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  const jump = (step: number) => {
    setActive(step)
    document.getElementById(stepId(step))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <nav
      aria-label="Pașii configuratorului"
      className="sticky top-3 z-30 rounded-2xl border border-slate-200 bg-white/90 p-1.5 shadow-[0_4px_18px_rgba(15,23,42,0.06)] backdrop-blur-md"
    >
      <ol className="grid grid-cols-5 gap-1">
        {STEPS.map((s) => {
          const on = active === s.step
          return (
            <li key={s.step}>
              <button
                type="button"
                onClick={() => jump(s.step)}
                aria-current={on ? 'step' : undefined}
                className={`relative w-full rounded-xl px-1 py-2 text-center text-[12px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-royal ${
                  on ? 'bg-royal/[0.06] text-royal' : 'text-slate2 hover:text-royal'
                }`}
              >
                <span className="sm:hidden">{s.step}</span>
                <span className="hidden sm:inline">
                  {s.step}. {s.label}
                </span>
                <span
                  className={`absolute inset-x-3 bottom-0.5 h-[3px] rounded-full bg-royal transition-opacity ${
                    on ? 'opacity-100' : 'opacity-0'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function StepCard({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section
      id={stepId(step)}
      className="scroll-mt-20 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
      aria-labelledby={`${stepId(step)}-titlu`}
    >
      <header className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D3587]">
          Pasul {String(step).padStart(2, '0')}
        </p>
        <h2 id={`${stepId(step)}-titlu`} className="mt-1 font-serif text-xl font-semibold text-[#111827]">
          {title}
        </h2>
      </header>
      <div className="space-y-6">{children}</div>
    </section>
  )
}

function Group({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate2">{label}</h3>
      {children}
      {note}
    </div>
  )
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs leading-relaxed text-slate2">{children}</p>
}

interface TileProps {
  selected: boolean
  onClick: () => void
  disabled?: boolean
  role?: 'radio' | 'checkbox'
  label: string
  children: ReactNode
  className?: string
}

/** Placă selectabilă: bordură + inel Royal Blue, umplere fină și bifă circulară când este activă. */
function Tile({ selected, onClick, disabled, role = 'radio', label, children, className = '' }: TileProps) {
  const state = disabled
    ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-45'
    : selected
      ? 'border-[#1D3587] bg-[#1D3587]/[0.035] ring-1 ring-[#1D3587] shadow-sm'
      : 'border-slate-200 bg-white hover:border-[#1D3587]/50 hover:bg-[#F4F6F9]/70'

  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      aria-label={label}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={onClick}
      className={`relative rounded-2xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D3587] focus-visible:ring-offset-2 ${state} ${className}`}
    >
      {selected && !disabled && (
        <span
          className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#1D3587] text-white"
          aria-hidden="true"
        >
          <Check size={12} strokeWidth={3} />
        </span>
      )}
      {disabled && (
        <span className="absolute right-3 top-3 text-slate2" aria-hidden="true">
          <Lock size={14} />
        </span>
      )}
      {children}
    </button>
  )
}

interface PriceTagProps {
  /** Supliment în lei; 0 se afișează „inclus” */
  value?: number
  /** Text liber, folosit în locul sumei (ex.: „210 lei/kg”) */
  text?: string
  active?: boolean
  activeLabel?: string
}

function PriceTag({ value = 0, text, active, activeLabel }: PriceTagProps) {
  const label = active && activeLabel ? activeLabel : (text ?? (value === 0 ? 'inclus' : formatAddOn(value)))
  return <span className={`text-xs font-semibold ${active ? 'text-[#1D3587]' : 'text-slate2'}`}>{label}</span>
}

// ---------------------------------------------------------------------------
// Ilustrații SVG
// ---------------------------------------------------------------------------

function palette(active: boolean) {
  return active
    ? { stroke: '#1D3587', top: '#EEF2FF', side: '#C9D3F2' }
    : { stroke: '#64748B', top: '#FFFFFF', side: '#E2E8F0' }
}

const HEART_PATH =
  'M28 34C14 27 10 21 10 16.5C10 12.5 13 10 16.5 10C21 10 25 13 28 17C31 13 35 10 39.5 10C43 10 46 12.5 46 16.5C46 21 42 27 28 34Z'

/** Pictograme de tort în perspectivă 3D: cilindru, cub și inimă extrudată. */
function ShapeIcon({ shape, active }: { shape: CakeShape; active: boolean }) {
  const c = palette(active)
  const stroke = { stroke: c.stroke, strokeWidth: 1.8, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 56 56" className="h-14 w-14" aria-hidden="true">
      {shape === 'round' && (
        <>
          <path d="M10 24v14c0 3.9 8 7 18 7s18-3.1 18-7V24" fill={c.side} {...stroke} />
          <ellipse cx="28" cy="24" rx="18" ry="7" fill={c.top} {...stroke} />
          <path d="M14 31c4 2 9 3 14 3" fill="none" stroke={c.stroke} strokeWidth="1" strokeLinecap="round" opacity="0.35" />
        </>
      )}
      {shape === 'square' && (
        <>
          <polygon points="10,21 28,30 28,46 10,37" fill={c.side} {...stroke} />
          <polygon points="28,30 46,21 46,37 28,46" fill={c.side} fillOpacity="0.7" {...stroke} />
          <polygon points="28,12 46,21 28,30 10,21" fill={c.top} {...stroke} />
        </>
      )}
      {shape === 'heart' && (
        <>
          {[12, 10, 8, 6, 4, 2].map((dy) => (
            <path key={dy} d={HEART_PATH} transform={`translate(0 ${dy})`} fill={c.side} stroke={c.stroke} strokeWidth="0.6" />
          ))}
          <path d={HEART_PATH} transform="translate(0 12)" fill="none" {...stroke} />
          <path d={HEART_PATH} fill={c.top} {...stroke} />
        </>
      )}
    </svg>
  )
}

/** Siluetă de tort etajat: 1, 2 sau 3 niveluri. */
function TierIcon({ tiers, active, locked }: { tiers: TierCount; active: boolean; locked: boolean }) {
  const c = palette(active && !locked)
  const widths = [38, 28, 19]
  const h = 10
  const totalH = tiers * h + (tiers - 1) * 1.5
  const baseY = 50
  return (
    <svg viewBox="0 0 56 56" className="h-14 w-14" aria-hidden="true">
      <ellipse cx="28" cy="51" rx="22" ry="2.6" fill={c.side} />
      {Array.from({ length: tiers }).map((_, i) => {
        const w = widths[i]
        const y = baseY - (i + 1) * h - i * 1.5
        return (
          <g key={i}>
            <rect x={28 - w / 2} y={y} width={w} height={h} rx="2.5" fill={c.top} stroke={c.stroke} strokeWidth="1.6" />
            <path
              d={`M${28 - w / 2 + 2} ${y + 3.2}H${28 + w / 2 - 2}`}
              stroke={c.stroke}
              strokeWidth="1"
              opacity="0.35"
              strokeLinecap="round"
            />
          </g>
        )
      })}
      {tiers > 0 && (
        <circle cx="28" cy={baseY - totalH - 3} r="2.2" fill={c.stroke} opacity={active && !locked ? 1 : 0.5} />
      )}
    </svg>
  )
}

/** Secțiune transversală circulară: dungi alternante de blat și cremă. */
function CrossSection({ sponge, filling }: { sponge: string; filling: string }) {
  const id = useId()
  const stripes = [
    { y: 0, h: 14, c: sponge },
    { y: 14, h: 8, c: filling },
    { y: 22, h: 14, c: sponge },
    { y: 36, h: 8, c: filling },
    { y: 44, h: 12, c: sponge },
  ]
  return (
    <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <circle cx="28" cy="28" r="26" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        {stripes.map((s, i) => (
          <rect key={i} x="0" y={s.y} width="56" height={s.h} fill={s.c} />
        ))}
      </g>
      <circle cx="28" cy="28" r="26" fill="none" stroke="rgba(15,23,42,0.14)" strokeWidth="1.5" />
    </svg>
  )
}

function StyleIcon({ style, active }: { style: FrostingStyle; active: boolean }) {
  const c = palette(active)
  return (
    <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0" aria-hidden="true">
      <rect x="10" y="18" width="36" height="26" rx="4" fill="#F3D59B" stroke={c.stroke} strokeWidth="1.8" />
      <rect x="10" y="27" width="36" height="5" fill="#C83E6B" opacity="0.85" />
      {style === 'naked' && <rect x="10" y="38" width="36" height="4" fill="#F3D59B" opacity="0.0" />}
      {style !== 'naked' && (
        <rect x="8" y="16" width="40" height="30" rx="7" fill="#FFFFFF" stroke={c.stroke} strokeWidth="1.8" />
      )}
      {style === 'textured' &&
        [13, 20, 28, 36, 43].map((cx) => (
          <circle key={cx} cx={cx} cy="16" r="3.2" fill="#FFFFFF" stroke={c.stroke} strokeWidth="1.4" />
        ))}
      {style === 'smooth' && <path d="M14 24h28" stroke={c.stroke} strokeWidth="1" opacity="0.3" strokeLinecap="round" />}
    </svg>
  )
}

const TOPPING_ICONS: Record<ToppingId, typeof Droplets> = {
  drip: Droplets,
  sprinkles: Sparkles,
  cherries: Cherry,
  chocolateShards: Candy,
}

// ---------------------------------------------------------------------------
// Panou
// ---------------------------------------------------------------------------

export default function ConfiguratorPanel({ config, onChange, onOpenSummary, onReset }: ConfiguratorPanelProps) {
  const allowMultiTier = multiTierAllowed(config.shape)
  const colorDisabled = config.frostingStyle === 'naked'
  const price = calculatePrice(config)
  const deliveryLabel = useMemo(() => getEarliestDeliveryLabel(), [])
  const [receiptOpen, setReceiptOpen] = useState(true)
  const receiptId = useId()

  const toggleTopping = (id: ToppingId) => {
    const next = config.toppings.includes(id) ? config.toppings.filter((t) => t !== id) : [...config.toppings, id]
    onChange({ toppings: next })
  }

  return (
    <div className="flex flex-col gap-5">
      <StepNav />

      {/* Pasul 1 — Formă și Dimensiune */}
      <StepCard step={1} title="Formă și Dimensiune">
        <Group label="Formă">
          <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Formă">
            {SHAPE_OPTIONS.map((o) => {
              const selected = config.shape === o.id
              return (
                <Tile
                  key={o.id}
                  label={o.label}
                  selected={selected}
                  onClick={() => onChange({ shape: o.id })}
                  className="flex flex-col items-center gap-1.5 text-center"
                >
                  <ShapeIcon shape={o.id} active={selected} />
                  <span className="text-sm font-semibold text-[#111827]">{o.label}</span>
                  <PriceTag value={o.price} active={selected} />
                </Tile>
              )
            })}
          </div>
        </Group>

        <Group label="Dimensiune">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Dimensiune">
            {SIZE_OPTIONS.map((o) => {
              const selected = config.size === o.id
              const specs = getCakeSpecs({ ...config, size: o.id })
              return (
                <Tile key={o.id} label={o.label} selected={selected} onClick={() => onChange({ size: o.id })}>
                  <span className="block text-base font-semibold text-[#111827]">{o.label}</span>
                  <span className={`mt-1 block text-sm font-bold ${selected ? 'text-[#1D3587]' : 'text-[#111827]'}`}>
                    Ø {o.diameterCm} cm
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-slate2">
                    {formatServings(specs)}
                    <br />~{formatKg(specs.weightKg)}
                  </span>
                  <span className="mt-2 block">
                    <PriceTag text={`de la ${formatLei(basePriceForSize(config, o.id))}`} active={selected} />
                  </span>
                </Tile>
              )
            })}
          </div>
        </Group>
      </StepCard>

      {/* Pasul 2 — Număr de niveluri */}
      <StepCard step={2} title="Număr de Niveluri">
        <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Număr de niveluri">
          {TIER_OPTIONS.map((o) => {
            const locked = o.id !== 1 && !allowMultiTier
            const selected = config.tiers === o.id
            return (
              <Tile
                key={o.id}
                label={locked ? `${o.label} (indisponibil pentru această formă)` : o.label}
                disabled={locked}
                selected={selected}
                onClick={() => onChange({ tiers: o.id })}
                className="flex flex-col items-center gap-1.5 text-center"
              >
                <TierIcon tiers={o.id} active={selected} locked={locked} />
                <span className="text-sm font-semibold text-[#111827]">{o.label}</span>
                <PriceTag value={o.price} active={selected && !locked} />
              </Tile>
            )
          })}
        </div>
        {!allowMultiTier && (
          <div
            role="status"
            className="-mt-2 flex items-start gap-2.5 rounded-xl border border-[#1D3587]/20 bg-[#EEF2FF] px-4 py-3 text-sm text-[#1D3587]"
          >
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>{MULTI_TIER_NOTE}</p>
          </div>
        )}
      </StepCard>

      {/* Pasul 3 — Compoziție interior */}
      <StepCard step={3} title="Compoziție Interior (Blat & Cremă)">
        <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Compoziție interior">
          {FLAVOR_OPTIONS.map((o) => {
            const selected = config.flavor === o.id
            return (
              <Tile
                key={o.id}
                label={o.label}
                selected={selected}
                onClick={() => onChange({ flavor: o.id })}
                className="flex items-center gap-4 pr-12"
              >
                <CrossSection sponge={o.sponge} filling={o.filling} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug text-[#111827]">{o.label}</span>
                  <span className="mt-1 block text-xs leading-snug text-slate2">{o.description}</span>
                  <span className="mt-1.5 block">
                    <PriceTag text={`${o.pricePerKg} lei/kg`} active={selected} />
                  </span>
                </span>
              </Tile>
            )
          })}
        </div>
      </StepCard>

      {/* Pasul 4 — Stil îmbrăcare și culoare exterior */}
      <StepCard step={4} title="Stil Îmbrăcare și Culoare Exterior">
        <Group label="Tip decor exterior">
          <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Tip decor exterior">
            {FROSTING_STYLE_OPTIONS.map((o) => {
              const selected = config.frostingStyle === o.id
              return (
                <Tile
                  key={o.id}
                  label={o.label}
                  selected={selected}
                  onClick={() => onChange({ frostingStyle: o.id })}
                  className="flex items-center gap-4 pr-12"
                >
                  <StyleIcon style={o.id} active={selected} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#111827]">{o.label}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-slate2">{o.description}</span>
                    <span className="mt-1 block">
                      <PriceTag value={o.price} active={selected} />
                    </span>
                  </span>
                </Tile>
              )
            })}
          </div>
        </Group>

        <Group label="Culoare cremă exterior" note={colorDisabled ? <Hint>{NAKED_COLOR_NOTE}</Hint> : undefined}>
          <div
            className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6"
            role="radiogroup"
            aria-label="Culoare cremă exterior"
          >
            {FROSTING_COLOR_OPTIONS.map((o) => {
              const selected = !colorDisabled && config.frostingColor === o.id
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={o.label}
                  disabled={colorDisabled}
                  onClick={() => onChange({ frostingColor: o.id })}
                  className={`group flex flex-col items-center gap-2 rounded-xl focus:outline-none ${
                    colorDisabled ? 'cursor-not-allowed opacity-50' : ''
                  }`}
                >
                  <span
                    className={`relative block h-14 w-14 rounded-full border border-black/10 shadow-sm transition-all group-focus-visible:ring-2 group-focus-visible:ring-[#1D3587] group-focus-visible:ring-offset-2 ${
                      selected
                        ? 'ring-[3px] ring-[#1D3587] ring-offset-2'
                        : colorDisabled
                          ? ''
                          : 'group-hover:ring-2 group-hover:ring-[#1D3587]/40 group-hover:ring-offset-2'
                    }`}
                    style={{ background: o.hex }}
                  >
                    {selected && (
                      <span
                        className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#1D3587] text-white"
                        aria-hidden="true"
                      >
                        <Check size={12} strokeWidth={3.5} />
                      </span>
                    )}
                  </span>
                  <span
                    className={`text-center text-[11px] font-medium leading-tight ${selected ? 'text-[#1D3587]' : 'text-slate2'}`}
                  >
                    {o.label}
                  </span>
                </button>
              )
            })}
          </div>
        </Group>
      </StepCard>

      {/* Pasul 5 — Decorațiuni */}
      <StepCard step={5} title="Decorațiuni și Toppinguri Extra">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="Decorațiuni extra">
          {TOPPING_OPTIONS.map((o) => {
            const selected = config.toppings.includes(o.id)
            const Icon = TOPPING_ICONS[o.id]
            return (
              <Tile
                key={o.id}
                role="checkbox"
                label={o.label}
                selected={selected}
                onClick={() => toggleTopping(o.id)}
                className="pr-10"
              >
                <span
                  className={`mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl ${
                    selected ? 'bg-[#1D3587] text-white' : 'bg-[#EEF2FF] text-[#1D3587]'
                  }`}
                  aria-hidden="true"
                >
                  <Icon size={18} />
                </span>
                <span className="block text-sm font-semibold text-[#111827]">{o.label}</span>
                <span className="mt-1 block text-xs leading-snug text-slate2">{o.description}</span>
                <span className="mt-2 block">
                  <PriceTag value={o.price} active={selected} activeLabel="Selectat" />
                </span>
              </Tile>
            )
          })}
        </div>
      </StepCard>

      {/* Bon live + estimare livrare (lipicios, jos) */}
      <div className="sticky bottom-3 z-20">
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-[0_-8px_28px_rgba(15,23,42,0.07)] backdrop-blur-md">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-[#111827]" aria-live="polite">
              Preț estimat:{' '}
              <span className="font-serif text-2xl font-bold text-[#1D3587]">{formatLei(price.total)}</span>
            </p>
            <button
              type="button"
              onClick={() => setReceiptOpen((o) => !o)}
              aria-expanded={receiptOpen}
              aria-controls={receiptId}
              className="flex items-center gap-1 whitespace-nowrap pt-1.5 text-xs font-semibold text-[#1D3587] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D3587] focus-visible:ring-offset-2"
            >
              {receiptOpen ? 'Ascunde detalii' : 'Vezi detalii'}
              {receiptOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate2">
            <CalendarDays size={13} aria-hidden="true" />
            Disponibil cel mai devreme: {deliveryLabel}
          </p>

          {receiptOpen && (
            <div id={receiptId} className="mt-4">
              <h3 className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate2">Bonul tău live</h3>
              <ul className="max-h-[210px] divide-y divide-dashed divide-slate-200 overflow-y-auto pr-1">
                {price.lines.map((l, i) => (
                  <li key={`${l.group}-${i}`} className="flex items-baseline justify-between gap-3 py-1.5 text-[13px]">
                    <span className="min-w-0">
                      <span className="text-slate2">{l.group}</span>{' '}
                      <span className="font-medium text-[#111827]">{l.detail}</span>
                    </span>
                    <span className={`shrink-0 tabular-nums ${l.included ? 'text-slate2' : 'text-[#111827]'}`}>
                      {formatLineValue(l)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenSummary}
            className="mt-4 w-full rounded-full bg-[#1D3587] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#142663] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D3587] focus-visible:ring-offset-2"
          >
            Vezi rezumatul tortului
          </button>
          <button
            type="button"
            onClick={onReset}
            disabled={isDefaultConfig(config)}
            className="mx-auto mt-2 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate2 transition-colors hover:text-[#1D3587] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D3587] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-slate2"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Resetează configurația
          </button>
        </div>
      </div>
    </div>
  )
}
