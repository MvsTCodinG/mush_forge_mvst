# Mushroom Forge — частые ошибки на Amvera

## 1. Приложение не открывается, 502/503

Проверь:

- `containerPort: 3000` в `amvera.yml`;
- `PORT=3000` в переменных;
- `npm run start` запускает `node src/server.js`;
- в логах есть `Server running on http://localhost:3000`.

## 2. PostgreSQL connection error

Проверь:

- `DB_BACKEND=postgres`;
- `DATABASE_URL` задан полностью;
- используется host с `-rw`;
- пароль URL-encoded;
- база и пользователь созданы;
- приложение и PostgreSQL находятся внутри Amvera.

Пример:

```env
DATABASE_URL=postgres://mushroom_user:pass@amvera-user-cnpg-mushroom-postgres-rw:5432/mushroom_forge
```

## 3. Redis connection error

Проверь:

- Redis-проект запущен;
- `REDIS_ARGS=--requirepass ...` задан в Redis-проекте;
- `REDIS_URL` содержит правильный пароль;
- host Redis внутренний для Amvera;
- порт `6379`.

Пример:

```env
REDIS_URL=redis://default:pass@amvera-user-run-mushroom-redis:6379/0
```

## 4. Telegram авторизация не проходит

Проверь:

- игра открыта именно из Telegram Mini App;
- `BOT_TOKEN` от того же бота, через которого открывается Mini App;
- `WEB_APP_URL` совпадает с доменом приложения;
- `TELEGRAM_AUTH_MAX_AGE_SEC=86400`;
- время на сервере корректное.

## 5. Stars invoice создаётся, но checkout отклоняется

Проверь:

- SKU существует в `starStore`;
- pending purchase создан;
- payload не меняется на клиенте;
- сумма SKU совпадает с invoice;
- валюта Telegram Stars — `XTR`;
- оплата идёт тем же Telegram user id.

## 6. Покупка прошла, но товар не начислился

Проверь runtime logs на `successful_payment`.

Возможные причины:

- payload не найден;
- purchase уже completed;
- сумма платежа не совпадает;
- user id не совпадает;
- ошибка записи в PostgreSQL.

## 7. В браузере всё работает локально, но в Telegram нет

Чаще всего:

- в BotFather указан старый URL;
- `WEB_APP_URL` не обновлён;
- домен отличается от фактического домена Amvera;
- используется другой бот.

## 8. Как быстро проверить production config

```bash
npm run check:env
```

Если команда показывает ошибку — исправь переменные до деплоя.
