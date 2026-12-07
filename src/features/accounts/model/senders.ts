/**
 * Normaliza un remitente a ignorar: correo exacto o patrón con '*'.
 * 'boletin.com' → '*@boletin.com'. Devuelve null si no es válido.
 */
export function normalizeSenderPattern(input: string): string | null {
  const v = input.trim().toLowerCase()
  if (!v || /\s/.test(v)) return null
  if (!v.includes('@')) return /^[a-z0-9*-]+(\.[a-z0-9-]+)+$/.test(v) ? `*@${v}` : null
  const [local, domain, ...rest] = v.split('@')
  if (rest.length || !local || !domain) return null
  return /^[a-z0-9*._%+-]+$/.test(local) && /^[a-z0-9*-]+(\.[a-z0-9*-]+)+$/.test(domain) ? v : null
}

/** Añade un patrón (sin duplicados). Devuelve la lista nueva o null si no es válido. */
export function addSender(list: string[], input: string): string[] | null {
  const p = normalizeSenderPattern(input)
  if (!p) return null
  return list.includes(p) ? list : [...list, p]
}
