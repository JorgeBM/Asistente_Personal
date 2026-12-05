import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { fadeSlide } from '@/lib/motion'
import { EmailForm } from './EmailForm'
import { LinkSent } from './LinkSent'

/** Pantalla de acceso (Supabase Auth): enlace mágico por defecto, contraseña u OAuth. */
export function LoginScreen() {
  const [sentTo, setSentTo] = useState<{ email: string; kind: 'magic' | 'confirm' } | null>(null)

  return (
    <main className="bg-background safe-top safe-bottom flex min-h-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <header className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="bg-primary/12 border-primary/25 flex size-12 items-center justify-center rounded-xl border">
            <Sparkles className="text-primary size-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-1">
            <h1 className="text-display">Asistente</h1>
            <p className="text-small text-muted-foreground text-balance">
              Tu día, tus correos y tu calendario, sincronizados en todos tus dispositivos.
            </p>
          </div>
        </header>

        <div className="bg-surface border-border shadow-card rounded-xl border p-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={sentTo ? 'sent' : 'form'}
              variants={fadeSlide}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {sentTo ? (
                <LinkSent email={sentTo.email} kind={sentTo.kind} onBack={() => setSentTo(null)} />
              ) : (
                <EmailForm onSent={(email, kind) => setSentTo({ email, kind })} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <p className="text-caption text-subtle-foreground mt-6 text-center text-balance">
          Si no tienes cuenta se crea al entrar. Tus datos solo son visibles para ti.
        </p>
      </div>
    </main>
  )
}
