# 0011 · Pulido nativo de Android y comprobaciones de CI

**Estado:** aceptado

## Decisión
- **Hápticos:** `@capacitor/haptics` (impacto ligero) en arrastre, gestos y micrófono; fuera de Android se mantiene `navigator.vibrate`.
- **Barra de estado:** `@capacitor/status-bar` sincronizada con el tema (`ThemeSync`).
- **Botón atrás:** cierra el panel abierto (Escape sobre el diálogo Radix), si no vuelve a Hoy, y desde Hoy minimiza la app (`BackButtonSync`).
- **CI:** workflow `Comprobaciones` (typecheck, lint, tests) en cada push y PR, además de las compilaciones de Windows/Android.

## Aplazado
- **Firma fija del APK:** el CI ya la admite (secretos `ANDROID_KEYSTORE_*`); falta crear los secretos.
- **Auto-actualización de Windows (updater) e instalador firmado:** requieren claves de firma y un servidor de versiones; se decidirá con el usuario.
- **Deep links (App Links / `asistente://`):** el retorno de OAuth ya funciona por la página `/conectado/` (ADR 0006); no son necesarios hasta publicar en tienda.
- **Telemetría de errores:** no se añade un servicio externo (coste y privacidad); se revisará si hace falta.
