import { describe, expect, it } from 'vitest'
import {
  gmailBodyText,
  htmlToText,
  matchesGlob,
  parseFrom,
  shouldAnalyze,
  stripQuoted,
  truncate,
  type MailItem,
} from '../_shared/mail-model.ts'

const b64url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const item = (over: Partial<MailItem> = {}): MailItem =>
  ({
    providerMessageId: 'm1',
    threadId: null,
    fromName: 'Laura',
    fromAddress: 'laura@cliente.com',
    subject: 'Propuesta',
    receivedAt: '2026-12-05T10:00:00Z',
    snippet: '',
    bodyText: 'Hola',
    labels: ['INBOX'],
    ...over,
  }) as MailItem

describe('parseFrom', () => {
  it('separa nombre y dirección', () => {
    expect(parseFrom('"Laura Pérez" <Laura@X.com>')).toEqual({ name: 'Laura Pérez', address: 'laura@x.com' })
  })
  it('acepta solo dirección o nada', () => {
    expect(parseFrom('a@b.com')).toEqual({ name: null, address: 'a@b.com' })
    expect(parseFrom('basura')).toEqual({ name: null, address: null })
    expect(parseFrom(null)).toEqual({ name: null, address: null })
  })
})

describe('texto del correo', () => {
  it('trunca con elipsis', () => {
    expect(truncate('abcdef', 4)).toBe('abc…')
    expect(truncate(' ab ', 4)).toBe('ab')
  })
  it('convierte HTML a texto y quita scripts', () => {
    expect(
      htmlToText('<style>x{}</style><p>Hola&nbsp;<b>Ana</b></p><script>evil()</script>adiós &amp; más'),
    ).toBe('Hola Ana \n adiós & más')
  })
  it('quita el historial citado', () => {
    const t = 'Te lo envío el lunes.\n\nEl jue, 4 dic 2026 a las 10:00, Ana escribió:\n> ¿Me lo mandas?'
    expect(stripQuoted(t)).toBe('Te lo envío el lunes.')
  })
  it('decodifica el cuerpo de Gmail (prefiere text/plain)', () => {
    const payload = {
      mimeType: 'multipart/alternative',
      parts: [
        { mimeType: 'text/html', body: { data: b64url('<p>html</p>') } },
        { mimeType: 'text/plain', body: { data: b64url('Revisa el contrato, ¿vale?') } },
      ],
    }
    expect(gmailBodyText(payload)).toContain('Revisa el contrato, ¿vale?')
  })
})

describe('filtros', () => {
  it('glob sin distinguir mayúsculas', () => {
    expect(matchesGlob('Boletin@Tienda.com', '*@tienda.com')).toBe(true)
    expect(matchesGlob('a@tienda.com.evil', '*@tienda.com')).toBe(false)
    expect(matchesGlob('a@b.com', 'a@b.com')).toBe(true)
  })
  const prefs = { ignored_senders: ['*@newsletter.com'], ignored_labels: ['Label_9'] }
  it('analiza correos normales', () => {
    expect(shouldAnalyze(item(), prefs, 'yo@gmail.com')).toBe(true)
  })
  it('descarta ruido, propios e ignorados', () => {
    expect(shouldAnalyze(item({ fromAddress: 'yo@gmail.com' }), prefs, 'Yo@gmail.com')).toBe(false)
    expect(shouldAnalyze(item({ fromAddress: 'no-reply@x.com' }), prefs, 'yo@gmail.com')).toBe(false)
    expect(shouldAnalyze(item({ fromAddress: 'news@newsletter.com' }), prefs, 'yo@gmail.com')).toBe(false)
    expect(shouldAnalyze(item({ labels: ['INBOX', 'CATEGORY_PROMOTIONS'] }), prefs, 'yo@gmail.com')).toBe(
      false,
    )
    expect(shouldAnalyze(item({ labels: ['Label_9'] }), prefs, 'yo@gmail.com')).toBe(false)
    expect(shouldAnalyze(item({ fromAddress: null }), prefs, 'yo@gmail.com')).toBe(false)
  })
})

describe('isLmsSender', () => {
  const prefs = { ignored_senders: [], ignored_labels: [] }
  it('deja pasar los avisos de Canvas aunque vengan de notifications@', () => {
    expect(shouldAnalyze(item({ fromAddress: 'notifications@instructure.com' }), prefs, 'yo@gmail.com')).toBe(
      true,
    )
    expect(
      shouldAnalyze(item({ fromAddress: 'notifications@uni.instructure.com' }), prefs, 'yo@gmail.com'),
    ).toBe(true)
    expect(shouldAnalyze(item({ fromAddress: 'notifications@github.com' }), prefs, 'yo@gmail.com')).toBe(
      false,
    )
  })
  it('respeta los remitentes ignorados por el usuario', () => {
    const p = { ignored_senders: ['*@instructure.com'], ignored_labels: [] }
    expect(shouldAnalyze(item({ fromAddress: 'notifications@instructure.com' }), p, 'yo@gmail.com')).toBe(
      false,
    )
  })
})
