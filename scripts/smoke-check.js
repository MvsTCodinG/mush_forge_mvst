/* eslint-disable no-console */
const requiredProd = ['BOT_TOKEN', 'WEB_APP_URL', 'DB_BACKEND'];

function fail(message) {
  console.error(`❌ ${message}`);
  process.exitCode = 1;
}

function ok(message) {
  console.log(`✅ ${message}`);
}

for (const key of requiredProd) {
  if (!process.env[key]) fail(`Не задана переменная ${key}`);
  else ok(`${key} задана`);
}

if (process.env.DB_BACKEND === 'postgres') {
  if (!process.env.DATABASE_URL) fail('DB_BACKEND=postgres требует DATABASE_URL');
  else ok('DATABASE_URL задан');
}

if (process.env.WEB_APP_URL && !/^https:\/\//.test(process.env.WEB_APP_URL) && process.env.NODE_ENV === 'production') {
  fail('WEB_APP_URL в production должен начинаться с https://');
}

const ttl = Number(process.env.TELEGRAM_AUTH_MAX_AGE_SEC || 0);
if (ttl !== 86400) console.warn(`⚠️ TELEGRAM_AUTH_MAX_AGE_SEC сейчас ${ttl || 'не задан'}, рекомендуется 86400`);
else ok('Telegram initData TTL = 86400 секунд');

if (process.env.DEV_USER_ID && process.env.NODE_ENV === 'production') {
  fail('DEV_USER_ID нельзя задавать в production');
}

if (!process.exitCode) console.log('\nProduction env выглядит корректно.');
