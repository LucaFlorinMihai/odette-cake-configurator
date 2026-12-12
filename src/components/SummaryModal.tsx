import { useRef } from 'react'
import { CalendarDays, Lock, Mail, Printer, X } from 'lucide-react'
import { useModal } from '../hooks/useModal'
import {
  FLAVOR_OPTIONS,
  FROSTING_COLOR_OPTIONS,
  FROSTING_STYLE_OPTIONS,
  SHAPE_OPTIONS,
  TOPPING_OPTIONS,
  calculatePrice,
  formatKg,
  formatLei,
  formatLineValue,
  formatServings,
  getCakeSpecs,
  getEarliestDeliveryLabel,
  getSizeOption,
  type CakeConfig,
} from '../types/cake'

interface SummaryModalProps {
  open: boolean
  config: CakeConfig
  onClose: () => void
  onCheckout: () => void
}

function buildRows(config: CakeConfig): { label: string; value: string }[] {
  const shape = SHAPE_OPTIONS.find((o) => o.id === config.shape)
  const size = getSizeOption(config.size)
  const specs = getCakeSpecs(config)
  const flavor = FLAVOR_OPTIONS.find((o) => o.id === config.flavor)
  const style = FROSTING_STYLE_OPTIONS.find((o) => o.id === config.frostingStyle)
  const color = FROSTING_COLOR_OPTIONS.find((o) => o.id === config.frostingColor)
  const toppings = config.toppings
    .map((id) => TOPPING_OPTIONS.find((o) => o.id === id)?.label)
    .filter((l): l is string => Boolean(l))

  return [
    { label: 'Formă', value: shape?.label ?? '' },
    { label: 'Dimensiune', value: `${size.label} — Ø ${size.diameterCm} cm · ${formatServings(specs)} (~${formatKg(specs.weightKg)})` },
    { label: 'Niveluri', value: config.tiers === 1 ? '1 Nivel' : `${config.tiers} Niveluri` },
    { label: 'Interior (blat & cremă)', value: flavor?.label ?? '' },
    { label: 'Stil îmbrăcare', value: style?.label ?? '' },
    {
      label: 'Culoare cremă',
      value: config.frostingStyle === 'naked' ? 'Nu se aplică (Naked)' : (color?.label ?? ''),
    },
    { label: 'Decorațiuni extra', value: toppings.length ? toppings.join(', ') : 'Fără decorațiuni extra' },
  ]
}

export default function SummaryModal({ open, config, onClose, onCheckout }: SummaryModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useModal(open, onClose, closeRef)

  if (!open) return null

  const rows = buildRows(config)
  const price = calculatePrice(config)
  const delivery = getEarliestDeliveryLabel()

  const mailBody = [
    'Bună ziua,',
    '',
    'Aș dori să solicit o ofertă pentru următorul tort personalizat:',
    '',
    ...rows.map((r) => `• ${r.label}: ${r.value}`),
    `• Preț estimat: ${formatLei(price.total)}`,
    `• Disponibil cel mai devreme: ${delivery}`,
    '',
    'Mulțumesc!',
  ].join('\n')
  const mailHref = `mailto:odette.confiserie@gmail.com?subject=${encodeURIComponent(
    'Solicitare ofertă — Tort personalizat',
  )}&body=${encodeURIComponent(mailBody)}`

  return (
    <div
      id="summary-print"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-4 bg-royal px-6 py-5 text-white">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">Odette Confiserie</p>
            <h2 id="summary-title" className="mt-1 font-serif text-2xl font-semibold">
              Rezumatul tortului tău
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="rounded-full p-2 text-white transition-colors hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <p className="mb-3 flex items-center gap-2 rounded-xl bg-[#EEF2FF] px-4 py-2.5 text-sm font-medium text-royal">
            <CalendarDays size={16} aria-hidden="true" />
            Disponibil cel mai devreme: {delivery}
          </p>

          <dl className="divide-y divide-line">
            {rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[120px_1fr] gap-4 py-3 text-sm sm:grid-cols-[150px_1fr]">
                <dt className="font-semibold text-slate2">{r.label}</dt>
                <dd className="font-medium text-ink">{r.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 rounded-2xl border border-line bg-[#F4F6F9] p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate2">Bonul tău</h3>
            <ul className="divide-y divide-dashed divide-slate-300 text-sm">
              {price.lines.map((l) => (
                <li key={l.label} className="flex items-center justify-between gap-3 py-1.5 text-ink">
                  <span>{l.label}</span>
                  <span className="shrink-0 text-slate2">{formatLineValue(l)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
              <span className="text-sm font-semibold text-ink">Preț estimat</span>
              <span className="font-serif text-2xl font-bold text-royal">{formatLei(price.total)}</span>
            </div>
          </div>
        </div>

        <footer className="flex flex-col-reverse gap-3 border-t border-line bg-white px-6 py-4 sm:flex-row sm:flex-wrap sm:justify-end print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center justify-center gap-2 rounded-full border border-line bg-white px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-royal hover:text-royal focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2 print:hidden"
          >
            <Printer size={16} />
            Printează
          </button>
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-full border border-line bg-white px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-royal hover:text-royal focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
          >
            Modifică tortul
          </button>
          <a
            href={mailHref}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-royal hover:text-royal focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
          >
            <Mail size={16} />
            Cere ofertă pe e-mail
          </a>
          <button
            type="button"
            onClick={onCheckout}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-royal-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
          >
            <Lock size={16} />
            Comandă și plătește online
          </button>
        </footer>
      </div>
    </div>
  )
}
