import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { AlbumGrid } from '../components/AlbumGrid'
import { CoverMosaic } from '../components/CoverMosaic'

export function Genres() {
  const [params] = useSearchParams()
  const selected = params.get('g')

  const genres = useQuery({ queryKey: ['genres'], queryFn: api.genres })
  const albums = useQuery({
    queryKey: ['albums', 'genre', selected],
    queryFn: () => api.albums({ genre: selected!, limit: 500 }),
    enabled: !!selected,
  })

  if (genres.isLoading) return <p className="text-sm text-neutral-500">Chargement…</p>
  if (genres.error) return <p className="text-sm text-red-400">{(genres.error as Error).message}</p>

  if (!genres.data?.length) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-semibold text-neutral-100">Genres</h1>
        <p className="text-sm text-neutral-500">
          Aucun genre dans le catalogue. Le genre est lu dans les tags des fichiers ; s'il est
          absent, rien ne peut le deviner en réseau airgap.
        </p>
      </>
    )
  }

  if (selected) {
    const total = albums.data?.total ?? 0
    return (
      <>
        <Link to="/genres" className="text-sm text-neutral-400 hover:text-neutral-100">
          ← Tous les genres
        </Link>
        <header className="mb-6 mt-2 flex items-baseline gap-3">
          <h1 className="text-2xl font-semibold text-neutral-100">{selected}</h1>
          {albums.data && (
            <span className="text-sm text-neutral-500">
              {total} album{total > 1 ? 's' : ''}
            </span>
          )}
        </header>
        {albums.isLoading ? (
          <p className="text-sm text-neutral-500">Chargement…</p>
        ) : (
          <AlbumGrid albums={albums.data?.items ?? []} />
        )}
      </>
    )
  }

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold text-neutral-100">Genres</h1>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
        {genres.data.map((genre) => (
          <li key={genre.name}>
            <Link
              to={`/genres?g=${encodeURIComponent(genre.name)}`}
              className="group block rounded-lg p-2 transition hover:bg-neutral-800/50"
            >
              <CoverMosaic
                albumIds={genre.cover_album_ids ?? []}
                className="mb-2 w-full rounded shadow-lg"
              />
              <div title={genre.name} className="truncate text-sm font-medium text-neutral-100">
                {genre.name}
              </div>
              <div className="text-xs text-neutral-500">
                {genre.album_count} album{genre.album_count > 1 ? 's' : ''} · {genre.track_count}{' '}
                titre{genre.track_count > 1 ? 's' : ''}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
