import { useState, useMemo, useEffect } from 'react'
import { useStore } from '../../store/store'
import { calcResults } from '../../engine/calcResults'
import type { ResultsData } from './ResultsScreen'

function fmt(n: number) { return `$${Math.round(Math.abs(n) / 1000)}k` }
function fmtFull(n: number) { return `$${Math.round(n).toLocaleString()}` }

// ─── Shared slider row ────────────────────────────────────────────────────────

function SliderRow({ label, display, displayClass, min, max, step, value, onChange, minLabel, maxLabel }: {
  label: string
  display: string
  displayClass: string
  min: number; max: number; step: number
  value: number
  onChange: (n: number) => void
  minLabel: string; maxLabel: string
}) {
  return (
    <div className="mb-4">
      <div className="flex justify-between items-baseline text-xs mb-1.5">
        <span className="text-soft uppercase tracking-wide">{label}</span>
        <span className={`font-semibold ${displayClass}`}>{display}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-accent cursor-pointer"
      />
      <div className="flex justify-between text-xs text-dim mt-0.5">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  )
}

// ─── What-if section ──────────────────────────────────────────────────────────

interface Props {
  base: ResultsData
  onResultsChange: (r: ResultsData | null) => void
}

export function WhatIfSection({ base, onResultsChange }: Props) {
  const { person1, person2, householdSize, mortgage, assumptions } = useStore()

  const baseLifestyle  = Math.round(base.retirementLifestyleCost / 1000) * 1000
  const minRetireAge   = Math.max(60, person1.age + 1)
  const lifestyleMin   = Math.max(10_000, Math.floor(baseLifestyle * 0.5 / 5000) * 5000)
  const lifestyleMax   = Math.ceil(baseLifestyle * 2.0 / 5000) * 5000

  const [retireAge,       setRetireAge]       = useState(base.retireAge)
  const [lifestyleAnnual, setLifestyleAnnual] = useState(baseLifestyle)
  const [extraMonthly,    setExtraMonthly]    = useState(0)

  const changed  = retireAge !== base.retireAge || lifestyleAnnual !== baseLifestyle || extraMonthly !== 0
  const ageDelta = retireAge - base.retireAge
  const lyDelta  = lifestyleAnnual - baseLifestyle

  // Compute full ResultsData so chart + timeline can consume it
  const whatIfData: ResultsData | null = useMemo(() => {
    try {
      return calcResults(
        { person1, person2, householdSize, mortgage, budget: [], assumptions },
        {
          retireAge,
          retirementLifestyleCostOverride: lifestyleAnnual,
          extraAnnualContribs: extraMonthly * 12,
        }
      )
    } catch { return null }
  }, [retireAge, lifestyleAnnual, extraMonthly, person1, person2, householdSize, mortgage, assumptions])

  // Emit to parent — null when sliders are at base (so parent uses exact base results)
  useEffect(() => {
    onResultsChange(changed ? whatIfData : null)
    return () => onResultsChange(null)
  // onResultsChange is a stable setState — safe to omit
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changed, whatIfData])

  const surplus      = whatIfData ? whatIfData.totalRetirementIncome[0] - lifestyleAnnual : 0
  const worstSurplus = whatIfData ? whatIfData.totalRetirementIncome[1] - lifestyleAnnual : 0
  const incBase      = whatIfData?.totalRetirementIncome[0] ?? 0

  const reset = () => { setRetireAge(base.retireAge); setLifestyleAnnual(baseLifestyle); setExtraMonthly(0) }

  return (
    <div className="bg-surface border border-line rounded-xl p-4 mb-4">
      <p className="font-semibold text-ink mb-0.5">What if?</p>
      <p className="text-xs text-dim mb-4">Drag the sliders — the chart and timeline update live.</p>

      <SliderRow
        label="Retire at"
        display={`Age ${retireAge}${ageDelta !== 0 ? ` (${ageDelta < 0 ? `${Math.abs(ageDelta)} yrs earlier` : `${ageDelta} yrs later`})` : ''}`}
        displayClass={ageDelta < 0 ? 'text-warn' : ageDelta > 0 ? 'text-accent' : 'text-ink'}
        min={minRetireAge} max={75} step={1}
        value={retireAge} onChange={setRetireAge}
        minLabel={`${minRetireAge}`} maxLabel="75"
      />

      <SliderRow
        label="Annual lifestyle spend"
        display={`${fmtFull(lifestyleAnnual)}/yr${lyDelta !== 0 ? ` (${lyDelta > 0 ? '+' : ''}${fmt(lyDelta)})` : ''}`}
        displayClass={lyDelta > 0 ? 'text-warn' : lyDelta < 0 ? 'text-accent' : 'text-ink'}
        min={lifestyleMin} max={lifestyleMax} step={1000}
        value={lifestyleAnnual} onChange={setLifestyleAnnual}
        minLabel={fmt(lifestyleMin)} maxLabel={fmt(lifestyleMax)}
      />

      <SliderRow
        label="Extra super contributions"
        display={extraMonthly === 0 ? 'None' : `$${extraMonthly.toLocaleString()}/mo`}
        displayClass={extraMonthly > 0 ? 'text-accent' : 'text-ink'}
        min={0} max={2000} step={100}
        value={extraMonthly} onChange={setExtraMonthly}
        minLabel="None" maxLabel="$2,000/mo"
      />

      {/* Mini verdict */}
      <div className={`rounded-lg p-3 border ${surplus >= 0 ? 'bg-accent/10 border-accent/20' : 'bg-danger/10 border-danger/20'}`}>
        {surplus >= 0 ? (
          <p className="text-sm text-ink leading-relaxed">
            Retired at {retireAge}, your super sustains{' '}
            <span className="font-semibold">{fmt(incBase)}/yr</span> to age {assumptions.planToAge}.
            {' '}Against {fmtFull(lifestyleAnnual)}/yr that's{' '}
            <span className="font-semibold text-accent">{fmt(surplus)}/yr headroom</span>
            {worstSurplus >= 0
              ? ` — ${fmt(worstSurplus)}/yr even in bad markets.`
              : ", though a bad-market scenario is roughly breakeven."}
          </p>
        ) : (
          <p className="text-sm text-ink leading-relaxed">
            Retired at {retireAge}, super sustains{' '}
            <span className="font-semibold">{fmt(incBase)}/yr</span> but{' '}
            {fmtFull(lifestyleAnnual)}/yr lifestyle leaves a{' '}
            <span className="font-semibold text-danger">{fmt(Math.abs(surplus))}/yr shortfall</span>.
            {' '}Super runs out before age {assumptions.planToAge}.
          </p>
        )}
      </div>

      {changed && (
        <button onClick={reset} className="mt-2 text-xs text-dim hover:text-soft transition-colors">
          ↩ Reset to your inputs
        </button>
      )}
    </div>
  )
}
