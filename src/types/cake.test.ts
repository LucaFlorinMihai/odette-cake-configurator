import { describe, expect, it } from 'vitest'
import PRICES from '../data/prices.json'
import {
  DEFAULT_CONFIG,
  calculatePrice,
  getCakeSpecs,
  normalizeConfig,
  parseCakeConfig,
  tierWeightFactor,
  type CakeConfig,
} from './cake'

const cfg = (patch: Partial<CakeConfig> = {}): CakeConfig => normalizeConfig({ ...DEFAULT_CONFIG, ...patch })

describe('getCakeSpecs', () => {
  it('un nivel are greutatea dimensiunii alese', () => {
    expect(getCakeSpecs(cfg({ size: 'small' })).weightKg).toBe(1.5)
    expect(getCakeSpecs(cfg({ size: 'medium' })).weightKg).toBe(2.3)
    expect(getCakeSpecs(cfg({ size: 'large' })).weightKg).toBe(3.2)
  })

  it('greutatea și porțiile cresc cu fiecare nivel', () => {
    const one = getCakeSpecs(cfg({ tiers: 1 }))
    const two = getCakeSpecs(cfg({ tiers: 2 }))
    const three = getCakeSpecs(cfg({ tiers: 3 }))
    expect(two.weightKg).toBeGreaterThan(one.weightKg)
    expect(three.weightKg).toBeGreaterThan(two.weightKg)
    expect(three.servingsMax).toBeGreaterThan(one.servingsMax)
    // 2.3 × (1 + 0.76²×0.9) ≈ 3.5 kg
    expect(two.weightKg).toBe(3.5)
  })

  it('nivelul de jos are factorul 1, cele de sus sunt mai mici', () => {
    expect(tierWeightFactor(0)).toBe(1)
    expect(tierWeightFactor(1)).toBeCloseTo(0.76 * 0.76 * 0.9)
    expect(tierWeightFactor(2)).toBeLessThan(tierWeightFactor(1))
  })
})

describe('calculatePrice', () => {
  it('configurația implicită = greutate × preț/kg (fără suplimente)', () => {
    const p = calculatePrice(cfg())
    expect(p.weightKg).toBe(2.3)
    expect(p.total).toBe(Math.round(2.3 * PRICES.flavorPerKg.vanilla))
  })

  it('totalul este suma rândurilor', () => {
    const p = calculatePrice(cfg({ shape: 'heart', frostingStyle: 'textured', toppings: ['drip', 'cherries'] }))
    expect(p.total).toBe(p.lines.reduce((s, l) => s + l.value, 0))
  })

  it('adaugă suplimentele pentru formă, decor și toppinguri', () => {
    const base = calculatePrice(cfg()).total
    const p = calculatePrice(cfg({ shape: 'heart', frostingStyle: 'textured', toppings: ['drip', 'sprinkles'] }))
    expect(p.total).toBe(
      base + PRICES.shape.heart + PRICES.frostingStyle.textured + PRICES.topping.drip + PRICES.topping.sprinkles,
    )
  })

  it('prețul aromei depinde de greutate', () => {
    const p = calculatePrice(cfg({ flavor: 'pistachio', size: 'large' }))
    const aroma = p.lines.find((l) => l.group === 'Aromă')!
    expect(aroma.value).toBe(Math.round(3.2 * PRICES.flavorPerKg.pistachio))
  })

  it('culoarea nu apare pe bon la stilul naked', () => {
    const p = calculatePrice(cfg({ frostingStyle: 'naked' }))
    expect(p.lines.some((l) => l.group === 'Culoare cremă')).toBe(false)
  })

  it('suplimentul de etaje se aplică doar la tortul rotund', () => {
    const round = calculatePrice(cfg({ tiers: 3 }))
    expect(round.lines.find((l) => l.group === 'Niveluri')!.value).toBe(PRICES.tiers['3'])
    // forma pătrată forțează 1 nivel
    const square = calculatePrice(cfg({ shape: 'square', tiers: 3 }))
    expect(square.lines.find((l) => l.group === 'Niveluri')!.detail).toBe('1 Nivel')
  })
})

describe('parseCakeConfig', () => {
  it('acceptă o configurație validă', () => {
    expect(parseCakeConfig({ ...DEFAULT_CONFIG, toppings: ['drip'] })).toEqual({ ...DEFAULT_CONFIG, toppings: ['drip'] })
  })

  it('respinge valori necunoscute', () => {
    expect(parseCakeConfig(null)).toBeNull()
    expect(parseCakeConfig({ ...DEFAULT_CONFIG, flavor: 'banana' })).toBeNull()
    expect(parseCakeConfig({ ...DEFAULT_CONFIG, tiers: 4 })).toBeNull()
    expect(parseCakeConfig({ ...DEFAULT_CONFIG, toppings: ['gold'] })).toBeNull()
  })

  it('elimină toppingurile duplicate și aplică regulile', () => {
    const c = parseCakeConfig({ ...DEFAULT_CONFIG, shape: 'heart', tiers: 2, toppings: ['drip', 'drip'] })
    expect(c?.toppings).toEqual(['drip'])
    expect(c?.tiers).toBe(1)
  })
})
