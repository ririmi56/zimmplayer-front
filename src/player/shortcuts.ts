import { useEffect } from 'react'
import { useLikes } from '../state/likes'
import { useCurrentSession, useSessionControl } from '../state/session'
import { useNowPlaying } from './nowPlaying'
import { basculeSurEspace } from './spacebar'
import { usePlayer } from './store'

/** Pas d'avance ou de recul, en secondes, pour ← et →. */
export const SEEK_STEP_S = 10

export type Raccourci =
  | 'lecture'
  | 'avancer'
  | 'reculer'
  | 'suivant'
  | 'precedent'
  | 'muet'
  | 'aimer'
  | 'chercher'
  | 'aide'

export type Touche = {
  key: string
  shift: boolean
  /** Ctrl, Alt ou Meta : raccourcis du systeme ou du navigateur. */
  modifie: boolean
  balise: string
  role: string | null
  editable: boolean
}

/** Les raccourcis, tels que les affiche l'aide (`?`). */
export const AIDE: { touches: string; action: string }[] = [
  { touches: 'Espace', action: 'Lecture / pause' },
  { touches: '← / →', action: `Reculer / avancer de ${SEEK_STEP_S} s` },
  { touches: 'Maj + ← / →', action: 'Titre précédent / suivant' },
  { touches: 'M', action: 'Couper le son (écoute locale)' },
  { touches: 'L', action: 'Aimer le titre en cours' },
  { touches: '/', action: 'Rechercher' },
  { touches: '?', action: 'Afficher cette aide' },
  { touches: 'Échap', action: 'Fermer, ou annuler une sélection' },
]

/**
 * Le raccourci que declenche une touche, ou null.
 *
 * Isole du hook parce que c'est ici que sont toutes les decisions, et qu'un
 * hook qui ecoute la fenetre ne se teste pas sans DOM.
 */
export function raccourci(touche: Touche): Raccourci | null {
  if (touche.modifie) return null
  if (touche.key === ' ' || touche.key === 'Spacebar') {
    return basculeSurEspace({ ...touche }) ? 'lecture' : null
  }
  // Ailleurs que l'espace, seule la saisie garde ses touches : dans un champ,
  // les fleches deplacent le curseur et les lettres s'ecrivent. Un bouton
  // qui a le focus, lui, n'a que faire de « M » ou de « ← ».
  if (touche.editable || ['input', 'textarea', 'select'].includes(touche.balise)) return null
  if (touche.role === 'textbox' || touche.role === 'slider') return null

  switch (touche.key) {
    case 'ArrowRight':
      return touche.shift ? 'suivant' : 'avancer'
    case 'ArrowLeft':
      return touche.shift ? 'precedent' : 'reculer'
    case 'm':
    case 'M':
      return 'muet'
    case 'l':
    case 'L':
      return 'aimer'
    case '/':
      return 'chercher'
    case '?':
      return 'aide'
    default:
      return null
  }
}

/**
 * Les raccourcis clavier, ou qu'on soit dans l'application.
 *
 * Monte une seule fois dans `App`, hors des routes : ils doivent survivre a
 * la navigation, comme la lecture.
 */
export function useRaccourcis(onAide: () => void): void {
  const control = useSessionControl()
  const { data: session } = useCurrentSession()
  const player = usePlayer()
  const track = useNowPlaying()
  const { basculer } = useLikes()
  const enSession = control.sessionId != null

  useEffect(() => {
    const surTouche = (event: KeyboardEvent) => {
      const cible = event.target as HTMLElement | null
      const action = raccourci({
        key: event.key,
        shift: event.shiftKey,
        modifie: event.ctrlKey || event.altKey || event.metaKey,
        balise: cible?.tagName?.toLowerCase() ?? '',
        role: cible?.getAttribute?.('role') ?? null,
        editable: cible?.isContentEditable ?? false,
      })
      if (action === null) return
      // Sans cela, l'espace et les fleches font aussi defiler la page.
      event.preventDefault()

      const position = enSession ? (session?.position_s ?? 0) : player.currentTime
      const duree = track?.duration_s ?? player.duration
      const aller = (secondes: number) => {
        const cible = Math.max(0, duree ? Math.min(secondes, duree - 1) : secondes)
        if (enSession) void control.seek(cible)
        else player.requestSeek(cible)
      }

      switch (action) {
        case 'lecture':
          if (enSession) void (session?.is_playing ? control.pause() : control.play())
          else player.togglePlay()
          break
        case 'avancer':
          aller(position + SEEK_STEP_S)
          break
        case 'reculer':
          aller(position - SEEK_STEP_S)
          break
        case 'suivant':
          if (enSession) void control.next()
          else player.next()
          break
        case 'precedent':
          if (enSession) void control.previous()
          else player.previous()
          break
        case 'muet':
          // En session, le son sort des enceintes : leur volume se regle
          // appareil par appareil, depuis le bouton Volumes.
          if (!enSession) player.toggleMute()
          break
        case 'aimer':
          if (track) basculer(track.id)
          break
        case 'chercher':
          document.querySelector<HTMLInputElement>('input[type="search"]')?.focus()
          break
        case 'aide':
          onAide()
          break
      }
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [enSession, session, control, player, track, basculer, onAide])
}
