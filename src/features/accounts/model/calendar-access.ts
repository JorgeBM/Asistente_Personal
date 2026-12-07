/** ¿La cuenta concedió permiso de calendario? (Google permite desmarcarlo al conectar.) */
export function hasCalendarAccess(scopes: string[] | null | undefined): boolean {
  return (scopes ?? []).some((s) => /calendars?\.(readonly|read)\b/i.test(s))
}
