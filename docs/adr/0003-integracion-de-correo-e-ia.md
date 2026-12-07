# ADR 0003 — Integración de correo (Gmail / Outlook) e IA

- Estado: aceptado (Fase 4)
- Fecha: 2026-12-05

## Contexto

La Fase 4 convierte correos reales en sugerencias de tareas. Restricciones de CLAUDE.md §4.2–4.3:

- los tokens OAuth nunca llegan al cliente;
- el cuerpo del correo no se persiste;
- toda llamada al LLM ocurre en Edge Functions;
- la salida de la IA se valida con Zod.

## Decisión

### Flujo OAuth

- **`oauth-start`** (con JWT): genera un `state` aleatorio de 32 bytes y lo guarda en `oauth_states` (RLS sin políticas, TTL de 15 min). El origen de vuelta tiene que estar en `APP_ORIGINS`.
- **`oauth-callback`** (sin JWT):
  - consume el `state` una sola vez e intercambia el código;
  - guarda el _refresh token_ en **Vault** mediante `set_account_refresh_token`, que solo puede ejecutar `service_role`;
  - lanza la primera sincronización en segundo plano y vuelve a la app con `?mail_connected=` o `?mail_error=`.
- **`account-disconnect`**: revoca el token en Google (Microsoft no ofrece endpoint de revocación) y borra la cuenta, sus correos, sus sugerencias pendientes y el secreto de Vault.

### Sincronización

- Incremental en los dos proveedores:
  - Gmail con `historyId`; si caduca (404), sincronización inicial de 2 días;
  - Graph con `deltaLink`; si caduca (410), lo mismo.
- **pg_cron** dispara `mail-sync` cada minuto mediante **pg_net**. El criterio de salida exige una sugerencia en menos de 2 minutos.
  - Un secreto compartido autentica al cron. Se genera en la migración y vive en **Vault**: nadie tiene que copiarlo y no está en el repositorio. Las funciones lo leen con la RPC `get_cron_secret` (solo `service_role`) y lo comparan en tiempo constante.
  - **Excepción documentada a §4.2** («secretos solo en variables de entorno»): este secreto es interno al proyecto y Vault es la única forma de que lo lean tanto Postgres como las funciones.
- **Reserva por cuenta** (`claim_accounts_for_sync`, con `FOR UPDATE SKIP LOCKED` y una reserva de 3 min):
  - cron, botón y reanálisis nunca procesan la misma cuenta a la vez, así que no hay llamadas duplicadas a la IA;
  - límite de tasa: como mucho una sincronización cada 20 s por cuenta.
- Solo se guardan metadatos en `email_messages`: remitente, asunto, _snippet_ de ≤ 300 caracteres y enlace.
  - El cuerpo (≤ 6000 caracteres, sin historial citado) existe solo en memoria mientras se analiza.
  - Para reanalizar un correo pendiente se vuelve a descargar del proveedor.
- El cursor avanza antes de llamar a la IA. Si la IA falla, los correos quedan guardados con `processed_at` nulo y se reintentan en la siguiente pasada.

### IA

- Nueva dependencia **`@anthropic-ai/sdk`**, solo en el servidor: se importa con `npm:` en Deno y no forma parte del bundle del cliente ni de `package.json`.
- Modelo por defecto: `claude-opus-5-5`, configurable con `AI_MODEL`. El esfuerzo se configura con `AI_EFFORT` (por defecto `medium`).
- La salida es estructurada (`output_config.format` con JSON Schema derivado del esquema Zod). Después, `normalizeExtraction`:
  - acota y redondea los valores;
  - descarta las sugerencias con confianza < 0.35;
  - deduplica por título;
  - devuelve como mucho 5 tareas por correo.
- Defensa frente a _prompt injection_:
  - el correo va entre etiquetas `<correo>` que el propio texto no puede cerrar;
  - el _system prompt_ indica tratar el correo como datos;
  - la salida solo puede producir filas de `ai_suggestions` validadas: nada se ejecuta.
- Un rechazo del modelo o una respuesta truncada (`max_tokens`) no generan sugerencias.
- Después de insertar cada sugerencia se evalúan las reglas de auto-aprobación (`apply_auto_approve_rules`).

### Cliente

- `features/accounts`: API mock/remota, hooks y lógica pura con tests. Ajustes muestra la sección de cuentas de correo y la Bandeja tiene un botón para sincronizar.
- Las sugerencias llegan por Realtime, como en la Fase 3.

## Alternativas descartadas

- **Push de Gmail (Pub/Sub) y suscripciones de Graph:** son más inmediatas, pero exigen un endpoint público verificado y renovar suscripciones. Se puede revisar en el futuro; el _polling_ cada minuto cumple el objetivo.
- **Guardar el cuerpo cifrado para reanalizar:** contradice §4.2.

## Limitaciones conocidas

- No hay _fallback_ de modelo: si el modelo configurado no está disponible, la llamada falla y el correo se reintenta en la siguiente pasada.
- Microsoft no permite revocar el token desde el servidor. Al desconectar se borra el token y se indica cómo retirar el acceso desde la cuenta Microsoft.
- El feedback de los descartes (`dismiss_reason`) se guarda, pero todavía no se usa para ajustar el prompt.
