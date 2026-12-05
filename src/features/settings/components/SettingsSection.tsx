export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-heading">{title}</h2>
        {description && <p className="text-small text-muted-foreground">{description}</p>}
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

export function SettingsRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-border bg-surface flex min-h-12 items-center gap-3 rounded-lg border px-3 py-2">
      {children}
    </div>
  )
}
