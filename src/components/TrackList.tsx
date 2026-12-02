import { useEffect, useState } from 'react'
import type { Track } from '../api/client'
import { ICONS, Icon } from '../player/icons'
import { usePlayer } from '../player/store'
import { useNowPlaying } from '../player/nowPlaying'
import { useQueueActions } from '../player/queueActions'
import { useCurrentSession } from '../state/session'
import { AddToPlaylist } from './AddToPlaylist'
import { LikeButton } from './LikeButton'
import { discHeaderAt } from './discs'
import { formatDuration } from './format'
import { EMPTY_SELECTION, type Selection, clickRow, selectedInOrder } from './selection'

type Props = {
  tracks: Track[]
  /** Affiche l'album de chaque piste (utile hors d'une page d'album). */
  showAlbum?: boolean
  onEdit?: (track: Track) => void
}

export function TrackList({ tracks, showAlbum = false, onEdit }: Props) {
  const localIsPlaying = usePlayer((s) => s.isPlaying)
  const { data: session } = useCurrentSession()
  const nowPlaying = useNowPlaying()
  const playingId = nowPlaying?.id
  const actions = useQueueActions()
  const isPlaying = actions.inSession ? (session?.is_playing ?? false) : localIsPlaying
  const [selection, setSelection] = useState<Selection>(EMPTY_SELECTION)

  // Une autre liste (autre album, autre recherche) : l'ancienne selection
  // designerait d'autres titres aux memes rangs.
  useEffect(() => setSelection(EMPTY_SELECTION), [tracks])

  useEffect(() => {
    if (selection.rows.size === 0) return
    const echap = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelection(EMPTY_SELECTION)
    }
    window.addEventListener('keydown', echap)
    return () => window.removeEventListener('keydown', echap)
  }, [selection])

  const play = (position: number) => actions.play(tracks, position)
  const selected = selectedInOrder(tracks, selection)
  const clear = () => setSelection(EMPTY_SELECTION)

  return (
    <>
      <ol className="divide-y divide-neutral-800/60">
        {tracks.map((track, position) => {
          const active = track.id === playingId
          const chosen = selection.rows.has(position)
          const disc = discHeaderAt(tracks, position)
          return (
            <li key={`${track.id}-${position}`}>
              {disc !== null && (
                <div className="px-3 pb-1 pt-5 text-xs font-medium uppercase tracking-wide text-neutral-500">
                  {disc === 0 ? 'Autres titres' : `Disque ${disc}`}
                </div>
              )}
              <div
                onDoubleClick={() => play(position)}
                onClick={(event) => {
                  // Les boutons de la ligne gardent leur propre sens.
                  if ((event.target as HTMLElement).closest('button')) return
                  const keys = { shift: event.shiftKey, ctrl: event.ctrlKey || event.metaKey }
                  if (keys.shift) event.preventDefault()
                  setSelection((current) => clickRow(current, position, keys))
                }}
                aria-selected={chosen}
                className={`group flex select-none items-center gap-3 px-3 py-2 text-sm ${
                  chosen
                    ? 'bg-sky-500/15'
                    : active
                      ? 'bg-neutral-800/50'
                      : 'hover:bg-neutral-800/30'
                }`}
              >
                <button
                  onClick={() => play(position)}
                  title="Lire"
                  className={`w-6 shrink-0 text-right tabular-nums ${
                    active ? 'text-emerald-400' : 'text-neutral-500 group-hover:text-neutral-200'
                  }`}
                >
                  <span className="group-hover:hidden">
                    {active && isPlaying ? '▶' : (track.track_no ?? position + 1)}
                  </span>
                  <span className="hidden group-hover:inline">▶</span>
                </button>

                <div className="min-w-0 flex-1">
                  <div className={`truncate ${active ? 'text-emerald-400' : 'text-neutral-100'}`}>
                    {track.title}
                  </div>
                  <div className="truncate text-xs text-neutral-500">
                    {track.artist_name}
                    {showAlbum && ` · ${track.album_title}`}
                  </div>
                </div>

                {/* Le compteur ne s'affiche qu'a partir d'une ecoute : une
                    colonne de zeros sur chaque album n'apprenait rien. Le tri
                    « Lectures » inverse de la Bibliotheque reste l'outil pour
                    reperer ce que personne n'ecoute. */}
                <span
                  title={
                    track.listen_count > 0
                      ? `${track.listen_count} lecture${track.listen_count > 1 ? 's' : ''}` +
                        ' — comptées par personne'
                      : undefined
                  }
                  className="w-8 shrink-0 text-right text-xs tabular-nums text-neutral-500"
                >
                  {track.listen_count > 0 ? track.listen_count : ''}
                </span>
                <button
                  onClick={() => actions.playNext([track])}
                  title="Lire ensuite"
                  aria-label="Lire ensuite"
                  className="shrink-0 text-neutral-500 opacity-0 hover:text-emerald-400 group-hover:opacity-100"
                >
                  <Icon path={ICONS.playNext} className="h-4 w-4" />
                </button>
                <button
                  onClick={() => actions.addToQueue([track])}
                  title="Ajouter à la file"
                  aria-label="Ajouter à la file"
                  className="shrink-0 text-neutral-500 opacity-0 hover:text-emerald-400 group-hover:opacity-100"
                >
                  <Icon path={ICONS.queueAdd} className="h-4 w-4" />
                </button>
                {/* Toujours visible, contrairement aux autres actions : un coeur
                    qui n'apparait qu'au survol ne dit plus ce qu'on aime. */}
                <LikeButton trackId={track.id} />
                <AddToPlaylist
                  trackIds={[track.id]}
                  className="text-neutral-500 opacity-0 hover:text-emerald-400 group-hover:opacity-100"
                />
                {onEdit && (
                  <button
                    onClick={() => onEdit(track)}
                    title="Corriger les métadonnées"
                    aria-label="Corriger les métadonnées"
                    className="shrink-0 text-neutral-500 opacity-0 hover:text-neutral-200 group-hover:opacity-100"
                  >
                    <Icon path={ICONS.edit} className="h-4 w-4" />
                  </button>
                )}
                {/* Le format ne sert qu'a l'occasion : il passe en infobulle
                    de la duree plutot que d'occuper une colonne. */}
                <span
                  title={[track.format?.toUpperCase(), track.bitrate ? `${Math.round(track.bitrate / 1000)} kbit/s` : null]
                    .filter(Boolean)
                    .join(' · ') || undefined}
                  className="w-12 shrink-0 text-right tabular-nums text-neutral-500"
                >
                  {formatDuration(track.duration_s)}
                </span>
              </div>
            </li>
          )
        })}
      </ol>

      {selected.length === 0 && tracks.length > 1 && (
        <p className="mt-3 px-3 text-xs text-neutral-600">
          Ctrl-clic ou Maj-clic pour sélectionner plusieurs titres.
        </p>
      )}

      {selected.length > 0 && (
        <SelectionBar
          tracks={selected}
          onPlay={() => {
            actions.play(selected, 0)
            clear()
          }}
          onPlayNext={() => {
            actions.playNext(selected)
            clear()
          }}
          onAddToQueue={() => {
            actions.addToQueue(selected)
            clear()
          }}
          onClear={clear}
        />
      )}
    </>
  )
}

function SelectionBar({
  tracks,
  onPlay,
  onPlayNext,
  onAddToQueue,
  onClear,
}: {
  tracks: Track[]
  onPlay: () => void
  onPlayNext: () => void
  onAddToQueue: () => void
  onClear: () => void
}) {
  const bouton =
    'rounded-full border border-neutral-600 px-3 py-1.5 text-sm text-neutral-100 hover:border-neutral-400'
  return (
    // Collee en bas de la zone qui defile : elle reste a portee quelle que
    // soit la longueur de la liste, sans masquer la barre de lecture.
    <div className="sticky bottom-4 z-20 mx-auto mt-4 flex w-fit items-center gap-2 rounded-full border border-neutral-700 bg-neutral-900/95 py-2 pl-5 pr-2 shadow-2xl backdrop-blur">
      <span className="mr-2 text-sm tabular-nums text-neutral-300">
        {tracks.length} titre{tracks.length > 1 ? 's' : ''}
      </span>
      <button onClick={onPlay} className="rounded-full bg-emerald-500 px-3 py-1.5 text-sm font-medium text-neutral-950 hover:bg-emerald-400">
        Lire
      </button>
      <button onClick={onPlayNext} className={bouton}>
        Lire ensuite
      </button>
      <button onClick={onAddToQueue} className={bouton}>
        Ajouter à la file
      </button>
      <AddToPlaylist
        trackIds={tracks.map((t) => t.id)}
        upward
        onAdded={onClear}
        className="rounded-full border border-neutral-600 p-2 text-neutral-100 hover:border-neutral-400"
      />
      <button
        onClick={onClear}
        title="Annuler la sélection (Échap)"
        aria-label="Annuler la sélection"
        className="px-2 text-neutral-500 hover:text-neutral-200"
      >
        ✕
      </button>
    </div>
  )
}
