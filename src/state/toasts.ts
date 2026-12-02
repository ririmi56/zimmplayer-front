import { create } from 'zustand'

/**
 * Confirmations breves (« Ajouté à la file »).
 *
 * Ajouter a la file ou a une playlist ne change rien a l'ecran qu'on
 * regarde : sans un mot, on ne sait pas si le clic a porte, et on reclique —
 * d'ou des doublons dans la file.
 */
type Toast = { id: number; text: string; error: boolean }

type ToastState = {
  toasts: Toast[]
  notify: (text: string, error?: boolean) => void
  dismiss: (id: number) => void
}

let nextId = 1
const DURATION_MS = 2500

export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  notify: (text, error = false) => {
    const id = nextId++
    set({ toasts: [...get().toasts, { id, text, error }].slice(-3) })
    window.setTimeout(() => get().dismiss(id), DURATION_MS)
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}))

export const notify = (text: string, error = false) => useToasts.getState().notify(text, error)
