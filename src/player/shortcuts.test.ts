import { describe, expect, it } from 'vitest'
import { raccourci, type Touche } from './shortcuts'

const touche = (surcharge: Partial<Touche> = {}): Touche => ({
  key: ' ',
  shift: false,
  modifie: false,
  balise: 'div',
  role: null,
  editable: false,
  ...surcharge,
})

describe('raccourcis clavier', () => {
  it('associe chaque touche à son action', () => {
    expect(raccourci(touche())).toBe('lecture')
    expect(raccourci(touche({ key: 'ArrowRight' }))).toBe('avancer')
    expect(raccourci(touche({ key: 'ArrowLeft' }))).toBe('reculer')
    expect(raccourci(touche({ key: 'ArrowRight', shift: true }))).toBe('suivant')
    expect(raccourci(touche({ key: 'ArrowLeft', shift: true }))).toBe('precedent')
    expect(raccourci(touche({ key: 'm' }))).toBe('muet')
    expect(raccourci(touche({ key: 'L' }))).toBe('aimer')
    expect(raccourci(touche({ key: '/', shift: true }))).toBe('chercher')
    expect(raccourci(touche({ key: '?', shift: true }))).toBe('aide')
    expect(raccourci(touche({ key: 'x' }))).toBeNull()
  })

  it('laisse la saisie tranquille', () => {
    for (const balise of ['input', 'textarea', 'select'])
      for (const key of ['ArrowLeft', 'm', '/', '?', ' '])
        expect(raccourci(touche({ key, balise }))).toBeNull()
    expect(raccourci(touche({ key: 'l', editable: true }))).toBeNull()
    expect(raccourci(touche({ key: 'ArrowRight', role: 'slider' }))).toBeNull()
  })

  it('ne prend rien aux raccourcis du système', () => {
    expect(raccourci(touche({ key: 'l', modifie: true }))).toBeNull()
    expect(raccourci(touche({ key: 'ArrowLeft', modifie: true }))).toBeNull()
  })

  it('l’espace reste au bouton qui a le focus, pas les autres touches', () => {
    expect(raccourci(touche({ balise: 'button' }))).toBeNull()
    expect(raccourci(touche({ key: 'ArrowRight', balise: 'button' }))).toBe('avancer')
    expect(raccourci(touche({ key: 'm', balise: 'a' }))).toBe('muet')
  })
})
