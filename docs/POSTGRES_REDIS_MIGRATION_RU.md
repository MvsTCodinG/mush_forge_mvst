# Переход с JSON на PostgreSQL + Redis

## Что изменилось

В v20.4 проект больше не обязан хранить основное состояние в `data/mushroom-db.json`.
Для production добавлен backend `postgres`:

- PostgreSQL хранит состояние приложения в таблице `app_state` как `jsonb`-документ.
- Redis используется как быстрый write-through cache снапшота состояния.
- JSON-файл сохранён только как локальный fallback и как источник первичной миграции, если PostgreSQL ещё пустой.

Такой подход минимально ломает текущий код игры: API `src/db.js` остаётся синхронным для игровых функций, но persistent layer становится PostgreSQL.

## ENV

```env
DB_BACKEND=postgres
DATABASE_URL=postgres://mushroom:password@localhost:5432/mushroom_forge
PG_POOL_MAX=10
PGSSL=false
REDIS_URL=redis://localhost:6379/0
REDIS_STATE_KEY=mushroom:main:state
DB_FLUSH_MS=650
TELEGRAM_AUTH_MAX_AGE_SEC=86400
```

Для локальной разработки без PostgreSQL можно использовать:

```env
DB_BACKEND=json
DATA_DIR=./data
```

## Автоматическая миграция

При первом запуске с `DB_BACKEND=postgres` приложение:

1. создаёт таблицу `app_state`, если её нет;
2. пытается прочитать строку `id = 'main'`;
3. если строки нет, импортирует текущий `data/mushroom-db.json`;
4. сохраняет импортированный снапшот в PostgreSQL;
5. обновляет Redis-кеш, если задан `REDIS_URL`.

## SQL-схема

```sql
CREATE TABLE IF NOT EXISTS app_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

## Почему пока jsonb-снапшот, а не полностью нормализованная схема

Текущая логика игры сильно завязана на синхронный `db.js` и большой in-memory store. Полная нормализация всех сущностей потребовала бы переписывания почти всех игровых функций на async/await.

В v20.4 сделан безопасный промежуточный шаг:

- persistence вынесен в PostgreSQL;
- Redis подготовлен для масштабирования;
- API игры не сломан;
- JSON-файл больше не является production storage;
- позже можно поэтапно выносить таблицы: `users`, `transactions`, `purchases`, `chat_messages`, `arena_fights`.

## Следующий этап нормализации

Рекомендуемый порядок:

1. `users`
2. `purchases`
3. `transactions`
4. `channel_messages` / `direct_messages`
5. `arena_fights`
6. `user_inventory` / `pets` / `mutations`

Покупки и чат лучше вынести первыми, потому что они критичнее по целостности данных и росту объёма.

## Локальный запуск PostgreSQL + Redis

```bash
docker compose -f docker-compose.dev.yml up -d
cp .env.example .env
npm install
npm run dev
```

Для локальной строки подключения из `docker-compose.dev.yml`:

```env
DATABASE_URL=postgres://mushroom:mushroom_dev_password@localhost:5432/mushroom_forge
REDIS_URL=redis://localhost:6379/0
```
