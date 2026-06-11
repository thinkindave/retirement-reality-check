import { describe, it, expect } from 'vitest'
import { drawdownIncome, redirectPot } from '../../src/engine/redirect'

describe('drawdownIncome', () => {
  it('calculates level real annuity exhausting at planTo age', () => {
    // drawdownIncome(2550000, 0.04, 35) ≈ $137k
    // annuity = pot * r / (1 - (1+r)^-n)
    // = 2550000 * 0.04 / (1 - 1.04^-35) = 102000 / 0.74658 ≈ 136635
    const result = drawdownIncome(2_550_000, 0.04, 35)
    expect(result).toBeGreaterThan(134_000)
    expect(result).toBeLessThan(140_000)
  })

  it('returns pot for 1 year at 0% return', () => {
    expect(drawdownIncome(100_000, 0, 1)).toBeCloseTo(100_000, -1)
  })

  it('returns pot/years when return is 0', () => {
    expect(drawdownIncome(120_000, 0, 12)).toBeCloseTo(10_000, -1)
  })
})

describe('redirectPot', () => {
  it('grows monthly contributions at real return', () => {
    // $1000/mo for 10 years at 4.5% real = future value of annuity
    // FV = PMT * ((1+r)^n - 1) / r   r=monthly, n=months
    const r = 0.045 / 12
    const n = 120
    const expected = 1000 * (Math.pow(1 + r, n) - 1) / r
    expect(redirectPot(1000, [], 10, 0.045)).toBeCloseTo(expected, -2)
  })
})
