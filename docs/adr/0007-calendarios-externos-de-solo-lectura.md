# ADR 0007 — Calendarios externos de Google y Microsoft (solo lectura)

- Estado: aceptado (Fase 4, a petición del usuario)
- Fecha: 2026-12-06

## Contexto

El usuario quiere ver en la app sus calendarios de Google y de Microsoft. El esquema ya preveía `calendar_sources` y `time_blocks.source = 'external'` (solo lectura por RLS). La conexión OAuth es la misma que la del correo.

## Decisión

- **Permisos añadidos** a la misma conexión: Google `calendar.readonly`, Microsoft `Calendars.Read`. Las cuentas ya conectadas deben reconectarse para concederlos; `email_accounts.scopes` guarda lo concedido (Google permite desmarcar el calendario) y si falta, el calendario se omite sin error.
- **Sincronización** dentro de `mail-sync` (`_shared/calendar-sync.ts`), tras el correo y como mucho cada 5 min por calendario. Un fallo de calendario no rompe el correo: queda como aviso en `last_error` de la cuenta.
- **Ventana** de 7 días atrás a 60 adelante; lectura completa de la ventana (sin `syncToken`/`deltaLink`, más simple y robusto). Se aplica solo el diff mínimo: nuevos, cambiados y borrado lógico de los que desaparecen. Las repeticiones llegan ya expandidas (`singleEvents` / `calendarView`).
- Calendarios de festivos, cumpleaños y tiempo se crean **desactivados**; el usuario activa/desactiva cada uno en Ajustes.
- Día completo: `ends_at` queda en el último minuto del último día (los proveedores dan el final exclusivo).
- Enlaces de videollamada: solo `http(s)`.
- Lógica pura y probada en `_shared/calendar-model.ts`; red en `calendar.ts`; base de datos en `calendar-sync.ts`.

## Consecuencias

- Los cambios en el calendario original tardan hasta ~5 min en verse.
- Solo lectura: no se crean eventos en Google/Outlook.
- Requiere activar **Google Calendar API** en Google Cloud y el permiso `Calendars.Read` en la app de Entra.
- Pendiente: avisar en la app si una cuenta no concedió calendario y ofrecer reconectar.
