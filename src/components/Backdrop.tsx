import { coverUrl } from '../api/client'

/**
 * La pochette, floutee et assombrie, en fond de page : elle donne a l'ecran
 * la couleur de l'album sans rien avoir a calculer ni a stocker.
 *
 * Se place dans un parent `relative` ; le degrade rattrape la couleur du fond
 * de l'application en bas, sans quoi l'image s'arreterait net.
 */
export function Backdrop({
  albumId,
  hasCover,
  opacity = 'opacity-40',
  header = false,
}: {
  albumId: number
  hasCover: boolean
  opacity?: string
  /**
   * Fond d'un en-tete, et non d'une page entiere : le degrade de page,
   * etale sur quelques centaines de pixels, eteignait toute la couleur.
   */
  header?: boolean
}) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {hasCover && (
        <img
          src={coverUrl(albumId, 'full')}
          alt=""
          className={`h-full w-full scale-125 object-cover blur-3xl ${opacity}`}
        />
      )}
      <div
        className={`absolute inset-0 bg-gradient-to-b ${
          header
            ? 'from-neutral-900/10 via-neutral-900/40 to-neutral-900'
            : 'from-neutral-900/30 via-neutral-900/75 to-neutral-900'
        }`}
      />
    </div>
  )
}
