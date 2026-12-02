/**
 * Numero de disque a annoncer avant la ligne `i`, ou null.
 *
 * Rien pour un album d'un seul disque : un en-tete « Disque 1 » au-dessus de
 * tous les titres n'apprendrait rien. Un titre sans numero de disque, dans un
 * album qui en a, est range sous « Autres titres » (disque 0).
 */
export function discHeaderAt(
  tracks: { disc_no?: number | null }[],
  i: number,
): number | null {
  const discs = new Set(tracks.map((t) => t.disc_no ?? 0))
  if (discs.size < 2) return null
  const disc = tracks[i].disc_no ?? 0
  return i === 0 || (tracks[i - 1].disc_no ?? 0) !== disc ? disc : null
}
