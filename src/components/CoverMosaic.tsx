import { Cover } from './Cover'

/**
 * Vignette faite de pochettes : une seule si c'est tout ce qu'il y a, quatre
 * en carre au-dela. Deux ou trois feraient un carre a trous : on n'en garde
 * alors qu'une.
 */
export function CoverMosaic({
  albumIds,
  className = '',
}: {
  albumIds: number[]
  className?: string
}) {
  if (albumIds.length < 4) {
    return (
      <Cover
        albumId={albumIds[0] ?? 0}
        hasCover={albumIds.length > 0}
        className={`aspect-square ${className}`}
      />
    )
  }
  return (
    <div className={`grid aspect-square grid-cols-2 overflow-hidden ${className}`}>
      {albumIds.slice(0, 4).map((id) => (
        <Cover key={id} albumId={id} hasCover className="h-full w-full" />
      ))}
    </div>
  )
}
