'use client'

import { useEffect, useState } from 'react'
import { Bell, BellOff, Loader2, CheckCircle2, Ticket, Clock, Sparkles, Smartphone, Lock, Zap, AlertCircle } from 'lucide-react'

type NotificationPermission = 'default' | 'granted' | 'denied'

interface AppNotification {
  id: string
  title: string
  body: string
  createdAt: string
  readAt: string | null
  type: string
}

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
      await fetch('/api/v1/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ endpoint: sub.endpoint, keys: json.keys }),
      })

      setSubscribed(true)
      setStatus('success')
      setMsg('Уведомления включены! Вы будете получать их о своих билетах и форумах.')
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
      <div className="max-w-full overflow-x-hidden">
        <h2 className="text-2xl font-black tracking-tight text-ink">Уведомления</h2>
        <p className="mt-2 text-sm text-slate-500">Все важные обновления о ваших билетах и форумах.</p>

        {/* In-app notifications list - ALWAYS WORKS */}
        <div className="mt-6 rounded-2xl bg-surface p-6 ring-1 ring-slate-200/70 max-w-full">
          <h3 className="font-bold text-ink">Ваши уведомления</h3>
          
          {loadingNotifications ? (
            <div className="mt-4 flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="mt-4 rounded-xl bg-slate-50 p-6 text-center">
              <Bell className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm text-slate-500">У вас пока нет уведомлений</p>
            </div>
          ) : (
            <div className="mt-4 space-y-3 max-h-96 overflow-y-auto">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => !notif.readAt && markAsRead(notif.id)}
                  className={`cursor-pointer rounded-xl p-4 transition ${
                    notif.readAt
                      ? 'bg-slate-50'
                      : 'bg-primary/5 ring-1 ring-primary/20 hover:bg-primary/10'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {!notif.readAt && (
                      <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold break-words ${notif.readAt ? 'text-slate-600' : 'text-ink'}`}>
                        {notif.title}
                      </p>
                      <p className={`mt-1 text-sm break-words ${notif.readAt ? 'text-slate-500' : 'text-slate-600'}`}>
                        {notif.body}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        {new Date(notif.createdAt).toLocaleString('ru-RU', {
                          day: 'numeric',
                          month: 'long',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info: Push notifications not available, but app notifications work! */}
        <div className="mt-6 rounded-2xl bg-blue-50 p-6 ring-1 ring-blue-200 max-w-full">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-6 w-6 shrink-0 text-blue-600 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-blue-900 break-words">Уведомления работают!</h3>
              <p className="mt-2 text-sm text-blue-700 break-words">
                Все важные уведомления о ваших билетах и форумах появляются здесь в личном кабинете.
                Проверяйте эту страницу регулярно, чтобы не пропустить важную информацию!
              </p>
              <p className="mt-3 text-xs text-blue-600 break-words">
                💡 Добавьте эту страницу в закладки для быстрого доступа
              </p>
            </div>
          </div>
        </div>

        {/* What you'll receive */}
        <div className="mt-6 rounded-2xl bg-surface p-6 ring-1 ring-slate-200/70 max-w-full overflow-x-hidden">
          <h3 className="font-bold text-ink">Какие уведомления вы получите</h3>
          <ul className="mt-4 space-y-3">
            {([
              { icon: Ticket, text: 'Билет оплачен — сразу после успешной оплаты' },
              { icon: Clock, text: 'Напоминание о форуме — за день до начала' },
              { icon: Sparkles, text: 'Новые форумы — когда открывается регистрация' },
            ] as const).map((item, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-slate-600 max-w-full">
                <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <span className="break-words flex-1">{item.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-full overflow-x-hidden">
      <h2 className="text-2xl font-black tracking-tight text-ink">Уведомления</h2>
      <p className="mt-2 text-sm text-slate-500">Получайте уведомления о своих билетах, форумах и новостях прямо в браузере.</p>

      {/* In-app notifications list */}
      <div className="mt-6 rounded-2xl bg-surface p-6 ring-1 ring-slate-200/70 max-w-full">
        <h3 className="font-bold text-ink">Ваши уведомления</h3>
        
        {loadingNotifications ? (
          <div className="mt-4 flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="mt-4 rounded-xl bg-slate-50 p-6 text-center">
            <Bell className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm text-slate-500">У вас пока нет уведомлений</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3 max-h-96 overflow-y-auto">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => !notif.readAt && markAsRead(notif.id)}
                className={`cursor-pointer rounded-xl p-4 transition ${
                  notif.readAt
                    ? 'bg-slate-50'
                    : 'bg-primary/5 ring-1 ring-primary/20 hover:bg-primary/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  {!notif.readAt && (
                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold break-words ${notif.readAt ? 'text-slate-600' : 'text-ink'}`}>
                      {notif.title}
                    </p>
                    <p className={`mt-1 text-sm break-words ${notif.readAt ? 'text-slate-500' : 'text-slate-600'}`}>
                      {notif.body}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      {new Date(notif.createdAt).toLocaleString('ru-RU', {
                        day: 'numeric',
                        month: 'long',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main card */}
      <div className="mt-6 rounded-2xl bg-surface p-6 ring-1 ring-slate-200/70 max-w-full">
        <div className="flex items-center gap-4 max-w-full">
          <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${subscribed ? 'bg-emerald-100' : 'bg-slate-100'}`}>
            {subscribed
              ? <Bell className="h-7 w-7 text-emerald-600" />
              : <BellOff className="h-7 w-7 text-slate-400" />
            }
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-ink break-words">{subscribed ? 'Уведомления включены' : 'Уведомления отключены'}</p>
            <p className="text-sm text-slate-500 break-words">
              {subscribed
                ? 'Вы будете получать важные уведомления'
                : 'Включите чтобы не пропустить ничего важного'
              }
            </p>
          </div>
          {subscribed
            ? (
              <button
                onClick={unsubscribe}
                disabled={loading}
                className="shrink-0 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-200 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Отключить'}
              </button>
            )
            : (
              <button
                onClick={subscribe}
                disabled={loading || permission === 'denied'}
                className="shrink-0 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Включить'}
              </button>
            )
          }
        </div>

        {permission === 'denied' && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600 break-words overflow-wrap-anywhere">
            Уведомления заблокированы в браузере. Нажмите на замок рядом с адресом сайта и разрешите уведомления.
          </p>
        )}

        {status === 'success' && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 break-words overflow-wrap-anywhere">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="break-words">{msg}</span>
          </div>
        )}

        {status === 'error' && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600 break-words overflow-wrap-anywhere">{msg}</p>
        )}
      </div>

      {/* What you'll receive */}
      <div className="mt-6 rounded-2xl bg-surface p-6 ring-1 ring-slate-200/70 max-w-full overflow-x-hidden">
        <h3 className="font-bold text-ink">Какие уведомления вы получите</h3>
        <ul className="mt-4 space-y-3">
          {([
            { icon: Ticket, text: 'Билет оплачен — сразу после успешной оплаты' },
            { icon: Clock, text: 'Напоминание о форуме — за день до начала' },
            { icon: Sparkles, text: 'Новые форумы — когда открывается регистрация' },
          ] as const).map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-slate-600 max-w-full">
              <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <span className="break-words flex-1">{item.text}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* How it works */}
      <div className="mt-6 rounded-2xl bg-gradient-to-br from-primary/5 to-primary/10 p-6 ring-1 ring-primary/20 max-w-full overflow-x-hidden">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary">
            <Bell className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-ink break-words">Уведомления прямо на телефон</h3>
            <p className="mt-2 text-sm text-slate-600 break-words">
              Уведомления приходят через браузер прямо на экран вашего телефона, даже когда браузер закрыт!
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 shrink-0 text-primary" />
                <span className="break-words">Работает на Android и iPhone iOS 16.4+</span>
              </li>
              <li className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-primary" />
                <span className="break-words">Безопасно — стандартная технология браузеров</span>
              </li>
              <li className="flex items-center gap-2">
                <Zap className="h-4 w-4 shrink-0 text-primary" />
                <span className="break-words">Мгновенная доставка без задержек</span>
              </li>
            </ul>
          </div>
        </div>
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
