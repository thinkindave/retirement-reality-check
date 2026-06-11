# Spec: "Retirement Reality Check" — a calculator that explains itself

## What this is

A client-side web app for Australian couples/individuals that answers: **"What does retirement actually look like for us?"** — not with a single scary number, but by walking the user through the same reasoning a good adviser would: what your life really costs, what costs disappear before retirement, what your super becomes, when your mortgage ends, and which levers matter.

### The two core insights this app is built on (differentiators — do not cut these)

1. **The lifestyle bridge.** Standard calculators ask for a replacement rate (e.g. "70% of income"). This is wrong for most savers: nearly half of a typical household's outflow is mortgage, kids, and savings — none of which need replacing at 60+. This app derives the retirement income target *bottom-up from the user's actual budget*, by tagging each expense as `ends`, `continues`, or `changes` at retirement. A household grossing $314k may discover their real lifestyle costs $99k/yr.
2. **The deflator explainer.** Calculators disagree mostly because of *invisible methodology*, chiefly: deflating by wage growth (MoneySmart, ~3.7%) vs CPI (~2.5%), which changes a 19-year projection by ~20%. The app shows results in CPI terms by default with a toggle to "MoneySmart mode" (wage deflator), and explains the difference in one plain paragraph. This is the app's credibility moment.

## Audience & tone

Australians 30–55 doing their own planning. Plain language, no jargon without an inline explanation. Tone: calm, honest, "the plan probably works better than you think — here's exactly why." Every number traceable: any figure on screen can be tapped/hovered to show the assumption behind it.

## Tech constraints

- **Single-page React app, 100% client-side. No backend, no accounts, no analytics on financial data.** Privacy is a feature: state the data never leaves the browser.
- Persist state to `localStorage` with explicit "clear my data" button. Offer JSON export/import of a scenario.
- Mobile-first responsive. Charts: lightweight (recharts or similar).
- All calculations in a pure, unit-tested module (`/src/engine/`) separate from UI. This module is the heart of the app — build and test it first.

## User flow (5 steps + results)

### Step 1 — Household
- 1 or 2 people. For each: age, target retirement age (default 67), gross annual income, employment basis note (salaried/contractor affects nothing in math, but show a tip about variable income buffers).

### Step 2 — Super
- Per person: current balance, fund name (text), investment option → maps to a return profile: `High growth | Growth | Balanced | Conservative` with default **real** net returns of 4.5% / 4.0% / 3.5% / 2.5% (after fees and earnings tax), each run with ±1% scenario bands.
- Contributions auto-computed: SG 12% of gross + optional salary sacrifice ($/mo or % toggle). Apply 15% contributions tax. Warn (non-blocking) when total concessional > $30k cap; mention carry-forward eligibility if balance < $500k.

### Step 3 — Mortgage (skippable if renting/paid off)
- Loan balance, interest rate, remaining term, offset balance, extra $/mo into offset.
- **Phantom pays module (optional, behind "I'm paid fortnightly" toggle):** per person, fortnightly pay anchor date + per-extra-pay sweep amount. Engine generates the actual calendar of 3-pays-in-a-month events (≈2/yr per person, occasional 5-extra years) and injects sweeps into the offset on those months. Show "extra pay events found: ~N/yr ≈ $X/yr".
- Optional rate-cut scenario: rate change of X% after N months, with a "keep repayments unchanged" toggle.

### Step 4 — The lifestyle bridge (the signature step)
- User enters budget categories (name + $/mo). Provide a starter template (~20 common categories) and a "quick mode" (just enter total monthly spend, then drag sliders for "mortgage", "kids", "savings" portions).
- Each category gets a tag:
  - `ends` (mortgage, kids' costs, savings contributions, debt repayments, income protection insurance)
  - `continues` (utilities, splurge, eating out, gifts...)
  - `changes` → user sets retirement amount; pre-fill smart suggestions: groceries −25–30%, fuel/transport −30%, healthcare **+60–70%** (the one that grows)
- Output: **"Your retirement lifestyle costs $X/yr"** with a waterfall chart from current spend down to retirement spend. Also show vs ASFA comfortable couple/single benchmark (make this a config constant; ~$75k couple as of 2026).

### Step 5 — Assumptions panel (collapsed by default, all editable)
CPI 2.5%, wage growth 3.7%, deflator mode (CPI default / wage), pension-phase real return 4.0%, plan-to age (default 95), tax year brackets (2025–26 resident + 2% Medicare, stored as data so updatable), SG rate 12%, concessional cap $30k.

## Results screen

1. **The verdict sentence**, generated, e.g.: "Mortgage-free at 52. Retired at 60 on $152k/yr tax-free. Your lifestyle costs $99k — that's $53k/yr of travel money. Even in bad markets you clear your lifestyle by $20k."
2. **Income vs need chart**: horizontal bar/band — lifestyle cost line vs income under Conservative/Base/Optimistic, with and without redirect.
3. **Timeline strip**: now → mortgage-free date → redirect window → retirement → plan-to age. Annotate the redirect window: "investing the old mortgage payment for N years adds $X/yr to retirement income."
4. **Levers panel** (interactive, each shows Δ income/yr and Δ cost/mo):
   - Salary sacrifice slider per person (show "costs $X/mo take-home → +$Y/yr in retirement, forever" using marginal-rate-vs-15% arithmetic)
   - Redirect % of freed mortgage payment (0–100%, default 50%)
   - Phantom sweep on/off
   - Downsizer: lump sum into super at retirement (cap $300k/person), show +$/yr
   - Extra offset $/mo
5. **"Why other calculators disagree"** card: deflator toggle that visibly re-renders all numbers, plus 3 bullet explanations (deflator, gross-vs-net replacement targets, ignored mortgage-payoff dividend).
6. **Export one-pager**: generate a plain-language markdown/print view summarising the plan (mirror the structure: one-line version / how the money works / timeline / does it survive bad markets / levers / fine-print assumptions). This is the artifact users share with a partner.

## Calculation engine spec (`/src/engine/`)

All in **real terms** internally (today's dollars). Nominal only where needed (mortgage).

```
takeHome(gross, salSac) -> gross - salSac - tax(gross - salSac)
  tax: 2025-26 brackets [18200@0, 45000@16%, 135000@30%, 190000@37%, ∞@45%] + 2% Medicare

superProject(balance, annualConcessional, realReturn, years)
  yearly: bal = bal*(1+r) + concessional*0.85   // contributions flat in real terms (wages≈CPI assumption when in CPI mode)
  wage-deflator mode: run nominal (return = real + CPI), grow contributions at wage rate, deflate final by wage rate

mortgageSim(balance, annualRate, termMonths, offset0, extraMonthly, phantomCalendar, rateEvents)
  repayment = amortised P&I at current rate over remaining term (recompute on rate events unless holdRepayment)
  monthly: interest = max(bal - offset, 0) * r/12; bal += interest - pmt; offset += extra + phantom(month)
  payoff when bal <= offset. Return: payoffDate, totalInterest, freedMonthlyCash (pmt + extra)

phantomCalendar(anchorDate[], sweepAmount[])
  for each person: enumerate fortnights; months containing a 3rd pay → event of sweepAmount

redirectPot(monthly, annualLumps, years, realReturn=0.045)  // freed cash invested payoff→retirement

drawdownIncome(pot, realReturn=0.04, yearsTo=planToAge-retireAge)
  annuity: pot * r / (1 - (1+r)^-n)   // level real income, pot exhausts at planTo age

lifestyleCost(categories[]) -> sum of continues + changed amounts, annualised
```

**Tests (must pass):** tax($188,180) ≈ $54.7k incl Medicare; superProject(348k, 29.1k, 4.5%, 19) ≈ $1.52m; mortgageSim(715k, 6.08%, 300, 90k, 500, ~16k/yr phantom) → payoff ≈ 11 yrs & interest ≈ $228k; annuity(2.55m, 4%, 35) ≈ $137k; wage-deflator mode reduces a 19-yr projection by ≈20% vs CPI mode.

## Edge cases & guardrails

- Retirement age < 60: show preservation-age warning and require a "bridge" pot outside super; flag the gap years explicitly rather than silently failing.
- Income > $250k incl. super: note Division 293 (extra 15% on concessional) — informational only.
- Single-person mode: all couple logic degrades gracefully; ASFA single benchmark.
- No mortgage: skip step 3, redirect lever hidden.
- Negative/zero inputs validated inline; never NaN on screen.

## Disclaimers (non-negotiable, displayed on results)

"General information only, not financial advice. Doesn't consider your full circumstances. Projections are illustrative; tax and super rules change. Consider advice from a licensed adviser." No Age Pension modelling in v1 — state plainly: "We treat the Age Pension as a backstop, not a plan."

## Phases

- **MVP:** engine + steps 1–4 + results items 1–3 + export. Quick mode for budget.
- **v1.1:** levers panel, phantom pays, deflator toggle + explainer card.
- **Later (only if it earns it):** Age Pension assets-test taper, scenario save/compare, embed-friendly version for Substack posts.

## Definition of done (MVP)

A user with a payslip, a super statement, and a rough budget gets from blank screen to "the verdict sentence" in under 10 minutes on a phone, and every number they see can reveal the assumption that produced it.
