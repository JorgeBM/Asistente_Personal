# ADR 0002 — Persistencia de caché y cola offline

- Estado: aceptado (Fase 3)
- Fecha: 2026-12-05

## Contexto

CLAUDE.md §4.4 exige lectura offline de la caché y una cola de mutaciones pendientes.

## Decisión

- Nuevas dependencias, ambas del ecosistema TanStack Query (mismo mantenedor y versión):
  - `@tanstack/react-query-persist-client`;
  - `@tanstack/query-sync-storage-persister`.
- Persistencia en `localStorage`:
  - clave por usuario `asistente-cache:${uid}`, para que dos cuentas en el mismo navegador nunca mezclen datos;
  - `maxAge` y `gcTime` de 7 días; `buster` `'v1'` para invalidar la caché al cambiar su forma.
- Al cerrar sesión: `queryClient.clear()` y borrado de la clave persistida.
- Sin red, `onlineManager` de TanStack pausa las mutaciones y las reanuda al reconectar.
- El indicador de la barra lateral combina tres señales: `onlineManager`, `useIsMutating` y el estado del canal Realtime.
- Servidor de desarrollo en el puerto 3000 (`strictPort`). Coincide con la Site URL por defecto de Supabase, así que el magic link funciona sin configurar nada más.

## Limitaciones conocidas

- Las mutaciones en cola **no** se persisten: si se recarga la página sin conexión, se pierden. Persistirlas exige registrar `mutationFn` por clave (`setMutationDefaults`); queda para la Fase 5, donde el modo offline de las apps nativas lo justifica.
