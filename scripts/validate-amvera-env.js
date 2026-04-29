#!/usr/bin/env node
require('dotenv').config();

const required = [
  'NODE_ENV',
  'PORT',
  'BOT_TOKEN',
  'BOT_USERNAME',
  'WEB_APP_URL',
  'DB_BACKEND',
  'DATABASE_URL',
  'REDIS_URL',
  'TELEGRAM_AUTH_MAX_AGE_SEC',
];

const missing = required.filter((key) => !process.env[key]);
const warnings = [];

function hasPlaceholder(value = '') {
  return /PASTE_|YOUR_|URL_ENCODED|USERNAME|PASSWORD|TOKEN|DOMAIN/i.test(String(value));
}

for (const key of required) {
  if (process.env[key] && hasPlaceholder(process.env[key])) warnings.push(`${key} содержит placeholder: ${process.env[key]}`);
}

if (process.env.DB_BACKEND !== 'postgres') warnings.push('DB_BACKEND должен быть postgres для production на Amvera.');
if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('amvera-mvst-cnpg-mushroom-postgres-rw')) {
  warnings.push('DATABASE_URL не содержит ожидаемый PostgreSQL host amvera-mvst-cnpg-mushroom-postgres-rw. Это нормально, если ты сознательно используешь другой host.');
}
if (process.env.REDIS_URL && !process.env.REDIS_URL.includes('amvera-mvst-run-mushroom-redis')) {
  warnings.push('REDIS_URL не содержит ожидаемый Redis host amvera-mvst-run-mushroom-redis. Это нормально, если ты сознательно используешь другой host.');
}
if (process.env.REDIS_URL && !process.env.REDIS_URL.includes(':6379')) warnings.push('REDIS_URL должен использовать порт 6379.');
if (process.env.TELEGRAM_AUTH_MAX_AGE_SEC && Number(process.env.TELEGRAM_AUTH_MAX_AGE_SEC) !== 86400) {
  warnings.push('TELEGRAM_AUTH_MAX_AGE_SEC отличается от 86400; для production рекомендовано 24 часа.');
}

if (missing.length) {
  console.error('❌ Не хватает переменных окружения:');
  for (const key of missing) console.error(`- ${key}`);
  process.exit(1);
}

if (warnings.length) {
  console.warn('⚠️ Предупреждения:');
  for (const item of warnings) console.warn(`- ${item}`);
} else {
  console.log('✅ Переменные окружения выглядят корректно.');
}

console.log('Amvera env check completed.');
