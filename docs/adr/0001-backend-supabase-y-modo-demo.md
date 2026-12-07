# ADR 0001 — Backend Supabase con modo demo (mock) conmutable

- Estado: aceptado (Fase 3)
- Fecha: 2026-12-05

## Contexto

La Fase 2 sirvió datos simulados desde `src/mocks/` detrás de una capa `api/`. En la Fase 3 llegan los datos reales de Supabase, pero queremos conservar:

- los tests unitarios sin red;
- el prototipo publicado como artefacto, cuya CSP bloquea `*.supabase.co`;
- un modo de desarrollo sin credenciales.

## Decisión

- `src/lib/supabase/client.ts` exporta `backend: 'supabase' | 'mock'`. Vale `'mock'` si `VITE_BACKEND=mock` o si faltan `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Cada feature tiene tres archivos en `api/`:
  - `x.mock.ts`: la implementación contra `src/mocks/`;
  - `x.remote.ts`: la implementación contra Supabase;
  - `x.ts`: el selector, con `const impl: typeof mock = backend === 'supabase' ? remote : mock`.
    El tipo del mock es el contrato y TypeScript obliga a que la versión remota lo cumpla.
- Vitest fuerza `VITE_BACKEND=mock`.
- Last-write-wins:
  - solo el servidor fija `updated_at`, mediante un trigger;
  - las filas nuevas optimistas usan `NOT_SYNCED = ''`;
  - los parches optimistas no tocan `updated_at`;
  - `upsertRow` compara con `Date.parse`.
- Realtime: un canal `sync:${userId}` con `postgres_changes` filtrado por `user_id`. Los cambios parchean la caché (`app/providers/apply-change.ts`) y, tras una reconexión, la app invalida sus consultas.
- RPC temporales hasta la Fase 4: `seed_demo_data()`, que solo funciona en una cuenta vacía, y `simulate_incoming_email()`.

## Consecuencias

- Cada nueva operación de API se escribe dos veces (mock y remota). Lo aceptamos hasta que el mock deje de aportar; entonces se eliminará `src/mocks/` junto con los `*.mock.ts`.
- El artefacto publicado sigue en modo demo.
