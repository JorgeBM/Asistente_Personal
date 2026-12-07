# 0013 · Tareas repetidas

**Estado:** aceptado

## Decisión
- Se crean en lenguaje natural («corregir exámenes cada lunes y jueves», «todos los días», «cada mes», «de lunes a viernes»). El parser devuelve una RRULE sencilla (`FREQ=DAILY|WEEKLY[;BYDAY]|MONTHLY`).
- Una serie es una **plantilla** (tarea con `recurrence_rule`, sin día) y cada **ocurrencia** una tarea normal con `recurrence_template_id` + `occurrence_date` (modelo ya previsto en el esquema, sin migración).
- `useRecurrenceGenerator` crea las ocurrencias de los próximos 14 días; el índice único del servidor impide duplicados. Una ocurrencia borrada a mano no se reintenta en la sesión.
- `useTasks` oculta las plantillas; Ajustes → «Tareas repetidas» las lista y permite detener la serie (borra también sus ocurrencias futuras sin completar, con Deshacer).
- Sin dependencias nuevas (no se usa una librería RRULE: solo se necesitan tres frecuencias).

## Límites
Sin intervalos («cada 2 semanas») ni fin de serie. Si la app no se abre en más de 14 días, las ocurrencias de ese hueco se generan al volver a abrirla.
