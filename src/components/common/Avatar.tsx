import { cn } from '@/lib/utils'

/** Foto de perfil o, si no hay, la inicial sobre el color de acento. */
export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  return src ? (
    <img src={src} alt="" className={cn('size-9 shrink-0 rounded-full object-cover', className)} />
  ) : (
    <span
      aria-hidden
      className={cn(
        'bg-primary/15 text-primary text-heading flex size-9 shrink-0 items-center justify-center rounded-full',
        className,
      )}
    >
      {(name || '?').charAt(0).toUpperCase()}
    </span>
  )
}
