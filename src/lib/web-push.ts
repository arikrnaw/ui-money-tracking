export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia?.('(display-mode: standalone)').matches === true || nav.standalone === true
}

export function isWebPushSupported(): boolean {
  if (typeof window === 'undefined') return false
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function detectDeviceLabel(): string {
  const ua = navigator.userAgent || ''
  const standalone = isStandalonePwa()
  if (/iPhone/i.test(ua)) return standalone ? 'iPhone (PWA)' : 'iPhone Safari'
  if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return standalone ? 'iPad (PWA)' : 'iPad Safari'
  }
  if (/Android/i.test(ua)) return standalone ? 'Android (PWA)' : 'Android Chrome'
  if (/Macintosh|Mac OS X/i.test(ua)) {
    if (/Edg\//i.test(ua)) return 'Mac Edge'
    if (/Chrome\//i.test(ua)) return 'Mac Chrome'
    if (/Firefox\//i.test(ua)) return 'Mac Firefox'
    return 'Mac Safari'
  }
  if (/Windows/i.test(ua)) {
    if (/Edg\//i.test(ua)) return 'Windows Edge'
    if (/Firefox\//i.test(ua)) return 'Windows Firefox'
    return 'Windows Chrome'
  }
  return 'Browser Perangkat'
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

async function ensureServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/sw.js')
  if (existing) {
    existing.update().catch(() => undefined)
    return navigator.serviceWorker.ready
  }
  await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  return navigator.serviceWorker.ready
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js')
    if (!reg) return null
    return await reg.pushManager.getSubscription()
  } catch {
    return null
  }
}

export async function subscribeBrowserPush(vapidPublicKey: string): Promise<{
  endpoint: string
  keys: { p256dh: string; auth: string }
  device_label: string
}> {
  if (!isWebPushSupported()) {
    throw new Error('Browser ini belum mendukung Web Push Notification.')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Izin notifikasi diblokir. Silakan izinkan notifikasi di Pengaturan browser / iPhone kamu.'
        : 'Izin notifikasi belum disetujui.',
    )
  }

  const reg = await ensureServiceWorkerRegistration()
  let sub = await reg.pushManager.getSubscription()

  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    })
  }

  const json = sub.toJSON()
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('Gagal membaca kunci enkripsi Push dari browser.')
  }

  return {
    endpoint: json.endpoint,
    keys: {
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    },
    device_label: detectDeviceLabel(),
  }
}

export async function unsubscribeBrowserPush(): Promise<string | null> {
  const sub = await getCurrentPushSubscription()
  if (!sub) return null
  const endpoint = sub.endpoint
  await sub.unsubscribe().catch(() => undefined)
  return endpoint
}
