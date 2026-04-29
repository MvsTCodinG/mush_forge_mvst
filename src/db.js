const fs = require('fs');
const path = require('path');
const { cosmetics, upgrades, mutations, chestDefinitions } = require('./config/economy');

const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const dbFile = path.join(dataDir, 'mushroom-db.json');

const storageBackend = (process.env.DB_BACKEND || (process.env.DATABASE_URL ? 'postgres' : 'json')).toLowerCase();
const usePostgres = storageBackend === 'postgres';
const useRedis = Boolean(process.env.REDIS_URL);
const stateRowId = process.env.DB_STATE_ROW_ID || 'main';
const redisStateKey = process.env.REDIS_STATE_KEY || `mushroom:${stateRowId}:state`;

let store = null;
let flushTimer = null;
let flushPending = false;
let pgPool = null;
let redisClient = null;
let persistInFlight = false;
let persistQueued = false;
let pgSchemaReady = false;

function nowIso() {
  return new Date().toISOString();
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function baseStore() {
  return {
    ids: { transaction: 0, withdrawRequest: 0, purchase: 0, article: 0, message: 0, report: 0, moderationLog: 0 },
    users: {},
    userUpgrades: {},
    userCosmetics: {},
    userMutations: {},
    userMutationInventory: {},
    userMutationProgress: {},
    userTalents: {},
    userChests: {},
    userDungeonProgress: {},
    userPity: {},
    userWeekly: {},
    userPets: {},
    userPetState: {},
    userArena: {},
    arenaFights: [],
    analyticsEvents: [],
    userChatState: {},
    userRoles: {},
    chatRestrictions: {},
    chatReports: [],
    moderationLogs: [],
    dungeonSessions: {},
    transactions: [],
    withdrawRequests: [],
    purchases: [],
    articles: [],
    channelMessages: { general: [], qa: [], game: [] },
    directMessages: [],
  };
}

async function ensurePostgres() {
  if (!usePostgres) return null;
  if (!process.env.DATABASE_URL) throw new Error('DB_BACKEND=postgres требует DATABASE_URL.');
  if (!pgPool) {
    const { Pool } = require('pg');
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.PG_POOL_MAX || 10),
      idleTimeoutMillis: Number(process.env.PG_IDLE_TIMEOUT_MS || 30000),
      ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
    });
  }
  if (pgSchemaReady) return pgPool;
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS users (
      telegram_id BIGINT PRIMARY KEY,
      username TEXT NOT NULL DEFAULT '',
      first_name TEXT NOT NULL DEFAULT 'Грибник',
      photo_url TEXT NOT NULL DEFAULT '',
      level INTEGER NOT NULL DEFAULT 1,
      xp NUMERIC NOT NULL DEFAULT 0,
      spores NUMERIC NOT NULL DEFAULT 0,
      reward_spores NUMERIC NOT NULL DEFAULT 0,
      points NUMERIC NOT NULL DEFAULT 0,
      streak INTEGER NOT NULL DEFAULT 0,
      last_active_at TIMESTAMPTZ,
      state JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS purchases (
      payload TEXT PRIMARY KEY,
      id BIGINT NOT NULL,
      user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      sku TEXT NOT NULL,
      kind TEXT NOT NULL,
      stars_amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      meta JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id BIGINT PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      amount NUMERIC NOT NULL DEFAULT 0,
      meta JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id BIGINT PRIMARY KEY,
      scope TEXT NOT NULL CHECK (scope IN ('channel','direct')),
      channel TEXT,
      from_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      to_user_id BIGINT REFERENCES users(telegram_id) ON DELETE CASCADE,
      reply_to_id BIGINT,
      text TEXT NOT NULL,
      deleted_at TIMESTAMPTZ,
      meta JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS arena_fights (
      id BIGSERIAL PRIMARY KEY,
      fight_id TEXT NOT NULL UNIQUE,
      attacker_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      defender_user_id BIGINT,
      defender_is_bot BOOLEAN NOT NULL DEFAULT false,
      attacker_rating_before INTEGER NOT NULL,
      attacker_rating_after INTEGER NOT NULL,
      defender_rating_before INTEGER,
      defender_rating_after INTEGER,
      league_key TEXT NOT NULL,
      won BOOLEAN NOT NULL,
      reward NUMERIC NOT NULL DEFAULT 0,
      rating_delta INTEGER NOT NULL DEFAULT 0,
      entry_type TEXT NOT NULL DEFAULT 'free',
      log JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS analytics_events (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT REFERENCES users(telegram_id) ON DELETE SET NULL,
      event_name TEXT NOT NULL,
      properties JSONB NOT NULL DEFAULT '{}'::jsonb,
      session_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pgPool.query('CREATE INDEX IF NOT EXISTS idx_purchases_user_status ON purchases(user_id, status)');
  await pgPool.query('CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id, id DESC)');
  await pgPool.query("CREATE INDEX IF NOT EXISTS idx_chat_messages_channel ON chat_messages(channel, id DESC) WHERE scope = 'channel'");
  await pgPool.query("CREATE INDEX IF NOT EXISTS idx_chat_messages_direct ON chat_messages(from_user_id, to_user_id, id DESC) WHERE scope = 'direct'");
  await pgPool.query('CREATE INDEX IF NOT EXISTS idx_arena_fights_attacker_day ON arena_fights(attacker_user_id, created_at DESC)');
  await pgPool.query('CREATE INDEX IF NOT EXISTS idx_analytics_events_name_time ON analytics_events(event_name, created_at DESC)');
  pgSchemaReady = true;
  return pgPool;
}

async function ensureRedis() {
  if (!useRedis) return null;
  if (redisClient) return redisClient;
  const Redis = require('ioredis');
  redisClient = new Redis(process.env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
  });
  redisClient.on('error', (error) => console.error('Redis error', error.message));
  await redisClient.connect();
  return redisClient;
}

async function readStoreFromPostgres() {
  const pool = await ensurePostgres();
  const result = await pool.query('SELECT data FROM app_state WHERE id = $1', [stateRowId]);
  return result.rows[0]?.data || null;
}

async function persistStoreToPostgres(snapshot) {
  const pool = await ensurePostgres();
  await pool.query(
    `INSERT INTO app_state (id, data, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [stateRowId, JSON.stringify(snapshot)],
  );
}

async function cacheStoreToRedis(snapshot) {
  const client = await ensureRedis();
  if (!client) return;
  await client.set(redisStateKey, JSON.stringify(snapshot));
}

async function persistSnapshot(snapshot) {
  if (usePostgres) await persistStoreToPostgres(snapshot);
  else fs.writeFileSync(dbFile, JSON.stringify(snapshot, null, 2));
  if (useRedis) await cacheStoreToRedis(snapshot);
}

function queuePersistNow(snapshot) {
  if (persistInFlight) {
    persistQueued = true;
    return Promise.resolve(false);
  }
  persistInFlight = true;
  return persistSnapshot(snapshot)
    .catch((error) => console.error('DB persist error', error.message))
    .finally(() => {
      persistInFlight = false;
      if (persistQueued) {
        persistQueued = false;
        queuePersistNow(clone(store));
      }
    });
}

function flushNow() {
  if (!store) return Promise.resolve(false);
  flushPending = false;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  return queuePersistNow(clone(store));
}

function flush() {
  flushPending = true;
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushNow();
  }, Number(process.env.DB_FLUSH_MS || 650));
}

function pgFireAndForget(task, label = 'normalized write') {
  if (!usePostgres) return;
  Promise.resolve()
    .then(() => ensurePostgres())
    .then((pool) => task(pool))
    .catch((error) => console.error(`PostgreSQL ${label} error`, error.message));
}

function pgJson(value) {
  return JSON.stringify(value || {});
}

function upsertNormalizedUser(user) {
  if (!user) return;
  pgFireAndForget((pool) => pool.query(
    `INSERT INTO users (telegram_id, username, first_name, photo_url, level, xp, spores, reward_spores, points, streak, last_active_at, state, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,now(),now())
     ON CONFLICT (telegram_id) DO UPDATE SET
       username = EXCLUDED.username,
       first_name = EXCLUDED.first_name,
       photo_url = EXCLUDED.photo_url,
       level = EXCLUDED.level,
       xp = EXCLUDED.xp,
       spores = EXCLUDED.spores,
       reward_spores = EXCLUDED.reward_spores,
       points = EXCLUDED.points,
       streak = EXCLUDED.streak,
       last_active_at = EXCLUDED.last_active_at,
       state = EXCLUDED.state,
       updated_at = now()`,
    [user.telegram_id, user.username || '', user.first_name || 'Грибник', user.photo_url || '', Number(user.level || 1), Number(user.xp || 0), Number(user.spores || 0), Number(user.reward_spores || 0), Number(user.points || 0), Number(user.streak || 0), user.last_active_at || null, pgJson(user)],
  ), 'user upsert');
}

function upsertNormalizedPurchase(row) {
  if (!row) return;
  pgFireAndForget((pool) => pool.query(
    `INSERT INTO purchases (payload, id, user_id, sku, kind, stars_amount, status, meta, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10)
     ON CONFLICT (payload) DO UPDATE SET
       status = EXCLUDED.status,
       stars_amount = EXCLUDED.stars_amount,
       meta = EXCLUDED.meta,
       updated_at = EXCLUDED.updated_at`,
    [row.payload, Number(row.id || 0), Number(row.user_id || 0), row.sku || '', row.kind || '', Number(row.stars_amount || 0), row.status || 'pending', row.meta_json || '{}', row.created_at || nowIso(), row.updated_at || nowIso()],
  ), 'purchase upsert');
}

function insertNormalizedTransaction(row) {
  if (!row) return;
  pgFireAndForget((pool) => pool.query(
    `INSERT INTO transactions (id, user_id, type, amount, meta, created_at)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6)
     ON CONFLICT (id) DO NOTHING`,
    [Number(row.id || 0), Number(row.user_id || 0), row.type || '', Number(row.amount || 0), row.meta_json || '{}', row.created_at || nowIso()],
  ), 'transaction insert');
}

function insertNormalizedChatMessage(row, scope) {
  if (!row) return;
  pgFireAndForget((pool) => pool.query(
    `INSERT INTO chat_messages (id, scope, channel, from_user_id, to_user_id, reply_to_id, text, deleted_at, meta, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)
     ON CONFLICT (id) DO UPDATE SET deleted_at = EXCLUDED.deleted_at, meta = EXCLUDED.meta`,
    [Number(row.id || 0), scope, scope === 'channel' ? row.channel : null, Number(row.sender_id || row.from_user_id || 0), scope === 'direct' ? Number(row.to_user_id || 0) : null, row.reply_to_id ? Number(row.reply_to_id) : null, String(row.text || ''), row.deleted_at || null, pgJson(row), row.created_at || nowIso()],
  ), 'chat message insert');
}

function updateNormalizedChatDeleted(messageId, deletedAt, meta = {}) {
  pgFireAndForget((pool) => pool.query('UPDATE chat_messages SET deleted_at = $2, meta = COALESCE(meta, $3::jsonb) || $3::jsonb WHERE id = $1', [Number(messageId), deletedAt || nowIso(), pgJson(meta)]), 'chat delete update');
}

function insertNormalizedArenaFight(row) {
  if (!row) return;
  pgFireAndForget((pool) => pool.query(
    `INSERT INTO arena_fights (fight_id, attacker_user_id, defender_user_id, defender_is_bot, attacker_rating_before, attacker_rating_after, defender_rating_before, defender_rating_after, league_key, won, reward, rating_delta, entry_type, log, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15)
     ON CONFLICT (fight_id) DO NOTHING`,
    [String(row.fight_id || row.id), Number(row.attacker_user_id || 0), row.defender_user_id ? Number(row.defender_user_id) : null, Boolean(row.defender_is_bot), Number(row.attacker_rating_before || 0), Number(row.attacker_rating_after || 0), row.defender_rating_before == null ? null : Number(row.defender_rating_before), row.defender_rating_after == null ? null : Number(row.defender_rating_after), row.league_key || '', Boolean(row.won), Number(row.reward || 0), Number(row.rating_delta || 0), row.entry_type || 'free', pgJson(row.log || []), row.created_at || nowIso()],
  ), 'arena fight insert');
}


function insertNormalizedAnalyticsEvent(row) {
  if (!row) return;
  pgFireAndForget((pool) => pool.query(
    `INSERT INTO analytics_events (user_id, event_name, properties, session_id, created_at)
     VALUES ($1,$2,$3::jsonb,$4,$5)`,
    [row.user_id ? Number(row.user_id) : null, row.event_name || row.name || '', pgJson(row.properties || {}), row.session_id || null, row.created_at || nowIso()],
  ), 'analytics event insert');
}

function backfillNormalizedTables(snapshot = store) {
  if (!usePostgres || !snapshot) return;
  for (const user of Object.values(snapshot.users || {})) upsertNormalizedUser(user);
  for (const row of snapshot.purchases || []) upsertNormalizedPurchase(row);
  for (const row of snapshot.transactions || []) insertNormalizedTransaction(row);
  for (const [channel, rows] of Object.entries(snapshot.channelMessages || {})) for (const row of rows || []) insertNormalizedChatMessage({ ...row, channel: row.channel || channel }, 'channel');
  for (const row of snapshot.directMessages || []) insertNormalizedChatMessage(row, 'direct');
  for (const row of snapshot.arenaFights || []) insertNormalizedArenaFight(row);
  for (const row of snapshot.analyticsEvents || []) insertNormalizedAnalyticsEvent(row);
}

function normalizeLoadedStore(rawStore) {
  store = rawStore && typeof rawStore === 'object' ? rawStore : baseStore();
  const defaults = baseStore();
  for (const key of Object.keys(defaults)) store[key] ||= defaults[key];
  store.userTalents ||= {};
  store.userArena ||= {};
  store.ids = { ...defaults.ids, ...(store.ids || {}) };
  store.channelMessages = { ...defaults.channelMessages, ...(store.channelMessages || {}) };
  store.userRoles ||= {};
  store.chatRestrictions ||= {};
  store.chatReports ||= [];
  store.moderationLogs ||= [];
}

function loadStoreFromJsonFile() {
  if (!fs.existsSync(dbFile)) return baseStore();
  try {
    const raw = fs.readFileSync(dbFile, 'utf-8');
    return raw ? JSON.parse(raw) : baseStore();
  } catch (_error) {
    return baseStore();
  }
}

async function loadStore() {
  if (usePostgres) {
    let loaded = await readStoreFromPostgres();
    if (!loaded) {
      loaded = loadStoreFromJsonFile();
      normalizeLoadedStore(loaded);
      await persistSnapshot(store);
      return;
    }
    normalizeLoadedStore(loaded);
    if (useRedis) await cacheStoreToRedis(store);
    return;
  }

  normalizeLoadedStore(loadStoreFromJsonFile());
  if (!fs.existsSync(dbFile)) flushNow();
}

async function initDb() {
  await loadStore();
  await seedArticles();
  if (usePostgres) backfillNormalizedTables(store);
  if (usePostgres || useRedis) flushNow();
}


function nextId(key) {
  store.ids[key] = Number(store.ids[key] || 0) + 1;
  return store.ids[key];
}

function defaultMutationProgress() {
  return { level: 1, stars: 0 };
}

function ensureMutationProgressRecord(userId, mutationKey) {
  const key = String(userId);
  store.userMutationProgress[key] ||= {};
  store.userMutationProgress[key][mutationKey] ||= defaultMutationProgress();
}

async function seedArticles() {
  const seedPath = path.join(process.cwd(), 'data', 'articles.seed.json');
  if (!fs.existsSync(seedPath)) return;
  const items = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));
  let changed = false;
  for (const article of items) {
    if (store.articles.some((entry) => entry.slug === article.slug)) continue;
    store.articles.push({ id: nextId('article'), featured: 0, ...article });
    changed = true;
  }
  if (changed) flushNow();
}

function ensureUser(telegramUser) {
  const now = nowIso();
  const userId = String(telegramUser.id);
  const existing = store.users[userId] || {};

  store.users[userId] = {
    telegram_id: Number(telegramUser.id),
    username: telegramUser.username || existing.username || '',
    first_name: telegramUser.first_name || existing.first_name || 'Грибник',
    photo_url: telegramUser.photo_url || existing.photo_url || '',
    level: existing.level ?? 1,
    xp: existing.xp ?? 0,
    spores: existing.spores ?? 30,
    astrals: existing.astrals ?? 0,
    reward_spores: existing.reward_spores ?? 0,
    points: existing.points ?? existing.reward_spores ?? 0,
    streak: existing.streak ?? 0,
    last_daily_at: existing.last_daily_at ?? null,
    last_active_at: now,
    last_passive_claim_at: existing.last_passive_claim_at ?? now,
    total_clicks: existing.total_clicks ?? 0,
    total_spent: existing.total_spent ?? 0,
    total_earned: existing.total_earned ?? 0,
    bonus_talent_points: existing.bonus_talent_points ?? 0,
    wheel_free_spins: existing.wheel_free_spins ?? 0,
    wheel_tickets: existing.wheel_tickets ?? 0,
    last_wheel_refresh_at: existing.last_wheel_refresh_at ?? now,
    active_boost_click_until: existing.active_boost_click_until ?? null,
    active_boost_passive_until: existing.active_boost_passive_until ?? null,
    active_skin: existing.active_skin ?? 'forest-sprout',
    active_hat: existing.active_hat ?? 'none',
    active_aura: existing.active_aura ?? 'none',
    active_background: existing.active_background ?? 'moon-glade',
    active_trail: existing.active_trail ?? 'spore-dust',
    active_mutation_hat: existing.active_mutation_hat ?? null,
    active_mutation_color: existing.active_mutation_color ?? null,
    active_mutation_stem: existing.active_mutation_stem ?? null,
    active_mutation_scent: existing.active_mutation_scent ?? null,
    active_mutation_premium: existing.active_mutation_premium ?? null,
    dungeon_keys: existing.dungeon_keys ?? 0,
    meadow_runs_used: existing.meadow_runs_used ?? existing.dungeon_runs_used ?? 0,
    mycelium_runs_used: existing.mycelium_runs_used ?? existing.dungeon_runs_used ?? 0,
    dungeon_runs_used: existing.dungeon_runs_used ?? 0,
    last_dungeon_day: existing.last_dungeon_day ?? null,
    referred_by: existing.referred_by ?? null,
    referral_registered_at: existing.referral_registered_at ?? null,
    referral_reward_paid: existing.referral_reward_paid ?? false,
    referral_completed_at: existing.referral_completed_at ?? null,
    pet_spore_jars: existing.pet_spore_jars ?? 0,
    pet_eggs: existing.pet_eggs ?? 0,
    active_pet_id: existing.active_pet_id ?? null,
    last_pet_free_claim_week: existing.last_pet_free_claim_week ?? null,
    battle_pass_premium: existing.battle_pass_premium ?? false,
    battle_pass_free_claimed: existing.battle_pass_free_claimed ?? false,
    battle_pass_premium_claimed: existing.battle_pass_premium_claimed ?? false,
  };

  store.userUpgrades[userId] ||= {};
  for (const upgrade of upgrades) {
    if (typeof store.userUpgrades[userId][upgrade.key] !== 'number') store.userUpgrades[userId][upgrade.key] = 0;
  }

  store.userCosmetics[userId] ||= [];
  const ownedCosmetics = new Set(store.userCosmetics[userId].map((item) => item.item_key));
  for (const item of cosmetics.filter((entry) => entry.price === 0)) {
    if (ownedCosmetics.has(item.key)) continue;
    store.userCosmetics[userId].push({ item_key: item.key, category: item.category, purchased_at: now });
  }

  store.userMutations[userId] ||= [];
  store.userMutationInventory[userId] ||= {};
  store.userMutationProgress[userId] ||= {};
  store.userTalents[userId] ||= {};
  for (const item of store.userMutations[userId]) {
    const key = item.mutation_key;
    if (!store.userMutationInventory[userId][key]) store.userMutationInventory[userId][key] = 1;
    ensureMutationProgressRecord(userId, key);
  }

  const starterMutation = mutations.find((item) => item.key === 'hat-razor-cap');
  const inventory = store.userMutationInventory[userId];
  if (starterMutation && !inventory[starterMutation.key]) {
    inventory[starterMutation.key] = 1;
    store.userMutations[userId].push({ mutation_key: starterMutation.key, slot: starterMutation.slot, source: 'starter', acquired_at: now });
    ensureMutationProgressRecord(userId, starterMutation.key);
    if (!store.users[userId].active_mutation_hat) store.users[userId].active_mutation_hat = starterMutation.key;
  }

  store.userChests[userId] ||= {};
  for (const chest of chestDefinitions) {
    if (typeof store.userChests[userId][chest.key] !== 'number') store.userChests[userId][chest.key] = 0;
  }

  store.userDungeonProgress[userId] ||= {};
  store.userPity[userId] ||= {};
  store.userWeekly[userId] ||= { weekKey: '', progress: {}, taskClaims: {}, milestoneClaims: {} };
  store.userPets[userId] ||= [];
  store.userPetState[userId] ||= { lastAnimalTier: 0 };
  store.userArena[userId] ||= { rating: 1000, fights: [], day: null, freeUsed: 0, extraUsed: 0, bestLeague: 'bronze', attackedToday: {} };
  store.userChatState[userId] ||= { channelSeen: { general: 0, qa: 0, game: 0 }, dmSeen: {} };
  store.userPity[userId] = {
    meadowEpicMisses: store.userPity[userId].meadowEpicMisses ?? 0,
    meadowLegendaryMisses: store.userPity[userId].meadowLegendaryMisses ?? 0,
    chestEpicMisses: store.userPity[userId].chestEpicMisses ?? 0,
    chestLegendaryMisses: store.userPity[userId].chestLegendaryMisses ?? 0,
    astralLegendaryMisses: store.userPity[userId].astralLegendaryMisses ?? 0,
    astralMythicMisses: store.userPity[userId].astralMythicMisses ?? 0,
  };

  store.userDungeonProgress[userId] = {
    animal_glade_highest_tier: store.userDungeonProgress[userId].animal_glade_highest_tier ?? 0,
    animal_glade_completions: store.userDungeonProgress[userId].animal_glade_completions ?? 0,
    fungal_meadow_highest_tier: store.userDungeonProgress[userId].fungal_meadow_highest_tier ?? 0,
    fungal_meadow_completions: store.userDungeonProgress[userId].fungal_meadow_completions ?? 0,
    mycelium_highest_tier: store.userDungeonProgress[userId].mycelium_highest_tier ?? 0,
    mycelium_completions: store.userDungeonProgress[userId].mycelium_completions ?? 0,
    mycelium_unlocked: store.userDungeonProgress[userId].mycelium_unlocked ?? true,
  };

  flush();
  upsertNormalizedUser(store.users[userId]);
}

function getUser(userId) {
  const user = store.users[String(userId)];
  return user ? clone(user) : null;
}

function listUsers() {
  return Object.values(store.users).map((item) => clone(item));
}

function getUpgrades(userId) {
  return clone(store.userUpgrades[String(userId)] || {});
}

function updateUpgradeLevel(userId, upgradeKey, level) {
  store.userUpgrades[String(userId)] ||= {};
  store.userUpgrades[String(userId)][upgradeKey] = level;
  flush();
}

function updateUserFields(userId, fields) {
  const key = String(userId);
  if (!store.users[key]) return;
  store.users[key] = { ...store.users[key], ...fields };
  flush();
  upsertNormalizedUser(store.users[key]);
}

function addTransaction(userId, type, amount, meta = {}) {
  const row = { id: nextId('transaction'), user_id: Number(userId), type, amount, meta_json: JSON.stringify(meta), created_at: nowIso() };
  store.transactions.push(row);
  flush();
  insertNormalizedTransaction(row);
}

function listTransactions(userId, limit = 12) {
  return store.transactions
    .filter((item) => item.user_id === Number(userId))
    .sort((a, b) => b.id - a.id)
    .slice(0, limit)
    .map((item) => ({ ...clone(item), meta: item.meta_json ? JSON.parse(item.meta_json) : {} }));
}

function listArticles() {
  return clone(store.articles).sort((a, b) => {
    if (b.featured !== a.featured) return b.featured - a.featured;
    return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
  });
}

function createArticle(article) {
  if (store.articles.some((item) => item.slug === article.slug)) return;
  store.articles.push({ id: nextId('article'), ...article });
  flush();
}

function createWithdrawRequest(userId, amount) {
  const now = nowIso();
  const request = { id: nextId('withdrawRequest'), user_id: Number(userId), amount, status: 'pending', admin_note: null, created_at: now, updated_at: now };
  store.withdrawRequests.push(request);
  flush();
  return clone(request);
}

function getWithdrawRequest(id) {
  const request = store.withdrawRequests.find((item) => item.id === Number(id));
  return request ? clone(request) : null;
}

function getPendingWithdraws(limit = 10) {
  return store.withdrawRequests.filter((item) => item.status === 'pending').sort((a, b) => b.id - a.id).slice(0, limit).map((item) => clone(item));
}

function updateWithdrawRequest(id, status, adminNote = null) {
  const request = store.withdrawRequests.find((item) => item.id === Number(id));
  if (!request) return;
  request.status = status;
  request.admin_note = adminNote;
  request.updated_at = nowIso();
  flush();
}

function addUserCosmetic(userId, itemKey, category) {
  const key = String(userId);
  store.userCosmetics[key] ||= [];
  if (store.userCosmetics[key].some((item) => item.item_key === itemKey)) return;
  store.userCosmetics[key].push({ item_key: itemKey, category, purchased_at: nowIso() });
  flush();
}

function userOwnsCosmetic(userId, itemKey) {
  return Boolean((store.userCosmetics[String(userId)] || []).some((item) => item.item_key === itemKey));
}

function listUserCosmetics(userId) {
  return clone(store.userCosmetics[String(userId)] || []);
}

function addUserMutation(userId, mutationKey, slot, source = 'dungeon') {
  const key = String(userId);
  store.userMutations[key] ||= [];
  store.userMutationInventory[key] ||= {};
  store.userMutationProgress[key] ||= {};
  const existing = store.userMutations[key].find((item) => item.mutation_key === mutationKey);
  store.userMutationInventory[key][mutationKey] = Number(store.userMutationInventory[key][mutationKey] || 0) + 1;
  ensureMutationProgressRecord(userId, mutationKey);
  if (!existing) {
    store.userMutations[key].push({ mutation_key: mutationKey, slot, source, acquired_at: nowIso() });
    flush();
    return true;
  }
  flush();
  return false;
}

function userOwnsMutation(userId, mutationKey) {
  return Number(store.userMutationInventory[String(userId)]?.[mutationKey] || 0) > 0;
}

function getUserMutationInventory(userId) {
  return clone(store.userMutationInventory[String(userId)] || {});
}

function getUserMutationProgress(userId) {
  return clone(store.userMutationProgress[String(userId)] || {});
}

function updateUserMutationProgress(userId, mutationKey, patch) {
  const key = String(userId);
  store.userMutationProgress[key] ||= {};
  const current = store.userMutationProgress[key][mutationKey] || defaultMutationProgress();
  store.userMutationProgress[key][mutationKey] = { ...current, ...patch };
  flush();
  return clone(store.userMutationProgress[key][mutationKey]);
}

function listUserMutations(userId) {
  const unique = clone(store.userMutations[String(userId)] || []);
  const inventory = store.userMutationInventory[String(userId)] || {};
  const progress = store.userMutationProgress[String(userId)] || {};
  return unique.map((item) => ({
    ...item,
    count: Number(inventory[item.mutation_key] || 0),
    progress: clone(progress[item.mutation_key] || defaultMutationProgress()),
  }));
}

function consumeMutationCopies(userId, entries) {
  const key = String(userId);
  store.userMutationInventory[key] ||= {};
  for (const entry of entries) {
    const current = Number(store.userMutationInventory[key][entry.mutationKey] || 0);
    if (current < entry.count) throw new Error('Недостаточно копий мутации для крафта.');
    if (current - entry.count < 1) throw new Error('Нельзя потратить последнюю копию мутации.');
  }
  for (const entry of entries) {
    store.userMutationInventory[key][entry.mutationKey] = Number(store.userMutationInventory[key][entry.mutationKey] || 0) - entry.count;
  }
  flush();
}


function getUserTalents(userId) {
  return clone(store.userTalents[String(userId)] || {});
}

function updateUserTalents(userId, patch) {
  const key = String(userId);
  store.userTalents[key] ||= {};
  store.userTalents[key] = { ...store.userTalents[key], ...clone(patch || {}) };
  flush();
  return clone(store.userTalents[key]);
}

function getUserChests(userId) {
  return clone(store.userChests[String(userId)] || {});
}

function addChest(userId, chestKey, amount = 1) {
  const key = String(userId);
  store.userChests[key] ||= {};
  store.userChests[key][chestKey] = Number(store.userChests[key][chestKey] || 0) + Number(amount || 0);
  flush();
}

function removeChest(userId, chestKey, amount = 1) {
  const key = String(userId);
  store.userChests[key] ||= {};
  const current = Number(store.userChests[key][chestKey] || 0);
  if (current < amount) throw new Error('Недостаточно сундуков.');
  store.userChests[key][chestKey] = current - amount;
  flush();
}

function getUserPity(userId) {
  return clone(store.userPity[String(userId)] || {
    meadowEpicMisses: 0,
    meadowLegendaryMisses: 0,
    chestEpicMisses: 0,
    chestLegendaryMisses: 0,
    astralLegendaryMisses: 0,
    astralMythicMisses: 0,
  });
}

function updateUserPity(userId, patch) {
  const key = String(userId);
  store.userPity[key] ||= getUserPity(userId);
  store.userPity[key] = { ...store.userPity[key], ...patch };
  flush();
  return clone(store.userPity[key]);
}


function getUserWeeklyProgress(userId) {
  return clone(store.userWeekly[String(userId)] || { weekKey: '', progress: {}, taskClaims: {}, milestoneClaims: {} });
}

function setUserWeeklyProgress(userId, value) {
  store.userWeekly[String(userId)] = clone(value || { weekKey: '', progress: {}, taskClaims: {}, milestoneClaims: {} });
  flush();
  return clone(store.userWeekly[String(userId)]);
}

function getUserDungeonProgress(userId) {
  return clone(store.userDungeonProgress[String(userId)] || {
    fungal_meadow_highest_tier: 0,
    fungal_meadow_completions: 0,
    mycelium_highest_tier: 0,
    mycelium_completions: 0,
    mycelium_unlocked: true,
  });
}

function updateDungeonProgress(userId, patch) {
  const key = String(userId);
  store.userDungeonProgress[key] ||= getUserDungeonProgress(userId);
  store.userDungeonProgress[key] = { ...store.userDungeonProgress[key], ...patch };
  flush();
}

function getDungeonSession(userId) {
  const session = store.dungeonSessions[String(userId)];
  return session ? clone(session) : null;
}

function saveDungeonSession(userId, session) {
  store.dungeonSessions[String(userId)] = clone(session);
  flush();
}

function clearDungeonSession(userId) {
  delete store.dungeonSessions[String(userId)];
  flush();
}

function createPurchase(userId, sku, payload, kind, starsAmount, meta = {}) {
  if (store.purchases.some((item) => item.payload === payload)) return;
  const now = nowIso();
  const row = { id: nextId('purchase'), user_id: Number(userId), sku, payload, kind, stars_amount: starsAmount, status: 'pending', meta_json: JSON.stringify(meta), created_at: now, updated_at: now };
  store.purchases.push(row);
  flush();
  upsertNormalizedPurchase(row);
}

function getPurchaseByPayload(payload) {
  const row = store.purchases.find((item) => item.payload === payload);
  if (!row) return null;
  return { ...clone(row), meta: row.meta_json ? JSON.parse(row.meta_json) : {} };
}

function updatePurchaseStatus(payload, status, meta = null) {
  const row = store.purchases.find((item) => item.payload === payload);
  if (!row) return;
  row.status = status;
  if (meta) row.meta_json = JSON.stringify({ ...(row.meta_json ? JSON.parse(row.meta_json) : {}), ...meta });
  row.updated_at = nowIso();
  flush();
  upsertNormalizedPurchase(row);
}

function recentPendingPurchase(userId, sku) {
  const rows = store.purchases.filter((item) => item.user_id === Number(userId) && item.sku === sku && item.status === 'pending').sort((a, b) => b.id - a.id);
  return rows[0] ? clone(rows[0]) : null;
}

function getStats() {
  const premiumRevenueStars = store.purchases.filter((item) => item.status === 'paid').reduce((sum, item) => sum + Number(item.stars_amount || 0), 0);
  return {
    users: Object.keys(store.users).length,
    pendingWithdraws: store.withdrawRequests.filter((item) => item.status === 'pending').length,
    purchasesPaid: store.purchases.filter((item) => item.status === 'paid').length,
    premiumRevenueStars,
  };
}

function sanitizeChatText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 280);
}

function displayNameForUser(userId) {
  const user = store.users[String(userId)];
  if (!user) return 'Игрок';
  return user.first_name || user.username || `Игрок ${user.telegram_id}`;
}

function usernameForUser(userId) {
  const user = store.users[String(userId)];
  if (!user) return '';
  return user.username || '';
}

function canViewPublicUsername(viewerId, targetUserId = null) {
  if (!viewerId) return false;
  const perms = getChatPermissions(viewerId);
  if (perms.canViewAdmin) return true;
  return Number(viewerId) === Number(targetUserId || 0);
}

function publicUsernameForViewer(viewerId, targetUserId) {
  return canViewPublicUsername(viewerId, targetUserId) ? usernameForUser(targetUserId) : '';
}

function avatarForUser(userId) {
  const user = store.users[String(userId)];
  if (!user) return '';
  return user.photo_url || '';
}

function getChatChannels() {
  return [
    { key: 'general', title: 'Общий', description: 'Общий канал для всех игроков' },
    { key: 'qa', title: 'Вопросы и ответы', description: 'Помощь новичкам и разбор механик' },
    { key: 'game', title: 'Обсуждение игры', description: 'Билды, баланс, идеи и подземелья' },
  ];
}

function ensureChannel(channelKey) {
  const key = ['general', 'qa', 'game'].includes(channelKey) ? channelKey : 'general';
  store.channelMessages[key] ||= [];
  return key;
}

function addChannelMessage(userId, channelKey, text) {
  const clean = sanitizeChatText(text);
  if (!clean) throw new Error('Сообщение пустое.');
  const key = ensureChannel(channelKey);
  const message = {
    id: nextId('message'),
    channel: key,
    sender_id: Number(userId),
    text: clean,
    created_at: nowIso(),
  };
  store.channelMessages[key].push(message);
  if (store.channelMessages[key].length > 300) store.channelMessages[key] = store.channelMessages[key].slice(-300);
  flush();
  return clone(message);
}

function listChannelMessages(channelKey, limit = 80, afterId = 0) {
  const key = ensureChannel(channelKey);
  const rows = store.channelMessages[key]
    .filter((item) => item.id > Number(afterId || 0))
    .sort((a, b) => a.id - b.id)
    .slice(-limit)
    .map((item) => ({
      ...clone(item),
      sender: {
        id: item.sender_id,
        name: displayNameForUser(item.sender_id),
        username: usernameForUser(item.sender_id),
        photoUrl: avatarForUser(item.sender_id),
      },
    }));
  return rows;
}

function addDirectMessage(fromUserId, toUserId, text) {
  const clean = sanitizeChatText(text);
  if (!clean) throw new Error('Сообщение пустое.');
  if (String(fromUserId) === String(toUserId)) throw new Error('Нельзя писать самому себе.');
  if (!store.users[String(toUserId)]) throw new Error('Игрок не найден.');
  const message = {
    id: nextId('message'),
    from_user_id: Number(fromUserId),
    to_user_id: Number(toUserId),
    text: clean,
    created_at: nowIso(),
  };
  store.directMessages.push(message);
  if (store.directMessages.length > 2000) store.directMessages = store.directMessages.slice(-2000);
  flush();
  return clone(message);
}

function listDirectMessages(userId, peerId, limit = 80, afterId = 0) {
  const uid = Number(userId);
  const pid = Number(peerId);
  const rows = store.directMessages
    .filter((item) => (
      ((item.from_user_id === uid && item.to_user_id === pid) || (item.from_user_id === pid && item.to_user_id === uid)) && item.id > Number(afterId || 0)
    ))
    .sort((a, b) => a.id - b.id)
    .slice(-limit)
    .map((item) => ({
      ...clone(item),
      sender: {
        id: item.from_user_id,
        name: displayNameForUser(item.from_user_id),
        username: publicUsernameForViewer(viewerId, item.from_user_id),
        photoUrl: avatarForUser(item.from_user_id),
      },
      peer: {
        id: pid,
        name: displayNameForUser(pid),
        username: usernameForUser(pid),
        photoUrl: avatarForUser(pid),
      },
    }));
  return rows;
}


function getChatThreads(userId, limit = 20) {
  const uid = Number(userId);
  const latestByPeer = new Map();
  for (const item of store.directMessages) {
    if (item.from_user_id !== uid && item.to_user_id !== uid) continue;
    const peerId = item.from_user_id === uid ? item.to_user_id : item.from_user_id;
    const prev = latestByPeer.get(peerId);
    if (!prev || prev.lastMessage.id < item.id) {
      latestByPeer.set(peerId, { lastMessage: item, unreadCount: 0, unreadReplies: 0 });
    }
    const stateForUser = store.userChatState[String(uid)] || { dmSeen: {} };
    if (item.to_user_id === uid && item.id > Number(stateForUser.dmSeen?.[String(peerId)] || 0) && !item.deleted_at) {
      latestByPeer.get(peerId).unreadCount += 1;
      if (Number(item.reply_to_sender_id || 0) === uid) latestByPeer.get(peerId).unreadReplies += 1;
    }
  }
  return [...latestByPeer.entries()]
    .map(([peerId, data]) => ({
      peer: { id: Number(peerId), name: displayNameForUser(peerId), username: publicUsernameForViewer(uid, peerId), photoUrl: avatarForUser(peerId), level: Number(store.users[String(peerId)]?.level || 1), points: Number(store.users[String(peerId)]?.points || 0), role: getChatRole(peerId) },
      lastMessage: serializeDirectMessage(data.lastMessage, uid),
      unreadCount: data.unreadCount,
      unreadReplies: data.unreadReplies,
    }))
    .sort((a, b) => b.lastMessage.id - a.lastMessage.id)
    .slice(0, limit);
}

function searchChatUsers(query, currentUserId, limit = 20, options = {}) {

  const q = String(query || '').trim().toLowerCase();
  return Object.values(store.users)
    .filter((user) => user.telegram_id !== Number(currentUserId))
    .filter((user) => !q || [user.first_name, user.username, String(user.telegram_id)].join(' ').toLowerCase().includes(q))
    .sort((a, b) => Number(b.points || 0) - Number(a.points || 0))
    .slice(0, limit)
    .map((user) => ({ id: user.telegram_id, name: user.first_name || user.username || `Игрок ${user.telegram_id}`, username: user.username || '', photoUrl: user.photo_url || '', level: Number(user.level || 1), points: Number(user.points || 0) }));
}



const CHAT_CHANNEL_KEYS = ['general', 'qa', 'game'];

function getAdminIds() {
  return new Set(String(process.env.ADMIN_IDS || '')
    .split(',')
    .map((item) => Number(String(item || '').trim()))
    .filter(Boolean));
}

function ensureChatInfra() {
  store.userRoles ||= {};
  store.chatRestrictions ||= {};
  store.userChatState ||= {};
  store.channelMessages ||= { general: [], qa: [], game: [] };
  store.directMessages ||= [];
  store.chatReports ||= [];
  store.moderationLogs ||= [];
  for (const key of CHAT_CHANNEL_KEYS) store.channelMessages[key] ||= [];
}

function ensureChatUserDefaults(userId) {
  ensureChatInfra();
  const uid = String(userId);
  const adminIds = getAdminIds();
  if (!store.userRoles[uid]) store.userRoles[uid] = adminIds.has(Number(userId)) ? 'admin' : 'player';
  if (adminIds.has(Number(userId))) store.userRoles[uid] = 'admin';
  store.chatRestrictions[uid] ||= { muted_until: null, banned: false, note: '', updated_at: nowIso(), updated_by: null };
  store.userChatState[uid] ||= { channelSeen: { general: 0, qa: 0, game: 0 }, dmSeen: {}, lastDirectToastId: 0, lastReplyToastId: 0, spam: { recent: [], lastText: '', lastAt: 0, violations: [] } };
  store.userChatState[uid].channelSeen ||= { general: 0, qa: 0, game: 0 };
  store.userChatState[uid].dmSeen ||= {};
  store.userChatState[uid].lastDirectToastId ||= 0;
  store.userChatState[uid].lastReplyToastId ||= 0;
  store.userChatState[uid].spam ||= { recent: [], lastText: '', lastAt: 0, violations: [] };
}

function getChatRole(userId) {
  ensureChatUserDefaults(userId);
  return store.userRoles[String(userId)] || 'player';
}

function getChatRestriction(userId) {
  ensureChatUserDefaults(userId);
  return clone(store.chatRestrictions[String(userId)]);
}

function getChatPermissions(userId) {
  const role = getChatRole(userId);
  return {
    role,
    canViewModerator: role === 'moderator' || role === 'admin',
    canDeleteMessages: role === 'moderator' || role === 'admin',
    canMute: role === 'moderator' || role === 'admin',
    canBan: role === 'admin',
    canAssignModerators: role === 'admin',
    canViewAdmin: role === 'admin',
  };
}

function assertCanModerate(actorId) {
  const perms = getChatPermissions(actorId);
  if (!perms.canViewModerator) throw new Error('Недостаточно прав для модерации.');
  return perms;
}

function assertCanAdmin(actorId) {
  const perms = getChatPermissions(actorId);
  if (!perms.canViewAdmin) throw new Error('Доступно только администратору.');
  return perms;
}

function assertChatWritable(userId) {
  const restriction = getChatRestriction(userId);
  if (restriction.banned) throw new Error('Вы заблокированы в чате.');
  if (restriction.muted_until && new Date(restriction.muted_until).getTime() > Date.now()) {
    throw new Error(`Чат временно недоступен до ${new Date(restriction.muted_until).toLocaleString('ru-RU')}.`);
  }
}

function lookupMessage(messageId) {
  const id = Number(messageId);
  for (const key of CHAT_CHANNEL_KEYS) {
    const found = store.channelMessages[key].find((item) => item.id === id);
    if (found) return { scope: 'channel', channel: key, message: found };
  }
  const dm = store.directMessages.find((item) => item.id === id);
  if (dm) return { scope: 'direct', message: dm };
  return null;
}


function buildReplyPreview(replyToId, viewerId = null) {
  if (!replyToId) return null;
  const found = lookupMessage(replyToId);
  if (!found?.message) return null;
  const src = found.message;
  const senderId = src.sender_id || src.from_user_id;
  return {
    id: src.id,
    text: src.deleted_at ? '[Удалено модератором]' : src.text,
    sender_id: senderId,
    sender_name: displayNameForUser(senderId),
    sender_username: publicUsernameForViewer(viewerId, senderId),
    channel: src.channel || null,
  };
}

function serializeChannelMessage(item, viewerId = null) {

  const reply = item.reply_to_id ? buildReplyPreview(item.reply_to_id) : null;
  return {
    ...clone(item),
    text: item.deleted_at ? '[Удалено модератором]' : item.text,
    deleted: Boolean(item.deleted_at),
    reply,
    sender: {
      id: item.sender_id,
      name: displayNameForUser(item.sender_id),
      username: publicUsernameForViewer(viewerId, item.sender_id),
      photoUrl: avatarForUser(item.sender_id),
      role: getChatRole(item.sender_id),
    },
    mine: viewerId ? Number(item.sender_id) === Number(viewerId) : false,
    canReply: !item.deleted_at,
  };
}

function serializeDirectMessage(item, viewerId) {
  const peerId = Number(item.from_user_id) === Number(viewerId) ? Number(item.to_user_id) : Number(item.from_user_id);
  const reply = item.reply_to_id ? buildReplyPreview(item.reply_to_id, viewerId) : null;
  return {
    ...clone(item),
    text: item.deleted_at ? '[Удалено модератором]' : item.text,
    deleted: Boolean(item.deleted_at),
    reply,
    sender: {
      id: item.from_user_id,
      name: displayNameForUser(item.from_user_id),
      username: publicUsernameForViewer(viewerId, item.from_user_id),
      photoUrl: avatarForUser(item.from_user_id),
      role: getChatRole(item.from_user_id),
    },
    peer: {
      id: peerId,
      name: displayNameForUser(peerId),
      username: publicUsernameForViewer(viewerId, peerId),
      photoUrl: avatarForUser(peerId),
    },
    mine: Number(item.from_user_id) === Number(viewerId),
    canReply: !item.deleted_at,
  };
}

function ensureChannel(channelKey) {
  ensureChatInfra();
  const key = CHAT_CHANNEL_KEYS.includes(channelKey) ? channelKey : 'general';
  store.channelMessages[key] ||= [];
  return key;
}

function getChatChannels() {
  ensureChatInfra();
  return [
    { key: 'general', title: 'Общий', description: 'Главный канал для всех игроков' },
    { key: 'qa', title: 'Вопросы и ответы', description: 'Помощь, механики и быстрые подсказки' },
    { key: 'game', title: 'Обсуждение игры', description: 'Билды, баланс, предложения и фидбек' },
  ];
}

function addChannelMessage(userId, channelKey, text, replyToId = null) {
  ensureChatUserDefaults(userId);
  assertChatWritable(userId);
  const clean = sanitizeChatText(text);
  if (!clean) throw new Error('Сообщение пустое.');
  const key = ensureChannel(channelKey);
  const reply = buildReplyPreview(replyToId);
  const message = {
    id: nextId('message'),
    channel: key,
    sender_id: Number(userId),
    text: clean,
    reply_to_id: reply?.id || null,
    reply_to_sender_id: reply?.sender_id || null,
    created_at: nowIso(),
    deleted_at: null,
    deleted_by: null,
  };
  store.channelMessages[key].push(message);
  if (store.channelMessages[key].length > 800) store.channelMessages[key] = store.channelMessages[key].slice(-800);
  flush();
  return serializeChannelMessage(message, userId);
}

function listChannelMessages(channelKey, limit = 80, afterId = 0, viewerId = null) {
  const key = ensureChannel(channelKey);
  return store.channelMessages[key]
    .filter((item) => item.id > Number(afterId || 0))
    .sort((a, b) => a.id - b.id)
    .slice(-limit)
    .map((item) => serializeChannelMessage(item, viewerId));
}

function addDirectMessage(fromUserId, toUserId, text, replyToId = null) {
  ensureChatUserDefaults(fromUserId);
  ensureChatUserDefaults(toUserId);
  assertChatWritable(fromUserId);
  const clean = sanitizeChatText(text);
  if (!clean) throw new Error('Сообщение пустое.');
  if (String(fromUserId) === String(toUserId)) throw new Error('Нельзя писать самому себе.');
  if (!store.users[String(toUserId)]) throw new Error('Игрок не найден.');
  const targetRestriction = getChatRestriction(toUserId);
  if (targetRestriction.banned) throw new Error('Игрок недоступен для переписки.');
  const reply = buildReplyPreview(replyToId);
  const message = {
    id: nextId('message'),
    from_user_id: Number(fromUserId),
    to_user_id: Number(toUserId),
    text: clean,
    reply_to_id: reply?.id || null,
    reply_to_sender_id: reply?.sender_id || null,
    created_at: nowIso(),
    deleted_at: null,
    deleted_by: null,
  };
  store.directMessages.push(message);
  if (store.directMessages.length > 5000) store.directMessages = store.directMessages.slice(-5000);
  flush();
  return serializeDirectMessage(message, fromUserId);
}

function listDirectMessages(userId, peerId, limit = 80, afterId = 0) {
  ensureChatUserDefaults(userId);
  ensureChatUserDefaults(peerId);
  const uid = Number(userId);
  const pid = Number(peerId);
  return store.directMessages
    .filter((item) => (((item.from_user_id === uid && item.to_user_id === pid) || (item.from_user_id === pid && item.to_user_id === uid)) && item.id > Number(afterId || 0)))
    .sort((a, b) => a.id - b.id)
    .slice(-limit)
    .map((item) => serializeDirectMessage(item, uid));
}


function getChatThreads(userId, limit = 20) {
  const uid = Number(userId);
  const latestByPeer = new Map();
  for (const item of store.directMessages) {
    if (item.from_user_id !== uid && item.to_user_id !== uid) continue;
    const peerId = item.from_user_id === uid ? item.to_user_id : item.from_user_id;
    const prev = latestByPeer.get(peerId);
    if (!prev || prev.lastMessage.id < item.id) {
      latestByPeer.set(peerId, { lastMessage: item, unreadCount: 0, unreadReplies: 0 });
    }
    const stateForUser = store.userChatState[String(uid)] || { dmSeen: {} };
    if (item.to_user_id === uid && item.id > Number(stateForUser.dmSeen?.[String(peerId)] || 0) && !item.deleted_at) {
      latestByPeer.get(peerId).unreadCount += 1;
      if (Number(item.reply_to_sender_id || 0) === uid) latestByPeer.get(peerId).unreadReplies += 1;
    }
  }
  return [...latestByPeer.entries()]
    .map(([peerId, data]) => ({
      peer: { id: Number(peerId), name: displayNameForUser(peerId), username: publicUsernameForViewer(uid, peerId), photoUrl: avatarForUser(peerId), level: Number(store.users[String(peerId)]?.level || 1), points: Number(store.users[String(peerId)]?.points || 0), role: getChatRole(peerId) },
      lastMessage: serializeDirectMessage(data.lastMessage, uid),
      unreadCount: data.unreadCount,
      unreadReplies: data.unreadReplies,
    }))
    .sort((a, b) => b.lastMessage.id - a.lastMessage.id)
    .slice(0, limit);
}

function searchChatUsers(query, currentUserId, limit = 20, options = {}) {

  ensureChatUserDefaults(currentUserId);
  const q = String(query || '').trim().toLowerCase();
  return Object.values(store.users)
    .filter((user) => user.telegram_id !== Number(currentUserId))
    .filter((user) => !q || [user.first_name, user.username, String(user.telegram_id)].join(' ').toLowerCase().includes(q))
    .sort((a, b) => Number(b.points || 0) - Number(a.points || 0))
    .slice(0, limit)
    .map((user) => ({ id: user.telegram_id, name: user.first_name || user.username || `Игрок ${user.telegram_id}`, username: user.username || '', photoUrl: user.photo_url || '', level: Number(user.level || 0), points: Number(user.points || 0), role: getChatRole(user.telegram_id), restriction: getChatRestriction(user.telegram_id) }));
}

function markChannelSeen(userId, channelKey, messageId) {
  ensureChatUserDefaults(userId);
  const key = ensureChannel(channelKey);
  const uid = String(userId);
  store.userChatState[uid].channelSeen[key] = Math.max(Number(store.userChatState[uid].channelSeen[key] || 0), Number(messageId || 0));
  flush();
}

function markDirectSeen(userId, peerId, messageId) {
  ensureChatUserDefaults(userId);
  const uid = String(userId);
  store.userChatState[uid].dmSeen[String(peerId)] = Math.max(Number(store.userChatState[uid].dmSeen[String(peerId)] || 0), Number(messageId || 0));
  flush();
}

function computeUnreadSummary(userId) {
  ensureChatUserDefaults(userId);
  const uid = Number(userId);
  const seen = store.userChatState[String(userId)] || { channelSeen: {}, dmSeen: {} };
  const channels = {};
  let totalReplies = 0;
  let totalDirect = 0;
  for (const key of CHAT_CHANNEL_KEYS) {
    const lastSeen = Number(seen.channelSeen?.[key] || 0);
    const rows = store.channelMessages[key].filter((item) => item.id > lastSeen && !item.deleted_at && item.sender_id !== uid);
    const unreadReplies = rows.filter((item) => Number(item.reply_to_sender_id || 0) === uid).length;
    channels[key] = { unreadCount: rows.length, unreadReplies };
    totalReplies += unreadReplies;
  }
  const threadMap = {};
  for (const item of store.directMessages) {
    if (item.to_user_id !== uid || item.deleted_at) continue;
    const peerId = String(item.from_user_id);
    const lastSeen = Number(seen.dmSeen?.[peerId] || 0);
    if (item.id <= lastSeen) continue;
    threadMap[peerId] ||= { unreadCount: 0, unreadReplies: 0 };
    threadMap[peerId].unreadCount += 1;
    totalDirect += 1;
    if (Number(item.reply_to_sender_id || 0) === uid) threadMap[peerId].unreadReplies += 1;
  }
  return {
    channels,
    direct: threadMap,
    totals: {
      directUnread: totalDirect,
      channelRepliesUnread: totalReplies,
      allUnread: totalDirect + Object.values(channels).reduce((sum, item) => sum + item.unreadCount, 0),
    },
  };
}


function getChatBootstrap(userId) {
  ensureChatUserDefaults(userId);
  const perms = getChatPermissions(userId);
  return {
    channels: getChatChannels(),
    threads: getChatThreads(userId, 24),
    suggestions: [],
    currentUserId: Number(userId),
    currentRole: getChatRole(userId),
    permissions: perms,
    unread: computeUnreadSummary(userId),
  };
}

function getRecentMessages(limit = 120) {
  ensureChatInfra();
  const merged = [];
  for (const key of CHAT_CHANNEL_KEYS) {
    for (const item of store.channelMessages[key]) merged.push({ scope: 'channel', channel: key, message: item });
  }
  for (const item of store.directMessages) merged.push({ scope: 'direct', message: item });
  return merged
    .sort((a, b) => b.message.id - a.message.id)
    .slice(0, limit)
    .map((entry) => ({
      id: entry.message.id,
      scope: entry.scope,
      channel: entry.channel || null,
      text: entry.message.deleted_at ? '[Удалено модератором]' : entry.message.text,
      created_at: entry.message.created_at,
      deleted: Boolean(entry.message.deleted_at),
      sender: {
        id: entry.message.sender_id || entry.message.from_user_id,
        name: displayNameForUser(entry.message.sender_id || entry.message.from_user_id),
        username: publicUsernameForViewer(actorId, entry.message.sender_id || entry.message.from_user_id),
        role: getChatRole(entry.message.sender_id || entry.message.from_user_id),
      },
      target: entry.scope === 'direct'
        ? { id: entry.message.to_user_id, name: displayNameForUser(entry.message.to_user_id), username: usernameForUser(entry.message.to_user_id) }
        : null,
      reply: entry.message.reply_to_id ? buildReplyPreview(entry.message.reply_to_id, viewerId) : null,
    }));
}

function deleteChatMessage(actorId, messageId, reason = '') {
  const perms = assertCanModerate(actorId);
  const found = lookupMessage(messageId);
  if (!found?.message) throw new Error('Сообщение не найдено.');
  if (found.message.deleted_at) throw new Error('Сообщение уже удалено.');
  found.message.deleted_at = nowIso();
  found.message.deleted_by = Number(actorId);
  found.message.delete_reason = String(reason || '').slice(0, 160);
  flush();
  return { ok: true, messageId: Number(messageId), byRole: perms.role };
}

function setChatRole(actorId, targetUserId, role) {
  assertCanAdmin(actorId);
  const targetId = String(targetUserId);
  if (!store.users[targetId]) throw new Error('Игрок не найден.');
  if (!['player', 'moderator', 'admin'].includes(role)) throw new Error('Некорректная роль.');
  if (role === 'admin') throw new Error('Назначение второго администратора через панель отключено.');
  ensureChatUserDefaults(targetUserId);
  store.userRoles[targetId] = role;
  flush();
  return { ok: true, userId: Number(targetUserId), role };
}

function setChatRestriction(actorId, targetUserId, patch) {
  const perms = assertCanModerate(actorId);
  const targetId = String(targetUserId);
  if (!store.users[targetId]) throw new Error('Игрок не найден.');
  ensureChatUserDefaults(targetUserId);
  if (patch.banned && !perms.canBan) throw new Error('Только администратор может блокировать игрока.');
  const current = store.chatRestrictions[targetId] || { muted_until: null, banned: false };
  store.chatRestrictions[targetId] = {
    ...current,
    muted_until: Object.prototype.hasOwnProperty.call(patch, 'muted_until') ? patch.muted_until : current.muted_until,
    banned: Object.prototype.hasOwnProperty.call(patch, 'banned') ? Boolean(patch.banned) : current.banned,
    note: patch.note !== undefined ? String(patch.note || '').slice(0, 160) : current.note,
    updated_at: nowIso(),
    updated_by: Number(actorId),
  };
  flush();
  return { ok: true, userId: Number(targetUserId), restriction: clone(store.chatRestrictions[targetId]) };
}


function getModerationPanel(actorId, query = '') {
  const perms = assertCanModerate(actorId);
  const q = String(query || '').trim();
  const users = q ? searchChatUsers(q, actorId, 60, { allowUsernameLookup: true, allowUsernameDisplay: false }) : [];
  const openReports = listMessageReports('open', 80);
  return {
    permissions: perms,
    users,
    recentMessages: getRecentMessages(120, 0, actorId),
    reports: openReports,
    logs: listModerationLogs(80),
    stats: {
      totalUsers: Object.keys(store.users).length,
      mutedUsers: Object.values(store.chatRestrictions || {}).filter((item) => item?.muted_until && new Date(item.muted_until).getTime() > Date.now()).length,
      bannedUsers: Object.values(store.chatRestrictions || {}).filter((item) => item?.banned).length,
      directThreads: getRecentMessages(999, 0, actorId).filter((item) => item.scope === 'direct').length,
      openReports: openReports.length,
      searchMode: q ? `Найдено: ${users.length}` : 'Введите имя, ID или @тег для поиска игрока',
    },
  };
}

function getAdminPanel(actorId, query = '') {
  assertCanAdmin(actorId);
  const base = getModerationPanel(actorId, query);
  return {
    ...base,
    users: query ? searchChatUsers(query, actorId, 60, { allowUsernameLookup: true, allowUsernameDisplay: true }) : [],
    roles: ['player', 'moderator'],
  };
}

function addModerationLog(actorId, action, payload = {}) {
  ensureChatInfra();
  const entry = {
    id: nextId('moderationLog'),
    actor_id: Number(actorId || 0),
    action: String(action || 'unknown'),
    payload,
    created_at: nowIso(),
  };
  store.moderationLogs.unshift(entry);
  if (store.moderationLogs.length > 600) store.moderationLogs = store.moderationLogs.slice(0, 600);
  flush();
  return clone(entry);
}

function listModerationLogs(limit = 60) {
  ensureChatInfra();
  return (store.moderationLogs || []).slice(0, limit).map((item) => ({
    ...clone(item),
    actor: {
      id: item.actor_id,
      name: displayNameForUser(item.actor_id),
      username: usernameForUser(item.actor_id),
      role: getChatRole(item.actor_id),
    },
  }));
}

function sanitizeReportReason(reason) {
  return String(reason || '').trim().slice(0, 160) || 'spam';
}

function serializeReport(report) {
  return {
    ...clone(report),
    reporter: {
      id: report.reporter_id,
      name: displayNameForUser(report.reporter_id),
      username: usernameForUser(report.reporter_id),
      role: getChatRole(report.reporter_id),
    },
    reportedUser: {
      id: report.reported_user_id,
      name: displayNameForUser(report.reported_user_id),
      username: usernameForUser(report.reported_user_id),
      role: getChatRole(report.reported_user_id),
    },
    resolvedBy: report.resolved_by ? {
      id: report.resolved_by,
      name: displayNameForUser(report.resolved_by),
      username: usernameForUser(report.resolved_by),
      role: getChatRole(report.resolved_by),
    } : null,
  };
}

function createMessageReport(reporterId, messageId, reason = 'spam') {
  ensureChatUserDefaults(reporterId);
  const found = lookupMessage(messageId);
  if (!found?.message) throw new Error('Сообщение не найдено.');
  const authorId = Number(found.message.sender_id || found.message.from_user_id || 0);
  if (authorId === Number(reporterId)) throw new Error('Нельзя жаловаться на собственное сообщение.');
  const existing = (store.chatReports || []).find((item) => item.message_id === Number(messageId) && item.reporter_id === Number(reporterId) && item.status === 'open');
  if (existing) throw new Error('Ты уже отправлял жалобу на это сообщение.');
  const report = {
    id: nextId('report'),
    message_id: Number(messageId),
    reporter_id: Number(reporterId),
    reported_user_id: authorId,
    scope: found.scope,
    channel: found.channel || null,
    reason: sanitizeReportReason(reason),
    status: 'open',
    note: '',
    created_at: nowIso(),
    resolved_at: null,
    resolved_by: null,
    snapshot: {
      text: found.message.deleted_at ? '[Удалено модератором]' : found.message.text,
      created_at: found.message.created_at,
      reply_to_id: found.message.reply_to_id || null,
    },
  };
  store.chatReports.unshift(report);
  if (store.chatReports.length > 800) store.chatReports = store.chatReports.slice(0, 800);
  flush();
  addModerationLog(reporterId, 'report_created', { reportId: report.id, messageId: Number(messageId), reportedUserId: authorId, scope: report.scope, channel: report.channel, reason: report.reason });
  return serializeReport(report);
}

function listMessageReports(status = 'open', limit = 80) {
  ensureChatInfra();
  return (store.chatReports || [])
    .filter((item) => (status === 'all' ? true : item.status === status))
    .slice(0, limit)
    .map((item) => serializeReport(item));
}

function resolveMessageReport(actorId, reportId, resolution = 'reviewed', note = '') {
  assertCanModerate(actorId);
  const report = (store.chatReports || []).find((item) => item.id === Number(reportId));
  if (!report) throw new Error('Жалоба не найдена.');
  report.status = resolution === 'dismissed' ? 'dismissed' : 'resolved';
  report.note = String(note || '').slice(0, 200);
  report.resolved_at = nowIso();
  report.resolved_by = Number(actorId);
  flush();
  addModerationLog(actorId, 'report_resolved', { reportId: report.id, resolution: report.status, messageId: report.message_id, reportedUserId: report.reported_user_id, note: report.note });
  return serializeReport(report);
}

function assertChatAntiSpam(userId, cleanText) {
  ensureChatUserDefaults(userId);
  const spam = store.userChatState[String(userId)].spam || { recent: [], lastText: '', lastAt: 0, violations: [] };
  const now = Date.now();
  spam.recent = (spam.recent || []).filter((ts) => now - ts < 10000);
  spam.violations = (spam.violations || []).filter((ts) => now - ts < 60000);

  let violation = '';
  if (spam.recent.length >= 4) violation = 'Слишком много сообщений подряд. Подожди несколько секунд.';
  else if (spam.lastText && spam.lastText === cleanText && now - Number(spam.lastAt || 0) < 15000) violation = 'Не отправляй одно и то же сообщение подряд.';

  if (violation) {
    spam.violations.push(now);
    if (spam.violations.length >= 6) {
      store.chatRestrictions[String(userId)] = {
        ...(store.chatRestrictions[String(userId)] || {}),
        muted_until: new Date(now + 10 * 60 * 1000).toISOString(),
        banned: false,
        note: 'Авто-мут антиспама',
        updated_at: nowIso(),
        updated_by: 0,
      };
      flush();
      addModerationLog(0, 'auto_mute_spam', { userId: Number(userId), mutedUntil: store.chatRestrictions[String(userId)].muted_until });
      throw new Error('Сработал антиспам: чат временно заблокирован на 10 минут.');
    }
    store.userChatState[String(userId)].spam = spam;
    flush();
    throw new Error(violation);
  }

  spam.recent.push(now);
  spam.lastText = cleanText;
  spam.lastAt = now;
  store.userChatState[String(userId)].spam = spam;
}

function addChannelMessage(userId, channelKey, text, replyToId = null) {
  ensureChatUserDefaults(userId);
  assertChatWritable(userId);
  const clean = sanitizeChatText(text);
  if (!clean) throw new Error('Сообщение пустое.');
  assertChatAntiSpam(userId, clean);
  const key = ensureChannel(channelKey);
  const reply = buildReplyPreview(replyToId);
  const message = {
    id: nextId('message'),
    channel: key,
    sender_id: Number(userId),
    text: clean,
    reply_to_id: reply?.id || null,
    reply_to_sender_id: reply?.sender_id || null,
    created_at: nowIso(),
    deleted_at: null,
    deleted_by: null,
  };
  store.channelMessages[key].push(message);
  if (store.channelMessages[key].length > 1500) store.channelMessages[key] = store.channelMessages[key].slice(-1500);
  flush();
  insertNormalizedChatMessage(message, 'channel');
  return serializeChannelMessage(message, userId);
}

function listChannelMessages(channelKey, limit = 80, afterId = 0, viewerId = null, beforeId = 0) {
  const key = ensureChannel(channelKey);
  let rows = [...store.channelMessages[key]];
  if (afterId) rows = rows.filter((item) => item.id > Number(afterId));
  if (beforeId) rows = rows.filter((item) => item.id < Number(beforeId));
  rows.sort((a, b) => a.id - b.id);
  const total = rows.length;
  const slice = rows.slice(-Math.max(1, Math.min(100, Number(limit || 80))));
  return {
    messages: slice.map((item) => serializeChannelMessage(item, viewerId)),
    hasMore: total > slice.length,
    nextBeforeId: slice[0]?.id || null,
  };
}

function addDirectMessage(fromUserId, toUserId, text, replyToId = null) {
  ensureChatUserDefaults(fromUserId);
  ensureChatUserDefaults(toUserId);
  assertChatWritable(fromUserId);
  const clean = sanitizeChatText(text);
  if (!clean) throw new Error('Сообщение пустое.');
  assertChatAntiSpam(fromUserId, clean);
  if (String(fromUserId) === String(toUserId)) throw new Error('Нельзя писать самому себе.');
  if (!store.users[String(toUserId)]) throw new Error('Игрок не найден.');
  const targetRestriction = getChatRestriction(toUserId);
  if (targetRestriction.banned) throw new Error('Игрок недоступен для переписки.');
  const reply = buildReplyPreview(replyToId);
  const message = {
    id: nextId('message'),
    from_user_id: Number(fromUserId),
    to_user_id: Number(toUserId),
    text: clean,
    reply_to_id: reply?.id || null,
    reply_to_sender_id: reply?.sender_id || null,
    created_at: nowIso(),
    deleted_at: null,
    deleted_by: null,
  };
  store.directMessages.push(message);
  if (store.directMessages.length > 12000) store.directMessages = store.directMessages.slice(-12000);
  flush();
  insertNormalizedChatMessage(message, 'direct');
  return serializeDirectMessage(message, fromUserId);
}

function listDirectMessages(userId, peerId, limit = 80, afterId = 0, beforeId = 0) {
  ensureChatUserDefaults(userId);
  ensureChatUserDefaults(peerId);
  const uid = Number(userId);
  const pid = Number(peerId);
  let rows = store.directMessages.filter((item) => ((item.from_user_id === uid && item.to_user_id === pid) || (item.from_user_id === pid && item.to_user_id === uid)));
  if (afterId) rows = rows.filter((item) => item.id > Number(afterId));
  if (beforeId) rows = rows.filter((item) => item.id < Number(beforeId));
  rows.sort((a, b) => a.id - b.id);
  const total = rows.length;
  const slice = rows.slice(-Math.max(1, Math.min(100, Number(limit || 80))));
  return {
    messages: slice.map((item) => serializeDirectMessage(item, uid)),
    hasMore: total > slice.length,
    nextBeforeId: slice[0]?.id || null,
  };
}

function getRecentMessages(limit = 120, beforeId = 0, viewerId = null) {
  ensureChatInfra();
  const merged = [];
  for (const key of CHAT_CHANNEL_KEYS) for (const item of store.channelMessages[key]) merged.push({ scope: 'channel', channel: key, message: item });
  for (const item of store.directMessages) merged.push({ scope: 'direct', message: item });
  let rows = merged.sort((a, b) => b.message.id - a.message.id);
  if (beforeId) rows = rows.filter((entry) => entry.message.id < Number(beforeId));
  return rows
    .slice(0, limit)
    .map((entry) => ({
      id: entry.message.id,
      scope: entry.scope,
      channel: entry.channel || null,
      text: entry.message.deleted_at ? '[Удалено модератором]' : entry.message.text,
      created_at: entry.message.created_at,
      deleted: Boolean(entry.message.deleted_at),
      sender: {
        id: entry.message.sender_id || entry.message.from_user_id,
        name: displayNameForUser(entry.message.sender_id || entry.message.from_user_id),
        username: publicUsernameForViewer(actorId, entry.message.sender_id || entry.message.from_user_id),
        role: getChatRole(entry.message.sender_id || entry.message.from_user_id),
      },
      target: entry.scope === 'direct' ? { id: entry.message.to_user_id, name: displayNameForUser(entry.message.to_user_id), username: publicUsernameForViewer(actorId, entry.message.to_user_id) } : null,
      reply: entry.message.reply_to_id ? buildReplyPreview(entry.message.reply_to_id, viewerId) : null,
      reportsOpen: (store.chatReports || []).filter((item) => item.message_id === entry.message.id && item.status === 'open').length,
    }));
}

function deleteChatMessage(actorId, messageId, reason = '') {
  const perms = assertCanModerate(actorId);
  const found = lookupMessage(messageId);
  if (!found?.message) throw new Error('Сообщение не найдено.');
  if (found.message.deleted_at) throw new Error('Сообщение уже удалено.');
  found.message.deleted_at = nowIso();
  found.message.deleted_by = Number(actorId);
  found.message.delete_reason = String(reason || '').slice(0, 160);
  flush();
  updateNormalizedChatDeleted(messageId, found.message.deleted_at, { deleted_by: Number(actorId), delete_reason: found.message.delete_reason });
  addModerationLog(actorId, 'message_deleted', { messageId: Number(messageId), reason: found.message.delete_reason, byRole: perms.role, scope: found.scope, channel: found.channel || null, senderId: found.message.sender_id || found.message.from_user_id });
  return { ok: true, messageId: Number(messageId), byRole: perms.role };
}

function setChatRole(actorId, targetUserId, role) {
  assertCanAdmin(actorId);
  const targetId = String(targetUserId);
  if (!store.users[targetId]) throw new Error('Игрок не найден.');
  if (!['player', 'moderator', 'admin'].includes(role)) throw new Error('Некорректная роль.');
  if (role === 'admin') throw new Error('Назначение второго администратора через панель отключено.');
  ensureChatUserDefaults(targetUserId);
  store.userRoles[targetId] = role;
  flush();
  addModerationLog(actorId, 'role_changed', { userId: Number(targetUserId), role });
  return { ok: true, userId: Number(targetUserId), role };
}

function setChatRestriction(actorId, targetUserId, patch) {
  const perms = assertCanModerate(actorId);
  const targetId = String(targetUserId);
  if (!store.users[targetId]) throw new Error('Игрок не найден.');
  ensureChatUserDefaults(targetUserId);
  if (patch.banned && !perms.canBan) throw new Error('Только администратор может блокировать игрока.');
  const current = store.chatRestrictions[targetId] || { muted_until: null, banned: false };
  store.chatRestrictions[targetId] = {
    ...current,
    muted_until: Object.prototype.hasOwnProperty.call(patch, 'muted_until') ? patch.muted_until : current.muted_until,
    banned: Object.prototype.hasOwnProperty.call(patch, 'banned') ? Boolean(patch.banned) : current.banned,
    note: patch.note !== undefined ? String(patch.note || '').slice(0, 160) : current.note,
    updated_at: nowIso(),
    updated_by: Number(actorId),
  };
  flush();
  const action = patch.banned === true ? 'user_banned' : patch.banned === false ? 'user_unbanned' : patch.muted_until ? 'user_muted' : 'user_unmuted';
  addModerationLog(actorId, action, { userId: Number(targetUserId), restriction: clone(store.chatRestrictions[targetId]) });
  return { ok: true, userId: Number(targetUserId), restriction: clone(store.chatRestrictions[targetId]) };
}


function getModerationPanel(actorId, query = '') {
  const perms = assertCanModerate(actorId);
  const q = String(query || '').trim();
  const users = q ? searchChatUsers(q, actorId, 60, { allowUsernameLookup: true, allowUsernameDisplay: false }) : [];
  const openReports = listMessageReports('open', 80);
  return {
    permissions: perms,
    users,
    recentMessages: getRecentMessages(120, 0, actorId),
    reports: openReports,
    logs: listModerationLogs(80),
    stats: {
      totalUsers: Object.keys(store.users).length,
      mutedUsers: Object.values(store.chatRestrictions || {}).filter((item) => item?.muted_until && new Date(item.muted_until).getTime() > Date.now()).length,
      bannedUsers: Object.values(store.chatRestrictions || {}).filter((item) => item?.banned).length,
      directThreads: getRecentMessages(999, 0, actorId).filter((item) => item.scope === 'direct').length,
      openReports: openReports.length,
      searchMode: q ? `Найдено: ${users.length}` : 'Введите имя, ID или @тег для поиска игрока',
    },
  };
}

function getAdminPanel(actorId, query = '') {
  assertCanAdmin(actorId);
  const base = getModerationPanel(actorId, query);
  return {
    ...base,
    users: query ? searchChatUsers(query, actorId, 60, { allowUsernameLookup: true, allowUsernameDisplay: true }) : [],
    roles: ['player', 'moderator'],
  };
}


function paginateCollection(items, page = 1, perPage = 5) {
  const safePerPage = Math.max(1, Math.min(25, Number(perPage || 5)));
  const safePage = Math.max(1, Number(page || 1));
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / safePerPage));
  const currentPage = Math.min(safePage, pages);
  const start = (currentPage - 1) * safePerPage;
  return {
    items: items.slice(start, start + safePerPage),
    page: currentPage,
    pages,
    total,
    perPage: safePerPage,
    hasPrev: currentPage > 1,
    hasNext: currentPage < pages,
  };
}

function listModerationLogsFiltered(options = {}) {
  ensureChatInfra();
  const actorQuery = String(options.actorQuery || '').trim().toLowerCase();
  const limit = Math.max(1, Math.min(600, Number(options.limit || 600)));
  let rows = (store.moderationLogs || []).slice(0, limit);
  if (actorQuery) {
    rows = rows.filter((item) => {
      const actorName = displayNameForUser(item.actor_id).toLowerCase();
      const actorUsername = usernameForUser(item.actor_id).toLowerCase();
      const actorId = String(item.actor_id || '');
      return actorName.includes(actorQuery) || actorUsername.includes(actorQuery.replace(/^@/, '')) || actorId.includes(actorQuery.replace(/^@/, ''));
    });
  }
  return rows.map((item) => ({
    ...clone(item),
    actor: {
      id: item.actor_id,
      name: displayNameForUser(item.actor_id),
      username: usernameForUser(item.actor_id),
      role: getChatRole(item.actor_id),
    },
  }));
}

function getModerationPanel(actorId, query = '', options = {}) {
  const perms = assertCanModerate(actorId);
  const q = String(query || '').trim();
  const opts = {
    userPage: Number(options.userPage || 1),
    logPage: Number(options.logPage || 1),
    reportPage: Number(options.reportPage || 1),
    messagePage: Number(options.messagePage || 1),
    logActor: String(options.logActor || ''),
  };
  const users = q ? searchChatUsers(q, actorId, 120, { allowUsernameLookup: true, allowUsernameDisplay: false }) : [];
  const openReports = listMessageReports('open', 200);
  const logs = listModerationLogsFiltered({ actorQuery: opts.logActor, limit: 600 });
  const recentMessages = getRecentMessages(200, 0, actorId);
  return {
    permissions: perms,
    users: paginateCollection(users, opts.userPage, 5),
    recentMessages: paginateCollection(recentMessages, opts.messagePage, 5),
    reports: paginateCollection(openReports, opts.reportPage, 5),
    logs: paginateCollection(logs, opts.logPage, 5),
    stats: {
      totalUsers: Object.keys(store.users).length,
      mutedUsers: Object.values(store.chatRestrictions || {}).filter((item) => item?.muted_until && new Date(item.muted_until).getTime() > Date.now()).length,
      bannedUsers: Object.values(store.chatRestrictions || {}).filter((item) => item?.banned).length,
      directThreads: getRecentMessages(999, 0, actorId).filter((item) => item.scope === 'direct').length,
      openReports: openReports.length,
      searchMode: q ? `Найдено: ${users.length}` : 'Введите имя, ID или @тег для поиска игрока',
      logActor: opts.logActor,
    },
  };
}

function getAdminPanel(actorId, query = '', options = {}) {
  assertCanAdmin(actorId);
  const base = getModerationPanel(actorId, query, options);
  const q = String(query || '').trim();
  const users = q ? searchChatUsers(q, actorId, 120, { allowUsernameLookup: true, allowUsernameDisplay: true }) : [];
  return {
    ...base,
    users: paginateCollection(users, Number(options.userPage || 1), 5),
    roles: ['player', 'moderator'],
  };
}



function getUserPets(userId) {
  return clone(store.userPets[String(userId)] || []);
}

function saveUserPets(userId, pets) {
  store.userPets[String(userId)] = clone(pets || []);
  flush();
  return getUserPets(userId);
}

function getUserPetState(userId) {
  return clone(store.userPetState[String(userId)] || { lastAnimalTier: 0 });
}

function updateUserPetState(userId, patch = {}) {
  const key = String(userId);
  store.userPetState[key] ||= { lastAnimalTier: 0 };
  store.userPetState[key] = { ...store.userPetState[key], ...patch };
  flush();
  return getUserPetState(userId);
}


function defaultArenaState() {
  return { rating: 1000, fights: [], day: null, stageKey: null, freeUsed: 0, extraUsed: 0, bestLeague: 'bronze', attackedToday: {}, battleClass: 'vanguard', defense: { classKey: 'vanguard', tactic: 'balanced' }, defenseLog: [] };
}

function getUserArenaState(userId) {
  const key = String(userId);
  return clone(store.userArena?.[key] || defaultArenaState());
}

function saveUserArenaState(userId, arenaState) {
  const key = String(userId);
  store.userArena ||= {};
  store.userArena[key] = { ...defaultArenaState(), ...(arenaState || {}) };
  flush();
  return getUserArenaState(userId);
}

function addArenaFight(row = {}) {
  store.arenaFights ||= [];
  const entry = { ...row, fight_id: String(row.fight_id || row.id || `${Date.now()}-${Math.random().toString(36).slice(2)}`), created_at: row.created_at || nowIso() };
  store.arenaFights.push(entry);
  if (store.arenaFights.length > 5000) store.arenaFights = store.arenaFights.slice(-5000);
  flush();
  insertNormalizedArenaFight(entry);
  return clone(entry);
}

function listArenaFightsForUserToday(userId) {
  const today = new Date().toISOString().slice(0, 10);
  return (store.arenaFights || []).filter((item) => Number(item.attacker_user_id || 0) === Number(userId) && String(item.created_at || '').slice(0, 10) === today).map((item) => clone(item));
}


function addAnalyticsEvent(userId, eventName, properties = {}, sessionId = null) {
  store.analyticsEvents ||= [];
  const entry = { user_id: userId ? Number(userId) : null, event_name: String(eventName || ''), properties: clone(properties || {}), session_id: sessionId || null, created_at: nowIso() };
  store.analyticsEvents.push(entry);
  if (store.analyticsEvents.length > 20000) store.analyticsEvents = store.analyticsEvents.slice(-20000);
  flush();
  insertNormalizedAnalyticsEvent(entry);
  return clone(entry);
}

function getAnalyticsSummary() {
  const events = store.analyticsEvents || [];
  const users = Object.values(store.users || {});
  const count = (name) => events.filter((event) => event.event_name === name).length;
  const unique = (name) => new Set(events.filter((event) => event.event_name === name).map((event) => event.user_id).filter(Boolean)).size;
  const payers = new Set((store.purchases || []).filter((p) => p.status === 'paid').map((p) => Number(p.user_id))).size;
  const paidRevenueStars = (store.purchases || []).filter((p) => p.status === 'paid').reduce((sum, p) => sum + Number(p.stars_amount || 0), 0);
  const created = users.map((user) => new Date(user.created_at || user.first_seen_at || user.last_active_at || nowIso()).getTime());
  const active = users.map((user) => new Date(user.last_active_at || user.created_at || nowIso()).getTime());
  const now = Date.now();
  const d1Eligible = users.filter((_, i) => now - created[i] >= 24 * 3600 * 1000);
  const d7Eligible = users.filter((_, i) => now - created[i] >= 7 * 24 * 3600 * 1000);
  const d1Retained = d1Eligible.filter((_, i) => active[i] - created[i] >= 24 * 3600 * 1000).length;
  const d7Retained = d7Eligible.filter((_, i) => active[i] - created[i] >= 7 * 24 * 3600 * 1000).length;
  return {
    totalUsers: users.length,
    eventsTracked: events.length,
    onboardingStarted: unique('onboarding_step_seen'),
    onboardingCompleted: unique('onboarding_completed'),
    starsPurchases: count('stars_purchase_paid'),
    payers,
    conversionRate: users.length ? Number((payers / users.length).toFixed(4)) : 0,
    revenueStars: paidRevenueStars,
    arppuStars: payers ? Number((paidRevenueStars / payers).toFixed(2)) : 0,
    arenaFights: count('arena_fight_finished'),
    arenaUniqueFighters: unique('arena_fight_finished'),
    battlePassPremium: unique('battle_pass_premium_unlocked'),
    battlePassCompleted: unique('battle_pass_final_claimed'),
    d1Retention: d1Eligible.length ? Number((d1Retained / d1Eligible.length).toFixed(4)) : null,
    d7Retention: d7Eligible.length ? Number((d7Retained / d7Eligible.length).toFixed(4)) : null,
  };
}

process.on('beforeExit', () => { try { if (flushPending) flushNow(); } catch (_error) {} });
module.exports = {
  initDb,
  ensureUser,
  getUser,
  listUsers,
  getUpgrades,
  updateUpgradeLevel,
  updateUserFields,
  addTransaction,
  listTransactions,
  listArticles,
  createArticle,
  createWithdrawRequest,
  getWithdrawRequest,
  getPendingWithdraws,
  updateWithdrawRequest,
  addUserCosmetic,
  userOwnsCosmetic,
  listUserCosmetics,
  addUserMutation,
  userOwnsMutation,
  getUserMutationInventory,
  getUserMutationProgress,
  getUserTalents,
  updateUserMutationProgress,
  updateUserTalents,
  listUserMutations,
  consumeMutationCopies,
  getUserChests,
  getUserPity,
  updateUserPity,
  getUserWeeklyProgress,
  setUserWeeklyProgress,
  getUserPets,
  saveUserPets,
  getUserPetState,
  updateUserPetState,
  getUserArenaState,
  saveUserArenaState,
  addArenaFight,
  listArenaFightsForUserToday,
  addAnalyticsEvent,
  getAnalyticsSummary,
  addChest,
  removeChest,
  getUserDungeonProgress,
  updateDungeonProgress,
  getDungeonSession,
  saveDungeonSession,
  clearDungeonSession,
  createPurchase,
  getPurchaseByPayload,
  updatePurchaseStatus,
  recentPendingPurchase,
  getStats,
  nowIso,
  getChatChannels,
  addChannelMessage,
  listChannelMessages,
  addDirectMessage,
  listDirectMessages,
  getChatThreads,
  searchChatUsers,
  getChatBootstrap,
  markChannelSeen,
  markDirectSeen,
  computeUnreadSummary,
  getChatRole,
  getChatPermissions,
  getChatRestriction,
  getModerationPanel,
  getAdminPanel,
  setChatRole,
  setChatRestriction,
  deleteChatMessage,
  getRecentMessages,
  ensureChatUserDefaults,
  createMessageReport,
  listMessageReports,
  resolveMessageReport,
  listModerationLogs,
  addModerationLog,
  flushNow,
};
