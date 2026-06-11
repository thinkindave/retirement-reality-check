import { useState, useRef } from 'react'
import { useStore } from './store/store'
import { ScenarioSwitcher } from './components/dev/ScenarioSwitcher'
import { SectionCard } from './components/shared/SectionCard'
import { Step1Household } from './components/steps/Step1Household'
import { Step2Super } from './components/steps/Step2Super'
import { Step3Mortgage } from './components/steps/Step3Mortgage'
import { Step4Lifestyle } from './components/steps/Step4Lifestyle'
import { Step5Assumptions } from './components/steps/Step5Assumptions'
import { ResultsScreen } from './components/results/ResultsScreen'
import { lifestyleCost } from './engine/lifestyle'
import type { InvestmentOption } from './engine/types'

const OPTION_SHORT: Record<InvestmentOption, string> = {
  highGrowth:   'Hi-Growth',
  growth:       'Growth',
  balanced:     'Balanced',
  conservative: 'Conservative',
}

function fmtK(n: number) { return `$${Math.round(n / 1000)}k` }

export default function App() {
  const [openSection, setOpenSection] = useState<number | null>(1)
  const resultsRef = useRef<HTMLDivElement>(null)

  const {
    householdSize, person1, person2, mortgage, budget, assumptions,
    resultsVisible, setResultsVisible, clearData,
  } = useStore()

  const toggle = (n: number) => setOpenSection(prev => prev === n ? null : n)
  const done   = (n: number) => setOpenSection(n < 5 ? n + 1 : null)

  // Completion
  const s1Complete = person1.grossIncome > 0 && person1.age > 0
  const s2Complete = person1.superBalance > 0
  const s4Complete = budget.length > 0
  const canCalculate = s1Complete && s2Complete && s4Complete

  const handleCalculate = () => {
    setResultsVisible(true)
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }

  // Summary lines (shown when section is collapsed and complete)
  const householdSummary = s1Complete
    ? householdSize === 2
      ? `${person1.name || 'Person 1'} ${person1.age}, ${person2.name || 'Partner'} ${person2.age}  ·  Retiring ${person1.retireAge}/${person2.retireAge}  ·  ${fmtK(person1.grossIncome)} + ${fmtK(person2.grossIncome)}`
      : `${person1.name || 'You'}  ·  Age ${person1.age}  ·  Retiring ${person1.retireAge}  ·  ${fmtK(person1.grossIncome)}`
    : undefined

  const superSummary = s2Complete
    ? householdSize === 2
      ? `${person1.name || 'P1'}: ${fmtK(person1.superBalance)} ${OPTION_SHORT[person1.investmentOption]}  ·  ${person2.name || 'P2'}: ${fmtK(person2.superBalance)} ${OPTION_SHORT[person2.investmentOption]}`
      : `${fmtK(person1.superBalance)}  ·  ${OPTION_SHORT[person1.investmentOption]}`
    : undefined

  const mortgageSummary = mortgage.enabled && mortgage.balance > 0
    ? `${fmtK(mortgage.balance)} @ ${(mortgage.annualRate * 100).toFixed(1)}%  ·  ${Math.round(mortgage.remainingTermMonths / 12)} yrs remaining`
    : 'No mortgage'

  const lifestyleSummary = s4Complete
    ? (() => {
        const ls = lifestyleCost(budget)
        return `${fmtK(ls.currentAnnual)}/yr total  ·  Retirement: ${fmtK(ls.retirementAnnual)}/yr`
      })()
    : undefined

  const assumptionsSummary =
    `CPI ${(assumptions.cpi * 100).toFixed(1)}%  ·  Wage ${(assumptions.wageGrowth * 100).toFixed(1)}%  ·  Plan to ${assumptions.planToAge}`

  return (
    <div className="min-h-screen bg-body">
      <header className="bg-surface border-b border-line sticky top-0 z-20 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-accent tracking-tight leading-none">
              Retirement Reality Check
            </h1>
            <p className="text-xs text-dim mt-1">Your data stays in this browser only</p>
          </div>
          <button
            onClick={() => { clearData(); setOpenSection(1); setResultsVisible(false) }}
            className="text-xs text-dim hover:text-danger transition-colors"
          >
            Clear data
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-5 pb-16 space-y-2">

        <SectionCard
          num={1} title="Your Household"
          summary={householdSummary}
          isOpen={openSection === 1}
          isComplete={s1Complete}
          canDone={s1Complete}
          onToggle={() => toggle(1)}
          onDone={() => done(1)}
        >
          <Step1Household />
        </SectionCard>

        <SectionCard
          num={2} title="Superannuation"
          summary={superSummary}
          isOpen={openSection === 2}
          isComplete={s2Complete}
          onToggle={() => toggle(2)}
          onDone={() => done(2)}
        >
          <Step2Super />
        </SectionCard>

        <SectionCard
          num={3} title="Mortgage"
          summary={mortgageSummary}
          isOpen={openSection === 3}
          isComplete={true}
          optional
          onToggle={() => toggle(3)}
          onDone={() => done(3)}
        >
          <Step3Mortgage />
        </SectionCard>

        <SectionCard
          num={4} title="Your Lifestyle"
          summary={lifestyleSummary}
          isOpen={openSection === 4}
          isComplete={s4Complete}
          canDone={s4Complete}
          onToggle={() => toggle(4)}
          onDone={() => done(4)}
        >
          <Step4Lifestyle />
        </SectionCard>

        <SectionCard
          num={5} title="Assumptions"
          summary={assumptionsSummary}
          isOpen={openSection === 5}
          isComplete={true}
          optional
          onToggle={() => toggle(5)}
          onDone={() => done(5)}
        >
          <Step5Assumptions />
        </SectionCard>

        {canCalculate && (
          <button
            onClick={handleCalculate}
            className="w-full py-4 rounded-xl bg-accent text-body font-bold text-base hover:opacity-90 transition-opacity mt-2"
          >
            {resultsVisible ? '↻ Recalculate' : 'Calculate my retirement →'}
          </button>
        )}

        {resultsVisible && (
          <div ref={resultsRef} className="pt-2">
            <ResultsScreen />
          </div>
        )}

      </main>

      {import.meta.env.DEV && <ScenarioSwitcher />}
    </div>
  )
}
