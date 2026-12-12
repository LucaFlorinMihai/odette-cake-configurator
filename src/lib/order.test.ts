import { describe, expect, it } from 'vitest'
import PRICES from '../data/prices.json'
import { DEFAULT_CONFIG } from '../types/cake'
import { deliveryFee, quoteOrder, toIsoDate, validateOrder } from './order'

const TODAY = new Date(2026, 11, 12) // 12 dec. 2026

const validInput = () => ({
  config: DEFAULT_CONFIG,
  customer: { name: 'Ana Pop', phone: '0756 123 456', email: 'ana@example.com' },
  fulfillment: 'deliveryCluj',
  address: 'Str. Memorandumului 10, Cluj-Napoca',
  date: '2026-12-15',
  inscription: 'La mulți ani!',
  notes: '',
  acceptTerms: true,
})

describe('validateOrder', () => {
  it('acceptă o comandă completă și normalizează telefonul', () => {
    const r = validateOrder(validInput(), TODAY)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.order.customer.phone).toBe('0756123456')
  })

  it('raportează câmpurile lipsă', () => {
    const r = validateOrder({ config: DEFAULT_CONFIG }, TODAY)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(['acceptTerms', 'date', 'email', 'name', 'phone'])
    }
  })

  it('cere adresa doar la livrare', () => {
    const pickup = validateOrder({ ...validInput(), fulfillment: 'pickup', address: '' }, TODAY)
    expect(pickup.ok).toBe(true)
    const delivery = validateOrder({ ...validInput(), address: '' }, TODAY)
    expect(delivery.ok).toBe(false)
  })

  it('respinge o dată mai devreme de azi + 2 zile', () => {
    expect(validateOrder({ ...validInput(), date: '2026-12-13' }, TODAY).ok).toBe(false)
    expect(validateOrder({ ...validInput(), date: '2026-12-14' }, TODAY).ok).toBe(true)
  })

  it('respinge o configurație modificată manual', () => {
    const r = validateOrder({ ...validInput(), config: { ...DEFAULT_CONFIG, size: 'huge' } }, TODAY)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.config).toBeDefined()
  })

  it('ignoră orice preț trimis de client', () => {
    const r = validateOrder({ ...validInput(), total: 1 }, TODAY)
    expect(r.ok).toBe(true)
    if (r.ok) expect(quoteOrder(r.order).total).toBeGreaterThan(1)
  })
})

describe('livrare', () => {
  it('ridicarea este gratuită', () => {
    expect(deliveryFee('pickup', 100)).toBe(0)
  })

  it('livrarea e gratuită peste prag', () => {
    expect(deliveryFee('deliveryCluj', PRICES.delivery.freeOver + 1)).toBe(0)
    expect(deliveryFee('deliveryCluj', PRICES.delivery.freeOver)).toBe(PRICES.delivery.cluj)
    expect(deliveryFee('deliveryOutside', 100)).toBe(PRICES.delivery.outside)
  })

  it('totalul include livrarea', () => {
    const q = quoteOrder({ config: DEFAULT_CONFIG, fulfillment: 'pickup' })
    expect(q.total).toBe(q.cake.total + q.delivery)
  })
})

describe('toIsoDate', () => {
  it('folosește data locală', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
