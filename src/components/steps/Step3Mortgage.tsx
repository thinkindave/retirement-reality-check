import { useStore } from '../../store/store'
import { FormField, NumberInput, CurrencyInput, PercentInput } from '../shared/FormField'

export function Step3Mortgage() {
  const { mortgage, setMortgage } = useStore()

  return (
    <div>
      <p className="text-sm text-soft mb-4">
        When the mortgage ends, that freed cash is powerful — let's find the date.
      </p>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setMortgage({ enabled: true })}
          className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
            ${mortgage.enabled
              ? 'bg-accent text-body border-accent'
              : 'bg-elevated text-soft border-line hover:border-soft'}`}
        >
          I have a mortgage
        </button>
        <button
          onClick={() => setMortgage({ enabled: false })}
          className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
            ${!mortgage.enabled
              ? 'bg-accent text-body border-accent'
              : 'bg-elevated text-soft border-line hover:border-soft'}`}
        >
          Renting / paid off
        </button>
      </div>

      {mortgage.enabled && (
        <div className="bg-elevated rounded-lg p-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Loan balance">
              <CurrencyInput value={mortgage.balance} min={0}
                onChange={e => setMortgage({ balance: Number(e.target.value) })} />
            </FormField>
            <FormField label="Interest rate">
              <PercentInput
                value={(mortgage.annualRate * 100).toFixed(2)} min={0} max={20} step={0.01}
                onChange={e => setMortgage({ annualRate: Number(e.target.value) / 100 })}
              />
            </FormField>
            <FormField label="Years remaining">
              <NumberInput
                value={Math.round(mortgage.remainingTermMonths / 12)} min={1} max={30}
                onChange={e => setMortgage({ remainingTermMonths: Number(e.target.value) * 12 })}
              />
            </FormField>
            <FormField label="Offset balance">
              <CurrencyInput value={mortgage.offsetBalance} min={0} placeholder="0"
                onChange={e => setMortgage({ offsetBalance: Number(e.target.value) })} />
            </FormField>
          </div>
          <FormField label="Extra monthly offset payment" hint="Regular lump sums — salary sweep, round-ups, etc.">
            <CurrencyInput value={mortgage.extraMonthly} min={0} placeholder="0"
              onChange={e => setMortgage({ extraMonthly: Number(e.target.value) })} />
          </FormField>
        </div>
      )}
    </div>
  )
}
