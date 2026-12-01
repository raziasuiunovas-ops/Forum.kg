/**
 * Скрипт для проверки статуса уведомлений пользователя
 * Запуск: npx tsx scripts/check-user-notifications.ts <email>
 */

import { prisma } from '../lib/db'

async function main() {
  const email = process.argv[2]
  
  if (!email) {
    console.error('❌ Укажите email пользователя')
    console.log('Использование: npx tsx scripts/check-user-notifications.ts user@example.com')
    process.exit(1)
  }

  console.log(`\n🔍 Проверка статуса уведомлений для: ${email}\n`)

  const user = await prisma.user.findFirst({
    where: {
      email: email,
    },
    include: {
      pushSubscriptions: true,
      notifications: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  })

  if (!user) {
    console.log('❌ Пользователь не найден')
    return
  }

  console.log('═══════════════════════════════════════')
  console.log('👤 ИНФОРМАЦИЯ О ПОЛЬЗОВАТЕЛЕ')
  console.log('═══════════════════════════════════════')
  console.log(`ID: ${user.id}`)
  console.log(`Имя: ${user.firstName || '(не указано)'}`)
  console.log(`Email: ${user.email}`)
  console.log(`Роль: ${user.role}`)
  console.log(`Язык: ${user.preferredLocale || 'RU'}`)
  console.log()

  console.log('═══════════════════════════════════════')
  console.log('🔔 НАСТРОЙКИ УВЕДОМЛЕНИЙ')
  console.log('═══════════════════════════════════════')
  console.log(`Анонсы форумов: ${user.announcementsPushEnabled ? '✅ Включены' : '❌ Выключены'}`)
  console.log(`Напоминания о событиях: ${user.remindersPushEnabled ? '✅ Включены' : '❌ Выключены'}`)
  console.log()

  console.log('═══════════════════════════════════════')
  console.log('📱 PUSH-ПОДПИСКИ')
  console.log('═══════════════════════════════════════')
  
  if (user.pushSubscriptions.length === 0) {
    console.log('❌ Нет активных подписок')
    console.log('   Пользователь не включал push-уведомления в браузере')
  } else {
    console.log(`✅ Активных подписок: ${user.pushSubscriptions.length}`)
    user.pushSubscriptions.forEach((sub, i) => {
      console.log(`\n   Подписка ${i + 1}:`)
      console.log(`   • ID: ${sub.id}`)
      console.log(`   • Endpoint: ${sub.endpoint.substring(0, 60)}...`)
      console.log(`   • Создана: ${sub.createdAt.toLocaleString('ru-RU')}`)
    })
  }
  console.log()

  console.log('═══════════════════════════════════════')
  console.log('📬 ПОСЛЕДНИЕ УВЕДОМЛЕНИЯ')
  console.log('═══════════════════════════════════════')
  
  if (user.notifications.length === 0) {
    console.log('📭 Нет уведомлений')
  } else {
    user.notifications.forEach((notif, i) => {
      console.log(`\n${i + 1}. ${notif.isRead ? '✓' : '○'} ${notif.title}`)
      console.log(`   Текст: ${notif.body?.substring(0, 60)}${notif.body && notif.body.length > 60 ? '...' : ''}`)
      console.log(`   Тип: ${notif.type}`)
      console.log(`   Создано: ${notif.createdAt.toLocaleString('ru-RU')}`)
    })
  }
  console.log()

  console.log('═══════════════════════════════════════')
  console.log('💡 РЕКОМЕНДАЦИИ')
  console.log('═══════════════════════════════════════')
  
  const issues = []
  if (!user.announcementsPushEnabled) {
    issues.push('⚠️  Анонсы форумов выключены в настройках')
  }
  if (user.pushSubscriptions.length === 0) {
    issues.push('⚠️  Нет push-подписок — нужно разрешить уведомления в браузере')
  }
  
  if (issues.length === 0) {
    console.log('✅ Всё настроено правильно!')
    console.log('   Push-уведомления должны приходить')
  } else {
    issues.forEach(issue => console.log(issue))
  }
  console.log()

  // Проверка VAPID ключей
  console.log('═══════════════════════════════════════')
  console.log('🔑 VAPID КОНФИГУРАЦИЯ (сервер)')
  console.log('═══════════════════════════════════════')
  console.log(`Public Key: ${process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ? '✅ Настроен' : '❌ Отсутствует'}`)
  console.log(`Private Key: ${process.env.VAPID_PRIVATE_KEY ? '✅ Настроен' : '❌ Отсутствует'}`)
  console.log(`Email: ${process.env.VAPID_EMAIL || 'mailto:admin@forum.kg'}`)
  
  if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    console.log('\n⚠️  VAPID ключи не настроены!')
    console.log('   Push-уведомления не будут работать')
    console.log('   Настройте их в переменных окружения Vercel')
  }
  console.log()
}

main()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(() => {
    prisma.$disconnect()
  })
