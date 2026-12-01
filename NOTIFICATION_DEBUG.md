# 🔍 Диагностика проблем с уведомлениями

## Проверьте ДВА типа уведомлений:

### 1. ✅ Уведомления В ПРИЛОЖЕНИИ (всегда должны работать)
- Откройте: `https://forum-kg-ten.vercel.app/ru/account`
- Перейдите во вкладку "Уведомления" (🔔)
- **Если уведомление там есть** → система работает!
- **Если нет** → проблема с базой данных или API

### 2. 📱 PUSH-уведомления (требуют настройки)
- Это всплывающие уведомления на телефоне/компьютере
- Работают даже когда сайт закрыт
- **Требуют**:
  - Разрешение в браузере
  - Включение в настройках профиля
  - Настроенные VAPID ключи

---

## 📋 Пошаговая проверка:

### ШАГ 1: Проверьте уведомление В ПРИЛОЖЕНИИ

1. Откройте админ-панель (4 клика по логотипу)
2. Перейдите в "Уведомления"
3. Заполните заголовок и текст
4. Нажмите "Отправить всем СЕЙЧАС"
5. **Откройте новую вкладку**: `https://forum-kg-ten.vercel.app/ru/account`
6. Перейдите во вкладку "Уведомления" (🔔)
7. **Уведомление должно быть там!**

✅ Если видите уведомление → API работает!  
❌ Если нет → смотрите логи Vercel

---

### ШАГ 2: Включите Push-уведомления

#### В профиле на сайте:
1. Откройте: `https://forum-kg-ten.vercel.app/ru/account`
2. Вкладка "Уведомления"
3. Включите переключатели:
   - ✅ "Анонсы новых форумов"
   - ✅ "Напоминания о событиях"
4. Нажмите **"Включить уведомления"**

#### В браузере:
5. Браузер спросит: **"Разрешить уведомления?"**
6. Нажмите **"Разрешить"** / **"Allow"**

---

### ШАГ 3: Проверьте VAPID ключи на Vercel

1. Откройте: https://vercel.com/raziasuiunovas-opss-projects/forum-kg-ten
2. Settings → Environment Variables
3. Проверьте наличие:

```
NEXT_PUBLIC_VAPID_PUBLIC_KEY=BDT...
VAPID_PRIVATE_KEY=abc...
VAPID_EMAIL=mailto:admin@forum.kg
```

❌ **Если ключей нет** → Push не будут работать!  
✅ **Если есть** → всё готово

---

### ШАГ 4: Проверьте логи Vercel

1. Откройте: https://vercel.com/raziasuiunovas-opss-projects/forum-kg-ten/logs
2. Выберите "Functions" → найдите `/api/v1/admin/notifications/send-test`
3. Смотрите логи:

```
[Admin Test Notification] Starting...
[Admin Test Notification] Admin verified: forumadmin282@forum.kg
[Admin Test Notification] Found users: 5
[Admin Test Notification] Created notifications: 5
[Admin Test Notification] Sending push notifications...
[sendPushToUser] Starting for user: ...
[sendPushToUser] Found subscriptions: 1
[sendPushToUser] Subscription 1 sent successfully
[Admin Test Notification] Push sent: 3
```

Смотрите на строки:
- **"Found users: X"** → сколько пользователей в системе
- **"Created notifications: X"** → создано уведомлений в приложении
- **"Found subscriptions: X"** → есть ли push-подписки
- **"Push sent: X"** → отправлено push-уведомлений

---

## 🐛 Типичные проблемы:

### Проблема: "Мне не пришло push-уведомление"

**Возможные причины:**

1. ❌ **Не включены уведомления в профиле**
   - Решение: `/ru/account` → Уведомления → Включить переключатели

2. ❌ **Не разрешены в браузере**
   - Решение: Настройки браузера → Уведомления → Разрешить для forum-kg-ten.vercel.app

3. ❌ **VAPID ключи не настроены на Vercel**
   - Решение: Добавить переменные окружения в Vercel
   - Генерация ключей: `npx web-push generate-vapid-keys`

4. ❌ **Нет активной push-подписки**
   - Решение: Нажмите "Включить уведомления" в профиле снова

5. ❌ **Браузер не поддерживает Web Push**
   - Safari на iOS < 16.4 не поддерживает
   - Решение: Используйте Chrome, Firefox или Safari 16.4+

---

## ✅ Быстрая проверка через консоль браузера:

Откройте консоль (F12) на странице `/ru/account` и выполните:

```javascript
// Проверка: есть ли разрешение на уведомления?
console.log('Notification permission:', Notification.permission)
// Должно быть: "granted"

// Проверка: есть ли service worker?
navigator.serviceWorker.getRegistrations().then(regs => {
  console.log('Service workers:', regs.length)
  regs.forEach(reg => console.log('SW:', reg.scope))
})
// Должно быть хотя бы 1

// Проверка: есть ли push-подписка?
navigator.serviceWorker.ready.then(reg => {
  reg.pushManager.getSubscription().then(sub => {
    console.log('Push subscription:', sub ? '✅ Есть' : '❌ Нет')
    if (sub) console.log('Endpoint:', sub.endpoint)
  })
})
```

---

## 📞 Нужна помощь?

1. **Скриншот админ-панели** после отправки (где показана статистика)
2. **Скриншот вкладки "Уведомления"** в `/ru/account`
3. **Логи из Vercel** (Functions → последний запрос)
4. **Результат проверки** из консоли браузера (см. выше)

Это поможет понять, на каком этапе проблема! 🔍
