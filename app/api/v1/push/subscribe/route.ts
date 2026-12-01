import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAuth } from '@/lib/auth/middleware'
import { sendWelcomePush } from '@/lib/push/notifications'

/**
 * POST /api/v1/push/subscribe
 * Subscribe user to push notifications
 */
export async function POST(request: NextRequest) {
  console.log('[Push Subscribe API] Starting...')
  try {
    const auth = await requireAuth(request)
    if (auth instanceof NextResponse) {
      console.log('[Push Subscribe API] Auth failed')
      return auth
    }

    const { userId } = auth.user
    console.log('[Push Subscribe API] User authenticated:', userId)
    
    const body = await request.json()
    const { endpoint, keys } = body

    console.log('[Push Subscribe API] Received subscription:', {
      endpoint: endpoint?.substring(0, 50) + '...',
      hasP256dh: !!keys?.p256dh,
      hasAuth: !!keys?.auth
    })

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      console.error('[Push Subscribe API] Invalid subscription data')
      return NextResponse.json(
        { error: 'Invalid subscription data' },
        { status: 400 }
      )
    }

    // Check if subscription already exists
    const existing = await prisma.pushSubscription.findUnique({
      where: { endpoint },
    })

    if (existing) {
      console.log('[Push Subscribe API] Subscription exists, updating...')
      // Update if ownership changed
      if (existing.userId !== userId) {
        await prisma.pushSubscription.update({
          where: { endpoint },
          data: { userId },
        })
        console.log('[Push Subscribe API] Updated ownership')
      }
      
      // Send welcome push even for existing
      console.log('[Push Subscribe API] Sending welcome push to existing subscriber...')
      try {
        await sendWelcomePush(userId)
        console.log('[Push Subscribe API] Welcome push sent successfully')
      } catch (error) {
        console.error('[Push Subscribe API] Failed to send welcome push:', error)
      }
      
      return NextResponse.json({ success: true, existed: true })
    }

    // Create new subscription
    console.log('[Push Subscribe API] Creating new subscription...')
    await prisma.pushSubscription.create({
      data: {
        userId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      },
    })
    console.log('[Push Subscribe API] Subscription created in DB')

    // Send welcome notification
    console.log('[Push Subscribe API] Sending welcome push to new subscriber...')
    try {
      await sendWelcomePush(userId)
      console.log('[Push Subscribe API] Welcome push sent successfully!')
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
