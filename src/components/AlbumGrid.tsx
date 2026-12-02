import { Link } from 'react-router-dom'
import type { Album } from '../api/client'
import { AlbumMenu } from './AlbumMenu'
import { FavoriteButton } from './FavoriteButton'
import { Cover } from './Cover'

export function AlbumGrid({
  albums,
  emptyMessage = 'Aucun album.',
  row = false,
}: {
  albums: Album[]
  emptyMessage?: string
  /** Une seule rangee qui defile de cote, pour l'accueil. */
  row?: boolean
}) {
  if (albums.length === 0) {
    return <p className="px-1 py-8 text-sm text-neutral-500">{emptyMessage}</p>
  }

  return (
    <div
      className={
        row
          ? '-mx-2 flex gap-2 overflow-x-auto pb-2'
          : 'grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4'
      }
    >
      {albums.map((album) => (
        <Link
          key={album.id}
          to={`/albums/${album.id}`}
          className={`group relative rounded-lg p-2 transition hover:bg-neutral-800/50 ${
            row ? 'w-44 shrink-0' : ''
          }`}
        >
          <Cover
            albumId={album.id}
            hasCover={album.has_cover}
            className="mb-2 aspect-square w-full rounded shadow-lg"
            alt={album.title}
          />
          {/* Se place lui-meme sur la pochette : il doit se reperer par
              rapport a la vignette, pas par rapport a un coin. */}
          <AlbumMenu albumId={album.id} albumTitle={album.title} />
          {/* En vis-a-vis du kebab, a l'autre coin de la pochette. */}
          <FavoriteButton
            albumId={album.id}
            albumTitle={album.title}
            discret
            size="h-5 w-5"
            className="absolute left-3 top-3 z-10 rounded-full bg-neutral-950/70 p-1 backdrop-blur"
          />
          {/* `title` sur les deux lignes tronquees : la vignette est etroite,
              et un titre coupe ne se devine pas. L'attribut n'ajoute rien
              quand le texte tient — le navigateur n'affiche l'infobulle que
              s'il y a lieu de la lire. */}
          <div
            title={album.title}
            className="truncate text-sm font-medium text-neutral-100"
          >
            {album.title}
          </div>
          <div
            title={album.artist_name}
            className="truncate text-xs text-neutral-500"
          >
            {album.release_type === 'single' ? 'Single · ' : ''}
            {album.year ? `${album.year} · ` : ''}
            {album.artist_name}
          </div>
        </Link>
      ))}
    </div>
  )
}
