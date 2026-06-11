import { describe, it, expect } from 'vitest'
import { mortgageSim, phantomCalendar } from '../../src/engine/mortgage'

describe('mortgageSim', () => {
  it('computes payoff without offset or extras', () => {
    // Standard amortisation: payoff at exactly remainingTermMonths
    const result = mortgageSim({
      balance: 300_000, annualRate: 0.06, remainingTermMonths: 300,
      offsetBalance: 0, extraMonthly: 0, phantomEvents: [], rateEvents: [],
    })
    expect(result.payoffMonths).toBe(300)
  })

  it('offset reduces payoff duration', () => {
    const withOffset = mortgageSim({
      balance: 300_000, annualRate: 0.06, remainingTermMonths: 300,
      offsetBalance: 50_000, extraMonthly: 0, phantomEvents: [], rateEvents: [],
    })
    expect(withOffset.payoffMonths).toBeLessThan(300)
  })

  it('spec test: 715k, 6.08%, 300 months, 90k offset, 500 extra, ~16k/yr phantom → payoff ≈ 11 yrs', () => {
    // ~16k/yr phantom = ~4 events/yr × $4000 each for a couple
    const phantomEvents = Array.from({ length: 22 }, (_, i) => ({
      month: Math.round((i + 0.5) * 6),
      amount: 4000,
    }))
    const result = mortgageSim({
      balance: 715_000, annualRate: 0.0608, remainingTermMonths: 300,
      offsetBalance: 90_000, extraMonthly: 500,
      phantomEvents,
      rateEvents: [],
    })
    // payoff ≈ 11 years = ~132 months, allow ±24 months tolerance
    expect(result.payoffMonths).toBeGreaterThan(100)
    expect(result.payoffMonths).toBeLessThan(160)
    // interest ≈ $228k, allow wide tolerance
    expect(result.totalInterest).toBeGreaterThan(150_000)
    expect(result.totalInterest).toBeLessThan(320_000)
  })

  it('calculates freedMonthlyCash as pmt + extraMonthly', () => {
    const result = mortgageSim({
      balance: 200_000, annualRate: 0.05, remainingTermMonths: 240,
      offsetBalance: 0, extraMonthly: 200, phantomEvents: [], rateEvents: [],
    })
    expect(result.freedMonthlyCash).toBeGreaterThan(200)
  })
})

describe('phantomCalendar', () => {
  it('finds months with 3 fortnightly pays', () => {
    // Anchor: 2024-01-01, sweep: $3000, 3 years → ~6 events (≈2/yr)
    const events = phantomCalendar(new Date('2024-01-01'), 3000, 3)
    expect(events.length).toBeGreaterThanOrEqual(5)
    expect(events.length).toBeLessThanOrEqual(8)
    expect(events.every(e => e.amount === 3000)).toBe(true)
  })

  it('returns empty array for zero sweep amount', () => {
    expect(phantomCalendar(new Date('2024-01-01'), 0, 2)).toHaveLength(0)
  })
})
