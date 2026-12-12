// ---------------------------------------------------------------------------
// Comanda: date client, livrare, validare și totalul de plată.
// Cod pur (fără React), gândit să ruleze identic în browser și pe server.
// Pe server: validateOrder(body) → dacă ok, quoteOrder(order) dă suma de trimis la Netopia.
// ---------------------------------------------------------------------------

import PRICES from '../data/prices.json'
import {
  calculatePrice,
  getEarliestDeliveryDate,
  parseCakeConfig,
  type CakeConfig,
  type PriceBreakdown,
} from '../types/cake'

export type Fulfillment = 'pickup' | 'deliveryCluj' | 'deliveryOutside'

export const FULFILLMENT_OPTIONS: { id: Fulfillment; label: string; description: string }[] = [
  { id: 'pickup', label: 'Ridicare din laborator', description: 'Strada Câmpului 133, Cluj-Napoca' },
  { id: 'deliveryCluj', label: 'Livrare în Cluj-Napoca', description: `Gratuită peste ${PRICES.delivery.freeOver} lei` },
  { id: 'deliveryOutside', label: 'Livrare în afara orașului', description: `Gratuită peste ${PRICES.delivery.freeOver} lei` },
]

export const INSCRIPTION_MAX = 40
export const NOTES_MAX = 500

export interface CustomerDetails {
  name: string
  phone: string
  email: string
}

export interface OrderRequest {
  config: CakeConfig
  customer: CustomerDetails
  fulfillment: Fulfillment
  /** Obligatorie doar la livrare */
  address: string
  /** Data dorită, format YYYY-MM-DD */
  date: string
  /** Mesaj scris pe tort (opțional) */
  inscription: string
  notes: string
  acceptTerms: boolean
}

export type OrderField = 'name' | 'phone' | 'email' | 'address' | 'date' | 'inscription' | 'notes' | 'acceptTerms' | 'config'
export type OrderErrors = Partial<Record<OrderField, string>>

export type ValidationResult = { ok: true; order: OrderRequest } | { ok: false; errors: OrderErrors }

/** Data locală în format YYYY-MM-DD (fără conversie în UTC). */
export function toIsoDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function earliestOrderDate(today: Date = new Date()): string {
  return toIsoDate(getEarliestDeliveryDate(today))
}

const PHONE_RE = /^(\+40|0040|0)[237]\d{8}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s.\-()]/g, '')
}

/**
 * Validează o comandă venită din formular sau din corpul unei cereri HTTP.
 * Mesajele de eroare sunt în română, gata de afișat lângă câmpuri.
 */
export function validateOrder(input: unknown, today: Date = new Date()): ValidationResult {
  const o = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const c = (typeof o.customer === 'object' && o.customer !== null ? o.customer : {}) as Record<string, unknown>
  const errors: OrderErrors = {}

  const config = parseCakeConfig(o.config)
  if (!config) errors.config = 'Configurația tortului nu este validă.'

  const name = str(c.name)
  if (name.length < 3) errors.name = 'Introdu numele complet.'

  const phone = normalizePhone(str(c.phone))
  if (!PHONE_RE.test(phone)) errors.phone = 'Introdu un număr de telefon valid (ex.: 0756 123 456).'

  const email = str(c.email)
  if (!EMAIL_RE.test(email)) errors.email = 'Introdu o adresă de e-mail validă.'

  const fulfillment: Fulfillment = FULFILLMENT_OPTIONS.some((f) => f.id === o.fulfillment)
    ? (o.fulfillment as Fulfillment)
    : 'pickup'

  const address = fulfillment === 'pickup' ? '' : str(o.address)
  if (fulfillment !== 'pickup' && address.length < 8) errors.address = 'Introdu adresa completă de livrare.'

  const date = str(o.date)
  const earliest = earliestOrderDate(today)
  if (!DATE_RE.test(date)) errors.date = 'Alege data dorită.'
  else if (date < earliest) errors.date = 'Data aleasă este prea devreme pentru un tort personalizat.'

  const inscription = str(o.inscription)
  if (inscription.length > INSCRIPTION_MAX) errors.inscription = `Mesajul poate avea cel mult ${INSCRIPTION_MAX} de caractere.`

  const notes = str(o.notes)
  if (notes.length > NOTES_MAX) errors.notes = `Observațiile pot avea cel mult ${NOTES_MAX} de caractere.`

  if (o.acceptTerms !== true) errors.acceptTerms = 'Trebuie să accepți termenii și politica de confidențialitate.'

  if (Object.keys(errors).length > 0 || !config) return { ok: false, errors }

  return {
    ok: true,
    order: {
      config,
      customer: { name, phone, email },
      fulfillment,
      address,
      date,
      inscription,
      notes,
      acceptTerms: true,
    },
  }
}

export function deliveryFee(fulfillment: Fulfillment, cakeTotal: number): number {
  if (fulfillment === 'pickup' || cakeTotal > PRICES.delivery.freeOver) return 0
  return fulfillment === 'deliveryCluj' ? PRICES.delivery.cluj : PRICES.delivery.outside
}

export interface OrderQuote {
  cake: PriceBreakdown
  delivery: number
  /** Suma de plată, în lei */
  total: number
}

/** Totalul de plată. Pe server se apelează DOAR cu o comandă trecută prin validateOrder. */
export function quoteOrder(order: Pick<OrderRequest, 'config' | 'fulfillment'>): OrderQuote {
  const cake = calculatePrice(order.config)
  const delivery = deliveryFee(order.fulfillment, cake.total)
  return { cake, delivery, total: cake.total + delivery }
}
