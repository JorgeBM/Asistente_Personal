import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Kbd } from '@/components/common/Kbd'
import { useUi } from '@/lib/ui/store'

const groups: { title: string; items: [string[], string][] }[] = [
  {
    title: 'General',
    items: [
      [['Ctrl', 'K'], 'Barra rápida'],
      [['C'], 'Crear tarea'],
      [['?'], 'Esta hoja de atajos'],
    ],
  },
  {
    title: 'Calendario',
    items: [
      [['T'], 'Vista día'],
      [['W'], 'Vista semana'],
      [['M'], 'Vista mes'],
      [['←', '→'], 'Periodo anterior / siguiente'],
      [['.'], 'Ir a hoy'],
    ],
  },
  {
    title: 'Bandeja de IA',
    items: [
      [['A'], 'Aprobar'],
      [['D'], 'Descartar'],
      [['J', 'K'], 'Siguiente / anterior'],
    ],
  },
  {
    title: 'Paneles',
    items: [
      [['Ctrl', '['], 'Barra lateral'],
      [['Ctrl', ']'], 'Panel derecho'],
      [['Ctrl', '\\'], 'Modo foco'],
    ],
  },
]

export function ShortcutsDialog() {
  const { shortcutsOpen, setShortcutsOpen } = useUi()
  return (
    <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
      <DialogContent className="border-border-strong bg-surface-raised sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-title">Atajos de teclado</DialogTitle>
          <DialogDescription>Todo se puede hacer sin ratón.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-x-8 gap-y-5">
          {groups.map((g) => (
            <div key={g.title} className="space-y-2">
              <p className="text-micro text-subtle-foreground font-medium tracking-wide uppercase">
                {g.title}
              </p>
              {g.items.map(([keys, label]) => (
                <div key={label} className="text-small flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="flex gap-0.5">
                    {keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
