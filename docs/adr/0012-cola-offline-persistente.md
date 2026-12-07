# 0012 · Cola de cambios offline persistente

**Estado:** aceptado

## Contexto
La caché de lectura ya se persiste (Fase 3), pero los cambios hechos sin conexión vivían solo en memoria: si se cerraba o recargaba la app, se perdían.

## Decisión
- `lib/supabase/outbox.ts`: cola en `localStorage` por usuario, solo para **tareas y bloques** (lo que se edita sin cobertura). El resto de entidades siguen requiriendo conexión.
- La capa `api/` (`tasks.remote.ts`, `blocks.remote.ts`) usa `writeOrQueue`: si falla la red, encola y devuelve la fila fusionada con la caché, de modo que no hay rollback ni error.
- Las mutaciones afectadas usan `offlineQueue: true` (`networkMode: 'always'`) para que TanStack Query no las pause en memoria.
- Orden estricto, updates consecutivos de la misma fila fusionados, `23505` (insert repetido) = éxito, rechazos del servidor = toast y descarte.
- Se vuelca al arrancar, al evento `online` y cada 30 s mientras haya cola. Tras volcar se invalidan tareas y bloques una vez.
- El indicador de sincronización suma los cambios en cola.
- Conflictos: last-write-wins por fila con `updated_at` del servidor (sin cambios, CLAUDE.md §4.1).

## Límites
Una fila editada en dos dispositivos a la vez: gana el último en llegar al servidor.
