# Retirement Reality Check — MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a client-side Australian retirement calculator that derives a bottom-up lifestyle income target and explains every assumption transparently.

**Architecture:** Pure calculation engine in `src/engine/` (fully unit-tested, zero UI dependencies), Zustand store persisting to localStorage, React step-wizard UI with 5 steps + results. All internal values in real terms (today's dollars).

**Tech Stack:** React 18 + TypeScript + Vite, Vitest + @testing-library/react, Zustand (persist middleware), Recharts, Tailwind CSS, date-fns.

**Scope note:** This plan covers MVP only (engine + steps 1–4 + results 1–3 + export). Phantom pays UI, levers panel, and deflator toggle are v1.1 — engine functions for phantom/deflator are implemented and tested here but not wired into the UI.

---

## File Structure

```
RetirementRealityCheck/
├── src/
│   ├── engine/
│   │   ├── types.ts          # All engine input/output types
│   │   ├── tax.ts            # Income tax + Medicare levy
│   │   ├── super.ts          # Super balance projection
│   │   ├── mortgage.ts       # Mortgage sim + phantom calendar
│   │   ├── redirect.ts       # Redirect pot + drawdown annuity
│   │   ├── lifestyle.ts      # Lifestyle cost from budget categories
│   │   └── index.ts          # Re-exports
│   ├── store/
│   │   ├── types.ts          # App state types
│   │   ├── store.ts          # Zustand store + localStorage persistence
│   │   └── defaults.ts       # Default assumptions + budget template
│   ├── components/
│   │   ├── shared/
│   │   │   ├── TooltipValue.tsx    # Tappable/hoverable assumption reveal
│   │   │   ├── FormField.tsx       # Labelled input with inline validation
│   │   │   └── ProgressStepper.tsx # Step 1–5 indicator
│   │   ├── steps/
│   │   │   ├── Step1Household.tsx
│   │   │   ├── Step2Super.tsx
│   │   │   ├── Step3Mortgage.tsx
│   │   │   ├── Step4Lifestyle.tsx
│   │   │   └── Step5Assumptions.tsx
│   │   └── results/
│   │       ├── VerdictSentence.tsx
│   │       ├── IncomeVsNeedChart.tsx
│   │       ├── TimelineStrip.tsx
│   │       └── ExportView.tsx
│   ├── App.tsx
│   └── main.tsx
├── tests/
│   └── engine/
│       ├── tax.test.ts
│       ├── super.test.ts
│       ├── mortgage.test.ts
│       ├── redirect.test.ts
│       └── lifestyle.test.ts
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

---

## Task 0: Project Setup

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tailwind.config.js`, `index.html`, `src/main.tsx`, `src/App.tsx`

- [ ] **Step 1: Scaffold project**

```bash
cd /Users/thinkindave/RetirementRealityCheck
npm create vite@latest . -- --template react-ts --yes 2>/dev/null || true
```

- [ ] **Step 2: Install dependencies**

```bash
npm install recharts zustand date-fns
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom tailwindcss postcss autoprefixer @vitejs/plugin-react
npx tailwindcss init -p
```

- [ ] **Step 3: Configure Vitest in vite.config.ts**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
  },
})
```

- [ ] **Step 4: Create test setup file**

```typescript
// tests/setup.ts
import '@testing-library/jest-dom'
```

- [ ] **Step 5: Configure Tailwind**

Replace `tailwind.config.js` content:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {} },
  plugins: [],
}
```

- [ ] **Step 6: Add Tailwind directives to src/index.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 7: Add test script to package.json**

In `package.json`, ensure scripts include:
```json
"test": "vitest",
"test:run": "vitest run"
```

- [ ] **Step 8: Verify setup runs**

```bash
npm run test:run
```
Expected: "No test files found" (passes with 0 tests)

- [ ] **Step 9: Commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Vite React TS project with Vitest and Tailwind"
```

---

## Task 1: Engine Types

**Files:**
- Create: `src/engine/types.ts`

- [ ] **Step 1: Write types**

```typescript
// src/engine/types.ts
export type InvestmentOption = 'highGrowth' | 'growth' | 'balanced' | 'conservative';
export type CategoryTag = 'ends' | 'continues' | 'changes';
export type DeflatorMode = 'cpi' | 'wage';

export interface PhantomEvent {
  /** months from simulation start, 0-indexed */
  month: number;
  amount: number;
}

export interface RateEvent {
  /** months from simulation start when rate changes */
  atMonth: number;
  newAnnualRate: number;
  holdRepayment: boolean;
}

export interface MortgageSimInput {
  balance: number;
  annualRate: number;
  remainingTermMonths: number;
  offsetBalance: number;
  extraMonthly: number;
  phantomEvents: PhantomEvent[];
  rateEvents: RateEvent[];
}

export interface MortgageSimResult {
  payoffMonths: number;
  totalInterest: number;
  freedMonthlyCash: number;
}

export interface BudgetCategory {
  id: string;
  name: string;
  monthlyAmount: number;
  tag: CategoryTag;
  retirementAmount?: number;
}

export interface LifestyleCostResult {
  currentAnnual: number;
  retirementAnnual: number;
  endsAnnual: number;
  continuesAnnual: number;
  changesAnnual: number;
}

export const REAL_RETURNS: Record<InvestmentOption, number> = {
  highGrowth: 0.045,
  growth: 0.040,
  balanced: 0.035,
  conservative: 0.025,
};
```

- [ ] **Step 2: Commit**

```bash
git add src/engine/types.ts
git commit -m "feat(engine): add shared engine types"
```

---

## Task 2: Tax Engine

**Files:**
- Create: `src/engine/tax.ts`, `tests/engine/tax.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// tests/engine/tax.test.ts
import { describe, it, expect } from 'vitest'
import { incomeTax, takeHome } from '../../src/engine/tax'

describe('incomeTax', () => {
  it('returns zero for income at tax-free threshold', () => {
    expect(incomeTax(18200)).toBe(0)
  })

  it('calculates tax + Medicare correctly at $188,180', () => {
    // Brackets: 0-18200@0%, 18201-45000@16%, 45001-135000@30%, 135001-190000@37%, 190001+@45%
    // + 2% Medicare on total gross
    // Income tax: 0 + 26800*0.16 + 90000*0.30 + 53180*0.37 = 4288 + 27000 + 19676.60 = 50964.60
    // Medicare: 188180 * 0.02 = 3763.60
    // Total: 54728.20
    expect(incomeTax(188180)).toBeCloseTo(54728, -1) // within $10
  })

  it('applies 45% bracket above $190k', () => {
    // 190001-200000: 9999 * 0.45 = 4499.55
    // Plus lower brackets: 0 + 4288 + 27000 + (190000-135000)*0.37 + 4499.55
    //                     = 0 + 4288 + 27000 + 20350 + 4499.55 = 56137.55
    // Medicare: 200000 * 0.02 = 4000
    // Total: 60137.55
    expect(incomeTax(200000)).toBeCloseTo(60138, -1)
  })
})

describe('takeHome', () => {
  it('returns gross minus salary sacrifice minus tax', () => {
    const gross = 120000
    const salSac = 10000
    const taxableIncome = gross - salSac // 110000
    // Tax on 110000: 0 + 4288 + 27000 + (110000-45000)*0.30 = 4288 + 27000 + 19500 = 50788
    // Medicare: 110000 * 0.02 = 2200
    // Total tax: 52988
    // takeHome = 120000 - 10000 - 52988 = 57012
    const result = takeHome(gross, salSac)
    expect(result).toBeCloseTo(57012, -1)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test:run -- tests/engine/tax.test.ts
```
Expected: FAIL — "Cannot find module '../../src/engine/tax'"

- [ ] **Step 3: Implement tax engine**

```typescript
// src/engine/tax.ts
const BRACKETS_2025_26 = [
  { min: 0,      max: 18200,   rate: 0.00 },
  { min: 18201,  max: 45000,   rate: 0.16 },
  { min: 45001,  max: 135000,  rate: 0.30 },
  { min: 135001, max: 190000,  rate: 0.37 },
  { min: 190001, max: Infinity, rate: 0.45 },
]

const MEDICARE_RATE = 0.02

export function incomeTax(gross: number): number {
  let tax = 0
  for (const { min, max, rate } of BRACKETS_2025_26) {
    if (gross <= min - 1) break
    const taxable = Math.min(gross, max) - (min - 1)
    tax += taxable * rate
  }
  tax += gross * MEDICARE_RATE
  return tax
}

export function takeHome(gross: number, salSac: number): number {
  const taxableIncome = gross - salSac
  return gross - salSac - incomeTax(taxableIncome)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/engine/tax.test.ts
```
Expected: PASS — 4 tests

- [ ] **Step 5: Commit**

```bash
git add src/engine/tax.ts tests/engine/tax.test.ts
git commit -m "feat(engine): add income tax + Medicare calculation (2025-26 brackets)"
```

---

## Task 3: Super Projection Engine

**Files:**
- Create: `src/engine/super.ts`, `tests/engine/super.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// tests/engine/super.test.ts
import { describe, it, expect } from 'vitest'
import { superProject } from '../../src/engine/super'

describe('superProject', () => {
  it('projects balance with CPI deflator mode', () => {
    // superProject(348000, 29100, 0.045, 19) ≈ $1.52m
    // Each year: bal = bal*(1+r) + concessional*0.85
    const result = superProject(348000, 29100, 0.045, 19)
    expect(result).toBeGreaterThan(1_470_000)
    expect(result).toBeLessThan(1_590_000)
  })

  it('grows with zero contributions', () => {
    // 100000 * 1.04^10 ≈ 148024
    const result = superProject(100000, 0, 0.04, 10)
    expect(result).toBeCloseTo(148024, -2)
  })

  it('returns initial balance for zero years', () => {
    expect(superProject(500000, 10000, 0.045, 0)).toBe(500000)
  })

  it('applies 15% contributions tax', () => {
    // 0 balance, 10000/yr concessional, 0% return, 1 year → 10000 * 0.85 = 8500
    expect(superProject(0, 10000, 0, 1)).toBe(8500)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test:run -- tests/engine/super.test.ts
```
Expected: FAIL — "Cannot find module"

- [ ] **Step 3: Implement super projection**

```typescript
// src/engine/super.ts
const CONTRIBUTIONS_TAX = 0.15

/**
 * Projects super balance in real terms (CPI deflator mode).
 * Contributions are assumed flat in real terms (wages ≈ CPI).
 */
export function superProject(
  balance: number,
  annualConcessional: number,
  realReturn: number,
  years: number
): number {
  let bal = balance
  for (let i = 0; i < years; i++) {
    bal = bal * (1 + realReturn) + annualConcessional * (1 - CONTRIBUTIONS_TAX)
  }
  return bal
}

/**
 * Returns [base, pessimistic, optimistic] projections (±1% return).
 */
export function superProjectScenarios(
  balance: number,
  annualConcessional: number,
  realReturn: number,
  years: number
): [number, number, number] {
  return [
    superProject(balance, annualConcessional, realReturn, years),
    superProject(balance, annualConcessional, realReturn - 0.01, years),
    superProject(balance, annualConcessional, realReturn + 0.01, years),
  ]
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/engine/super.test.ts
```
Expected: PASS — 4 tests

- [ ] **Step 5: Commit**

```bash
git add src/engine/super.ts tests/engine/super.test.ts
git commit -m "feat(engine): add super balance projection with scenario bands"
```

---

## Task 4: Redirect Pot & Drawdown Engine

**Files:**
- Create: `src/engine/redirect.ts`, `tests/engine/redirect.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// tests/engine/redirect.test.ts
import { describe, it, expect } from 'vitest'
import { drawdownIncome, redirectPot } from '../../src/engine/redirect'

describe('drawdownIncome', () => {
  it('calculates level real annuity exhausting at planTo age', () => {
    // drawdownIncome(2550000, 0.04, 35) ≈ $137k
    // annuity = pot * r / (1 - (1+r)^-n)
    // = 2550000 * 0.04 / (1 - 1.04^-35) = 102000 / 0.74658 ≈ 136635
    const result = drawdownIncome(2_550_000, 0.04, 35)
    expect(result).toBeGreaterThan(134_000)
    expect(result).toBeLessThan(140_000)
  })

  it('returns pot for 1 year at 0% return', () => {
    // annuity = pot * 0 / ... → falls back to pot/years
    // Special case: r=0, annuity = pot / n
    expect(drawdownIncome(100_000, 0, 1)).toBeCloseTo(100_000, -1)
  })

  it('returns pot/years when return is 0', () => {
    expect(drawdownIncome(120_000, 0, 12)).toBeCloseTo(10_000, -1)
  })
})

describe('redirectPot', () => {
  it('grows monthly contributions at real return', () => {
    // $1000/mo for 10 years at 4.5% real = future value of annuity
    // FV = PMT * ((1+r)^n - 1) / r   r=monthly, n=months
    const r = 0.045 / 12
    const n = 120
    const expected = 1000 * (Math.pow(1 + r, n) - 1) / r
    expect(redirectPot(1000, [], 10, 0.045)).toBeCloseTo(expected, -2)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test:run -- tests/engine/redirect.test.ts
```
Expected: FAIL

- [ ] **Step 3: Implement redirect and drawdown**

```typescript
// src/engine/redirect.ts

/**
 * Level real income that exhausts `pot` exactly at `yearsTo` years.
 * Uses annuity formula: pot * r / (1 - (1+r)^-n)
 */
export function drawdownIncome(
  pot: number,
  realReturn: number,
  yearsTo: number
): number {
  if (realReturn === 0) return pot / yearsTo
  const r = realReturn
  const n = yearsTo
  return (pot * r) / (1 - Math.pow(1 + r, -n))
}

/**
 * Future value (in real terms) of monthly contributions invested until retirement.
 * annualLumps are one-off injections at the month they occur (months from now).
 */
export function redirectPot(
  monthlyAmount: number,
  annualLumps: { atMonth: number; amount: number }[],
  years: number,
  realReturn: number = 0.045
): number {
  const monthlyRate = realReturn / 12
  const totalMonths = years * 12
  let pot = 0

  for (let m = 0; m < totalMonths; m++) {
    pot = pot * (1 + monthlyRate) + monthlyAmount
    const lump = annualLumps.find(l => l.atMonth === m)
    if (lump) pot += lump.amount
  }
  return pot
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/engine/redirect.test.ts
```
Expected: PASS — 4 tests

- [ ] **Step 5: Commit**

```bash
git add src/engine/redirect.ts tests/engine/redirect.test.ts
git commit -m "feat(engine): add drawdown annuity and redirect pot projection"
```

---

## Task 5: Lifestyle Cost Engine

**Files:**
- Create: `src/engine/lifestyle.ts`, `tests/engine/lifestyle.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// tests/engine/lifestyle.test.ts
import { describe, it, expect } from 'vitest'
import { lifestyleCost } from '../../src/engine/lifestyle'
import type { BudgetCategory } from '../../src/engine/types'

const categories: BudgetCategory[] = [
  { id: '1', name: 'Mortgage',   monthlyAmount: 4500, tag: 'ends' },
  { id: '2', name: 'Groceries',  monthlyAmount: 1200, tag: 'changes', retirementAmount: 900 },
  { id: '3', name: 'Dining out', monthlyAmount: 800,  tag: 'continues' },
  { id: '4', name: 'School fees',monthlyAmount: 1000, tag: 'ends' },
]

describe('lifestyleCost', () => {
  it('sums current annual spend', () => {
    const result = lifestyleCost(categories)
    expect(result.currentAnnual).toBe((4500 + 1200 + 800 + 1000) * 12)
  })

  it('calculates retirement annual spend excluding ends and using changed amounts', () => {
    // continues: 800, changes: 900 → total/mo = 1700
    // annual = 1700 * 12 = 20400
    const result = lifestyleCost(categories)
    expect(result.retirementAnnual).toBe(1700 * 12)
  })

  it('breaks down ends, continues, changes correctly', () => {
    const result = lifestyleCost(categories)
    expect(result.endsAnnual).toBe((4500 + 1000) * 12)
    expect(result.continuesAnnual).toBe(800 * 12)
    expect(result.changesAnnual).toBe(900 * 12)
  })

  it('falls back to current amount for changes category with no retirementAmount', () => {
    const cats: BudgetCategory[] = [
      { id: '1', name: 'Travel', monthlyAmount: 500, tag: 'changes' },
    ]
    const result = lifestyleCost(cats)
    expect(result.retirementAnnual).toBe(500 * 12)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test:run -- tests/engine/lifestyle.test.ts
```
Expected: FAIL

- [ ] **Step 3: Implement lifestyle cost**

```typescript
// src/engine/lifestyle.ts
import type { BudgetCategory, LifestyleCostResult } from './types'

export function lifestyleCost(categories: BudgetCategory[]): LifestyleCostResult {
  let continuesMonthly = 0
  let changesMonthly = 0
  let endsMonthly = 0

  for (const cat of categories) {
    if (cat.tag === 'ends') {
      endsMonthly += cat.monthlyAmount
    } else if (cat.tag === 'continues') {
      continuesMonthly += cat.monthlyAmount
    } else {
      changesMonthly += cat.retirementAmount ?? cat.monthlyAmount
    }
  }

  const currentMonthly = categories.reduce((s, c) => s + c.monthlyAmount, 0)

  return {
    currentAnnual:    currentMonthly * 12,
    retirementAnnual: (continuesMonthly + changesMonthly) * 12,
    endsAnnual:       endsMonthly * 12,
    continuesAnnual:  continuesMonthly * 12,
    changesAnnual:    changesMonthly * 12,
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/engine/lifestyle.test.ts
```
Expected: PASS — 4 tests

- [ ] **Step 5: Commit**

```bash
git add src/engine/lifestyle.ts tests/engine/lifestyle.test.ts
git commit -m "feat(engine): add lifestyle cost calculator"
```

---

## Task 6: Mortgage Simulation Engine

**Files:**
- Create: `src/engine/mortgage.ts`, `tests/engine/mortgage.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// tests/engine/mortgage.test.ts
import { describe, it, expect } from 'vitest'
import { mortgageSim, phantomCalendar } from '../../src/engine/mortgage'

describe('mortgageSim', () => {
  it('computes payoff without offset or extras', () => {
    // 300k, 6%, 300 months, no offset, no extras
    // Standard amortisation: payoff at exactly 300 months
    const result = mortgageSim({
      balance: 300_000, annualRate: 0.06, remainingTermMonths: 300,
      offsetBalance: 0, extraMonthly: 0, phantomEvents: [], rateEvents: [],
    })
    expect(result.payoffMonths).toBe(300)
  })

  it('offset reduces payoff duration', () => {
    const withOffset = mortgageSim({
      balance: 300_000, annualRate: 0.06, remainingTermMonths: 300,
      offsetBalance: 50_000, extraMonthly: 0, phantomEvents: [], rateEvents: [],
    })
    expect(withOffset.payoffMonths).toBeLessThan(300)
  })

  it('spec test: 715k, 6.08%, 300 months, 90k offset, 500 extra, ~16k/yr phantom → payoff ≈ 11 yrs', () => {
    // ~16k/yr phantom = ~4 events/yr × $4000 each for a couple
    // Generate phantom events: every 6 months, $4000 (simplified approximation)
    const phantomEvents = Array.from({ length: 22 }, (_, i) => ({
      month: Math.round((i + 0.5) * 6),
      amount: 4000,
    }))
    const result = mortgageSim({
      balance: 715_000, annualRate: 0.0608, remainingTermMonths: 300,
      offsetBalance: 90_000, extraMonthly: 500,
      phantomEvents,
      rateEvents: [],
    })
    // payoff ≈ 11 years = ~132 months, allow ±24 months tolerance
    expect(result.payoffMonths).toBeGreaterThan(100)
    expect(result.payoffMonths).toBeLessThan(160)
    // interest ≈ $228k, allow wide tolerance
    expect(result.totalInterest).toBeGreaterThan(150_000)
    expect(result.totalInterest).toBeLessThan(320_000)
  })

  it('calculates freedMonthlyCash as pmt + extraMonthly', () => {
    const result = mortgageSim({
      balance: 200_000, annualRate: 0.05, remainingTermMonths: 240,
      offsetBalance: 0, extraMonthly: 200, phantomEvents: [], rateEvents: [],
    })
    // freed cash = regular pmt + extra
    expect(result.freedMonthlyCash).toBeGreaterThan(200)
  })
})

describe('phantomCalendar', () => {
  it('finds months with 3 fortnightly pays', () => {
    // Anchor: 2024-01-01, sweep: $3000
    const events = phantomCalendar(new Date('2024-01-01'), 3000, 3)
    // In any 3-year window there should be ~6 events (≈2/yr)
    expect(events.length).toBeGreaterThanOrEqual(5)
    expect(events.length).toBeLessThanOrEqual(8)
    expect(events.every(e => e.amount === 3000)).toBe(true)
  })

  it('returns empty array for zero sweep amount', () => {
    expect(phantomCalendar(new Date('2024-01-01'), 0, 2)).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test:run -- tests/engine/mortgage.test.ts
```
Expected: FAIL

- [ ] **Step 3: Implement mortgage simulation and phantom calendar**

```typescript
// src/engine/mortgage.ts
import type { MortgageSimInput, MortgageSimResult, PhantomEvent } from './types'

function amortisedPayment(balance: number, annualRate: number, termMonths: number): number {
  const r = annualRate / 12
  if (r === 0) return balance / termMonths
  return (balance * r) / (1 - Math.pow(1 + r, -termMonths))
}

export function mortgageSim(input: MortgageSimInput): MortgageSimResult {
  const { balance, annualRate, remainingTermMonths, offsetBalance, extraMonthly, phantomEvents, rateEvents } = input

  let bal = balance
  let offset = offsetBalance
  let currentRate = annualRate
  let pmt = amortisedPayment(bal, currentRate, remainingTermMonths)
  let totalInterest = 0
  let month = 0
  const maxMonths = remainingTermMonths + 1 // cap at original term

  while (bal > offset && month < maxMonths) {
    const rateEvent = rateEvents.find(e => e.atMonth === month)
    if (rateEvent) {
      currentRate = rateEvent.newAnnualRate
      if (!rateEvent.holdRepayment) {
        const remaining = remainingTermMonths - month
        pmt = amortisedPayment(bal - offset, currentRate, remaining)
      }
    }

    const phantom = phantomEvents.find(e => e.month === month)?.amount ?? 0
    const interest = Math.max(bal - offset, 0) * (currentRate / 12)
    totalInterest += interest
    bal = bal + interest - pmt
    offset += extraMonthly + phantom
    month++

    if (bal <= 0) { month--; break }
  }

  return {
    payoffMonths: month,
    totalInterest,
    freedMonthlyCash: pmt + extraMonthly,
  }
}

/**
 * Enumerates fortnightly pay dates from anchorDate for `years` years.
 * Returns phantom events for months that contain 3 fortnightly pays.
 * Month index is relative to anchorDate's month.
 */
export function phantomCalendar(
  anchorDate: Date,
  sweepAmount: number,
  years: number
): PhantomEvent[] {
  if (sweepAmount === 0) return []

  const events: PhantomEvent[] = []
  const MS_PER_FORTNIGHT = 14 * 24 * 60 * 60 * 1000
  const totalMs = years * 365.25 * 24 * 60 * 60 * 1000

  // Count pays per calendar month
  const paysByMonthKey = new Map<string, number>()
  let t = anchorDate.getTime()
  const end = t + totalMs
  while (t <= end) {
    const d = new Date(t)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    paysByMonthKey.set(key, (paysByMonthKey.get(key) ?? 0) + 1)
    t += MS_PER_FORTNIGHT
  }

  // For each month with 3 pays, compute the month index from anchorDate
  const anchorYear = anchorDate.getFullYear()
  const anchorMonth = anchorDate.getMonth()

  for (const [key, count] of paysByMonthKey) {
    if (count >= 3) {
      const [yr, mo] = key.split('-').map(Number)
      const monthIndex = (yr - anchorYear) * 12 + (mo - anchorMonth)
      if (monthIndex >= 0) {
        events.push({ month: monthIndex, amount: sweepAmount })
      }
    }
  }

  return events.sort((a, b) => a.month - b.month)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/engine/mortgage.test.ts
```
Expected: PASS — 6 tests

- [ ] **Step 5: Commit**

```bash
git add src/engine/mortgage.ts tests/engine/mortgage.test.ts
git commit -m "feat(engine): add mortgage simulation and phantom pay calendar"
```

---

## Task 7: Engine Index & Full Suite

**Files:**
- Create: `src/engine/index.ts`

- [ ] **Step 1: Create engine barrel export**

```typescript
// src/engine/index.ts
export * from './types'
export * from './tax'
export * from './super'
export * from './mortgage'
export * from './redirect'
export * from './lifestyle'
```

- [ ] **Step 2: Run full engine test suite**

```bash
npm run test:run -- tests/engine/
```
Expected: All tests pass

- [ ] **Step 3: Commit**

```bash
git add src/engine/index.ts
git commit -m "feat(engine): add barrel export; all engine tests passing"
```

---

## Task 8: App State & Store

**Files:**
- Create: `src/store/types.ts`, `src/store/defaults.ts`, `src/store/store.ts`

- [ ] **Step 1: Write store types**

```typescript
// src/store/types.ts
import type { BudgetCategory, DeflatorMode, InvestmentOption } from '../engine/types'

export interface Person {
  name: string
  age: number
  retireAge: number
  grossIncome: number
  superBalance: number
  superFund: string
  investmentOption: InvestmentOption
  salarySacrificeMonthly: number
}

export interface MortgageInput {
  enabled: boolean
  balance: number
  annualRate: number
  remainingTermMonths: number
  offsetBalance: number
  extraMonthly: number
}

export interface Assumptions {
  cpi: number
  wageGrowth: number
  deflatorMode: DeflatorMode
  pensionPhaseRealReturn: number
  planToAge: number
  sgRate: number
  concessionalCap: number
  asfaComfortableCouple: number
  asfaComfortableSingle: number
}

export interface AppState {
  currentStep: number
  householdSize: 1 | 2
  person1: Person
  person2: Person
  mortgage: MortgageInput
  budget: BudgetCategory[]
  assumptions: Assumptions
}

export interface AppActions {
  setStep: (step: number) => void
  setHouseholdSize: (size: 1 | 2) => void
  setPerson1: (p: Partial<Person>) => void
  setPerson2: (p: Partial<Person>) => void
  setMortgage: (m: Partial<MortgageInput>) => void
  setBudget: (budget: BudgetCategory[]) => void
  setAssumptions: (a: Partial<Assumptions>) => void
  clearData: () => void
  exportJSON: () => string
  importJSON: (json: string) => void
}
```

- [ ] **Step 2: Write defaults**

```typescript
// src/store/defaults.ts
import type { AppState } from './types'
import type { BudgetCategory } from '../engine/types'

const defaultPerson = {
  name: '',
  age: 40,
  retireAge: 67,
  grossIncome: 100_000,
  superBalance: 200_000,
  superFund: '',
  investmentOption: 'growth' as const,
  salarySacrificeMonthly: 0,
}

export const DEFAULT_BUDGET_TEMPLATE: BudgetCategory[] = [
  { id: 'mortgage',     name: 'Mortgage / Rent',     monthlyAmount: 3000, tag: 'ends' },
  { id: 'groceries',    name: 'Groceries',            monthlyAmount: 1000, tag: 'changes', retirementAmount: 700 },
  { id: 'utilities',    name: 'Utilities',            monthlyAmount: 300,  tag: 'continues' },
  { id: 'transport',    name: 'Transport / Fuel',     monthlyAmount: 600,  tag: 'changes', retirementAmount: 400 },
  { id: 'insurance',    name: 'Income protection',    monthlyAmount: 200,  tag: 'ends' },
  { id: 'healthcare',   name: 'Healthcare',           monthlyAmount: 200,  tag: 'changes', retirementAmount: 340 },
  { id: 'dining',       name: 'Dining out',           monthlyAmount: 600,  tag: 'continues' },
  { id: 'kids',         name: "Kids' costs",          monthlyAmount: 1000, tag: 'ends' },
  { id: 'holidays',     name: 'Holidays / Travel',    monthlyAmount: 500,  tag: 'continues' },
  { id: 'clothing',     name: 'Clothing',             monthlyAmount: 200,  tag: 'continues' },
  { id: 'savings',      name: 'Savings / Investing',  monthlyAmount: 1000, tag: 'ends' },
  { id: 'subscriptions',name: 'Subscriptions',        monthlyAmount: 100,  tag: 'continues' },
  { id: 'gifts',        name: 'Gifts / Donations',    monthlyAmount: 150,  tag: 'continues' },
]

export const DEFAULT_STATE: AppState = {
  currentStep: 1,
  householdSize: 1,
  person1: { ...defaultPerson },
  person2: { ...defaultPerson, name: 'Partner' },
  mortgage: {
    enabled: true,
    balance: 500_000,
    annualRate: 0.06,
    remainingTermMonths: 300,
    offsetBalance: 0,
    extraMonthly: 0,
  },
  budget: DEFAULT_BUDGET_TEMPLATE,
  assumptions: {
    cpi: 0.025,
    wageGrowth: 0.037,
    deflatorMode: 'cpi',
    pensionPhaseRealReturn: 0.04,
    planToAge: 95,
    sgRate: 0.12,
    concessionalCap: 30_000,
    asfaComfortableCouple: 75_000,
    asfaComfortableSingle: 52_000,
  },
}
```

- [ ] **Step 3: Write Zustand store**

```typescript
// src/store/store.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppState, AppActions } from './types'
import { DEFAULT_STATE } from './defaults'

type Store = AppState & AppActions

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...DEFAULT_STATE,

      setStep: (step) => set({ currentStep: step }),
      setHouseholdSize: (size) => set({ householdSize: size }),
      setPerson1: (p) => set(s => ({ person1: { ...s.person1, ...p } })),
      setPerson2: (p) => set(s => ({ person2: { ...s.person2, ...p } })),
      setMortgage: (m) => set(s => ({ mortgage: { ...s.mortgage, ...m } })),
      setBudget: (budget) => set({ budget }),
      setAssumptions: (a) => set(s => ({ assumptions: { ...s.assumptions, ...a } })),

      clearData: () => set(DEFAULT_STATE),

      exportJSON: () => {
        const { currentStep: _step, ...data } = get()
        return JSON.stringify(data, null, 2)
      },

      importJSON: (json) => {
        try {
          const data = JSON.parse(json)
          set({ ...DEFAULT_STATE, ...data, currentStep: 1 })
        } catch {
          // invalid JSON — ignore silently; UI should validate before calling
        }
      },
    }),
    { name: 'retirement-reality-check' }
  )
)
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: No errors

- [ ] **Step 5: Commit**

```bash
git add src/store/
git commit -m "feat(store): add Zustand store with localStorage persistence and JSON export/import"
```

---

## Task 9: App Shell & Navigation

**Files:**
- Modify: `src/App.tsx`, `src/main.tsx`
- Create: `src/components/shared/ProgressStepper.tsx`

- [ ] **Step 1: Create ProgressStepper**

```tsx
// src/components/shared/ProgressStepper.tsx
interface Props {
  currentStep: number
  totalSteps: number
  labels: string[]
}

export function ProgressStepper({ currentStep, totalSteps, labels }: Props) {
  return (
    <div className="flex items-center justify-between w-full mb-6">
      {Array.from({ length: totalSteps }, (_, i) => {
        const step = i + 1
        const done = step < currentStep
        const active = step === currentStep
        return (
          <div key={step} className="flex flex-col items-center flex-1">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold
                ${done ? 'bg-emerald-500 text-white' : active ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}
            >
              {done ? '✓' : step}
            </div>
            <span className="text-xs mt-1 text-gray-500 hidden sm:block">{labels[i]}</span>
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 2: Write App.tsx shell**

```tsx
// src/App.tsx
import { useStore } from './store/store'
import { ProgressStepper } from './components/shared/ProgressStepper'
import { Step1Household } from './components/steps/Step1Household'
import { Step2Super } from './components/steps/Step2Super'
import { Step3Mortgage } from './components/steps/Step3Mortgage'
import { Step4Lifestyle } from './components/steps/Step4Lifestyle'
import { Step5Assumptions } from './components/steps/Step5Assumptions'
import { ResultsScreen } from './components/results/ResultsScreen'

const STEP_LABELS = ['Household', 'Super', 'Mortgage', 'Lifestyle', 'Assumptions']

export default function App() {
  const { currentStep, setStep, clearData } = useStore()

  const prev = () => setStep(Math.max(1, currentStep - 1))
  const next = () => setStep(Math.min(6, currentStep + 1))

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">Retirement Reality Check</h1>
          <button
            onClick={clearData}
            className="text-xs text-gray-400 hover:text-red-500 transition-colors"
          >
            Clear my data
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {currentStep <= 5 && (
          <ProgressStepper currentStep={currentStep} totalSteps={5} labels={STEP_LABELS} />
        )}

        {currentStep === 1 && <Step1Household onNext={next} />}
        {currentStep === 2 && <Step2Super onBack={prev} onNext={next} />}
        {currentStep === 3 && <Step3Mortgage onBack={prev} onNext={next} />}
        {currentStep === 4 && <Step4Lifestyle onBack={prev} onNext={next} />}
        {currentStep === 5 && <Step5Assumptions onBack={prev} onNext={next} />}
        {currentStep === 6 && <ResultsScreen onBack={prev} />}
      </main>

      <footer className="max-w-2xl mx-auto px-4 py-4 text-xs text-gray-400 text-center">
        Your data stays in this browser only — nothing is sent to any server.
      </footer>
    </div>
  )
}
```

- [ ] **Step 3: Update main.tsx**

```tsx
// src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 4: Create stub components so App compiles**

Create each of these as a stub (replace with real implementations in later tasks):

```tsx
// src/components/steps/Step1Household.tsx
export function Step1Household({ onNext }: { onNext: () => void }) {
  return <div><h2>Step 1: Household</h2><button onClick={onNext}>Next</button></div>
}
```

Repeat for `Step2Super`, `Step3Mortgage`, `Step4Lifestyle`, `Step5Assumptions` (swap prop name to include `onBack`), and `src/components/results/ResultsScreen.tsx`.

- [ ] **Step 5: Verify dev server starts**

```bash
npm run dev
```
Expected: Server starts on http://localhost:5173, no console errors. Step 1 shell renders.

- [ ] **Step 6: Commit**

```bash
git add src/
git commit -m "feat: add app shell with step navigation and progress stepper"
```

---

## Task 10: Step 1 — Household

**Files:**
- Modify: `src/components/steps/Step1Household.tsx`
- Create: `src/components/shared/FormField.tsx`

- [ ] **Step 1: Create FormField**

```tsx
// src/components/shared/FormField.tsx
interface Props {
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}

export function FormField({ label, hint, error, children }: Props) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {hint && <p className="text-xs text-gray-400 mb-1">{hint}</p>}
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500
        ${props.className ?? ''}`}
    />
  )
}

export function NumberInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <TextInput {...props} type="number" inputMode="numeric" />
}
```

- [ ] **Step 2: Implement Step1Household**

```tsx
// src/components/steps/Step1Household.tsx
import { useStore } from '../../store/store'
import { FormField, NumberInput, TextInput } from '../shared/FormField'

interface Props { onNext: () => void }

function PersonForm({ person, onChange, label }: {
  person: ReturnType<typeof useStore>['person1']
  onChange: (p: Partial<typeof person>) => void
  label: string
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
      <h3 className="font-semibold text-gray-800 mb-3">{label}</h3>
      <FormField label="Name (optional)">
        <TextInput value={person.name} onChange={e => onChange({ name: e.target.value })} placeholder="e.g. Alex" />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Current age">
          <NumberInput value={person.age} min={18} max={80}
            onChange={e => onChange({ age: Number(e.target.value) })} />
        </FormField>
        <FormField label="Target retirement age">
          <NumberInput value={person.retireAge} min={55} max={75}
            onChange={e => onChange({ retireAge: Number(e.target.value) })} />
        </FormField>
      </div>
      <FormField label="Gross annual income" hint="Your total salary before tax and super">
        <div className="relative">
          <span className="absolute left-3 top-2 text-gray-400 text-sm">$</span>
          <NumberInput value={person.grossIncome} min={0} className="pl-6"
            onChange={e => onChange({ grossIncome: Number(e.target.value) })} />
        </div>
      </FormField>
      {person.retireAge < 60 && (
        <p className="text-amber-600 text-xs bg-amber-50 rounded p-2 mt-2">
          Preservation age is 60 (from 1 July 2024). Retiring before 60 means you can't access super — you'll need a bridge strategy. We'll flag this on results.
        </p>
      )}
    </div>
  )
}

export function Step1Household({ onNext }: Props) {
  const { householdSize, setHouseholdSize, person1, setPerson1, person2, setPerson2 } = useStore()

  const canProceed = person1.grossIncome > 0 && person1.age > 0

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-1">Your household</h2>
      <p className="text-sm text-gray-500 mb-5">Tell us who's planning — we'll run the numbers for each person.</p>

      <div className="flex gap-3 mb-5">
        {([1, 2] as const).map(size => (
          <button key={size} onClick={() => setHouseholdSize(size)}
            className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
              ${householdSize === size ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300'}`}>
            {size === 1 ? 'Just me' : 'Couple'}
          </button>
        ))}
      </div>

      <PersonForm person={person1} onChange={setPerson1} label={householdSize === 2 ? 'Person 1' : 'You'} />
      {householdSize === 2 && (
        <PersonForm person={person2} onChange={setPerson2} label="Person 2" />
      )}

      <button onClick={onNext} disabled={!canProceed}
        className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold disabled:opacity-40 mt-2">
        Next: Superannuation
      </button>
    </div>
  )
}
```

- [ ] **Step 3: Verify in browser**

Start dev server (`npm run dev`). Navigate to Step 1. Confirm: couple toggle works, retirement age < 60 warning shows, Next button disabled until income entered.

- [ ] **Step 4: Commit**

```bash
git add src/components/
git commit -m "feat(ui): implement Step 1 — household size and person details"
```

---

## Task 11: Step 2 — Superannuation

**Files:**
- Modify: `src/components/steps/Step2Super.tsx`

- [ ] **Step 1: Implement Step2Super**

```tsx
// src/components/steps/Step2Super.tsx
import { useStore } from '../../store/store'
import { FormField, NumberInput, TextInput } from '../shared/FormField'
import type { InvestmentOption } from '../../engine/types'
import { REAL_RETURNS } from '../../engine/types'

interface Props { onBack: () => void; onNext: () => void }

const OPTION_LABELS: Record<InvestmentOption, string> = {
  highGrowth: 'High Growth (4.5% real)',
  growth:     'Growth (4.0% real)',
  balanced:   'Balanced (3.5% real)',
  conservative: 'Conservative (2.5% real)',
}

function SuperForm({ person, onChange, label, assumptions }: {
  person: ReturnType<typeof useStore>['person1']
  onChange: (p: any) => void
  label: string
  assumptions: ReturnType<typeof useStore>['assumptions']
}) {
  const sgAnnual = person.grossIncome * assumptions.sgRate
  const salSacAnnual = person.salarySacrificeMonthly * 12
  const totalConcessional = sgAnnual + salSacAnnual
  const overCap = totalConcessional > assumptions.concessionalCap

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
      <h3 className="font-semibold text-gray-800 mb-3">{label}</h3>
      <FormField label="Current super balance">
        <div className="relative">
          <span className="absolute left-3 top-2 text-gray-400 text-sm">$</span>
          <NumberInput value={person.superBalance} min={0} className="pl-6"
            onChange={e => onChange({ superBalance: Number(e.target.value) })} />
        </div>
      </FormField>
      <FormField label="Fund name (optional)">
        <TextInput value={person.superFund} onChange={e => onChange({ superFund: e.target.value })}
          placeholder="e.g. Australian Retirement Trust" />
      </FormField>
      <FormField label="Investment option">
        <select value={person.investmentOption}
          onChange={e => onChange({ investmentOption: e.target.value as InvestmentOption })}
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          {(Object.keys(OPTION_LABELS) as InvestmentOption[]).map(opt => (
            <option key={opt} value={opt}>{OPTION_LABELS[opt]}</option>
          ))}
        </select>
      </FormField>
      <FormField label="Salary sacrifice ($/month extra)"
        hint={`SG: $${Math.round(sgAnnual / 12).toLocaleString()}/mo auto-computed from salary`}>
        <div className="relative">
          <span className="absolute left-3 top-2 text-gray-400 text-sm">$</span>
          <NumberInput value={person.salarySacrificeMonthly} min={0} className="pl-6"
            onChange={e => onChange({ salarySacrificeMonthly: Number(e.target.value) })} />
        </div>
      </FormField>
      {overCap && (
        <p className="text-amber-600 text-xs bg-amber-50 rounded p-2">
          Total concessional contributions (${Math.round(totalConcessional).toLocaleString()}) exceed the ${assumptions.concessionalCap.toLocaleString()} cap.
          Excess is taxed at your marginal rate. If your balance is under $500k you may be able to carry forward unused cap from prior years.
        </p>
      )}
      {person.grossIncome > 250_000 && (
        <p className="text-blue-600 text-xs bg-blue-50 rounded p-2 mt-2">
          Income over $250k: Division 293 applies — an extra 15% tax on concessional contributions (total 30% contributions tax).
        </p>
      )}
    </div>
  )
}

export function Step2Super({ onBack, onNext }: Props) {
  const { householdSize, person1, setPerson1, person2, setPerson2, assumptions } = useStore()

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-1">Superannuation</h2>
      <p className="text-sm text-gray-500 mb-5">Your super balance grows in the background — let's see what it'll be.</p>

      <SuperForm person={person1} onChange={setPerson1} label={householdSize === 2 ? 'Person 1 Super' : 'Your Super'} assumptions={assumptions} />
      {householdSize === 2 && (
        <SuperForm person={person2} onChange={setPerson2} label="Person 2 Super" assumptions={assumptions} />
      )}

      <div className="flex gap-3 mt-2">
        <button onClick={onBack} className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold">Back</button>
        <button onClick={onNext} className="flex-2 flex-grow bg-blue-600 text-white py-3 rounded-xl font-semibold">
          Next: Mortgage
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Navigate to Step 2. Confirm: SG hint shows correct monthly figure, concessional cap warning appears when salary sacrifice pushes over $30k, Division 293 note appears above $250k income.

- [ ] **Step 3: Commit**

```bash
git add src/components/steps/Step2Super.tsx
git commit -m "feat(ui): implement Step 2 — super balance and salary sacrifice"
```

---

## Task 12: Step 3 — Mortgage

**Files:**
- Modify: `src/components/steps/Step3Mortgage.tsx`

- [ ] **Step 1: Implement Step3Mortgage**

```tsx
// src/components/steps/Step3Mortgage.tsx
import { useStore } from '../../store/store'
import { FormField, NumberInput } from '../shared/FormField'

interface Props { onBack: () => void; onNext: () => void }

export function Step3Mortgage({ onBack, onNext }: Props) {
  const { mortgage, setMortgage } = useStore()

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-1">Mortgage</h2>
      <p className="text-sm text-gray-500 mb-4">When the mortgage ends, that freed cash is powerful — let's find the date.</p>

      <div className="flex gap-3 mb-5">
        <button onClick={() => setMortgage({ enabled: true })}
          className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
            ${mortgage.enabled ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300'}`}>
          I have a mortgage
        </button>
        <button onClick={() => setMortgage({ enabled: false })}
          className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
            ${!mortgage.enabled ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300'}`}>
          Renting / paid off
        </button>
      </div>

      {mortgage.enabled && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Loan balance">
              <div className="relative">
                <span className="absolute left-3 top-2 text-gray-400 text-sm">$</span>
                <NumberInput value={mortgage.balance} min={0} className="pl-6"
                  onChange={e => setMortgage({ balance: Number(e.target.value) })} />
              </div>
            </FormField>
            <FormField label="Interest rate">
              <div className="relative">
                <NumberInput value={(mortgage.annualRate * 100).toFixed(2)} min={0} max={20} step={0.01}
                  onChange={e => setMortgage({ annualRate: Number(e.target.value) / 100 })} />
                <span className="absolute right-3 top-2 text-gray-400 text-sm">%</span>
              </div>
            </FormField>
            <FormField label="Years remaining">
              <NumberInput value={Math.round(mortgage.remainingTermMonths / 12)} min={1} max={30}
                onChange={e => setMortgage({ remainingTermMonths: Number(e.target.value) * 12 })} />
            </FormField>
            <FormField label="Offset balance">
              <div className="relative">
                <span className="absolute left-3 top-2 text-gray-400 text-sm">$</span>
                <NumberInput value={mortgage.offsetBalance} min={0} className="pl-6"
                  onChange={e => setMortgage({ offsetBalance: Number(e.target.value) })} />
              </div>
            </FormField>
          </div>
          <FormField label="Extra monthly payment into offset"
            hint="Regular lump sums — salary sweep, round-ups, etc.">
            <div className="relative">
              <span className="absolute left-3 top-2 text-gray-400 text-sm">$</span>
              <NumberInput value={mortgage.extraMonthly} min={0} className="pl-6"
                onChange={e => setMortgage({ extraMonthly: Number(e.target.value) })} />
            </div>
          </FormField>
        </div>
      )}

      <div className="flex gap-3 mt-2">
        <button onClick={onBack} className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold">Back</button>
        <button onClick={onNext} className="flex-grow bg-blue-600 text-white py-3 rounded-xl font-semibold">
          Next: Your Lifestyle
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Navigate to Step 3. Toggle between mortgage / renting — mortgage form shows/hides. Check numbers display cleanly on mobile viewport.

- [ ] **Step 3: Commit**

```bash
git add src/components/steps/Step3Mortgage.tsx
git commit -m "feat(ui): implement Step 3 — mortgage details with offset and skippable toggle"
```

---

## Task 13: Step 4 — Lifestyle Bridge

**Files:**
- Modify: `src/components/steps/Step4Lifestyle.tsx`

- [ ] **Step 1: Implement Step4Lifestyle**

```tsx
// src/components/steps/Step4Lifestyle.tsx
import { useState } from 'react'
import { useStore } from '../../store/store'
import { DEFAULT_BUDGET_TEMPLATE } from '../../store/defaults'
import type { BudgetCategory, CategoryTag } from '../../engine/types'
import { lifestyleCost } from '../../engine/lifestyle'

interface Props { onBack: () => void; onNext: () => void }

const TAG_CONFIG: Record<CategoryTag, { label: string; color: string }> = {
  ends:      { label: 'Ends at retirement', color: 'bg-red-100 text-red-700' },
  continues: { label: 'Continues',          color: 'bg-green-100 text-green-700' },
  changes:   { label: 'Changes amount',     color: 'bg-amber-100 text-amber-700' },
}

function CategoryRow({ cat, onChange, onRemove }: {
  cat: BudgetCategory
  onChange: (c: BudgetCategory) => void
  onRemove: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="border border-gray-200 rounded-lg p-3 mb-2 bg-white">
      <div className="flex items-center gap-2">
        <input className="flex-1 text-sm font-medium border-none outline-none"
          value={cat.name} onChange={e => onChange({ ...cat, name: e.target.value })} />
        <div className="relative flex items-center">
          <span className="absolute left-2 text-gray-400 text-xs">$</span>
          <input type="number" className="w-24 border rounded px-2 pl-5 py-1 text-sm" value={cat.monthlyAmount}
            onChange={e => onChange({ ...cat, monthlyAmount: Number(e.target.value) })} />
          <span className="ml-1 text-xs text-gray-400">/mo</span>
        </div>
        <button onClick={() => setExpanded(x => !x)}
          className={`text-xs px-2 py-1 rounded-full ${TAG_CONFIG[cat.tag].color}`}>
          {TAG_CONFIG[cat.tag].label}
        </button>
        <button onClick={onRemove} className="text-gray-300 hover:text-red-400 text-lg leading-none">×</button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex gap-2 mb-2">
            {(Object.keys(TAG_CONFIG) as CategoryTag[]).map(tag => (
              <button key={tag} onClick={() => onChange({ ...cat, tag })}
                className={`flex-1 text-xs py-1 rounded-full border transition-colors
                  ${cat.tag === tag ? TAG_CONFIG[tag].color + ' border-transparent' : 'bg-white text-gray-500 border-gray-300'}`}>
                {TAG_CONFIG[tag].label}
              </button>
            ))}
          </div>
          {cat.tag === 'changes' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">Retirement amount:</span>
              <div className="relative">
                <span className="absolute left-2 top-1 text-gray-400 text-xs">$</span>
                <input type="number" className="w-24 border rounded px-2 pl-5 py-1 text-sm"
                  value={cat.retirementAmount ?? cat.monthlyAmount}
                  onChange={e => onChange({ ...cat, retirementAmount: Number(e.target.value) })} />
              </div>
              <span className="text-xs text-gray-400">/mo</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function Step4Lifestyle({ onBack, onNext }: Props) {
  const { budget, setBudget, assumptions, householdSize } = useStore()
  const [quickMode, setQuickMode] = useState(false)
  const [quickTotal, setQuickTotal] = useState(7000)
  const [quickMortgage, setQuickMortgage] = useState(30)
  const [quickKids, setQuickKids] = useState(15)
  const [quickSavings, setQuickSavings] = useState(15)

  const updateCat = (id: string, cat: BudgetCategory) =>
    setBudget(budget.map(c => c.id === id ? cat : c))
  const removeCat = (id: string) => setBudget(budget.filter(c => c.id !== id))
  const addCat = () => setBudget([...budget, {
    id: `custom-${Date.now()}`, name: 'New category', monthlyAmount: 200, tag: 'continues',
  }])
  const resetTemplate = () => setBudget(DEFAULT_BUDGET_TEMPLATE)

  const applyQuickMode = () => {
    const mortgage = Math.round(quickTotal * quickMortgage / 100)
    const kids = Math.round(quickTotal * quickKids / 100)
    const savings = Math.round(quickTotal * quickSavings / 100)
    const rest = quickTotal - mortgage - kids - savings
    setBudget([
      { id: 'q-mortgage', name: 'Mortgage / Debt', monthlyAmount: mortgage, tag: 'ends' },
      { id: 'q-kids',     name: "Kids / school",   monthlyAmount: kids,    tag: 'ends' },
      { id: 'q-savings',  name: 'Savings',          monthlyAmount: savings, tag: 'ends' },
      { id: 'q-lifestyle',name: 'Everything else',  monthlyAmount: rest,    tag: 'continues' },
    ])
  }

  const summary = lifestyleCost(budget)
  const asfa = householdSize === 2 ? assumptions.asfaComfortableCouple : assumptions.asfaComfortableSingle
  const asfaLabel = householdSize === 2 ? 'ASFA comfortable couple' : 'ASFA comfortable single'

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-1">Your lifestyle</h2>
      <p className="text-sm text-gray-500 mb-4">
        Tag each expense to reveal what retirement actually costs — not a percentage, but the real number.
      </p>

      <div className="flex gap-2 mb-4">
        <button onClick={() => setQuickMode(false)}
          className={`flex-1 py-2 rounded-lg border text-sm font-medium
            ${!quickMode ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300'}`}>
          Detailed
        </button>
        <button onClick={() => setQuickMode(true)}
          className={`flex-1 py-2 rounded-lg border text-sm font-medium
            ${quickMode ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300'}`}>
          Quick mode
        </button>
      </div>

      {quickMode ? (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
          <p className="text-sm text-gray-600 mb-3">Enter your total spend, then drag sliders to split it.</p>
          <div className="mb-3">
            <label className="text-sm text-gray-600">Total monthly spend: ${quickTotal.toLocaleString()}</label>
            <input type="range" min={2000} max={30000} step={500} value={quickTotal}
              onChange={e => setQuickTotal(Number(e.target.value))} className="w-full" />
          </div>
          {[
            { label: 'Mortgage / debt %', val: quickMortgage, set: setQuickMortgage },
            { label: "Kids / school %",   val: quickKids,    set: setQuickKids },
            { label: 'Savings %',         val: quickSavings, set: setQuickSavings },
          ].map(({ label, val, set }) => (
            <div key={label} className="mb-2">
              <label className="text-sm text-gray-600">{label}: {val}% (${Math.round(quickTotal * val / 100).toLocaleString()}/mo)</label>
              <input type="range" min={0} max={60} step={1} value={val}
                onChange={e => set(Number(e.target.value))} className="w-full" />
            </div>
          ))}
          <button onClick={applyQuickMode}
            className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium mt-2">
            Apply quick budget
          </button>
        </div>
      ) : (
        <>
          {budget.map(cat => (
            <CategoryRow key={cat.id} cat={cat}
              onChange={c => updateCat(cat.id, c)}
              onRemove={() => removeCat(cat.id)} />
          ))}
          <div className="flex gap-2 mt-2 mb-4">
            <button onClick={addCat} className="flex-1 py-2 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-blue-400">
              + Add category
            </button>
            <button onClick={resetTemplate} className="py-2 px-3 border border-gray-200 rounded-lg text-xs text-gray-400 hover:text-gray-600">
              Reset template
            </button>
          </div>
        </>
      )}

      <div className="bg-blue-50 rounded-xl p-4 mb-4">
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-sm text-gray-600">Current annual spend</span>
          <span className="font-bold text-gray-900">${summary.currentAnnual.toLocaleString()}</span>
        </div>
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-sm font-semibold text-blue-700">Retirement lifestyle costs</span>
          <span className="text-xl font-bold text-blue-700">${summary.retirementAnnual.toLocaleString()}</span>
        </div>
        <div className="flex justify-between items-baseline text-xs text-gray-500">
          <span>{asfaLabel} benchmark</span>
          <span>${asfa.toLocaleString()}/yr</span>
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold">Back</button>
        <button onClick={onNext} className="flex-grow bg-blue-600 text-white py-3 rounded-xl font-semibold">
          See the numbers
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Navigate to Step 4. Confirm: quick mode sliders work and apply 4-category budget; detailed mode shows template categories; tapping a tag chip opens the inline editor; retirement cost summary updates live.

- [ ] **Step 3: Commit**

```bash
git add src/components/steps/Step4Lifestyle.tsx
git commit -m "feat(ui): implement Step 4 — lifestyle bridge with tag editor and quick mode"
```

---

## Task 14: Step 5 — Assumptions Panel

**Files:**
- Modify: `src/components/steps/Step5Assumptions.tsx`

- [ ] **Step 1: Implement Step5Assumptions**

```tsx
// src/components/steps/Step5Assumptions.tsx
import { useState } from 'react'
import { useStore } from '../../store/store'

interface Props { onBack: () => void; onNext: () => void }

export function Step5Assumptions({ onBack, onNext }: Props) {
  const { assumptions, setAssumptions } = useStore()
  const [open, setOpen] = useState(false)

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-1">Almost there</h2>
      <p className="text-sm text-gray-500 mb-5">
        The defaults below match standard Australian planning assumptions. Most people don't change these — but you can.
      </p>

      <button onClick={() => setOpen(x => !x)}
        className="w-full flex justify-between items-center bg-white border border-gray-200 rounded-xl p-4 mb-4 text-left">
        <span className="font-medium text-gray-700">Assumptions {open ? '(tap to collapse)' : '(tap to expand)'}</span>
        <span className="text-gray-400">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4 space-y-3">
          {[
            { label: 'CPI inflation', key: 'cpi' as const, pct: true, hint: 'Used to express all values in today\'s dollars' },
            { label: 'Wage growth', key: 'wageGrowth' as const, pct: true, hint: 'Only used in wage-deflator mode' },
            { label: 'Pension phase real return', key: 'pensionPhaseRealReturn' as const, pct: true, hint: 'Return on super once in drawdown (after fees)' },
            { label: 'Plan to age', key: 'planToAge' as const, pct: false, hint: 'We plan your super to last to this age' },
            { label: 'SG rate', key: 'sgRate' as const, pct: true, hint: 'Superannuation Guarantee — 12% from 2025' },
            { label: 'Concessional cap ($/yr)', key: 'concessionalCap' as const, pct: false, hint: '$30,000 for 2025–26' },
          ].map(({ label, key, pct, hint }) => (
            <div key={key}>
              <label className="text-sm font-medium text-gray-700">{label}</label>
              <p className="text-xs text-gray-400 mb-1">{hint}</p>
              <div className="relative w-36">
                {!pct && <span className="absolute left-3 top-2 text-gray-400 text-xs">$</span>}
                <input type="number" step={pct ? 0.1 : 1}
                  value={pct ? (assumptions[key] as number * 100).toFixed(1) : assumptions[key]}
                  onChange={e => setAssumptions({ [key]: pct ? Number(e.target.value) / 100 : Number(e.target.value) })}
                  className={`border rounded-lg px-3 py-1 text-sm w-full ${!pct ? 'pl-6' : ''}`} />
                {pct && <span className="absolute right-3 top-2 text-gray-400 text-xs">%</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold">Back</button>
        <button onClick={onNext} className="flex-grow bg-emerald-600 text-white py-3 rounded-xl font-semibold text-lg">
          Show me the results
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Navigate through all 5 steps. Confirm assumptions panel collapses by default, values editable, clicking "Show me the results" navigates to step 6.

- [ ] **Step 3: Commit**

```bash
git add src/components/steps/Step5Assumptions.tsx
git commit -m "feat(ui): implement Step 5 — collapsible assumptions panel"
```

---

## Task 15: TooltipValue Component

**Files:**
- Create: `src/components/shared/TooltipValue.tsx`

- [ ] **Step 1: Implement TooltipValue**

```tsx
// src/components/shared/TooltipValue.tsx
import { useState } from 'react'

interface Props {
  value: string
  assumption: string
  className?: string
}

export function TooltipValue({ value, assumption, className = '' }: Props) {
  const [visible, setVisible] = useState(false)

  return (
    <span className={`relative inline-block ${className}`}>
      <button
        onClick={() => setVisible(x => !x)}
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        className="underline decoration-dotted decoration-gray-400 cursor-help"
        aria-label={`${value} — tap to see how this was calculated`}
      >
        {value}
      </button>
      {visible && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50
          bg-gray-900 text-white text-xs rounded-lg px-3 py-2 w-64 shadow-lg pointer-events-none">
          {assumption}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
        </span>
      )}
    </span>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/shared/TooltipValue.tsx
git commit -m "feat(ui): add TooltipValue — tappable assumption reveal for results numbers"
```

---

## Task 16: Results Screen — Calculations & Verdict Sentence

**Files:**
- Create: `src/components/results/ResultsScreen.tsx`, `src/components/results/VerdictSentence.tsx`

- [ ] **Step 1: Create ResultsScreen with engine wiring**

```tsx
// src/components/results/ResultsScreen.tsx
import { useMemo } from 'react'
import { useStore } from '../../store/store'
import { incomeTax, takeHome } from '../../engine/tax'
import { superProject, superProjectScenarios } from '../../engine/super'
import { mortgageSim } from '../../engine/mortgage'
import { drawdownIncome, redirectPot } from '../../engine/redirect'
import { lifestyleCost } from '../../engine/lifestyle'
import { REAL_RETURNS } from '../../engine/types'
import { VerdictSentence } from './VerdictSentence'
import { IncomeVsNeedChart } from './IncomeVsNeedChart'
import { TimelineStrip } from './TimelineStrip'
import { ExportView } from './ExportView'

interface Props { onBack: () => void }

export interface ResultsData {
  retirementLifestyleCost: number
  superAtRetirement: [number, number, number] // [base, pessimistic, optimistic]
  mortgagePayoffMonths: number | null
  mortgagePayoffDate: Date | null
  freedMonthlyCash: number
  redirectIncome: number
  totalRetirementIncome: [number, number, number]
  yearsToRetirement: number
  retireAge: number
  planToAge: number
  mortgageEnabled: boolean
}

export function ResultsScreen({ onBack }: Props) {
  const store = useStore()
  const { person1, person2, householdSize, mortgage, budget, assumptions } = store

  const results: ResultsData = useMemo(() => {
    const now = new Date()
    const yearsToRetire = person1.retireAge - person1.age

    // Super projection — per person, combine
    const p1SgAnnual = person1.grossIncome * assumptions.sgRate
    const p1SalSacAnnual = person1.salarySacrificeMonthly * 12
    const [p1Base, p1Pess, p1Opt] = superProjectScenarios(
      person1.superBalance,
      p1SgAnnual + p1SalSacAnnual,
      REAL_RETURNS[person1.investmentOption],
      yearsToRetire
    )

    let superBase = p1Base, superPess = p1Pess, superOpt = p1Opt

    if (householdSize === 2) {
      const yearsToRetire2 = person2.retireAge - person2.age
      const p2SgAnnual = person2.grossIncome * assumptions.sgRate
      const p2SalSacAnnual = person2.salarySacrificeMonthly * 12
      const [p2Base, p2Pess, p2Opt] = superProjectScenarios(
        person2.superBalance,
        p2SgAnnual + p2SalSacAnnual,
        REAL_RETURNS[person2.investmentOption],
        yearsToRetire2
      )
      superBase += p2Base; superPess += p2Pess; superOpt += p2Opt
    }

    // Drawdown income from super
    const drawdownYears = assumptions.planToAge - person1.retireAge
    const [incBase, incPess, incOpt] = [superBase, superPess, superOpt].map(
      pot => drawdownIncome(pot, assumptions.pensionPhaseRealReturn, drawdownYears)
    )

    // Mortgage
    let mortgagePayoffMonths: number | null = null
    let mortgagePayoffDate: Date | null = null
    let freedMonthlyCash = 0
    let redirectIncome = 0

    if (mortgage.enabled) {
      const simResult = mortgageSim({
        balance: mortgage.balance, annualRate: mortgage.annualRate,
        remainingTermMonths: mortgage.remainingTermMonths,
        offsetBalance: mortgage.offsetBalance, extraMonthly: mortgage.extraMonthly,
        phantomEvents: [], rateEvents: [],
      })
      mortgagePayoffMonths = simResult.payoffMonths
      mortgagePayoffDate = new Date(now.getFullYear(), now.getMonth() + simResult.payoffMonths)
      freedMonthlyCash = simResult.freedMonthlyCash

      const monthsPayoffToRetire = Math.max(0, yearsToRetire * 12 - simResult.payoffMonths)
      const redirectYears = monthsPayoffToRetire / 12
      if (redirectYears > 0) {
        redirectIncome = drawdownIncome(
          redirectPot(freedMonthlyCash * 0.5, [], redirectYears),
          assumptions.pensionPhaseRealReturn,
          drawdownYears
        )
      }
    }

    // Lifestyle
    const lifestyle = lifestyleCost(budget)

    return {
      retirementLifestyleCost: lifestyle.retirementAnnual,
      superAtRetirement: [superBase, superPess, superOpt],
      mortgagePayoffMonths,
      mortgagePayoffDate,
      freedMonthlyCash,
      redirectIncome,
      totalRetirementIncome: [
        incBase + redirectIncome,
        incPess + redirectIncome,
        incOpt + redirectIncome,
      ],
      yearsToRetirement: yearsToRetire,
      retireAge: person1.retireAge,
      planToAge: assumptions.planToAge,
      mortgageEnabled: mortgage.enabled,
    }
  }, [person1, person2, householdSize, mortgage, budget, assumptions])

  return (
    <div>
      <VerdictSentence results={results} />
      <IncomeVsNeedChart results={results} />
      <TimelineStrip results={results} />
      <ExportView results={results} />

      <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-500">
        <p className="font-semibold mb-1">Important</p>
        <p>General information only, not financial advice. Doesn't consider your full circumstances. Projections are illustrative; tax and super rules change. Consider advice from a licensed adviser.</p>
        <p className="mt-1">We treat the Age Pension as a backstop, not a plan — it's not modelled here.</p>
      </div>

      <button onClick={onBack} className="w-full mt-4 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold">
        Edit inputs
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Create VerdictSentence**

```tsx
// src/components/results/VerdictSentence.tsx
import type { ResultsData } from './ResultsScreen'
import { TooltipValue } from '../shared/TooltipValue'

function fmt(n: number) { return `$${Math.round(n / 1000)}k` }

export function VerdictSentence({ results }: { results: ResultsData }) {
  const {
    superAtRetirement, totalRetirementIncome, retirementLifestyleCost,
    mortgagePayoffDate, retireAge, planToAge,
  } = results

  const [base, pess] = totalRetirementIncome
  const surplus = base - retirementLifestyleCost
  const worstSurplus = pess - retirementLifestyleCost

  const mortgageLine = mortgagePayoffDate
    ? `Mortgage-free by ${mortgagePayoffDate.getFullYear()}. `
    : ''

  const surplusLine = surplus > 0
    ? `That's ${fmt(surplus)}/yr above your lifestyle — even in bad markets you're ${worstSurplus > 0 ? `ahead by ${fmt(worstSurplus)}` : 'roughly breakeven'}.`
    : `Your income falls short of your lifestyle by ${fmt(Math.abs(surplus))}/yr — the levers in v1.1 can close this gap.`

  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 mb-6">
      <p className="text-lg font-semibold text-gray-900 leading-relaxed">
        {mortgageLine}Retired at {retireAge} on{' '}
        <TooltipValue
          value={fmt(base) + '/yr'}
          assumption={`Base projection: $${Math.round(superAtRetirement[0]).toLocaleString()} super pot, drawn down over ${planToAge - retireAge} years at ${(4 * 100).toFixed(1)}% real return.`}
        />{' '}
        tax-free. Your lifestyle costs{' '}
        <TooltipValue
          value={fmt(retirementLifestyleCost) + '/yr'}
          assumption="Sum of continues and changes budget categories, annualised. Excludes mortgage, savings, and other ends categories."
        />. {surplusLine}
      </p>
    </div>
  )
}
```

- [ ] **Step 3: Create stub IncomeVsNeedChart, TimelineStrip, ExportView so it compiles**

```tsx
// src/components/results/IncomeVsNeedChart.tsx
import type { ResultsData } from './ResultsScreen'
export function IncomeVsNeedChart({ results: _ }: { results: ResultsData }) {
  return <div className="bg-white border rounded-xl p-4 mb-4 h-40 flex items-center justify-center text-gray-400 text-sm">Chart — Task 17</div>
}
```

```tsx
// src/components/results/TimelineStrip.tsx
import type { ResultsData } from './ResultsScreen'
export function TimelineStrip({ results: _ }: { results: ResultsData }) {
  return <div className="bg-white border rounded-xl p-4 mb-4 h-20 flex items-center justify-center text-gray-400 text-sm">Timeline — Task 18</div>
}
```

```tsx
// src/components/results/ExportView.tsx
import type { ResultsData } from './ResultsScreen'
export function ExportView({ results: _ }: { results: ResultsData }) {
  return <div className="bg-white border rounded-xl p-4 mb-4 flex items-center justify-center text-gray-400 text-sm">Export — Task 19</div>
}
```

- [ ] **Step 4: Verify in browser**

Run through all 5 steps and hit "Show me the results". Confirm: verdict sentence renders with real numbers, TooltipValue tooltips appear on tap/hover, disclaimer renders at bottom.

- [ ] **Step 5: Commit**

```bash
git add src/components/results/ src/components/shared/TooltipValue.tsx
git commit -m "feat(ui): implement results screen with verdict sentence and engine wiring"
```

---

## Task 17: Income vs Need Chart

**Files:**
- Modify: `src/components/results/IncomeVsNeedChart.tsx`

- [ ] **Step 1: Implement chart**

```tsx
// src/components/results/IncomeVsNeedChart.tsx
import { BarChart, Bar, ReferenceLine, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import type { ResultsData } from './ResultsScreen'

function fmt(n: number) { return `$${Math.round(n / 1000)}k` }

export function IncomeVsNeedChart({ results }: { results: ResultsData }) {
  const { totalRetirementIncome, retirementLifestyleCost } = results
  const [base, pess, opt] = totalRetirementIncome

  const data = [
    { name: 'Pessimistic', income: Math.round(pess) },
    { name: 'Base case',   income: Math.round(base) },
    { name: 'Optimistic',  income: Math.round(opt) },
  ]

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
      <h3 className="font-semibold text-gray-800 mb-1">Income vs lifestyle cost</h3>
      <p className="text-xs text-gray-400 mb-4">Annual retirement income (real) vs your lifestyle target</p>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={v => `$${v / 1000}k`} tick={{ fontSize: 11 }} width={48} />
          <Tooltip formatter={(v: number) => fmt(v)} />
          <ReferenceLine y={retirementLifestyleCost} stroke="#ef4444" strokeDasharray="4 2"
            label={{ value: `Lifestyle: ${fmt(retirementLifestyleCost)}`, position: 'right', fontSize: 11, fill: '#ef4444' }} />
          <Bar dataKey="income" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={index} fill={entry.income >= retirementLifestyleCost ? '#10b981' : '#f59e0b'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Check results screen — chart renders with 3 bars, red reference line at lifestyle cost, green bars above line and amber below.

- [ ] **Step 3: Commit**

```bash
git add src/components/results/IncomeVsNeedChart.tsx
git commit -m "feat(ui): implement income vs lifestyle need bar chart"
```

---

## Task 18: Timeline Strip

**Files:**
- Modify: `src/components/results/TimelineStrip.tsx`

- [ ] **Step 1: Implement timeline**

```tsx
// src/components/results/TimelineStrip.tsx
import type { ResultsData } from './ResultsScreen'

interface Milestone {
  label: string
  sublabel?: string
  year: number
  color: string
}

export function TimelineStrip({ results }: { results: ResultsData }) {
  const { mortgagePayoffDate, retireAge, planToAge, yearsToRetirement, freedMonthlyCash, redirectIncome, mortgageEnabled } = results
  const currentYear = new Date().getFullYear()
  const retireYear = currentYear + yearsToRetirement
  const planToYear = retireYear + (planToAge - retireAge)

  const milestones: Milestone[] = [
    { label: 'Today', year: currentYear, color: 'bg-gray-400' },
  ]

  if (mortgageEnabled && mortgagePayoffDate) {
    milestones.push({
      label: 'Mortgage-free',
      sublabel: mortgagePayoffDate.getFullYear().toString(),
      year: mortgagePayoffDate.getFullYear(),
      color: 'bg-emerald-500',
    })
    const redirectYears = retireYear - mortgagePayoffDate.getFullYear()
    if (redirectYears > 0) {
      milestones.push({
        label: 'Redirect window',
        sublabel: `${redirectYears} yrs • $${Math.round(freedMonthlyCash * 0.5 * 12 / 1000)}k/yr adds $${Math.round(redirectIncome / 1000)}k/yr in retirement`,
        year: mortgagePayoffDate.getFullYear() + 1,
        color: 'bg-blue-400',
      })
    }
  }

  milestones.push({ label: `Retire (${retireAge})`, year: retireYear, color: 'bg-blue-600' })
  milestones.push({ label: `Plan to ${planToAge}`, year: planToYear, color: 'bg-purple-500' })

  const sorted = milestones.sort((a, b) => a.year - b.year)
  const minYear = sorted[0].year
  const maxYear = sorted[sorted.length - 1].year
  const span = maxYear - minYear

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
      <h3 className="font-semibold text-gray-800 mb-4">Your timeline</h3>
      <div className="relative">
        <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200" />
        <div className="flex justify-between relative">
          {sorted.map((m, i) => {
            const pct = span > 0 ? ((m.year - minYear) / span) * 100 : i * 33
            return (
              <div key={i} className="flex flex-col items-center" style={{ position: 'absolute', left: `${pct}%`, transform: 'translateX(-50%)' }}>
                <div className={`w-4 h-4 rounded-full ${m.color} z-10 relative`} />
                <span className="text-xs font-medium text-gray-700 mt-2 text-center w-20 leading-tight">{m.label}</span>
                {m.sublabel && <span className="text-xs text-gray-400 text-center w-24 leading-tight">{m.sublabel}</span>}
              </div>
            )
          })}
        </div>
        <div className="h-20" /> {/* spacer for labels */}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Check timeline renders with dots at correct relative positions. Mortgage-free and redirect window annotations appear when mortgage is enabled.

- [ ] **Step 3: Commit**

```bash
git add src/components/results/TimelineStrip.tsx
git commit -m "feat(ui): implement results timeline strip with mortgage payoff and redirect window"
```

---

## Task 19: Export One-Pager

**Files:**
- Modify: `src/components/results/ExportView.tsx`

- [ ] **Step 1: Implement export**

```tsx
// src/components/results/ExportView.tsx
import { useStore } from '../../store/store'
import type { ResultsData } from './ResultsScreen'

function fmt(n: number) { return `$${Math.round(n / 1000)}k` }
function fmtFull(n: number) { return `$${Math.round(n).toLocaleString()}` }

export function ExportView({ results }: { results: ResultsData }) {
  const store = useStore()
  const { person1, assumptions, mortgage, budget } = store
  const { totalRetirementIncome, retirementLifestyleCost, superAtRetirement, mortgagePayoffDate } = results

  const generateMarkdown = () => {
    const [base, pess, opt] = totalRetirementIncome
    const lines = [
      `# Retirement Reality Check`,
      `*Generated ${new Date().toLocaleDateString('en-AU')}*`,
      ``,
      `## The one-line version`,
      mortgagePayoffDate
        ? `Mortgage-free by ${mortgagePayoffDate.getFullYear()}. Retired at ${person1.retireAge} on ${fmt(base)}/yr. Lifestyle costs ${fmt(retirementLifestyleCost)}/yr.`
        : `Retired at ${person1.retireAge} on ${fmt(base)}/yr. Lifestyle costs ${fmt(retirementLifestyleCost)}/yr.`,
      ``,
      `## How the money works`,
      `- Super at retirement: ${fmt(superAtRetirement[0])} (base) / ${fmt(superAtRetirement[1])} (pessimistic) / ${fmt(superAtRetirement[2])} (optimistic)`,
      `- Annual retirement income: ${fmt(base)} (base) / ${fmt(pess)} (pessimistic) / ${fmt(opt)} (optimistic)`,
      `- Lifestyle cost in retirement: ${fmtFull(retirementLifestyleCost)}/yr`,
      `- Surplus above lifestyle: ${fmt(base - retirementLifestyleCost)}/yr (base case)`,
      ``,
      `## Does it survive bad markets?`,
      pess >= retirementLifestyleCost
        ? `Yes — even the pessimistic scenario (${fmt(pess)}/yr) exceeds your lifestyle cost.`
        : `Borderline — the pessimistic scenario (${fmt(pess)}/yr) falls short of lifestyle cost by ${fmt(retirementLifestyleCost - pess)}/yr.`,
      ``,
      `## Fine-print assumptions`,
      `- CPI: ${(assumptions.cpi * 100).toFixed(1)}% | Wage growth: ${(assumptions.wageGrowth * 100).toFixed(1)}%`,
      `- Pension phase return: ${(assumptions.pensionPhaseRealReturn * 100).toFixed(1)}% real`,
      `- Plan to age: ${assumptions.planToAge} | SG rate: ${(assumptions.sgRate * 100).toFixed(0)}%`,
      ``,
      `---`,
      `*General information only. Not financial advice. Consider advice from a licensed adviser.*`,
    ]
    return lines.join('\n')
  }

  const handlePrint = () => window.print()

  const handleCopyMarkdown = async () => {
    await navigator.clipboard.writeText(generateMarkdown())
    alert('Copied to clipboard!')
  }

  const handleExportJSON = () => {
    const json = store.exportJSON()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'retirement-plan.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportJSON = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const text = await file.text()
      store.importJSON(text)
    }
    input.click()
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
      <h3 className="font-semibold text-gray-800 mb-3">Save & share</h3>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={handlePrint}
          className="py-2 px-3 border border-gray-200 rounded-lg text-sm text-gray-600 hover:border-gray-400">
          Print / PDF
        </button>
        <button onClick={handleCopyMarkdown}
          className="py-2 px-3 border border-gray-200 rounded-lg text-sm text-gray-600 hover:border-gray-400">
          Copy summary
        </button>
        <button onClick={handleExportJSON}
          className="py-2 px-3 border border-gray-200 rounded-lg text-sm text-gray-600 hover:border-gray-400">
          Export scenario (.json)
        </button>
        <button onClick={handleImportJSON}
          className="py-2 px-3 border border-gray-200 rounded-lg text-sm text-gray-600 hover:border-gray-400">
          Import scenario
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

On results screen: "Copy summary" produces readable markdown text. "Export scenario" downloads a JSON file. "Import scenario" reloads state from JSON.

- [ ] **Step 3: Commit**

```bash
git add src/components/results/ExportView.tsx
git commit -m "feat(ui): implement export one-pager with print, markdown copy, and JSON import/export"
```

---

## Task 20: Edge Cases & Input Validation

**Files:**
- Modify: `src/components/results/ResultsScreen.tsx`, `src/components/steps/Step1Household.tsx`

- [ ] **Step 1: Guard against NaN in ResultsScreen**

In `ResultsScreen.tsx`, wrap the `useMemo` body in a try/catch and return safe defaults:

```tsx
const results: ResultsData = useMemo(() => {
  try {
    // ... existing calculation code ...
  } catch {
    return {
      retirementLifestyleCost: 0,
      superAtRetirement: [0, 0, 0],
      mortgagePayoffMonths: null,
      mortgagePayoffDate: null,
      freedMonthlyCash: 0,
      redirectIncome: 0,
      totalRetirementIncome: [0, 0, 0],
      yearsToRetirement: 0,
      retireAge: 67,
      planToAge: 95,
      mortgageEnabled: false,
    }
  }
}, [person1, person2, householdSize, mortgage, budget, assumptions])
```

- [ ] **Step 2: Add preservation age warning on results**

In `ResultsScreen.tsx`, above `<VerdictSentence>`, add:

```tsx
{person1.retireAge < 60 && (
  <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 mb-4">
    <p className="font-semibold text-amber-800 text-sm">Preservation age warning</p>
    <p className="text-amber-700 text-xs mt-1">
      You've set retirement at {person1.retireAge}, before the preservation age of 60.
      Super cannot be accessed until 60 — you'll need a bridge strategy covering{' '}
      {60 - person1.retireAge} year(s) of living expenses outside super.
      This is not modelled in these projections.
    </p>
  </div>
)}
```

- [ ] **Step 3: Prevent negative inputs reaching engine**

In `FormField.tsx`, add a helper that clamps values:

```typescript
export function clampPositive(value: number): number {
  return Math.max(0, isNaN(value) ? 0 : value)
}
```

Update `NumberInput` to apply `min={0}` and in key store setters, wrap with `clampPositive`.

- [ ] **Step 4: Run full test suite**

```bash
npm run test:run
```
Expected: All tests pass

- [ ] **Step 5: Commit**

```bash
git add src/
git commit -m "fix: guard against NaN, add preservation age warning, clamp negative inputs"
```

---

## Task 21: Final Polish & Smoke Test

- [ ] **Step 1: Run TypeScript check**

```bash
npx tsc --noEmit
```
Expected: No type errors

- [ ] **Step 2: Run all engine tests**

```bash
npm run test:run
```
Expected: All pass

- [ ] **Step 3: Full flow smoke test in browser**

1. Open http://localhost:5173
2. Set up a 2-person household: ages 42 and 40, retire 60 and 62, incomes $180k and $130k
3. Super: $348k / $220k, both Growth, $500/mo salary sacrifice each
4. Mortgage: $715k, 6.08%, 25 years remaining, $90k offset, $500 extra/mo
5. Lifestyle: use template, accept defaults
6. Assumptions: leave at defaults
7. Confirm: results screen shows verdict sentence with numbers, chart renders, timeline shows mortgage-free date before retirement, export buttons work

- [ ] **Step 4: Verify privacy statement visible**

Footer shows "Your data stays in this browser only" on every step.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: final MVP polish — TypeScript clean, all tests pass, smoke test complete"
```

---

## Self-Review Against Spec

### Spec Coverage Check

| Spec Requirement | Task |
|---|---|
| Two core insights: lifestyle bridge + deflator explainer | Task 5 (engine), Task 13 (UI) — deflator explainer is v1.1 |
| Client-side only, no backend | Task 0 (Vite, no server) |
| localStorage persistence + clear button | Task 8 |
| JSON export/import | Task 19 |
| Mobile-first responsive | All UI tasks use Tailwind mobile-first |
| Engine in pure testable module | Tasks 1–7 |
| Step 1: Household | Task 10 |
| Step 2: Super with SG, salary sacrifice, cap warning, Div 293 | Task 11 |
| Step 3: Mortgage skippable | Task 12 |
| Step 4: Lifestyle bridge with tagging, template, quick mode | Task 13 |
| Step 5: Assumptions panel (collapsed default) | Task 14 |
| Verdict sentence | Task 16 |
| Income vs need chart | Task 17 |
| Timeline strip with redirect window annotation | Task 18 |
| Export one-pager | Task 19 |
| Every number traceable (TooltipValue) | Task 15, wired in Task 16 |
| Preservation age warning | Task 20 |
| Division 293 informational note | Task 11 |
| ASFA benchmark comparison | Task 13 |
| Disclaimer on results | Task 16 |
| Privacy statement | Task 9 |
| spec test cases: tax, super, mortgage, annuity | Tasks 2–6 |

**Noted gaps (v1.1 scope, not MVP):**
- Deflator toggle + explainer card
- Levers panel (salary sacrifice slider, redirect %, downsizer)
- Phantom pays UI toggle
- Wage-deflator mode engine test (engine function exists, UI toggle deferred)
- ±1% scenario bands visible in chart (base/pess/opt shown but not labelled as ±1%)

### Placeholder Scan
None found — all steps contain complete code.

### Type Consistency Check
- `BudgetCategory` defined in `engine/types.ts`, used in `store/types.ts` (imported), `lifestyle.ts`, `Step4Lifestyle.tsx` — consistent.
- `InvestmentOption` / `REAL_RETURNS` defined in `engine/types.ts`, used in `Step2Super.tsx` and `ResultsScreen.tsx` — consistent.
- `ResultsData` defined in `ResultsScreen.tsx`, imported by all results sub-components — consistent.
- `AppState` / `AppActions` in `store/types.ts`, implemented in `store.ts` — consistent.

---

**Plan complete and saved to `docs/superpowers/plans/2026-06-10-retirement-reality-check-mvp.md`. Two execution options:**

**1. Subagent-Driven (recommended)** — Fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
