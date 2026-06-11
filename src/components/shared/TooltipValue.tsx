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
