import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'

/** Cambiar al modificar la forma de los datos en caché (invalida cachés persistidas antiguas). */
export const CACHE_BUSTER = 'v1'
export const CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000

const cacheKey = (userId: string) => `asistente-cache:${userId}`

/** localStorage puede no existir o lanzar (modo privado, cuota): la app funciona sin caché. */
const safeStorage: Storage | undefined = (() => {
  try {
    const s = window.localStorage
    s.setItem('__probe', '1')
    s.removeItem('__probe')
    return s
  } catch {
    return undefined
  }
})()

/** Caché persistida por usuario: arranque instantáneo y lectura sin conexión (CLAUDE.md §4.4). */
export const createPersister = (userId: string) =>
  createSyncStoragePersister({ storage: safeStorage, key: cacheKey(userId), throttleTime: 1000 })

export function clearPersistedCache(userId: string) {
  try {
    safeStorage?.removeItem(cacheKey(userId))
  } catch {
    /* sin almacenamiento: nada que borrar */
  }
}
