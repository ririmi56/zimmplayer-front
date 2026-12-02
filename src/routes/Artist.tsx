import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { api, type Track } from '../api/client'
import { AlbumGrid } from '../components/AlbumGrid'
import { Backdrop } from '../components/Backdrop'
import { Cover } from '../components/Cover'
import { TrackList } from '../components/TrackList'
import { splitReleases } from '../components/releases'
import { ICONS, Icon } from '../player/icons'
import { useQueueActions } from '../player/queueActions'
import { notify } from '../state/toasts'

export function Artist() {
  const { id } = useParams()
  const artistId = Number(id)
  const queryClient = useQueryClient()
  const actions = useQueueActions()
  const { data, isLoading, error } = useQuery({
    queryKey: ['artist', artistId],
    queryFn: () => api.artist(artistId),
  })

  if (isLoading) return <p className="text-sm text-neutral-500">Chargement…</p>
  if (error) return <p className="text-sm text-red-400">{(error as Error).message}</p>
  if (!data) return null

  // L'API renvoie toutes les sorties ensemble ; le type permet de separer les
  // albums complets des singles, qui sont chacun un album a part entiere.
  const { albums, singles } = splitReleases(data.albums)
  // La pochette de la sortie la plus recente sert de portrait : l'artiste
  // lui-meme n'a pas d'image dans le catalogue.
  const vitrine = [...data.albums].reverse().find((a) => a.has_cover) ?? null

  // La discographie entiere n'est chargee qu'au clic : la page n'en a pas
  // besoin pour s'afficher, et un artiste prolifique pese des centaines de
  // titres.
  const avecDiscographie = (agir: (tracks: Track[]) => void) => async () => {
    try {
      const tracks = await queryClient.fetchQuery({
        queryKey: ['artist-tracks', artistId],
        queryFn: () => api.artistTracks(artistId),
      })
      agir(tracks)
    } catch (e) {
      notify((e as Error).message, true)
    }
  }

  const sorties = [
    albums.length > 0 && `${albums.length} album${albums.length > 1 ? 's' : ''}`,
    singles.length > 0 && `${singles.length} single${singles.length > 1 ? 's' : ''}`,
    data.appears_on.length > 0 && `${data.appears_on.length} apparition${data.appears_on.length > 1 ? 's' : ''}`,
  ].filter(Boolean)

  const bouton =
    'rounded-full border border-neutral-700 px-5 py-2 text-sm text-neutral-200 hover:border-neutral-500 disabled:opacity-40'

  return (
    <>
      <div className="relative -mx-8 -mt-6 mb-8 px-8 pb-6 pt-6">
        {vitrine && <Backdrop albumId={vitrine.id} hasCover opacity="opacity-60" header />}
        <header className="relative flex flex-col gap-6 sm:flex-row sm:items-end">
          {vitrine && (
            <Cover
              albumId={vitrine.id}
              hasCover
              size="full"
              className="h-40 w-40 shrink-0 rounded-full shadow-2xl"
              alt=""
            />
          )}
          <div className="min-w-0">
            <span className="text-xs uppercase tracking-wide text-neutral-400">Artiste</span>
            <h1 className="mb-1 text-3xl font-semibold text-neutral-100">{data.name}</h1>
            {sorties.length > 0 && (
              <p className="mb-4 text-sm text-neutral-400">{sorties.join(' · ')}</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={avecDiscographie((tracks) => actions.play(tracks, 0))}
                disabled={actions.pending}
                className="rounded-full bg-emerald-500 px-5 py-2 text-sm font-medium text-neutral-950 hover:bg-emerald-400 disabled:opacity-40"
              >
                Tout lire
              </button>
              <button
                onClick={avecDiscographie(actions.playShuffled)}
                disabled={actions.pending}
                className={bouton}
              >
                Aléatoire
              </button>
              <button
                onClick={avecDiscographie(actions.addToQueue)}
                disabled={actions.pending}
                title="Ajouter toute la discographie à la file"
                aria-label="Ajouter toute la discographie à la file"
                className="rounded-full border border-neutral-700 p-2.5 text-neutral-300 hover:border-neutral-500 hover:text-emerald-400 disabled:opacity-40"
              >
                <Icon path={ICONS.queueAdd} className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>
      </div>

      {data.top_tracks.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-neutral-400">
            Les plus écoutés
          </h2>
          <TrackList tracks={data.top_tracks} showAlbum />
        </section>
      )}

      {albums.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-neutral-400">
            Albums
          </h2>
          <AlbumGrid albums={albums} />
        </section>
      )}

      {singles.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-neutral-400">
            Singles
          </h2>
          <AlbumGrid albums={singles} emptyMessage="Aucun single." />
        </section>
      )}

      {data.appears_on.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-neutral-400">
            Apparaît également sur
          </h2>
          <TrackList tracks={data.appears_on} showAlbum />
        </section>
      )}

      {albums.length === 0 && singles.length === 0 && data.appears_on.length === 0 && (
        <p className="text-sm text-neutral-500">Aucun enregistrement pour cet artiste.</p>
      )}
    </>
  )
}
