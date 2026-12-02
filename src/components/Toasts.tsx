import { useToasts } from '../state/toasts'

/** Les confirmations, au-dessus de la barre de lecture. */
export function Toasts() {
  const toasts = useToasts((s) => s.toasts)
  if (toasts.length === 0) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-full px-4 py-2 text-sm shadow-xl ${
            toast.error
              ? 'bg-red-500/90 text-white'
              : 'border border-neutral-700 bg-neutral-800 text-neutral-100'
          }`}
        >
          {toast.text}
        </div>
      ))}
    </div>
  )
}
