import { generateKeyBetween } from 'fractional-indexing'

/**
 * Fractional indexing (CLAUDE.md §4.1): para mover un elemento solo se reescribe SU sort_key.
 * `before`/`after` son las claves vecinas en la posición destino (null en los extremos).
 */
export function keyBetween(before: string | null, after: string | null): string {
  return generateKeyBetween(before, after)
}

/** Clave para colocar un elemento al final de una lista ya ordenada. */
export function keyAtEnd(sortedKeys: string[]): string {
  return generateKeyBetween(sortedKeys.at(-1) ?? null, null)
}

/**
 * Calcula la nueva clave al mover un elemento de `fromIndex` a `toIndex`
 * dentro de `sortedKeys` (claves de la lista ANTES del movimiento).
 */
export function keyForMove(sortedKeys: string[], fromIndex: number, toIndex: number): string {
  const rest = sortedKeys.filter((_, i) => i !== fromIndex)
  return generateKeyBetween(rest[toIndex - 1] ?? null, rest[toIndex] ?? null)
}

export function bySortKey<T extends { sort_key: string }>(a: T, b: T): number {
  return a.sort_key < b.sort_key ? -1 : a.sort_key > b.sort_key ? 1 : 0
}
