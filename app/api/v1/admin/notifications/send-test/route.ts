import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { sendBulkPushNotification } from '@/lib/push/notifications'
import { NotificationType } from '@prisma/client'
import { verifyAdminSession } from '@/lib/auth/middleware'

/**
 * POST /api/v1/admin/notifications/send-test
 * Отправка тестового уведомления всем пользователям (только для администраторов)
 */
export async function POST(request: NextRequest) {
  try {
    // Проверка прав администратора
    const adminCheck = await verifyAdminSession(request)
    if (!adminCheck.isValid || !adminCheck.user) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const {
      title = '🎉 Тестовое уведомление от администрации',
      message = 'Привет! Это тестовое сообщение для всех пользователей FORUM.KG. Система уведомлений работает корректно! ✅',
      link = '/ru/account',
    } = body

    // 1. Получить всех пользователей
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        preferredLocale: true,
      },
    })

    if (allUsers.length === 0) {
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

    // 3. Отправить Push-уведомления
    const pushSent = await sendBulkPushNotification(title, message, link, false)

    // 4. Вернуть результаты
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
    console.error('Error sending test notifications:', error)
    return NextResponse.json(
      {
        error: 'Failed to send test notifications',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
