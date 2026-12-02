import { useEffect, useRef } from 'react'
import { api, streamUrl } from '../api/client'
import { useMediaPosition } from './mediaSession'
import { useListenReport } from './listenReport'
import { currentTrack, playedSoFar, upcoming, usePlayer } from './store'

/**
 * Avant la fin du morceau, on prepare le suivant. Pas plus tot : la
 * redirection mene a une URL presignee qui expire, et un titre de deux heures
 * precharge des son debut aurait une URL perimee le moment venu.
 */
export const PRELOAD_BEFORE_END_S = 30

/** Nombre de titres demandes a la lecture continue. */
const CONTINUATION_SIZE = 20

/**
 * Les deux elements <audio> de l'application, montes a la racine.
 *
 * Ils doivent imperativement vivre hors des composants de route : s'ils
 * etaient rendus dans une page, changer de page les demonterait et couperait
 * la lecture. Toute l'interface ne fait que piloter le store, ce composant se
 * contente de refleter l'etat du store sur les elements audio.
 *
 * Deux elements et non un : pendant que l'un joue, l'autre charge le titre
 * suivant. A la fin du morceau, l'autre demarre aussitot au lieu d'attendre
 * la redirection, l'URL presignee et les premiers octets — c'etait le blanc
 * entre deux titres d'un album live.
 *
 * N'existe que pour l'ecoute solo, hors session : rejoindre une session, c'est
 * se synchroniser via Snapcast, dont le lecteur vit dans `RemoteBar`.
 */
export function AudioEngine() {
  const first = useRef<HTMLAudioElement>(null)
  const second = useRef<HTMLAudioElement>(null)
  /** Lequel des deux joue le titre en cours. */
  const active = useRef<0 | 1>(0)
  const element = (slot: 0 | 1) => (slot === 0 ? first : second).current
  const other = () => element(active.current === 0 ? 1 : 0)

  const track = usePlayer(currentTrack)
  const { isPlaying, volume, muted, seekTo } = usePlayer()
  const next = usePlayer((s) => s.next)
  const setProgress = usePlayer((s) => s.setProgress)
  const clearSeek = usePlayer((s) => s.clearSeek)
  const currentTime = usePlayer((s) => s.currentTime)
  const duration = usePlayer((s) => s.duration)
  const following = usePlayer(upcoming)

  useMediaPosition(currentTime, duration, isPlaying)

  // L'API ne voit pas cette lecture : elle ne sert qu'une redirection vers le
  // stockage. Sans cette annonce, l'ecoute solo n'apparaitrait nulle part.
  useListenReport(track, currentTime)

  useContinuation(track?.id ?? null, currentTime, duration, isPlaying)

  // Changement de piste. Si l'autre element l'a deja chargee, il prend la
  // main ; sinon on charge la source sur l'element actif. On ne recharge que
  // si la source change vraiment, sinon chaque rendu redemarrerait le morceau.
  useEffect(() => {
    const current = element(active.current)
    if (!current || !track) return
    const id = String(track.id)
    const spare = other()
    if (current.dataset.track !== id && spare?.dataset.track === id) {
      current.pause()
      release(current)
      active.current = active.current === 0 ? 1 : 0
      setProgress(spare.currentTime, spare.duration || 0)
      return
    }
    if (current.dataset.track !== id) {
      current.dataset.track = id
      current.src = streamUrl(track.id)
      current.load()
    }
  }, [track, setProgress])

  useEffect(() => {
    const audio = element(active.current)
    if (!audio || !track) return
    if (isPlaying) {
      audio.play().catch(() => usePlayer.setState({ isPlaying: false }))
    } else {
      audio.pause()
    }
  }, [isPlaying, track])

  useEffect(() => {
    for (const audio of [first.current, second.current]) {
      if (!audio) continue
      audio.volume = volume
      audio.muted = muted
    }
  }, [volume, muted])

  useEffect(() => {
    const audio = element(active.current)
    if (audio && seekTo !== null) {
      audio.currentTime = seekTo
      clearSeek()
    }
  }, [seekTo, clearSeek])

  // Prechargement du suivant, dans les dernieres secondes du morceau.
  useEffect(() => {
    const spare = other()
    if (!spare || !following || !track || following.id === track.id) return
    if (duration <= 0 || duration - currentTime > PRELOAD_BEFORE_END_S) return
    const id = String(following.id)
    if (spare.dataset.track === id) return
    spare.dataset.track = id
    spare.preload = 'auto'
    spare.src = streamUrl(following.id)
    spare.load()
  }, [following, track, currentTime, duration])

  const isActive = (audio: HTMLAudioElement) => audio === element(active.current)

  const onEnded = (audio: HTMLAudioElement) => {
    if (!isActive(audio)) return
    // Demarre l'autre element ICI, dans le gestionnaire de l'evenement, sans
    // attendre que React ait propage le changement de piste : c'est ce qui
    // supprime le blanc. L'effet de changement de piste le trouvera deja
    // charge et se contentera de lui passer la main.
    const state = usePlayer.getState()
    const suivant = upcoming(state)
    const spare = other()
    if (suivant && state.repeat !== 'one' && spare?.dataset.track === String(suivant.id)) {
      spare.currentTime = 0
      spare.play().catch(() => usePlayer.setState({ isPlaying: false }))
    }
    next(true)
  }

  const props = (ref: React.RefObject<HTMLAudioElement | null>) => ({
    ref,
    onTimeUpdate: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      const audio = e.currentTarget
      if (isActive(audio)) setProgress(audio.currentTime, audio.duration || 0)
    },
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      const audio = e.currentTarget
      if (isActive(audio)) setProgress(audio.currentTime, audio.duration || 0)
    },
    onEnded: (e: React.SyntheticEvent<HTMLAudioElement>) => onEnded(e.currentTarget),
    onError: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      const audio = e.currentTarget
      if (isActive(audio)) {
        usePlayer.setState({ isPlaying: false })
      } else {
        // Un prechargement rate n'est pas une erreur de lecture : l'element
        // actif rechargera la piste lui-meme le moment venu.
        release(audio)
      }
    },
  })

  return (
    <>
      <audio {...props(first)} />
      <audio {...props(second)} />
    </>
  )
}

/** Libere un element : plus de source, plus de piste attribuee. */
function release(audio: HTMLAudioElement) {
  delete audio.dataset.track
  audio.removeAttribute('src')
  audio.load()
}

/**
 * Lecture continue : quand le dernier titre de la file approche de sa fin, on
 * demande des titres dans le meme esprit et on les ajoute a la file.
 *
 * Avant la fin et non apres : ajoutes a temps, ils se prechargent comme
 * n'importe quel suivant, et l'enchainement reste sans blanc. Une seule
 * demande par titre, meme si la reponse est vide.
 */
function useContinuation(
  trackId: number | null,
  currentTime: number,
  duration: number,
  isPlaying: boolean,
) {
  const asked = useRef<number | null>(null)

  useEffect(() => {
    // En lecture seulement : une file reprise en pause apres un rechargement,
    // arretee pres de la fin, ne doit pas s'allonger toute seule.
    if (!isPlaying || trackId == null || asked.current === trackId) return
    if (duration <= 0 || duration - currentTime > PRELOAD_BEFORE_END_S) return
    const state = usePlayer.getState()
    if (!state.autoplay || state.repeat !== 'off' || upcoming(state) !== null) return

    asked.current = trackId
    const graines = playedSoFar(state).slice(-5).map((t) => t.id)
    const exclus = state.queue.map((t) => t.id)
    api
      .continuation(graines, exclus, CONTINUATION_SIZE)
      .then((tracks) => {
        // La file a pu changer pendant la requete : on n'ajoute que si l'on
        // est toujours sur le meme dernier titre.
        const now = usePlayer.getState()
        if (tracks.length > 0 && now.queue[now.index]?.id === trackId && upcoming(now) === null) {
          now.enqueue(tracks)
        }
      })
      .catch(() => {
        // Sans suite, la lecture s'arrete en fin de file, comme avant.
      })
  }, [trackId, currentTime, duration, isPlaying])
}
