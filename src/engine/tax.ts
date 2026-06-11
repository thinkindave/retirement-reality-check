const BRACKETS_2025_26 = [
  { min: 0, max: 18200, rate: 0.0 },
  { min: 18201, max: 45000, rate: 0.16 },
  { min: 45001, max: 135000, rate: 0.3 },
  { min: 135001, max: 190000, rate: 0.37 },
  { min: 190001, max: Infinity, rate: 0.45 },
]

const MEDICARE_RATE = 0.02

export function incomeTax(gross: number): number {
  let tax = 0
  let previousMax = 0
  for (const { min: _min, max, rate } of BRACKETS_2025_26) {
    if (gross <= previousMax) break
    const taxable = Math.min(gross, max) - previousMax
    tax += taxable * rate
    previousMax = max
  }
  // Medicare only applies to income above the tax-free threshold
  if (gross > 18200) {
    tax += gross * MEDICARE_RATE
  }
  return tax
}

export function takeHome(gross: number, salSac: number): number {
  const taxableIncome = gross - salSac
  return gross - salSac - incomeTax(taxableIncome)
}
