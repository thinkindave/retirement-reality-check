import { BarChart, Bar, ReferenceLine, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import type { ResultsData } from './ResultsScreen'

function fmt(n: number) { return `$${Math.round(n / 1000)}k` }

const TICK_STYLE = { fontSize: 11, fill: '#9CA3AF' }
const AXIS_LINE  = { stroke: '#374151' }

export function IncomeVsNeedChart({ results }: { results: ResultsData }) {
  const { totalRetirementIncome, retirementLifestyleCost } = results
  const [base, pess, opt] = totalRetirementIncome

  const data = [
    { name: 'Pessimistic', income: Math.round(pess) },
    { name: 'Base case',   income: Math.round(base) },
    { name: 'Optimistic',  income: Math.round(opt)  },
  ]

  return (
    <div className="bg-surface border border-line rounded-xl p-4 mb-4">
      <p className="font-semibold text-ink mb-0.5">Income vs lifestyle cost</p>
      <p className="text-xs text-dim mb-4">Annual retirement income (real) vs your lifestyle target</p>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <XAxis dataKey="name" tick={TICK_STYLE} axisLine={AXIS_LINE} tickLine={AXIS_LINE} />
          <YAxis
            tickFormatter={v => `$${v / 1000}k`}
            tick={TICK_STYLE}
            axisLine={AXIS_LINE}
            tickLine={AXIS_LINE}
            width={48}
          />
          <Tooltip
            formatter={(v) => [fmt(v as number), 'Annual income']}
            contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }}
            labelStyle={{ color: '#F9FAFB', fontWeight: 600 }}
            itemStyle={{ color: '#9CA3AF' }}
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          />
          <ReferenceLine
            y={retirementLifestyleCost}
            stroke="#EF4444"
            strokeDasharray="4 2"
            label={{ value: `Need: ${fmt(retirementLifestyleCost)}`, position: 'right', fontSize: 10, fill: '#EF4444' }}
          />
          <Bar dataKey="income" radius={[4, 4, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.income >= retirementLifestyleCost ? '#10B981' : '#F59E0B'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
