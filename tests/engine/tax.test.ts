import { describe, it, expect } from 'vitest'
import { incomeTax, takeHome } from '../../src/engine/tax'

describe('incomeTax', () => {
  it('returns zero for income at tax-free threshold', () => {
    expect(incomeTax(18200)).toBe(0)
  })

  it('calculates tax + Medicare correctly at $188,180', () => {
    // Brackets: 0-18200@0%, 18201-45000@16%, 45001-135000@30%, 135001-190000@37%, 190001+@45%
    // + 2% Medicare on total gross
    // Income tax: 0 + 26800*0.16 + 90000*0.30 + 53180*0.37 = 4288 + 27000 + 19676.60 = 50964.60
    // Medicare: 188180 * 0.02 = 3763.60
    // Total: 54728.20
    expect(incomeTax(188180)).toBeCloseTo(54728, -1) // within $10
  })

  it('applies 45% bracket above $190k', () => {
    // 190001-200000: 9999 * 0.45 = 4499.55
    // Plus lower brackets: 0 + 4288 + 27000 + (190000-135000)*0.37 + 4499.55
    //                     = 0 + 4288 + 27000 + 20350 + 4499.55 = 56137.55
    // Medicare: 200000 * 0.02 = 4000
    // Total: 60137.55
    expect(incomeTax(200000)).toBeCloseTo(60138, -1)
  })
})

describe('takeHome', () => {
  it('returns gross minus salary sacrifice minus tax on taxable income', () => {
    const gross = 120000
    const salSac = 10000
    const taxableIncome = gross - salSac // 110000
    // Tax on 110000: 0 + (26800*0.16) + (65000*0.30) = 0 + 4288 + 19500 = 23788
    // Medicare: 110000 * 0.02 = 2200
    // Total tax: 25988
    // takeHome = 120000 - 10000 - 25988 = 84012
    const result = takeHome(gross, salSac)
    expect(result).toBeCloseTo(84012, -1)
  })
})
