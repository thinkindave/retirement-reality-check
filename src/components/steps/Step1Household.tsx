import { useStore } from '../../store/store'
import type { Person } from '../../store/types'
import { FormField, NumberInput, TextInput, CurrencyInput } from '../shared/FormField'

function PersonForm({ person, onChange, label }: {
  person: Person
  onChange: (p: Partial<Person>) => void
  label: string
}) {
  return (
    <div className="bg-elevated rounded-lg p-4 mb-3">
      <p className="text-xs font-semibold text-soft uppercase tracking-wider mb-3">{label}</p>
      <FormField label="Name (optional)">
        <TextInput value={person.name} onChange={e => onChange({ name: e.target.value })} placeholder="e.g. Alex" />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Current age">
          <NumberInput value={person.age} min={18} max={80}
            onChange={e => onChange({ age: Number(e.target.value) })} />
        </FormField>
        <FormField label="Retirement age">
          <NumberInput value={person.retireAge} min={55} max={75}
            onChange={e => onChange({ retireAge: Number(e.target.value) })} />
        </FormField>
      </div>
      <FormField label="Gross annual income" hint="Total salary before tax and super">
        <CurrencyInput value={person.grossIncome} min={0}
          onChange={e => onChange({ grossIncome: Number(e.target.value) })} />
      </FormField>
      {person.retireAge < 60 && (
        <p className="text-xs bg-warn/10 border border-warn/30 text-warn rounded-lg p-3 mt-1">
          Preservation age is 60. Retiring before 60 means a bridge strategy is needed to cover{' '}
          {60 - person.retireAge} year(s) of expenses outside super.
        </p>
      )}
    </div>
  )
}

export function Step1Household() {
  const { householdSize, setHouseholdSize, person1, setPerson1, person2, setPerson2 } = useStore()

  return (
    <div>
      <p className="text-sm text-soft mb-4">Tell us who's planning — we'll run the numbers for each person.</p>

      <div className="flex gap-2 mb-4">
        {([1, 2] as const).map(size => (
          <button key={size} onClick={() => setHouseholdSize(size)}
            className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
              ${householdSize === size
                ? 'bg-accent text-body border-accent'
                : 'bg-elevated text-soft border-line hover:border-soft'}`}>
            {size === 1 ? 'Just me' : 'Couple'}
          </button>
        ))}
      </div>

      <PersonForm person={person1} onChange={setPerson1} label={householdSize === 2 ? 'Person 1' : 'You'} />
      {householdSize === 2 && (
        <PersonForm person={person2} onChange={setPerson2} label="Person 2" />
      )}
    </div>
  )
}
