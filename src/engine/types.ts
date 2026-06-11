export type InvestmentOption = 'highGrowth' | 'growth' | 'balanced' | 'conservative';
export type CategoryTag = 'ends' | 'continues' | 'changes';
export type DeflatorMode = 'cpi' | 'wage';

export interface PhantomEvent {
  /** months from simulation start, 0-indexed */
  month: number;
  amount: number;
}

export interface RateEvent {
  /** months from simulation start when rate changes */
  atMonth: number;
  newAnnualRate: number;
  holdRepayment: boolean;
}

export interface MortgageSimInput {
  balance: number;
  annualRate: number;
  remainingTermMonths: number;
  offsetBalance: number;
  extraMonthly: number;
  phantomEvents: PhantomEvent[];
  rateEvents: RateEvent[];
}

export interface MortgageSimResult {
  payoffMonths: number;
  totalInterest: number;
  freedMonthlyCash: number;
}

export type ExpensePeriod = 'monthly' | 'weekly' | 'fortnightly' | 'annual';

export interface BudgetCategory {
  id: string;
  name: string;
  monthlyAmount: number;
  tag: CategoryTag;
  retirementAmount?: number;
  period?: ExpensePeriod;
}

export interface LifestyleCostResult {
  currentAnnual: number;
  retirementAnnual: number;
  endsAnnual: number;
  continuesAnnual: number;
  changesAnnual: number;
}

export const REAL_RETURNS: Record<InvestmentOption, number> = {
  highGrowth: 0.045,
  growth: 0.040,
  balanced: 0.035,
  conservative: 0.025,
};

export interface ResultsData {
  retirementLifestyleCost: number
  superAtRetirement: [number, number, number]
  mortgagePayoffMonths: number | null
  mortgagePayoffDate: Date | null
  mortgagePaidBeforeRetirement: boolean
  totalRetirementIncome: [number, number, number]
  yearsToRetirement: number
  retireAge: number
  planToAge: number
  mortgageEnabled: boolean
}
