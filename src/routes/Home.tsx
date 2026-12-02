import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, type Album } from '../api/client'
import { AlbumGrid } from '../components/AlbumGrid'
import { Cover } from '../components/Cover'
import { formatDuration } from '../components/format'
import { ICONS, Icon } from '../player/icons'
import { currentTrack, usePlayer } from '../player/store'
import { useIdentity } from '../state/identity'

/**
 * Accueil : reprendre ce qu'on ecoutait, et de quoi choisir la suite.
 *
 * Tout vient du serveur en une requete (`/api/home`), sauf « Reprendre », qui
 * lit la file locale gardee dans le navigateur.
 */
export function Home() {
  const home = useQuery({ queryKey: ['home'], queryFn: api.home, staleTime: 60_000 })

  if (home.isLoading) return <p className="text-sm text-neutral-500">Chargement…</p>
  if (home.error) return <p className="text-sm text-red-400">{(home.error as Error).message}</p>
  const data = home.data!

  if (data.recently_added.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-lg font-medium text-neutral-200">Le catalogue est vide</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Lancez un scan depuis l’
          <Link to="/admin" className="text-emerald-400 hover:underline">
            Administration
          </Link>{' '}
          pour indexer le bucket.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-semibold text-neutral-100">Accueil</h1>
      <Reprendre />
      <Rangee titre="Écoutés récemment" albums={data.recently_played} />
      <Rangee titre="Ajoutés récemment" albums={data.recently_added} lien="/albums?tri=ajout" />
      <Rangee titre="Les plus écoutés ce mois-ci" albums={data.most_played} />
      <Rangee
        titre="À redécouvrir"
        sousTitre="Beaucoup écoutés, puis laissés de côté"
        albums={data.forgotten}
      />
      <Rangee
        titre="Jamais écoutés"
        sousTitre="Tirés au hasard parmi ce que personne n’a encore écouté"
        albums={data.discover}
        action={
          <button
            onClick={() => home.refetch()}
            disabled={home.isFetching}
            className="text-xs text-neutral-400 hover:text-neutral-100 disabled:opacity-40"
          >
            Autres suggestions
          </button>
        }
      />
    </div>
  )
}

function Rangee({
  titre,
  sousTitre,
  albums,
  lien,
  action,
}: {
  titre: string
  sousTitre?: string
  albums: Album[]
  lien?: string
  action?: React.ReactNode
}) {
  // Une rangee vide n'a rien a dire : pas de titre suivi de « Aucun album ».
  if (albums.length === 0) return null
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium uppercase tracking-wide text-neutral-400">{titre}</h2>
          {sousTitre && <p className="text-xs text-neutral-600">{sousTitre}</p>}
        </div>
        {action}
        {lien && (
          <Link to={lien} className="text-xs text-neutral-400 hover:text-neutral-100">
            Tout voir
          </Link>
        )}
      </div>
      <AlbumGrid albums={albums} row />
    </section>
  )
}

/**
 * La file locale d'avant le rechargement, prete a repartir. Rien en session :
 * la file y est partagee et continue sans nous.
 */
function Reprendre() {
  const track = usePlayer(currentTrack)
  const isPlaying = usePlayer((s) => s.isPlaying)
  const position = usePlayer((s) => s.currentTime)
  const restants = usePlayer((s) => s.queue.length - s.index - 1)
  const togglePlay = usePlayer((s) => s.togglePlay)
  const inSession = useIdentity((s) => s.sessionId) != null

  if (!track || isPlaying || inSession) return null

  return (
    <section>
      <h2 className="mb-2 text-sm font-medium uppercase tracking-wide text-neutral-400">
        Reprendre l’écoute
      </h2>
      <div className="flex max-w-xl items-center gap-4 rounded-xl border border-neutral-800 bg-neutral-900/60 p-3">
        <Cover
          albumId={track.album_id}
          hasCover={track.has_cover}
          className="h-16 w-16 shrink-0 rounded-lg"
          alt=""
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-neutral-100">{track.title}</div>
          <div className="truncate text-xs text-neutral-400">
            {track.artist_name} · {track.album_title}
          </div>
          <div className="mt-1 text-xs tabular-nums text-neutral-500">
            {position > 0 ? `Arrêté à ${formatDuration(position)}` : 'Au début'}
            {restants > 0 && ` · encore ${restants} titre${restants > 1 ? 's' : ''} dans la file`}
          </div>
        </div>
        <button
          onClick={togglePlay}
          title="Reprendre"
          aria-label="Reprendre la lecture"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-neutral-950 hover:bg-emerald-400"
        >
          <Icon path={ICONS.play} filled className="h-5 w-5" />
        </button>
      </div>
    </section>
  )
}
