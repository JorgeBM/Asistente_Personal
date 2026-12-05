import { Mail, Monitor, Moon, Sun, Zap } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { useIsMobile } from '@/lib/platform'
import { useUi } from '@/lib/ui/store'
import { categoryClasses } from '@/lib/ui/colors'
import { cn } from '@/lib/utils'
import type { ThemeMode } from '@/lib/supabase/types'
import {
  useAccounts,
  useCalendarSources,
  useRules,
  useUpdateCalendarSource,
  useUpdateRule,
} from '../hooks/useSettings'
import { AccountSection } from './AccountSection'
import { CapacitySlider } from './CapacitySlider'
import { DemoSection } from './DemoSection'
import { SettingsRow as Row, SettingsSection as Section } from './SettingsSection'

const themes: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'dark', label: 'Pizarra', icon: Moon },
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'system', label: 'Sistema', icon: Monitor },
]

export function SettingsView() {
  const mobile = useIsMobile()
  const { theme, setTheme } = useUi()
  const { data: accounts = [] } = useAccounts()
  const { data: sources = [] } = useCalendarSources()
  const updateSource = useUpdateCalendarSource()
  const { data: rules = [] } = useRules()
  const updateRule = useUpdateRule()

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header
        className={cn('border-border flex shrink-0 items-center border-b px-4', mobile ? 'h-14' : 'h-12')}
      >
        <h1 className="text-title">Ajustes</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto pb-24">
        <div className="mx-auto max-w-2xl space-y-8 p-4 md:p-6">
          <AccountSection />

          <Section title="Apariencia">
            <div className="grid grid-cols-3 gap-2">
              {themes.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTheme(t.value)}
                  className={cn(
                    'text-small flex flex-col items-center gap-2 rounded-xl border p-3 transition-colors duration-120',
                    theme === t.value
                      ? 'border-primary bg-primary/8 text-foreground'
                      : 'border-border text-muted-foreground hover:border-border-strong',
                  )}
                >
                  <t.icon className="size-5" />
                  {t.label}
                </button>
              ))}
            </div>
          </Section>

          <Section
            title="Capacidad diaria"
            description="Define cuándo un día se considera en sobrecarga en el mapa de carga."
          >
            <CapacitySlider />
          </Section>

          <Section
            title="Cuentas conectadas"
            description="La conexión real con Gmail y Outlook llega en la Fase 4."
          >
            {accounts.length === 0 && (
              <p className="text-small text-subtle-foreground">Ninguna cuenta conectada todavía.</p>
            )}
            {accounts.map((a) => (
              <Row key={a.id}>
                <Mail className="text-muted-foreground size-4" />
                <div className="flex-1">
                  <p className="text-body">{a.email_address}</p>
                  <p className="text-caption text-muted-foreground">
                    {a.provider === 'gmail' ? 'Gmail' : 'Outlook'} · correo y calendario
                  </p>
                </div>
                <span className="text-caption text-success flex items-center gap-1.5">
                  <span className="bg-success size-1.5 rounded-full" /> Activa
                </span>
              </Row>
            ))}
          </Section>

          <Section title="Calendarios importados" description="Los eventos importados son de solo lectura.">
            {sources.map((s) => (
              <Row key={s.id}>
                <span className={cn('size-2.5 rounded-full', categoryClasses[s.color].dot)} />
                <p className="text-body flex-1">{s.name}</p>
                <label className="text-small text-muted-foreground flex items-center gap-2">
                  <Checkbox
                    checked={s.is_enabled}
                    onCheckedChange={(v) => updateSource.mutate({ id: s.id, patch: { is_enabled: !!v } })}
                  />
                  Visible
                </label>
                <label className="text-small text-muted-foreground flex items-center gap-2">
                  <Checkbox
                    checked={s.counts_toward_load}
                    onCheckedChange={(v) =>
                      updateSource.mutate({ id: s.id, patch: { counts_toward_load: !!v } })
                    }
                  />
                  Cuenta en la carga
                </label>
              </Row>
            ))}
          </Section>

          <Section
            title="Auto-aprobación"
            description="Las sugerencias que cumplan una regla pasan directamente a Hoy (con opción de deshacer)."
          >
            {rules.map((r) => (
              <Row key={r.id}>
                <Zap className={cn('size-4', r.is_enabled ? 'text-ai' : 'text-subtle-foreground')} />
                <div className="flex-1">
                  <p className="text-body">{r.name}</p>
                  <p className="text-caption text-muted-foreground">
                    {[
                      r.sender_pattern && `Remitente: ${r.sender_pattern}`,
                      r.min_confidence && `Confianza ≥ ${Math.round(r.min_confidence * 100)} %`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    {r.times_applied > 0 && ` · aplicada ${r.times_applied} veces`}
                  </p>
                </div>
                <Checkbox
                  checked={r.is_enabled}
                  onCheckedChange={(v) => updateRule.mutate({ id: r.id, patch: { is_enabled: !!v } })}
                  aria-label={`Activar ${r.name}`}
                />
              </Row>
            ))}
          </Section>

          <DemoSection />
        </div>
      </div>
    </div>
  )
}
