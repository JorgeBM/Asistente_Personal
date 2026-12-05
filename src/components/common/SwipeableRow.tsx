import { useRef } from 'react'
import { motion, useMotionValue, useTransform, animate, useDragControls } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { hapticTick } from '@/lib/platform'
import { cn } from '@/lib/utils'

export interface SwipeAction {
  icon: LucideIcon
  label: string
  /** Clases de fondo y texto del carril revelado */
  className: string
  onTrigger: () => void
}

const THRESHOLD = 96

/**
 * Fila deslizable (Android): → acción derecha, ← acción izquierda.
 * Vibra al cruzar el umbral y confirma al soltar (CLAUDE.md §5.6).
 * Los elementos con `data-no-swipe` (p. ej. el asa de dnd-kit) no inician el gesto.
 */
export function SwipeableRow({
  right,
  left,
  enabled = true,
  children,
  className,
}: {
  right?: SwipeAction
  left?: SwipeAction
  enabled?: boolean
  children: React.ReactNode
  className?: string
}) {
  const x = useMotionValue(0)
  const controls = useDragControls()
  const crossed = useRef(false)
  const rightOpacity = useTransform(x, [0, THRESHOLD], [0, 1])
  const leftOpacity = useTransform(x, [-THRESHOLD, 0], [1, 0])
  const iconScaleR = useTransform(x, [THRESHOLD * 0.6, THRESHOLD], [0.7, 1])
  const iconScaleL = useTransform(x, [-THRESHOLD, -THRESHOLD * 0.6], [1, 0.7])

  if (!enabled) return <div className={className}>{children}</div>

  return (
    <div className={cn('relative overflow-hidden rounded-lg', className)}>
      {right && (
        <motion.div
          style={{ opacity: rightOpacity }}
          className={cn(
            'text-small absolute inset-0 flex items-center gap-2 pl-4 font-medium',
            right.className,
          )}
        >
          <motion.span style={{ scale: iconScaleR }}>
            <right.icon className="size-5" />
          </motion.span>
          {right.label}
        </motion.div>
      )}
      {left && (
        <motion.div
          style={{ opacity: leftOpacity }}
          className={cn(
            'text-small absolute inset-0 flex items-center justify-end gap-2 pr-4 font-medium',
            left.className,
          )}
        >
          {left.label}
          <motion.span style={{ scale: iconScaleL }}>
            <left.icon className="size-5" />
          </motion.span>
        </motion.div>
      )}
      <motion.div
        drag="x"
        dragListener={false}
        dragControls={controls}
        // El gesto empieza en cualquier punto salvo en zonas marcadas (asa de arrastre, botones)
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('[data-no-swipe]')) return
          controls.start(e)
        }}
        dragDirectionLock
        dragConstraints={{ left: left ? -THRESHOLD * 1.6 : 0, right: right ? THRESHOLD * 1.6 : 0 }}
        dragElastic={0.15}
        dragSnapToOrigin={false}
        style={{ x, touchAction: 'pan-y' }}
        className="bg-background relative"
        onDrag={(_, info) => {
          const over = Math.abs(info.offset.x) > THRESHOLD
          if (over !== crossed.current) {
            crossed.current = over
            if (over) hapticTick()
          }
        }}
        onDragEnd={(_, info) => {
          crossed.current = false
          const dx = info.offset.x
          if (dx > THRESHOLD && right) {
            animate(x, 0, { type: 'spring', stiffness: 400, damping: 34 })
            right.onTrigger()
          } else if (dx < -THRESHOLD && left) {
            animate(x, 0, { type: 'spring', stiffness: 400, damping: 34 })
            left.onTrigger()
          } else {
            animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 })
          }
        }}
      >
        {children}
      </motion.div>
    </div>
  )
}
