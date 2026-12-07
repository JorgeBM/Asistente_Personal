/** Convierte el texto compartido en título (primera línea) y notas (resto, con enlaces). */
export function splitSharedText(raw: string): { title: string; notes: string | null } {
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const first = lines[0] ?? 'Elemento compartido'
  const isUrl = /^https?:\/\/\S+$/.test(first)
  const title = isUrl ? 'Revisar enlace' : first.length > 120 ? `${first.slice(0, 117)}…` : first
  const rest = isUrl ? lines : first.length > 120 ? [first, ...lines.slice(1)] : lines.slice(1)
  return { title, notes: rest.length ? rest.join('\n') : null }
}
