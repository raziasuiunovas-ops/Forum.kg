# 🔑 VAPID Keys для Push-уведомлений

## ✅ Ваши VAPID ключи (сгенерированы)

```
Public Key:
BNcQxodESSIxD7zFFvHz6cKPQMlunVS-MCDDf6nda4_PKfVwWW95qcI3gvIbWc07TB3mcHPrvJVFCxc_kKXmdQg

Private Key:
jM8BUO4NTas35y860g1_4QbLbXoipfQiGudM7uGWFSQ
```

---

## 📝 Инструкция: Добавить в Vercel

### Шаг 1: Откройте Vercel Dashboard
1. Перейдите на [vercel.com/dashboard](https://vercel.com/dashboard)
2. Выберите проект **Forum.kg**
3. Перейдите в **Settings** → **Environment Variables**

### Шаг 2: Добавьте 3 переменные

#### Переменная 1: NEXT_PUBLIC_VAPID_PUBLIC_KEY
- **Name:** `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
- **Value:** `BNcQxodESSIxD7zFFvHz6cKPQMlunVS-MCDDf6nda4_PKfVwWW95qcI3gvIbWc07TB3mcHPrvJVFCxc_kKXmdQg`
- **Environments:** ✅ Production, ✅ Preview, ✅ Development
- Нажмите **Save**

#### Переменная 2: VAPID_PRIVATE_KEY
- **Name:** `VAPID_PRIVATE_KEY`
- **Value:** `jM8BUO4NTas35y860g1_4QbLbXoipfQiGudM7uGWFSQ`
- **Environments:** ✅ Production, ✅ Preview, ✅ Development
- Нажмите **Save**

#### Переменная 3: VAPID_EMAIL
- **Name:** `VAPID_EMAIL`
- **Value:** `mailto:admin@forum.kg`
- **Environments:** ✅ Production, ✅ Preview, ✅ Development
- Нажмите **Save**

### Шаг 3: Redeploy проект
1. Перейдите в **Deployments**
2. Нажмите на последний деплой → **...** (меню) → **Redeploy**
3. Или просто сделайте новый commit и push

---

## 🧪 Как проверить что работает

### 1. Проверьте API endpoint
```bash
curl https://forum.kg/api/v1/push/vapid
```

Должен вернуть:
```json
{
  "publicKey": "BNcQxodESSIxD7zFFvHz6cKPQMlunVS-MCDDf6nda4_PKfVwWW95qcI3gvIbWc07TB3mcHPrvJVFCxc_kKXmdQg"
}
```

### 2. Включите уведомления в браузере
1. Откройте **Chrome** или **Firefox** (не Safari!)
2. Зайдите на https://forum.kg/ru/account
3. Нажмите **"Включить"** в разделе "Уведомления"
4. Разрешите уведомления в браузере
5. Должно появиться: **"🎉 Уведомления включены!"** (это приветственное push)

### 3. Отправьте тест через админ панель
1. Зайдите: https://forum.kg/admin/login
2. Раздел **"Уведомления"**
3. Нажмите **"Отправить тестовое"**
4. Push должен появиться:
   - ✅ В списке на `/ru/account` (in-app)
   - ✅ **На экране устройства** (системное уведомление)

### 4. Проверьте логи Vercel
1. Vercel Dashboard → Deployments → Latest
2. Functions → Logs
3. Найдите:
```
[sendPushToUser] VAPID configured: { hasPublicKey: true, hasPrivateKey: true, email: 'mailto:admin@forum.kg' }
[sendPushToUser] Subscription 1 sent successfully
```

---

## ⚠️ Важные замечания

1. **Safari iOS НЕ поддерживает Web Push** - iPhone пользователи не получат push
2. **Safari macOS** - работает только версия 16.4+
3. **Лучшие браузеры для теста:** Chrome (Android/Desktop), Firefox, Edge
4. **Каждый пользователь** должен вручную включить уведомления
5. **VAPID ключи** - держите их в секрете, не коммитьте в git!

---

## 🎯 Готово!

После добавления этих ключей в Vercel и redeploy:
- ✅ Push-уведомления будут работать
- ✅ Пользователи смогут подписаться
- ✅ Уведомления будут приходить на экран устройства
- ✅ Работают все типы: билеты, форумы, тесты от админа

**Следующий шаг:** Добавьте эти ключи в Vercel и нажмите Redeploy! 🚀
