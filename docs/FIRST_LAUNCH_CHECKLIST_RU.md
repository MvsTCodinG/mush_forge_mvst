# Mushroom Forge — чек-лист первого запуска

## До деплоя

- [ ] Создан Telegram-бот через BotFather.
- [ ] Сохранён `BOT_TOKEN`.
- [ ] Создан PostgreSQL-проект в Amvera.
- [ ] Создана база `mushroom_forge`.
- [ ] Создан пользователь PostgreSQL.
- [ ] Получен PostgreSQL host с `-rw`.
- [ ] Создан Redis-проект в Amvera.
- [ ] Для Redis задан `REDIS_ARGS=--requirepass ...`.
- [ ] Получен внутренний Redis host.
- [ ] Подготовлен production `WEB_APP_URL`.

## Переменные Amvera

- [ ] `NODE_ENV=production`
- [ ] `PORT=3000`
- [ ] `BOT_TOKEN=...`
- [ ] `BOT_USERNAME=...`
- [ ] `WEB_APP_URL=https://...`
- [ ] `ADMIN_IDS=...`
- [ ] `DB_BACKEND=postgres`
- [ ] `DATABASE_URL=postgres://...`
- [ ] `REDIS_URL=redis://...`
- [ ] `TELEGRAM_AUTH_MAX_AGE_SEC=86400`
- [ ] `DEV_USER_ID` не задан.

## Amvera

- [ ] `amvera.yml` лежит в корне проекта.
- [ ] `run.command` = `npm run start`.
- [ ] `containerPort` = `3000`.
- [ ] Сборка прошла без ошибок.
- [ ] Runtime logs без критических ошибок.

## Проверки после деплоя

- [ ] `/healthz` возвращает `{ ok: true }`.
- [ ] Главная страница открывается по HTTPS.
- [ ] URL прописан в BotFather Menu Button.
- [ ] Mini App открывается из Telegram.
- [ ] Пользователь создаётся.
- [ ] Клик по грибу работает.
- [ ] Daily reward работает.
- [ ] Вкладка арены открывается.
- [ ] Вкладка питомцев открывается.
- [ ] Вкладка магазина открывается.
- [ ] Чат открывается.
- [ ] Stars invoice создаётся.
- [ ] `pre_checkout_query` проходит только при корректном payload/sku/sum.
- [ ] `successful_payment` начисляет товар.

## После запуска

- [ ] Опубликован анонс в Telegram-канале.
- [ ] Включено реферальное событие.
- [ ] Включён первый Battle Pass.
- [ ] Проверены первые пользователи в PostgreSQL.
- [ ] Проверены первые события аналитики.
- [ ] Проверены ошибки в логах через 15, 30 и 60 минут.
