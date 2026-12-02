import { describe, expect, it } from 'vitest'
import { discHeaderAt } from './discs'

const disques = (...nos: (number | null)[]) => nos.map((disc_no) => ({ disc_no }))

describe('en-têtes de disque', () => {
  it('un album d’un seul disque n’en a pas', () => {
    const album = disques(1, 1, 1)
    expect(album.map((_, i) => discHeaderAt(album, i))).toEqual([null, null, null])
    const sansNumero = disques(null, null)
    expect(sansNumero.map((_, i) => discHeaderAt(sansNumero, i))).toEqual([null, null])
  })

  it('annonce chaque disque à son premier titre', () => {
    const album = disques(1, 1, 2, 2, 3)
    expect(album.map((_, i) => discHeaderAt(album, i))).toEqual([1, null, 2, null, 3])
  })

  it('range les titres sans numéro à part', () => {
    const album = disques(1, 2, null)
    expect(album.map((_, i) => discHeaderAt(album, i))).toEqual([1, 2, 0])
  })
})
