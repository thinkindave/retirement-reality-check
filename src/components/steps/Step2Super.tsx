import { useState } from 'react'
import { useStore } from '../../store/store'
import type { Person, Assumptions } from '../../store/types'
import { FormField, TextInput, CurrencyInput, PercentInput } from '../shared/FormField'
import type { InvestmentOption } from '../../engine/types'

const OPTION_LABELS: Record<InvestmentOption, string> = {
  highGrowth:   'High Growth (4.5% real)',
  growth:       'Growth (4.0% real)',
  balanced:     'Balanced (3.5% real)',
  conservative: 'Conservative (2.5% real)',
}

function SuperForm({ person, onChange, label, assumptions }: {
  person: Person
  onChange: (p: Partial<Person>) => void
  label: string
  assumptions: Assumptions
}) {
  const sgAnnual  = person.grossIncome * assumptions.sgRate
  const sgMonthly = sgAnnual / 12

  // Salary sacrifice mode: dollar ($/mo) or percent (% of gross)
  const [sacMode, setSacMode] = useState<'dollar' | 'percent'>('dollar')

  const sacMonthly = sacMode === 'dollar'
    ? person.salarySacrificeMonthly
    : (person.grossIncome * person.salarySacrificeMonthly) / 100 / 12

  const sacDisplayVal = sacMode === 'dollar'
    ? person.salarySacrificeMonthly
    : person.grossIncome > 0
      ? (person.salarySacrificeMonthly * 12 / person.grossIncome) * 100
      : 0

  const handleSacChange = (raw: string) => {
    const n = parseFloat(raw) || 0
    const monthly = sacMode === 'dollar' ? n : (person.grossIncome * n) / 100 / 12
    onChange({ salarySacrificeMonthly: monthly })
  }

  const toggleSacMode = () => {
    if (sacMode === 'dollar') {
      setSacMode('percent')
    } else {
      setSacMode('dollar')
    }
  }

  const totalConcessional = sgAnnual + sacMonthly * 12
  const overCap = totalConcessional > assumptions.concessionalCap

  return (
    <div className="bg-elevated rounded-lg p-4 mb-3">
      <p className="text-xs font-semibold text-soft uppercase tracking-wider mb-3">{label}</p>

      <FormField label="Current super balance">
        <CurrencyInput value={person.superBalance} min={0}
          onChange={e => onChange({ superBalance: Number(e.target.value) })} />
      </FormField>

      <FormField label="Fund name (optional)">
        <TextInput value={person.superFund}
          onChange={e => onChange({ superFund: e.target.value })}
          placeholder="e.g. Australian Retirement Trust" />
      </FormField>

      <FormField label="Investment option">
        <select
          value={person.investmentOption}
          onChange={e => onChange({ investmentOption: e.target.value as InvestmentOption })}
          className="w-full bg-elevated border border-line rounded-lg px-3 py-2 text-sm text-ink
            focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent transition-colors"
        >
          {(Object.keys(OPTION_LABELS) as InvestmentOption[]).map(opt => (
            <option key={opt} value={opt} className="bg-elevated">{OPTION_LABELS[opt]}</option>
          ))}
        </select>
      </FormField>

      <FormField label="Salary sacrifice (optional)">
        <div className="flex gap-2 items-start">
          <div className="flex-1">
            {sacMode === 'dollar' ? (
              <CurrencyInput
                value={sacDisplayVal}
                placeholder="0"
                onChange={e => handleSacChange(e.target.value)}
              />
            ) : (
              <PercentInput
                value={sacDisplayVal.toFixed(1)}
                step={0.1}
                placeholder="0"
                onChange={e => handleSacChange(e.target.value)}
              />
            )}
          </div>
          <button
            type="button"
            onClick={toggleSacMode}
            className="px-3 py-2 rounded-lg border border-line text-xs text-soft
              hover:border-accent hover:text-accent bg-surface transition-colors flex-shrink-0"
          >
            {sacMode === 'dollar' ? '$/mo' : '% gross'}
          </button>
        </div>
        <p className="text-xs text-dim mt-1.5">
          SG: ${Math.round(sgMonthly).toLocaleString()}/mo auto-computed
          {sacMode === 'percent' && sacMonthly > 0 && (
            <> · sacrifice ≈ ${Math.round(sacMonthly).toLocaleString()}/mo</>
          )}
        </p>
      </FormField>

      {overCap && (
        <p className="text-xs bg-warn/10 border border-warn/30 text-warn rounded-lg p-3 mt-1">
          Total concessional (${Math.round(totalConcessional).toLocaleString()}) exceeds the
          ${assumptions.concessionalCap.toLocaleString()} cap. If your balance is under $500k
          you may carry forward unused cap from prior years.
        </p>
      )}
      {person.grossIncome > 250_000 && (
        <p className="text-xs bg-accent/10 border border-accent/30 text-accent rounded-lg p-3 mt-2">
          Income over $250k: Division 293 applies — extra 15% tax on concessional contributions (total 30%).
        </p>
      )}
    </div>
  )
}

export function Step2Super() {
  const { householdSize, person1, setPerson1, person2, setPerson2, assumptions } = useStore()

  return (
    <div>
      <p className="text-sm text-soft mb-4">Your super grows in the background — let's see what it becomes.</p>
      <SuperForm
        person={person1} onChange={setPerson1}
        label={householdSize === 2 ? 'Person 1' : 'Your super'}
        assumptions={assumptions}
      />
      {householdSize === 2 && (
        <SuperForm person={person2} onChange={setPerson2} label="Person 2" assumptions={assumptions} />
      )}
    </div>
  )
}
