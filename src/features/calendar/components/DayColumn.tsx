import { useCallback, useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { useDragPreview } from '@/lib/ui/store'
import { formatMinutesAsTime } from '@/lib/time'
import type { DropData } from '@/lib/dnd'
import type { TimeBlock } from '@/lib/supabase/types'
import { fromDateString } from '@/lib/time'
import { HOUR_HEIGHT, PX_PER_MIN, layoutDay } from '../model/layout'
import { columnRegistry } from '../model/registry'
import { CalendarBlock } from './CalendarBlock'
import type { ResolvedBlock } from '../hooks/useCalendarData'
import { NowIndicator } from './NowIndicator'

interface Props {
  day: string
  blocks: TimeBlock[]
  resolve: (b: TimeBlock) => ResolvedBlock
  isToday: boolean
  onResize: (b: TimeBlock, endsAt: Date) => void
  onUnschedule: (b: TimeBlock) => void
}

export function DayColumn({ day, blocks, resolve, isToday, onResize, onUnschedule }: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: `day:${day}`,
    data: { type: 'calendar-day', day } satisfies DropData,
  })
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      setNodeRef(el)
      columnRegistry.set(day, el)
    },
    [day, setNodeRef],
  )
  const positioned = useMemo(() => layoutDay(blocks, fromDateString(day)), [blocks, day])
  const preview = useDragPreview((s) => (s.preview?.day === day ? s.preview : null))

  return (
    <div
      ref={ref}
      className={cn('border-border relative border-l', isOver && 'bg-primary/4')}
      style={{ height: HOUR_HEIGHT * 24 }}
    >
      {/* Líneas de hora y media hora */}
      {Array.from({ length: 24 }, (_, h) => (
        <div
          key={h}
          className="border-border/70 pointer-events-none absolute inset-x-0 border-t"
          style={{ top: h * HOUR_HEIGHT }}
        >
          <div
            className="border-border/35 absolute inset-x-0 border-t border-dashed"
            style={{ top: HOUR_HEIGHT / 2 }}
          />
        </div>
      ))}

      {positioned.map((item) => {
        const r = resolve(item.block)
        return (
          <CalendarBlock
            key={item.block.id}
            item={item}
            title={r.title}
            color={r.color}
            done={r.done}
            calendarName={r.calendarName}
            onResize={onResize}
            onUnschedule={onUnschedule}
          />
        )
      })}

      {/* Bloque fantasma con la hora resultante (CLAUDE.md §5.6) */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, top: preview.startMin * PX_PER_MIN }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 700, damping: 45 }}
            className="border-primary bg-primary/12 pointer-events-none absolute inset-x-1 z-30 rounded-md border border-dashed px-1.5 py-1"
            style={{ height: preview.duration * PX_PER_MIN - 2 }}
          >
            <span className="text-caption text-primary tabular font-medium">
              {formatMinutesAsTime(preview.startMin)} –{' '}
              {formatMinutesAsTime(preview.startMin + preview.duration)}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {isToday && <NowIndicator />}
    </div>
  )
}
