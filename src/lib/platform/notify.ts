import { getPlatform } from './index'
import { reminderId, type Reminder } from '@/lib/reminders/reminders'

/**
 * Avisos del sistema.
 * - Android: notificaciones locales programadas (suenan con la app cerrada).
 * - Windows y web: temporizadores mientras la app está abierta (Tempo se queda
 *   en segundo plano al cerrar la ventana, ver ADR 0009).
 */

export type NotifyPermission = 'granted' | 'denied' | 'prompt' | 'unsupported'

export async function notifyPermission(): Promise<NotifyPermission> {
  const p = getPlatform()
  if (p === 'android') {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    const r = await LocalNotifications.checkPermissions()
    return r.display === 'granted' ? 'granted' : r.display === 'denied' ? 'denied' : 'prompt'
  }
  if (p === 'windows') {
    const { isPermissionGranted } = await import('@tauri-apps/plugin-notification')
    return (await isPermissionGranted()) ? 'granted' : 'prompt'
  }
  if (typeof Notification === 'undefined') return 'unsupported'
  return Notification.permission === 'default' ? 'prompt' : Notification.permission
}

export async function requestNotifyPermission(): Promise<boolean> {
  const p = getPlatform()
  if (p === 'android') {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    return (await LocalNotifications.requestPermissions()).display === 'granted'
  }
  if (p === 'windows') {
    const { isPermissionGranted, requestPermission } = await import('@tauri-apps/plugin-notification')
    return (await isPermissionGranted()) || (await requestPermission()) === 'granted'
  }
  if (typeof Notification === 'undefined') return false
  return (await Notification.requestPermission()) === 'granted'
}

async function showNow(title: string, body: string) {
  if (getPlatform() === 'windows') {
    const { sendNotification } = await import('@tauri-apps/plugin-notification')
    sendNotification({ title, body })
  } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.svg' })
  }
}

let timers: ReturnType<typeof setTimeout>[] = []

/** Sustituye todo lo programado por la lista dada (idempotente). */
export async function scheduleReminders(reminders: Reminder[]): Promise<void> {
  timers.forEach(clearTimeout)
  timers = []
  if (getPlatform() === 'android') {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    const { notifications } = await LocalNotifications.getPending()
    if (notifications.length > 0) await LocalNotifications.cancel({ notifications })
    if (reminders.length === 0) return
    await LocalNotifications.schedule({
      notifications: reminders.map((r) => ({
        id: reminderId(r.key),
        title: r.title,
        body: r.body,
        schedule: { at: r.at, allowWhileIdle: true },
      })),
    })
    return
  }
  const now = Date.now()
  timers = reminders.map((r) =>
    setTimeout(() => void showNow(r.title, r.body), Math.max(0, r.at.getTime() - now)),
  )
}

/** Notificación inmediata de prueba. */
export const sendTestNotification = () => showNow('Tempo', 'Así se verán tus recordatorios.')
