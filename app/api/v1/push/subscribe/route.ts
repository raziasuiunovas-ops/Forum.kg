import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { prisma } from '@/lib/db'
import { requireAuth } from '@/lib/auth/middleware'
import { sendWelcomePush } from '@/lib/push/notifications'

/**
 * POST /api/v1/push/subscribe
 * Subscribe user to push notifications
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(request)
    if (auth instanceof NextResponse) {
      return auth
    }

    const { userId } = auth.user
    
    const body = await request.json()
    const { endpoint, keys } = body

    if (
      typeof endpoint !== 'string'
      || typeof keys?.p256dh !== 'string'
      || typeof keys?.auth !== 'string'
    ) {
      return NextResponse.json(
        { error: 'Invalid subscription data' },
        { status: 400 }
      )
    }

    const endpointHash = createHash('sha256').update(endpoint).digest('hex')

    // Check if subscription already exists
    const existing = await prisma.pushSubscription.findUnique({
      where: { endpointHash },
    })

    if (existing) {
      // Update if ownership changed
      if (existing.userId !== userId) {
        await prisma.pushSubscription.update({
          where: { endpointHash },
          data: { userId },
        })
      }
      
      // Send welcome push even for existing
      try {
        await sendWelcomePush(userId)
      } catch (error) {
        console.error('[Push Subscribe API] Failed to send welcome push:', error)
      }
      
      return NextResponse.json({ success: true, existed: true })
    }

    // Create new subscription
    await prisma.pushSubscription.create({
      data: {
        userId,
        endpoint,
        endpointHash,
        p256dh: keys.p256dh,
        auth: keys.auth,
      },
    })

    // Send welcome notification
    try {
      await sendWelcomePush(userId)
    } catch (error) {
      console.error('[Push Subscribe API] Failed to send welcome push:', error)
      // Don't fail the subscription if welcome push fails
    }

    return NextResponse.json({ success: true, existed: false })
  } catch (error) {
    console.error('[Push Subscribe API] Error:', error)
    return NextResponse.json(
      { error: 'Failed to subscribe to push notifications', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/v1/push/subscribe
 * Unsubscribe from push notifications
 */
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAuth(request)
    if (auth instanceof NextResponse) {
      return auth
    }

    const { userId } = auth.user
    const body = await request.json()
    const { endpoint } = body

    if (!endpoint) {
      return NextResponse.json(
        { error: 'Endpoint is required' },
        { status: 400 }
      )
    }

    // Delete subscription (only if belongs to user)
    await prisma.pushSubscription.deleteMany({
      where: {
        endpoint,
        userId,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Push Unsubscribe] Error:', error)
    return NextResponse.json(
      { error: 'Failed to unsubscribe from push notifications' },
      { status: 500 }
    )
  }
}
