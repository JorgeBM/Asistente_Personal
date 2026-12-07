# 0009 · Recordatorios y resumen diario

**Estado:** aceptado

## Contexto
Tempo debe avisar de eventos, tareas con hora y dar un resumen cada mañana, sin coste ni servidor de notificaciones push.

## Decisión
- La lista de avisos (`lib/reminders/reminders.ts`) es lógica pura: se recalcula entera con tareas, bloques y ajustes, para los próximos 3 días.
- **Android**: `@capacitor/local-notifications` programa las notificaciones en el sistema, así suenan con la app cerrada. Cada recálculo cancela y reprograma. Se abre el horizonte cada vez que la app se usa.
- **Windows / web**: temporizadores mientras la app está abierta y `tauri-plugin-notification` / Notification API para mostrarlos. La bandeja del sistema (ADR posterior) mantiene la app viva al cerrar la ventana.
- Los ajustes (activado, antelación, resumen y hora) son **por dispositivo** (store Zustand persistido), no se sincronizan: cada dispositivo decide si molesta.
- Sin push del servidor: cuesta cero y no requiere cuentas extra. Limitación: si no se abre la app en >3 días en Android, se acaban los avisos programados.

## Dependencias nuevas
`@capacitor/local-notifications@8` (fijado a 8 por Capacitor 8), `@tauri-apps/plugin-notification` + `tauri-plugin-notification`.

---

# Compartir hacia Tempo (Android)

Tempo aparece en el menú Compartir de Android para texto y enlaces. Un plugin nativo mínimo (`ShareTargetPlugin`, sin dependencias nuevas) guarda el texto del `ACTION_SEND`; la web lo recoge al arrancar y al volver a primer plano (`lib/platform/share-target.ts`) y crea una tarea para hoy con **Deshacer**. Primera línea → título; el resto o el enlace → notas.

---

# Widget de inicio (Android)

Widget 4×1 («Tempo · acceso rápido») con dos toques: abrir Tempo y «+ Nueva tarea», que abre la creación rápida. Reutiliza `ShareTargetPlugin` (campo `action`). Es de acceso rápido, no muestra datos: así no hay que sincronizar nada con el sistema y no puede enseñar información desactualizada.
