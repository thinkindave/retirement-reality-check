import { describe, it, expect } from 'vitest'
import { lifestyleCost } from '../../src/engine/lifestyle'
import type { BudgetCategory } from '../../src/engine/types'

const categories: BudgetCategory[] = [
  { id: '1', name: 'Mortgage',   monthlyAmount: 4500, tag: 'ends' },
  { id: '2', name: 'Groceries',  monthlyAmount: 1200, tag: 'changes', retirementAmount: 900 },
  { id: '3', name: 'Dining out', monthlyAmount: 800,  tag: 'continues' },
  { id: '4', name: 'School fees',monthlyAmount: 1000, tag: 'ends' },
]

describe('lifestyleCost', () => {
  it('sums current annual spend', () => {
    const result = lifestyleCost(categories)
    expect(result.currentAnnual).toBe((4500 + 1200 + 800 + 1000) * 12)
  })

  it('calculates retirement annual spend excluding ends and using changed amounts', () => {
    // continues: 800, changes: 900 → total/mo = 1700
    // annual = 1700 * 12 = 20400
    const result = lifestyleCost(categories)
    expect(result.retirementAnnual).toBe(1700 * 12)
  })

  it('breaks down ends, continues, changes correctly', () => {
    const result = lifestyleCost(categories)
    expect(result.endsAnnual).toBe((4500 + 1000) * 12)
    expect(result.continuesAnnual).toBe(800 * 12)
    expect(result.changesAnnual).toBe(900 * 12)
  })

  it('falls back to current amount for changes category with no retirementAmount', () => {
    const cats: BudgetCategory[] = [
      { id: '1', name: 'Travel', monthlyAmount: 500, tag: 'changes' },
    ]
    const result = lifestyleCost(cats)
    expect(result.retirementAnnual).toBe(500 * 12)
  })
})
