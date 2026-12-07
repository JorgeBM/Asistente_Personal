import { getPlatform } from './index'

/**
 * Dictado por voz. Gratis: usa el reconocimiento del propio dispositivo.
 *  - Android (Capacitor): plugin nativo.
 *  - Web / Windows (WebView2): Web Speech API, si existe.
 */
export interface DictationCallbacks {
  /** Texto reconocido hasta ahora; `final` = el motor ha terminado la frase. */
  onText: (text: string, final: boolean) => void
  onEnd: () => void
  onError: (message: string) => void
}
export interface DictationHandle {
  stop: () => void
}

interface WebRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>
}
interface WebRecognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((e: WebRecognitionEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type WebRecognitionCtor = new () => WebRecognition

const webCtor = (): WebRecognitionCtor | undefined => {
  const w = window as unknown as {
    SpeechRecognition?: WebRecognitionCtor
    webkitSpeechRecognition?: WebRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** ¿Se puede ofrecer el botón del micrófono en esta plataforma? */
export function isDictationSupported(): boolean {
  if (typeof window === 'undefined') return false
  return getPlatform() === 'android' || !!webCtor()
}

const WEB_ERRORS: Record<string, string> = {
  'not-allowed': 'Permiso de micrófono denegado',
  'service-not-allowed': 'El dictado no está disponible aquí. En Windows prueba con la tecla Windows + H',
  'no-speech': 'No te he oído, inténtalo de nuevo',
  'audio-capture': 'No encuentro el micrófono',
  network: 'El dictado necesita conexión a internet. En Windows prueba con la tecla Windows + H',
}

export async function startDictation(cb: DictationCallbacks): Promise<DictationHandle> {
  const lang = 'es-ES'

  if (getPlatform() === 'android') {
    const { SpeechRecognition } = await import('@capacitor-community/speech-recognition')
    const { available } = await SpeechRecognition.available()
    if (!available) throw new Error('El móvil no tiene reconocimiento de voz disponible')
    const perm = await SpeechRecognition.requestPermissions()
    if (perm.speechRecognition !== 'granted') throw new Error('Permiso de micrófono denegado')

    let last = ''
    const handles = [
      await SpeechRecognition.addListener('partialResults', (d) => {
        last = d.matches?.[0] ?? last
        cb.onText(last, false)
      }),
      await SpeechRecognition.addListener('listeningState', (s) => {
        if (s.status !== 'stopped') return
        for (const h of handles) void h.remove()
        if (last) cb.onText(last, true)
        cb.onEnd()
      }),
    ]
    await SpeechRecognition.start({ language: lang, maxResults: 1, partialResults: true, popup: false })
    return { stop: () => void SpeechRecognition.stop() }
  }

  const Ctor = webCtor()
  if (!Ctor) throw new Error('Este navegador no permite dictar')
  const rec = new Ctor()
  rec.lang = lang
  rec.interimResults = true
  rec.continuous = false
  rec.onresult = (e) => {
    let text = ''
    let final = false
    for (let i = 0; i < e.results.length; i++) {
      text += e.results[i][0].transcript
      final = e.results[i].isFinal
    }
    cb.onText(text.trim(), final)
  }
  rec.onerror = (e) => cb.onError(WEB_ERRORS[e.error] ?? 'No se pudo dictar')
  rec.onend = () => cb.onEnd()
  rec.start()
  return { stop: () => rec.stop() }
}
