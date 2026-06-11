import { useMemo, useState } from 'react'
import { useStore } from '../../store/store'
import { calcResults } from '../../engine/calcResults'
import type { ResultsData } from '../../engine/types'
import { VerdictSentence } from './VerdictSentence'
import { WhatIfSection } from './WhatIfSection'
import { IncomeVsNeedChart } from './IncomeVsNeedChart'
import { TimelineStrip } from './TimelineStrip'
import { ExportView } from './ExportView'

export type { ResultsData } from '../../engine/types'

export function ResultsScreen() {
  const { person1, person2, householdSize, mortgage, budget, assumptions } = useStore()

  const [whatIfResults, setWhatIfResults] = useState<ResultsData | null>(null)

  const results: ResultsData = useMemo(
    () => calcResults({ person1, person2, householdSize, mortgage, budget, assumptions }),
    [person1, person2, householdSize, mortgage, budget, assumptions]
  )

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <div className="h-px flex-1 bg-line" />
        <span className="text-xs font-semibold text-accent uppercase tracking-widest">Results</span>
        <div className="h-px flex-1 bg-line" />
      </div>

      {person1.retireAge < 60 && (
        <div className="bg-warn/10 border border-warn/30 rounded-xl p-4 mb-4">
          <p className="font-semibold text-warn text-sm">Preservation age warning</p>
          <p className="text-warn/80 text-xs mt-1">
            You've set retirement at {person1.retireAge}, before the preservation age of 60.
            Super cannot be accessed until 60 — you'll need a bridge strategy covering{' '}
            {60 - person1.retireAge} year(s) of living expenses outside super.
            This is not modelled in these projections.
          </p>
        </div>
      )}

      <VerdictSentence results={results} />
      <WhatIfSection
        key={`${results.retireAge}-${Math.round(results.retirementLifestyleCost)}-${Math.round(results.superAtRetirement[0])}`}
        base={results}
        onResultsChange={setWhatIfResults}
      />
      <IncomeVsNeedChart results={whatIfResults ?? results} />
      <TimelineStrip results={whatIfResults ?? results} />
      <ExportView results={results} />

      <div className="p-4 bg-elevated border border-line rounded-xl text-xs text-dim">
        <p className="font-semibold text-soft mb-1">Important</p>
        <p>General information only, not financial advice. Doesn't consider your full circumstances.
        Projections are illustrative; tax and super rules change. Consider advice from a licensed adviser.</p>
        <p className="mt-1">We treat the Age Pension as a backstop, not a plan — it's not modelled here.</p>
      </div>
    </div>
  )
}
