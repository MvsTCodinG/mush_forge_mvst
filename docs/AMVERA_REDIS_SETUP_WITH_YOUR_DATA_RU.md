# Redis в Amvera — готово под твой проект

Твои данные:

```text
Redis host: amvera-mvst-run-mushroom-redis
Port: 6379
User: default
```

Пароль не храни в GitHub. Вставляй его только в Amvera UI.

## 1. Redis-проект

Redis должен быть отдельным проектом/преднастроенным сервисом Amvera.

Проверь:

1. Открой Amvera.
2. Открой проект `mushroom-redis`.
3. Убедись, что он запущен.
4. В разделе переменных Redis-проекта должен быть секрет:

```env
REDIS_ARGS=--requirepass твой_пароль
```

## 2. Переменная в проекте игры

В Node.js проекте игры добавь:

```env
REDIS_URL=redis://default:URL_ENCODED_REDIS_PASSWORD@amvera-mvst-run-mushroom-redis:6379/0
```

## 3. URL-encoding пароля

Если пароль содержит `!`, в URL он должен быть заменён на:

```text
%21
```

Пример формата:

```env
REDIS_URL=redis://default:мой_пароль_но_url_encoded@amvera-mvst-run-mushroom-redis:6379/0
```

Не добавляй `https://` перед Redis host.

## 4. Дополнительные Redis переменные

```env
REDIS_STATE_KEY=mushroom:main:state
DB_FLUSH_MS=650
```

## 5. Частые ошибки

### Ошибка: Redis connection refused

Проверь, что Redis-проект запущен и порт `6379` указан в URL.

### Ошибка: NOAUTH Authentication required

Пароль не передан или передан неправильно.

### Ошибка: invalid password

Скорее всего пароль не URL-encoded. Если есть `!`, замени на `%21`.

### Ошибка: ENOTFOUND

Host указан неправильно. Должен быть:

```text
amvera-mvst-run-mushroom-redis
```

без `redis://` внутри host-части и без `https://`.
