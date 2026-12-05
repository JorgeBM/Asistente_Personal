# ADR 0005 — Publicación de la app web en GitHub Pages

- Estado: aceptado (Fase 4)
- Fecha: 2026-12-05

## Contexto

El usuario necesita usar la app sin instalar Node ni compilarla en su equipo. Las apps nativas (Tauri, Capacitor) son de la Fase 5.

## Decisión

- Un workflow (`.github/workflows/pages.yml`) compila la app en cada push a `main` o `fase-4` y publica `dist/` en la rama `gh-pages`. GitHub Pages la sirve en `https://jorgebm.github.io/Asistente_Personal/`.
- Vite usa `base = VITE_BASE`, que es `/<repo>/` en el workflow y `/` en local.
- Las redirecciones de vuelta usan `appUrl()` (origen + base de Vite):
  - magic link y registro;
  - OAuth de inicio de sesión;
  - conexión de correo.
- `oauth-start` valida el origen contra `APP_ORIGINS` y guarda origen + ruta. Si `APP_ORIGINS` no está configurado, admite por defecto `http://localhost:3000` y `https://jorgebm.github.io`.
- La URL de Supabase y la clave publicable van en el workflow. Son públicas por diseño: los datos los protege la RLS.

## Consecuencias

- En Windows, la app se puede instalar desde Edge con «Instalar este sitio como aplicación». Es un sustituto provisional del instalador de la Fase 5.
- En Supabase Auth, la Site URL y las Redirect URLs deben incluir la URL de Pages. Si no, los enlaces de los correos de Auth vuelven a `localhost:3000`.
- Las herramientas de datos de demostración solo se muestran en el modo demo (`VITE_BACKEND=mock`). Las RPC `seed_demo_data` y `simulate_incoming_email` siguen existiendo porque las usan las pruebas pgTAP como datos de partida.
