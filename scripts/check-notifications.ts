/**
 * Проверка уведомлений в базе данных
 */

import { prisma } from '../lib/db'

async function main() {
  console.log('🔍 Проверка уведомлений в базе данных...\n')

  const notifications = await prisma.notification.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: {
      user: {
        select: {
          email: true,
          firstName: true,
        },
      },
    },
  })

  console.log(`📊 Найдено уведомлений: ${notifications.length}\n`)

  if (notifications.length === 0) {
    console.log('⚠️  Нет уведомлений в базе данных')
    return
  }

  console.log('📱 Последние 10 уведомлений:\n')
  notifications.forEach((n, i) => {
    console.log(`${i + 1}. ${n.title}`)
    console.log(`   Получатель: ${n.user.firstName || n.user.email}`)
    console.log(`   Создано: ${n.createdAt}`)
    console.log(`   Прочитано: ${n.readAt ? 'Да' : 'Нет'}`)
    console.log(`   ID: ${n.id}`)
    console.log('')
  })

  // Подсчет статистики
  const total = await prisma.notification.count()
  const unread = await prisma.notification.count({ where: { readAt: null } })
  
  console.log('═══════════════════════════════════════')
  console.log(`📊 Всего уведомлений: ${total}`)
  console.log(`📬 Непрочитанных: ${unread}`)
  console.log('═══════════════════════════════════════')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
