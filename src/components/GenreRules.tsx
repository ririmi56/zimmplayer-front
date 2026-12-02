import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api, type GenreSource } from '../api/client'
import { notify } from '../state/toasts'

type Mode = 'tel' | 'masque' | 'renomme'

const modeDe = (genre: GenreSource): Mode =>
  !genre.has_rule ? 'tel' : genre.target === null ? 'masque' : 'renomme'

/**
 * Genres tels que lus dans les tags, et ce qu'on en montre.
 *
 * zimmporter recopie la categorie YouTube dans le genre : « Music »,
 * « Entertainment », « People & Blogs » se melent aux vrais genres. Ici on
 * les masque, ou on les renomme — vers un genre existant, c'est une fusion.
 * Rien n'est perdu : le genre d'origine reste en base, et revenir a « Tel
 * quel » le restaure sans rescanner.
 */
export function GenreRules() {
  const queryClient = useQueryClient()
  const [filtre, setFiltre] = useState('')
  const sources = useQuery({ queryKey: ['admin-genres'], queryFn: api.sourceGenres })

  const appliquer = useMutation({
    mutationFn: ({ source, mode, cible }: { source: string; mode: Mode; cible?: string }) =>
      mode === 'tel'
        ? api.deleteGenreRule(source)
        : api.setGenreRule(source, mode === 'masque' ? null : (cible ?? '').trim() || null),
    onSuccess: () => {
      for (const key of ['admin-genres', 'genres', 'albums', 'home', 'stats'])
        queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: (error) => notify((error as Error).message, true),
  })

  const liste = sources.data ?? []
  // Les genres tels qu'on les affiche, pour proposer une fusion.
  const affiches = [
    ...new Set(liste.map((g) => g.target).filter((t): t is string => t !== null)),
  ].sort((a, b) => a.localeCompare(b))
  const visibles = liste.filter((g) =>
    g.name.toLocaleLowerCase().includes(filtre.trim().toLocaleLowerCase()),
  )
  const regles = liste.filter((g) => g.has_rule).length

  return (
    <section>
      <h2 className="mb-1 text-sm font-medium uppercase tracking-wide text-neutral-400">
        Genres
      </h2>
      <p className="mb-3 text-xs text-neutral-500">
        Masquez les genres parasites, ou renommez-les — vers un genre existant, ils
        fusionnent. Le genre lu dans les fichiers est conservé : revenir à « Tel quel » le
        restaure, sans rescanner.
      </p>

      {sources.isLoading && <p className="text-sm text-neutral-500">Chargement…</p>}
      {sources.data && liste.length === 0 && (
        <p className="text-sm text-neutral-500">Aucun genre dans le catalogue.</p>
      )}

      {liste.length > 0 && (
        <>
          <div className="mb-2 flex items-center gap-3">
            <input
              type="text"
              value={filtre}
              onChange={(e) => setFiltre(e.target.value)}
              placeholder="Filtrer les genres…"
              aria-label="Filtrer les genres"
              className="w-64 rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none"
            />
            <span className="text-xs text-neutral-500">
              {liste.length} genres lus · {regles} règle{regles > 1 ? 's' : ''}
            </span>
          </div>
          <datalist id="genres-affiches">
            {affiches.map((nom) => (
              <option key={nom} value={nom} />
            ))}
          </datalist>
          <div className="max-h-96 overflow-y-auto rounded-lg border border-neutral-800">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-neutral-950 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Genre lu</th>
                  <th className="px-3 py-2 text-right font-medium">Albums</th>
                  <th className="px-3 py-2 font-medium">Affichage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {visibles.map((genre) => (
                  <Ligne
                    key={genre.name}
                    genre={genre}
                    pending={appliquer.isPending}
                    onApply={(mode, cible) => appliquer.mutate({ source: genre.name, mode, cible })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}

function Ligne({
  genre,
  pending,
  onApply,
}: {
  genre: GenreSource
  pending: boolean
  onApply: (mode: Mode, cible?: string) => void
}) {
  const actuel = modeDe(genre)
  const [mode, setMode] = useState<Mode>(actuel)
  const [cible, setCible] = useState(genre.target ?? '')
  // La reponse du serveur fait foi : renommer un genre vers lui-meme, par
  // exemple, retire la regle au lieu d'en creer une.
  useEffect(() => {
    setMode(modeDe(genre))
    setCible(genre.target ?? '')
  }, [genre])

  const valider = () => {
    const nom = cible.trim()
    if (nom && nom !== genre.target) onApply('renomme', nom)
  }

  return (
    <tr className={actuel === 'masque' ? 'text-neutral-500' : ''}>
      <td className={`px-3 py-2 ${actuel === 'masque' ? 'line-through' : 'text-neutral-200'}`}>
        {genre.name}
      </td>
      <td className="px-3 py-2 text-right tabular-nums text-neutral-400">{genre.album_count}</td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <select
            value={mode}
            disabled={pending}
            onChange={(e) => {
              const suivant = e.target.value as Mode
              setMode(suivant)
              if (suivant === 'renomme') {
                setCible(genre.target && genre.target !== genre.name ? genre.target : '')
              } else if (suivant !== actuel) {
                onApply(suivant)
              }
            }}
            className="rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm text-neutral-200"
          >
            <option value="tel">Tel quel</option>
            <option value="masque">Masquer</option>
            <option value="renomme">Renommer en…</option>
          </select>
          {mode === 'renomme' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                valider()
              }}
              className="flex items-center gap-2"
            >
              <input
                value={cible}
                onChange={(e) => setCible(e.target.value)}
                list="genres-affiches"
                placeholder="Nouveau nom ou genre existant"
                maxLength={100}
                aria-label={`Renommer ${genre.name}`}
                className="w-56 rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={pending || !cible.trim() || cible.trim() === genre.target}
                className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-medium text-neutral-950 hover:bg-emerald-400 disabled:opacity-40"
              >
                Appliquer
              </button>
            </form>
          )}
        </div>
      </td>
    </tr>
  )
}
