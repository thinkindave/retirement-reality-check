import { useStore } from '../../store/store'
import { NumberInput, CurrencyInput, PercentInput } from '../shared/FormField'

export function Step5Assumptions() {
  const { assumptions, setAssumptions } = useStore()

  const fields = [
    { label: 'CPI inflation',              key: 'cpi' as const,                  pct: true,  hint: "Used to express all values in today's dollars" },
    { label: 'Wage growth',                key: 'wageGrowth' as const,           pct: true,  hint: 'Only used in wage-deflator mode' },
    { label: 'Pension phase real return',  key: 'pensionPhaseRealReturn' as const, pct: true, hint: 'Return on super in drawdown (after fees)' },
    { label: 'Plan to age',                key: 'planToAge' as const,            pct: false, hint: 'Super planned to last to this age' },
    { label: 'SG rate',                    key: 'sgRate' as const,               pct: true,  hint: 'Superannuation Guarantee — 12% from 2025' },
    { label: 'Concessional cap ($/yr)',    key: 'concessionalCap' as const,      pct: false, hint: '$30,000 for 2025–26', dollar: true },
  ] as const

  return (
    <div>
      <p className="text-sm text-soft mb-4">
        Defaults match standard Australian planning assumptions. Most people don't change these.
      </p>
      <div className="space-y-4">
        {fields.map(({ label, key, pct, hint, ...rest }) => {
          const isDollar = 'dollar' in rest && rest.dollar
          return (
            <div key={key} className="flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-ink font-medium">{label}</p>
                <p className="text-xs text-dim">{hint}</p>
              </div>
              <div className="w-28 flex-shrink-0">
                {pct ? (
                  <PercentInput
                    step={0.1}
                    value={((assumptions[key] as number) * 100).toFixed(1)}
                    onChange={e => setAssumptions({ [key]: Number(e.target.value) / 100 })}
                  />
                ) : isDollar ? (
                  <CurrencyInput
                    value={assumptions[key] as number}
                    step={1000}
                    onChange={e => setAssumptions({ [key]: Number(e.target.value) })}
                  />
                ) : (
                  <NumberInput
                    value={assumptions[key] as number}
                    step={1}
                    onChange={e => setAssumptions({ [key]: Number(e.target.value) })}
                  />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
