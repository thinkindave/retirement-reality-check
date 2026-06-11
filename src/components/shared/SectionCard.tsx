interface Props {
  num: number
  title: string
  summary?: string
  isOpen: boolean
  isComplete: boolean
  canDone?: boolean
  optional?: boolean
  onToggle: () => void
  onDone: () => void
  children: React.ReactNode
}

export function SectionCard({
  num, title, summary, isOpen, isComplete, canDone = true,
  optional, onToggle, onDone, children,
}: Props) {
  return (
    <div
      className="rounded-xl bg-surface overflow-hidden border border-line transition-all"
      style={isComplete && !isOpen ? { borderLeftWidth: '3px', borderLeftColor: '#10B981' } : undefined}
    >
      {/* Header — always clickable */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-4 py-4 text-left hover:bg-elevated/50 transition-colors"
      >
        <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
          isComplete ? 'bg-accent text-body' : 'bg-elevated text-dim'
        }`}>
          {isComplete ? '✓' : num}
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink text-sm">{title}</span>
            {optional && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-elevated text-dim">optional</span>
            )}
          </div>
          {!isOpen && summary && (
            <p className="text-xs text-soft mt-0.5 truncate">{summary}</p>
          )}
        </div>

        <span
          className={`text-soft text-lg leading-none transition-transform duration-200 select-none ${isOpen ? 'rotate-90' : ''}`}
          style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 200ms ease' }}
        >
          ›
        </span>
      </button>

      {/* Expanded content */}
      {isOpen && (
        <div className="border-t border-line/50 px-4 pt-4 pb-4">
          {children}
          <button
            onClick={onDone}
            disabled={!canDone}
            className="mt-5 w-full py-2.5 rounded-lg bg-accent text-body text-sm font-semibold
              disabled:opacity-40 disabled:cursor-not-allowed
              hover:opacity-90 transition-opacity"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  )
}
