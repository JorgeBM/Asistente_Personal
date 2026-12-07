import { toast } from 'sonner'
import { create } from 'zustand'
import { queryClient, qk } from '@/lib/query'
import { sb } from './client'

/**
 * Cola de cambios pendientes que sobrevive a recargas (CLAUDE.md §4.4, ADR 0012).
 * Solo tareas y bloques: son lo que se edita sin conexión. Se vuelca al recuperar la red.
 * Orden estricto; los updates seguidos de una misma fila se fusionan.
 */
export type OutboxTable = 'tasks' | 'time_blocks'

export interface OutboxOp {
  table: OutboxTable
  kind: 'insert' | 'update'
  rowId: string
  payload: Record<string, unknown>
}

const KEY = 'tempo-outbox-v1'
const FLUSH_EVERY_MS = 30_000

export const useOutbox = create<{ pending: number; setPending: (n: number) => void }>((set) => ({
  pending: 0,
  setPending: (pending) => set({ pending }),
}))

const NET_MESSAGES = ['failed to fetch', 'load failed', 'networkerror', 'sin conexión con el servidor']

export function isOfflineError(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  const msg = (e instanceof Error ? e.message : String((e as { message?: string })?.message ?? '')).toLowerCase()
  return NET_MESSAGES.some((m) => msg.includes(m))
}

let userId: string | null = null
const storageKey = () => `${KEY}:${userId ?? ''}`

function load(): OutboxOp[] {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(storageKey())
    return raw ? (JSON.parse(raw) as OutboxOp[]) : []
  } catch {
    return []
  }
}

function save(ops: OutboxOp[]) {
  if (!userId) return
  try {
    if (ops.length) localStorage.setItem(storageKey(), JSON.stringify(ops))
    else localStorage.removeItem(storageKey())
  } catch {
    /* almacenamiento lleno o bloqueado: los cambios siguen en memoria de la sesión */
  }
  useOutbox.getState().setPending(ops.length)
}

/** Añade una operación fusionando updates consecutivos de la misma fila. */
export function enqueue(op: OutboxOp) {
  const ops = load()
  const last = ops[ops.length - 1]
  if (
    last &&
    op.kind === 'update' &&
    last.table === op.table &&
    last.rowId === op.rowId &&
    (last.kind === 'update' || last.kind === 'insert')
  ) {
    last.payload = { ...last.payload, ...op.payload }
  } else {
    ops.push(op)
  }
  save(ops)
}

let flushing = false

/** Envía la cola en orden. Se detiene al primer fallo de red; descarta lo que el servidor rechaza. */
export async function flushOutbox(): Promise<void> {
  if (flushing || !userId) return
  flushing = true
  let sent = 0
  try {
    let ops = load()
    while (ops.length) {
      const op = ops[0]
      const table = sb().from(op.table)
      const { error } =
        op.kind === 'insert'
          ? await table.insert(op.payload as never)
          : await table.update(op.payload as never).eq('id', op.rowId)
      if (error && isOfflineError(error)) break
      // 23505: el insert ya llegó antes (se perdió la respuesta); no es un error
      if (error && error.code !== '23505') {
        toast.error('No se pudo sincronizar un cambio hecho sin conexión', { description: error.message })
      }
      ops = ops.slice(1)
      save(ops)
      sent++
    }
  } finally {
    flushing = false
  }
  if (sent > 0) {
    void queryClient.invalidateQueries({ queryKey: qk.tasks })
    void queryClient.invalidateQueries({ queryKey: qk.blocks })
  }
}

/** Activa la cola para el usuario: la vuelca ahora, al volver la red y cada 30 s mientras haya algo. */
export function startOutbox(uid: string): () => void {
  userId = uid
  useOutbox.getState().setPending(load().length)
  const run = () => void flushOutbox()
  run()
  window.addEventListener('online', run)
  const t = setInterval(() => load().length > 0 && run(), FLUSH_EVERY_MS)
  return () => {
    window.removeEventListener('online', run)
    clearInterval(t)
    userId = null
  }
}

/**
 * Ejecuta una escritura; si no hay red, la encola y devuelve la fila ya fusionada con la caché
 * para que la UI siga como estaba (sin rollback ni error).
 */
export async function writeOrQueue<T extends { id: string }>(opts: {
  op: OutboxOp
  exec: () => Promise<T>
  /** Fila para devolver sin conexión (la inserción trae la suya; el update la toma de la caché). */
  offlineRow: () => T | undefined
}): Promise<T> {
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('Failed to fetch')
    return await opts.exec()
  } catch (e) {
    const row = opts.offlineRow()
    if (!isOfflineError(e) || !row || !userId) throw e
    enqueue(opts.op)
    return row
  }
}
