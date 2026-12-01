import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { sendBulkPushNotification } from '@/lib/push/notifications'
import { NotificationType } from '@prisma/client'
import { requireAuth } from '@/lib/auth/middleware'

/**
 * POST /api/v1/admin/notifications/send-test
 * Отправка тестового уведомления всем пользователям (только для администраторов)
 */
export async function POST(request: NextRequest) {
  console.log('[Admin Test Notification] Starting...')
  
  try {
    // Проверка прав администратора
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) {
      console.log('[Admin Test Notification] Unauthorized access attempt')
      return authResult
    }

    const { user } = authResult
    
    // Check if user is admin
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER') {
      console.log('[Admin Test Notification] Non-admin user attempted access:', user.email)
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      )
    }

    console.log('[Admin Test Notification] Admin verified:', user.email)

    const body = await request.json()
    const {
      title = '🎉 Тестовое уведомление от администрации',
      message = 'Привет! Это тестовое сообщение для всех пользователей FORUM.KG. Система уведомлений работает корректно! ✅',
      link = '/ru/account',
    } = body

    console.log('[Admin Test Notification] Payload:', { title, message: message.substring(0, 50), link })

    // 1. Получить всех пользователей
    console.log('[Admin Test Notification] Fetching all users...')
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        preferredLocale: true,
      },
    })

    console.log('[Admin Test Notification] Found users:', allUsers.length)

    if (allUsers.length === 0) {
      console.log('[Admin Test Notification] No users in system')
      return NextResponse.json({
        success: true,
        message: 'No users found in the system',
        stats: {
          totalUsers: 0,
          notificationsCreated: 0,
          pushNotificationsSent: 0,
        },
      })
    }

    // 2. Создать уведомления в приложении для ВСЕХ пользователей
    console.log('[Admin Test Notification] Creating in-app notifications...')
    const notificationsCreated = await prisma.$transaction(
      allUsers.map((user) =>
        prisma.notification.create({
          data: {
            userId: user.id,
            type: NotificationType.SYSTEM,
            locale: user.preferredLocale || 'RU',
            title: title,
            body: message,
          },
        })
      )
    )

    console.log('[Admin Test Notification] Created notifications:', notificationsCreated.length)

    // 3. Отправить Push-уведомления
    console.log('[Admin Test Notification] Sending push notifications...')
    const pushSent = await sendBulkPushNotification(title, message, link, false)

    console.log('[Admin Test Notification] Push sent:', pushSent)

    // 4. Вернуть результаты
    console.log('[Admin Test Notification] Success! Returning results...')
    return NextResponse.json({
      success: true,
      message: 'Test notifications sent successfully',
      stats: {
        totalUsers: allUsers.length,
        notificationsCreated: notificationsCreated.length,
        pushNotificationsSent: pushSent,
      },
      recipients: allUsers.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.firstName || user.email,
      })),
    })
  } catch (error) {
    console.error('[Admin Test Notification] Error:', error)
    return NextResponse.json(
      {
        error: 'Failed to send test notifications',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
