import { describe, it, expect } from 'vitest'
import { SCENARIOS } from '../../dev/scenarios'
import { calcResults } from '../calcResults'

describe('scenario stress tests', () => {
  for (const scenario of SCENARIOS) {
    describe(scenario.label, () => {
      const { person1, person2, householdSize, mortgage, budget, assumptions } = scenario.state

      it('does not throw or return NaN', () => {
        const result = calcResults({ person1, person2, householdSize, mortgage, budget, assumptions })
        expect(result).toBeDefined()
        expect(isNaN(result.totalRetirementIncome[0])).toBe(false)
        expect(isNaN(result.retirementLifestyleCost)).toBe(false)
        expect(isFinite(result.totalRetirementIncome[0])).toBe(true)
      })

      it(`surplus is ${scenario.expect.surplusSign}`, () => {
        const result = calcResults({ person1, person2, householdSize, mortgage, budget, assumptions })
        const surplus = result.totalRetirementIncome[0] - result.retirementLifestyleCost
        if (scenario.expect.surplusSign === 'positive') {
          expect(surplus).toBeGreaterThan(0)
        } else {
          expect(surplus).toBeLessThan(0)
        }
      })

      if (scenario.expect.mortgagePaidBeforeRetirement !== undefined) {
        it(`mortgagePaidBeforeRetirement is ${scenario.expect.mortgagePaidBeforeRetirement}`, () => {
          const result = calcResults({ person1, person2, householdSize, mortgage, budget, assumptions })
          expect(result.mortgagePaidBeforeRetirement).toBe(scenario.expect.mortgagePaidBeforeRetirement)
        })
      }

      if (scenario.expect.noNaN) {
        it('all income scenarios are valid numbers', () => {
          const result = calcResults({ person1, person2, householdSize, mortgage, budget, assumptions })
          for (const v of result.totalRetirementIncome) {
            expect(isNaN(v)).toBe(false)
            expect(isFinite(v)).toBe(true)
          }
          expect(isNaN(result.retirementLifestyleCost)).toBe(false)
        })
      }
    })
  }
})
