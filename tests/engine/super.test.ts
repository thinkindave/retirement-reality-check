import { describe, it, expect } from 'vitest'
import { superProject, superProjectScenarios } from '../../src/engine/super'

describe('superProject', () => {
  it('projects balance with CPI deflator mode', () => {
    // superProject(348000, 29100, 0.045, 19) ≈ $1.52m
    // Each year: bal = bal*(1+r) + concessional*0.85
    const result = superProject(348000, 29100, 0.045, 19)
    expect(result).toBeGreaterThan(1_470_000)
    expect(result).toBeLessThan(1_590_000)
  })

  it('grows with zero contributions', () => {
    // 100000 * 1.04^10 ≈ 148024
    const result = superProject(100000, 0, 0.04, 10)
    expect(result).toBeCloseTo(148024, -2)
  })

  it('returns initial balance for zero years', () => {
    expect(superProject(500000, 10000, 0.045, 0)).toBe(500000)
  })

  it('applies 15% contributions tax', () => {
    // 0 balance, 10000/yr concessional, 0% return, 1 year → 10000 * 0.85 = 8500
    expect(superProject(0, 10000, 0, 1)).toBe(8500)
  })
})

describe('superProjectScenarios', () => {
  it('returns [base, pessimistic, optimistic] projections', () => {
    const [base, pess, opt] = superProjectScenarios(100000, 10000, 0.04, 10)
    expect(opt).toBeGreaterThan(base)
    expect(base).toBeGreaterThan(pess)
  })

  it('pessimistic uses r-0.01, optimistic uses r+0.01', () => {
    const r = 0.04
    const [base, pess, opt] = superProjectScenarios(100000, 0, r, 10)
    expect(pess).toBeCloseTo(superProject(100000, 0, r - 0.01, 10), -2)
    expect(opt).toBeCloseTo(superProject(100000, 0, r + 0.01, 10), -2)
  })
})
