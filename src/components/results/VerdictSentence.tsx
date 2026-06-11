import type { ResultsData } from './ResultsScreen'
import { TooltipValue } from '../shared/TooltipValue'

function fmt(n: number) { return `$${Math.round(n / 1000)}k` }

export function VerdictSentence({ results }: { results: ResultsData }) {
  const { superAtRetirement, totalRetirementIncome, retirementLifestyleCost, mortgagePayoffDate, mortgagePaidBeforeRetirement, retireAge, planToAge } = results
  const [base, pess] = totalRetirementIncome
  const surplus      = base - retirementLifestyleCost
  const worstSurplus = pess - retirementLifestyleCost

  const mortgageLine = mortgagePaidBeforeRetirement && mortgagePayoffDate
    ? `Mortgage-free by ${mortgagePayoffDate.getFullYear()}. `
    : ''

  return (
    <div className="bg-accent/10 border border-accent/20 rounded-xl p-5 mb-4">
      <p className="text-xs font-semibold text-accent uppercase tracking-wider mb-2">The verdict</p>

      {/* Headline sentence */}
      <p className="text-base font-semibold text-ink leading-relaxed mb-3">
        {mortgageLine}Retired at {retireAge}, your super pot can sustain{' '}
        <TooltipValue
          value={fmt(base) + '/yr'}
          assumption={`Base projection: ${fmt(superAtRetirement[0])} super pot, drawn down over ${planToAge - retireAge} years at 4.0% real return.`}
        />{' '}
        tax-free to age {planToAge}. Your retirement lifestyle costs{' '}
        <TooltipValue
          value={fmt(retirementLifestyleCost) + '/yr'}
          assumption="Sum of continues and changes budget categories, annualised. Excludes mortgage, savings, and other ends categories."
        />.
      </p>

      {/* Surplus / shortfall explanation */}
      {surplus > 0 ? (
        <p className="text-sm text-soft leading-relaxed mb-3">
          Your lifestyle costs {fmt(surplus)}/yr less than your sustainable withdrawal rate — which means
          your super draws down slower than modelled and outlasts age {planToAge} with significant headroom.
          That gap isn't cash to spend freely; it's options:{' '}
          <span className="text-ink">retire earlier, spend more in your active years, or leave an estate.</span>
          {worstSurplus > 0
            ? ` Even in a bad-market scenario you're ${fmt(worstSurplus)}/yr above your lifestyle.`
            : " In a bad-market scenario it’s roughly breakeven — a buffer worth keeping."}
        </p>
      ) : (
        <p className="text-sm text-soft leading-relaxed mb-3">
          Your projected income falls short of your lifestyle by{' '}
          <span className="text-danger font-semibold">{fmt(Math.abs(surplus))}/yr</span>.
          At this spending rate your super runs out before age {planToAge}.
          Consider boosting contributions, adjusting your retirement age, or trimming your retirement lifestyle spend.
        </p>
      )}

      {/* What's not included */}
      <p className="text-xs text-dim border-t border-line/30 pt-3">
        Not factored in: non-super assets (property, shares), Age Pension entitlements,
        or aged care costs — which can be substantial from your mid-80s.
      </p>
    </div>
  )
}
