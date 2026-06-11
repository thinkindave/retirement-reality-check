import { useState } from 'react'
import { SCENARIOS } from '../../dev/scenarios'
import { useStore } from '../../store/store'

export function ScenarioSwitcher() {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState<string | null>(null)

  const load = (id: string) => {
    const scenario = SCENARIOS.find(s => s.id === id)
    if (!scenario) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(useStore as any).setState(scenario.state)
    setLoaded(id)
    setOpen(false)
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 font-sans">
      {open ? (
        <div className="bg-surface border border-line rounded-xl shadow-xl w-72 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-line">
            <span className="text-xs font-semibold text-accent uppercase tracking-wider">Dev: Load Scenario</span>
            <button onClick={() => setOpen(false)} className="text-dim hover:text-ink text-lg leading-none">×</button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {SCENARIOS.map(s => (
              <button
                key={s.id}
                onClick={() => load(s.id)}
                className={`w-full text-left px-3 py-2.5 border-b border-line/50 hover:bg-elevated transition-colors ${
                  loaded === s.id ? 'bg-accent/10' : ''
                }`}
              >
                <p className="text-sm font-medium text-ink">{s.label}</p>
                <p className="text-xs text-dim mt-0.5 leading-snug">{s.description}</p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="bg-elevated border border-line rounded-lg px-3 py-1.5 text-xs font-semibold text-dim hover:text-ink hover:border-soft transition-colors shadow-lg"
        >
          {loaded ? `▶ ${SCENARIOS.find(s => s.id === loaded)?.label ?? 'Scenario'}` : '⚙ Dev scenarios'}
        </button>
      )}
    </div>
  )
}
