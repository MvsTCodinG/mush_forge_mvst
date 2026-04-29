# Аналитика v20.6

Добавлен lightweight analytics layer с записью в `store.analyticsEvents` и нормализованную PostgreSQL-таблицу `analytics_events`.

## Таблица PostgreSQL

```sql
analytics_events (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT,
  event_name TEXT,
  properties JSONB,
  session_id TEXT,
  created_at TIMESTAMPTZ
)
```

## API

### Записать событие
`POST /api/analytics/event`

```json
{
  "eventName": "telegram_share_clicked",
  "properties": { "source": "arena" },
  "sessionId": "sess_..."
}
```

### Сводка для админа/модератора
`GET /api/analytics/summary`

Показывает:
- totalUsers;
- eventsTracked;
- onboardingStarted;
- onboardingCompleted;
- starsPurchases;
- payers;
- conversionRate;
- revenueStars;
- arppuStars;
- arenaFights;
- arenaUniqueFighters;
- battlePassPremium;
- battlePassCompleted;
- D1 retention;
- D7 retention.

## События, которые уже пишутся

- `onboarding_step_seen`
- `daily_claimed`
- `stars_purchase_paid`
- `battle_pass_premium_unlocked`
- `battle_pass_final_claimed`
- `arena_class_selected`
- `arena_defense_configured`
- `arena_fight_finished`
- `telegram_share_clicked`
- `referral_event_completed_recruit`
- `tab_group_selected`

## Что добавить следующим шагом

1. Client-side `onboarding_completed` при завершении всех FTUE шагов.
2. `battle_pass_level_reached`, если battle pass будет расширен до дорожки уровней.
3. `shop_viewed`, `sku_clicked`, `invoice_opened`, `invoice_cancelled`.
4. Ежедневный cron-снимок метрик в отдельную таблицу `analytics_daily_snapshots`.
