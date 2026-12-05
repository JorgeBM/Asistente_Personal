import type { Transition, Variants } from 'framer-motion'

/** Presets de movimiento (CLAUDE.md §5.6). Usar siempre estos, nunca valores sueltos. */
export const ease = {
  outExpo: [0.16, 1, 0.3, 1] as const,
}

export const transitions = {
  hover: { duration: 0.12, ease: 'easeOut' },
  popover: { duration: 0.16, ease: ease.outExpo },
  view: { type: 'spring', stiffness: 400, damping: 34 },
  sheet: { type: 'spring', stiffness: 300, damping: 30 },
  collapse: { duration: 0.18, ease: ease.outExpo },
} satisfies Record<string, Transition>

export const fadeSlide: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: transitions.popover },
  exit: { opacity: 0, y: -4, transition: { duration: 0.1 } },
}

/** Lista: entrada escalonada suave y salida colapsando altura. */
export const listItem: Variants = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto', transition: transitions.collapse },
  exit: { opacity: 0, height: 0, transition: transitions.collapse },
}
