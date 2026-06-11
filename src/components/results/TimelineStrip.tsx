import type { ResultsData } from './ResultsScreen'

interface Milestone {
  label: string
  sublabel?: string
  year: number
  color: string
}

export function TimelineStrip({ results }: { results: ResultsData }) {
  const { mortgagePayoffDate, retireAge, planToAge, yearsToRetirement, mortgageEnabled, mortgagePaidBeforeRetirement } = results
  const currentYear = new Date().getFullYear()
  const retireYear  = currentYear + yearsToRetirement
  const planToYear  = retireYear + (planToAge - retireAge)

  const milestones: Milestone[] = [
    { label: 'Today', year: currentYear, color: '#6B7280' },
  ]

  if (mortgageEnabled && mortgagePayoffDate) {
    milestones.push({
      label: mortgagePaidBeforeRetirement ? 'Mortgage-free' : 'Mortgage end',
      sublabel: mortgagePayoffDate.getFullYear().toString(),
      year: mortgagePayoffDate.getFullYear(),
      color: mortgagePaidBeforeRetirement ? '#10B981' : '#F59E0B',
    })
  }

  milestones.push({ label: `Retire (${retireAge})`, year: retireYear, color: '#3B82F6' })
  milestones.push({ label: `Plan to ${planToAge}`, year: planToYear, color: '#8B5CF6' })

  const sorted  = [...milestones].sort((a, b) => a.year - b.year)
  const minYear = sorted[0].year
  const maxYear = sorted[sorted.length - 1].year
  const span    = maxYear - minYear || 1

  return (
    <div className="bg-surface border border-line rounded-xl p-4 mb-4">
      <p className="font-semibold text-ink mb-2">Your timeline</p>

      {/* Line + dots */}
      <div className="relative" style={{ height: '120px' }}>
        {/* Horizontal rule sits in the vertical middle */}
        <div className="absolute left-0 right-0 h-px bg-line" style={{ top: '50%' }} />

        {sorted.map((m, i) => {
          const pct  = ((m.year - minYear) / span) * 100
          const above = i % 2 === 0  // even milestones above, odd below

          return (
            <div
              key={i}
              className="absolute flex flex-col items-center"
              style={{ left: `${pct}%`, top: '50%', transform: 'translateX(-50%)' }}
            >
              {/* Label above the line */}
              {above && (
                <div className="absolute bottom-[calc(50%+10px)] flex flex-col items-center w-20"
                  style={{ transform: 'translateY(0)' }}>
                  <span className="text-xs font-medium text-soft text-center leading-tight whitespace-nowrap">{m.label}</span>
                  {m.sublabel && <span className="text-xs text-dim text-center leading-tight">{m.sublabel}</span>}
                </div>
              )}

              {/* Dot */}
              <div
                className="w-3 h-3 rounded-full border-2 border-body z-10 flex-shrink-0"
                style={{ backgroundColor: m.color, marginTop: '-6px' }}
              />

              {/* Label below the line */}
              {!above && (
                <div className="absolute top-[calc(50%+10px)] flex flex-col items-center w-20">
                  <span className="text-xs font-medium text-soft text-center leading-tight whitespace-nowrap">{m.label}</span>
                  {m.sublabel && <span className="text-xs text-dim text-center leading-tight">{m.sublabel}</span>}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Year labels along the bottom */}
      <div className="relative h-4 mt-1">
        {sorted.map((m, i) => {
          const pct = ((m.year - minYear) / span) * 100
          return (
            <span
              key={i}
              className="absolute text-xs text-dim"
              style={{ left: `${pct}%`, transform: 'translateX(-50%)' }}
            >
              {m.year}
            </span>
          )
        })}
      </div>
    </div>
  )
}
