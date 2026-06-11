import type { Person, MortgageInput, Assumptions } from '../store/types'
import type { BudgetCategory, ResultsData } from './types'
import { superProjectScenarios } from './super'
import { mortgageSim } from './mortgage'
import { drawdownIncome } from './redirect'
import { lifestyleCost } from './lifestyle'
import { REAL_RETURNS } from './types'

export interface CalcInput {
  person1: Person
  person2: Person
  householdSize: 1 | 2
  mortgage: MortgageInput
  budget: BudgetCategory[]
  assumptions: Assumptions
}

export interface CalcOverrides {
  retireAge?: number
  retirementLifestyleCostOverride?: number
  extraAnnualContribs?: number
}

const FALLBACK: ResultsData = {
  retirementLifestyleCost: 0,
  superAtRetirement: [0, 0, 0],
  mortgagePayoffMonths: null,
  mortgagePayoffDate: null,
  mortgagePaidBeforeRetirement: false,
  totalRetirementIncome: [0, 0, 0],
  yearsToRetirement: 0,
  retireAge: 67,
  planToAge: 95,
  mortgageEnabled: false,
}

export function calcResults(input: CalcInput, overrides: CalcOverrides = {}): ResultsData {
  try {
    const { person1, person2, householdSize, mortgage, budget, assumptions } = input
    const now = new Date()

    const retireAge    = overrides.retireAge ?? person1.retireAge
    const yearsToRetire = retireAge - person1.age
    const extraAnnual  = overrides.extraAnnualContribs ?? 0

    const [p1Base, p1Pess, p1Opt] = superProjectScenarios(
      person1.superBalance,
      person1.grossIncome * assumptions.sgRate + person1.salarySacrificeMonthly * 12 + extraAnnual,
      REAL_RETURNS[person1.investmentOption],
      Math.max(0, yearsToRetire)
    )

    let superBase = p1Base, superPess = p1Pess, superOpt = p1Opt

    if (householdSize === 2) {
      const [p2Base, p2Pess, p2Opt] = superProjectScenarios(
        person2.superBalance,
        person2.grossIncome * assumptions.sgRate + person2.salarySacrificeMonthly * 12,
        REAL_RETURNS[person2.investmentOption],
        Math.max(0, person2.retireAge - person2.age)
      )
      superBase += p2Base; superPess += p2Pess; superOpt += p2Opt
    }

    const drawdownYears = Math.max(1, assumptions.planToAge - retireAge)
    const incBase = drawdownIncome(superBase, assumptions.pensionPhaseRealReturn, drawdownYears)
    const incPess = drawdownIncome(superPess, assumptions.pensionPhaseRealReturn, drawdownYears)
    const incOpt  = drawdownIncome(superOpt,  assumptions.pensionPhaseRealReturn, drawdownYears)

    let mortgagePayoffMonths: number | null = null
    let mortgagePayoffDate:   Date | null   = null
    let mortgagePaidBeforeRetirement        = false

    if (mortgage.enabled && mortgage.balance > 0) {
      const sim = mortgageSim({
        balance: mortgage.balance,
        annualRate: mortgage.annualRate,
        remainingTermMonths: mortgage.remainingTermMonths,
        offsetBalance: mortgage.offsetBalance,
        extraMonthly: mortgage.extraMonthly,
        phantomEvents: [],
        rateEvents: [],
      })
      mortgagePayoffMonths         = sim.payoffMonths
      mortgagePayoffDate           = new Date(now.getFullYear(), now.getMonth() + sim.payoffMonths)
      mortgagePaidBeforeRetirement = sim.payoffMonths < yearsToRetire * 12
    }

    const retirementLifestyleCost =
      overrides.retirementLifestyleCostOverride ?? lifestyleCost(budget).retirementAnnual

    return {
      retirementLifestyleCost,
      superAtRetirement: [superBase, superPess, superOpt],
      mortgagePayoffMonths,
      mortgagePayoffDate,
      mortgagePaidBeforeRetirement,
      totalRetirementIncome: [incBase, incPess, incOpt],
      yearsToRetirement: yearsToRetire,
      retireAge,
      planToAge: assumptions.planToAge,
      mortgageEnabled: mortgage.enabled,
    }
  } catch {
    return FALLBACK
  }
}
