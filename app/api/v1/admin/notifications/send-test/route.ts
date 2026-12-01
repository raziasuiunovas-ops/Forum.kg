import { NextRequest, NextResponse } from 'next/server'
import { requireManager } from '@/lib/auth/middleware'
import { sendBulkPushNotification } from '@/lib/push/notifications'
import { prisma } from '@/lib/db'
import { NotificationType, Prisma } from '@prisma/client'

/**
 * POST /api/v1/admin/notifications/send-test
 * Send test notification to all users (including admin)
 */
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireManager(request)
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const body = await request.json()
    const { title, message } = body

    if (!title || !message) {
      return NextResponse.json(
        { error: 'Title and message are required' },
        { status: 400 }
      )
    }

    console.log('[Admin Test Notification] Starting bulk send...')
    console.log('[Admin Test Notification] Title:', title)
    console.log('[Admin Test Notification] Message:', message)

    // Get ALL users (including admin and users without push subscriptions)
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        preferredLocale: true,
      },
    })

    console.log(`[Admin Test Notification] Found ${allUsers.length} total users`)

    // Create in-app notifications for ALL users
    // @ts-ignore - TypeScript cache issue, SYSTEM exists in Prisma schema
    const notificationType = 'SYSTEM'
    
    const notificationsCreated = await prisma.$transaction(
      allUsers.map((user) =>
        prisma.notification.create({
          data: {
            userId: user.id,
            // @ts-ignore
            type: notificationType,
            locale: user.preferredLocale || 'RU',
            title: title,
            body: message,
          },
        })
      )
    )

    console.log(`[Admin Test Notification] Created ${notificationsCreated.length} in-app notifications`)

    // Send Web Push notifications (only to users with push enabled)
    let pushSent = 0
    try {
      pushSent = await sendBulkPushNotification(title, message, '/ru/account', false)
      console.log(`[Admin Test Notification] Sent ${pushSent} push notifications`)
    } catch (error) {
      console.error('[Admin Test Notification] Push send error:', error)
    }

    return NextResponse.json({
      success: true,
      inAppNotifications: notificationsCreated.length,
      pushNotifications: pushSent,
      totalUsers: allUsers.length,
    })
  } catch (error) {
    console.error('[Admin Test Notification] Error:', error)
    return NextResponse.json(
      {
        error: 'Failed to send test notification',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
