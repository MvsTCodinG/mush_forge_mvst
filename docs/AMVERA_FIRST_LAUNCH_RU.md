# Mushroom Forge — первый запуск на Amvera

Инструкция рассчитана на первый production-запуск игры через Amvera с PostgreSQL, Redis, Telegram Mini App и Telegram Stars.

## 1. Что подготовить заранее

Нужно иметь:

- аккаунт Amvera;
- Telegram-бота, созданного через `@BotFather`;
- production-домен Amvera вида `https://<project>-<username>.amvera.io` или свой домен;
- PostgreSQL-проект в Amvera;
- Redis-проект в Amvera;
- архив проекта Mushroom Forge.

## 2. Структура файлов в этом архиве

В корне проекта должны быть:

```text
amvera.yml
.env.amvera.example
.env.local.example
package.json
package-lock.json
src/
public/
docs/
scripts/
```

Главные новые файлы для запуска:

```text
amvera.yml                         # конфигурация Amvera Node.js-приложения
.env.amvera.example                # шаблон production-переменных
.env.local.example                 # шаблон локального запуска
scripts/smoke-check.js             # проверка production env

docs/AMVERA_FIRST_LAUNCH_RU.md     # эта инструкция
docs/FIRST_LAUNCH_CHECKLIST_RU.md  # чек-лист запуска
docs/AMVERA_TROUBLESHOOTING_RU.md  # частые ошибки
```

## 3. Создание Telegram-бота

1. Открой `@BotFather`.
2. Выполни:

```text
/newbot
```

3. Сохрани токен. Он понадобится в Amvera:

```env
BOT_TOKEN=1234567890:AA...
```

4. После деплоя укажи Web App URL:

```text
/mybots → твой бот → Bot Settings → Menu Button
```

URL будет таким:

```text
https://<your-amvera-project>.amvera.io
```

## 4. Создание PostgreSQL в Amvera

1. В Amvera создай PostgreSQL-проект, например:

```text
mushroom-postgres
```

2. Создай базу:

```text
database: mushroom_forge
user: mushroom_user
password: сложный пароль
```

3. На странице информации PostgreSQL найди host для чтения/записи. Обычно формат такой:

```text
amvera-<username>-cnpg-<project_name>-rw
```

4. Собери строку подключения:

```env
DATABASE_URL=postgres://mushroom_user:URL_ENCODED_PASSWORD@amvera-<username>-cnpg-mushroom-postgres-rw:5432/mushroom_forge
```

Если пароль содержит `@`, `#`, `/`, `:`, пробелы или кириллицу — закодируй его для URL.

Пример:

```text
my@pass#1 → my%40pass%231
```

## 5. Создание Redis в Amvera

1. Создай Redis-проект, например:

```text
mushroom-redis
```

2. В переменных Redis-проекта задай пароль:

```env
REDIS_ARGS=--requirepass SUPER_REDIS_PASSWORD
```

3. Для подключения из Node.js-приложения используй внутренний host Redis-проекта. Обычно формат:

```text
amvera-<username>-run-<project_name>
```

4. Собери Redis URL:

```env
REDIS_URL=redis://default:URL_ENCODED_REDIS_PASSWORD@amvera-<username>-run-mushroom-redis:6379/0
```

## 6. Переменные окружения приложения в Amvera

В проекте Node.js-приложения открой раздел переменных и добавь:

```env
NODE_ENV=production
PORT=3000

BOT_TOKEN=PASTE_BOTFATHER_TOKEN_HERE
BOT_USERNAME=your_bot_username_without_at
WEB_APP_URL=https://your-amvera-app-domain.amvera.io

ADMIN_IDS=123456789
MODERATOR_IDS=

DB_BACKEND=postgres
DATABASE_URL=postgres://mushroom_user:URL_ENCODED_PASSWORD@amvera-USERNAME-cnpg-mushroom-postgres-rw:5432/mushroom_forge
PG_POOL_MAX=10
PGSSL=false

REDIS_URL=redis://default:URL_ENCODED_REDIS_PASSWORD@amvera-USERNAME-run-mushroom-redis:6379/0
REDIS_STATE_KEY=mushroom:main:state
DB_FLUSH_MS=650

TELEGRAM_AUTH_MAX_AGE_SEC=86400
DATA_DIR=./data
```

Не задавай в production:

```env
DEV_USER_ID=
DEV_USERNAME=
DEV_FIRST_NAME=
```

## 7. Конфигурация Amvera

В проекте уже лежит `amvera.yml`:

```yaml
meta:
  environment: node
  toolchain:
    name: npm
    version: 20

build:
  additionalCommands: npm run build --if-present

run:
  command: npm run start
  containerPort: 3000
```

Игра слушает порт `3000`, поэтому `containerPort` тоже должен быть `3000`.

## 8. Загрузка проекта в Amvera

### Вариант A — через Git

```bash
git init
git add .
git commit -m "Deploy Mushroom Forge"
git remote add amvera <AMVERA_GIT_REMOTE>
git push amvera main
```

Если основная ветка называется `master`:

```bash
git push amvera master
```

### Вариант B — через интерфейс Amvera

1. Загрузи zip/файлы проекта.
2. Убедись, что `amvera.yml` лежит в корне.
3. Запусти сборку.

## 9. Первый запуск

После деплоя открой логи приложения.

Нормально, если увидишь:

```text
Server running on http://localhost:3000
Telegram bot started via long polling
```

Первый запуск также создаёт PostgreSQL-таблицы:

```text
app_state
users
purchases
transactions
chat_messages
arena_fights
analytics_events
```

Если в проекте есть старый `data/mushroom-db.json`, при пустом PostgreSQL он будет импортирован как начальный snapshot.

## 10. Проверка health endpoint

Открой:

```text
https://<your-amvera-domain>/healthz
```

Должен быть ответ:

```json
{
  "ok": true,
  "service": "mushroom-forge",
  "ts": 1234567890
}
```

## 11. Проверка Telegram Mini App

1. Открой бота в Telegram.
2. Нажми Menu Button.
3. Mini App должна открыться по production URL.
4. Проверь:
   - профиль создаётся;
   - клики работают;
   - вкладки открываются;
   - daily reward работает;
   - арена открывается;
   - чат открывается.

Если в браузере без Telegram появляется ошибка авторизации — это нормально для production. Для локального теста есть `DEV_USER_ID`, но в production его быть не должно.

## 12. Проверка Telegram Stars

1. Открой магазин в Mini App.
2. Выбери самый дешёвый SKU.
3. Создай invoice.
4. Проверь, что Telegram открыл окно оплаты.
5. После оплаты товар должен начислиться.

В коде уже включены проверки:

- pending purchase существует;
- payload совпадает;
- SKU существует;
- user id совпадает;
- статус `pending`;
- сумма совпадает;
- валюта `XTR`.

## 13. Локальная проверка перед деплоем

Если хочешь проверить локально:

```bash
cp .env.local.example .env
npm install
npm run check:syntax
npm start
```

Открой:

```text
http://localhost:3000
```

## 14. Проверка production env перед деплоем

Локально можно проверить переменные так:

```bash
cp .env.amvera.example .env
# заполни реальные значения
npm run check:env
```

## 15. Порядок запуска сегодня

Рекомендуемый порядок:

1. Создай PostgreSQL.
2. Создай Redis.
3. Создай приложение Node.js в Amvera.
4. Заполни переменные окружения.
5. Загрузи проект.
6. Проверь build logs.
7. Проверь runtime logs.
8. Открой `/healthz`.
9. Пропиши URL в BotFather.
10. Открой Mini App через Telegram.
11. Проверь первый клик, daily, магазин, арену, чат.
12. Проверь Stars на маленьком SKU.
13. Запусти анонс/пост в Telegram-канале.

## 16. Что мониторить в первые часы

- ошибки в логах Amvera;
- 401 ошибки авторизации;
- ошибки `DATABASE_URL`;
- ошибки Redis;
- ошибки `pre_checkout_query`;
- рост `users`;
- события `analytics_events`;
- покупки Stars;
- нагрузку на PostgreSQL.
