import { useEffect } from 'react'
import { AIDE } from '../player/shortcuts'

/** La liste des raccourcis clavier, ouverte par « ? ». */
export function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const echap = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', echap)
    return () => window.removeEventListener('keydown', echap)
  }, [onClose])

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-label="Raccourcis clavier"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-neutral-700 bg-neutral-900 p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-100">Raccourcis clavier</h2>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="text-neutral-500 hover:text-neutral-200"
          >
            ✕
          </button>
        </div>
        <dl className="space-y-2 text-sm">
          {AIDE.map(({ touches, action }) => (
            <div key={touches} className="flex items-center justify-between gap-4">
              <dt>
                <kbd className="rounded border border-neutral-600 bg-neutral-800 px-2 py-0.5 font-mono text-xs text-neutral-200">
                  {touches}
                </kbd>
              </dt>
              <dd className="text-neutral-300">{action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
