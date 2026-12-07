# 0010 · Windows: barra de título propia, bandeja y atajo global

**Estado:** aceptado

## Decisión
- Ventana sin decoración nativa con barra propia (`TitleBar`, `data-tauri-drag-region`), como pide CLAUDE.md §5.5.
- Icono en la bandeja (menú: Abrir, Nueva tarea, Salir). **Cerrar la ventana la oculta**; solo «Salir» termina Tempo. Así los recordatorios (ADR 0009) siguen sonando.
- Atajo global `Ctrl+Alt+T`: muestra la ventana y abre la barra rápida (evento `quick-add`). Si el atajo está ocupado, Tempo funciona sin él.
- Todo el acceso a Tauri queda en `lib/platform/window.ts`.

## Dependencias nuevas
`@tauri-apps/api` (ya era transitiva), `tauri-plugin-global-shortcut`, feature `tray-icon` de Tauri.

## Verificación
El código Rust solo se compila en el CI de Windows (no hay librerías gráficas en el entorno de desarrollo Linux).
