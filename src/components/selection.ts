/**
 * Selection de plusieurs lignes, a la maniere d'un gestionnaire de fichiers.
 *
 * Ctrl (ou Cmd) ajoute ou retire une ligne, Maj etend depuis la derniere
 * ligne cliquee. Un clic simple ne selectionne rien : dans une liste de
 * titres, un clic sans touche doit rester sans surprise.
 */
export type Selection = { rows: Set<number>; anchor: number | null }

export const EMPTY_SELECTION: Selection = { rows: new Set(), anchor: null }

export function clickRow(
  selection: Selection,
  row: number,
  keys: { shift: boolean; ctrl: boolean },
): Selection {
  if (keys.shift && selection.anchor !== null) {
    const [from, to] = [selection.anchor, row].sort((a, b) => a - b)
    const rows = new Set(selection.rows)
    for (let i = from; i <= to; i++) rows.add(i)
    return { rows, anchor: selection.anchor }
  }
  if (keys.ctrl || keys.shift) {
    const rows = new Set(selection.rows)
    if (rows.has(row)) rows.delete(row)
    else rows.add(row)
    return { rows, anchor: row }
  }
  return EMPTY_SELECTION
}

/** Lignes selectionnees, dans l'ordre de la liste. */
export function selectedInOrder<T>(items: T[], selection: Selection): T[] {
  return items.filter((_, i) => selection.rows.has(i))
}
