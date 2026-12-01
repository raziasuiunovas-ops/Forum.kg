'use client'

import { useState } from 'react'
import { Send, Zap } from 'lucide-react'
import { actions, useAdminState, useIsServerDataLoaded } from '@/lib/admin/store'
import { dateTime } from '@/lib/admin/format'
import { useAdminUser } from '../AdminShell'
import { Card, DataTable, DemoBanner, Field, PageHeader, Select, btn, field } from '../ui'
import { api } from '@/lib/client/api'

const TYPES: Record<string, string> = { FORUM_PUBLISHED: 'Новый форум', FORUM_UPDATED: 'Изменение форума', FORUM_CANCELLED: 'Отмена форума', EVENT_REMINDER: 'Напоминание о событии' }

export function Notifications() {
  const s = useAdminState()
  const isServerData = useIsServerDataLoaded()
  const { actor } = useAdminUser()
  const [type, setType] = useState('FORUM_PUBLISHED')
  const [audience, setAudience] = useState('Все пользователи')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [done, setDone] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ inApp: number; push: number; total: number } | null>(null)

  const handleTestSend = async () => {
    if (!title.trim() || !body.trim()) {
      alert('Заполните заголовок и текст')
      return
    }

    setSending(true)
    setResult(null)

    try {
      const res = await api<{
        success: boolean
        message: string
        stats: {
          totalUsers: number
          notificationsCreated: number
          pushNotificationsSent: number
        }
        error?: string
        details?: string
      }>('/api/v1/admin/notifications/send-test', {
        method: 'POST',
        csrf: true,
        body: { title: title.trim(), message: body.trim() },
      })

      console.log('[Test Send] Response:', res)

      if (res.ok && res.data?.success) {
        setResult({
          inApp: res.data.stats.notificationsCreated,
          push: res.data.stats.pushNotificationsSent,
          total: res.data.stats.totalUsers,
        })
        actions.addNotification({ title: title.trim(), audience: 'Все пользователи', type: 'SYSTEM' }, actor)
        setTimeout(() => setResult(null), 10000)
      } else {
        const errorMsg = res.data?.error || res.data?.details || res.data?.message || 'Неизвестная ошибка'
        console.error('[Test Send] Error response:', res.data)
        alert(`Ошибка: ${errorMsg}`)
      }
    } catch (error) {
      console.error('[Test Send] Exception:', error)
      const errorMsg = error instanceof Error ? error.message : String(error)
      alert(`Ошибка при отправке уведомлений: ${errorMsg}`)
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <PageHeader title="Уведомления" text="Рассылки ставятся в очередь и уходят в приложение, Telegram и Web Push. Ошибка доставки не отменяет билеты и оплаты." />
      <DemoBanner forceShow={!isServerData} note="Очередь рассылок (BullMQ) и каналы доставки ещё не подключены, поэтому отправка только записывается в журнал." />
      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[1fr_1.4fr]">
        <Card title="Новая рассылка">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; actions.addNotification({ title: title.trim(), audience, type }, actor); setTitle(''); setBody(''); setDone(true); setTimeout(() => setDone(false), 2500) }}>
            <Field label="Тип"><Select value={type} onChange={setType} options={Object.entries(TYPES).map(([k, v]) => ({ value: k, label: v }))} /></Field>
            <Field label="Аудитория"><Select value={audience} onChange={setAudience} options={[
              { value: 'Все пользователи', label: 'Все пользователи' },
              { value: 'Владельцы билетов выбранного форума', label: 'Владельцы билетов выбранного форума' },
              { value: 'Пользователи с Telegram', label: 'Пользователи с Telegram' },
            ]} /></Field>
            <Field label="Заголовок"><input className={field} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label="Текст" hint="Для каждого пользователя берётся его язык; при отсутствии перевода — русский."><textarea className={`${field} h-24 py-2`} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
            <div className="flex gap-3">
              <button className={btn.primary} type="submit" disabled={!title.trim()}><Send className="h-4 w-4" /> Поставить в очередь</button>
              <button 
                type="button" 
                className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 px-5 text-sm font-bold text-white shadow transition hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed" 
                onClick={handleTestSend}
                disabled={!title.trim() || !body.trim() || sending}
              >
                <Zap className="h-4 w-4" /> 
                {sending ? 'Отправка...' : 'Отправить всем СЕЙЧАС'}
              </button>
            </div>
            {done && <p role="status" className="text-xs font-bold text-emerald-600">Рассылка поставлена в очередь</p>}
            {result && (
              <div className="rounded-lg bg-emerald-50 p-4 text-sm">
                <p className="font-bold text-emerald-800">✅ Уведомления успешно отправлены!</p>
                <ul className="mt-2 space-y-1 text-emerald-700">
                  <li>• Всего пользователей: <strong>{result.total}</strong></li>
                  <li>• Уведомления в приложении: <strong>{result.inApp}</strong></li>
                  <li>• Push-уведомления: <strong>{result.push}</strong></li>
                </ul>
              </div>
            )}
          </form>
        </Card>
        <Card title="История рассылок">
          <DataTable
            rows={s.notifications}
            pageSize={6}
            columns={[
              { key: 't', header: 'Рассылка', cell: (n) => (<div><b className="block text-sm">{n.title}</b><p className="text-xs text-slate-400">{TYPES[n.type] ?? n.type} · {n.audience}</p></div>) },
              { key: 'd', header: 'Когда', cell: (n) => <span className="whitespace-nowrap text-xs">{dateTime(n.at)}</span> },
              { key: 's', header: '✓', className: 'text-center', cell: (n) => <span className="font-bold text-emerald-600 text-sm">{n.sent}</span> },
              { key: 'f', header: '✗', className: 'text-center', cell: (n) => <span className={`text-sm font-bold ${n.failed ? 'text-red-600' : 'text-slate-400'}`}>{n.failed}</span> },
            ]}
          />
        </Card>
      </div>
    </div>
  )
}
