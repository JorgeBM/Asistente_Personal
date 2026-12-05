import { useRef, useState } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { addMinutes } from 'date-fns'
import { ExternalLink, Lock, MapPin, Trash2, Video } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { categoryClasses } from '@/lib/ui/colors'
import { clamp, formatDuration, formatMinutesAsTime, snapMinutes } from '@/lib/time'
import { cn } from '@/lib/utils'
import type { DragData } from '@/lib/dnd'
import type { CategoryColor, TimeBlock } from '@/lib/supabase/types'
import { PX_PER_MIN, type PositionedBlock } from '../model/layout'

interface Props {
  item: PositionedBlock
  title: string
  color: CategoryColor
  done?: boolean
  calendarName?: string
  onResize: (block: TimeBlock, endsAt: Date) => void
  onUnschedule: (block: TimeBlock) => void
}

export function CalendarBlock({ item, title, color, done, calendarName, onResize, onUnschedule }: Props) {
  const { block, startMin, endMin, col, cols } = item
  const external = block.source === 'external'
  const [resizeEnd, setResizeEnd] = useState<number | null>(null)
  const startY = useRef(0)
  const effectiveEnd = resizeEnd ?? endMin
  const duration = effectiveEnd - startMin

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `block:${block.id}`,
    disabled: external,
    data: { type: 'block', block, title, durationMinutes: endMin - startMin } satisfies DragData,
  })

  const c = categoryClasses[color]
  const compact = duration < 45

  const onResizeStart = (e: React.PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    startY.current = e.clientY
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onResizeMove = (e: React.PointerEvent) => {
    if (!(e.target as HTMLElement).hasPointerCapture(e.pointerId)) return
    const delta = (e.clientY - startY.current) / PX_PER_MIN
    setResizeEnd(clamp(snapMinutes(endMin + delta), startMin + 15, 24 * 60))
  }
  const onResizeEnd = (e: React.PointerEvent) => {
    ;(e.target as HTMLElement).releasePointerCapture(e.pointerId)
    if (resizeEnd !== null && resizeEnd !== endMin)
      onResize(block, addMinutes(new Date(block.starts_at), resizeEnd - startMin))
    setResizeEnd(null)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <div
          ref={setNodeRef}
          {...listeners}
          {...attributes}
          role="button"
          aria-label={`${title}, ${formatMinutesAsTime(startMin)} a ${formatMinutesAsTime(effectiveEnd)}`}
          style={{
            top: startMin * PX_PER_MIN,
            height: Math.max(duration * PX_PER_MIN - 2, 18),
            left: `calc(${(col / cols) * 100}% + 2px)`,
            width: `calc(${100 / cols}% - 4px)`,
          }}
          className={cn(
            'group/block absolute z-10 overflow-hidden rounded-md border-l-[3px] px-1.5 text-left select-none',
            'hover:shadow-popover transition-[box-shadow,opacity] duration-120 hover:z-20',
            c.bg,
            c.bar,
            external ? 'cursor-pointer' : 'cursor-grab touch-none active:cursor-grabbing',
            isDragging && 'opacity-30',
            done && 'opacity-55',
            resizeEnd !== null && 'ring-primary z-30 ring-1',
          )}
        >
          <div className={cn('flex gap-1', compact ? 'items-center py-0.5' : 'flex-col py-1')}>
            <span
              className={cn(
                'text-caption text-foreground flex items-center gap-1 truncate font-medium',
                done && 'line-through',
              )}
            >
              {external && (
                <Lock className="text-muted-foreground size-2.5 shrink-0" aria-label="Solo lectura" />
              )}
              <span className="truncate">{title}</span>
            </span>
            <span className="text-micro text-muted-foreground tabular truncate">
              {formatMinutesAsTime(startMin)}
              {!compact && ` – ${formatMinutesAsTime(effectiveEnd)}`}
            </span>
          </div>
          {!external && (
            <div
              onPointerDown={onResizeStart}
              onPointerMove={onResizeMove}
              onPointerUp={onResizeEnd}
              onPointerCancel={onResizeEnd}
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize touch-none opacity-0 group-hover/block:opacity-100"
              aria-label="Cambiar duración"
            >
              <div className="bg-foreground/40 mx-auto mt-0.5 h-0.5 w-6 rounded-full" />
            </div>
          )}
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', c.dot)} />
            <div className="min-w-0">
              <p className="text-heading">{title}</p>
              <p className="text-small text-muted-foreground tabular">
                {formatMinutesAsTime(startMin)} – {formatMinutesAsTime(endMin)} ·{' '}
                {formatDuration(endMin - startMin)}
              </p>
            </div>
          </div>
          {block.location && (
            <p className="text-small text-muted-foreground flex items-center gap-1.5">
              <MapPin className="size-3.5" /> {block.location}
            </p>
          )}
          {calendarName && (
            <p className="text-small text-muted-foreground flex items-center gap-1.5">
              <Lock className="size-3.5" /> Importado de {calendarName}
            </p>
          )}
          <div className="flex gap-2 pt-1">
            {block.meeting_url && (
              <Button size="sm" variant="secondary" asChild>
                <a href={block.meeting_url} target="_blank" rel="noreferrer">
                  <Video /> Unirse
                </a>
              </Button>
            )}
            {external && (
              <Button size="sm" variant="ghost" className="text-muted-foreground">
                <ExternalLink /> Abrir original
              </Button>
            )}
            {!external && (
              <Button size="sm" variant="destructive" onClick={() => onUnschedule(block)}>
                <Trash2 /> Quitar del calendario
              </Button>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
