# 0014 · La Bandeja IA aprende por remitente

**Estado:** aceptado

## Decisión
- Un trigger `BEFORE INSERT` en `ai_suggestions` (`learn_from_sender`) ajusta cada sugerencia nueva según el historial del usuario con ese remitente (últimas 40 decisiones):
  - con ≥ 3 decisiones, la confianza se desplaza hasta ±0,15 según la tasa de aprobación (tope 0,95);
  - con ≥ 4 descartes y ninguna aprobación, la sugerencia nace **descartada**, con motivo y fecha, y se puede deshacer desde la bandeja.
- Vive en la base de datos y no en las Edge Functions: así sirve igual para el extractor por reglas, para la revisión horaria de Claude y para cualquier otro origen, y no obliga a redesplegar funciones.
- Coste cero: son estadísticas simples, sin LLM.

## Verificación
`supabase/tests/sender-learning.test.sql` (pgTAP) y una ejecución real con reversión sobre el proyecto.

## Límites
El criterio es el remitente exacto (`from_address`). Si el usuario cambia de opinión, basta con aprobar una sugerencia de ese remitente para que deje de silenciarse.
