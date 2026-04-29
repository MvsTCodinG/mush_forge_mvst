# v20.5 — нормализованные PostgreSQL-таблицы

В v20.5 добавлен нормализованный write-through слой поверх текущего совместимого `app_state`.

## Таблицы

### `users`
Хранит основные поля игрока и полный JSON-снимок пользователя в `state` для совместимости.

Ключевые поля:
- `telegram_id`
- `username`
- `first_name`
- `level`
- `xp`
- `spores`
- `reward_spores`
- `points`
- `last_active_at`
- `state`

### `purchases`
Хранит Stars-покупки.

Ключевые поля:
- `payload`
- `user_id`
- `sku`
- `kind`
- `stars_amount`
- `status`
- `meta`

### `transactions`
Хранит экономические события.

Ключевые поля:
- `id`
- `user_id`
- `type`
- `amount`
- `meta`
- `created_at`

### `chat_messages`
Объединяет channel/direct сообщения.

Ключевые поля:
- `id`
- `scope`: `channel` или `direct`
- `channel`
- `from_user_id`
- `to_user_id`
- `reply_to_id`
- `text`
- `deleted_at`
- `meta`

### `arena_fights`
Хранит историю боёв арены в нормализованном виде.

Ключевые поля:
- `fight_id`
- `attacker_user_id`
- `defender_user_id`
- `defender_is_bot`
- `attacker_rating_before`
- `attacker_rating_after`
- `defender_rating_before`
- `defender_rating_after`
- `league_key`
- `won`
- `reward`
- `rating_delta`
- `entry_type`
- `log`

## Текущая стратегия

- `app_state` остаётся совместимым источником полного состояния игры.
- Новые таблицы получают write-through обновления из `db.js`.
- Это позволяет постепенно переносить чтение отдельных модулей на нормализованные таблицы без риска сломать игру.

## Следующий шаг

1. Перевести leaderboard на чтение из `users`.
2. Перевести историю транзакций на чтение из `transactions`.
3. Перевести чат на чтение из `chat_messages`.
4. Перевести арену на `arena_fights` + `users`.
5. Постепенно декомпозировать `app_state` на доменные таблицы.
