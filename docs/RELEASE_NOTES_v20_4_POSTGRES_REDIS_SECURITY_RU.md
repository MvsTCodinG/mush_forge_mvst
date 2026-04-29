# Release Notes v20.4 — PostgreSQL, Redis и безопасность платежей

## Главное

В этой версии проект получил production-ready слой хранения и набор security hardening правок перед масштабированием.

## Добавлено

### PostgreSQL storage
- Добавлен backend `postgres` через `DATABASE_URL`.
- Основной store сохраняется в PostgreSQL `jsonb` таблицу `app_state`.
- При первом запуске происходит автоматический импорт из `data/mushroom-db.json`, если PostgreSQL ещё пустой.
- JSON остаётся только локальным fallback.

### Redis cache
- Добавлена поддержка `REDIS_URL`.
- Redis хранит актуальный снапшот состояния по ключу `REDIS_STATE_KEY`.
- Это подготовка к дальнейшему realtime/chat scaling и выносу горячих данных.

### Telegram auth TTL
- initData теперь ограничен по времени.
- По умолчанию TTL = 24 часа.
- Настройка: `TELEGRAM_AUTH_MAX_AGE_SEC=86400`.

### Stars payment validation
- Перед approve `pre_checkout_query` проверяются payload, sku, user id, статус покупки, валюта и сумма.
- В `successful_payment` добавлена повторная проверка суммы и владельца покупки.

### XSS hardening
- Добавлено экранирование новостей, weekly-блоков и referral-блоков.

## ENV для production

```env
DB_BACKEND=postgres
DATABASE_URL=postgres://mushroom:password@localhost:5432/mushroom_forge
REDIS_URL=redis://localhost:6379/0
TELEGRAM_AUTH_MAX_AGE_SEC=86400
```

## Важное замечание

Текущий PostgreSQL-слой использует `jsonb`-снапшот для сохранения совместимости с существующей синхронной игровой логикой. Это уже убирает JSON-файл из production, но не является финальной нормализованной схемой.
Следующий рекомендуемый этап — вынести покупки, транзакции и чат в отдельные таблицы.
