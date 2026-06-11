import type { MortgageSimInput, MortgageSimResult, PhantomEvent } from './types'

function amortisedPayment(balance: number, annualRate: number, termMonths: number): number {
  const r = annualRate / 12
  if (r === 0) return balance / termMonths
  return (balance * r) / (1 - Math.pow(1 + r, -termMonths))
}

export function mortgageSim(input: MortgageSimInput): MortgageSimResult {
  const { balance, annualRate, remainingTermMonths, offsetBalance, extraMonthly, phantomEvents, rateEvents } = input

  let bal = balance
  let offset = offsetBalance
  let currentRate = annualRate
  let pmt = amortisedPayment(bal, currentRate, remainingTermMonths)
  let totalInterest = 0
  let month = 0
  const maxMonths = remainingTermMonths + 1 // cap at original term
  let clearedViaBal = false

  while (bal > offset && month < maxMonths) {
    const rateEvent = rateEvents.find(e => e.atMonth === month)
    if (rateEvent) {
      currentRate = rateEvent.newAnnualRate
      if (!rateEvent.holdRepayment) {
        const remaining = remainingTermMonths - month
        pmt = amortisedPayment(bal - offset, currentRate, remaining)
      }
    }

    const phantom = phantomEvents.find(e => e.month === month)?.amount ?? 0
    const interest = Math.max(bal - offset, 0) * (currentRate / 12)
    totalInterest += interest
    bal = bal + interest - pmt
    offset += extraMonthly + phantom
    month++

    if (bal <= 0) { clearedViaBal = true; break }
  }

  // When offset overtook balance (loop exited via while condition), the loan was
  // cleared during the last payment iteration. Report the last payment month index.
  // When balance hit zero (standard amortisation), month already equals total payments.
  const payoffMonths = clearedViaBal ? month : month - 1

  return {
    payoffMonths,
    totalInterest,
    freedMonthlyCash: pmt + extraMonthly,
  }
}

/**
 * Enumerates fortnightly pay dates from anchorDate for `years` years.
 * Returns phantom events for months that contain 3 fortnightly pays.
 * Month index is relative to anchorDate's month.
 */
export function phantomCalendar(
  anchorDate: Date,
  sweepAmount: number,
  years: number
): PhantomEvent[] {
  if (sweepAmount === 0) return []

  const events: PhantomEvent[] = []
  const MS_PER_FORTNIGHT = 14 * 24 * 60 * 60 * 1000
  const totalMs = years * 365.25 * 24 * 60 * 60 * 1000

  // Count pays per calendar month
  const paysByMonthKey = new Map<string, number>()
  let t = anchorDate.getTime()
  const end = t + totalMs
  while (t <= end) {
    const d = new Date(t)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    paysByMonthKey.set(key, (paysByMonthKey.get(key) ?? 0) + 1)
    t += MS_PER_FORTNIGHT
  }

  // For each month with 3 pays, compute the month index from anchorDate
  const anchorYear = anchorDate.getFullYear()
  const anchorMonth = anchorDate.getMonth()

  for (const [key, count] of paysByMonthKey) {
    if (count >= 3) {
      const [yr, mo] = key.split('-').map(Number)
      const monthIndex = (yr - anchorYear) * 12 + (mo - anchorMonth)
      if (monthIndex >= 0) {
        events.push({ month: monthIndex, amount: sweepAmount })
      }
    }
  }

  return events.sort((a, b) => a.month - b.month)
}
