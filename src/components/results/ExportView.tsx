import { useStore } from '../../store/store'
import type { ResultsData } from './ResultsScreen'

function fmt(n: number) { return `$${Math.round(n / 1000)}k` }
function fmtFull(n: number) { return `$${Math.round(n).toLocaleString()}` }

export function ExportView({ results }: { results: ResultsData }) {
  const store = useStore()
  const { person1, assumptions } = store
  const { totalRetirementIncome, retirementLifestyleCost, superAtRetirement, mortgagePayoffDate, mortgagePaidBeforeRetirement } = results

  const generateMarkdown = () => {
    const [base, pess, opt] = totalRetirementIncome
    return [
      `# Retirement Reality Check`,
      `*Generated ${new Date().toLocaleDateString('en-AU')}*`,
      ``,
      `## The one-line version`,
      mortgagePaidBeforeRetirement && mortgagePayoffDate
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
    ].join('\n')
  }

  const handleExportJSON = () => {
    const blob = new Blob([store.exportJSON()], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'retirement-plan.json' })
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportJSON = () => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json' })
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) store.importJSON(await file.text())
    }
    input.click()
  }

  const btnClass = "py-2 px-3 border border-line rounded-lg text-sm text-soft hover:border-soft hover:text-ink transition-colors"

  return (
    <div className="bg-surface border border-line rounded-xl p-4 mb-4">
      <p className="font-semibold text-ink mb-3">Save &amp; share</p>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => window.print()} className={btnClass}>Print / PDF</button>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(generateMarkdown())
            alert('Copied to clipboard!')
          }}
          className={btnClass}
        >Copy summary</button>
        <button onClick={handleExportJSON} className={btnClass}>Export scenario (.json)</button>
        <button onClick={handleImportJSON} className={btnClass}>Import scenario</button>
      </div>
    </div>
  )
}
