# Mushroom Forge — первый запуск через GitHub → Amvera

Начни с файла:

```text
docs/AMVERA_GITHUB_QUICK_DEPLOY_WITH_YOUR_DATA_RU.md
```

В нём уже подставлены твои hostnames:

```text
Redis:      amvera-mvst-run-mushroom-redis
PostgreSQL: amvera-mvst-cnpg-mushroom-postgres-rw
```

Пароли не зашиты в проект специально: их нужно вставить только в Amvera → проект игры → Переменные.

Коротко:

1. Создай GitHub repo.
2. Запушь проект.
3. Создай Node.js проект в Amvera из GitHub.
4. Создай/проверь PostgreSQL и Redis проекты.
5. Вставь переменные из `.env.amvera.ready.example` в Amvera UI.
6. Нажми Deploy.
7. Проверь `/healthz`.
8. Пропиши домен в BotFather.
9. Открой Mini App в Telegram.

Проверка синтаксиса:

```bash
npm run check:syntax
```

Проверка env локально:

```bash
cp .env.amvera.ready.example .env
# Вставь реальные значения, но НЕ коммить .env
npm run check:amvera-env
```
