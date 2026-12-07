# Checklist de lanzamiento

Antes de dar una versión por buena:

- [ ] `pnpm typecheck && pnpm lint && pnpm test` en verde (CI «Comprobaciones»).
- [ ] CI «Generar apps» en verde: `Tempo.apk` y `Tempo-Instalador.exe` publicados en la release `descargas`.
- [ ] Android 10+: instalar APK, iniciar sesión, conectar Gmail, recibir sugerencia, aprobarla.
- [ ] Android: permiso de notificaciones concedido y aviso recibido con la app cerrada.
- [ ] Android: Compartir un texto desde otra app crea una tarea; el widget abre la creación rápida; «atrás» cierra paneles.
- [ ] Windows 10/11: instalar, iniciar sesión, cerrar a la bandeja, `Ctrl+Alt+T` abre la captura rápida.
- [ ] Pantalla pequeña (360 dp): sin recortes ni solapes.
- [ ] Sincronización entre dos dispositivos (crear en uno, ver en otro).
- [ ] Política de privacidad vigente y sin datos personales.
