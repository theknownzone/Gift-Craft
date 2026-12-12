import type { GiftCard, Settings } from '../types'
import { daysUntil } from './cards.ts'

const SENT_KEY = 'card-crate.notified.v1'

/** One notification now, so the person can see what reminders look like. */
export async function sendTestNotification(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false
  if (Notification.permission !== 'granted') {
    const granted = await Notification.requestPermission()
    if (granted !== 'granted') return false
  }
  new Notification('Card Crate · test', {
    body: 'Reminders look like this: Zomato expires in 2 days.',
    icon: '/icon.svg',
    tag: 'card-crate-test',
  })
  return true
}

function sentToday(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SENT_KEY) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

function remember(keys: string[]): void {
  const today = new Date().toISOString().slice(0, 10)
  const record = sentToday()
  for (const key of keys) record[key] = today
  try {
    localStorage.setItem(SENT_KEY, JSON.stringify(record))
  } catch {
    /* storage full: reminders simply repeat */
  }
}

export function inQuietHours(settings: Settings, now = new Date()): boolean {
  const quiet = settings.quietHours
  if (!quiet) return false
  const hour = now.getHours()
  if (quiet.from === quiet.to) return false
  return quiet.from < quiet.to
    ? hour >= quiet.from && hour < quiet.to
    : hour >= quiet.from || hour < quiet.to
}

export type Reminder = { key: string; card: GiftCard; days: number; title: string; body: string }

/** Cards due for a nudge today: the configured days before expiry, plus day 0. */
export function dueReminders(cards: GiftCard[], settings: Settings, now = new Date()): Reminder[] {
  const sent = sentToday()
  const today = now.toISOString().slice(0, 10)
  const days = settings.reminderDays.length ? settings.reminderDays : [7, 3, 1, 0]
  const out: Reminder[] = []
  for (const card of cards) {
    if (card.status !== 'active' || card.value <= 0) continue
    const left = daysUntil(card.expiry)
    if (!days.includes(left)) continue
    const key = `${card.id}:${left}:${today}`
    if (sent[key] === today) continue
    out.push({
      key,
      card,
      days: left,
      title: left === 0 ? `${card.brand} expires today` : `${card.brand} expires in ${left} day${left === 1 ? '' : 's'}`,
      body:
        left === 0
          ? `Use it or lose ₹${Math.round(card.value).toLocaleString('en-IN')} today.`
          : `₹${Math.round(card.value).toLocaleString('en-IN')} left — spend it before the deadline.`,
    })
  }
  return out
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('/sw.js')
  } catch {
    return null
  }
}

export async function askNotificationPermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  const result = await Notification.requestPermission()
  return result === 'granted'
}

/** Shows today's due reminders once, then remembers them for the day. */
export async function fireReminders(cards: GiftCard[], settings: Settings): Promise<number> {
  if (!settings.notifications) return 0
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return 0
  if (inQuietHours(settings)) return 0
  const due = dueReminders(cards, settings)
  if (due.length === 0) return 0
  const registration = await navigator.serviceWorker?.getRegistration()
  for (const reminder of due.slice(0, 3)) {
    const options: NotificationOptions = { body: reminder.body, icon: '/icon.svg', tag: reminder.key }
    if (registration) await registration.showNotification(reminder.title, options)
    else new Notification(reminder.title, options)
  }
  remember(due.map((reminder) => reminder.key))
  return due.length
}

/**
 * A phone notification when a batch lands, so the person can put the phone down
 * while the reader works. Silent when notifications are off or not allowed —
 * this never asks for permission on its own.
 */
export async function notifySaved(
  saved: number,
  settings: Settings,
  total = 0,
): Promise<boolean> {
  if (saved <= 0) return false
  if (!settings.notifications) return false
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false
  if (inQuietHours(settings)) return false
  const title = saved === 1 ? '1 voucher added' : `${saved} vouchers added`
  const body =
    total > 0 ? `${total} in the crate now — ready at the till.` : 'Ready at the till.'
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    const options: NotificationOptions = { body, icon: '/icon.svg', tag: 'card-crate-import' }
    if (registration) await registration.showNotification(title, options)
    else new Notification(title, options)
    return true
  } catch {
    return false
  }
}
