import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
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
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <header className="mb-5 flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-royal text-sm font-bold text-white">
          {step}
        </span>
        <h2 className="font-serif text-xl font-semibold text-ink">
          <span className="sr-only">Pasul {step}: </span>
          {title}
        </h2>
      </header>
      <div className="space-y-6">{children}</div>
    </section>
  )
}

function Group({ label, children, note }: { label: string; children: ReactNode; note?: string }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate2">{label}</h3>
      {children}
      {note && <p className="mt-2 text-xs leading-relaxed text-slate2">{note}</p>}
    </div>
  )
}

interface PillProps {
  selected: boolean
  onClick: () => void
  label: string
  price: number
  description?: string
  disabled?: boolean
  leading?: ReactNode
  block?: boolean
  role?: 'radio' | 'checkbox'
}

function Pill({ selected, onClick, label, price, description, disabled, leading, block, role = 'radio' }: PillProps) {
  const state = disabled
    ? 'cursor-not-allowed border-line bg-white text-ink opacity-50'
    : selected
      ? 'border-royal bg-royal text-white'
      : 'border-line bg-white text-ink hover:border-royal/60'

  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-full border px-5 py-2.5 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2 ${
        block ? 'w-full' : ''
      } ${state}`}
    >
      {leading}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">{label}</span>
          <span className={`shrink-0 text-xs ${selected && !disabled ? 'text-white/80' : 'text-slate2'}`}>
            ({formatAddOn(price)})
          </span>
        </span>
        {description && (
          <span className={`mt-0.5 block text-xs leading-snug ${selected && !disabled ? 'text-white/80' : 'text-slate2'}`}>
            {description}
          </span>
        )}
      </span>
      {role === 'checkbox' && (
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
            selected ? 'border-white bg-white text-royal' : 'border-line text-transparent'
          }`}
          aria-hidden="true"
        >
          <Check size={12} strokeWidth={3} />
        </span>
      )}
    </button>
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
      {/* Pasul 1 */}
      <StepCard step={1} title="Formă, Dimensiune și Niveluri">
        <Group label="Formă">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Formă">
            {SHAPE_OPTIONS.map((o) => (
              <Pill
                key={o.id}
                label={o.label}
                price={o.price}
                selected={config.shape === o.id}
                onClick={() => onChange({ shape: o.id })}
              />
            ))}
          </div>
        </Group>

        <Group label="Dimensiune">
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Dimensiune">
            {SIZE_OPTIONS.map((o) => (
              <Pill
                key={o.id}
                block
                label={o.label}
                description={o.description}
                price={o.price}
                selected={config.size === o.id}
                onClick={() => onChange({ size: o.id })}
              />
            ))}
          </div>
        </Group>

        <Group label="Număr de niveluri" note={allowMultiTier ? undefined : MULTI_TIER_NOTE}>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Număr de niveluri">
            {TIER_OPTIONS.map((o) => {
              const locked = o.id !== 1 && !allowMultiTier
              return (
                <Pill
                  key={o.id}
                  label={o.label}
                  price={o.price}
                  disabled={locked}
                  selected={config.tiers === o.id}
                  onClick={() => onChange({ tiers: o.id })}
                />
              )
            })}
          </div>
        </Group>
      </StepCard>

      {/* Pasul 2 */}
      <StepCard step={2} title="Compoziție și Aromă">
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Aromă">
          {FLAVOR_OPTIONS.map((o) => (
            <Pill
              key={o.id}
              block
              label={o.label}
              description={o.description}
              price={o.price}
              selected={config.flavor === o.id}
              onClick={() => onChange({ flavor: o.id })}
              leading={
                <span className="flex shrink-0 overflow-hidden rounded-full border border-black/10" aria-hidden="true">
                  <span className="h-5 w-3" style={{ background: o.sponge }} />
                  <span className="h-5 w-3" style={{ background: o.filling }} />
                </span>
              }
            />
          ))}
        </div>
      </StepCard>

      {/* Pasul 3 */}
      <StepCard step={3} title="Stil Îmbrăcare și Culoare Cremă">
        <Group label="Tip decor exterior">
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Tip decor exterior">
            {FROSTING_STYLE_OPTIONS.map((o) => (
              <Pill
                key={o.id}
                block
                label={o.label}
                description={o.description}
                price={o.price}
                selected={config.frostingStyle === o.id}
                onClick={() => onChange({ frostingStyle: o.id })}
              />
            ))}
          </div>
        </Group>

        <Group label="Culoare cremă exterior" note={colorDisabled ? NAKED_COLOR_NOTE : undefined}>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Culoare cremă exterior">
            {FROSTING_COLOR_OPTIONS.map((o) => (
              <Pill
                key={o.id}
                label={o.label}
                price={o.price}
                disabled={colorDisabled}
                selected={!colorDisabled && config.frostingColor === o.id}
                onClick={() => onChange({ frostingColor: o.id })}
                leading={
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                    style={{ background: o.hex }}
                    aria-hidden="true"
                  />
                }
              />
            ))}
          </div>
        </Group>
      </StepCard>

      {/* Pasul 4 */}
      <StepCard step={4} title="Decorațiuni și Toppinguri Extra">
        <div className="flex flex-col gap-2" role="group" aria-label="Decorațiuni extra">
          {TOPPING_OPTIONS.map((o) => (
            <Pill
              key={o.id}
              block
              role="checkbox"
              label={o.label}
              description={o.description}
              price={o.price}
              selected={config.toppings.includes(o.id)}
              onClick={() => toggleTopping(o.id)}
            />
          ))}
        </div>
      </StepCard>

      {/* Bară lipicioasă de preț */}
      <div className="sticky bottom-3 z-20">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 p-4 shadow-[0_10px_30px_-10px_rgba(29,53,135,0.35)] backdrop-blur">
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
