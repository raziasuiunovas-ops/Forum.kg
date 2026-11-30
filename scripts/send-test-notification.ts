/**
 * Скрипт для отправки тестового уведомления всем пользователям
 * Запуск: npx tsx scripts/send-test-notification.ts
 */

import { prisma } from '../lib/db'
import { sendBulkPushNotification } from '../lib/push/notifications'
import { NotificationType } from '@prisma/client'

async function main() {
  console.log('🔔 Отправка тестового уведомления всем пользователям...\n')

  const title = '🎉 Тестовое уведомление от администрации'
  const message = 'Привет! Это тестовое сообщение для всех пользователей FORUM.KG. Система уведомлений работает корректно! ✅'

  try {
    // 1. Получить всех пользователей
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        preferredLocale: true,
      },
    })

    console.log(`📊 Найдено пользователей: ${allUsers.length}\n`)

    if (allUsers.length === 0) {
      console.log('⚠️  Нет пользователей в системе')
      return
    }

    // 2. Создать уведомления в приложении для ВСЕХ пользователей
    console.log('💾 Создание уведомлений в базе данных...')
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

    console.log(`✅ Создано ${notificationsCreated.length} уведомлений в приложении\n`)

    // 3. Отправить Push-уведомления
    console.log('📱 Отправка Push-уведомлений...')
    const pushSent = await sendBulkPushNotification(title, message, '/ru/account', false)
    console.log(`✅ Отправлено ${pushSent} push-уведомлений\n`)

    // 4. Вывести результаты
    console.log('═══════════════════════════════════════')
    console.log('✅ РЕЗУЛЬТАТЫ ОТПРАВКИ:')
    console.log('═══════════════════════════════════════')
    console.log(`📊 Всего пользователей: ${allUsers.length}`)
    console.log(`📱 Уведомления в приложении: ${notificationsCreated.length}`)
    console.log(`🔔 Push-уведомления: ${pushSent}`)
    console.log('═══════════════════════════════════════\n')

    // 5. Показать список пользователей
    console.log('👥 Список получателей:')
    allUsers.forEach((user, i) => {
      console.log(`  ${i + 1}. ${user.firstName || user.email} (${user.email})`)
    })

    console.log('\n🎉 Готово! Проверьте уведомления в личном кабинете:')
    console.log('   https://forum-kg-ten.vercel.app/ru/account\n')
  } catch (error) {
    console.error('❌ Ошибка:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

main()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
