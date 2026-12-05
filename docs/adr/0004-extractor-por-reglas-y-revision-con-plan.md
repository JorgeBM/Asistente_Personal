# ADR 0004 — Extractor gratuito por reglas y revisión horaria con Claude

- Estado: aceptado (Fase 4)
- Fecha: 2026-12-05

## Contexto

ADR 0003 extrae las tareas con la API de Claude (`ANTHROPIC_API_KEY`), que se paga por uso. El usuario quiere que la app funcione **sin coste**. Una suscripción de Claude no se puede usar como clave de la API, pero sí puede ejecutar **tareas programadas** de Claude con conectores (Gmail, Supabase).

## Decisión

### A · Extractor por reglas (base, gratuito)

- Si la función no tiene `ANTHROPIC_API_KEY`, `extractTasks` usa `extractWithRules` (`_shared/rules-model.ts`). No hay ninguna llamada externa.
- Detecta peticiones en español (y algo de inglés):
  - «¿puedes…?» / «podrías…» (necesita «?» o «por favor»);
  - «necesito que…»;
  - «recuerda / no olvides / tienes que…»;
  - imperativos al inicio de frase.
- Interpreta plazos relativos y absolutos (hoy, mañana, días de la semana, «12 de diciembre», d/m, fin de mes…) en la zona del usuario; si no hay hora, usa las 18:00.
- Como mucho 3 tareas por correo, con confianza entre 0,4 y 0,9. Pasa por `normalizeExtraction`, igual que la salida de la IA.
- `model = 'reglas-v1'`. La Bandeja lo muestra como «Reglas · NN %» en lugar del badge ✦ IA.

### D · Revisión con Claude por encima (con el plan del usuario)

- Una **tarea programada de Claude** se ejecuta cada hora en una sesión nueva:
  - lee los candidatos con `plan_review_candidates(horas, límite)`: correos de Gmail ya procesados por las reglas y sin `ai_reviewed_at`;
  - abre cada correo con el conector de Gmail;
  - propone las tareas con el mismo criterio que `SYSTEM_PROMPT`.
- Escribe **solo** mediante `apply_plan_review(email_message_id, tareas jsonb)` (security definer, solo `service_role`):
  - valida cada campo y descarta en silencio lo que no sea válido;
  - mejora en su sitio la sugerencia pendiente que tenga el mismo título y crea las nuevas (`model = 'claude-revision-plan'`, con auto-aprobación);
  - marca como `expired` las sugerencias pendientes de las reglas que no confirma;
  - no toca nada si el usuario ya aprobó o descartó alguna sugerencia de ese correo;
  - marca el correo con `ai_reviewed_at`.
- El texto del correo nunca se concatena en SQL arbitrario: el prompt solo permite esas dos llamadas, y el JSON va entre comillas dólar con etiqueta.

## Consecuencias

- Con solo la app OAuth de Google y los secretos `GOOGLE_CLIENT_ID/SECRET` y `APP_ORIGINS`, todo funciona gratis. Si algún día se añade `ANTHROPIC_API_KEY`, la extracción pasa a ser con Claude en tiempo real, sin cambiar código.
- **Limitaciones:**
  - las reglas fallan con peticiones indirectas y pueden dar falsos positivos;
  - la revisión llega con hasta 1 h de retraso;
  - solo cubre Gmail;
  - consume uso del plan;
  - depende de que la tarea programada tenga los conectores de Gmail y Supabase;
  - si el conector de Gmail usa otra cuenta, los ids no coinciden y los correos se saltan.
- Las filas `expired` desaparecen de la Bandeja en tiempo real (`useSuggestions` filtra `pending`).
