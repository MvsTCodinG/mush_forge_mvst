const { Markup, Telegraf } = require('telegraf');
const {
  addTransaction,
  createArticle,
  getPendingWithdraws,
  getPurchaseByPayload,
  getStats,
  getUser,
  getWithdrawRequest,
  updateUserFields,
  updateWithdrawRequest,
} = require('./db');
const { starStore } = require('./config/economy');
const { getLeaderboardSnapshot, grantPurchase } = require('./game');

function slugify(input) {
  return String(input)
    .toLowerCase()
    .replace(/[^a-zа-я0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function isAdmin(ctx) {
  const adminId = Number(process.env.ADMIN_TELEGRAM_ID || 0);
  return adminId && ctx.from && Number(ctx.from.id) === adminId;
}

function renderTop(top = []) {
  if (!top.length) return 'Лидерборд пока пуст.';
  return top.slice(0, 10).map((item) => {
    const handle = item.username ? `@${item.username}` : item.firstName;
    return `${item.rank}. ${handle} — ${item.score} силы`;
  }).join('\n');
}

function createBot({ botToken, webAppUrl }) {
  if (!botToken) throw new Error('BOT_TOKEN отсутствует в .env');
  const bot = new Telegraf(botToken);

  bot.start(async (ctx) => {
    const payload = String(ctx.startPayload || '').trim();
    const hasRef = /^ref_\d+$/.test(payload);
    const appUrl = hasRef ? `${webAppUrl}${webAppUrl.includes('?') ? '&' : '?'}ref=${encodeURIComponent(payload)}` : webAppUrl;
    const keyboard = Markup.keyboard([
      [Markup.button.webApp('🍄 Открыть грибную ферму', appUrl)],
    ]).resize();

    await ctx.reply(
      hasRef
        ? 'Ты пришёл по приглашению грибника. Открой Mini App, вырасти гриб до 3 уровня и 250 очков, чтобы вы оба получили награды.'
        : 'Добро пожаловать в Mushroom Forge 8. Здесь игрок выращивает гриб, собирает мутации, проходит подземелья, выполняет недельные задачи и приглашает друзей по реферальной ссылке.',
      keyboard,
    );
  });

  bot.command('help', async (ctx) => {
    await ctx.reply(
      [
        'Команды бота:',
        '/start — открыть Mini App',
        '/help — помощь',
        '/top — лидерборд',
        '/stats — статистика проекта (для админа)',
        '/withdraws — список заявок на вывод (для админа)',
        '/addarticle Заголовок || тег || краткое описание || полный текст — добавить статью (для админа)',
      ].join('\n'),
    );
  });

  bot.command('top', async (ctx) => {
    const leaderboard = getLeaderboardSnapshot(ctx.from.id);
    await ctx.reply(`🏆 Лидерборд — ${leaderboard.metric}\n\n${renderTop(leaderboard.top)}`);
  });

  bot.command('stats', async (ctx) => {
    if (!isAdmin(ctx)) return;
    const stats = getStats();
    await ctx.reply(
      [
        `Пользователей: ${stats.users}`,
        `Ожидают вывод: ${stats.pendingWithdraws}`,
        `Оплаченных покупок: ${stats.purchasesPaid}`,
        `Выручка Stars: ${stats.premiumRevenueStars}`,
      ].join('\n'),
    );
  });

  bot.command('withdraws', async (ctx) => {
    if (!isAdmin(ctx)) return;
    const requests = getPendingWithdraws(10);
    if (!requests.length) {
      await ctx.reply('Сейчас нет ожидающих заявок на вывод.');
      return;
    }
    for (const request of requests) {
      const user = getUser(request.user_id);
      await ctx.reply(
        [
          `#${request.id} — запрос на вывод`,
          `Пользователь: ${user?.first_name || 'Игрок'} (@${user?.username || 'без_юзернейма'})`,
          `Telegram ID: ${request.user_id}`,
          `Сумма: ${request.amount}`,
          `Создано: ${request.created_at}`,
        ].join('\n'),
        Markup.inlineKeyboard([
          [
            Markup.button.callback('✅ Одобрить', `wd:approve:${request.id}`),
            Markup.button.callback('❌ Отклонить', `wd:reject:${request.id}`),
          ],
        ]),
      );
    }
  });

  bot.command('addarticle', async (ctx) => {
    if (!isAdmin(ctx)) return;
    const payload = ctx.message.text.replace('/addarticle', '').trim();
    const [title, tag, excerpt, content] = payload.split('||').map((part) => (part || '').trim());
    if (!title || !tag || !excerpt || !content) {
      await ctx.reply('Формат: /addarticle Заголовок || тег || краткое описание || полный текст');
      return;
    }

    const article = {
      slug: `${slugify(title)}-${Date.now()}`,
      title,
      tag,
      excerpt,
      content,
      featured: 0,
      published_at: new Date().toISOString(),
    };
    createArticle(article);
    await ctx.reply(`Статья «${title}» добавлена.`);
  });

  bot.on('pre_checkout_query', async (ctx) => {
    try {
      const query = ctx.update?.pre_checkout_query;
      const payload = String(query?.invoice_payload || '');
      const purchase = getPurchaseByPayload(payload);
      const sku = purchase?.sku || payload.split(':')[0];
      const item = starStore.find((entry) => entry.sku === sku);
      const valid = Boolean(
        purchase
        && item
        && purchase.status === 'pending'
        && String(purchase.sku) === String(item.sku)
        && Number(purchase.user_id) === Number(ctx.from?.id)
        && Number(purchase.stars_amount) === Number(item.starsAmount)
        && Number(query?.total_amount) === Number(item.starsAmount)
        && String(query?.currency || 'XTR') === 'XTR'
      );
      if (!valid) {
        await ctx.answerPreCheckoutQuery(false, 'Платёж не прошёл проверку. Открой магазин и создай покупку заново.');
        return;
      }
      await ctx.answerPreCheckoutQuery(true);
    } catch (error) {
      console.error('pre_checkout_query validation failed', error.message);
      try { await ctx.answerPreCheckoutQuery(false, 'Ошибка проверки платежа. Попробуй создать покупку заново.'); } catch (_error) {}
    }
  });

  bot.on('successful_payment', async (ctx) => {
    try {
      const payment = ctx.message.successful_payment;
      const payload = payment.invoice_payload;
      const result = grantPurchase(payload, { payment, telegramUserId: ctx.from?.id });
      if (!result.alreadyApplied) {
        await ctx.reply(`Покупка «${result.item.title}» успешно зачислена.`);
      }
    } catch (error) {
      console.error('Не удалось обработать successful_payment', {
        message: error?.message,
        stack: error?.stack,
        fromId: ctx.from?.id,
        payload: ctx.message?.successful_payment?.invoice_payload,
        totalAmount: ctx.message?.successful_payment?.total_amount,
      });
      try {
        await ctx.reply('Платёж получен, но начисление не завершилось автоматически. Мы сохранили детали ошибки; проверьте админ-панель и логи сервера.');
      } catch (_error) {}
    }
  });

  bot.action(/wd:(approve|reject):(\d+)/, async (ctx) => {
    if (!isAdmin(ctx)) {
      await ctx.answerCbQuery('Нет доступа');
      return;
    }

    const [, action, requestIdRaw] = ctx.match;
    const requestId = Number(requestIdRaw);
    const request = getWithdrawRequest(requestId);
    if (!request || request.status !== 'pending') {
      await ctx.answerCbQuery('Заявка уже обработана');
      return;
    }

    const status = action === 'approve' ? 'approved' : 'rejected';
    updateWithdrawRequest(requestId, status, `Обработано администратором ${ctx.from.id}`);

    if (status === 'rejected') {
      const userBeforeRefund = getUser(request.user_id);
      updateUserFields(request.user_id, { reward_spores: Number((userBeforeRefund.reward_spores + request.amount).toFixed(2)) });
      addTransaction(request.user_id, 'withdraw_refund', request.amount, { requestId });
    }

    const user = getUser(request.user_id);
    const verdictText = status === 'approved'
      ? `✅ Заявка #${requestId} на вывод ${request.amount} одобрена. Свяжитесь с менеджером для фактической выплаты.`
      : `❌ Заявка #${requestId} на вывод ${request.amount} отклонена.`;

    try {
      await bot.telegram.sendMessage(request.user_id, verdictText);
    } catch (error) {
      console.error('Не удалось уведомить пользователя', error);
    }

    await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
    await ctx.reply(
      [
        `Заявка #${requestId} обработана: ${status}.`,
        `Пользователь: ${user?.first_name || 'Игрок'} (@${user?.username || 'без_юзернейма'})`,
        `Сумма: ${request.amount}`,
      ].join('\n'),
    );
    await ctx.answerCbQuery(status === 'approved' ? 'Одобрено' : 'Отклонено');
  });

  return bot;
}

async function configureMenuButton(bot, webAppUrl) {
  try {
    await bot.telegram.setChatMenuButton({
      menu_button: {
        type: 'web_app',
        text: '🍄 Играть',
        web_app: { url: webAppUrl },
      },
    });
  } catch (error) {
    console.error('Не удалось настроить menu button', error.message);
  }
}

async function createInvoiceLink({ botToken, title, description, payload, amount, photoUrl }) {
  const response = await fetch(`https://api.telegram.org/bot${botToken}/createInvoiceLink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      description,
      payload,
      currency: 'XTR',
      prices: [{ label: title, amount }],
      photo_url: photoUrl,
    }),
  });

  const json = await response.json();
  if (!json.ok) {
    throw new Error(json.description || 'Не удалось создать invoice link');
  }

  return json.result;
}

async function notifyAdminAboutWithdrawal(bot, request) {
  const adminId = Number(process.env.ADMIN_TELEGRAM_ID || 0);
  if (!adminId) return;
  const user = getUser(request.user_id);
  const text = [
    '💸 Новая заявка на вывод',
    `ID заявки: ${request.id}`,
    `Игрок: ${user?.first_name || 'Игрок'} (@${user?.username || 'без_юзернейма'})`,
    `Telegram ID: ${request.user_id}`,
    `Сумма: ${request.amount}`,
    `Баланс: ${user?.spores ?? 0} спор`,
    `Выводимый баланс: ${user?.reward_spores ?? 0}`,
  ].join('\n');

  await bot.telegram.sendMessage(
    adminId,
    text,
    Markup.inlineKeyboard([
      [
        Markup.button.callback('✅ Одобрить', `wd:approve:${request.id}`),
        Markup.button.callback('❌ Отклонить', `wd:reject:${request.id}`),
      ],
    ]),
  );
}

module.exports = {
  createBot,
  configureMenuButton,
  createInvoiceLink,
  notifyAdminAboutWithdrawal,
};
