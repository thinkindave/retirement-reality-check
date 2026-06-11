import type { BudgetCategory, LifestyleCostResult } from './types'

export function lifestyleCost(categories: BudgetCategory[]): LifestyleCostResult {
  let continuesMonthly = 0
  let changesMonthly = 0
  let endsMonthly = 0

  for (const cat of categories) {
    if (cat.tag === 'ends') {
      endsMonthly += cat.monthlyAmount
    } else if (cat.tag === 'continues') {
      continuesMonthly += cat.monthlyAmount
    } else {
      changesMonthly += cat.retirementAmount ?? cat.monthlyAmount
    }
  }

  const currentMonthly = categories.reduce((s, c) => s + c.monthlyAmount, 0)

  return {
    currentAnnual:    currentMonthly * 12,
    retirementAnnual: (continuesMonthly + changesMonthly) * 12,
    endsAnnual:       endsMonthly * 12,
    continuesAnnual:  continuesMonthly * 12,
    changesAnnual:    changesMonthly * 12,
  }
}
