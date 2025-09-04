import React from 'react'

export default function ProgressBar({ steps, current }) {
  return (
    <div className="bg-gray-50 px-4 py-3">
      <div className="flex items-center justify-between">
        {steps.map((step, idx) => {
          const isActive = current === step.id
          const isDone = current > step.id
          return (
            <React.Fragment key={step.id}>
              <div className={`flex items-center space-x-2
                  ${isActive
                    ? 'text-emerald-600'
                    : isDone
                      ? 'text-emerald-500'
                      : 'text-gray-400'}
                `}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center
                    ${isActive
                      ? 'bg-emerald-500 text-white'
                      : isDone
                        ? 'bg-emerald-100 text-emerald-600'
                        : 'bg-gray-200'}
                  `}
                >
                  {isDone ? '✓' : step.id}
                </div>
                <div className="hidden md:block">
                  <p className="text-xs font-medium">{step.label}</p>
                </div>
              </div>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 ${
                  isDone ? 'bg-emerald-300' : 'bg-gray-300'
                }`} />
              )}
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}
