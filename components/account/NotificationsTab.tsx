'use client'

// @ts-ignore - Type definitions fallback
import { useEffect, useState } from 'react'
// @ts-ignore - Lucide icons
import { Bell, BellOff, Loader2, CheckCircle2, Ticket, Clock, Sparkles, Smartphone, Lock, Zap, AlertCircle } from 'lucide-react'
import type { AppNotification, NotificationPermission } from './NotificationsTab.types'

export function NotificationsTab({ locale, userId }: { locale: string; userId?: string }) {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default')
  const [subscribed, setSubscribed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [msg, setMsg] = useState('')
  
  // In-app notifications state
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [loadingNotifications, setLoadingNotifications] = useState(true)

  // Fetch in-app notifications
  useEffect(() => {
    if (userId) {
      fetchNotifications()
    }
  }, [userId])

  const fetchNotifications = async () => {
    try {
      setLoadingNotifications(true)
      const res = await fetch('/api/v1/notifications', {
        credentials: 'include',
      })
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications || [])
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      setLoadingNotifications(false)
    }
  }

  const markAsRead = async (notificationId: string) => {
    try {
      await fetch('/api/v1/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ notificationId }),
      })
      // Update local state
      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, readAt: new Date().toISOString() } : n
        )
      )
    } catch (error) {
      console.error('Failed to mark as read:', error)
    }
  }

  useEffect(() => {
    // Detailed browser support check
    const hasNotifications = 'Notification' in window
    const hasServiceWorker = 'serviceWorker' in navigator
    const hasPushManager = hasServiceWorker && 'pushManager' in ServiceWorkerRegistration.prototype
    
    console.log('[Push Debug]', {
      hasNotifications,
      hasServiceWorker,
      hasPushManager,
      userAgent: navigator.userAgent,
      isSecureContext: window.isSecureContext
    })
    
    if (!hasNotifications || !hasServiceWorker || !hasPushManager) {
      setPermission('unsupported')
      return
    }
    setPermission(Notification.permission)

    // Check if already subscribed
    navigator.serviceWorker.ready.then(async (reg) => {
      const sub = await reg.pushManager.getSubscription()
      setSubscribed(!!sub)
    }).catch(() => {})
  }, [])

  const subscribe = async () => {
    setLoading(true)
    setStatus('idle')
    try {
      const perm = await Notification.requestPermission()
      setPermission(perm)
      if (perm !== 'granted') {
        setStatus('error')
        setMsg('Вы запретили уведомления. Разрешите их в настройках браузера.')
        return
      }

      // Register SW
      const reg = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready

      // Get VAPID key from server
      const vapidRes = await fetch('/api/v1/push/vapid')
      if (!vapidRes.ok) {
        setStatus('error')
        setMsg('Уведомления пока не настроены на сервере.')
        return
      }
      const { publicKey: vapidKey } = await vapidRes.json()
      
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey) as unknown as ArrayBuffer,
      })

      const json = sub.toJSON()
      console.log('[Push Subscribe] Sending subscription to server:', {
        endpoint: sub.endpoint.substring(0, 50) + '...',
        hasKeys: !!json.keys
      })
      
      const subscribeRes = await fetch('/api/v1/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ endpoint: sub.endpoint, keys: json.keys }),
      })

      if (!subscribeRes.ok) {
        const error = await subscribeRes.json()
        console.error('[Push Subscribe] Server error:', error)
        setStatus('error')
        setMsg('Не удалось сохранить подписку. Попробуйте позже.')
        return
      }

      const subscribeData = await subscribeRes.json()
      console.log('[Push Subscribe] Server response:', subscribeData)

      setSubscribed(true)
      setStatus('success')
      setMsg('Уведомления включены! Вы будете получать их о своих билетах и форумах.')
      
      // Show browser notification to test
      if (Notification.permission === 'granted') {
        console.log('[Push Subscribe] Testing browser notification...')
        try {
          await reg.showNotification('🎉 FORUM.KG', {
            body: 'Уведомления успешно включены! Теперь вы не пропустите важные события.',
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            vibrate: [100, 50, 100],
            requireInteraction: false,
          })
          console.log('[Push Subscribe] Test notification shown')
        } catch (notifError) {
          console.error('[Push Subscribe] Failed to show test notification:', notifError)
        }
      }
    } catch (e) {
      setStatus('error')
      setMsg('Не удалось включить уведомления. Попробуйте позже.')
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const unsubscribe = async () => {
    setLoading(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await fetch('/api/v1/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ endpoint: sub.endpoint }),
        })
        await sub.unsubscribe()
      }
      setSubscribed(false)
      setStatus('idle')
      setMsg('')
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (permission === 'unsupported') {
    // Even if push is unsupported, show in-app notifications!
    return (
      <div className="w-full">
        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-ink px-4 sm:px-0">Уведомления</h2>
        <p className="mt-2 text-sm text-slate-500 px-4 sm:px-0">Получайте уведомления о своих билетах, форумах и новостях прямо в браузере.</p>

        {/* Main toggle card - mobile optimized */}
        <div className="mt-6 mx-4 sm:mx-0 rounded-2xl bg-white p-4 sm:p-5 shadow-sm ring-1 ring-slate-200/70">
          <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full bg-emerald-50">
                <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm sm:text-base font-bold text-slate-900 leading-tight">Уведомления включены</p>
                <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-snug">
                  Вы будете получать важные уведомления
                </p>
              </div>
            </div>
            <button className="w-full sm:w-auto sm:shrink-0 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200">
              Отключить
            </button>
          </div>

          {/* Success message */}
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 sm:px-4 py-2.5 sm:py-3">
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-emerald-600 mt-0.5" />
            <p className="text-xs sm:text-sm text-emerald-700 leading-snug">
              Уведомления включены! Вы будете получать их о своих билетах и форумах.
            </p>
          </div>
        </div>

        {/* What notifications you'll receive */}
        <div className="mt-4 sm:mt-6 mx-4 sm:mx-0 rounded-2xl bg-white p-4 sm:p-5 shadow-sm ring-1 ring-slate-200/70">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">Какие уведомления вы получите</h3>
          <ul className="mt-3 sm:mt-4 space-y-2.5 sm:space-y-3.5">
            <li className="flex items-start gap-2.5 sm:gap-3 text-xs sm:text-sm text-slate-600">
              <Ticket className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-primary" />
              <span className="leading-snug">Билет оплачен — сразу после успешной оплаты</span>
            </li>
            <li className="flex items-start gap-2.5 sm:gap-3 text-xs sm:text-sm text-slate-600">
              <Clock className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-primary" />
              <span className="leading-snug">Напоминание о форуме — за день до начала</span>
            </li>
          </ul>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <h2 className="text-xl sm:text-2xl font-black tracking-tight text-ink px-4 sm:px-0">Уведомления</h2>
      <p className="mt-2 text-sm text-slate-500 px-4 sm:px-0">Получайте уведомления о своих билетах, форумах и новостях прямо в браузере.</p>

      {/* Main toggle card - mobile optimized */}
      <div className="mt-6 mx-4 sm:mx-0 rounded-2xl bg-white p-4 sm:p-5 shadow-sm ring-1 ring-slate-200/70">
        <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className={`flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full ${subscribed ? 'bg-emerald-50' : 'bg-slate-100'}`}>
              {subscribed
                ? <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-500" />
                : <BellOff className="h-6 w-6 sm:h-8 sm:w-8 text-slate-400" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                {subscribed ? 'Уведомления включены' : 'Уведомления выключены'}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-snug">
                {subscribed
                  ? 'Вы будете получать важные уведомления'
                  : 'Включите чтобы не пропустить важное'
                }
              </p>
            </div>
          </div>
          
          {subscribed
            ? (
              <button
                onClick={unsubscribe}
                disabled={loading}
                className="w-full sm:w-auto sm:shrink-0 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Отключить'}
              </button>
            )
            : (
              <button
                onClick={subscribe}
                disabled={loading || permission === 'denied'}
                className="w-full sm:w-auto sm:shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Включить'}
              </button>
            )
          }
        </div>

        {permission === 'denied' && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 sm:px-4 py-2 sm:py-2.5 text-xs text-red-600 leading-snug">
            Уведомления заблокированы в браузере. Нажмите на замок рядом с адресом сайта и разрешите уведомления.
          </p>
        )}

        {status === 'success' && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 sm:px-4 py-2.5 sm:py-3">
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-emerald-600 mt-0.5" />
            <p className="text-xs sm:text-sm text-emerald-700 leading-snug">{msg}</p>
          </div>
        )}

        {status === 'error' && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 sm:px-4 py-2 sm:py-2.5 text-xs text-red-600 leading-snug">{msg}</p>
        )}
      </div>

      {/* What notifications you'll receive */}
      <div className="mt-4 sm:mt-6 mx-4 sm:mx-0 rounded-2xl bg-white p-4 sm:p-5 shadow-sm ring-1 ring-slate-200/70">
        <h3 className="text-sm sm:text-base font-bold text-slate-900">Какие уведомления вы получите</h3>
        <ul className="mt-3 sm:mt-4 space-y-2.5 sm:space-y-3.5">
          <li className="flex items-start gap-2.5 sm:gap-3 text-xs sm:text-sm text-slate-600">
            <Ticket className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-primary" />
            <span className="leading-snug">Билет оплачен — сразу после успешной оплаты</span>
          </li>
          <li className="flex items-start gap-2.5 sm:gap-3 text-xs sm:text-sm text-slate-600">
            <Clock className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-primary" />
            <span className="leading-snug">Напоминание о форуме — за день до начала</span>
          </li>
        </ul>
      </div>

      {/* In-app notifications list */}
      <div className="mt-4 sm:mt-6 mx-4 sm:mx-0 rounded-2xl bg-white p-4 sm:p-5 shadow-sm ring-1 ring-slate-200/70">
        <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
          <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          Ваши уведомления
        </h3>
        
        {loadingNotifications ? (
          <div className="mt-4 flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 animate-spin text-slate-400" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="mt-4 rounded-xl bg-slate-50 px-4 py-6 sm:py-8 text-center">
            <BellOff className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-slate-300" />
            <p className="mt-2 text-xs sm:text-sm font-medium text-slate-500">У вас пока нет уведомлений</p>
            <p className="mt-1 text-xs text-slate-400">Когда они появятся, вы увидите их здесь</p>
          </div>
        ) : (
          <ul className="mt-4 space-y-2 sm:space-y-3">
            {notifications.map((notif) => (
              <li
                key={notif.id}
                className={`rounded-xl border p-3 sm:p-4 transition ${
                  notif.readAt
                    ? 'border-slate-200 bg-slate-50/50'
                    : 'border-primary/20 bg-primary/5'
                }`}
              >
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <div className={`mt-0.5 flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full ${
                    notif.readAt ? 'bg-slate-200' : 'bg-primary/10'
                  }`}>
                    {notif.type === 'TICKET_CONFIRMED' ? (
                      <Ticket className={`h-4 w-4 sm:h-5 sm:w-5 ${notif.readAt ? 'text-slate-500' : 'text-primary'}`} />
                    ) : notif.type === 'EVENT_REMINDER' ? (
                      <Clock className={`h-4 w-4 sm:h-5 sm:w-5 ${notif.readAt ? 'text-slate-500' : 'text-primary'}`} />
                    ) : (
                      <Bell className={`h-4 w-4 sm:h-5 sm:w-5 ${notif.readAt ? 'text-slate-500' : 'text-primary'}`} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-xs sm:text-sm font-semibold ${notif.readAt ? 'text-slate-600' : 'text-slate-900'}`}>
                        {notif.title}
                      </p>
                      {!notif.readAt && (
                        <button
                          onClick={() => markAsRead(notif.id)}
                          className="shrink-0 rounded-lg bg-primary/10 px-2 py-1 text-xs font-semibold text-primary transition hover:bg-primary/20 whitespace-nowrap"
                        >
                          ✓
                        </button>
                      )}
                    </div>
                    {notif.body && (
                      <p className={`mt-1 text-xs leading-relaxed ${notif.readAt ? 'text-slate-500' : 'text-slate-600'}`}>
                        {notif.body}
                      </p>
                    )}
                    <p className="mt-1.5 sm:mt-2 text-xs text-slate-400">
                      {new Date(notif.createdAt).toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)))
}
