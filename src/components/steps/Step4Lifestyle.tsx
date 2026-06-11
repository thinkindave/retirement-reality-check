import { useState } from 'react'
import { useStore } from '../../store/store'
import { DEFAULT_BUDGET_TEMPLATE, DEFAULT_QUICK_BUDGET } from '../../store/defaults'
import type { BudgetCategory, CategoryTag, ExpensePeriod } from '../../engine/types'
import { lifestyleCost } from '../../engine/lifestyle'
import { CurrencyInput } from '../shared/FormField'

// ─── Period helpers ───────────────────────────────────────────────────────────

const PERIOD_LABELS: Record<ExpensePeriod, string> = {
  monthly:     '/mo',
  weekly:      '/wk',
  fortnightly: '/fn',
  annual:      '/yr',
}

function toMonthly(period: ExpensePeriod, val: number): number {
  switch (period) {
    case 'monthly':     return val
    case 'weekly':      return val * 52 / 12
    case 'fortnightly': return val * 26 / 12
    case 'annual':      return val / 12
  }
}

function fromMonthly(period: ExpensePeriod, monthly: number): number {
  switch (period) {
    case 'monthly':     return monthly
    case 'weekly':      return monthly * 12 / 52
    case 'fortnightly': return monthly * 12 / 26
    case 'annual':      return monthly * 12
  }
}

// ─── Tag config ───────────────────────────────────────────────────────────────

const TAG_CONFIG: Record<CategoryTag, { label: string; classes: string }> = {
  ends:      { label: 'Ends',      classes: 'bg-danger/10 text-danger border border-danger/20' },
  continues: { label: 'Continues', classes: 'bg-accent/10 text-accent border border-accent/20' },
  changes:   { label: 'Changes',   classes: 'bg-warn/10 text-warn border border-warn/20' },
}

// ─── Quick mode bucket descriptions ──────────────────────────────────────────

const QUICK_META: Record<string, string> = {
  'q-mortgage-savings': 'Mortgage, savings & income protection',
  'q-housing':          'Home insurance & maintenance',
  'q-living':           'Groceries, transport, dining, utilities & clothing',
  'q-family-health':    'Kids, healthcare & health insurance',
  'q-lifestyle':        'Holidays, subscriptions & gifts',
}

// ─── Quick bucket row ─────────────────────────────────────────────────────────

function QuickBucketRow({ cat, onChange }: {
  cat: BudgetCategory
  onChange: (c: BudgetCategory) => void
}) {
  const cfg  = TAG_CONFIG[cat.tag]
  const desc = QUICK_META[cat.id] ?? ''

  return (
    <div className="border border-line rounded-lg mb-3 bg-elevated overflow-hidden">
      <div className="px-3 pt-3 pb-2">
        <div className="flex items-center gap-2 mb-0.5">
          <span className={`text-xs px-2 py-0.5 rounded flex-shrink-0 ${cfg.classes}`}>{cfg.label}</span>
          <span className="text-sm font-semibold text-ink">{cat.name}</span>
        </div>
        {desc && <p className="text-xs text-dim mt-0.5">{desc}</p>}
      </div>

      <div className="px-3 pb-3 flex items-end gap-2">
        {/* Now */}
        <div className="flex-1">
          <p className="text-xs text-soft uppercase tracking-wide mb-1.5">Now /mo</p>
          <CurrencyInput
            value={cat.monthlyAmount}
            onChange={e => onChange({ ...cat, monthlyAmount: parseFloat(e.target.value) || 0 })}
          />
        </div>

        <span className="text-dim text-sm pb-2">→</span>

        {/* Retirement */}
        <div className="flex-1">
          <p className="text-xs text-soft uppercase tracking-wide mb-1.5">Retirement /mo</p>
          {cat.tag === 'changes' ? (
            <CurrencyInput
              value={cat.retirementAmount ?? cat.monthlyAmount}
              onChange={e => onChange({ ...cat, retirementAmount: parseFloat(e.target.value) || 0 })}
            />
          ) : cat.tag === 'ends' ? (
            <div className="flex items-center h-[38px] px-3 rounded-lg border border-danger/30 bg-danger/5">
              <span className="text-sm font-semibold text-danger">$0</span>
              <span className="text-xs text-danger/60 ml-1.5">drops off</span>
            </div>
          ) : (
            <div className="flex items-center h-[38px] px-3 rounded-lg border border-accent/30 bg-accent/5">
              <span className="text-xs text-accent">same as now</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Detailed category row ─────────────────────────────────────────────────────────

function CategoryRow({ cat, onChange, onRemove }: {
  cat: BudgetCategory
  onChange: (c: BudgetCategory) => void
  onRemove: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const period: ExpensePeriod = cat.period ?? 'monthly'
  const cfg = TAG_CONFIG[cat.tag]

  const displayAmount    = Math.round(fromMonthly(period, cat.monthlyAmount))
  const retDisplayAmount = Math.round(fromMonthly(period, cat.retirementAmount ?? cat.monthlyAmount))

  return (
    <div className="border border-line rounded-lg mb-2 bg-elevated overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <input
          className="flex-1 bg-transparent text-sm text-ink outline-none min-w-0 placeholder:text-dim"
          value={cat.name}
          onChange={e => onChange({ ...cat, name: e.target.value })}
          placeholder="Category name"
        />
        <div className="flex items-stretch rounded border border-line bg-surface overflow-hidden focus-within:ring-1 focus-within:ring-accent flex-shrink-0 w-24">
          <span className="flex items-center px-2 text-xs text-dim border-r border-line select-none">$</span>
          <input
            type="text"
            inputMode="numeric"
            className="flex-1 bg-transparent px-1.5 py-1.5 text-sm text-ink outline-none min-w-0 w-0"
            value={displayAmount > 0 ? displayAmount.toLocaleString() : ''}
            placeholder="0"
            onFocus={e => requestAnimationFrame(() => e.target.select())}
            onChange={e => {
              const n = parseFloat(e.target.value.replace(/,/g, '')) || 0
              onChange({ ...cat, monthlyAmount: toMonthly(period, n) })
            }}
          />
        </div>
        <select
          value={period}
          onChange={e => onChange({ ...cat, period: e.target.value as ExpensePeriod })}
          className="flex-shrink-0 bg-surface border border-line rounded text-xs text-soft py-1.5 px-1
            focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer"
        >
          {(Object.entries(PERIOD_LABELS) as [ExpensePeriod, string][]).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <button
          onClick={() => setExpanded(x => !x)}
          className={`flex-shrink-0 text-xs px-2 py-1 rounded ${cfg.classes} whitespace-nowrap`}
        >
          {cfg.label}
        </button>
        <button onClick={onRemove} className="text-dim hover:text-danger text-base leading-none flex-shrink-0" aria-label="Remove">×</button>
      </div>

      {expanded && (
        <div className="px-3 pb-3 border-t border-line/50 pt-3 space-y-3">
          <p className="text-xs text-dim">What happens to this expense at retirement?</p>
          <div className="flex gap-2">
            {(Object.keys(TAG_CONFIG) as CategoryTag[]).map(tag => (
              <button key={tag} onClick={() => onChange({ ...cat, tag })}
                className={`flex-1 text-xs py-1.5 rounded transition-colors ${
                  cat.tag === tag ? TAG_CONFIG[tag].classes : 'bg-surface text-soft border border-line hover:border-soft'
                }`}>
                {TAG_CONFIG[tag].label}
              </button>
            ))}
          </div>
          {cat.tag === 'changes' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-soft flex-shrink-0">Retirement amount:</span>
              <div className="flex items-stretch rounded border border-line bg-surface overflow-hidden focus-within:ring-1 focus-within:ring-accent w-28 flex-shrink-0">
                <span className="flex items-center px-2 text-xs text-dim border-r border-line select-none">$</span>
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 bg-transparent px-2 py-1 text-sm text-ink outline-none min-w-0"
                  value={retDisplayAmount > 0 ? retDisplayAmount.toLocaleString() : ''}
                  placeholder="0"
                  onFocus={e => requestAnimationFrame(() => e.target.select())}
                  onChange={e => {
                    const n = parseFloat(e.target.value.replace(/,/g, '')) || 0
                    onChange({ ...cat, retirementAmount: toMonthly(period, n) })
                  }}
                />
              </div>
              <span className="text-xs text-dim">{PERIOD_LABELS[period]}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Step 4 ───────────────────────────────────────────────────────────────────

export function Step4Lifestyle() {
  const { budget, setBudget, assumptions, householdSize } = useStore()

  // Detect mode from stored budget: quick buckets all start with 'q-'
  const isQuickBudget = budget.length > 0 && budget[0].id.startsWith('q-')
  const [mode, setMode] = useState<'quick' | 'detailed'>(isQuickBudget ? 'quick' : 'detailed')

  const switchMode = (next: 'quick' | 'detailed') => {
    if (next === mode) return
    setBudget(next === 'quick' ? DEFAULT_QUICK_BUDGET : DEFAULT_BUDGET_TEMPLATE)
    setMode(next)
  }

  const updateCat = (id: string, cat: BudgetCategory) =>
    setBudget(budget.map(c => c.id === id ? cat : c))
  const removeCat = (id: string) =>
    setBudget(budget.filter(c => c.id !== id))
  const addCat = () =>
    setBudget([...budget, { id: `custom-${Date.now()}`, name: '', monthlyAmount: 0, tag: 'continues', period: 'monthly' }])

  const summary        = lifestyleCost(budget)
  const asfa           = householdSize === 2 ? assumptions.asfaComfortableCouple : assumptions.asfaComfortableSingle
  const asfaLabel      = householdSize === 2 ? 'ASFA comfortable couple' : 'ASFA comfortable single'
  const currentMonthly = Math.round(summary.currentAnnual / 12)
  const retireMonthly  = Math.round(summary.retirementAnnual / 12)

  return (
    <div>
      <p className="text-sm text-soft mb-4">
        Tag each expense to reveal what retirement actually costs — the real number, not a guess.
      </p>

      {/* Mode toggle */}
      <div className="flex gap-2 mb-1">
        {(['quick', 'detailed'] as const).map(m => (
          <button key={m} onClick={() => switchMode(m)}
            className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
              mode === m
                ? 'bg-accent text-body border-accent'
                : 'bg-elevated text-soft border-line hover:border-soft'
            }`}>
            {m === 'quick' ? 'Quick' : 'Detailed'}
          </button>
        ))}
      </div>
      <p className="text-xs text-dim mb-4">
        {mode === 'quick'
          ? 'Five broad buckets. Switch to Detailed to itemise every expense.'
          : 'Full category list. Switching back to Quick resets to defaults.'}
      </p>

      {mode === 'quick' ? (
        <>
          {budget.map(cat => (
            <QuickBucketRow key={cat.id} cat={cat} onChange={c => updateCat(cat.id, c)} />
          ))}
          <button
            onClick={() => setBudget(DEFAULT_QUICK_BUDGET)}
            className="w-full py-2 border border-dashed border-line rounded-lg text-xs text-dim hover:text-soft transition-colors mb-4"
          >
            Reset to defaults
          </button>
        </>
      ) : (
        <>
          {budget.map(cat => (
            <CategoryRow
              key={cat.id}
              cat={cat}
              onChange={c => updateCat(cat.id, c)}
              onRemove={() => removeCat(cat.id)}
            />
          ))}
          <div className="flex gap-2 mt-2 mb-4">
            <button onClick={addCat}
              className="flex-1 py-2 border border-dashed border-line rounded-lg text-sm text-dim hover:border-soft hover:text-soft transition-colors">
              + Add category
            </button>
            <button onClick={() => setBudget(DEFAULT_BUDGET_TEMPLATE)}
              className="py-2 px-4 border border-line rounded-lg text-xs text-dim hover:text-soft transition-colors">
              Reset
            </button>
          </div>
        </>
      )}

      {/* Summary */}
      <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
        <div className="flex justify-between items-baseline mb-2">
          <span className="text-sm text-soft">Current spend</span>
          <div className="text-right">
            <span className="font-semibold text-ink">${currentMonthly.toLocaleString()}/mo</span>
            <span className="text-xs text-dim ml-2">${summary.currentAnnual.toLocaleString()}/yr</span>
          </div>
        </div>
        <div className="flex justify-between items-baseline mb-2">
          <span className="text-sm font-semibold text-accent">Retirement lifestyle</span>
          <div className="text-right">
            <span className="text-xl font-bold text-accent">${retireMonthly.toLocaleString()}/mo</span>
            <span className="text-xs text-dim ml-2">${summary.retirementAnnual.toLocaleString()}/yr</span>
          </div>
        </div>
        <div className="flex justify-between items-baseline text-xs text-dim border-t border-line/40 pt-2">
          <span>{asfaLabel} benchmark</span>
          <span>${Math.round(asfa / 12).toLocaleString()}/mo · ${asfa.toLocaleString()}/yr</span>
        </div>
      </div>
    </div>
  )
}
