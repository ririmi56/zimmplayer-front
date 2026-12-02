import { beforeEach, describe, expect, it } from 'vitest'
import type { Track } from '../api/client'
import { upcoming, usePlayer } from './store'

const piste = (title: string) => ({ id: title.charCodeAt(0), title }) as unknown as Track
const TITRES = ['a', 'b', 'c', 'd', 'e', 'f']

/** Les titres joués si l'on enchaîne jusqu'au bout, sans toucher à l'état final. */
function sequence(): string[] {
  const depart = usePlayer.getState()
  const vus = [depart.queue[depart.index].title]
  for (let i = 0; i < TITRES.length; i++) {
    usePlayer.getState().next()
    const { queue, index, isPlaying } = usePlayer.getState()
    if (!isPlaying) break
    vus.push(queue[index].title)
  }
  usePlayer.setState(depart)
  return vus
}

describe('usePlayer.move', () => {
  beforeEach(() => {
    usePlayer.setState({ shuffle: false, repeat: 'off', order: [] })
    usePlayer.getState().playQueue(TITRES.map(piste), 2)
  })

  it('réordonne la file', () => {
    usePlayer.getState().move(0, 3)
    expect(usePlayer.getState().queue.map((t) => t.title)).toEqual(['b', 'c', 'd', 'a', 'e', 'f'])
  })

  it('garde le titre en cours, même déplacé', () => {
    expect(usePlayer.getState().queue[usePlayer.getState().index].title).toBe('c')
    usePlayer.getState().move(2, 5)
    expect(usePlayer.getState().queue[usePlayer.getState().index].title).toBe('c')
  })

  it('garde le titre en cours quand un AUTRE titre passe par-dessus lui', () => {
    usePlayer.getState().move(5, 0)
    expect(usePlayer.getState().queue[usePlayer.getState().index].title).toBe('c')
  })

  it('ne change pas la suite en lecture aléatoire', () => {
    usePlayer.setState({ shuffle: true, repeat: 'all' })
    usePlayer.getState().playQueue(TITRES.map(piste), 2)
    const avant = sequence()

    usePlayer.getState().move(4, 1)
    // C'est toute la raison d'etre du remappage de `order` : deplacer un titre
    // dans la liste ne doit pas rebattre l'ordre de lecture tire au sort.
    expect(sequence()).toEqual(avant)
  })

  it('ignore un déplacement sans effet ou hors de la file', () => {
    const avant = usePlayer.getState().queue
    for (const [from, to] of [[2, 2], [-1, 0], [0, 9], [9, 0]]) {
      usePlayer.getState().move(from, to)
    }
    expect(usePlayer.getState().queue).toBe(avant)
  })
})

describe('usePlayer.remove', () => {
  const titres = () => usePlayer.getState().queue.map((t) => t.title)
  const courant = () => usePlayer.getState().queue[usePlayer.getState().index].title

  beforeEach(() => {
    usePlayer.setState({ shuffle: false, repeat: 'off', order: [] })
    usePlayer.getState().playQueue(TITRES.map(piste), 2) // 'c' en cours
  })

  it('retire le titre de la file', () => {
    usePlayer.getState().remove(0)
    expect(titres()).toEqual(['b', 'c', 'd', 'e', 'f'])
  })

  it('ne fait pas sauter la lecture en retirant un titre situé avant', () => {
    usePlayer.getState().remove(0)
    expect(courant()).toBe('c')
  })

  it('laisse la lecture en place en retirant un titre situé après', () => {
    usePlayer.getState().remove(4)
    expect(courant()).toBe('c')
  })

  it('enchaîne sur le suivant si l’on retire le titre en cours', () => {
    usePlayer.getState().remove(2)
    expect(courant()).toBe('d')
    expect(usePlayer.getState().isPlaying).toBe(true)
  })

  it('s’arrête si l’on retire le dernier titre en cours de lecture', () => {
    usePlayer.getState().playQueue(TITRES.map(piste), TITRES.length - 1)
    usePlayer.getState().remove(TITRES.length - 1)
    expect(usePlayer.getState().isPlaying).toBe(false)
  })

  it('vide tout proprement en retirant le dernier titre restant', () => {
    usePlayer.getState().playQueue([piste('a')], 0)
    usePlayer.getState().remove(0)
    expect(usePlayer.getState().queue).toEqual([])
    expect(usePlayer.getState().index).toBe(0)
    expect(usePlayer.getState().isPlaying).toBe(false)
  })

  it('ignore un rang hors limites', () => {
    usePlayer.getState().remove(99)
    usePlayer.getState().remove(-1)
    expect(titres()).toEqual(TITRES)
  })

  it('préserve la séquence aléatoire restante', () => {
    // Ordre de lecture impose : c, e, a, f, b, d.
    usePlayer.setState({ shuffle: true, order: [2, 4, 0, 5, 1, 3], index: 2 })
    usePlayer.getState().remove(0) // on retire 'a', ni courant ni joue
    expect(titres()).toEqual(['b', 'c', 'd', 'e', 'f'])
    // Les rangs ont recule d'un cran, 'a' a disparu, la suite est intacte.
    expect(sequence()).toEqual(['c', 'e', 'f', 'b', 'd'])
  })

  it('enchaîne sur le suivant de l’ordre aléatoire, pas sur le voisin de la file', () => {
    usePlayer.setState({ shuffle: true, order: [2, 4, 0, 5, 1, 3], index: 2 })
    usePlayer.getState().remove(2) // on retire 'c', en cours
    expect(courant()).toBe('e')
  })
})

describe('usePlayer.playNext', () => {
  beforeEach(() => {
    usePlayer.setState({ shuffle: false, repeat: 'off', order: [] })
    usePlayer.getState().playQueue(TITRES.map(piste), 2)
  })

  it('glisse les titres juste après celui en cours', () => {
    usePlayer.getState().playNext([piste('x'), piste('y')])
    const { queue, index } = usePlayer.getState()
    expect(queue.map((t) => t.title)).toEqual(['a', 'b', 'c', 'x', 'y', 'd', 'e', 'f'])
    expect(queue[index].title).toBe('c')
    expect(sequence()).toEqual(['c', 'x', 'y', 'd', 'e', 'f'])
  })

  it('en aléatoire, ils passent aussi juste après dans l’ordre de lecture', () => {
    usePlayer.getState().toggleShuffle()
    const avant = sequence()
    usePlayer.getState().playNext([piste('x')])
    const apres = sequence()
    expect(apres[0]).toBe('c')
    expect(apres[1]).toBe('x')
    expect(apres.filter((t) => t !== 'x')).toEqual(avant)
  })

  it('sur une file vide, lance la lecture', () => {
    usePlayer.setState({ queue: [], index: 0, isPlaying: false })
    usePlayer.getState().playNext([piste('x')])
    expect(usePlayer.getState().isPlaying).toBe(true)
    expect(usePlayer.getState().queue.map((t) => t.title)).toEqual(['x'])
  })
})

describe('upcoming', () => {
  beforeEach(() => {
    usePlayer.setState({ shuffle: false, repeat: 'off', order: [] })
    usePlayer.getState().playQueue(TITRES.map(piste), 2)
  })

  it('est le titre que next(true) enchaînera', () => {
    for (const repeat of ['off', 'all', 'one'] as const) {
      for (const depart of [0, 2, 5]) {
        usePlayer.setState({ repeat, index: depart, isPlaying: true })
        const prevu = upcoming(usePlayer.getState())
        usePlayer.getState().next(true)
        const s = usePlayer.getState()
        expect(prevu?.title ?? null).toBe(s.isPlaying ? s.queue[s.index].title : null)
      }
    }
  })

  it('suit l’ordre aléatoire', () => {
    usePlayer.getState().toggleShuffle()
    const s = usePlayer.getState()
    const rang = s.order.indexOf(s.index)
    expect(upcoming(s)?.title).toBe(s.queue[s.order[rang + 1]].title)
  })
})

describe('enqueue en aléatoire', () => {
  it('ajoute à la suite de l’ordre de lecture sans le défaire', () => {
    usePlayer.setState({ shuffle: false, repeat: 'off', order: [] })
    usePlayer.getState().playQueue(TITRES.map(piste), 0)
    usePlayer.getState().toggleShuffle()
    const avant = [...usePlayer.getState().order]
    usePlayer.getState().enqueue([piste('x'), piste('y')])
    const { order, queue } = usePlayer.getState()
    expect(order.slice(0, 6)).toEqual(avant)
    expect(order.slice(6).map((i) => queue[i].title)).toEqual(['x', 'y'])
  })
})
