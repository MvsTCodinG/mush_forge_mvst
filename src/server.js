require('dotenv').config();
const path = require('path');
const express = require('express');
const {
  initDb,
  ensureUser,
  ensureChatUserDefaults,
  getChatChannels,
  addChannelMessage,
  listChannelMessages,
  addDirectMessage,
  listDirectMessages,
  getChatThreads,
  searchChatUsers,
  getUser,
  getChatBootstrap,
  markChannelSeen,
  markDirectSeen,
  computeUnreadSummary,
  getChatPermissions,
  getModerationPanel,
  getAdminPanel,
  setChatRole,
  setChatRestriction,
  deleteChatMessage,
  createMessageReport,
  resolveMessageReport,
  flushNow,
  getAnalyticsSummary,
  addAnalyticsEvent,
} = require('./db');
const {
  getProfile,
  getBootstrapLite,
  getRealtimeSummary,
  getTabData,
  getLeaderboardSnapshot,
  clickMushroom,
  clickMushroomLite,
  claimDaily,
  buyUpgrade,
  buyTalent,
  spinWheel,
  buyCosmeticWithSpores,
  equipCosmetic,
  equipMutation,
  levelUpMutation,
  starUpMutation,
  craftMutation,
  openChest,
  requestWithdraw,
  createInvoiceForSku,
  applyReferralCode,
  claimWeeklyTask,
  claimWeeklyMilestone,
  claimBattlePassFinal,
  claimPetFreeEggs,
  hatchPetEgg,
  equipPet,
  levelPet,
  breedPets,
  setArenaBattleClass,
  setArenaDefense,
  startArenaFight,
  startDungeonRun,
  dungeonSwap,
  dungeonUseSkill,
  dungeonAction,
  dungeonChooseReward,
  animalDungeonAutoClear,
  abandonDungeon,
  getAdminSelfPanel,
  adminClaimFreeSku,
  adminGrantSelfKeys,
  getDungeonDropInfo,
  getChestDropInfo,
  getWheelOddsInfo,
  claimComebackOffer,
  completeOnboarding,
} = require('./game');
const { getTelegramUserFromRequest } = require('./utils/telegramAuth');
const { createBot, configureMenuButton, createInvoiceLink, notifyAdminAboutWithdrawal } = require('./telegram');

const PORT = Number(process.env.PORT || 3000);
const WEB_APP_URL = process.env.WEB_APP_URL || `http://localhost:${PORT}`;
const BOT_TOKEN = process.env.BOT_TOKEN || '';

const app = express();
app.use(express.json());
app.get('/healthz', (_req, res) => {
  res.json({ ok: true, service: 'mushroom-forge', ts: Date.now() });
});

app.use(express.static(path.join(process.cwd(), 'public'), {
  etag: true,
  lastModified: true,
  maxAge: '7d',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
  },
}));

let bot = null;

const sseClients = new Map();

function sendSse(res, event, data) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function addClient(userId, res) {
  const key = String(userId);
  const set = sseClients.get(key) || new Set();
  set.add(res);
  sseClients.set(key, set);
}

function removeClient(userId, res) {
  const key = String(userId);
  const set = sseClients.get(key);
  if (!set) return;
  set.delete(res);
  if (!set.size) sseClients.delete(key);
}

function pushToUser(userId, event, payload = {}) {
  const set = sseClients.get(String(userId));
  if (!set?.size) return;
  const unread = computeUnreadSummary(userId);
  for (const res of set) {
    try {
      sendSse(res, event, { ...payload, unread, ts: Date.now() });
    } catch (_error) {}
  }
}

function broadcastChatEvent(event, payload = {}) {
  for (const userId of sseClients.keys()) pushToUser(userId, event, payload);
}

function authMiddleware(req, res, next) {
  const auth = getTelegramUserFromRequest(req, BOT_TOKEN);
  if (!auth) {
    return res.status(401).json({ error: 'Не удалось подтвердить пользователя Telegram.' });
  }
  ensureUser(auth.user);
  ensureChatUserDefaults(auth.user.id);
  const startParam = req.get('x-start-param') || req.query?.startParam || '';
  if (startParam) applyReferralCode(auth.user.id, startParam);
  req.telegramUser = auth.user;
  req.telegramAuth = auth;
  req.chatPermissions = getChatPermissions(auth.user.id);
  next();
}

function moderatorOnly(req, res, next) {
  if (!req.chatPermissions?.canViewModerator) return res.status(403).json({ error: 'Недостаточно прав модератора.' });
  next();
}

function adminOnly(req, res, next) {
  if (!req.chatPermissions?.canViewAdmin) return res.status(403).json({ error: 'Недостаточно прав администратора.' });
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, webAppUrl: WEB_APP_URL, botConnected: Boolean(bot), sseClients: [...sseClients.values()].reduce((sum, set) => sum + set.size, 0) });
});

app.get('/api/bootstrap', authMiddleware, (req, res) => {
  res.json(getProfile(req.telegramUser.id));
});

app.get('/api/bootstrap-lite', authMiddleware, (req, res) => {
  res.json(getBootstrapLite(req.telegramUser.id));
});

app.get('/api/summary', authMiddleware, (req, res) => {
  res.json(getRealtimeSummary(req.telegramUser.id));
});

app.get('/api/tab/:tab', authMiddleware, (req, res) => {
  res.json(getTabData(req.telegramUser.id, String(req.params.tab || 'farm')));
});

app.get('/api/leaderboard', authMiddleware, (req, res) => {
  res.json(getLeaderboardSnapshot(req.telegramUser.id));
});

app.get('/api/chat/bootstrap', authMiddleware, (req, res) => {
  res.json(getChatBootstrap(req.telegramUser.id));
});

app.get('/api/chat/stream', authMiddleware, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  addClient(req.telegramUser.id, res);
  sendSse(res, 'hello', { ok: true, userId: Number(req.telegramUser.id), unread: computeUnreadSummary(req.telegramUser.id) });
  const heartbeat = setInterval(() => {
    try { sendSse(res, 'ping', { t: Date.now() }); } catch (_error) {}
  }, 20000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeClient(req.telegramUser.id, res);
  });
});

app.get('/api/chat/channel', authMiddleware, (req, res) => {
  const channel = String(req.query.channel || 'general');
  const page = listChannelMessages(channel, Number(req.query.limit || 60), Number(req.query.afterId || 0), req.telegramUser.id, Number(req.query.beforeId || 0));
  res.json({ channel, ...page, unread: computeUnreadSummary(req.telegramUser.id) });
});

app.post('/api/chat/channel', authMiddleware, (req, res) => {
  try {
    const channel = String(req.body.channel || 'general');
    const message = addChannelMessage(req.telegramUser.id, channel, req.body.text, req.body.replyToId);
    const page = listChannelMessages(channel, 60, 0, req.telegramUser.id, 0);
    broadcastChatEvent('channel_message', { channel, message });
    res.json({ ok: true, message, messages: page.messages, hasMore: page.hasMore, nextBeforeId: page.nextBeforeId, unread: computeUnreadSummary(req.telegramUser.id) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/chat/direct', authMiddleware, (req, res) => {
  const peerId = Number(req.query.peerId || 0);
  if (!peerId) return res.status(400).json({ error: 'Не выбран собеседник.' });
  const peer = getUser(peerId);
  if (!peer) return res.status(404).json({ error: 'Игрок не найден.' });
  const page = listDirectMessages(req.telegramUser.id, peerId, Number(req.query.limit || 60), Number(req.query.afterId || 0), Number(req.query.beforeId || 0));
  res.json({
    peer: { id: peer.telegram_id, name: peer.first_name || peer.username || `Игрок ${peer.telegram_id}`, username: peer.username || '', level: Number(peer.level || 1), points: Number(peer.points || 0) },
    messages: page.messages,
    hasMore: page.hasMore,
    nextBeforeId: page.nextBeforeId,
    unread: computeUnreadSummary(req.telegramUser.id),
  });
});

app.post('/api/chat/direct', authMiddleware, (req, res) => {
  try {
    const peerId = Number(req.body.peerId || 0);
    if (!peerId) throw new Error('Не выбран собеседник.');
    const message = addDirectMessage(req.telegramUser.id, peerId, req.body.text, req.body.replyToId);
    const page = listDirectMessages(req.telegramUser.id, peerId, 60, 0, 0);
    const threads = getChatThreads(req.telegramUser.id, 24);
    pushToUser(peerId, 'direct_message', { peerId: Number(req.telegramUser.id), message });
    pushToUser(req.telegramUser.id, 'direct_message', { peerId, message });
    res.json({ ok: true, message, peerId, messages: page.messages, hasMore: page.hasMore, nextBeforeId: page.nextBeforeId, threads, unread: computeUnreadSummary(req.telegramUser.id) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/chat/read', authMiddleware, (req, res) => {
  try {
    if (req.body.mode === 'channel') markChannelSeen(req.telegramUser.id, req.body.channel, req.body.messageId);
    else if (req.body.mode === 'direct') markDirectSeen(req.telegramUser.id, req.body.peerId, req.body.messageId);
    const unread = computeUnreadSummary(req.telegramUser.id);
    pushToUser(req.telegramUser.id, 'unread_update', { unread });
    res.json({ ok: true, unread });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/chat/users', authMiddleware, (req, res) => {
  res.json({ users: searchChatUsers(String(req.query.query || ''), req.telegramUser.id, 20) });
});

app.post('/api/chat/report', authMiddleware, (req, res) => {
  try {
    const report = createMessageReport(req.telegramUser.id, Number(req.body.messageId || 0), req.body.reason || 'spam');
    if (req.chatPermissions?.canViewModerator) pushToUser(req.telegramUser.id, 'report_update', { report });
    broadcastChatEvent('report_update', { reportId: report.id });
    res.json({ ok: true, report });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/chat/mod/bootstrap', authMiddleware, moderatorOnly, (req, res) => {
  res.json(getModerationPanel(req.telegramUser.id, String(req.query.query || ''), {
    userPage: Number(req.query.userPage || 1),
    logPage: Number(req.query.logPage || 1),
    reportPage: Number(req.query.reportPage || 1),
    messagePage: Number(req.query.messagePage || 1),
    logActor: String(req.query.logActor || ''),
  }));
});

app.get('/api/chat/admin/bootstrap', authMiddleware, adminOnly, (req, res) => {
  res.json(getAdminPanel(req.telegramUser.id, String(req.query.query || ''), {
    userPage: Number(req.query.userPage || 1),
    logPage: Number(req.query.logPage || 1),
    reportPage: Number(req.query.reportPage || 1),
    messagePage: Number(req.query.messagePage || 1),
    logActor: String(req.query.logActor || ''),
  }));
});

app.post('/api/chat/mod/report-action', authMiddleware, moderatorOnly, (req, res) => {
  try {
    const report = resolveMessageReport(req.telegramUser.id, Number(req.body.reportId || 0), String(req.body.resolution || 'resolved'), req.body.note || '');
    res.json({ ok: true, report, moderation: getModerationPanel(req.telegramUser.id), admin: req.chatPermissions?.canViewAdmin ? getAdminPanel(req.telegramUser.id) : null });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/chat/admin/account', authMiddleware, adminOnly, (req, res) => {
  res.json(getAdminSelfPanel(req.telegramUser.id));
});

app.post('/api/chat/admin/account/free-sku', authMiddleware, adminOnly, (req, res) => {
  try {
    res.json(adminClaimFreeSku(req.telegramUser.id, String(req.body.sku || '')));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/chat/admin/account/grant-keys', authMiddleware, adminOnly, (req, res) => {
  try {
    res.json(adminGrantSelfKeys(req.telegramUser.id, Number(req.body.amount || 1)));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/chat/mod/delete-message', authMiddleware, moderatorOnly, (req, res) => {
  try {
    const result = deleteChatMessage(req.telegramUser.id, req.body.messageId, req.body.reason || '');
    broadcastChatEvent('message_deleted', { messageId: Number(req.body.messageId) });
    res.json({ ok: true, result, moderation: getModerationPanel(req.telegramUser.id) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/chat/mod/restrict', authMiddleware, moderatorOnly, (req, res) => {
  try {
    const targetId = Number(req.body.userId || 0);
    const mode = String(req.body.mode || 'mute');
    let patch = { note: req.body.note || '' };
    if (mode === 'mute') {
      const minutes = Math.max(1, Math.min(10080, Number(req.body.minutes || 60)));
      patch.muted_until = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    } else if (mode === 'unmute') {
      patch.muted_until = null;
    } else if (mode === 'ban') {
      patch.banned = true;
    } else if (mode === 'unban') {
      patch.banned = false;
    } else {
      throw new Error('Неизвестный тип ограничения.');
    }
    const result = setChatRestriction(req.telegramUser.id, targetId, patch);
    pushToUser(targetId, 'moderation_update', { restriction: result.restriction });
    res.json({ ok: true, result, moderation: getModerationPanel(req.telegramUser.id) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/chat/admin/set-role', authMiddleware, adminOnly, (req, res) => {
  try {
    const result = setChatRole(req.telegramUser.id, Number(req.body.userId || 0), String(req.body.role || 'player'));
    pushToUser(result.userId, 'role_update', { role: result.role });
    res.json({ ok: true, result, admin: getAdminPanel(req.telegramUser.id) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/click', authMiddleware, (req, res) => {
  res.json(clickMushroomLite(req.telegramUser.id));
});

app.post('/api/daily', authMiddleware, (req, res) => {
  try {
    res.json(claimDaily(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/retention/comeback-claim', authMiddleware, (req, res) => {
  try {
    res.json(claimComebackOffer(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/onboarding/complete', authMiddleware, (req, res) => {
  try {
    res.json(completeOnboarding(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/upgrade', authMiddleware, (req, res) => {
  try {
    res.json(buyUpgrade(req.telegramUser.id, req.body.upgradeKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/talents/buy', authMiddleware, (req, res) => {
  try {
    res.json(buyTalent(req.telegramUser.id, req.body.nodeKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/wheel', authMiddleware, (req, res) => {
  try {
    res.json(spinWheel(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/info/wheel', authMiddleware, (req, res) => {
  try {
    res.json(getWheelOddsInfo(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/info/dungeon', authMiddleware, (req, res) => {
  try {
    res.json(getDungeonDropInfo(req.telegramUser.id, String(req.query.dungeonKey || 'fungal-meadow'), Number(req.query.tier || 1)));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/info/chest', authMiddleware, (req, res) => {
  try {
    res.json(getChestDropInfo(req.telegramUser.id, String(req.query.chestKey || 'mycelium-cache')));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/cosmetics/buy', authMiddleware, (req, res) => {
  try {
    res.json(buyCosmeticWithSpores(req.telegramUser.id, req.body.itemKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/cosmetics/equip', authMiddleware, (req, res) => {
  try {
    res.json(equipCosmetic(req.telegramUser.id, req.body.itemKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/mutations/equip', authMiddleware, (req, res) => {
  try {
    res.json(equipMutation(req.telegramUser.id, req.body.mutationKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/mutations/level', authMiddleware, (req, res) => {
  try {
    res.json(levelUpMutation(req.telegramUser.id, req.body.mutationKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/mutations/star', authMiddleware, (req, res) => {
  try {
    res.json(starUpMutation(req.telegramUser.id, req.body.mutationKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/mutations/craft', authMiddleware, (req, res) => {
  try {
    res.json(craftMutation(req.telegramUser.id, req.body.rarity));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/weekly/task-claim', authMiddleware, (req, res) => {
  try {
    res.json(claimWeeklyTask(req.telegramUser.id, req.body.taskKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/weekly/milestone-claim', authMiddleware, (req, res) => {
  try {
    res.json(claimWeeklyMilestone(req.telegramUser.id, req.body.milestoneKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/battle-pass/final-claim', authMiddleware, (req, res) => {
  try {
    res.json(claimBattlePassFinal(req.telegramUser.id, String(req.body.track || 'free')));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/chests/open', authMiddleware, (req, res) => {
  try {
    res.json(openChest(req.telegramUser.id, req.body.chestKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});


app.post('/api/pets/claim-free', authMiddleware, (req, res) => {
  try {
    res.json(claimPetFreeEggs(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/pets/hatch', authMiddleware, (req, res) => {
  try {
    res.json(hatchPetEgg(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/pets/equip', authMiddleware, (req, res) => {
  try {
    res.json(equipPet(req.telegramUser.id, String(req.body.petId || '')));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/pets/level', authMiddleware, (req, res) => {
  try {
    res.json(levelPet(req.telegramUser.id, String(req.body.petId || '')));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/pets/breed', authMiddleware, (req, res) => {
  try {
    res.json(breedPets(req.telegramUser.id, String(req.body.petAId || ''), String(req.body.petBId || '')));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/arena/fight', authMiddleware, (req, res) => {
  try {
    res.json(startArenaFight(req.telegramUser.id, { useKey: Boolean(req.body.useKey) }));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/arena/class', authMiddleware, (req, res) => {
  try {
    res.json(setArenaBattleClass(req.telegramUser.id, String(req.body.classKey || '')));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/arena/defense', authMiddleware, (req, res) => {
  try {
    res.json(setArenaDefense(req.telegramUser.id, String(req.body.classKey || ''), String(req.body.tacticKey || 'balanced')));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/analytics/summary', authMiddleware, (req, res) => {
  try {
    const user = getUser(req.telegramUser.id);
    if (!['admin', 'moderator'].includes(user?.chat_role || 'player')) return res.status(403).json({ error: 'Нет доступа к аналитике.' });
    res.json(getAnalyticsSummary());
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/analytics/event', authMiddleware, (req, res) => {
  try {
    const name = String(req.body.eventName || req.body.name || '').slice(0, 80);
    if (!name) return res.status(400).json({ error: 'eventName required' });
    res.json({ ok: true, event: addAnalyticsEvent(req.telegramUser.id, name, req.body.properties || {}, req.body.sessionId || null) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/dungeons/animal-auto', authMiddleware, (req, res) => {
  try {
    res.json(animalDungeonAutoClear(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/dungeons/start', authMiddleware, (req, res) => {
  try {
    res.json(startDungeonRun(req.telegramUser.id, req.body.dungeonKey, req.body.tier));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/dungeons/swap', authMiddleware, (req, res) => {
  try {
    res.json(dungeonSwap(req.telegramUser.id, req.body.from, req.body.to));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/dungeons/skill', authMiddleware, (req, res) => {
  try {
    res.json(dungeonUseSkill(req.telegramUser.id, req.body.skillKey));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/dungeons/action', authMiddleware, (req, res) => {
  try {
    res.json(dungeonAction(req.telegramUser.id, req.body.action));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/dungeons/reward', authMiddleware, (req, res) => {
  try {
    res.json(dungeonChooseReward(req.telegramUser.id, req.body.rewardId));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/dungeons/abandon', authMiddleware, (req, res) => {
  try {
    res.json(abandonDungeon(req.telegramUser.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/withdraw', authMiddleware, async (req, res) => {
  try {
    const result = requestWithdraw(req.telegramUser.id, req.body.amount);
    if (bot) {
      await notifyAdminAboutWithdrawal(bot, result.request);
    }
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/store/invoice', authMiddleware, async (req, res) => {
  try {
    if (!BOT_TOKEN) throw new Error('BOT_TOKEN не настроен.');
    const { item, payload } = createInvoiceForSku(req.telegramUser.id, req.body.sku);
    flushNow();
    const invoiceUrl = await createInvoiceLink({
      botToken: BOT_TOKEN,
      title: item.title,
      description: item.description,
      payload,
      amount: item.starsAmount,
      photoUrl: `${WEB_APP_URL}/assets/main-visual-new.png`,
    });
    res.json({ item, payload, invoiceUrl });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(process.cwd(), 'public', 'index.html'));
});

async function startServer() {
  await initDb();
  if (BOT_TOKEN) {
    bot = createBot({ botToken: BOT_TOKEN, webAppUrl: WEB_APP_URL });
    await configureMenuButton(bot, WEB_APP_URL);
    bot.launch().then(() => {
      console.log('Telegram bot started via long polling');
    }).catch((error) => {
      console.error('Bot launch error', error);
    });
  }
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Server startup failed', error);
  process.exit(1);
});

async function shutdown(signal) {
  try { await flushNow(); } catch (_error) {}
  if (bot) bot.stop(signal);
  process.exit(0);
}
process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
