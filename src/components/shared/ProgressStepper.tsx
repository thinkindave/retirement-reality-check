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
