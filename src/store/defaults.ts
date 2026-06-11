import type { AppState } from './types'
import type { BudgetCategory } from '../engine/types'

const defaultPerson = {
  name: '',
  age: 40,
  retireAge: 67,
  grossIncome: 100_000,
  superBalance: 200_000,
  superFund: '',
  investmentOption: 'growth' as const,
  salarySacrificeMonthly: 0,
}

// Five broad buckets — the default mode for new users.
// Amounts represent a median dual-income family (~$130k combined), capital city.
export const DEFAULT_QUICK_BUDGET: BudgetCategory[] = [
  { id: 'q-mortgage-savings', name: 'Mortgage & Savings',  monthlyAmount: 4050, tag: 'ends',      period: 'monthly' },
  { id: 'q-housing',          name: 'Housing',             monthlyAmount: 430,  tag: 'continues', period: 'monthly' },
  { id: 'q-living',           name: 'Living',              monthlyAmount: 3300, tag: 'changes',   retirementAmount: 2550, period: 'monthly' },
  { id: 'q-family-health',    name: 'Family & Health',     monthlyAmount: 1860, tag: 'changes',   retirementAmount: 810,  period: 'monthly' },
  { id: 'q-lifestyle',        name: 'Lifestyle',           monthlyAmount: 1030, tag: 'continues', period: 'monthly' },
]

// Itemised 18-category template — used when user switches to Detailed mode.
export const DEFAULT_BUDGET_TEMPLATE: BudgetCategory[] = [
  { id: 'mortgage',          name: 'Mortgage',                   monthlyAmount: 3200, tag: 'ends' },
  { id: 'savings',           name: 'Savings & investments',      monthlyAmount: 700,  tag: 'ends' },
  { id: 'income-protection', name: 'Income protection',          monthlyAmount: 150,  tag: 'ends' },
  { id: 'home-insurance',    name: 'Home & contents insurance',  monthlyAmount: 180,  tag: 'continues' },
  { id: 'maintenance',       name: 'Home maintenance',           monthlyAmount: 250,  tag: 'continues' },
  { id: 'groceries',         name: 'Groceries',                  monthlyAmount: 1200, tag: 'changes', retirementAmount: 850 },
  { id: 'dining',            name: 'Dining & takeaway',          monthlyAmount: 500,  tag: 'continues' },
  { id: 'transport',         name: 'Transport & fuel',           monthlyAmount: 800,  tag: 'changes', retirementAmount: 400 },
  { id: 'utilities',         name: 'Electricity & gas',          monthlyAmount: 280,  tag: 'continues' },
  { id: 'phone',             name: 'Phone & internet',           monthlyAmount: 170,  tag: 'continues' },
  { id: 'clothing',          name: 'Clothing & personal',        monthlyAmount: 350,  tag: 'continues' },
  { id: 'school',            name: 'School & activities',        monthlyAmount: 900,  tag: 'ends' },
  { id: 'kids',              name: "Kids' clothing & misc",      monthlyAmount: 400,  tag: 'ends' },
  { id: 'health-insurance',  name: 'Health insurance',           monthlyAmount: 380,  tag: 'changes', retirementAmount: 430 },
  { id: 'healthcare',        name: 'Healthcare (gap, dental)',   monthlyAmount: 180,  tag: 'changes', retirementAmount: 380 },
  { id: 'holidays',          name: 'Holidays & travel',          monthlyAmount: 750,  tag: 'continues' },
  { id: 'gifts',             name: 'Gifts & celebrations',       monthlyAmount: 200,  tag: 'continues' },
  { id: 'subscriptions',     name: 'Subscriptions',              monthlyAmount: 80,   tag: 'continues' },
]

export const DEFAULT_STATE: AppState = {
  householdSize: 1,
  person1: { ...defaultPerson },
  person2: { ...defaultPerson, name: 'Partner' },
  mortgage: {
    enabled: true,
    balance: 500_000,
    annualRate: 0.06,
    remainingTermMonths: 300,
    offsetBalance: 0,
    extraMonthly: 0,
  },
  budget: DEFAULT_QUICK_BUDGET,
  assumptions: {
    cpi: 0.025,
    wageGrowth: 0.037,
    deflatorMode: 'cpi',
    pensionPhaseRealReturn: 0.04,
    planToAge: 95,
    sgRate: 0.12,
    concessionalCap: 30_000,
    asfaComfortableCouple: 75_000,
    asfaComfortableSingle: 52_000,
  },
  resultsVisible: false,
}
