import { useState } from 'react'
import { Database, MailPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { backend } from '@/lib/supabase/client'
import { getSimulatedFailure, setSimulatedFailure } from '../api/settings'
import { useAccounts } from '@/features/accounts'
import { useDemoActions, useProjects } from '../hooks/useSettings'
import { SettingsRow, SettingsSection } from './SettingsSection'

/** Herramientas temporales: datos de ejemplo, correo simulado (Realtime) y fallos de red (demo). */
export function DemoSection() {
  const { seed, simulate } = useDemoActions()
  const { data: projects = [] } = useProjects()
  const { data: accounts = [] } = useAccounts()
  const [fail, setFail] = useState(getSimulatedFailure)
  const real = backend === 'supabase'

  return (
    <SettingsSection
      title="Datos de prueba"
      description="Hasta conectar Gmail y Outlook (Fase 4) puedes probar la app con contenido de ejemplo."
    >
      {real && (
        <SettingsRow>
          <Database className="text-muted-foreground size-4" />
          <div className="flex-1">
            <p className="text-body">Cargar datos de ejemplo</p>
            <p className="text-caption text-muted-foreground">Solo disponible en una cuenta vacía.</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={seed.isPending || projects.length > 0}
            onClick={() => seed.mutate()}
          >
            {projects.length > 0 ? 'Ya tienes datos' : 'Cargar'}
          </Button>
        </SettingsRow>
      )}
      <SettingsRow>
        <MailPlus className="text-ai size-4" />
        <div className="flex-1">
          <p className="text-body">Simular un correo entrante</p>
          <p className="text-caption text-muted-foreground">
            Crea una sugerencia en la Bandeja de IA y llega por tiempo real a todos tus dispositivos.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={simulate.isPending || accounts.length === 0}
          onClick={() => simulate.mutate()}
        >
          Simular
        </Button>
      </SettingsRow>
      {!real && (
        <SettingsRow>
          <p className="text-body flex-1">Simular errores de red</p>
          <Checkbox
            checked={fail}
            onCheckedChange={(v) => {
              setSimulatedFailure(!!v)
              setFail(!!v)
            }}
            aria-label="Simular errores de red"
          />
        </SettingsRow>
      )}
    </SettingsSection>
  )
}
