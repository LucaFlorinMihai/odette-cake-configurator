import type { ReactNode } from 'react'
import { Check, Info } from 'lucide-react'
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
  calculatePrice,
  formatAddOn,
  formatLei,
  multiTierAllowed,
  type CakeConfig,
  type CakeShape,
  type FrostingStyle,
  type ToppingId,
} from '../types/cake'

interface ConfiguratorPanelProps {
  config: CakeConfig
  onChange: (patch: Partial<CakeConfig>) => void
  onOpenSummary: () => void
}

// ---------------------------------------------------------------------------
// Elemente de interfață
// ---------------------------------------------------------------------------

function StepCard({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6" aria-labelledby={`pas-${step}`}>
      <header className="mb-5 flex items-center gap-3">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-royal text-sm font-bold text-white"
          aria-hidden="true"
        >
          {step}
        </span>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate2">Pasul {step}</p>
          <h2 id={`pas-${step}`} className="font-serif text-xl font-semibold leading-tight text-ink">
            {title}
          </h2>
        </div>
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

/** Placă selectabilă: bordură + inel Royal Blue și bifă când este activă. */
function Tile({ selected, onClick, disabled, role = 'radio', label, children, className = '' }: TileProps) {
  const state = disabled
    ? 'cursor-not-allowed border-line opacity-50'
    : selected
      ? 'border-royal bg-royal/[0.04] ring-2 ring-royal/25'
      : 'border-line hover:border-royal/60 hover:bg-studio/60'

  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      aria-label={label}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={onClick}
      className={`relative rounded-2xl border bg-white p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2 ${state} ${className}`}
    >
      {selected && !disabled && (
        <span
          className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-royal text-white"
          aria-hidden="true"
        >
          <Check size={12} strokeWidth={3} />
        </span>
      )}
      {children}
    </button>
  )
}

function PriceTag({ value, active }: { value: number; active?: boolean }) {
  return (
    <span className={`text-xs font-semibold ${active ? 'text-royal' : 'text-slate2'}`}>{formatAddOn(value)}</span>
  )
}

function ShapeIcon({ shape, active }: { shape: CakeShape; active: boolean }) {
  const common = {
    fill: active ? '#1D3587' : 'none',
    fillOpacity: active ? 0.12 : 0,
    stroke: active ? '#1D3587' : '#64748B',
    strokeWidth: 2.2,
    strokeLinejoin: 'round' as const,
  }
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      {shape === 'round' && <circle cx="24" cy="24" r="16" {...common} />}
      {shape === 'square' && <rect x="9" y="9" width="30" height="30" rx="6" {...common} />}
      {shape === 'heart' && (
        <path d="M24 40C10 30 6 22 6 16.5 6 11.5 10 8 14.5 8c4 0 7.5 2.2 9.500 6 2-3.800 5.5-6 9.500-6C38 8 42 11.5 42 16.500 42 22 38 30 24 40Z" {...common} />
      )}
    </svg>
  )
}

/** Două cercuri suprapuse: culoarea blatului + culoarea cremei */
function DualSwatch({ sponge, filling }: { sponge: string; filling: string }) {
  return (
    <span className="relative block h-12 w-[68px] shrink-0" aria-hidden="true">
      <span
        className="absolute left-0 top-0 h-12 w-12 rounded-full border border-black/10 shadow-sm"
        style={{ background: sponge }}
      />
      <span
        className="absolute left-5 top-0 h-12 w-12 rounded-full border-2 border-white shadow-md"
        style={{ background: filling }}
      />
    </span>
  )
}

function StyleIcon({ style, active }: { style: FrostingStyle; active: boolean }) {
  const stroke = active ? '#1D3587' : '#64748B'
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">
      <rect x="9" y="14" width="30" height="22" rx="4" fill="#F3D59B" stroke={stroke} strokeWidth="2" />
      <rect x="9" y="22" width="30" height="4.5" fill="#C83E6B" opacity="0.85" />
      {style !== 'naked' && (
        <rect x="7" y="12" width="34" height="26" rx="6" fill="#FAF7F2" stroke={stroke} strokeWidth="2" />
      )}
      {style === 'textured' && (
        <>
          {[12, 18, 24, 30, 36].map((cx) => (
            <circle key={cx} cx={cx} cy="12" r="2.6" fill="#FAF7F2" stroke={stroke} strokeWidth="1.6" />
          ))}
        </>
      )}
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Panou
// ---------------------------------------------------------------------------

export default function ConfiguratorPanel({ config, onChange, onOpenSummary }: ConfiguratorPanelProps) {
  const allowMultiTier = multiTierAllowed(config.shape)
  const colorDisabled = config.frostingStyle === 'naked'
  const price = calculatePrice(config)

  const toggleTopping = (id: ToppingId) => {
    const next = config.toppings.includes(id) ? config.toppings.filter((t) => t !== id) : [...config.toppings, id]
    onChange({ toppings: next })
  }

  return (
    <div className="flex flex-col gap-5">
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
                  className="flex flex-col items-center gap-2 text-center"
                >
                  <ShapeIcon shape={o.id} active={selected} />
                  <span className="text-sm font-semibold text-ink">{o.label}</span>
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
              return (
                <Tile key={o.id} label={o.label} selected={selected} onClick={() => onChange({ size: o.id })}>
                  <span className="block text-base font-semibold text-ink">{o.label}</span>
                  <span className={`mt-1 block text-sm font-bold ${selected ? 'text-royal' : 'text-ink'}`}>
                    Ø {o.diameterCm} cm
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-slate2">
                    {o.servings}
                    <br />({o.weight})
                  </span>
                  <span className="mt-2 block">
                    <PriceTag value={o.price} active={selected} />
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
                label={o.label}
                disabled={locked}
                selected={selected}
                onClick={() => onChange({ tiers: o.id })}
                className="flex flex-col items-center gap-1 text-center"
              >
                <span className="flex h-9 flex-col-reverse items-center justify-start gap-[2px]" aria-hidden="true">
                  {Array.from({ length: o.id }).map((_, i) => (
                    <span
                      key={i}
                      className={`block h-2.5 rounded-sm ${selected && !locked ? 'bg-royal' : 'bg-slate2/60'}`}
                      style={{ width: `${34 - i * 9}px` }}
                    />
                  ))}
                </span>
                <span className="text-sm font-semibold text-ink">{o.label}</span>
                <PriceTag value={o.price} active={selected} />
              </Tile>
            )
          })}
        </div>
        {!allowMultiTier && (
          <div
            role="status"
            className="-mt-2 flex items-start gap-2.5 rounded-xl border border-royal/20 bg-royal/[0.05] px-4 py-3 text-sm text-royal"
          >
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>{MULTI_TIER_NOTE}</p>
          </div>
        )}
      </StepCard>

      {/* Pasul 3 — Compoziție interior */}
      <StepCard step={3} title="Compoziție Interior (Blat & Cremă)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Compoziție interior">
          {FLAVOR_OPTIONS.map((o) => {
            const selected = config.flavor === o.id
            return (
              <Tile
                key={o.id}
                label={o.label}
                selected={selected}
                onClick={() => onChange({ flavor: o.id })}
                className="flex items-start gap-3 pr-10"
              >
                <DualSwatch sponge={o.sponge} filling={o.filling} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug text-ink">{o.label}</span>
                  <span className="mt-1 block text-xs leading-snug text-slate2">{o.description}</span>
                  <span className="mt-1.5 block">
                    <PriceTag value={o.price} active={selected} />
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
                  className="flex items-center gap-4 pr-10"
                >
                  <StyleIcon style={o.id} active={selected} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">{o.label}</span>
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

        <Group
          label="Culoare cremă exterior"
          note={colorDisabled ? <Hint>{NAKED_COLOR_NOTE}</Hint> : undefined}
        >
          <div
            className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-6"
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
                  className={`group flex flex-col items-center gap-1.5 rounded-xl focus:outline-none ${
                    colorDisabled ? 'cursor-not-allowed opacity-50' : ''
                  }`}
                >
                  <span
                    className={`relative block h-12 w-12 rounded-full border border-black/10 transition-all group-focus-visible:ring-2 group-focus-visible:ring-royal group-focus-visible:ring-offset-2 ${
                      selected ? 'ring-[3px] ring-royal ring-offset-2' : colorDisabled ? '' : 'group-hover:ring-2 group-hover:ring-royal/40 group-hover:ring-offset-2'
                    }`}
                    style={{ background: o.hex }}
                  >
                    {selected && (
                      <span
                        className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-royal text-white"
                        aria-hidden="true"
                      >
                        <Check size={11} strokeWidth={3.5} />
                      </span>
                    )}
                  </span>
                  <span className={`text-center text-[11px] font-medium leading-tight ${selected ? 'text-royal' : 'text-slate2'}`}>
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
            return (
              <Tile
                key={o.id}
                role="checkbox"
                label={o.label}
                selected={selected}
                onClick={() => toggleTopping(o.id)}
                className="pr-10"
              >
                <span className="block text-sm font-semibold text-ink">{o.label}</span>
                <span className="mt-1 block text-xs leading-snug text-slate2">{o.description}</span>
                <span className="mt-2 block">
                  <PriceTag value={o.price} active={selected} />
                </span>
              </Tile>
            )
          })}
        </div>
      </StepCard>

      {/* Bară lipicioasă de preț */}
      <div className="sticky bottom-3 z-20">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/85 p-4 shadow-[0_10px_30px_-10px_rgba(29,53,135,0.35)] backdrop-blur-md">
          <p className="text-base font-bold text-royal sm:text-lg" aria-live="polite">
            Preț estimat: {formatLei(price.total)}
          </p>
          <button
            type="button"
            onClick={onOpenSummary}
            className="rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-royal-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
          >
            Vezi rezumatul tortului
          </button>
        </div>
      </div>
    </div>
  )
}
