# 0015 · Firma de las apps y auto-actualización (pendiente de claves)

**Estado:** propuesto — preparado, falta aportar las claves

## Android (APK con clave fija)
Hecho en el CI (`apps.yml`): si existen los secretos `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` y `ANDROID_KEY_ALIAS`, el APK se firma con esa clave y las actualizaciones se instalan encima de la versión anterior. Sin ellos se usa la clave de depuración (hay que desinstalar antes de instalar una versión nueva; los datos no se pierden porque viven en Supabase).

Falta crear la clave (`keytool`) y guardarla como secretos de Actions. La clave **no puede perderse**: si cambia, habrá que desinstalar otra vez.

## Windows
- **Auto-actualización** (`tauri-plugin-updater`): exige un par de claves de Tauri (la privada como secreto `TAURI_SIGNING_PRIVATE_KEY`) y publicar `latest.json` junto al instalador en la release `descargas`. Se activará cuando exista el secreto.
- **Instalador firmado (Authenticode):** evita el aviso de SmartScreen, pero requiere un certificado de pago (~100–400 €/año). **Decisión del usuario**; mientras tanto el instalador se ejecuta con «Más información → Ejecutar de todas formas».

## Por qué no está hecho
El entorno de desarrollo no puede crear secretos de GitHub Actions (el proxy bloquea esa ruta de la API), y el código de actualización no se debe activar sin su clave porque rompería la compilación.
