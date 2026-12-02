import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { usePlayer } from '../player/store'
import { notify } from '../state/toasts'
import { ICONS, Icon } from '../player/icons'
import { Cover } from './Cover'
import { LikeButton } from './LikeButton'
import { formatDuration } from './format'
import { dropTarget } from './queueOrder'
import { useCurrentSession, useSessionControl } from '../state/session'
import { type Entry, useQueueEntries } from '../player/queueEntries'

/**
 * La file, en panneau lateral.
 *
 * Affiche la file de la session quand on en a rejoint une, celle du lecteur
 * local sinon : `useQueueEntries` fournit les deux sous la meme forme, et
 * l'onglet Lecture s'en sert deja. Seules restent propres a la session les
 * choses qui n'ont pas de sens en solo — qui a ajoute quoi, et « Tout
 * retirer », que le lecteur local n'expose pas.
 */
export function QueuePanel({ onClose }: { onClose: () => void }) {
  const { data: session, isLoading } = useCurrentSession()
  const control = useSessionControl()
  // Appele avant tout retour anticipe : c'est un hook.
  const entries = useQueueEntries()
  const [dragKey, setDragKey] = useState<Entry['key'] | null>(null)
  /** Rang d'insertion visé, entre 0 et le nombre de titres. */
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  if (control.sessionId != null && (isLoading || !session)) {
    return (
      <Panel onClose={onClose}>
        <p className="text-sm text-neutral-500">Chargement…</p>
      </Panel>
    )
  }

  // Ce qui reste a jouer : le melange ne porte que la-dessus, et le bouton ne
  // se montre que s'il y a de quoi rebattre.
  const courant = entries.findIndex((e) => e.current)
  const aSuivre = entries.length - (courant >= 0 ? courant + 1 : 0)

  const cancelDrop = () => {
    setDragKey(null)
    setDropIndex(null)
  }

  const commitDrop = () => {
    const from = entries.findIndex((e) => e.key === dragKey)
    if (from >= 0 && dropIndex != null) {
      const to = dropTarget(from, dropIndex)
      if (to != null) entries[from].move(to)
    }
    cancelDrop()
  }

  return (
    <Panel onClose={onClose} title={session ? session.name : undefined}>
      <div className="mb-3 flex items-center justify-between text-xs text-neutral-500">
        <span>
          {entries.length} titre{entries.length > 1 ? 's' : ''}
          {session ? ' · diffusé par Snapcast' : ' · écoute locale'}
        </span>
        {!session && <AutoplaySwitch />}
        {session && entries.length > 0 && (
          <span className="flex items-center gap-3">
            {/* Rien a rebattre tant qu'il reste moins de deux titres apres
                celui en cours : le bouton n'aurait aucun effet visible. */}
            {aSuivre >= 2 && (
              <button
                onClick={control.shuffle}
                title="Mélanger la suite"
                aria-label="Mélanger la suite"
                className="text-neutral-400 hover:text-emerald-400"
              >
                <Icon path={ICONS.shuffle} className="h-4 w-4" />
              </button>
            )}
            <button onClick={control.clear} className="hover:text-red-400">
              Tout retirer
            </button>
          </span>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-neutral-500">
          File vide. Utilisez « Ajouter à la file » depuis un album ou un titre.
          {!session && (
            <>
              {' '}
              <Link to="/sessions" className="text-emerald-400 hover:underline">
                Rejoindre une session
              </Link>{' '}
              pour en partager une.
            </>
          )}
        </p>
      ) : (
        <ol>
          {entries.map((entry, index) => {
            const { current, played } = entry
            const dragged = entry.key === dragKey
            return (
              <li
                key={entry.key}
                draggable
                onDragStart={(e) => {
                  setDragKey(entry.key)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDragOver={(e) => {
                  if (dragKey === null) return
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  // Moitié haute : on insère avant ; moitié basse : après.
                  const box = e.currentTarget.getBoundingClientRect()
                  const after = e.clientY - box.top > box.height / 2
                  setDropIndex(after ? index + 1 : index)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  commitDrop()
                }}
                onDragEnd={cancelDrop}
                className={[
                  'group flex items-center gap-2 rounded border-y-2 px-2 py-1.5',
                  // Repère d'insertion. Les bordures existent toujours, en
                  // transparent : le trait apparaît sans décaler la liste.
                  dropIndex === index ? 'border-t-sky-400' : 'border-t-transparent',
                  dropIndex === entries.length && index === entries.length - 1
                    ? 'border-b-sky-400'
                    : 'border-b-transparent',
                  dragged ? 'opacity-40' : '',
                  current ? 'bg-neutral-800/60' : 'hover:bg-neutral-800/30',
                  played && !current ? 'opacity-50' : '',
                ].join(' ')}
              >
                <button
                  onClick={entry.play}
                  title="Lire ce titre"
                  className="shrink-0"
                >
                  <Cover
                    albumId={entry.track.album_id}
                    hasCover={entry.track.has_cover}
                    className="h-9 w-9 rounded"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div
                    className={`truncate text-sm ${
                      current
                        ? 'text-emerald-400'
                        : played
                          ? 'text-neutral-500'
                          : 'text-neutral-100'
                    }`}
                  >
                    {entry.track.title}
                  </div>
                  <div className="truncate text-xs text-neutral-500">
                    {entry.track.artist_name}
                    {entry.addedBy && ` · ajouté par ${entry.addedBy}`}
                  </div>
                </div>

                <LikeButton trackId={entry.track.id} />
                <span className="shrink-0 text-xs tabular-nums text-neutral-600">
                  {formatDuration(entry.track.duration_s)}
                </span>

                <div className="flex shrink-0 items-center gap-1 opacity-0 group-hover:opacity-100">
                  {/*
                    Le glisser-déposer natif est inaccessible au clavier : cette
                    poignée le double par les flèches haut/bas, ce que faisaient
                    les deux boutons qu'elle remplace.
                  */}
                  <button
                    title="Déplacer (glisser, ou flèches haut et bas)"
                    aria-label={`Déplacer ${entry.track.title}`}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp' && index > 0) {
                        e.preventDefault()
                        entry.move(index - 1)
                      }
                      if (e.key === 'ArrowDown' && index < entries.length - 1) {
                        e.preventDefault()
                        entry.move(index + 1)
                      }
                    }}
                    className="cursor-grab text-neutral-600 hover:text-neutral-200"
                  >
                    <Icon path={ICONS.dragHandle} className="h-4 w-4" />
                  </button>
                  <button
                    onClick={entry.remove}
                    title="Retirer de la file"
                    aria-label={`Retirer ${entry.track.title} de la file`}
                    className="text-neutral-500 hover:text-red-400"
                  >
                    ✕
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {entries.length > 0 && <SaveAsPlaylist trackIds={entries.map((e) => e.track.id)} />}
    </Panel>
  )
}

/**
 * Lecture continue, en solo : en fin de file, l'application enchaine sur des
 * titres dans le meme esprit. Visible ici parce que c'est la file qu'elle
 * prolonge — et qu'on doit pouvoir comprendre d'ou viennent ces titres.
 */
function AutoplaySwitch() {
  const autoplay = usePlayer((s) => s.autoplay)
  const toggle = usePlayer((s) => s.toggleAutoplay)
  return (
    <button
      onClick={toggle}
      role="switch"
      aria-checked={autoplay}
      title="En fin de file, enchaîner sur des titres des mêmes artistes et des mêmes genres"
      className="flex items-center gap-2 text-neutral-400 hover:text-neutral-100"
    >
      Lecture continue
      <span
        className={`relative inline-block h-4 w-7 rounded-full transition ${
          autoplay ? 'bg-emerald-500' : 'bg-neutral-700'
        }`}
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${
            autoplay ? 'left-3.5' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  )
}

/** La file du moment, gardee : elle se vide en avancant, une playlist reste. */
function SaveAsPlaylist({ trackIds }: { trackIds: number[] }) {
  const queryClient = useQueryClient()
  const [ouvert, setOuvert] = useState(false)
  const [nom, setNom] = useState('')

  const enregistrer = useMutation({
    mutationFn: async (name: string) => {
      const playlist = await api.createPlaylist(name)
      return api.addToPlaylist(playlist.id, { track_ids: trackIds })
    },
    onSuccess: (playlist) => {
      setOuvert(false)
      notify(`Playlist « ${playlist.name} » créée (${playlist.track_count} titres)`)
      queryClient.invalidateQueries({ queryKey: ['playlists'] })
    },
    onError: (error) => notify((error as Error).message, true),
  })

  if (!ouvert) {
    return (
      <button
        onClick={() => {
          setNom(`File du ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`)
          setOuvert(true)
        }}
        className="mt-4 w-full rounded-full border border-neutral-700 py-2 text-sm text-neutral-300 hover:border-neutral-500 hover:text-neutral-100"
      >
        Enregistrer comme playlist
      </button>
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (nom.trim()) enregistrer.mutate(nom.trim())
      }}
      className="mt-4 flex gap-2"
    >
      <input
        autoFocus
        value={nom}
        onChange={(event) => setNom(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOuvert(false)
        }}
        maxLength={120}
        aria-label="Nom de la playlist"
        className="min-w-0 flex-1 rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100 focus:border-neutral-500 focus:outline-none"
      />
      <button
        type="submit"
        disabled={!nom.trim() || enregistrer.isPending}
        className="rounded-full bg-emerald-500 px-3 py-1.5 text-sm font-medium text-neutral-950 hover:bg-emerald-400 disabled:opacity-40"
      >
        Créer
      </button>
    </form>
  )
}

function Panel({
  children,
  onClose,
  title = "File d'attente",
}: {
  children: React.ReactNode
  onClose: () => void
  title?: string
}) {
  return (
    <aside className="flex w-96 shrink-0 flex-col border-l border-neutral-800 bg-neutral-950">
      <header className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
        <h2 className="truncate text-sm font-medium uppercase tracking-wide text-neutral-400">
          {title}
        </h2>
        <button
          onClick={onClose}
          aria-label="Fermer la file"
          className="text-neutral-500 hover:text-neutral-200"
        >
          ✕
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">{children}</div>
    </aside>
  )
}
