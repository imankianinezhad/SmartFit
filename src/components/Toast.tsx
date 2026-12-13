import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react'
import { cn, uid } from '@/lib/utils'

type Tone = 'success' | 'error' | 'info'
interface T { id: string; text: string; tone: Tone }
const Ctx = createContext<(text: string, tone?: Tone) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([])
  const push = useCallback((text: string, tone: Tone = 'success') => {
    const id = uid()
    setItems((x) => [...x, { id, text, tone }])
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3500)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={cn('pointer-events-auto flex max-w-md animate-slide-up items-center gap-2 rounded-xl px-4 py-3 text-sm text-white shadow-lg', i.tone === 'error' ? 'bg-rose-600' : i.tone === 'info' ? 'bg-slate-800' : 'bg-brand-700')}>
            {i.tone === 'error' ? <AlertTriangle className="h-4 w-4" /> : i.tone === 'info' ? <Info className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {i.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
export const useToast = () => useContext(Ctx)
