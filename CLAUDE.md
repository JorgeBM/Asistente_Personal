# CLAUDE.md — Asistente Personal Inteligente

> Fuente de verdad para cualquier agente o persona que trabaje en este repositorio.
> Léelo **antes** de escribir código. Si una decisión contradice este documento, actualiza primero el documento (con justificación) y después el código.

---

## 1. Visión del producto

App de productividad personal premium (referencias: **Linear, Sunsama, Notion Calendar**) para **Windows** (Tauri v2) y **Android** (Capacitor), con **sincronización en tiempo real** vía Supabase.

Módulos principales:

| Módulo | Qué hace |
|---|---|
| **Plan mensual** | Objetivos del mes, hitos y mapa de carga por día (heatmap). |
| **Bandeja de IA** | Tareas extraídas de Gmail/Outlook por IA. Aprobar / descartar con 1 clic. |
| **Calendario** | Vistas Día / Semana / Mes. Bloques de tiempo. |
| **Hoy (To-Do diario)** | Lista diaria con drag & drop hacia franjas del calendario. |
| **Barra rápida (Ctrl+K)** | Paleta de comandos: crear, buscar, navegar, cambiar tema. |

Principio rector: **velocidad percibida > todo**. Cada acción debe sentirse instantánea (UI optimista, sin spinners bloqueantes).

---

## 2. Stack técnico (no negociable sin ADR)

| Capa | Tecnología |
|---|---|
| UI | React 18+ · TypeScript (strict) · Vite |
| Estilos | Tailwind CSS v4 (tokens en CSS con `@theme`, sin `tailwind.config`) · shadcn/ui (Radix) · `class-variance-authority` · `tailwind-merge` |
| Animación | Framer Motion |
| Iconos | Lucide React (único set permitido) |
| Drag & drop | @dnd-kit (`core`, `sortable`, `modifiers`) |
| Estado servidor | TanStack Query (caché + mutaciones optimistas) |
| Estado UI local | Zustand (paneles, tema, selección, modales) |
| Fechas | `date-fns` + `date-fns-tz` (nunca `moment`) |
| Validación | Zod (formularios, payloads de Edge Functions, respuestas de IA) |
| Backend | Supabase: Auth, PostgreSQL, Realtime, Edge Functions (Deno), Vault |
| Desktop | Tauri v2 (Windows) |
| Móvil | Capacitor (Android) |
| Tests | Vitest + Testing Library · Playwright (E2E web) · pgTAP (RLS) |
| Calidad | ESLint (flat config) · Prettier · `tsc --noEmit` en CI · TypeScript 6.x (typescript-eslint aún no soporta TS 7) |
| Gestor | pnpm |
| Orden manual | `fractional-indexing` |

Las decisiones de arquitectura relevantes se registran en `docs/adr/NNNN-titulo.md`.

---

## 3. Estructura de carpetas

Un **único código web** compartido; las plataformas son envoltorios finos.

```
/
├── CLAUDE.md
├── ROADMAP.md
├── docs/
│   └── adr/                      # Architecture Decision Records
├── src/
│   ├── app/                      # Bootstrap: providers, router, layouts raíz
│   │   ├── providers/            # QueryClient, Theme, Supabase, Hotkeys
│   │   ├── dnd/                  # DndContext global (lista ↔ calendario)
│   │   └── layouts/
│   │       ├── DesktopShell.tsx  # 3 columnas colapsables
│   │       └── MobileShell.tsx   # Bottom navigation
│   ├── features/                 # Vertical slices (UNA carpeta por dominio)
│   │   ├── planning/             # Objetivos mensuales, hitos, heatmap de carga
│   │   ├── ai-inbox/             # Bandeja de IA
│   │   ├── calendar/             # Vistas Día/Semana/Mes, bloques
│   │   ├── today/                # To-Do diario
│   │   ├── tasks/                # Modelo y operaciones de tareas compartidas
│   │   ├── command-bar/          # Ctrl+K
│   │   ├── accounts/             # Conexión Gmail/Outlook
│   │   ├── auth/                 # Inicio de sesión (magic link, contraseña, OAuth)
│   │   └── settings/
│   │       └── <feature>/
│   │           ├── components/   # UI exclusiva del feature
│   │           ├── hooks/        # useXxx (queries, mutaciones, realtime)
│   │           ├── api/          # Llamadas a Supabase del feature
│   │           ├── model/        # Tipos, esquemas Zod, lógica pura
│   │           └── index.ts      # API pública del feature (único import externo)
│   ├── components/
│   │   ├── ui/                   # shadcn/ui generados (no editar lógica, sí estilos)
│   │   └── common/               # Componentes compartidos propios (EmptyState, Kbd…)
│   ├── lib/
│   │   ├── supabase/             # Cliente, sesión, canal Realtime, tipos de dominio y generados
│   │   ├── query/                # QueryClient, mutaciones optimistas, sync Realtime
│   │   ├── ui/                   # Store de UI (Zustand), colores de categoría
│   │   ├── load/                 # Cálculo de carga diaria (espejo de la vista SQL)
│   │   ├── reminders/            # Lista de avisos (eventos, tareas, resumen diario) — lógica pura
│   │   ├── ordering/             # Fractional indexing
│   │   ├── time/                 # Snap 15 min, formato de horas y fechas
│   │   ├── platform/             # Abstracción Tauri / Capacitor / Web
│   │   ├── dnd/                  # Sensores y utilidades @dnd-kit
│   │   ├── motion/               # Presets de Framer Motion
│   │   └── utils.ts              # cn(), helpers puros
│   ├── mocks/                    # Datos simulados (Fase 2) — eliminables
│   ├── styles/
│   │   └── globals.css           # Tokens CSS (variables) del sistema de diseño
│   └── main.tsx
├── supabase/
│   ├── schema.sql                # Borrador de referencia
│   ├── migrations/               # Migraciones versionadas (fuente real a partir de Fase 3)
│   ├── functions/                # Edge Functions (Deno)
│   │   ├── _shared/
│   │   ├── oauth-start/
│   │   ├── oauth-callback/
│   │   ├── mail-sync/
│   │   ├── ai-extract-tasks/
│   │   ├── account-disconnect/
│   │   └── tests/                # Vitest de la lógica pura de _shared/
│   ├── tests/                    # pgTAP (RLS)
│   └── seed.sql
├── src-tauri/                    # Proyecto Tauri v2 (Windows)
├── android/                      # Proyecto Capacitor (generado)
├── capacitor.config.ts
└── vite.config.ts
```

### Reglas de dependencias

1. `features/A` **no** importa de `features/B/**` internos; solo de `features/B/index.ts`.
2. `components/` y `lib/` **nunca** importan de `features/`.
3. Ningún componente llama a `supabase` directamente: siempre vía `features/*/api` + hooks de TanStack Query.
4. Ningún código fuera de `lib/platform/` usa APIs de Tauri o Capacitor. El resto consume `platform.*` (notificaciones, atajos globales, almacenamiento seguro, deep links).
5. Alias de import: `@/` → `src/`.
6. Navegación: la vista activa vive en el store de UI (`lib/ui/store.ts`), sin router. Si en Fase 5 hacen falta deep links, se añade un router mínimo que sincronice con ese store.

---

## 4. Reglas de arquitectura

### 4.1 Datos y sincronización
- **Supabase es la fuente de verdad.** El cliente mantiene una caché (TanStack Query) que se actualiza con:
  1. **Mutaciones optimistas** (la UI cambia antes de la respuesta; rollback en error con toast).
  2. **Supabase Realtime** (`postgres_changes`) que parchea la caché; nunca refetch masivo por evento.
- Resolución de conflictos: **last-write-wins por fila** usando `updated_at` del servidor; el cliente ignora eventos con `updated_at` anterior al que ya tiene.
- Solo el servidor fija `updated_at` (trigger). Las filas creadas de forma optimista llevan `NOT_SYNCED` (`''`) y los parches optimistas no tocan `updated_at`.
- Capa `api/` de cada feature: `x.mock.ts` (demo), `x.remote.ts` (Supabase) y `x.ts` (selector según `backend`). Ver ADR 0001.
- **Borrado lógico** (`deleted_at`) en entidades sincronizadas para propagar eliminaciones entre dispositivos.
- Ordenación manual con **fractional indexing** (`sort_key text`) para evitar reescribir listas enteras al hacer drag & drop.
- Todas las fechas en BD en `timestamptz` (UTC). Conversión a zona del usuario solo en la UI (`profiles.timezone`).
- IDs: `uuid` generados en el **cliente** (`crypto.randomUUID()`) para permitir creación optimista/offline.

### 4.2 Seguridad
- **RLS activado en todas las tablas**. Política base: `user_id = auth.uid()`.
- Tokens OAuth de Gmail/Outlook **jamás** llegan al cliente: se guardan cifrados en **Supabase Vault** y solo los leen Edge Functions con `service_role`.
- El cuerpo completo de los correos **no se persiste**; solo metadatos mínimos + extracto usado por la IA.
- Las respuestas de la IA se validan con Zod antes de insertarse; nunca se ejecuta contenido derivado de correos.
- Secretos solo en variables de entorno de Edge Functions; nada sensible en `VITE_*`. Excepción: el secreto interno del cron (`mail_sync_cron_secret`) se genera y vive en Vault (ADR 0003).
- Sincronización de correo: cada cuenta se reserva con `claim_accounts_for_sync` (sin procesamiento concurrente, ≤ 1 vez / 20 s).

### 4.3 IA
- Toda llamada a LLM ocurre en **Edge Functions**, nunca en el cliente.
- Salida estructurada (JSON con esquema), con `confidence` (0–1) y `source_excerpt` para que el usuario entienda el porqué.
- La IA **propone**, el usuario **decide**: nada entra en `tasks` sin aprobación explícita (salvo regla de auto-aprobación configurada por el usuario en el futuro).
- Modelo por defecto: el modelo Claude más reciente y capaz disponible; configurable por variable de entorno.
- Sin `ANTHROPIC_API_KEY` la extracción usa **reglas** (`reglas-v1`, gratuito) y una tarea programada de Claude las revisa cada hora solo vía `plan_review_candidates` / `apply_plan_review` (ADR 0004).

### 4.4 Plataformas
- Detección de plataforma en `lib/platform` → `'windows' | 'android' | 'web'`.
- **Desktop (≥ 1024 px o Tauri)** → `DesktopShell`. **Móvil (< 768 px o Capacitor)** → `MobileShell`. Entre medias: desktop con columnas colapsadas.
- Offline: lectura de caché persistida + cola persistente de cambios de tareas y bloques (`lib/supabase/outbox.ts`, ADR 0012).

### 4.5 Código
- TypeScript `strict: true`, sin `any` (usar `unknown` + Zod).
- Componentes funcionales, nombrados en `PascalCase`; hooks `useCamelCase`; archivos de componentes `PascalCase.tsx`, resto `kebab-case.ts`.
- Un componente por archivo; máximo ~200 líneas: si crece, extraer.
- Lógica de negocio pura en `model/` con tests unitarios.
- Tipos de BD generados con `supabase gen types typescript` → `src/lib/supabase/database.types.ts` (no editar a mano).
- Commits: Conventional Commits (`feat:`, `fix:`, `chore:`…).

---

## 5. Sistema de diseño

### 5.1 Principios
1. **Calma y foco:** densidad de información alta pero sin ruido. Un solo acento de color por pantalla.
2. **Contraste limpio:** texto principal ≥ 7:1, secundario ≥ 4.5:1 (WCAG AA mínimo, AAA en texto principal).
3. **Jerarquía por peso y tono, no por color.** El color se reserva para estado y acción.
4. **Nunca negro puro (`#000`) ni blanco puro (`#FFF`) como fondo de app.**
5. **Movimiento con propósito:** cada animación comunica causa → efecto.

### 5.2 Colores (tokens semánticos)

Se definen como variables CSS HSL en `src/styles/globals.css` (convención shadcn/ui). Los componentes **solo** usan tokens semánticos (`bg-surface`, `text-muted-foreground`…), nunca hex ni clases de paleta cruda (`bg-zinc-800`).

#### Modo oscuro — "Pizarra" (por defecto)

| Token | Hex | Uso |
|---|---|---|
| `--background` | `#14161A` | Fondo de la app (carbón azulado) |
| `--surface` | `#1A1D22` | Columnas, paneles |
| `--surface-raised` | `#21252B` | Tarjetas, popovers, menús |
| `--surface-overlay` | `#2A2F36` | Hover, elementos seleccionados |
| `--border` | `#2C3138` | Bordes sutiles (1 px) |
| `--border-strong` | `#3A4048` | Separadores, inputs en foco |
| `--foreground` | `#E8EAED` | Texto principal |
| `--muted-foreground` | `#9BA1A9` | Texto secundario, metadatos |
| `--subtle-foreground` | `#6B727C` | Placeholders, deshabilitado |
| `--primary` | `#7C8CFF` | Acento: acciones primarias, foco, selección |
| `--primary-foreground` | `#0F1115` | Texto sobre primario |
| `--ring` | `#7C8CFF` | Anillo de foco (2 px, offset 2 px) |

#### Modo claro (opcional)

| Token | Hex |
|---|---|
| `--background` | `#F7F7F8` |
| `--surface` | `#FFFFFF` *(permitido en superficies, no como fondo de app)* |
| `--surface-raised` | `#FFFFFF` + sombra `sm` |
| `--surface-overlay` | `#EEEFF2` |
| `--border` | `#E3E5E9` |
| `--border-strong` | `#CDD1D7` |
| `--foreground` | `#16181C` |
| `--muted-foreground` | `#5C636E` |
| `--subtle-foreground` | `#8A919B` |
| `--primary` | `#4F5BD5` |
| `--primary-foreground` | `#FFFFFF` |

#### Colores de estado (ambos modos, ajustados en luminosidad por tema)

| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| `--success` | `#4ADE9A` | `#16A36A` | Aprobado, completado |
| `--warning` | `#F5B54A` | `#C27C0E` | Carga alta, vence pronto |
| `--danger` | `#F27272` | `#D93C3C` | Descartar, sobrecarga, error |
| `--info` | `#5BB8F5` | `#1F7FC4` | Sugerencias IA, avisos |
| `--ai` | `#B48CFF` | `#7A4FE0` | Todo lo generado por IA (badge ✦) |

#### Escala de carga diaria (heatmap del plan mensual)

5 niveles, calculados como `minutos planificados / capacidad diaria del usuario`:

| Nivel | Rango | Oscuro | Claro |
|---|---|---|---|
| 0 · Libre | 0 % | `--surface` | `--surface` |
| 1 · Ligero | 1–40 % | `#1E3A34` | `#DDF5EA` |
| 2 · Medio | 41–75 % | `#2B5A4A` | `#B4E8CF` |
| 3 · Alto | 76–100 % | `#6B5520` | `#F8DFA6` |
| 4 · Sobrecarga | > 100 % | `#6E2C2C` | `#F6C1C1` |

Siempre acompañado de un indicador no cromático (barra de relleno o número) por accesibilidad.

#### Colores de categoría (proyectos/etiquetas)
8 tonos predefinidos, desaturados para fondo oscuro: `slate, blue, violet, pink, red, amber, green, teal`. Se muestran como punto de 8 px o barra lateral de 3 px en bloques de calendario; fondo del bloque = color al 14 % de opacidad.

### 5.3 Tipografía

| Rol | Fuente |
|---|---|
| UI | **Inter Variable** (con `font-feature-settings: "cv11", "ss01", "tnum"` en cifras) |
| Monoespaciada | **JetBrains Mono** (atajos, horas en rejilla opcional) |
| Fallback | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |

Escala (rem base 16 px; en Android se respeta el escalado de fuente del sistema):

| Token | Tamaño / interlineado | Peso | Uso |
|---|---|---|---|
| `text-display` | 28 / 34 | 600 | Título de mes, saludos |
| `text-title` | 20 / 28 | 600 | Cabecera de vista |
| `text-heading` | 15 / 22 | 600 | Secciones, títulos de tarjeta |
| `text-body` | 14 / 20 | 400 | Texto general (desktop) |
| `text-body-mobile` | 16 / 24 | 400 | Texto general (Android) |
| `text-small` | 13 / 18 | 450 | Metadatos, items de lista densa |
| `text-caption` | 12 / 16 | 500 | Etiquetas, horas, badges |
| `text-micro` | 11 / 14 | 500 | Contadores, `Kbd` (uppercase, tracking +2 %) |

Reglas: tracking `-0.01em` en ≥ 20 px; cifras siempre tabulares en horas y contadores; máximo 3 tamaños por pantalla.

### 5.4 Espaciado, radios y elevación

- **Rejilla base de 4 px.** Escala permitida: `0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Padding de tarjeta: 12 px (desktop) / 16 px (móvil). Gap entre items de lista: 2 px (densa) u 8 px (cómoda).
- Altura de filas: 32 px (desktop) · 48 px (móvil, área táctil mínima).
- Radios: `sm 4px` (badges), `md 6px` (inputs, botones), `lg 8px` (tarjetas, bloques), `xl 12px` (modales, sheets), `full` (avatares, chips).
- Elevación: en modo oscuro se expresa con **tono de superficie** (`surface → raised → overlay`) + borde de 1 px; sombras solo en popovers/modales (`0 8px 24px rgb(0 0 0 / 0.35)`). En modo claro, sombras suaves `sm/md`.

### 5.5 Layout

**Windows / Desktop — 3 columnas colapsables**

```
┌──────────┬────────────────────────────┬──────────────┐
│ Sidebar  │  Vista principal           │ Panel        │
│ 240 px   │  (Calendario / Plan / Hoy) │ contextual   │
│ ↔ 56 px  │  flexible, min 480 px      │ 320–400 px   │
│ (iconos) │                            │ (Hoy / IA /  │
│          │                            │  detalle)    │
└──────────┴────────────────────────────┴──────────────┘
```
- Colapsar: `Ctrl+[` (sidebar), `Ctrl+]` (panel derecho), `Ctrl+\` (modo foco: oculta ambos).
- Columnas redimensionables con tirador; ancho persistido por usuario.
- Barra de título personalizada en Tauri (sin decoración nativa, controles de ventana propios).

**Android — una mano**
- **Bottom navigation** de 4 destinos: *Hoy · Calendario · Plan · Bandeja IA* (badge con contador). Ajustes dentro del avatar.
- **FAB** "+" de creación rápida en la zona del pulgar (abajo a la derecha, sobre la barra).
- Acciones primarias siempre en el **tercio inferior**; cabeceras solo informativas.
- Detalles y formularios en **bottom sheets** (con snap 50 % / 90 %), no en pantallas nuevas.
- Respetar `safe-area-inset-*` y la navegación por gestos del sistema.

### 5.6 Interacción y UX

**Teclado (desktop)**
| Atajo | Acción |
|---|---|
| `Ctrl+K` | Barra rápida (comandos, búsqueda, creación en lenguaje natural) |
| `C` | Crear tarea |
| `T` / `W` / `M` | Vista Día (Today) / Semana / Mes |
| `←` `→` | Periodo anterior / siguiente |
| `.` | Ir a hoy |
| `A` / `D` | Aprobar / Descartar sugerencia en Bandeja IA |
| `J` / `K` | Siguiente / anterior elemento |
| `Ctrl+Z` | Deshacer última acción |
| `?` | Hoja de atajos |

**Gestos (Android)**
| Gesto | Acción |
|---|---|
| Swipe → en sugerencia IA | Aprobar (verde) |
| Swipe ← en sugerencia IA | Descartar (rojo) |
| Swipe → en tarea | Completar |
| Swipe ← en tarea | Programar / mover a mañana |
| Long-press (300 ms) | Activar arrastre al calendario (con vibración háptica) |
| Pull-to-refresh | Forzar sincronización de correo |
| Swipe horizontal en calendario | Cambiar de día/semana |

**Drag & drop (@dnd-kit)**
- Sensores: `PointerSensor` (distancia de activación 4 px), `TouchSensor` (delay 250 ms, tolerancia 5 px), `KeyboardSensor` (accesible).
- Al arrastrar a la rejilla: **snap a 15 min**, sombra de "fantasma" con la hora resultante visible, duración por defecto = `estimate_minutes` o 30 min.
- Redimensionar bloques desde el borde inferior (snap 15 min).
- Anuncios de accesibilidad (`announcements`) en español.

**Micro-interacciones (Framer Motion)**
| Tipo | Duración | Curva |
|---|---|---|
| Hover / press | 120 ms | `easeOut` |
| Aparición de popover/menú | 160 ms | `[0.16, 1, 0.3, 1]` (out-expo) |
| Cambio de vista / panel | 220 ms | spring `{ stiffness: 400, damping: 34 }` |
| Bottom sheet | spring `{ stiffness: 300, damping: 30 }` |
| Completar tarea | check animado 200 ms + tachado + colapso 180 ms |
| Aprobar en Bandeja IA | tarjeta se desliza hacia el icono "Hoy" (layout animation) |

- Escala en press: `0.98`. Nunca más de 250 ms en transiciones de UI frecuente.
- Respetar `prefers-reduced-motion`: sustituir desplazamientos por fundidos de 100 ms.

**Feedback y estados**
- Toda acción destructiva o de IA ofrece **Deshacer** en un toast (5 s) en vez de confirmación modal.
- Estados vacíos con ilustración lineal mínima + una acción sugerida.
- Skeletons (no spinners) en cargas > 300 ms. Indicador de sincronización discreto en la barra lateral (● sincronizado / ◐ pendiente / ○ sin conexión).
- Todo elemento generado por IA lleva badge `✦ IA` en color `--ai` y muestra el extracto de origen al expandir.

**Accesibilidad**
- Foco siempre visible (`ring` 2 px). Navegación completa por teclado.
- Áreas táctiles ≥ 44×44 px (48 dp en Android).
- Nunca usar solo color para transmitir estado.
- Idioma de la UI: **español** (preparado para i18n con claves en `src/locales/es.json`).

---

## 6. Flujo de trabajo para agentes

1. Trabajar **por fases** según `ROADMAP.md`; no adelantar funcionalidades de fases futuras.
2. Al terminar cada fase: resumen + **pedir aprobación** antes de continuar.
3. Antes de dar algo por terminado: `pnpm typecheck && pnpm lint && pnpm test`.
4. Cambios de esquema → nueva migración en `supabase/migrations/` + regenerar tipos + test RLS.
5. No añadir dependencias fuera del stack sin justificarlo en un ADR.
