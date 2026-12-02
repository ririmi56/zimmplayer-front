import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, type Track } from '../api/client'
import { TrackEditor } from '../components/TrackEditor'
import { Cover } from '../components/Cover'
import { formatDuration } from '../components/format'
import { AddToPlaylist } from '../components/AddToPlaylist'
import { FavoriteButton } from '../components/FavoriteButton'
import { TrackList } from '../components/TrackList'
import { Backdrop } from '../components/Backdrop'
import { ICONS, Icon } from '../player/icons'
import { useQueueActions } from '../player/queueActions'

export function Album() {
  const { id } = useParams()
  const albumId = Number(id)
  const [editing, setEditing] = useState<Track | null>(null)
  const actions = useQueueActions()

  const { data, isLoading, error } = useQuery({
    queryKey: ['album', albumId],
    queryFn: () => api.album(albumId),
  })

  if (isLoading) return <p className="text-sm text-neutral-500">Chargement…</p>
  if (error) return <p className="text-sm text-red-400">{(error as Error).message}</p>
  if (!data) return null

  const totalSeconds = data.tracks.reduce((sum, t) => sum + (t.duration_s ?? 0), 0)
  const isSingle = data.release_type === 'single'

  return (
    <>
      {/* Deborde le rembourrage de <main> pour que le fond aille jusqu'aux
          bords, comme sur l'onglet Lecture. */}
      <div className="relative -mx-8 -mt-6 mb-8 px-8 pb-6 pt-6">
      <Backdrop albumId={data.id} hasCover={data.has_cover} opacity="opacity-60" header />
      <header className="relative flex flex-col gap-6 sm:flex-row sm:items-end">
        <Cover
          albumId={data.id}
          hasCover={data.has_cover}
          size="full"
          className="h-48 w-48 shrink-0 rounded-lg shadow-2xl"
          alt={data.title}
        />
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-3">
            <h1 className="text-3xl font-semibold text-neutral-100">{data.title}</h1>
            <FavoriteButton albumId={data.id} albumTitle={data.title} size="h-6 w-6" />
          </div>
          <p className="mb-4 text-sm text-neutral-400">
            <Link to={`/artists/${data.artist_id}`} className="hover:text-neutral-100 hover:underline">
              {data.artist_name}
            </Link>
            {isSingle ? ' · Single' : ''}
            {data.year ? ` · ${data.year}` : ''} · {data.track_count} titre
            {data.track_count > 1 ? 's' : ''} · {formatDuration(totalSeconds)}
            {data.genre && (
              <>
                {' · '}
                <Link
                  to={`/genres?g=${encodeURIComponent(data.genre)}`}
                  className="hover:text-neutral-100 hover:underline"
                >
                  {data.genre}
                </Link>
              </>
            )}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => actions.play(data.tracks, 0)}
              disabled={data.tracks.length === 0 || actions.pending}
              className="rounded-full bg-emerald-500 px-5 py-2 text-sm font-medium text-neutral-950 hover:bg-emerald-400 disabled:opacity-40"
            >
              {isSingle ? 'Lire le single' : "Lire l'album"}
            </button>
            <button
              onClick={() => actions.playShuffled(data.tracks)}
              disabled={data.tracks.length <= 1 || actions.pending}
              className="rounded-full border border-neutral-700 px-5 py-2 text-sm text-neutral-200 hover:border-neutral-500 disabled:opacity-40"
            >
              Aléatoire
            </button>
            <button
              onClick={() => actions.playNext(data.tracks)}
              disabled={data.tracks.length === 0 || actions.pending}
              title="Lire ensuite"
              aria-label="Lire ensuite"
              className="rounded-full border border-neutral-700 p-2.5 text-neutral-300 hover:border-neutral-500 hover:text-emerald-400 disabled:opacity-40"
            >
              <Icon path={ICONS.playNext} className="h-4 w-4" />
            </button>
            <button
              onClick={() => actions.addToQueue(data.tracks)}
              disabled={data.tracks.length === 0 || actions.pending}
              title="Ajouter à la file"
              aria-label="Ajouter à la file"
              className="rounded-full border border-neutral-700 p-2.5 text-neutral-300 hover:border-neutral-500 hover:text-emerald-400 disabled:opacity-40"
            >
              <Icon path={ICONS.queueAdd} className="h-4 w-4" />
            </button>
            {/* Tout l'album d'un coup : l'API accepte un album_id, ce qui
                evite d'envoyer la liste des pistes et de la desynchroniser. */}
            <AddToPlaylist
              albumId={albumId}
              className="rounded-full border border-neutral-700 p-2.5 text-neutral-300 hover:border-neutral-500 hover:text-emerald-400"
            />
          </div>
        </div>
      </header>
      </div>

      <TrackList tracks={data.tracks} onEdit={setEditing} />

      {editing && <TrackEditor track={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
