import type { CategoryColor } from '@/lib/supabase/types'

/**
 * Clases estáticas por color de categoría (Tailwind necesita literales completos).
 * Fondo del bloque = color al 14 % (CLAUDE.md §5.2).
 */
export const categoryClasses: Record<CategoryColor, { dot: string; bar: string; bg: string; text: string }> =
  {
    slate: { dot: 'bg-cat-slate', bar: 'border-l-cat-slate', bg: 'bg-cat-slate/14', text: 'text-cat-slate' },
    blue: { dot: 'bg-cat-blue', bar: 'border-l-cat-blue', bg: 'bg-cat-blue/14', text: 'text-cat-blue' },
    violet: {
      dot: 'bg-cat-violet',
      bar: 'border-l-cat-violet',
      bg: 'bg-cat-violet/14',
      text: 'text-cat-violet',
    },
    pink: { dot: 'bg-cat-pink', bar: 'border-l-cat-pink', bg: 'bg-cat-pink/14', text: 'text-cat-pink' },
    red: { dot: 'bg-cat-red', bar: 'border-l-cat-red', bg: 'bg-cat-red/14', text: 'text-cat-red' },
    amber: { dot: 'bg-cat-amber', bar: 'border-l-cat-amber', bg: 'bg-cat-amber/14', text: 'text-cat-amber' },
    green: { dot: 'bg-cat-green', bar: 'border-l-cat-green', bg: 'bg-cat-green/14', text: 'text-cat-green' },
    teal: { dot: 'bg-cat-teal', bar: 'border-l-cat-teal', bg: 'bg-cat-teal/14', text: 'text-cat-teal' },
  }

export const loadClasses = ['bg-load-0', 'bg-load-1', 'bg-load-2', 'bg-load-3', 'bg-load-4'] as const
export const loadLabels = ['Libre', 'Ligero', 'Medio', 'Alto', 'Sobrecarga'] as const
