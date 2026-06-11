import type { AppState } from '../store/types'
import { DEFAULT_STATE, DEFAULT_QUICK_BUDGET } from '../store/defaults'

// Minimal no-mortgage config
const NO_MORTGAGE = { ...DEFAULT_STATE.mortgage, enabled: false, balance: 0 }

export interface Scenario {
  id: string
  label: string
  description: string
  state: AppState
  expect: {
    surplusSign: 'positive' | 'negative'
    mortgagePaidBeforeRetirement?: boolean
    noNaN?: true
  }
}

const base = (overrides: Partial<AppState>): AppState => ({
  ...DEFAULT_STATE,
  budget: DEFAULT_QUICK_BUDGET,
  ...overrides,
  resultsVisible: true,
})

export const SCENARIOS: Scenario[] = [
  {
    id: 'min-wage-no-super',
    label: 'Min wage, no super',
    description: 'Age 40, $35k income, $0 super, no mortgage, retire 67. Should be a clear shortfall.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 67, grossIncome: 35_000, superBalance: 0, salarySacrificeMonthly: 0 },
      mortgage: NO_MORTGAGE,
    }),
    expect: { surplusSign: 'negative' },
  },
  {
    id: 'typical-single',
    label: 'Typical single',
    description: 'Age 40, $80k income, $120k super, $400k mortgage 25yr, retire 67. Borderline — likely shortfall.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 67, grossIncome: 80_000, superBalance: 120_000 },
      mortgage: { ...DEFAULT_STATE.mortgage, enabled: true, balance: 400_000, annualRate: 0.06, remainingTermMonths: 300 },
    }),
    expect: { surplusSign: 'negative' },
  },
  {
    id: 'professional-single',
    label: 'Professional single',
    description: 'Age 40, $150k income, $300k super, $600k mortgage 20yr, retire 65. Good surplus.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 65, grossIncome: 150_000, superBalance: 300_000 },
      mortgage: { ...DEFAULT_STATE.mortgage, enabled: true, balance: 600_000, annualRate: 0.06, remainingTermMonths: 240 },
    }),
    expect: { surplusSign: 'positive', mortgagePaidBeforeRetirement: true },
  },
  {
    id: 'ultra-high-earner',
    label: 'Ultra high earner',
    description: 'Age 40, $500k income, $2M super, no mortgage, retire 60. Massive surplus.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 60, grossIncome: 500_000, superBalance: 2_000_000 },
      mortgage: NO_MORTGAGE,
    }),
    expect: { surplusSign: 'positive' },
  },
  {
    id: 'dual-middle',
    label: 'Dual middle income couple',
    description: 'Couple: $80k+$70k income, $150k+$120k super, $700k mortgage 30yr, retire 67+65.',
    state: base({
      householdSize: 2,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 67, grossIncome: 80_000, superBalance: 150_000 },
      person2: { ...DEFAULT_STATE.person2, age: 38, retireAge: 65, grossIncome: 70_000, superBalance: 120_000 },
      mortgage: { ...DEFAULT_STATE.mortgage, enabled: true, balance: 700_000, annualRate: 0.06, remainingTermMonths: 360 },
    }),
    expect: { surplusSign: 'positive' },
  },
  {
    id: 'high-plus-parttime',
    label: 'High + part-time couple',
    description: 'Couple: $200k+$40k income, $400k+$50k super, $800k mortgage 25yr, retire 65+67.',
    state: base({
      householdSize: 2,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 65, grossIncome: 200_000, superBalance: 400_000 },
      person2: { ...DEFAULT_STATE.person2, age: 38, retireAge: 67, grossIncome: 40_000, superBalance: 50_000 },
      mortgage: { ...DEFAULT_STATE.mortgage, enabled: true, balance: 800_000, annualRate: 0.06, remainingTermMonths: 300 },
    }),
    expect: { surplusSign: 'positive' },
  },
  {
    id: 'both-high',
    label: 'Both high earners',
    description: 'Couple: $300k+$250k income, $1M+$800k super, no mortgage, retire 60+60.',
    state: base({
      householdSize: 2,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 60, grossIncome: 300_000, superBalance: 1_000_000 },
      person2: { ...DEFAULT_STATE.person2, age: 38, retireAge: 60, grossIncome: 250_000, superBalance: 800_000 },
      mortgage: NO_MORTGAGE,
    }),
    expect: { surplusSign: 'positive' },
  },
  {
    id: 'near-retirement',
    label: 'Near retirement',
    description: 'Age 62, $100k income, $450k super, no mortgage, retire 65. 3yr accumulation window — shortfall.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 62, retireAge: 65, grossIncome: 100_000, superBalance: 450_000 },
      mortgage: NO_MORTGAGE,
    }),
    expect: { surplusSign: 'negative' },
  },
  {
    id: 'very-young',
    label: 'Very young, 42yr runway',
    description: 'Age 25, $80k income, $20k super, $450k mortgage 30yr, $500/mo sal sac, retire 67.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 25, retireAge: 67, grossIncome: 80_000, superBalance: 20_000, salarySacrificeMonthly: 500 },
      mortgage: { ...DEFAULT_STATE.mortgage, enabled: true, balance: 450_000, annualRate: 0.06, remainingTermMonths: 360 },
    }),
    expect: { surplusSign: 'positive' },
  },
  {
    id: 'retire-now',
    label: 'Retire now (age = retireAge)',
    description: 'Age 67, retire 67. yearsToRetirement = 0. No accumulation — just drawdown. Should not crash.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 67, retireAge: 67, grossIncome: 100_000, superBalance: 500_000 },
      mortgage: NO_MORTGAGE,
    }),
    expect: { surplusSign: 'negative', noNaN: true },
  },
  {
    id: 'mortgage-outlasts',
    label: 'Mortgage outlasts retirement',
    description: '$80k income, $150k super, $650k mortgage with 35yr remaining. Mortgage payoff after retirement.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 67, grossIncome: 80_000, superBalance: 150_000 },
      mortgage: { ...DEFAULT_STATE.mortgage, enabled: true, balance: 650_000, annualRate: 0.06, remainingTermMonths: 420 },
    }),
    expect: { surplusSign: 'negative', mortgagePaidBeforeRetirement: false },
  },
  {
    id: 'zero-lifestyle',
    label: 'Zero retirement lifestyle cost',
    description: 'All budget categories tagged "ends". retirementLifestyleCost = 0. Should not crash.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 67, grossIncome: 100_000, superBalance: 200_000 },
      mortgage: NO_MORTGAGE,
      budget: [{ id: 'all', name: 'Everything', monthlyAmount: 8_000, tag: 'ends' }],
    }),
    expect: { surplusSign: 'positive', noNaN: true },
  },
  {
    id: 'clear-shortfall',
    label: 'Clear shortfall',
    description: 'Age 40, $55k income, $60k super, $500k mortgage 30yr, retire 60. Definite shortfall.',
    state: base({
      householdSize: 1,
      person1: { ...DEFAULT_STATE.person1, age: 40, retireAge: 60, grossIncome: 55_000, superBalance: 60_000 },
      mortgage: { ...DEFAULT_STATE.mortgage, enabled: true, balance: 500_000, annualRate: 0.06, remainingTermMonths: 360 },
    }),
    expect: { surplusSign: 'negative' },
  },
]
