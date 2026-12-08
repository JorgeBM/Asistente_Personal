import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { toast } from 'sonner'
import { isDictationSupported, startDictation, type DictationHandle } from '@/lib/platform'
import { hapticTick } from '@/lib/platform'
import { cn } from '@/lib/utils'

interface MicButtonProps {
  /** Texto reconocido; `final` cuando el motor da por cerrada la frase. */
  onText: (text: string, final: boolean) => void
  className?: string
}

/** Botón de dictado: un toque para hablar, otro para parar. Se oculta si no hay reconocimiento de voz. */
export function MicButton({ onText, className }: MicButtonProps) {
  const [listening, setListening] = useState(false)
  const handle = useRef<DictationHandle | null>(null)
  const onTextRef = useRef(onText)
  useEffect(() => {
    onTextRef.current = onText
  })
  useEffect(() => () => handle.current?.stop(), [])

  // Siempre visible: si el dispositivo no puede dictar, se explica qué hacer en vez de ocultar el botón
  const supported = isDictationSupported()

  const toggle = async () => {
    if (!supported) {
      toast.error('Este dispositivo no permite dictar desde Tempo', {
        description: 'Usa el micrófono del teclado del móvil o, en Windows, la tecla Windows + H.',
      })
      return
    }
    if (listening) {
      handle.current?.stop()
      return
    }
    hapticTick()
    setListening(true)
    try {
      handle.current = await startDictation({
        onText: (t, final) => onTextRef.current(t, final),
        onEnd: () => setListening(false),
        onError: (m) => {
          setListening(false)
          toast.error(m)
        },
      })
    } catch (e) {
      setListening(false)
      toast.error(e instanceof Error ? e.message : 'No se pudo dictar')
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={listening}
      aria-label={listening ? 'Dejar de dictar' : 'Dictar por voz'}
      title={listening ? 'Dejar de dictar' : 'Dictar por voz'}
      className={cn(
        'text-muted-foreground hover:bg-surface-overlay hover:text-foreground focus-visible:ring-ring relative flex shrink-0 items-center justify-center rounded-md transition-colors duration-120 outline-none focus-visible:ring-2 active:scale-[0.98]',
        listening && 'bg-danger/15 text-danger hover:bg-danger/20 hover:text-danger',
        className,
      )}
    >
      {listening && (
        <span className="bg-danger/25 absolute inset-0 rounded-md motion-safe:animate-ping" aria-hidden />
      )}
      {listening ? <Square className="relative size-3.5 fill-current" /> : <Mic className="size-4" />}
    </button>
  )
}
