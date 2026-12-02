import { describe, expect, it } from 'vitest'
import { EMPTY_SELECTION, clickRow, selectedInOrder } from './selection'

const ctrl = { shift: false, ctrl: true }
const shift = { shift: true, ctrl: false }
const rien = { shift: false, ctrl: false }

describe('sélection de titres', () => {
  it('Ctrl ajoute puis retire une ligne', () => {
    let s = clickRow(EMPTY_SELECTION, 2, ctrl)
    s = clickRow(s, 5, ctrl)
    expect([...s.rows].sort()).toEqual([2, 5])
    s = clickRow(s, 2, ctrl)
    expect([...s.rows]).toEqual([5])
  })

  it('Maj étend depuis la dernière ligne cliquée, dans les deux sens', () => {
    let s = clickRow(EMPTY_SELECTION, 4, ctrl)
    s = clickRow(s, 1, shift)
    expect([...s.rows].sort()).toEqual([1, 2, 3, 4])
    s = clickRow(clickRow(EMPTY_SELECTION, 1, ctrl), 3, shift)
    expect([...s.rows].sort()).toEqual([1, 2, 3])
  })

  it('Maj sans point de départ sélectionne la ligne seule', () => {
    expect([...clickRow(EMPTY_SELECTION, 3, shift).rows]).toEqual([3])
  })

  it('un clic simple vide la sélection', () => {
    const s = clickRow(clickRow(EMPTY_SELECTION, 1, ctrl), 4, rien)
    expect(s.rows.size).toBe(0)
  })

  it('rend les éléments dans l’ordre de la liste, pas des clics', () => {
    let s = clickRow(EMPTY_SELECTION, 3, ctrl)
    s = clickRow(s, 0, ctrl)
    expect(selectedInOrder(['a', 'b', 'c', 'd'], s)).toEqual(['a', 'd'])
  })
})
