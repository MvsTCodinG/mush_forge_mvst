# Mushroom Forge — быстрый запуск через GitHub → Amvera

Этот файл подготовлен под твои Amvera-hostnames:

- Redis host: `amvera-mvst-run-mushroom-redis`
- PostgreSQL host: `amvera-mvst-cnpg-mushroom-postgres-rw`
- Redis port: `6379`
- PostgreSQL port: `5432`

Пароли намеренно **не записаны в репозиторий**, потому что при push в GitHub они попадут в историю коммитов. Вставь их только в Amvera → проект игры → **Переменные**.

---

## 1. Что уже готово в проекте

В корне проекта есть:

- `index.js` — Node.js entry point для Amvera;
- `amvera.yml` — конфиг запуска Node.js приложения;
- `.env.amvera.ready.example` — готовый шаблон переменных под твои hostnames;
- `scripts/validate-amvera-env.js` — проверка переменных окружения;
- `package.json` → `npm run start` запускает `node index.js`.

---

## 2. Проверь `amvera.yml`

В проекте уже должен быть файл:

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

Ничего менять не нужно.

---

## 3. Создай GitHub-репозиторий

Локально в папке проекта:

```bash
git init
git add .
git commit -m "Deploy Mushroom Forge to Amvera"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Важно: настоящий `.env` не коммить. В проекте добавлен `.gitignore`, который исключает `.env` и `.env.*`, кроме безопасных example-файлов.

---

## 4. Создай Node.js приложение в Amvera

1. Amvera → создать проект.
2. Тип проекта: Node.js / приложение из GitHub.
3. Подключи GitHub-репозиторий.
4. Выбери ветку `main`.
5. Amvera увидит `amvera.yml` и будет запускать:

```bash
npm run start
```

---

## 5. Вставь переменные окружения в Amvera

Открой проект игры в Amvera → **Переменные**.

Добавь переменные ниже.

### Базовые

```env
NODE_ENV=production
PORT=3000
```

### Telegram

```env
BOT_TOKEN=токен_из_BotFather
BOT_USERNAME=юзернейм_бота_без_@
WEB_APP_URL=https://твой-домен-amvera.amvera.io
```

Пример:

```env
BOT_USERNAME=mushroom_forge_bot
WEB_APP_URL=https://mushroom-forge-mvst.amvera.io
```

### Админ

```env
ADMIN_IDS=твой_telegram_id
MODERATOR_IDS=
```

Telegram ID можно узнать через ботов вроде `@userinfobot`.

---

## 6. PostgreSQL переменные

Ты дал PostgreSQL host:

```text
amvera-mvst-cnpg-mushroom-postgres-rw
```

Если БД создана по нашей инструкции, используй:

```text
database: mushroom_forge
user: mushroom_user
```

Тогда в Amvera → проект игры → Переменные добавь:

```env
DB_BACKEND=postgres
DATABASE_URL=postgres://mushroom_user:URL_ENCODED_POSTGRES_PASSWORD@amvera-mvst-cnpg-mushroom-postgres-rw:5432/mushroom_forge
PG_POOL_MAX=10
PGSSL=false
```

### Как вставить пароль PostgreSQL

Пароль нельзя вставлять как есть, если в нём есть спецсимволы.

Символ `!` в URL надо заменить на:

```text
%21
```

То есть в `DATABASE_URL` вставляй URL-encoded версию пароля.

Если ты создавал другого пользователя или другое имя БД, замени:

```text
mushroom_user
mushroom_forge
```

на реальные значения из PostgreSQL-проекта Amvera.

---

## 7. Redis переменные

Ты дал Redis host:

```text
amvera-mvst-run-mushroom-redis
```

В Amvera → проект игры → Переменные добавь:

```env
REDIS_URL=redis://default:URL_ENCODED_REDIS_PASSWORD@amvera-mvst-run-mushroom-redis:6379/0
REDIS_STATE_KEY=mushroom:main:state
DB_FLUSH_MS=650
```

### Как вставить пароль Redis

Если в пароле есть `!`, замени его на:

```text
%21
```

В Redis URL используется пользователь:

```text
default
```

Порт:

```text
6379
```

---

## 8. Security переменные

```env
TELEGRAM_AUTH_MAX_AGE_SEC=86400
DATA_DIR=./data
```

`86400` — это 24 часа. Старый Telegram `initData` будет отклоняться.

---

## 9. Перед деплоем проверь локально

```bash
npm install
npm run check:syntax
```

Проверка переменных локально возможна так:

```bash
cp .env.amvera.ready.example .env
# Вставь реальные значения в .env только локально, НЕ коммить.
npm run check:amvera-env
```

После проверки удали локальный `.env` или убедись, что он не попал в Git:

```bash
git status
```

---

## 10. Деплой в Amvera

После push в GitHub:

1. Открой проект игры в Amvera.
2. Нажми Deploy / Пересобрать.
3. Открой логи.
4. Убедись, что нет ошибок подключения к PostgreSQL и Redis.

---

## 11. Проверка после деплоя

Открой:

```text
https://твой-домен-amvera.amvera.io/healthz
```

Ожидаемый ответ:

```json
{
  "ok": true,
  "service": "mushroom-forge",
  "ts": 1234567890
}
```

---

## 12. BotFather

В BotFather:

```text
/mybots → твой бот → Bot Settings → Menu Button
```

Укажи:

```text
https://твой-домен-amvera.amvera.io
```

Также проверь Mini App URL, если настраиваешь отдельную кнопку Mini App.

---

## 13. Первый тест через Telegram

Открой игру через Telegram, не просто в браузере.

Проверь:

- профиль создаётся;
- клик по грибу работает;
- daily reward работает;
- магазин открывается;
- арена открывается;
- питомцы открываются;
- Stars invoice создаётся;
- после оплаты товар начисляется.

---

## 14. Если Redis не подключается

Проверь:

1. Redis-проект в Amvera запущен.
2. В Redis-проекте есть секрет:

```env
REDIS_ARGS=--requirepass твой_redis_пароль
```

3. В проекте игры указан:

```env
REDIS_URL=redis://default:URL_ENCODED_REDIS_PASSWORD@amvera-mvst-run-mushroom-redis:6379/0
```

4. Пароль URL-encoded.
5. Redis host написан без `https://`.
6. Порт — `6379`.

---

## 15. Если PostgreSQL не подключается

Проверь:

1. PostgreSQL-проект запущен.
2. Host:

```text
amvera-mvst-cnpg-mushroom-postgres-rw
```

3. Порт:

```text
5432
```

4. Имя БД и пользователь совпадают с теми, что были созданы в PostgreSQL-проекте.
5. Пароль URL-encoded.
6. `DB_BACKEND=postgres`.

---

## 16. Финальный чек-лист

```text
[ ] GitHub repo создан
[ ] Код запушен в main
[ ] Amvera Node.js проект подключён к GitHub
[ ] PostgreSQL проект запущен
[ ] Redis проект запущен
[ ] Переменные окружения заполнены в Amvera
[ ] /healthz отвечает ok
[ ] BotFather Menu Button указывает на домен игры
[ ] Mini App открывается в Telegram
[ ] Stars invoice создаётся
[ ] pre_checkout проходит
[ ] successful_payment начисляет товар
```
