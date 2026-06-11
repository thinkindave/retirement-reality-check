/**
 * Level real income that exhausts `pot` exactly at `yearsTo` years.
 * Uses annuity formula: pot * r / (1 - (1+r)^-n)
 */
export function drawdownIncome(
  pot: number,
  realReturn: number,
  yearsTo: number
): number {
  if (realReturn === 0) return pot / yearsTo
  const r = realReturn
  const n = yearsTo
  return (pot * r) / (1 - Math.pow(1 + r, -n))
}

/**
 * Future value (in real terms) of monthly contributions invested until retirement.
 * annualLumps are one-off injections at the month they occur (months from now).
 */
export function redirectPot(
  monthlyAmount: number,
  annualLumps: { atMonth: number; amount: number }[],
  years: number,
  realReturn: number = 0.045
): number {
  const monthlyRate = realReturn / 12
  const totalMonths = years * 12
  let pot = 0

  for (let m = 0; m < totalMonths; m++) {
    pot = pot * (1 + monthlyRate) + monthlyAmount
    const lump = annualLumps.find(l => l.atMonth === m)
    if (lump) pot += lump.amount
  }
  return pot
}
