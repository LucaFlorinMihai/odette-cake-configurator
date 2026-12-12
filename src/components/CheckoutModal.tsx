import { useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, CreditCard, Loader2, Lock, X } from 'lucide-react'
import { useModal } from '../hooks/useModal'
import { DEMO_MODE, OrderValidationError, createOrder, type PaymentReturn } from '../lib/api'
import {
  FULFILLMENT_OPTIONS,
  INSCRIPTION_MAX,
  NOTES_MAX,
  earliestOrderDate,
  quoteOrder,
  validateOrder,
  type Fulfillment,
  type OrderErrors,
  type OrderRequest,
} from '../lib/order'
import { formatLei, formatRoDate, type CakeConfig } from '../types/cake'

interface CheckoutModalProps {
  open: boolean
  config: CakeConfig
  onClose: () => void
  /** Rezultatul plății, când clientul revine de la Netopia */
  paymentReturn?: PaymentReturn | null
}

type Step = 'form' | 'payment' | 'success' | 'failed'

interface FormState {
  name: string
  phone: string
  email: string
  fulfillment: Fulfillment
  address: string
  date: string
  inscription: string
  notes: string
  acceptTerms: boolean
}

const EMPTY_FORM: FormState = {
  name: '',
  phone: '',
  email: '',
  fulfillment: 'pickup',
  address: '',
  date: '',
  inscription: '',
  notes: '',
  acceptTerms: false,
}

const SITE = 'https://www.odette-confiserie.ro'

const inputClass = (hasError: boolean) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-royal/30 ${
    hasError ? 'border-crimson focus:border-crimson' : 'border-line focus:border-royal'
  }`

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-crimson">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate2">{hint}</p>
      ) : null}
    </div>
  )
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export default function CheckoutModal({ open, config, onClose, paymentReturn = null }: CheckoutModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const uid = useId()
  const fid = (name: string) => `${uid}-${name}`

  const [step, setStep] = useState<Step>(paymentReturn ? (paymentReturn.status === 'success' ? 'success' : 'failed') : 'form')
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<OrderErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [orderId, setOrderId] = useState<string | null>(paymentReturn?.orderId ?? null)
  const [placedOrder, setPlacedOrder] = useState<OrderRequest | null>(null)

  useModal(open, onClose, closeRef)

  const minDate = useMemo(() => earliestOrderDate(), [])
  const quote = quoteOrder({ config, fulfillment: form.fulfillment })
  const needsAddress = form.fulfillment !== 'pickup'

  if (!open) return null

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key as keyof OrderErrors]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const toRequest = () => ({
    config,
    customer: { name: form.name, phone: form.phone, email: form.email },
    fulfillment: form.fulfillment,
    address: form.address,
    date: form.date,
    inscription: form.inscription,
    notes: form.notes,
    acceptTerms: form.acceptTerms,
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setServerError(null)
    const result = validateOrder(toRequest())
    if (!result.ok) {
      setErrors(result.errors)
      const first = Object.keys(result.errors)[0]
      document.getElementById(fid(first))?.focus()
      return
    }
    setSubmitting(true)
    try {
      const created = await createOrder(result.order)
      setOrderId(created.orderId)
      setPlacedOrder(result.order)
      if (created.paymentUrl) {
        window.location.assign(created.paymentUrl)
        return
      }
      setStep('payment')
    } catch (err) {
      if (err instanceof OrderValidationError) setErrors(err.errors)
      else setServerError('Nu am putut trimite comanda. Verifică conexiunea și încearcă din nou.')
    } finally {
      setSubmitting(false)
    }
  }

  const title =
    step === 'form'
      ? 'Finalizează comanda'
      : step === 'payment'
        ? 'Plată online'
        : step === 'success'
          ? 'Comandă confirmată'
          : 'Plata nu a reușit'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-4 bg-royal px-6 py-5 text-white">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">Odette Confiserie</p>
            <h2 id={`${uid}-title`} className="mt-1 font-serif text-2xl font-semibold">
              {title}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Închide"
            className="rounded-full p-2 text-white transition-colors hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </header>

        {step === 'form' && (
          <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <Field id={fid('name')} label="Nume și prenume" error={errors.name}>
                <input
                  id={fid('name')}
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? `${fid('name')}-error` : undefined}
                  className={inputClass(!!errors.name)}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field id={fid('phone')} label="Telefon" error={errors.phone}>
                  <input
                    id={fid('phone')}
                    type="tel"
                    autoComplete="tel"
                    placeholder="07xx xxx xxx"
                    value={form.phone}
                    onChange={(e) => set('phone', e.target.value)}
                    aria-invalid={!!errors.phone}
                    aria-describedby={errors.phone ? `${fid('phone')}-error` : undefined}
                    className={inputClass(!!errors.phone)}
                  />
                </Field>
                <Field id={fid('email')} label="E-mail" error={errors.email}>
                  <input
                    id={fid('email')}
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => set('email', e.target.value)}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? `${fid('email')}-error` : undefined}
                    className={inputClass(!!errors.email)}
                  />
                </Field>
              </div>

              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold text-ink">Ridicare sau livrare</legend>
                <div className="grid gap-2">
                  {FULFILLMENT_OPTIONS.map((o) => {
                    const selected = form.fulfillment === o.id
                    return (
                      <label
                        key={o.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                          selected ? 'border-royal bg-[#EEF2FF]' : 'border-line hover:border-royal/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={fid('fulfillment')}
                          checked={selected}
                          onChange={() => set('fulfillment', o.id)}
                          className="mt-0.5 accent-royal"
                        />
                        <span>
                          <span className="block font-semibold text-ink">{o.label}</span>
                          <span className="block text-xs text-slate2">{o.description}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              {needsAddress && (
                <Field id={fid('address')} label="Adresa de livrare" error={errors.address}>
                  <input
                    id={fid('address')}
                    autoComplete="street-address"
                    value={form.address}
                    onChange={(e) => set('address', e.target.value)}
                    aria-invalid={!!errors.address}
                    aria-describedby={errors.address ? `${fid('address')}-error` : undefined}
                    className={inputClass(!!errors.address)}
                  />
                </Field>
              )}

              <Field
                id={fid('date')}
                label={needsAddress ? 'Data livrării' : 'Data ridicării'}
                error={errors.date}
                hint={`Cel mai devreme: ${formatRoDate(parseIsoDate(minDate))}`}
              >
                <input
                  id={fid('date')}
                  type="date"
                  min={minDate}
                  value={form.date}
                  onChange={(e) => set('date', e.target.value)}
                  aria-invalid={!!errors.date}
                  aria-describedby={errors.date ? `${fid('date')}-error` : undefined}
                  className={inputClass(!!errors.date)}
                />
              </Field>

              <Field
                id={fid('inscription')}
                label="Mesaj pe tort (opțional)"
                error={errors.inscription}
                hint={`${form.inscription.length}/${INSCRIPTION_MAX} caractere`}
              >
                <input
                  id={fid('inscription')}
                  maxLength={INSCRIPTION_MAX}
                  placeholder="ex.: La mulți ani, Maria!"
                  value={form.inscription}
                  onChange={(e) => set('inscription', e.target.value)}
                  className={inputClass(!!errors.inscription)}
                />
              </Field>

              <Field id={fid('notes')} label="Observații (opțional)" error={errors.notes}>
                <textarea
                  id={fid('notes')}
                  rows={3}
                  maxLength={NOTES_MAX}
                  placeholder="Alergii, ora dorită, alte detalii"
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  className={`${inputClass(!!errors.notes)} resize-none`}
                />
              </Field>

              <div>
                <label className="flex items-start gap-2.5 text-sm text-ink">
                  <input
                    id={fid('acceptTerms')}
                    type="checkbox"
                    checked={form.acceptTerms}
                    onChange={(e) => set('acceptTerms', e.target.checked)}
                    aria-invalid={!!errors.acceptTerms}
                    className="mt-0.5 h-4 w-4 accent-royal"
                  />
                  <span>
                    Am citit și accept{' '}
                    <a href={`${SITE}/terms-and-conditions`} target="_blank" rel="noreferrer" className="font-semibold text-royal underline">
                      termenii și condițiile
                    </a>{' '}
                    și{' '}
                    <a href={`${SITE}/privacy-policy`} target="_blank" rel="noreferrer" className="font-semibold text-royal underline">
                      politica de confidențialitate
                    </a>
                    .
                  </span>
                </label>
                {errors.acceptTerms && <p className="mt-1 text-xs font-medium text-crimson">{errors.acceptTerms}</p>}
              </div>

              {errors.config && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-crimson">
                  {errors.config}
                </p>
              )}
              {serverError && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-crimson">
                  {serverError}
                </p>
              )}

              <div className="rounded-2xl border border-line bg-[#F4F6F9] p-4 text-sm">
                <div className="flex justify-between py-1 text-ink">
                  <span>Tort</span>
                  <span className="tabular-nums">{formatLei(quote.cake.total)}</span>
                </div>
                <div className="flex justify-between py-1 text-ink">
                  <span>{form.fulfillment === 'pickup' ? 'Ridicare' : 'Livrare'}</span>
                  <span className="tabular-nums">{quote.delivery === 0 ? 'gratuit' : formatLei(quote.delivery)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                  <span className="font-semibold text-ink">Total de plată</span>
                  <span className="font-serif text-2xl font-bold text-royal" aria-live="polite">
                    {formatLei(quote.total)}
                  </span>
                </div>
              </div>
            </div>

            <footer className="flex flex-col gap-2 border-t border-line bg-white px-6 py-4">
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center justify-center gap-2 rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-royal-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2 disabled:opacity-70"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
                {submitting ? 'Se trimite comanda…' : `Continuă spre plată · ${formatLei(quote.total)}`}
              </button>
              <p className="text-center text-[11px] text-slate2">Plata se face securizat prin Netopia Payments.</p>
            </footer>
          </form>
        )}

        {step === 'payment' && (
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
            {DEMO_MODE && (
              <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
                Mod demonstrativ: integrarea Netopia nu este încă activă. Nu se face nicio plată reală.
              </p>
            )}
            <div className="rounded-2xl border border-line p-5 text-center">
              <CreditCard size={32} className="mx-auto text-royal" aria-hidden="true" />
              <p className="mt-3 text-sm text-slate2">Comanda {orderId}</p>
              <p className="mt-1 font-serif text-3xl font-bold text-royal">{formatLei(quote.total)}</p>
              <p className="mt-2 text-xs text-slate2">Aici clientul va fi redirecționat la pagina de plată Netopia.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setStep('success')}
                className="rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white hover:bg-royal-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
              >
                Simulează plată reușită
              </button>
              <button
                type="button"
                onClick={() => setStep('failed')}
                className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink hover:border-crimson hover:text-crimson focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
              >
                Simulează plată eșuată
              </button>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="flex-1 overflow-y-auto px-6 py-8 text-center">
            <CheckCircle2 size={48} className="mx-auto text-emerald-600" aria-hidden="true" />
            <p className="mt-4 font-serif text-xl font-semibold text-ink">Mulțumim! Comanda a fost plătită.</p>
            {orderId && <p className="mt-1 text-sm text-slate2">Număr comandă: {orderId}</p>}
            {placedOrder && (
              <p className="mx-auto mt-4 max-w-sm text-sm text-slate2">
                Confirmarea va fi trimisă la <span className="font-semibold text-ink">{placedOrder.customer.email}</span>.
                Tortul va fi gata pe {formatRoDate(parseIsoDate(placedOrder.date))}.
                {DEMO_MODE && ' (Mod demonstrativ: nu se trimite niciun e-mail.)'}
              </p>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-full bg-royal px-8 py-3 text-sm font-semibold text-white hover:bg-royal-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
            >
              Închide
            </button>
          </div>
        )}

        {step === 'failed' && (
          <div className="flex-1 overflow-y-auto px-6 py-8 text-center">
            <AlertCircle size={48} className="mx-auto text-crimson" aria-hidden="true" />
            <p className="mt-4 font-serif text-xl font-semibold text-ink">Plata nu a fost finalizată.</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate2">
              Poți încerca din nou sau ne poți contacta la 0756 157 067.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setStep(placedOrder ? 'payment' : 'form')}
                className="rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white hover:bg-royal-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
              >
                Încearcă din nou
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink hover:border-royal hover:text-royal focus:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
              >
                Închide
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
