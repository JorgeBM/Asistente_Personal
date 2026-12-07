# ADR 0008 — Dictado por voz de tareas

- Estado: aceptado (adelanto de Fase 5, a petición del usuario)
- Fecha: 2026-12-07

## Contexto

El usuario quiere describir una tarea hablando y que la app la cree. Debe seguir siendo **gratis** y sin enviar audio a servidores propios.

## Decisión

- **Reconocimiento:** el del propio dispositivo, sin claves ni coste.
  - Android (Capacitor): `@capacitor-community/speech-recognition@8` (nueva dependencia; compatible con Capacitor 8; añade el permiso `RECORD_AUDIO`).
  - Web y Windows (WebView2): Web Speech API cuando existe. Si no existe, el botón no se muestra.
- Todo el acceso está en `lib/platform/speech.ts` (regla 4 de CLAUDE.md §3). `components/common/MicButton.tsx` es el único componente de UI.
- **Interpretación** en `features/command-bar/model/parse.ts` (lógica pura, probada): día (hoy, mañana, lunes, «el 12 de diciembre», «dentro de tres días»), hora («a las diez y media», «a las 5 de la tarde», «17h»), duración («media hora», «quince minutos», «~15»), y muletillas («recuérdame que…», «añade una tarea para…»). Sin dependencias nuevas.
- Con hora, la tarea guarda `due_at`; sin hora, solo `planned_date`.
- **Flujo:** al terminar la frase, la tarea se crea al momento y aparece un aviso con «Deshacer» (CLAUDE.md §5.6). El mismo intérprete se usa al escribir en Ctrl+K, en «Añadir tarea» y en la hoja de creación de móvil.

## Consecuencias

- El audio lo procesa el servicio de voz del sistema (en Android, el de Google; en navegador, el del navegador). Tempo solo recibe el texto.
- El reconocimiento en Windows (WebView2) no está garantizado; alternativa: dictado de Windows (Windows + H).
- El intérprete es de reglas: frases muy libres pueden no entenderse del todo; el aviso muestra lo entendido y permite deshacer.
