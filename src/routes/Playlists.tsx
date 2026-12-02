import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Playlist } from '../api/client'
import { CoverMosaic } from '../components/CoverMosaic'
import { ICONS, Icon } from '../player/icons'
import { useQueueActions } from '../player/queueActions'
import { notify } from '../state/toasts'

/**
 * Mes playlists, celles qu'on m'a partagees, et les publiques.
 *
 * Une playlist n'est pas une file : la file est ce qui joue maintenant et se
 * vide en avancant, une playlist se garde. Elles ne se rejoignent qu'au moment
 * ou l'on envoie l'une dans l'autre.
 */
export function Playlists() {
  const queryClient = useQueryClient()
  const [nom, setNom] = useState('')

  const playlists = useQuery({ queryKey: ['playlists'], queryFn: api.playlists })
  const creer = useMutation({
    mutationFn: api.createPlaylist,
    onSuccess: () => {
      setNom('')
      queryClient.invalidateQueries({ queryKey: ['playlists'] })
    },
  })

  const liste = playlists.data ?? []
  const miennes = liste.filter((p) => p.is_owner)
  const recues = liste.filter((p) => !p.is_owner)
  // Publique ET partagee en edition : elle reste dans « Partagées avec moi »,
  // le partage nomme est le lien le plus fort. Publique et partagee en simple
  // consultation, en revanche, sont indiscernables d'ici : l'API ne dit pas
  // d'ou vient le droit, et l'afficher en double n'apprendrait rien.
  const publiques = recues.filter((p) => p.is_public && !p.can_edit)
  const partagees = recues.filter((p) => !p.is_public || p.can_edit)

  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-neutral-100">Playlists</h1>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (nom.trim()) creer.mutate(nom.trim())
          }}
          className="flex gap-2"
        >
          <input
            value={nom}
            onChange={(event) => setNom(event.target.value)}
            placeholder="Nom de la playlist"
            maxLength={120}
            className="w-64 rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!nom.trim() || creer.isPending}
            className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-neutral-950 hover:bg-emerald-400 disabled:opacity-40"
          >
            Créer
          </button>
        </form>
      </header>

      {playlists.isLoading && <p className="text-sm text-neutral-500">Chargement…</p>}

      {!playlists.isLoading && liste.length === 0 && (
        <p className="text-sm text-neutral-500">
          Aucune playlist. Créez-en une, puis ajoutez-y des titres depuis un album.
        </p>
      )}

      <Groupe titre="Les miennes" playlists={miennes} />
      <Groupe titre="Partagées avec moi" playlists={partagees} />
      <Groupe titre="Publiques" playlists={publiques} />
    </>
  )
}

function Groupe({
  titre,
  playlists,
}: {
  titre: string
  playlists: Playlist[]
}) {
  const queryClient = useQueryClient()
  const actions = useQueueActions()
  if (playlists.length === 0) return null

  // Le contenu n'est charge qu'au clic : la liste n'en a pas besoin.
  const lire = async (playlist: Playlist) => {
    try {
      const detail = await queryClient.fetchQuery({
        queryKey: ['playlist', playlist.id],
        queryFn: () => api.playlist(playlist.id),
      })
      actions.play(detail.items.map((item) => item.track), 0)
    } catch (e) {
      notify((e as Error).message, true)
    }
  }

  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-neutral-400">
        {titre}
      </h2>
      <ul className="max-w-3xl divide-y divide-neutral-800 rounded-lg border border-neutral-800">
        {playlists.map((playlist) => (
          <li key={playlist.id} className="group relative">
            <Link
              to={`/playlists/${playlist.id}`}
              className="flex items-center gap-3 px-4 py-3 pr-16 hover:bg-neutral-800/40"
            >
              <CoverMosaic
                albumIds={playlist.cover_album_ids ?? []}
                className="h-12 w-12 shrink-0 rounded"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm text-neutral-100">{playlist.name}</div>
                <div className="truncate text-xs text-neutral-500">
                  {playlist.track_count} titre{playlist.track_count > 1 ? 's' : ''}
                  {!playlist.is_owner && ` · de ${playlist.owner_name}`}
                </div>
              </div>
              {!playlist.is_owner && (
                <span className="shrink-0 rounded-full border border-neutral-700 px-2 py-0.5 text-xs text-neutral-400">
                  {playlist.can_edit ? 'Édition' : 'Consultation'}
                </span>
              )}
            </Link>
            {/* Hors du lien : un bouton dans un lien est invalide, et le clic
                ouvrirait la playlist en plus de la lancer. */}
            {playlist.track_count > 0 && (
              <button
                onClick={() => lire(playlist)}
                title="Lire la playlist"
                aria-label={`Lire ${playlist.name}`}
                className="absolute right-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-500 text-neutral-950 opacity-0 shadow-lg hover:bg-emerald-400 focus:opacity-100 group-hover:opacity-100"
              >
                <Icon path={ICONS.play} filled className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
