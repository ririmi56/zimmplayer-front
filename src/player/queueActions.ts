import type { Track } from '../api/client'
import { useIdentity } from '../state/identity'
import { useEnqueue, usePlayNowInSession } from '../state/session'
import { notify } from '../state/toasts'
import { usePlayer } from './store'

const titres = (n: number) => `${n} titre${n > 1 ? 's' : ''}`

/**
 * Lire, lire ensuite, ajouter a la file : les memes gestes, qu'on soit dans
 * une session ou en ecoute solo.
 *
 * Avant, « Ajouter a la file » n'existait qu'en session, et rien ne disait si
 * l'ajout avait porte. Chaque geste confirme desormais ce qu'il a fait.
 */
export function useQueueActions() {
  const inSession = useIdentity((s) => s.sessionId) != null
  const playQueue = usePlayer((s) => s.playQueue)
  const shuffleOn = usePlayer((s) => s.shuffle)
  const toggleShuffle = usePlayer((s) => s.toggleShuffle)
  const playNextLocal = usePlayer((s) => s.playNext)
  const enqueueLocal = usePlayer((s) => s.enqueue)
  const enqueue = useEnqueue()
  const playNowInSession = usePlayNowInSession()

  const fail = (error: unknown) => notify((error as Error).message, true)

  return {
    inSession,
    pending: enqueue.isPending || playNowInSession.isPending,

    play: (tracks: Track[], startIndex = 0) => {
      if (tracks.length === 0) return
      if (!inSession) return playQueue(tracks, startIndex)
      playNowInSession.mutate(
        { trackIds: tracks.map((t) => t.id), startIndex },
        { onError: fail },
      )
    },

    /**
     * Tout lire dans le desordre. En solo, c'est le mode aleatoire du lecteur
     * qu'on active : il reste visible et se desactive d'un clic. En session,
     * la file partagee n'a pas de mode aleatoire : on l'envoie deja melangee.
     */
    playShuffled: (tracks: Track[]) => {
      if (tracks.length === 0) return
      if (!inSession) {
        if (!shuffleOn) toggleShuffle()
        return playQueue(tracks, Math.floor(Math.random() * tracks.length))
      }
      playNowInSession.mutate(
        { trackIds: melange(tracks).map((t) => t.id), startIndex: 0 },
        { onError: fail },
      )
    },

    playNext: (tracks: Track[]) => {
      if (tracks.length === 0) return
      const done = () => notify(`${titres(tracks.length)} à lire ensuite`)
      if (!inSession) {
        playNextLocal(tracks)
        return done()
      }
      enqueue.mutate(
        { track_ids: tracks.map((t) => t.id), next: true },
        { onSuccess: done, onError: fail },
      )
    },

    addToQueue: (tracks: Track[]) => {
      if (tracks.length === 0) return
      const done = () => notify(`${titres(tracks.length)} ajouté${tracks.length > 1 ? 's' : ''} à la file`)
      if (!inSession) {
        enqueueLocal(tracks)
        return done()
      }
      enqueue.mutate(
        { track_ids: tracks.map((t) => t.id) },
        { onSuccess: done, onError: fail },
      )
    },
  }
}

function melange<T>(items: T[]): T[] {
  const copie = [...items]
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copie[i], copie[j]] = [copie[j], copie[i]]
  }
  return copie
}
