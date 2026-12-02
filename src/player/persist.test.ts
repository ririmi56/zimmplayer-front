import { describe, expect, it } from 'vitest'
import type { Track } from '../api/client'
import { restored, snapshot } from './persist'
import { usePlayer } from './store'

const piste = (id: number) => ({ id, title: `t${id}`, duration_s: 200 }) as unknown as Track

describe('reprise de la file locale', () => {
  it('rend la file, le titre et la position, en pause', () => {
    usePlayer.setState({
      queue: [piste(1), piste(2), piste(3)],
      index: 1,
      currentTime: 42.5,
      isPlaying: true,
      volume: 0.4,
      shuffle: false,
      order: [],
      repeat: 'all',
    })
    const etat = restored(JSON.stringify(snapshot(usePlayer.getState())))!
    expect(etat.queue!.map((t) => t.id)).toEqual([1, 2, 3])
    expect(etat.index).toBe(1)
    expect(etat.isPlaying).toBe(false)
    expect(etat.seekTo).toBe(42.5)
    expect(etat.currentTime).toBe(42.5)
    expect(etat.duration).toBe(200)
    expect(etat.volume).toBe(0.4)
    expect(etat.repeat).toBe('all')
  })

  it('ignore une sauvegarde absente, illisible ou d’une autre version', () => {
    expect(restored(null)).toBeNull()
    expect(restored('{pas du json')).toBeNull()
    expect(restored(JSON.stringify({ v: 99, queue: [] }))).toBeNull()
  })

  it('ramène un rang hors limites au début', () => {
    const etat = restored(JSON.stringify({ v: 1, queue: [piste(1)], index: 7, order: [] }))!
    expect(etat.index).toBe(0)
  })

  it('abandonne un ordre aléatoire qui ne correspond plus à la file', () => {
    const etat = restored(
      JSON.stringify({ v: 1, queue: [piste(1), piste(2)], index: 0, order: [0], shuffle: true }),
    )!
    expect(etat.order).toEqual([])
    expect(etat.shuffle).toBe(false)
  })

  it('sans position, ne demande aucun déplacement', () => {
    const etat = restored(JSON.stringify({ v: 1, queue: [piste(1)], index: 0, order: [] }))!
    expect(etat.seekTo).toBeNull()
  })
})
