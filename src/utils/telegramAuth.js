const crypto = require('crypto');

function parseInitData(initData = '') {
  const params = new URLSearchParams(initData);
  const data = {};
  for (const [key, value] of params.entries()) {
    data[key] = value;
  }
  return data;
}

function validateTelegramInitData(initData, botToken) {
  if (!initData || !botToken) return null;
  let data;
  try {
    data = parseInitData(initData);
  } catch (_error) {
    return null;
  }
  const hash = data.hash;
  if (!hash) return null;

  const pairs = Object.keys(data)
    .filter((key) => key !== 'hash')
    .sort()
    .map((key) => `${key}=${data[key]}`);

  const dataCheckString = pairs.join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  if (computedHash !== hash) {
    return null;
  }

  const authDate = Number(data.auth_date || 0);
  const maxAgeSec = Number(process.env.TELEGRAM_AUTH_MAX_AGE_SEC || 24 * 60 * 60);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!authDate || Math.abs(nowSec - authDate) > maxAgeSec) return null;

  if (!data.user) return null;
  let user;
  try {
    user = JSON.parse(data.user);
  } catch (_error) {
    return null;
  }

  return {
    user,
    authDate: data.auth_date,
    queryId: data.query_id,
    startParam: data.start_param,
    raw: data,
  };
}

function getTelegramUserFromRequest(req, botToken) {
  const initData = req.headers['x-telegram-init-data'] || req.headers['x-telegram-init-data-cached'] || req.query?.initData || req.query?.init_data || req.body?.initData || req.body?.init_data;
  const devUserId = process.env.DEV_USER_ID;

  if (!initData && devUserId) {
    return {
      user: {
        id: Number(devUserId),
        username: process.env.DEV_USERNAME || 'local_tester',
        first_name: process.env.DEV_FIRST_NAME || 'Local',
      },
      isDev: true,
    };
  }

  const validated = validateTelegramInitData(initData, botToken);
  if (!validated) return null;
  return { ...validated, isDev: false };
}

module.exports = {
  validateTelegramInitData,
  getTelegramUserFromRequest,
};
