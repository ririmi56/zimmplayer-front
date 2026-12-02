import type { Track } from '../api/client'
import { type RepeatMode, usePlayer } from './store'

/**
 * La file locale survit a un rechargement de la page.
 *
 * Avant, recharger perdait tout : la file, le titre en cours et la position.
 * On garde l'essentiel dans le navigateur et on le rend EN PAUSE : relancer
 * le son tout seul a l'ouverture d'un onglet surprendrait, et Chrome le
 * refuserait de toute facon sans geste de l'utilisateur.
 *
 * Ne concerne que l'ecoute solo : la file d'une session vit sur le serveur.
 */

const KEY = 'zimmplayer.lecteur'
const VERSION = 1
/** La position bouge quatre fois par seconde : on ne l'ecrit pas a chaque fois. */
const POSITION_EVERY_MS = 5000

export type Saved = {
  v: typeof VERSION
  queue: Track[]
  index: number
  order: number[]
  position: number
  volume: number
  muted: boolean
  shuffle: boolean
  repeat: RepeatMode
  autoplay: boolean
}

type PlayerSlice = ReturnType<typeof usePlayer.getState>

export function snapshot(state: PlayerSlice): Saved {
  return {
    v: VERSION,
    queue: state.queue,
    index: state.index,
    order: state.order,
    position: state.currentTime,
    volume: state.volume,
    muted: state.muted,
    shuffle: state.shuffle,
    repeat: state.repeat,
    autoplay: state.autoplay,
  }
}

const REPEATS: RepeatMode[] = ['off', 'all', 'one']

/**
 * Etat a rendre au lecteur, ou null si la sauvegarde est absente ou
 * illisible. Un format inattendu (ancienne version, valeur bricolee) est
 * ignore plutot que de casser le lecteur au demarrage.
 */
export function restored(raw: string | null): Partial<PlayerSlice> | null {
  if (!raw) return null
  let saved: Saved
  try {
    saved = JSON.parse(raw)
  } catch {
    return null
  }
  if (saved?.v !== VERSION || !Array.isArray(saved.queue)) return null
  const queue = saved.queue
  const index = Number.isInteger(saved.index) && saved.index >= 0 && saved.index < queue.length
    ? saved.index
    : 0
  const order =
    Array.isArray(saved.order) && saved.order.length === queue.length ? saved.order : []
  const position = typeof saved.position === 'number' && saved.position > 0 ? saved.position : 0
  return {
    queue,
    index,
    order,
    shuffle: Boolean(saved.shuffle) && order.length === queue.length,
    repeat: REPEATS.includes(saved.repeat) ? saved.repeat : 'off',
    autoplay: saved.autoplay !== false,
    volume: typeof saved.volume === 'number' ? Math.min(1, Math.max(0, saved.volume)) : 1,
    muted: Boolean(saved.muted),
    isPlaying: false,
    currentTime: position,
    duration: queue[index]?.duration_s ?? 0,
    // Applique par AudioEngine au chargement de la source.
    seekTo: queue.length > 0 && position > 0 ? position : null,
  }
}

/** Branche la sauvegarde. A appeler une fois, avant le premier rendu. */
export function installPersistence(storage: Storage = window.localStorage): void {
  const etat = restored(storage.getItem(KEY))
  if (etat) usePlayer.setState(etat)

  let lastWrite = 0
  const write = () => {
    lastWrite = Date.now()
    try {
      storage.setItem(KEY, JSON.stringify(snapshot(usePlayer.getState())))
    } catch {
      // Stockage plein ou refuse : perdre la reprise ne doit rien casser.
    }
  }

  usePlayer.subscribe((state, previous) => {
    const structure =
      state.queue !== previous.queue ||
      state.index !== previous.index ||
      state.order !== previous.order ||
      state.volume !== previous.volume ||
      state.muted !== previous.muted ||
      state.shuffle !== previous.shuffle ||
      state.repeat !== previous.repeat ||
      state.autoplay !== previous.autoplay ||
      state.isPlaying !== previous.isPlaying
    if (structure || Date.now() - lastWrite >= POSITION_EVERY_MS) write()
  })
  // Le dernier etat, position comprise, au moment ou l'on quitte la page.
  window.addEventListener('pagehide', write)
}
