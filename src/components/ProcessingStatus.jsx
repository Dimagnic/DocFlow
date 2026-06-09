import { STEPS } from '@/hooks/useConverter'
import { CheckCircle, Circle, Loader } from 'lucide-react'

export default function ProcessingStatus({ step }) {
  const currentIdx = STEPS.findIndex(s => s.id === step)

  return (
    <div className="card space-y-3">
      <p className="text-sm font-semibold text-brand mb-4">Procesando documento...</p>
      {STEPS.filter(s => s.id !== 'done').map((s, i) => {
        const done    = i < currentIdx
        const active  = i === currentIdx
        return (
          <div key={s.id} className="flex items-center gap-3">
            <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center">
              {done   && <CheckCircle size={20} className="text-green-500"/>}
              {active && <Loader size={20} className="text-accent animate-spin"/>}
              {!done && !active && <Circle size={20} className="text-gray-200"/>}
            </div>
            <span className={
              'text-sm ' +
              (done   ? 'text-green-600 font-medium' :
               active ? 'text-accent font-semibold'  :
                        'text-gray-300')
            }>{s.label}</span>
          </div>
        )
      })}
    </div>
  )
}