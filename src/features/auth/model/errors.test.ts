import { describe, expect, it } from 'vitest'
import { authErrorMessage } from './errors'

describe('authErrorMessage', () => {
  it('traduce errores conocidos de Supabase Auth', () => {
    expect(authErrorMessage('Invalid login credentials')).toBe('Correo o contraseña incorrectos')
    expect(authErrorMessage('Password should be at least 6 characters.')).toBe(
      'La contraseña debe tener al menos 6 caracteres',
    )
    expect(authErrorMessage('email rate limit exceeded')).toMatch(/Demasiados intentos/)
  })
  it('deja pasar los desconocidos', () => {
    expect(authErrorMessage('Algo raro')).toBe('Algo raro')
  })
})
