# ADR 0006 — Apps nativas: APK de Android e instalador de Windows

- Estado: aceptado (adelanto de Fase 5, a petición del usuario)
- Fecha: 2026-12-06

## Contexto

El usuario quiere instalar la app en su móvil Android y en Windows sin montar ningún entorno de desarrollo. La web ya está publicada en GitHub Pages (ADR 0005).

## Decisión

- **Android:** Capacitor **8** (la CLI 9 exige Node ≥ 24; el proyecto usa Node 22). Plugins: `@capacitor/app` y `@capacitor/browser`.
- **Windows:** Tauri v2 con `tauri-plugin-opener`; instalador NSIS.
- **Compilación en GitHub Actions** (`.github/workflows/apps.yml`): en cada push a `main` / `fase-4` se generan `Asistente.apk` y `Asistente-Instalador.exe` y se suben a la release fija `descargas`.
- **OAuth en nativo:** Google no permite OAuth dentro de un WebView. `platform.openExternal` abre el navegador del sistema y el flujo vuelve a una página estática de la web (`/conectado/`) que pide regresar a la app. Al volver (`platform.onAppResume`) la app refresca las cuentas. Los enlaces de correo de Supabase Auth apuntan a la web pública (`PUBLIC_WEB_URL`).
- Todo el acceso a Capacitor/Tauri sigue dentro de `lib/platform`.

## Consecuencias y pendientes

- El APK es de **depuración** y se firma con una clave distinta en cada compilación: para actualizar hay que desinstalar la versión anterior (los datos viven en Supabase, no se pierde nada). Pendiente: clave de firma estable guardada como secreto del repositorio y build AAB.
- El instalador de Windows **no está firmado**: SmartScreen muestra un aviso la primera vez.
- Pendiente del resto de Fase 5: barra de título propia, bandeja del sistema, atajo global, notificaciones, hápticos, deep links `asistente://`, auto-actualización.
- El inicio de sesión por enlace mágico abre la web, no la app; en las apps se recomienda entrar con contraseña.
