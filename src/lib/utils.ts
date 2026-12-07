import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** URL de la app (origen + base de Vite); p. ej. https://x.github.io/asistente_personal/. */
export const appUrl = () => new URL(import.meta.env.BASE_URL, window.location.origin).href

/** Une clases condicionalmente y resuelve conflictos de Tailwind. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** URL pública de la versión web (GitHub Pages): destino de vuelta de OAuth en las apps nativas. */
export const PUBLIC_WEB_URL: string =
  import.meta.env.VITE_PUBLIC_WEB_URL ?? 'https://jorgebm.github.io/Asistente_Personal/'
