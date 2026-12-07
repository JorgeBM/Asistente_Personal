# ROADMAP — Asistente Personal Inteligente

Cada fase termina con una **revisión y aprobación explícita** antes de empezar la siguiente.
Leyenda: ☐ pendiente · ◐ en curso · ☑ hecho

---

## Fase 1 — Arquitectura y fundamentos ☑

**Objetivo:** definir reglas, diseño y modelo de datos antes de escribir UI.

- ☑ `CLAUDE.md`: stack, estructura de carpetas, reglas de arquitectura, sistema de diseño y normas UX.
- ☑ `ROADMAP.md` (este documento).
- ☑ Borrador del esquema en `supabase/schema.sql` (tablas, índices, RLS, triggers, Realtime).
- ☑ Revisión y aprobación del usuario (recurrencia, subtareas, calendarios externos, retención y auto-aprobación incorporados al esquema).

**Criterio de salida:** documentos aprobados; dudas de modelo de datos resueltas.

---

## Fase 2 — Prototipo visual con datos simulados ☑

**Objetivo:** validar la experiencia completa sin backend.

1. **Scaffolding**
   - Vite + React + TS (strict) + pnpm, alias `@/`.
   - Tailwind + tokens CSS del sistema de diseño (oscuro por defecto / claro).
   - shadcn/ui inicial: Button, Input, Dialog, Sheet, Popover, Tooltip, DropdownMenu, Command, Toast (Sonner), Tabs, Badge, Skeleton.
   - ESLint + Prettier + Vitest configurados.
2. **Shells de layout**
   - `DesktopShell`: 3 columnas colapsables y redimensionables, atajos `Ctrl+[ ] \`.
   - `MobileShell`: bottom navigation (Hoy · Calendario · Plan · Bandeja IA) + FAB + bottom sheets.
3. **Datos simulados** (`src/mocks/`) con la misma forma que los tipos del esquema, servidos por una capa `api/` falsa detrás de TanStack Query (para que en Fase 3 solo cambie la implementación).
4. **Vistas**
   - Hoy: lista diaria, completar, reordenar (dnd-kit sortable).
   - Calendario: Día / Semana / Mes; drag & drop de tareas a franjas (snap 15 min), redimensionar bloques.
   - Plan mensual: objetivos, hitos, heatmap de carga por día.
   - Bandeja IA: tarjetas con extracto, confianza, aprobar/descartar (botón, teclado `A`/`D`, swipe en móvil), deshacer.
   - Barra rápida `Ctrl+K` (navegar, crear, cambiar tema).
5. **Pulido**: micro-interacciones Framer Motion, `prefers-reduced-motion`, estados vacíos, skeletons, accesibilidad de teclado.

**Criterio de salida:** prototipo navegable en navegador (desktop y emulación móvil); usuario aprueba look & feel.

---

## Fase 3 — Supabase + Realtime ☑

**Objetivo:** datos reales sincronizados entre dispositivos.

1. ☑ Proyecto Supabase remoto (`asistente-personal`, eu-west-3) con migraciones versionadas en `supabase/migrations/`.
2. ☑ Tests de RLS con pgTAP: 30 pruebas que pasan en local y en el proyecto remoto.
3. ☑ Auth: magic link, contraseña y Google/Microsoft activables con `VITE_AUTH_PROVIDERS`.
4. ☑ Tipos generados y capa real; el modo demo se conserva (ADR 0001).
5. ☑ Mutaciones optimistas con rollback; fractional indexing.
6. ☑ Realtime en 10 tablas con reconciliación por `updated_at`.
7. ☑ Caché persistida, mutaciones en pausa sin red e indicador de sincronización (ADR 0002).
8. ☑ Sincronización entre dos sesiones: mediana de 810 ms y máximo de 824 ms.

**Pendientes conocidos:**
- La UI muestra las horas en la zona del navegador, no en `profiles.timezone`.
- La cola offline no sobrevive a una recarga sin conexión (Fase 5).

**Criterio de salida:** CRUD completo con datos reales y sincronización verificada entre dos clientes.

---

## Fase 4 — OAuth Gmail / Outlook + IA ◐

**Objetivo:** convertir correos en sugerencias de tareas.

1. Apps OAuth en Google Cloud (Gmail API, scope `gmail.readonly`) y Microsoft Entra ID (Graph, `Mail.Read`, `offline_access`).
2. Edge Function `oauth-callback`: intercambio de código, almacenamiento de refresh tokens en **Supabase Vault**.
3. Edge Function `mail-sync`: sincronización incremental (Gmail `historyId`, Graph `deltaLink`); programada con `pg_cron` + disparo manual (pull-to-refresh).
4. Edge Function `ai-extract-tasks`: LLM con salida JSON validada (título, fecha límite, estimación, prioridad, confianza, extracto de origen); deduplicación por mensaje.
5. Bandeja IA conectada: aprobar → crea `task` (vinculada al correo); descartar → guarda feedback para mejorar el prompt.
6. Ajustes: conectar/desconectar cuentas, revocar tokens, filtros (remitentes/etiquetas ignorados).
7. Revisión de seguridad y privacidad (no se persiste el cuerpo del correo; límites de tasa; logs sin datos personales).

**Criterio de salida:** un correo real con una petición genera una sugerencia en la bandeja en < 2 min y se aprueba en 1 clic.


**Hecho (pendiente de credenciales para la prueba con correo real):**
- Calendarios de Google y Microsoft en solo lectura dentro de `mail-sync` (ADR 0007); hay que reconectar las cuentas para conceder el permiso.
- Edge Functions desplegadas: `oauth-start`, `oauth-callback`, `mail-sync`, `account-disconnect` (`ai-extract-tasks` escrita para reanálisis manual).
- Refresh tokens en Vault (RPC solo `service_role`); `pg_cron` cada minuto con secreto en Vault; purga diaria.
- Reserva por cuenta + límite de 20 s; cuerpo del correo solo en memoria; logs sin datos personales; defensa frente a prompt injection.
- Ajustes: conectar / reconectar / desconectar (revocación en Google), sincronizar ahora, remitentes ignorados. Botón de sincronizar en la Bandeja.
- Tests: pgTAP (funciones de servidor inaccesibles al cliente) y Vitest de la lógica pura de las Edge Functions. Ver ADR 0003.
- App web publicada en GitHub Pages (ADR 0005); herramientas de demo solo en modo demo.
- Modo gratuito (ADR 0004): extractor por reglas cuando no hay `ANTHROPIC_API_KEY` + tarea programada de Claude que revisa cada hora los correos de Gmail con el plan del usuario.

**Falta para cerrar la fase:** crear las apps OAuth y configurar los secretos (`GOOGLE_CLIENT_ID/SECRET`, opcionales `ANTHROPIC_API_KEY`, `MICROSOFT_CLIENT_ID/SECRET`, `APP_ORIGINS`), añadir los conectores Gmail y Supabase a la tarea programada, y verificar el criterio de salida con un correo real.
---

## Fase 5 — Compilación Windows y Android ◐

**Objetivo:** apps nativas instalables.

**Windows (Tauri v2)**
- Ventana sin decoración con barra de título propia; bandeja del sistema.
- Atajo global para abrir la barra rápida; notificaciones nativas de recordatorios.
- Deep link (`asistente://`) para el retorno de OAuth.
- Instalador MSI/NSIS firmado; auto-actualización (plugin updater).

**Android (Capacitor)**
- Proyecto Android, iconos adaptativos, splash, barra de estado acorde al tema.
- Hápticos en drag & drop y swipes; botón atrás del sistema integrado con sheets/navegación.
- Notificaciones locales/push; deep links para OAuth (App Links).
- Build AAB firmado; prueba en dispositivo real y en pantallas pequeñas (360 dp).

**Transversal**
- CI (GitHub Actions): lint, typecheck, tests, builds de Windows y Android.
- Telemetría de errores sin datos personales; checklist de lanzamiento.

**Criterio de salida:** instaladores funcionando en Windows 10/11 y Android 10+, sincronizados entre sí.

**Adelantado (ADR 0006):** proyectos Capacitor 8 y Tauri v2, iconos, OAuth por navegador del sistema y workflow `apps.yml` que publica `Asistente.apk` y `Asistente-Instalador.exe` en la release `descargas`. Sin firmar; el resto de la fase sigue pendiente.

**Hecho (ADR 0009, 0010, 0011):** barra de título propia, bandeja y atajo global `Ctrl+Alt+T` (Windows); recordatorios locales y resumen diario; compartir hacia Tempo y widget de inicio (Android); hápticos nativos, barra de estado según el tema y botón atrás; CI de comprobaciones; checklist de lanzamiento (`docs/checklist-lanzamiento.md`). Apps publicadas como `Tempo.apk` y `Tempo-Instalador.exe`.

**Pendiente:** firma fija del APK (secretos en GitHub), instalador firmado y auto-actualización de Windows, AAB para tienda, prueba en dispositivos reales (Windows 10/11, Android 10+, 360 dp).

---

## Fase 6 — Fiabilidad y automatización ◐

**Objetivo:** que Tempo funcione sin conexión y quite trabajo repetitivo.

**Hecho (ADR 0012, 0013, 0014):**
- Cola de cambios offline persistente para tareas y bloques (sobrevive a cerrar/recargar la app; se vuelca sola al volver la red).
- Tareas repetidas en lenguaje natural («cada lunes y jueves», «todos los días», «cada mes», «de lunes a viernes»), con gestión de series en Ajustes.
- La Bandeja IA aprende por remitente: sube la confianza de quien apruebas y silencia a quien siempre descartas (trigger en la base de datos, sin coste).

**Pendiente (ADR 0015):** clave de firma fija del APK (secretos de GitHub), auto-actualización de Windows y certificado de firma (de pago).

