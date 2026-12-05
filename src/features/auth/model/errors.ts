/** Mensajes de Supabase Auth → español (los no reconocidos se muestran tal cual). */
const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, 'Correo o contraseña incorrectos'],
  [/email not confirmed/i, 'Confirma tu correo antes de entrar (revisa tu bandeja)'],
  [
    /rate limit|too many requests|security purposes/i,
    'Demasiados intentos: espera unos minutos y vuelve a probar',
  ],
  [/user already registered/i, 'Ya existe una cuenta con este correo: inicia sesión'],
  [/password should be at least (\d+)/i, 'La contraseña debe tener al menos $1 caracteres'],
  [/provider is not enabled|unsupported provider/i, 'Este proveedor aún no está activado en Supabase'],
  [/signups not allowed/i, 'El registro de cuentas nuevas está desactivado'],
  [/failed to fetch|network/i, 'Sin conexión con el servidor'],
]

export function authErrorMessage(raw: string): string {
  for (const [re, msg] of MESSAGES) {
    const m = raw.match(re)
    if (m) return msg.replace('$1', m[1] ?? '')
  }
  return raw
}
