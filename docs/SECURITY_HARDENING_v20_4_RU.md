# Security hardening v20.4

## Telegram initData TTL

Добавлена проверка свежести Telegram initData.

- По умолчанию принимается только initData не старше 24 часов.
- Настраивается через `TELEGRAM_AUTH_MAX_AGE_SEC`.
- Если `auth_date` отсутствует или устарел, запрос отклоняется.

## Stars pre-checkout validation

До `answerPreCheckoutQuery(true)` теперь проверяется:

- `payload` существует в pending purchases;
- `sku` из purchase существует в `starStore`;
- покупка принадлежит текущему Telegram user id;
- purchase находится в статусе `pending`;
- сумма pending purchase совпадает с суммой SKU;
- `pre_checkout_query.total_amount` совпадает с ценой SKU;
- валюта равна `XTR`.

Если проверка не пройдена, checkout отклоняется и игроку предлагается создать покупку заново.

## successful_payment validation

В `grantPurchase` добавлена повторная серверная проверка суммы/валюты/user id перед начислением покупки.
Это нужно на случай, если Telegram пришлёт `successful_payment` после спорного или восстановленного payload.

## XSS hardening

На фронте дополнительно экранируются блоки:

- новости / статьи;
- weekly tasks;
- weekly milestones;
- referral card;
- referral list.

`articleModal` уже использовал `textContent`; это сохранено.
