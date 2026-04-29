# Первый запуск Mushroom Forge v21 на Amvera

Эта инструкция предназначена для первого production-запуска игры в Amvera.

Последняя сборка проекта уже содержит:

- Node.js / Express backend;
- Telegram Mini App frontend;
- PostgreSQL storage;
- Redis cache;
- Telegram Stars payments;
- проверку `initData` до 24 часов;
- pre-checkout validation для Stars;
- новый UI, premium onboarding, retention и Stars conversion слой.

## 0. Что нужно заранее

Перед стартом подготовь:

1. аккаунт Amvera;
2. Telegram-бота от `@BotFather`;
3. Telegram ID администратора;
4. проект игры из архива;
5. PostgreSQL-проект в Amvera;
6. Redis-проект в Amvera;
7. домен Amvera или свой домен.

## 1. Распакуй проект

```bash
unzip telegram-mini-mushroom-v21-premium-retention-stars-redesign.zip
cd v20pets
```

Проверь, что в корне есть:

```text
package.json
amvera.yml
src/
public/
docs/
.env.amvera.example
```

## 2. Проверь amvera.yml

В проекте уже есть готовый файл:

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

Для Amvera здесь важно:

- `environment: node` — Node.js окружение;
- `command: npm run start` — запуск проекта;
- `containerPort: 3000` — порт, который слушает Express.

Если будет 502/503, первое что проверить — совпадает ли порт в `amvera.yml` с портом приложения.

## 3. Создай Telegram-бота

В Telegram открой `@BotFather`:

```text
/newbot
```

Сохрани токен:

```env
BOT_TOKEN=1234567890:AA...
```

Также сохрани username бота без `@`:

```env
BOT_USERNAME=mushroom_forge_bot
```

## 4. Узнай Telegram ID администратора

Открой любого бота для определения ID, например `@userinfobot`, и узнай свой числовой Telegram ID.

Он понадобится для:

```env
ADMIN_IDS=123456789
```

## 5. Создай PostgreSQL в Amvera

В Amvera:

1. на главной странице выбери **PostgreSQL**;
2. нажми **«Создать базу данных»**;
3. название проекта, например:

```text
mushroom-postgres
```

4. параметры БД:

```text
Имя БД: mushroom_forge
Пользователь: mushroom_user
Пароль: сложный пароль
```

Не используй `postgres` как имя базы или пользователя.

Дождись статуса:

```text
PostgreSQL запущен
```

### DATABASE_URL

Для подключения из Node.js проекта используй host чтения/записи:

```text
amvera-<username>-cnpg-<project_name>-rw
```

Пример:

```env
DATABASE_URL=postgres://mushroom_user:URL_ENCODED_PASSWORD@amvera-myuser-cnpg-mushroom-postgres-rw:5432/mushroom_forge
```

Если пароль содержит `@`, `#`, `:`, `/`, `?`, `&` или пробел — URL-кодируй его.

## 6. Создай Redis в Amvera

Redis — это отдельный проект/сервис, не файл внутри игры.

Коротко:

1. Amvera → **Преднастроенные сервисы**.
2. **Создать преднастроенный сервис**.
3. Тип сервиса: **Redis**.
4. Название проекта:

```text
mushroom-redis
```

5. В Redis-проекте открой **Переменные**.
6. Создай **секрет**:

```env
REDIS_ARGS=--requirepass ТВОЙ_СЛОЖНЫЙ_ПАРОЛЬ
```

7. Запусти/перезапусти Redis-проект.
8. Открой Redis-проект → **Инфо**.
9. Скопируй внутренний host.

Обычно он выглядит так:

```text
amvera-<имя-пользователя>-run-<транслитерированное-имя-проекта>
```

Пример:

```text
amvera-myuser-run-mushroom-redis
```

Итоговый `REDIS_URL`:

```env
REDIS_URL=redis://default:URL_ENCODED_REDIS_PASSWORD@amvera-myuser-run-mushroom-redis:6379/0
```

Более подробная инструкция лежит здесь:

```text
docs/AMVERA_REDIS_SETUP_RU.md
```

## 7. Создай Node.js приложение игры в Amvera

В Amvera создай новый проект для самой игры.

Пример названия:

```text
mushroom-forge
```

Тип окружения можно оставить по `amvera.yml`, потому что в нём уже указано:

```yaml
meta:
  environment: node
```

## 8. Добавь переменные окружения в Node.js проект

Открой **Node.js проект игры** → **Переменные**.

Добавь:

```env
NODE_ENV=production
PORT=3000

BOT_TOKEN=PASTE_BOTFATHER_TOKEN_HERE
BOT_USERNAME=your_bot_username_without_at
WEB_APP_URL=https://your-amvera-app-domain.amvera.io

ADMIN_IDS=123456789
MODERATOR_IDS=

DB_BACKEND=postgres
DATABASE_URL=postgres://mushroom_user:URL_ENCODED_PASSWORD@amvera-myuser-cnpg-mushroom-postgres-rw:5432/mushroom_forge
PG_POOL_MAX=10
PGSSL=false

REDIS_URL=redis://default:URL_ENCODED_REDIS_PASSWORD@amvera-myuser-run-mushroom-redis:6379/0
REDIS_STATE_KEY=mushroom:main:state
DB_FLUSH_MS=650

TELEGRAM_AUTH_MAX_AGE_SEC=86400
DATA_DIR=./data
```

Не добавляй в production:

```env
DEV_USER_ID
DEV_USERNAME
DEV_FIRST_NAME
```

## 9. Загрузи код в Amvera

Через Git:

```bash
git init
git add .
git commit -m "Deploy Mushroom Forge v21"
git remote add amvera <AMVERA_GIT_REMOTE>
git push amvera main
```

Или загрузи архив/файлы через интерфейс Amvera.

## 10. Проверь логи первого запуска

В логах должно быть примерно:

```text
Server listening on port 3000
```

Если Redis и PostgreSQL настроены верно, не должно быть ошибок подключения.

Если PostgreSQL пустой — это нормально. Проект сам создаёт нужные таблицы и импортирует старый JSON fallback при необходимости.

## 11. Проверь health endpoint

Открой:

```text
https://<твой-домен-amvera>/healthz
```

Ожидаемый ответ:

```json
{
  "ok": true,
  "service": "mushroom-forge",
  "ts": 1234567890
}
```

Если 502/503:

1. проверь `containerPort: 3000`;
2. проверь `PORT=3000`;
3. проверь, что `npm run start` запускает `src/server.js`;
4. проверь логи сборки;
5. проверь, что приложение слушает не только `localhost`.

## 12. Настрой домен Amvera

В Node.js проекте игры:

1. открой **Настройки**;
2. найди **Доменные имена**;
3. добавь бесплатный домен Amvera;
4. дождись HTTPS.

Обычно домен будет примерно:

```text
https://mushroom-forge.myuser.amvera.io
```

После этого обнови переменную:

```env
WEB_APP_URL=https://mushroom-forge.myuser.amvera.io
```

и перезапусти проект.

## 13. Настрой Mini App URL в BotFather

В `@BotFather`:

```text
/mybots → твой бот → Bot Settings → Menu Button
```

Укажи:

```text
https://mushroom-forge.myuser.amvera.io
```

Также можно настроить Mini App через:

```text
/mybots → твой бот → Bot Settings → Configure Mini App
```

## 14. Проверь вход через Telegram

Открой игру именно через Telegram-бота.

Проверь:

```text
[ ] игра открывается внутри Telegram
[ ] пользователь создаётся
[ ] клик по грибу работает
[ ] daily reward работает
[ ] магазин открывается
[ ] Stars invoice создаётся
[ ] арена открывается
[ ] подземелья открываются
[ ] premium onboarding отображается новым игрокам
[ ] sticky quests отображаются
[ ] referral link работает
```

## 15. Проверь Stars

Проверь самый дешёвый товар или тестовый небольшой SKU.

Сценарий:

1. нажимаешь товар в магазине;
2. backend создаёт pending purchase;
3. Telegram открывает invoice;
4. приходит `pre_checkout_query`;
5. backend проверяет payload / sku / user / amount / currency;
6. Telegram подтверждает оплату;
7. приходит `successful_payment`;
8. backend повторно проверяет сумму и начисляет товар.

Валюта Stars должна быть:

```text
XTR
```

## 16. Порядок запуска сегодня

Рекомендуемый порядок:

```text
1. Создать Telegram-бота
2. Создать PostgreSQL
3. Создать Redis
4. Создать Node.js проект игры
5. Добавить переменные окружения в Node.js проект
6. Загрузить код
7. Проверить логи
8. Проверить /healthz
9. Настроить домен
10. Прописать домен в BotFather
11. Открыть Mini App через Telegram
12. Проверить первый клик, daily, магазин, Stars, арену
```

## 17. Самые частые проблемы

### 502/503

Проверь:

```text
containerPort: 3000
PORT=3000
npm run start
логи приложения
```

### Ошибка PostgreSQL

Проверь:

```text
DB_BACKEND=postgres
DATABASE_URL
host с -rw
имя базы
имя пользователя
URL-кодирование пароля
```

### Ошибка Redis

Открой:

```text
docs/AMVERA_REDIS_SETUP_RU.md
```

Проверь:

```text
Redis создан как отдельный сервис
REDIS_ARGS задан как секрет
REDIS_URL добавлен в Node.js проект
порт 6379
пароль URL-кодирован
host скопирован из Инфо Redis-проекта
```

### Telegram auth не работает

Проверь:

```text
BOT_TOKEN
WEB_APP_URL
домен в BotFather
открытие именно внутри Telegram
TELEGRAM_AUTH_MAX_AGE_SEC=86400
```

## 18. Финальный production checklist

```text
[ ] PostgreSQL запущен
[ ] Redis запущен
[ ] Node.js проект запущен
[ ] /healthz отвечает ok
[ ] WEB_APP_URL совпадает с доменом Amvera
[ ] BotFather Menu Button ведёт на WEB_APP_URL
[ ] Telegram Mini App открывается
[ ] initData проходит
[ ] Stars invoice открывается
[ ] pre_checkout проходит
[ ] successful_payment начисляет товар
[ ] daily streak работает
[ ] comeback слой не ломает старт
[ ] магазин показывает premium offers
[ ] арена работает
[ ] админ доступен только ADMIN_IDS
```
