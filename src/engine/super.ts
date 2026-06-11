const CONTRIBUTIONS_TAX = 0.15

/**
 * Projects super balance in real terms (CPI deflator mode).
 * Contributions are assumed flat in real terms (wages ≈ CPI).
 */
export function superProject(
  balance: number,
  annualConcessional: number,
  realReturn: number,
  years: number
): number {
  let bal = balance
  for (let i = 0; i < years; i++) {
    bal = bal * (1 + realReturn) + annualConcessional * (1 - CONTRIBUTIONS_TAX)
  }
  return bal
}

/**
 * Returns [base, pessimistic, optimistic] projections (±1% return).
 */
export function superProjectScenarios(
  balance: number,
  annualConcessional: number,
  realReturn: number,
  years: number
): [number, number, number] {
  return [
    superProject(balance, annualConcessional, realReturn, years),
    superProject(balance, annualConcessional, realReturn - 0.01, years),
    superProject(balance, annualConcessional, realReturn + 0.01, years),
  ]
}
