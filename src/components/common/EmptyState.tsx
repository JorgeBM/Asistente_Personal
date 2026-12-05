import type { LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'
import { fadeSlide } from '@/lib/motion'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <motion.div
      variants={fadeSlide}
      initial="initial"
      animate="animate"
      className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center"
    >
      <div className="border-border bg-surface-raised flex size-12 items-center justify-center rounded-xl border">
        <Icon className="text-muted-foreground size-5" strokeWidth={1.5} />
      </div>
      <div className="space-y-1">
        <p className="text-heading">{title}</p>
        {description && <p className="text-small text-muted-foreground max-w-64">{description}</p>}
      </div>
      {action}
    </motion.div>
  )
}
