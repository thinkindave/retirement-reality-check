import type { BudgetCategory, DeflatorMode, InvestmentOption } from '../engine/types'

export interface Person {
  name: string
  age: number
  retireAge: number
  grossIncome: number
  superBalance: number
  superFund: string
  investmentOption: InvestmentOption
  salarySacrificeMonthly: number
}

export interface MortgageInput {
  enabled: boolean
  balance: number
  annualRate: number
  remainingTermMonths: number
  offsetBalance: number
  extraMonthly: number
}

export interface Assumptions {
  cpi: number
  wageGrowth: number
  deflatorMode: DeflatorMode
  pensionPhaseRealReturn: number
  planToAge: number
  sgRate: number
  concessionalCap: number
  asfaComfortableCouple: number
  asfaComfortableSingle: number
}

export interface AppState {
  householdSize: 1 | 2
  person1: Person
  person2: Person
  mortgage: MortgageInput
  budget: BudgetCategory[]
  assumptions: Assumptions
  resultsVisible: boolean
}

export interface AppActions {
  setHouseholdSize: (size: 1 | 2) => void
  setPerson1: (p: Partial<Person>) => void
  setPerson2: (p: Partial<Person>) => void
  setMortgage: (m: Partial<MortgageInput>) => void
  setBudget: (budget: BudgetCategory[]) => void
  setAssumptions: (a: Partial<Assumptions>) => void
  setResultsVisible: (v: boolean) => void
  clearData: () => void
  exportJSON: () => string
  importJSON: (json: string) => void
}
