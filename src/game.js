const {
  chestDefinitions,
  cosmetics,
  dungeons,
  getUpgradeCost,
  mutations,
  mutationSkills,
  pets,
  petAffixes,
  rarityOrder,
  referralProgram,
  referralEvent,
  starStore,
  arenaBalance,
  battleClasses,
  arenaDefenseTactics,
  battlePass,
  upgrades,
  weeklyTasks,
  wheelSegments,
  xpToNextLevel,
} = require('./config/economy');
const {
  addChest,
  addTransaction,
  addModerationLog,
  addUserCosmetic,
  addUserMutation,
  clearDungeonSession,
  consumeMutationCopies,
  createPurchase,
  createWithdrawRequest,
  getDungeonSession,
  getPurchaseByPayload,
  getUpgrades,
  getUser,
  getUserChests,
  getUserDungeonProgress,
  getUserPity,
  getUserWeeklyProgress,
  getUserPets,
  getUserPetState,
  getUserArenaState,
  saveUserArenaState,
  addArenaFight,
  addAnalyticsEvent,
  getUserMutationInventory,
  getUserMutationProgress,
  getUserTalents,
  listArticles,
  listTransactions,
  listUserCosmetics,
  listUserMutations,
  listUsers,
  nowIso,
  recentPendingPurchase,
  removeChest,
  saveDungeonSession,
  saveUserPets,
  setUserWeeklyProgress,
  updateDungeonProgress,
  updatePurchaseStatus,
  updateUpgradeLevel,
  updateUserPity,
  updateUserFields,
  updateUserMutationProgress,
  updateUserPetState,
  updateUserTalents,
  userOwnsCosmetic,
  userOwnsMutation,
} = require('./db');

const PASSIVE_CAP_SECONDS = 60 * 60 * 12;
const WHEEL_REFRESH_HOURS = 8;
const WHEEL_STARS_COST = 5;
const PAID_SPIN_COST = 0;
const WITHDRAW_MIN = 50;
const DUNGEON_DAILY_RUNS = 2;
const DUNGEON_KEYS_SKU_HINT = 'Ключи тратятся только после бесплатных попыток.';
const BOARD_SIZE = 5;
const DUNGEON_SYMBOLS = ['sword', 'mana', 'shield', 'heal', 'poison'];
const SLOT_NAMES = {
  hat: 'Шляпка',
  color: 'Цвет',
  stem: 'Ножка',
  scent: 'Запах',
  premium: 'Артефакт',
};
const RARITY_LABELS = {
  common: 'Обычная',
  rare: 'Редкая',
  epic: 'Эпическая',
  legendary: 'Легендарная',
  mythic: 'Мифическая',
};

const BONUS_LABELS = {
  globalMultiplier: ['ко всем доходам', '%'], clickMultiplier: ['к доходу от клика', '%'], passiveMultiplier: ['к пассивному доходу', '%'],
  wheelMultiplier: ['к качеству находок', '%'], xpMultiplier: ['к опыту', '%'], critChance: ['к шансу крита', 'pp'], critMultiplier: ['к силе крита', '%'],
  dailyMultiplier: ['к daily', '%'], upgradeDiscount: ['к скидке улучшений', 'pp'], jackpotChance: ['к редкой добыче', 'pp'], comboChance: ['к шансу комбо', 'pp'],
  comboMultiplier: ['к силе комбо', '%'], dungeonPower: ['к силе подземелий', '%'], bossDamage: ['к урону по боссам', '%'], armor: ['к снижению урона', 'pp'],
  skillPower: ['к силе навыков', '%'], poisonBoost: ['к силе яда', '%'], healPower: ['к лечению', '%'], rogueAttack: ['к атаке в Грибнице', '%'],
  rogueDefense: ['к защите в Грибнице', '%'], rogueCrit: ['к шансу крита в Грибнице', 'pp'], rogueCombo: ['к шансу комбо в Грибнице', 'pp'],
  rogueBlock: ['к шансу блока в Грибнице', 'pp'], maxHp: ['к максимуму HP', '%'], luckyChest: ['к удаче сундуков', '%'],
  autoClickBurst: ['к автокликам питомца', '%'],
};

function formatBonusValue(value, unit) {
  const n = Number(value || 0);
  if (unit === 'pp') return `${Math.round(n * 100)}%`;
  return `${Math.round(n * 100)}%`;
}

function describeBonuses(item, scaledBonuses = item?.bonuses || {}) {
  const lines = [];
  for (const [key, value] of Object.entries(scaledBonuses || {})) {
    if (!value || !BONUS_LABELS[key]) continue;
    const [label, unit] = BONUS_LABELS[key];
    lines.push(`+${formatBonusValue(value, unit)} ${label}`);
  }
  if (item?.skill && mutationSkills[item.skill]) lines.push(`Навык: ${mutationSkills[item.skill].name}`);
  if (item?.slot === 'premium') lines.push('Меняет внешний вид гриба как артефакт премиального слота.');
  else if (item?.slot === 'color') lines.push('Меняет оттенок шляпки и насыщенность гриба.');
  else if (item?.slot === 'hat') lines.push('Добавляет декоративный верхний силуэт гриба.');
  else if (item?.slot === 'stem') lines.push('Меняет текстуру и тяжесть ножки.');
  else if (item?.slot === 'scent') lines.push('Добавляет ароматную дымку и след вокруг гриба.');
  return lines;
}

const MUTATION_STAR_CAP = 3;
const MUTATION_LEVEL_CAPS = [5, 10, 15, 20];
const MUTATION_LEVEL_MULTIPLIER = 0.045;
const MUTATION_STAR_MULTIPLIER = 0.09;
const MUTATION_LEVEL_BASE_COST = { common: 28, rare: 44, epic: 70, legendary: 108, mythic: 170 };
const MUTATION_STAR_BASE_COST = { common: 92, rare: 150, epic: 250, legendary: 405, mythic: 640 };
const PITY_THRESHOLDS = {
  meadow: { epic: 3, legendary: 7 },
  chest: { epic: 3, legendary: 7 },
  astral: { legendary: 3, mythic: 7 },
};

const TALENT_BRANCHES = [
  {
    key: 'passive',
    name: 'Грибница',
    description: 'AFK-рост и стабильный доход.',
    nodes: [
      { key: 'passive-beds', name: 'Тёплые грибницы', maxLevel: 5, description: '+7% к пассивному доходу за уровень.', bonuses: { passiveMultiplier: 0.07 } },
      { key: 'passive-fog', name: 'Туманные карманы', maxLevel: 5, description: '+4% к daily и +3% к пассиву за уровень.', bonuses: { dailyMultiplier: 0.04, passiveMultiplier: 0.03 } },
      { key: 'passive-web', name: 'Корневая сеть', maxLevel: 5, description: '+2.5% ко всем доходам за уровень.', bonuses: { globalMultiplier: 0.025 } },
      { key: 'passive-cache', name: 'Тайники спор', maxLevel: 5, description: '+3% к качеству находок за уровень.', bonuses: { luckyChest: 0.03 } },
    ],
  },
  {
    key: 'click',
    name: 'Ладонь грибника',
    description: 'Сильнее каждый клик и быстрее активный фарм.',
    nodes: [
      { key: 'click-grip', name: 'Упругая ножка', maxLevel: 5, description: '+8% к силе клика за уровень.', bonuses: { clickMultiplier: 0.08 } },
      { key: 'click-spurs', name: 'Толчок спор', maxLevel: 5, description: '+4% к силе клика и +1% к опыту за уровень.', bonuses: { clickMultiplier: 0.04, xpMultiplier: 0.01 } },
      { key: 'click-pulse', name: 'Импульс мицелия', maxLevel: 5, description: '+2.5% ко всем доходам от активной игры за уровень.', bonuses: { globalMultiplier: 0.02, clickMultiplier: 0.03 } },
      { key: 'click-hunt', name: 'Охота на трофеи', maxLevel: 5, description: '+3% к качеству сундуков и +2% к силе подземелий.', bonuses: { luckyChest: 0.03, dungeonPower: 0.02 } },
    ],
  },
  {
    key: 'burst',
    name: 'Ритм спор',
    description: 'Комбо, криты и взрывной burst.',
    nodes: [
      { key: 'burst-gills', name: 'Острые пластинки', maxLevel: 5, description: '+2% к шансу крита за уровень.', bonuses: { critChance: 0.02 } },
      { key: 'burst-echo', name: 'Эхо-удар', maxLevel: 5, description: '+4% к шансу комбо за уровень.', bonuses: { comboChance: 0.04 } },
      { key: 'burst-rhythm', name: 'Рваный ритм', maxLevel: 5, description: '+0.1 к силе крита за уровень.', bonuses: { critMultiplier: 0.1 } },
      { key: 'burst-twin', name: 'Двойной всплеск', maxLevel: 5, description: '+0.12 к силе комбо за уровень.', bonuses: { comboMultiplier: 0.12 } },
    ],
  },
];
const TALENT_NODE_MAP = Object.fromEntries(TALENT_BRANCHES.flatMap((branch) => branch.nodes.map((node) => [node.key, { ...node, branchKey: branch.key, branchName: branch.name }])));


function getLevelTalentPoints(level) {
  const numericLevel = Math.max(1, Number(level || 1));
  if (numericLevel < 2) return 0;
  if (numericLevel <= 10) return Math.floor((numericLevel - 2) / 2) + 1;
  return 5 + Math.floor((numericLevel - 10) / 3);
}

function getPaidTalentPointCap(level) {
  const numericLevel = Math.max(1, Number(level || 1));
  return Math.min(8, Math.max(1, Math.floor(numericLevel / 6) + 1));
}

function getTotalTalentPoints(user) {
  return getLevelTalentPoints(user?.level || 1) + Number(user?.bonus_talent_points || 0);
}

function getTalentState(userId) {
  return getUserTalents(userId);
}

function getSpentTalentPoints(talents = {}) {
  return Object.values(talents).reduce((sum, value) => sum + Number(value || 0), 0);
}

function computeTalentBonuses(talents = {}) {
  const items = [];
  for (const [key, level] of Object.entries(talents || {})) {
    const node = TALENT_NODE_MAP[key];
    if (!node || !level) continue;
    const scaled = {};
    for (const [bonusKey, bonusValue] of Object.entries(node.bonuses || {})) scaled[bonusKey] = Number(bonusValue || 0) * Number(level || 0);
    items.push({ bonuses: scaled });
  }
  return aggregateBonuses(items);
}

function buildTalentSnapshot(user) {
  const talents = getTalentState(user.telegram_id);
  const earned = getTotalTalentPoints(user);
  const spent = getSpentTalentPoints(talents);
  const available = Math.max(0, earned - spent);
  return {
    earned,
    spent,
    available,
    branches: TALENT_BRANCHES.map((branch) => ({
      key: branch.key,
      name: branch.name,
      description: branch.description,
      nodes: branch.nodes.map((node, index) => ({
        ...node,
        level: Number(talents[node.key] || 0),
        isUnlocked: index === 0 || Number(talents[branch.nodes[index - 1].key] || 0) > 0,
      })),
    })),
  };
}

function buyTalent(userId, nodeKey) {
  const state = applyPassive(userId);
  const node = TALENT_NODE_MAP[nodeKey];
  if (!node) throw new Error('Талант не найден.');
  const talents = getTalentState(userId);
  const branch = TALENT_BRANCHES.find((item) => item.key === node.branchKey);
  const idx = branch.nodes.findIndex((item) => item.key === nodeKey);
  if (idx > 0 && Number(talents[branch.nodes[idx - 1].key] || 0) <= 0) throw new Error('Сначала открой предыдущий талант в ветке.');
  const current = Number(talents[nodeKey] || 0);
  if (current >= Number(node.maxLevel || 1)) throw new Error('Этот талант уже прокачан до максимума.');
  const available = Math.max(0, getTotalTalentPoints(state.user) - getSpentTalentPoints(talents));
  if (available <= 0) throw new Error('Нет свободных очков талантов.');
  updateUserTalents(userId, { [nodeKey]: current + 1 });
  addTransaction(userId, 'talent_buy', 0, { nodeKey, level: current + 1 });
  recordWeeklyProgress(userId, 'talentSpent', 1);
  return { node: { ...node, level: current + 1 }, state: getProfile(userId) };
}

function currentWeekKey(date = new Date()) {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() - day + 1);
  return utc.toISOString().slice(0, 10);
}

function defaultWeeklyState(weekKey = currentWeekKey()) {
  return { weekKey, progress: {}, taskClaims: {}, milestoneClaims: {} };
}

function normalizeWeeklyState(userId) {
  const weekly = getUserWeeklyProgress(userId);
  const weekKey = currentWeekKey();
  if (weekly.weekKey !== weekKey) return setUserWeeklyProgress(userId, defaultWeeklyState(weekKey));
  return weekly;
}

function weeklyTaskPoints(weekly) {
  return weeklyTasks.tasks.reduce((sum, task) => sum + (weekly.taskClaims?.[task.key] ? Number(task.taskPoints || 0) : 0), 0);
}

function rewardSummaryText(reward = {}) {
  const parts = [];
  if (reward.spores) parts.push(`${reward.spores} спор`);
  if (reward.dungeonKeys) parts.push(`${reward.dungeonKeys} ключ`);
  if (reward.talentPoints) parts.push(`${reward.talentPoints} очко таланта`);
  if (reward.petEggs) parts.push(`${reward.petEggs} яйца питомца`);
  if (reward.petSporeJars) parts.push(`${reward.petSporeJars} банок спор`);
  if (reward.artifact) { const artifact = mutations.find((item) => item.key === reward.artifact); parts.push(artifact ? artifact.name : reward.artifact); }
  if (reward.chest) {
    const chest = chestDefinitions.find((item) => item.key === reward.chest);
    parts.push(chest ? chest.name : reward.chest);
  }
  return parts.join(' • ');
}

function grantBundle(userId, reward = {}, txType = 'reward_bundle', meta = {}) {
  const user = getUser(userId);
  if (!user) return;
  const patch = {};
  if (reward.spores) {
    patch.spores = toNumber(Number(user.spores || 0) + Number(reward.spores || 0));
    patch.total_earned = toNumber(Number(user.total_earned || 0) + Number(reward.spores || 0));
  }
  if (reward.dungeonKeys) patch.dungeon_keys = Number(user.dungeon_keys || 0) + Number(reward.dungeonKeys || 0);
  if (reward.points) patch.points = toNumber(Number(user.points || 0) + Number(reward.points || 0));
  if (reward.petEggs) patch.pet_eggs = Number(user.pet_eggs || 0) + Number(reward.petEggs || 0);
  if (reward.petSporeJars) patch.pet_spore_jars = Number(user.pet_spore_jars || 0) + Number(reward.petSporeJars || 0);
  if (reward.battlePassPremium) patch.battle_pass_premium = true;
  if (Object.keys(patch).length) updateUserFields(userId, patch);
  if (reward.chest) addChest(userId, reward.chest, 1);
  if (reward.artifact) {
    const artifact = mutations.find((item) => item.key === reward.artifact);
    if (artifact) addUserMutation(userId, artifact.key, artifact.slot, 'battle-pass');
  }
  addTransaction(userId, txType, 0, { reward, rewardText: rewardSummaryText(reward), ...meta });
}

function recordWeeklyProgress(userId, action, amount = 1) {
  if (!amount || amount <= 0) return normalizeWeeklyState(userId);
  const weekly = normalizeWeeklyState(userId);
  const relevant = weeklyTasks.tasks.filter((task) => task.action === action);
  if (!relevant.length) return weekly;
  const progress = { ...(weekly.progress || {}) };
  for (const task of relevant) {
    const current = Number(progress[task.key] || 0);
    progress[task.key] = Math.min(Number(task.target || 0), current + Number(amount || 0));
  }
  return setUserWeeklyProgress(userId, { ...weekly, progress });
}

function buildWeeklySnapshot(userId) {
  const weekly = normalizeWeeklyState(userId);
  const taskPoints = weeklyTaskPoints(weekly);
  return {
    weekKey: weekly.weekKey,
    taskPoints,
    tasks: weeklyTasks.tasks.map((task) => {
      const progress = Number(weekly.progress?.[task.key] || 0);
      const claimed = Boolean(weekly.taskClaims?.[task.key]);
      return {
        ...task,
        progress,
        claimed,
        canClaim: !claimed && progress >= Number(task.target || 0),
        rewardText: rewardSummaryText(task.reward),
      };
    }),
    milestones: weeklyTasks.milestones.map((milestone) => ({
      ...milestone,
      claimed: Boolean(weekly.milestoneClaims?.[milestone.key]),
      canClaim: !weekly.milestoneClaims?.[milestone.key] && taskPoints >= Number(milestone.points || 0),
      rewardText: rewardSummaryText(milestone.reward),
    })),
  };
}

function extractReferralId(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const normalized = raw.startsWith('ref_') ? raw.slice(4) : raw;
  if (!/^\d+$/.test(normalized)) return null;
  return Number(normalized);
}

function applyReferralCode(userId, startParam) {
  const referrerId = extractReferralId(startParam);
  if (!referrerId || Number(userId) === referrerId) return { applied: false };
  const user = getUser(userId);
  if (!user || user.referred_by || Number(user.total_clicks || 0) > 0 || Number(user.total_earned || 0) > 0 || Number(user.level || 1) > 1) return { applied: false };
  const referrer = getUser(referrerId);
  if (!referrer) return { applied: false };
  updateUserFields(userId, { referred_by: referrerId, referral_registered_at: nowIso() });
  addTransaction(userId, 'referral_join', 0, { referrerId });
  return { applied: true, referrerId };
}


function buildReferralEventSnapshot(userId) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() + Number(referralEvent.startOffsetDays || 0));
  const ends = new Date(start);
  ends.setUTCDate(ends.getUTCDate() + Number(referralEvent.durationDays || 7));
  const now = new Date();
  const users = listUsers();
  const completed = users.filter((item) => Number(item.referred_by || 0) === Number(userId) && item.referral_reward_paid).length;
  return {
    key: referralEvent.key,
    title: referralEvent.title,
    description: referralEvent.description,
    active: now >= start && now < ends,
    startsAt: start.toISOString(),
    endsAt: ends.toISOString(),
    completed,
    threshold: referralEvent.threshold,
    bonusPerCompletedRecruit: { ...referralEvent.bonusPerCompletedRecruit, text: rewardSummaryText(referralEvent.bonusPerCompletedRecruit) },
    milestones: (referralEvent.milestoneRewards || []).map((item) => ({ ...item, rewardText: rewardSummaryText(item.reward), reached: completed >= Number(item.completed || 0) })),
  };
}

function grantReferralEventBonus(recruitUser, referrerId) {
  const event = buildReferralEventSnapshot(referrerId);
  if (!event.active) return;
  grantBundle(referrerId, referralEvent.bonusPerCompletedRecruit || {}, 'referral_event_bonus', { eventKey: referralEvent.key, recruitId: recruitUser.telegram_id });
  const nextCompleted = Number(event.completed || 0) + 1;
  for (const milestone of referralEvent.milestoneRewards || []) {
    if (nextCompleted === Number(milestone.completed || 0)) grantBundle(referrerId, milestone.reward || {}, 'referral_event_milestone', { eventKey: referralEvent.key, completed: nextCompleted });
  }
  addAnalyticsEvent(referrerId, 'referral_event_completed_recruit', { eventKey: referralEvent.key, recruitId: recruitUser.telegram_id, completed: nextCompleted });
}

function maybeCompleteReferralMilestone(userId) {
  const user = getUser(userId);
  if (!user?.referred_by || user.referral_reward_paid) return null;
  if (Number(user.level || 1) < Number(referralProgram.threshold.level || 1)) return null;
  if (Number(user.points || 0) < Number(referralProgram.threshold.points || 0)) return null;
  grantBundle(userId, referralProgram.recruitReward, 'referral_reward', { role: 'recruit', referrerId: user.referred_by });
  grantBundle(user.referred_by, referralProgram.inviterReward, 'referral_reward', { role: 'inviter', recruitId: userId });
  grantReferralEventBonus(user, user.referred_by);
  updateUserFields(userId, { referral_reward_paid: true, referral_completed_at: nowIso() });
  return { completed: true, referrerId: user.referred_by };
}

function buildReferralSnapshot(userId) {
  const users = listUsers();
  const referred = users.filter((item) => Number(item.referred_by || 0) === Number(userId)).sort((a, b) => Number(b.points || 0) - Number(a.points || 0));
  const inviteUrl = process.env.BOT_USERNAME ? `https://t.me/${process.env.BOT_USERNAME}?start=ref_${userId}` : `${process.env.WEB_APP_URL || ''}${String(process.env.WEB_APP_URL || '').includes('?') ? '&' : '?'}ref=ref_${userId}`;
  return {
    code: `ref_${userId}`,
    inviteUrl,
    threshold: referralProgram.threshold,
    inviterReward: { ...referralProgram.inviterReward, text: rewardSummaryText(referralProgram.inviterReward) },
    recruitReward: { ...referralProgram.recruitReward, text: rewardSummaryText(referralProgram.recruitReward) },
    event: buildReferralEventSnapshot(userId),
    totalInvited: referred.length,
    completed: referred.filter((item) => item.referral_reward_paid).length,
    list: referred.slice(0, 12).map((item) => ({
      userId: item.telegram_id,
      name: item.username ? `@${item.username}` : item.first_name,
      level: item.level,
      points: toNumber(item.points || 0),
      completed: Boolean(item.referral_reward_paid),
      progressText: item.referral_reward_paid ? 'Награда выдана' : `До порога: ур. ${Math.max(0, referralProgram.threshold.level - Number(item.level || 1))}, очки ${Math.max(0, referralProgram.threshold.points - Number(item.points || 0))}` ,
    })),
  };
}


function rarityAtLeast(rarity, minRarity) {
  return rarityOrder.indexOf(rarity) >= rarityOrder.indexOf(minRarity);
}

function clampRarityFloor(weights, minRarity) {
  if (!minRarity) return { ...weights };
  const minIdx = rarityOrder.indexOf(minRarity);
  const result = {};
  for (const rarity of rarityOrder) result[rarity] = rarityOrder.indexOf(rarity) < minIdx ? 0 : Number(weights[rarity] || 0);
  return result;
}

function getEffectTags(item) {
  const tags = new Set();
  const bonuses = item?.bonuses || {};
  if (bonuses.critChance || bonuses.critMultiplier) tags.add('crit');
  if (bonuses.comboChance || bonuses.comboMultiplier) tags.add('combo');
  if (bonuses.clickMultiplier) tags.add('click');
  if (bonuses.passiveMultiplier) tags.add('afk');
  if (bonuses.wheelMultiplier || bonuses.jackpotChance || bonuses.luckyChest) tags.add('luck');
  if (bonuses.xpMultiplier || bonuses.dailyMultiplier) tags.add('progress');
  if (bonuses.skillPower || item.skill) tags.add('magic');
  if (bonuses.poisonBoost) tags.add('poison');
  if (bonuses.healPower) tags.add('heal');
  if (bonuses.dungeonPower || bonuses.bossDamage) tags.add('boss');
  if (bonuses.rogueAttack || bonuses.rogueDefense || bonuses.rogueCrit || bonuses.rogueCombo || bonuses.rogueBlock || bonuses.maxHp) tags.add('roguelite');
  if (bonuses.luckyChest) tags.add('chest');
  if (bonuses.globalMultiplier) tags.add('income');
  if (!tags.size) tags.add('utility');
  return [...tags];
}

function getPityMinimumRarity(pity, sourceFamily) {
  if (sourceFamily === 'meadow') {
    if ((pity.meadowLegendaryMisses || 0) >= PITY_THRESHOLDS.meadow.legendary) return 'legendary';
    if ((pity.meadowEpicMisses || 0) >= PITY_THRESHOLDS.meadow.epic) return 'epic';
    return null;
  }
  if (sourceFamily === 'astral') {
    if ((pity.astralMythicMisses || 0) >= PITY_THRESHOLDS.astral.mythic) return 'mythic';
    if ((pity.astralLegendaryMisses || 0) >= PITY_THRESHOLDS.astral.legendary) return 'legendary';
    return null;
  }
  if ((pity.chestLegendaryMisses || 0) >= PITY_THRESHOLDS.chest.legendary) return 'legendary';
  if ((pity.chestEpicMisses || 0) >= PITY_THRESHOLDS.chest.epic) return 'epic';
  return null;
}

function updatePityAfterDrop(userId, sourceFamily, rarity) {
  const pity = getUserPity(userId);
  const patch = {};
  if (sourceFamily === 'meadow') {
    patch.meadowEpicMisses = rarityAtLeast(rarity, 'epic') ? 0 : (pity.meadowEpicMisses || 0) + 1;
    patch.meadowLegendaryMisses = rarityAtLeast(rarity, 'legendary') ? 0 : (pity.meadowLegendaryMisses || 0) + 1;
  } else if (sourceFamily === 'astral') {
    patch.astralLegendaryMisses = rarityAtLeast(rarity, 'legendary') ? 0 : (pity.astralLegendaryMisses || 0) + 1;
    patch.astralMythicMisses = rarity === 'mythic' ? 0 : (pity.astralMythicMisses || 0) + 1;
  } else {
    patch.chestEpicMisses = rarityAtLeast(rarity, 'epic') ? 0 : (pity.chestEpicMisses || 0) + 1;
    patch.chestLegendaryMisses = rarityAtLeast(rarity, 'legendary') ? 0 : (pity.chestLegendaryMisses || 0) + 1;
  }
  updateUserPity(userId, patch);
  return { ...pity, ...patch };
}

function normalizeWeightMap(weights = {}) {
  const total = Object.values(weights).reduce((sum, value) => sum + Number(value || 0), 0);
  const rows = rarityOrder.map((rarity) => ({ rarity, weight: Number(weights[rarity] || 0) }));
  return rows.map((row) => ({
    ...row,
    percent: total > 0 ? Number(((row.weight / total) * 100).toFixed(2)) : 0,
    label: RARITY_LABELS[row.rarity] || row.rarity,
  })).filter((row) => row.weight > 0);
}

function getMyceliumChestWeightsByTier(tier) {
  if (tier >= 8) return { 'mycelium-cache': 0, 'mycelium-chest': 52, 'elder-mycelium-chest': 34, 'astral-casket': 14, 'celestial-vault': 0 };
  if (tier >= 6) return { 'mycelium-cache': 0, 'mycelium-chest': 42, 'elder-mycelium-chest': 40, 'astral-casket': 18, 'celestial-vault': 0 };
  if (tier >= 3) return { 'mycelium-cache': 0, 'mycelium-chest': 70, 'elder-mycelium-chest': 30, 'astral-casket': 0, 'celestial-vault': 0 };
  return { 'mycelium-cache': 100, 'mycelium-chest': 0, 'elder-mycelium-chest': 0, 'astral-casket': 0, 'celestial-vault': 0 };
}

function getWheelOddsRows(derived) {
  const segments = wheelSegments.map((segment) => ({ ...segment, weight: segment.jackpot ? segment.weight * (derived?.jackpotWeightMultiplier || 1) : segment.weight }));
  const total = segments.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  return segments.map((segment) => ({
    label: segment.label,
    value: Number(segment.value || 0),
    percent: total > 0 ? Number(((Number(segment.weight || 0) / total) * 100).toFixed(3)) : 0,
  }));
}

function getDungeonDropInfo(userId, dungeonKey, tier) {
  const state = applyPassive(userId);
  const numericTier = Math.max(1, Number(tier || 1));
  if (dungeonKey === 'animal-glade') {
    return {
      dungeonKey,
      tier: numericTier,
      title: `Награда Поляны животных • Tier ${numericTier}`,
      subtitle: 'За каждую сложность даётся 1 банка спор за уровень tier. Подземелье специально завязано на силу клика.',
      type: 'resource',
      rows: [
        { key: 'pet-spore-jars', label: 'Банки спор', icon: '🫙', percent: 100, amount: numericTier },
      ],
    };
  }
  if (dungeonKey === 'fungal-meadow') {
    const pityFloor = getPityMinimumRarity(state.pity, 'meadow');
    const weights = clampRarityFloor(meadowRarityWeights(numericTier), pityFloor);
    return {
      dungeonKey,
      tier: numericTier,
      title: `Шансы Грибной поляны • Tier ${numericTier}`,
      subtitle: pityFloor ? `Сработает pity: минимум ${RARITY_LABELS[pityFloor]}.` : 'Шанс зависит от выбранного tier.',
      type: 'mutation-rarity',
      rows: normalizeWeightMap(weights),
      pityFloor,
    };
  }
  const weights = getMyceliumChestWeightsByTier(numericTier);
  const total = Object.values(weights).reduce((sum, value) => sum + Number(value || 0), 0);
  const rows = Object.entries(weights).filter(([, weight]) => Number(weight) > 0).map(([key, weight]) => {
    const chest = chestDefinitions.find((item) => item.key === key);
    return {
      key,
      label: chest?.name || key,
      icon: chest?.icon || '🎁',
      percent: total > 0 ? Number(((Number(weight) / total) * 100).toFixed(2)) : 0,
    };
  });
  return {
    dungeonKey,
    tier: numericTier,
    title: `Шансы Грибницы • Tier ${numericTier}`,
    subtitle: 'В Грибнице ты получаешь сундук. Чем выше tier, тем лучше шанс на старшие сундуки.',
    type: 'chest-drop',
    rows,
  };
}

function getChestDropInfo(userId, chestKey) {
  const state = applyPassive(userId);
  const chest = chestDefinitions.find((item) => item.key === chestKey);
  if (!chest) throw new Error('Сундук не найден.');
  const family = chest.family === 'astral' ? 'astral' : 'chest';
  const pityFloor = getPityMinimumRarity(state.pity, family);
  const weights = clampRarityFloor(chestRarityWeights(chestKey, state.derived.luckyChest), pityFloor);
  return {
    chestKey,
    title: `Шансы сундука • ${chest.name}`,
    subtitle: pityFloor ? `Сработает pity: минимум ${RARITY_LABELS[pityFloor]}.` : 'Шансы учитывают текущую удачу сундуков твоего билда.',
    type: 'mutation-rarity',
    rows: normalizeWeightMap(weights),
    pityFloor,
  };
}

function getWheelOddsInfo(userId) {
  const state = applyPassive(userId);
  const rows = getWheelOddsRows(state.derived);
  return {
    title: 'Шансы рулетки астраллов',
    subtitle: 'Показаны реальные проценты для твоего текущего билда.',
    type: 'wheel',
    rows,
  };
}

function refundDungeonEntry(userId, entryType, dungeonKey) {
  if (dungeonKey === 'animal-glade' || entryType === 'free') return;
  const user = getUser(userId);
  if (!user) return;
  if (entryType === 'key') {
    updateUserFields(userId, { dungeon_keys: Number(user.dungeon_keys || 0) + 1 });
    return;
  }
  if (entryType === 'daily') {
    const field = dungeonKey === 'mycelium' ? 'mycelium_runs_used' : 'meadow_runs_used';
    updateUserFields(userId, {
      [field]: Math.max(0, Number(user[field] || 0) - 1),
      dungeon_runs_used: Math.max(0, Number(user.dungeon_runs_used || 0) - 1),
    });
  }
}

function getRunsLeft(user, dungeonKey) {
  if (dungeonKey === 'animal-glade') return 999;
  const field = dungeonKey === 'mycelium' ? 'mycelium_runs_used' : 'meadow_runs_used';
  return Math.max(0, DUNGEON_DAILY_RUNS - Number(user[field] || 0));
}


function getMutationMaxLevel(stars = 0) {
  return MUTATION_LEVEL_CAPS[Math.max(0, Math.min(MUTATION_STAR_CAP, Number(stars) || 0))];
}

function getMutationScale(level = 1, stars = 0) {
  return 1 + Math.max(0, (Number(level) || 1) - 1) * MUTATION_LEVEL_MULTIPLIER + Math.max(0, Number(stars) || 0) * MUTATION_STAR_MULTIPLIER;
}

function scaleBonuses(bonuses = {}, level = 1, stars = 0) {
  const scale = getMutationScale(level, stars);
  const result = {};
  for (const [key, value] of Object.entries(bonuses || {})) {
    result[key] = toNumber(Number(value || 0) * scale, 4);
  }
  return result;
}

function getMutationLevelCost(mutation, level, stars) {
  const base = MUTATION_LEVEL_BASE_COST[mutation.rarity] || 40;
  return Math.round(base * Math.pow(1.38, Math.max(0, Number(level || 1) - 1)) * (1 + (Number(stars || 0) * 0.45)));
}

function getMutationStarCost(mutation, stars) {
  const nextStar = Number(stars || 0) + 1;
  return {
    nextStar,
    copies: nextStar,
    spores: Math.round((MUTATION_STAR_BASE_COST[mutation.rarity] || 150) * Math.pow(1.65, Math.max(0, nextStar - 1))),
  };
}

function getDefaultMutationProgress() {
  return { level: 1, stars: 0 };
}

function toNumber(value, digits = 2) {
  return Number(Number(value).toFixed(digits));
}

function isFuture(value) {
  return value ? new Date(value).getTime() > Date.now() : false;
}

function sameDay(a, b) {
  return a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function applyLevelUps(level, xp) {
  let currentLevel = level;
  let currentXp = xp;
  while (currentXp >= xpToNextLevel(currentLevel)) {
    currentXp -= xpToNextLevel(currentLevel);
    currentLevel += 1;
  }
  return { level: currentLevel, xp: currentXp };
}

function weightedRandom(items) {
  const total = items.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  if (total <= 0) return items[0];
  let roll = Math.random() * total;
  for (const item of items) {
    roll -= Number(item.weight || 0);
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

function aggregateBonuses(items) {
  const result = {
    globalMultiplier: 0,
    clickMultiplier: 0,
    passiveMultiplier: 0,
    wheelMultiplier: 0,
    xpMultiplier: 0,
    critChance: 0,
    critMultiplier: 0,
    dailyMultiplier: 0,
    upgradeDiscount: 0,
    jackpotChance: 0,
    comboChance: 0,
    comboMultiplier: 0,
    dungeonPower: 0,
    bossDamage: 0,
    armor: 0,
    skillPower: 0,
    poisonBoost: 0,
    healPower: 0,
    rogueAttack: 0,
    rogueDefense: 0,
    rogueCrit: 0,
    rogueCombo: 0,
    rogueBlock: 0,
    maxHp: 0,
    luckyChest: 0,
  };

  const activeSkills = [];
  const seenSkills = new Set();
  for (const item of items) {
    if (!item?.bonuses) continue;
    for (const [key, value] of Object.entries(item.bonuses)) {
      result[key] = toNumber((result[key] || 0) + Number(value || 0), 4);
    }
    if (item.skill && mutationSkills[item.skill] && !seenSkills.has(item.skill)) {
      seenSkills.add(item.skill);
      activeSkills.push(mutationSkills[item.skill]);
    }
  }
  result.activeSkills = activeSkills;
  return result;
}

function getEquippedCosmetics(user) {
  return [user.active_skin, user.active_hat, user.active_aura, user.active_background, user.active_trail]
    .filter(Boolean)
    .map((key) => cosmetics.find((item) => item.key === key))
    .filter(Boolean);
}

function getEquippedMutations(user) {
  const progressMap = getUserMutationProgress(user.telegram_id);
  return [user.active_mutation_hat, user.active_mutation_color, user.active_mutation_stem, user.active_mutation_scent, user.active_mutation_premium]
    .filter(Boolean)
    .map((key) => {
      const mutation = mutations.find((item) => item.key === key);
      if (!mutation) return null;
      const progress = progressMap[key] || getDefaultMutationProgress();
      return {
        ...mutation,
        level: progress.level,
        stars: progress.stars,
        bonuses: scaleBonuses(mutation.bonuses, progress.level, progress.stars),
      };
    })
    .filter(Boolean);
}


const PET_LEVEL_CAP = 50;
const PET_FREE_EGGS_WEEKLY = 3;
const PET_LEVEL_GROWTH = 0.05;
const PET_RARITY_LEVEL_MULTIPLIERS = { common: 1, rare: 1.18, ultra: 1.42 };

function petLevelScale(level = 1) {
  return 1 + Math.max(0, Number(level || 1) - 1) * PET_LEVEL_GROWTH;
}

function getPetBaseLevelCost(level = 1) {
  const lvl = Math.max(1, Number(level || 1));
  return Math.max(5, Math.round(4 + lvl * 1.6 + Math.pow(lvl, 1.78) * 0.32));
}

function petLevelCost(level = 1, rarity = 'common') {
  const multiplier = PET_RARITY_LEVEL_MULTIPLIERS[rarity] || 1;
  return Math.round(getPetBaseLevelCost(level) * multiplier);
}

function sumRange(rarity = 'common') {
  let total = 0;
  for (let level = 1; level < PET_LEVEL_CAP; level += 1) total += petLevelCost(level, rarity);
  return total;
}

function petBaseMap() {
  return new Map(pets.map((item) => [item.key, item]));
}

function petAffixMap() {
  return new Map(petAffixes.map((item) => [item.key, item]));
}

function randomPetId() {
  return `pet_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function getActivePet(userId, user = getUser(userId)) {
  const activeId = user?.active_pet_id;
  if (!activeId) return null;
  return getUserPets(userId).find((item) => item.id === activeId) || null;
}

function collectPetBonuses(instance) {
  if (!instance) return {};
  const base = petBaseMap().get(instance.petKey);
  if (!base) return {};
  const scale = petLevelScale(instance.level || 1);
  const result = {};
  const add = (bonuses = {}) => {
    for (const [key, value] of Object.entries(bonuses)) {
      result[key] = toNumber((result[key] || 0) + Number(value || 0) * scale, 4);
    }
  };
  add(base.bonuses || {});
  for (const affixKey of instance.affixes || []) {
    const affix = petAffixMap().get(affixKey);
    if (affix?.bonuses) add(affix.bonuses);
  }
  return result;
}

function rollPetRarity() {
  return weightedRandom([{ item: 'common', weight: 78 }, { item: 'rare', weight: 19 }, { item: 'ultra', weight: 3 }]).item;
}

function rollPetAffixes(preferred = []) {
  const count = weightedRandom([{ item: 1, weight: 42 }, { item: 2, weight: 31 }, { item: 3, weight: 18 }, { item: 4, weight: 9 }]).item;
  const pool = petAffixes.map((item) => item.key);
  const preferredPool = [...new Set(preferred)].filter((key) => pool.includes(key));
  const result = [];
  while (result.length < count) {
    let next = null;
    if (preferredPool.length && Math.random() < 0.68) next = preferredPool.splice(Math.floor(Math.random() * preferredPool.length), 1)[0];
    else {
      const variants = pool.filter((key) => !result.includes(key) && !preferredPool.includes(key));
      next = variants[Math.floor(Math.random() * variants.length)];
    }
    if (!next || result.includes(next)) continue;
    result.push(next);
  }
  return result;
}

function createPetInstance(petKey, source = 'egg', preferredAffixes = []) {
  return {
    id: randomPetId(),
    petKey,
    level: 1,
    affixes: rollPetAffixes(preferredAffixes),
    acquired_at: nowIso(),
    source,
  };
}

function serializePetInstance(instance, activeId = null) {
  if (!instance) return null;
  const base = petBaseMap().get(instance.petKey);
  if (!base) return null;
  const bonusEntity = { ...base, bonuses: collectPetBonuses(instance) };
  const affixes = (instance.affixes || []).map((key) => petAffixMap().get(key)).filter(Boolean).map((affix) => ({
    key: affix.key,
    name: affix.name,
    description: affix.description,
    effectSummary: describeBonuses({ bonuses: affix.bonuses }),
  }));
  return {
    id: instance.id,
    petKey: base.key,
    name: base.name,
    rarity: base.rarity,
    rarityLabel: base.rarity === 'ultra' ? 'Ультраредкий' : (base.rarity === 'rare' ? 'Редкий' : 'Обычный'),
    icon: base.icon,
    style: base.style,
    level: Number(instance.level || 1),
    maxLevel: PET_LEVEL_CAP,
    abilityName: base.abilityName,
    abilityDescription: base.abilityDescription,
    bonusSummary: describeBonuses(bonusEntity),
    affixes,
    affixCount: affixes.length,
    nextLevelCost: Number(instance.level || 1) >= PET_LEVEL_CAP ? null : petLevelCost(Number(instance.level || 1), base.rarity),
    isActive: Boolean(activeId && activeId === instance.id),
    source: instance.source || 'egg',
  };
}

function buildPetsSnapshot(userId) {
  const user = getUser(userId);
  const activeId = user?.active_pet_id || null;
  const petState = getUserPetState(userId);
  const weekKey = currentWeekKey();
  return {
    eggs: Number(user?.pet_eggs || 0),
    sporeJars: Number(user?.pet_spore_jars || 0),
    freeEggsPerWeek: PET_FREE_EGGS_WEEKLY,
    freeClaimAvailable: user?.last_pet_free_claim_week !== weekKey,
    activePetId: activeId,
    lastAnimalTier: Number(petState.lastAnimalTier || 0),
    pets: getUserPets(userId).map((item) => serializePetInstance(item, activeId)).filter(Boolean),
    affixes: petAffixes.map((item) => ({ ...item, effectSummary: describeBonuses({ bonuses: item.bonuses }) })),
    collection: pets.map((item) => ({
      key: item.key,
      name: item.name,
      icon: item.icon,
      rarity: item.rarity,
      rarityLabel: item.rarity === 'ultra' ? 'Ультраредкий' : (item.rarity === 'rare' ? 'Редкий' : 'Обычный'),
      style: item.style,
      abilityName: item.abilityName,
      abilityDescription: item.abilityDescription,
      bonusSummary: describeBonuses({ bonuses: item.bonuses }),
    })),
    economy: {
      growthPerLevel: '5%',
      rarityMultipliers: PET_RARITY_LEVEL_MULTIPLIERS,
      sampleCosts: {
        common: { lvl1: petLevelCost(1, 'common'), lvl10: petLevelCost(10, 'common'), lvl25: petLevelCost(25, 'common'), lvl40: petLevelCost(40, 'common'), lvl49: petLevelCost(49, 'common') },
        rare: { lvl1: petLevelCost(1, 'rare'), lvl10: petLevelCost(10, 'rare'), lvl25: petLevelCost(25, 'rare'), lvl40: petLevelCost(40, 'rare'), lvl49: petLevelCost(49, 'rare') },
        ultra: { lvl1: petLevelCost(1, 'ultra'), lvl10: petLevelCost(10, 'ultra'), lvl25: petLevelCost(25, 'ultra'), lvl40: petLevelCost(40, 'ultra'), lvl49: petLevelCost(49, 'ultra') },
      },
      totalToMax: { common: sumRange('common'), rare: sumRange('rare'), ultra: sumRange('ultra') },
    },
  };
}

function computeDerived(user, upgradeLevels) {
  const levels = {
    roots: upgradeLevels['capillary-roots'] || 0,
    farm: upgradeLevels['spore-farm'] || 0,
    lamp: upgradeLevels['moon-lamp'] || 0,
    lab: upgradeLevels['forest-lab'] || 0,
    dew: upgradeLevels['dew-condensers'] || 0,
    network: upgradeLevels['mycelium-network'] || 0,
    greenhouse: upgradeLevels['royal-greenhouse'] || 0,
    press: upgradeLevels['alchemist-press'] || 0,
    reactor: upgradeLevels['spore-reactor'] || 0,
  };

  const premiumBonuses = aggregateBonuses(getEquippedCosmetics(user));
  const mutationBonuses = aggregateBonuses(getEquippedMutations(user));
  const talentBonuses = computeTalentBonuses(getTalentState(user.telegram_id));
  const petInstance = getActivePet(user.telegram_id, user);
  const petBonuses = aggregateBonuses([{ bonuses: collectPetBonuses(petInstance) }]);
  const clickBoostActive = isFuture(user.active_boost_click_until);
  const passiveBoostActive = isFuture(user.active_boost_passive_until);

  const levelMultiplier = 1 + (Math.max(1, user.level) - 1) * 0.024;
  const lampMultiplier = 1 + levels.lamp * 0.042;
  const globalMultiplier = Math.max(0.4, levelMultiplier * lampMultiplier * (1 + premiumBonuses.globalMultiplier + mutationBonuses.globalMultiplier + talentBonuses.globalMultiplier + petBonuses.globalMultiplier));
  const clickMultiplier = Math.max(0.3, (clickBoostActive ? 1.6 : 1) * (1 + levels.greenhouse * 0.06 + premiumBonuses.clickMultiplier + mutationBonuses.clickMultiplier + talentBonuses.clickMultiplier + petBonuses.clickMultiplier));
  const passiveMultiplier = Math.max(0.25, (passiveBoostActive ? 1.35 : 1) * (1 + levels.greenhouse * 0.018 + premiumBonuses.passiveMultiplier + mutationBonuses.passiveMultiplier + talentBonuses.passiveMultiplier + petBonuses.passiveMultiplier));
  const clickBase = 1 + levels.roots * 1.1 + levels.reactor * 0.3;
  const passiveBase = 0.002 + levels.farm * 0.012 + levels.network * 0.016 + levels.reactor * 0.009;

  const critChance = Math.min(0.75, Math.max(0.02, 0.08 + levels.dew * 0.015 + premiumBonuses.critChance + mutationBonuses.critChance + talentBonuses.critChance + petBonuses.critChance));
  const critMultiplier = Math.max(1.5, 2 + levels.dew * 0.1 + premiumBonuses.critMultiplier + mutationBonuses.critMultiplier + talentBonuses.critMultiplier + petBonuses.critMultiplier);
  const comboChance = Math.min(0.75, Math.max(0, mutationBonuses.comboChance + talentBonuses.comboChance + petBonuses.comboChance));
  const comboMultiplier = Math.max(2, 2 + mutationBonuses.comboMultiplier + talentBonuses.comboMultiplier + petBonuses.comboMultiplier);
  const mushroomStage = 1 + Math.floor((Math.max(1, user.level) - 1) / 4);
  const maxFreeSpins = 3 + Math.floor((Math.max(1, user.level) - 1) / 15);

  return {
    clickPower: toNumber(clickBase * globalMultiplier * clickMultiplier),
    passivePerSec: toNumber(passiveBase * globalMultiplier * passiveMultiplier, 3),
    levelMultiplier: toNumber(levelMultiplier, 3),
    globalMultiplier: toNumber(globalMultiplier, 3),
    wheelMultiplier: toNumber(Math.max(0.2, 1 + premiumBonuses.wheelMultiplier + mutationBonuses.wheelMultiplier), 3),
    xpMultiplier: toNumber(Math.max(0.3, 1 + levels.lab * 0.04 + levels.reactor * 0.025 + premiumBonuses.xpMultiplier + mutationBonuses.xpMultiplier + talentBonuses.xpMultiplier + petBonuses.xpMultiplier), 3),
    critChance: toNumber(critChance, 3),
    critMultiplier: toNumber(critMultiplier, 3),
    dailyMultiplier: toNumber(Math.max(0.3, 1 + levels.network * 0.018 + premiumBonuses.dailyMultiplier + mutationBonuses.dailyMultiplier + talentBonuses.dailyMultiplier + petBonuses.dailyMultiplier), 3),
    upgradeDiscount: toNumber(Math.min(0.4, Math.max(0, levels.press * 0.02 + premiumBonuses.upgradeDiscount + mutationBonuses.upgradeDiscount + petBonuses.upgradeDiscount)), 3),
    jackpotWeightMultiplier: toNumber(Math.max(0.5, 1 + premiumBonuses.jackpotChance + mutationBonuses.jackpotChance), 3),
    comboChance: toNumber(comboChance, 3),
    comboMultiplier: toNumber(comboMultiplier, 3),
    dungeonPower: toNumber(Math.max(1, 1 + mutationBonuses.dungeonPower + talentBonuses.dungeonPower + Math.max(0, user.level - 1) * 0.02 + petBonuses.dungeonPower), 3),
    armorReduction: toNumber(Math.min(0.55, Math.max(0, mutationBonuses.armor + petBonuses.armor)), 3),
    bossDamageBonus: toNumber(Math.max(0, mutationBonuses.bossDamage + petBonuses.bossDamage), 3),
    skillPower: toNumber(Math.max(0, mutationBonuses.skillPower + petBonuses.skillPower), 3),
    poisonBoost: toNumber(Math.max(1, 1 + mutationBonuses.poisonBoost + petBonuses.poisonBoost), 3),
    healPower: toNumber(Math.max(1, 1 + mutationBonuses.healPower + petBonuses.healPower), 3),
    activeSkills: mutationBonuses.activeSkills,
    mushroomStage,
    clickBoostActive,
    passiveBoostActive,
    premiumBonuses: {
      activeItems: getEquippedCosmetics(user).filter((item) => item.premium).map((item) => ({ name: item.name, bonusText: item.bonusText })),
    },
    mutationBonuses: {
      activeMutations: getEquippedMutations(user).map((item) => ({ name: item.name, bonusText: item.description })),
    },
    petBonuses: {
      activePet: serializePetInstance(petInstance, user.active_pet_id),
    },
    maxFreeSpins,
    rogueAttack: toNumber(mutationBonuses.rogueAttack + petBonuses.rogueAttack, 3),
    rogueDefense: toNumber(mutationBonuses.rogueDefense + petBonuses.rogueDefense, 3),
    rogueCrit: toNumber(mutationBonuses.rogueCrit, 3),
    rogueCombo: toNumber(mutationBonuses.rogueCombo, 3),
    rogueBlock: toNumber(mutationBonuses.rogueBlock, 3),
    maxHpBonus: toNumber(mutationBonuses.maxHp + petBonuses.maxHp, 3),
    luckyChest: toNumber(levels.lab * 0.06 + mutationBonuses.luckyChest + talentBonuses.luckyChest + petBonuses.luckyChest, 3),
    autoClickBurst: Number(petBonuses.autoClickBurst || 0),
  };
}

function normalizeDungeonRuns(userId) {
  const user = getUser(userId);
  const today = new Date().toISOString().slice(0, 10);
  if (user.last_dungeon_day !== today) {
    updateUserFields(userId, {
      meadow_runs_used: 0,
      mycelium_runs_used: 0,
      dungeon_runs_used: 0,
      last_dungeon_day: today,
    });
    return getUser(userId);
  }
  return user;
}

function getUserState(userId) {
  const user = normalizeDungeonRuns(userId);
  const upgradeLevels = getUpgrades(userId);
  const ownedCosmetics = listUserCosmetics(userId).map((item) => item.item_key);
  const ownedMutations = listUserMutations(userId);
  const mutationInventory = getUserMutationInventory(userId);
  const mutationProgress = getUserMutationProgress(userId);
  const dungeonProgress = getUserDungeonProgress(userId);
  const dungeonSession = getDungeonSession(userId);
  const chests = getUserChests(userId);
  const pity = getUserPity(userId);
  const derived = computeDerived(user, upgradeLevels);
  return { user, upgradeLevels, ownedCosmetics, ownedMutations, mutationInventory, mutationProgress, dungeonProgress, dungeonSession, chests, pity, derived };
}

function applyPassive(userId) {
  let user = normalizeDungeonRuns(userId);
  const upgradeLevels = getUpgrades(userId);
  const derived = computeDerived(user, upgradeLevels);
  const now = Date.now();
  const last = user.last_passive_claim_at ? new Date(user.last_passive_claim_at).getTime() : now;
  const elapsed = Math.max(0, Math.min(PASSIVE_CAP_SECONDS, Math.floor((now - last) / 1000)));

  if (elapsed <= 0) return getUserState(userId);

  const passiveGain = toNumber(elapsed * derived.passivePerSec);
  const autoClicks = Math.floor(elapsed * 0.0833 * Number(derived.autoClickBurst || 0));
  const autoClickGain = toNumber(autoClicks * derived.clickPower);
  const totalGain = toNumber(passiveGain + autoClickGain);
  let xp = user.xp;
  let level = user.level;
  if (totalGain > 0) {
    xp += Math.max(1, Math.floor((passiveGain * 0.55 + autoClicks * 1.6) * derived.xpMultiplier));
    ({ xp, level } = applyLevelUps(level, xp));
  }

  const inactiveHours = user.last_active_at ? Math.max(0, (Date.now() - new Date(user.last_active_at).getTime()) / 3600000) : 0;
  const comebackPending = inactiveHours >= 24 && (!user.comeback_offer_pending_source_at || new Date(user.comeback_offer_pending_source_at).getTime() !== new Date(user.last_active_at || 0).getTime());
  const passivePatch = {
    spores: toNumber(user.spores + totalGain),
    reward_spores: toNumber(user.reward_spores + totalGain),
    points: toNumber((user.points || 0) + totalGain),
    total_earned: toNumber(user.total_earned + totalGain),
    xp,
    level,
    last_passive_claim_at: nowIso(),
    last_active_at: nowIso(),
    last_session_gap_hours: Number(inactiveHours.toFixed(1)),
  };
  if (comebackPending) {
    passivePatch.comeback_offer_pending_at = nowIso();
    passivePatch.comeback_offer_pending_source_at = user.last_active_at || nowIso();
  }
  updateUserFields(userId, passivePatch);
  if (totalGain > 0) addTransaction(userId, 'passive_income', totalGain, { elapsedSeconds: elapsed, autoClicks, autoClickGain });
  if (totalGain > 0) maybeCompleteReferralMilestone(userId);
  return getUserState(userId);
}

function buildEconomySnapshot(state) {
  return {
    withdrawMin: WITHDRAW_MIN,
    passiveCapHours: PASSIVE_CAP_SECONDS / 3600,
    dailyBase: 12,
    premiumBonuses: state.derived.premiumBonuses,
    dungeonDailyRuns: DUNGEON_DAILY_RUNS,
    dungeonRunsLeft: {
      meadow: getRunsLeft(state.user, 'fungal-meadow'),
      mycelium: getRunsLeft(state.user, 'mycelium'),
    },
    dungeonKeys: state.user.dungeon_keys,
    dungeonKeyHint: DUNGEON_KEYS_SKU_HINT,
    pity: state.pity,
    pityThresholds: PITY_THRESHOLDS,
  };
}

function getUpgradeCostForUser(upgrade, level, derived) {
  return getUpgradeCost(upgrade, level, derived?.upgradeDiscount || 0);
}

function getCosmeticUnlockStatus(item, user, dungeonProgress) {
  const requirements = [];
  if (item.unlockLevel) requirements.push({ ok: user.level >= item.unlockLevel, text: `ур. ${item.unlockLevel}+` });
  if (item.unlockPoints) requirements.push({ ok: Number(user.points || 0) >= item.unlockPoints, text: `${item.unlockPoints} очков` });
  if (item.unlockMeadowTier) requirements.push({ ok: Number(dungeonProgress.fungal_meadow_highest_tier || 0) >= item.unlockMeadowTier, text: `Поляна ${item.unlockMeadowTier}+` });
  if (item.unlockMyceliumTier) requirements.push({ ok: Number(dungeonProgress.mycelium_highest_tier || 0) >= item.unlockMyceliumTier, text: `Грибница ${item.unlockMyceliumTier}+` });
  return { unlocked: requirements.every((entry) => entry.ok), requirements };
}

function computePowerScore(user, upgradeLevels, ownedCosmetics, ownedMutations, mutationProgress, dungeonProgress) {
  const tieBreaker = (
    user.level * 10 +
    (dungeonProgress.fungal_meadow_highest_tier || 0) * 7 +
    (dungeonProgress.mycelium_highest_tier || 0) * 9 +
    Object.values(mutationProgress || {}).reduce((sum, item) => sum + Number(item.stars || 0) * 3 + Number(item.level || 1), 0)
  ) / 1000;
  return Number(((user.points || 0) + tieBreaker).toFixed(3));
}

function getLeaderboardSnapshot(currentUserId, options = {}) {
  const includeUsernames = Boolean(options.includeUsernames);
  const players = listUsers().map((user) => {
    const upgradeLevels = getUpgrades(user.telegram_id);
    const ownedCosmetics = listUserCosmetics(user.telegram_id).map((item) => item.item_key);
    const ownedMutations = listUserMutations(user.telegram_id).map((item) => item.mutation_key);
    const dungeonProgress = getUserDungeonProgress(user.telegram_id);
    const mutationProgress = getUserMutationProgress(user.telegram_id);
    const score = computePowerScore(user, upgradeLevels, ownedCosmetics, ownedMutations, mutationProgress, dungeonProgress);
    return {
      userId: user.telegram_id,
      username: user.username,
      firstName: user.first_name,
      level: user.level,
      totalEarned: toNumber(user.total_earned),
      points: toNumber(user.points || 0),
      passivePerSec: computeDerived(user, upgradeLevels).passivePerSec,
      premiumOwned: ownedCosmetics.filter((key) => cosmetics.find((item) => item.key === key)?.premium).length,
      mutationsOwned: ownedMutations.length,
      bestDungeonTier: dungeonProgress.fungal_meadow_highest_tier || 0,
      bestMyceliumTier: dungeonProgress.mycelium_highest_tier || 0,
      score,
    };
  }).sort((a, b) => b.score - a.score).map((item, index) => ({ ...item, rank: index + 1 }));

  return { metric: 'Очки грибника', top: players.slice(0, 20), currentUser: players.find((entry) => entry.userId === Number(currentUserId)) || null };
}

function buildMutationCollection(user, ownedMutations, mutationInventory, mutationProgress, derived) {
  const equippedSet = new Set([user.active_mutation_hat, user.active_mutation_color, user.active_mutation_stem, user.active_mutation_scent, user.active_mutation_premium].filter(Boolean));
  const ownedMap = new Map(ownedMutations.map((entry) => [entry.mutation_key, entry]));

  const list = mutations.map((item) => {
    const owned = ownedMap.get(item.key);
    const count = Number(mutationInventory[item.key] || 0);
    const progress = mutationProgress[item.key] || getDefaultMutationProgress();
    const level = owned ? Number(progress.level || 1) : 0;
    const stars = owned ? Number(progress.stars || 0) : 0;
    const maxLevel = getMutationMaxLevel(stars);
    const nextLevelCost = owned && level < maxLevel ? getMutationLevelCost(item, level, stars) : null;
    const nextStarCost = owned && stars < MUTATION_STAR_CAP ? getMutationStarCost(item, stars) : null;
    return {
      ...item,
      slotName: SLOT_NAMES[item.slot],
      rarityLabel: RARITY_LABELS[item.rarity],
      effectTags: getEffectTags(item),
      owned: Boolean(owned),
      count,
      duplicates: Math.max(0, count - (owned ? 1 : 0)),
      equipped: equippedSet.has(item.key),
      lockedReason: item.slot === 'premium' ? 'Будущие события' : (item.source === 'chest' ? 'Выпадает из сундуков Грибницы' : item.source === 'astral-chest' ? 'Выпадает из лунных сундуков' : 'Добывается в подземельях'),
      level,
      stars,
      maxLevel,
      nextLevelCost,
      nextStarCost,
      scaledPower: owned ? toNumber((getMutationScale(level || 1, stars) - 1) * 100, 1) : 0,
      effectSummary: describeBonuses(item, owned ? scaleBonuses(item.bonuses, level || 1, stars) : item.bonuses),
      visualHint: item.slot === 'premium' ? 'Артефакт меняет ореол и форму гриба.' : item.slot === 'color' ? 'Меняет оттенок шляпки.' : item.slot === 'hat' ? 'Добавляет новый верхний силуэт.' : item.slot === 'stem' ? 'Меняет форму ножки.' : 'Добавляет ароматную дымку.',
    };
  });

  const duplicatePoolByRarity = {};
  for (const rarity of rarityOrder) {
    duplicatePoolByRarity[rarity] = list.filter((item) => item.rarity === rarity).reduce((sum, item) => sum + item.duplicates, 0);
  }

  const totalStars = list.reduce((sum, item) => sum + Number(item.stars || 0), 0);
  return {
    slots: [
      { key: 'hat', name: 'Мутации шляпки', limit: 1 },
      { key: 'color', name: 'Мутации цвета', limit: 1 },
      { key: 'stem', name: 'Мутации ножки', limit: 1 },
      { key: 'scent', name: 'Мутации запаха', limit: 1 },
      { key: 'premium', name: 'Премиальный артефакт', limit: 1 },
    ],
    activeSkills: derived.activeSkills,
    duplicatePoolByRarity,
    starCap: MUTATION_STAR_CAP,
    totalStars,
    availableEffectTags: ['crit', 'combo', 'click', 'afk', 'luck', 'progress', 'magic', 'poison', 'heal', 'boss', 'roguelite', 'chest', 'income', 'utility'],
    list,
  };
}

function buildChestSnapshot(chests) {
  return {
    list: chestDefinitions.map((chest) => ({ ...chest, count: Number(chests[chest.key] || 0) })),
  };
}

function serializeDungeonSession(session) {
  if (!session) return null;
  const base = {
    dungeonKey: session.dungeonKey,
    dungeonName: session.dungeonName,
    tier: session.tier,
    mode: session.mode,
    turn: session.turn,
    log: session.log.slice(-10),
  };
  if (session.mode === 'match3') {
    return { ...base, board: session.board, player: session.player, boss: session.boss, activeSkills: session.activeSkills, temp: session.temp };
  }
  if (session.mode === 'clickhunt') {
    return { ...base, player: session.player, monsters: session.monsters, currentIndex: session.currentIndex, battleIndex: session.battleIndex, totalBattles: session.totalBattles, phase: session.phase };
  }
  return {
    ...base,
    player: session.player,
    enemy: session.enemy,
    phase: session.phase,
    battleIndex: session.battleIndex,
    totalBattles: session.totalBattles,
    wellUsed: session.wellUsed,
    rewardChoices: session.rewardChoices || [],
    clearedBattle: session.clearedBattle || false,
  };
}

function buildDungeonSnapshot(state) {
  const progress = state.dungeonProgress;
  return {
    runsLeft: {
      animal: getRunsLeft(state.user, 'animal-glade'),
      meadow: getRunsLeft(state.user, 'fungal-meadow'),
      mycelium: getRunsLeft(state.user, 'mycelium'),
    },
    keys: Number(state.user.dungeon_keys || 0),
    activeSkills: state.derived.activeSkills,
    session: serializeDungeonSession(state.dungeonSession),
    entries: dungeons.map((dungeon) => {
      const highest = dungeon.key === 'animal-glade' ? (progress.animal_glade_highest_tier || 0) : (dungeon.key === 'fungal-meadow' ? (progress.fungal_meadow_highest_tier || 0) : (progress.mycelium_highest_tier || 0));
      const completions = dungeon.key === 'animal-glade' ? (progress.animal_glade_completions || 0) : (dungeon.key === 'fungal-meadow' ? (progress.fungal_meadow_completions || 0) : (progress.mycelium_completions || 0));
      const unlocked = true;
      const pityFloor = dungeon.key === 'fungal-meadow' ? getPityMinimumRarity(state.pity, 'meadow') : null;
      return {
        ...dungeon,
        unlocked,
        highestTier: highest,
        nextAvailableTier: Math.min(dungeon.maxTier, Math.max(1, highest + 1)),
        completions,
        runsLeft: getRunsLeft(state.user, dungeon.key),
        pityFloor,
      };
    }),
  };
}


function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getArenaLeague(rating = 1000) {
  const leagues = arenaBalance.leagues || [];
  return [...leagues].sort((a, b) => b.minRating - a.minRating).find((league) => Number(rating || 0) >= Number(league.minRating || 0)) || leagues[0] || { key: 'bronze', name: 'Бронза', minRating: 0, rewardMultiplier: 1, enemyPower: 1, badge: '🥉' };
}

function normalizeArenaState(userId) {
  const current = getUserArenaState(userId);
  const today = todayKey();
  const stage = getArenaStageInfo();
  const league = getArenaLeague(current.rating || 1000);
  const stageChanged = current.stageKey && current.stageKey !== stage.stageKey && stage.active;
  let rating = Number(current.rating || 1000);
  if (stageChanged) {
    const floor = Number(arenaBalance.softResetRatingFloor || 900);
    rating = Math.max(floor, Math.round(floor + (rating - floor) * (1 - Number(arenaBalance.stageSoftResetRatio || 0))));
  }
  const next = {
    rating,
    day: current.day === today ? current.day : today,
    stageKey: stage.stageKey,
    freeUsed: current.day === today ? Number(current.freeUsed || 0) : 0,
    extraUsed: current.day === today ? Number(current.extraUsed || 0) : 0,
    bestLeague: current.bestLeague || league.key,
    fights: Array.isArray(current.fights) ? current.fights.slice(-20) : [],
    attackedToday: current.day === today && current.attackedToday && typeof current.attackedToday === 'object' ? current.attackedToday : {},
    battleClass: current.battleClass || 'vanguard',
    defense: { classKey: current.defense?.classKey || current.battleClass || 'vanguard', tactic: current.defense?.tactic || 'balanced' },
    defenseLog: Array.isArray(current.defenseLog) ? current.defenseLog.slice(-20) : [],
  };
  if (league.minRating >= (getArenaLeagueByKey(next.bestLeague)?.minRating || 0)) next.bestLeague = league.key;
  if (JSON.stringify(current) !== JSON.stringify({ ...current, ...next })) return saveUserArenaState(userId, next);
  return next;
}

function getArenaLeagueByKey(key) {
  return (arenaBalance.leagues || []).find((league) => league.key === key) || getArenaLeague(0);
}


function getBattleClassByKey(key) {
  return (battleClasses || []).find((item) => item.key === key) || (battleClasses || [])[0] || { key: 'vanguard', name: 'Страж Спор', icon: '🛡️', bonuses: {} };
}

function getDefenseTacticByKey(key) {
  return (arenaDefenseTactics || []).find((item) => item.key === key) || (arenaDefenseTactics || [])[0] || { key: 'balanced', name: 'Сбалансированная защита', bonuses: {} };
}

function applyBattleModifiers(fighter, battleClass, tactic = null) {
  const bonuses = { ...(battleClass?.bonuses || {}), ...(tactic?.bonuses || {}) };
  fighter.hp = Math.max(1, Math.round(fighter.hp * (1 + Number(bonuses.hp || 0))));
  fighter.attack = Math.max(1, Math.round(fighter.attack * (1 + Number(bonuses.attack || 0))));
  fighter.defense = Math.max(0, Math.round(fighter.defense * (1 + Number(bonuses.defense || 0))));
  fighter.critChance = Math.min(0.55, Math.max(0, Number(fighter.critChance || 0) + Number(bonuses.critChance || 0)));
  fighter.comboChance = Math.min(0.55, Math.max(0, Number(fighter.comboChance || 0) + Number(bonuses.comboChance || 0)));
  fighter.evadeChance = Math.min(0.35, Math.max(0, Number(fighter.evadeChance || 0) + Number(bonuses.evade || 0)));
  fighter.counterChance = Math.min(0.35, Math.max(0, Number(fighter.counterChance || 0) + Number(bonuses.counter || 0)));
  fighter.regen = Math.max(0, Number(fighter.regen || 0) + Number(bonuses.regen || 0));
  fighter.battleClass = { key: battleClass.key, name: battleClass.name, icon: battleClass.icon, style: battleClass.style };
  if (tactic) fighter.defenseTactic = { key: tactic.key, name: tactic.name };
  return fighter;
}

function getArenaStageInfo(date = new Date()) {
  const day = date.getUTCDay();
  const weekStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  weekStart.setUTCDate(weekStart.getUTCDate() - ((day + 6) % 7));
  const y = weekStart.toISOString().slice(0, 10);
  if (day === Number(arenaBalance.weeklyRestDay || 4)) {
    return { active: false, restDay: true, stageKey: `${y}:rest`, name: 'Выходной арены', phase: 'rest', endsAt: new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1)).toISOString() };
  }
  const firstHalf = day >= 1 && day <= 3;
  const stageStart = new Date(weekStart);
  if (!firstHalf) stageStart.setUTCDate(stageStart.getUTCDate() + 4);
  const stageEnd = new Date(stageStart);
  stageEnd.setUTCDate(stageEnd.getUTCDate() + Number(arenaBalance.stageLengthDays || 3));
  const suffix = firstHalf ? 'A' : 'B';
  return { active: true, restDay: false, stageKey: `${y}:${suffix}`, name: firstHalf ? 'Этап I: мицелиевый рывок' : 'Этап II: споровый шторм', phase: suffix, startsAt: stageStart.toISOString(), endsAt: stageEnd.toISOString() };
}

function arenaBuildFighter(user, derived, rating, league, isPlayer = false, battleClassKey = 'vanguard', tacticKey = null) {
  const level = Math.max(1, Number(user.level || 1));
  const power = Number(league.enemyPower || 1);
  return {
    id: user.telegram_id || 0,
    name: user.first_name || user.username || 'Грибник',
    username: user.username || '',
    level,
    rating: Math.round(Number(rating || 1000)),
    leagueKey: league.key,
    leagueName: league.name,
    hp: Math.round((120 + level * 14) * (1 + Number(derived.maxHpBonus || 0)) * (isPlayer ? 1 : power)),
    attack: Math.round((18 + level * 2.4 + Number(derived.clickPower || 1) * 0.18) * (isPlayer ? 1 : power)),
    defense: Math.round((8 + level * 1.15 + Number(derived.armorReduction || 0) * 28) * (isPlayer ? 1 : power)),
    critChance: Math.min(0.45, Number(derived.critChance || 0.02) * (isPlayer ? 1 : 0.86)),
    critMultiplier: Math.max(1.5, Number(derived.critMultiplier || 2)),
    comboChance: Math.min(0.42, Number(derived.comboChance || 0) * (isPlayer ? 1 : 0.75)),
    comboMultiplier: Math.max(2, Number(derived.comboMultiplier || 2)),
    evadeChance: 0.02,
    counterChance: 0,
    regen: 0,
  };
  return applyBattleModifiers(fighter, getBattleClassByKey(battleClassKey), tacticKey ? getDefenseTacticByKey(tacticKey) : null);
}

function buildBotOpponent(userId, league, rating) {
  const names = ['Споровик-дуэлянт', 'Капитан Мицелий', 'Теневой Сморчок', 'Лесной Чемпион', 'Грибной Страж', 'Коралловый Боец'];
  const seed = Math.abs(Math.sin((Number(userId) || 1) + Number(rating || 0)) * 10000);
  const level = Math.max(1, Math.round(4 + Number(league.minRating || 0) / 120 + (seed % 8)));
  const fakeUser = { telegram_id: -Math.max(1, Math.floor(seed * 1000)), first_name: names[Math.floor(seed) % names.length], username: '', level };
  const fakeDerived = {
    clickPower: 8 + level * 1.4,
    critChance: 0.06 + Math.min(0.12, level * 0.004),
    critMultiplier: 1.8 + Math.min(0.5, level * 0.025),
    comboChance: 0.04 + Math.min(0.14, level * 0.004),
    comboMultiplier: 2.05,
    armorReduction: 0.02,
    maxHpBonus: 0.02,
  };
  const fighter = arenaBuildFighter(fakeUser, fakeDerived, rating, league, false, ['vanguard','duelist','alchemist','trickster'][Math.floor(seed) % 4], 'balanced');
  fighter.isBot = true;
  return fighter;
}

function findArenaOpponent(userId, ownRating, ownLeague, attackedToday = {}) {
  const candidates = listUsers()
    .filter((user) => Number(user.telegram_id) !== Number(userId))
    .filter((user) => !attackedToday[String(user.telegram_id)])
    .map((user) => ({ user, arena: getUserArenaState(user.telegram_id) }))
    .filter(({ arena }) => getArenaLeague(arena.rating || 1000).key === ownLeague.key)
    .map(({ user, arena }) => ({ user, arena, distance: Math.abs(Number(arena.rating || 1000) - Number(ownRating || 1000)) }))
    .filter((item) => item.distance <= 260)
    .sort((a, b) => a.distance - b.distance);

  const picked = candidates[Math.floor(Math.random() * Math.min(5, candidates.length))];
  if (!picked) return buildBotOpponent(userId, ownLeague, ownRating + Math.round((Math.random() - 0.5) * 120));
  const derived = computeDerived(picked.user, getUpgrades(picked.user.telegram_id));
  const defense = picked.arena?.defense || {};
  const fighter = arenaBuildFighter(picked.user, derived, picked.arena.rating || 1000, ownLeague, false, defense.classKey || picked.arena.battleClass || 'vanguard', defense.tactic || 'balanced');
  fighter.isBot = false;
  return fighter;
}

function arenaAttack(attacker, defender) {
  const crit = Math.random() < attacker.critChance;
  const combo = Math.random() < attacker.comboChance;
  const raw = attacker.attack * (crit ? attacker.critMultiplier : 1) * (combo ? attacker.comboMultiplier : 1);
  const damage = Math.max(1, Math.round(raw - defender.defense * 0.55));
  return { damage, crit, combo };
}

function simulateArenaDuel(player, enemy) {
  let playerHp = player.hp;
  let enemyHp = enemy.hp;
  const log = [];
  for (let turn = 1; turn <= 14 && playerHp > 0 && enemyHp > 0; turn += 1) {
    if (enemy.evadeChance && Math.random() < enemy.evadeChance) {
      log.push(`Ход ${turn}: ${enemy.name} уклоняется от атаки.`);
    } else {
      const hit = arenaAttack(player, enemy);
      enemyHp = Math.max(0, enemyHp - hit.damage);
      log.push(`Ход ${turn}: ${player.name} наносит ${hit.damage}${hit.crit ? ' • крит' : ''}${hit.combo ? ' • комбо' : ''}.`);
      if (enemy.counterChance && enemyHp > 0 && Math.random() < enemy.counterChance) {
        const counter = Math.max(1, Math.round(enemy.attack * 0.45 - player.defense * 0.25));
        playerHp = Math.max(0, playerHp - counter);
        log.push(`${enemy.name} отвечает контратакой: ${counter}.`);
      }
    }
    if (enemyHp <= 0 || playerHp <= 0) break;
    if (player.regen) playerHp = Math.min(player.hp, Number((playerHp + player.regen).toFixed(1)));
    if (enemy.regen) enemyHp = Math.min(enemy.hp, Number((enemyHp + enemy.regen).toFixed(1)));
    if (player.evadeChance && Math.random() < player.evadeChance) {
      log.push(`${player.name} уклоняется от ответа.`);
      continue;
    }
    const back = arenaAttack(enemy, player);
    playerHp = Math.max(0, playerHp - back.damage);
    log.push(`Ответ ${enemy.name}: ${back.damage}${back.crit ? ' • крит' : ''}${back.combo ? ' • комбо' : ''}.`);
    if (player.counterChance && playerHp > 0 && Math.random() < player.counterChance) {
      const counter = Math.max(1, Math.round(player.attack * 0.45 - enemy.defense * 0.25));
      enemyHp = Math.max(0, enemyHp - counter);
      log.push(`${player.name} отвечает контратакой: ${counter}.`);
    }
  }
  if (playerHp === enemyHp) playerHp += Math.random() > 0.5 ? 1 : 0;
  return { won: playerHp > enemyHp, playerHp, enemyHp, log: log.slice(-12) };
}

function arenaRewardForLeague(league, rating, won) {
  const base = won ? Number(arenaBalance.winRewardBase || 26) : Number(arenaBalance.lossRewardBase || 8);
  const ratingPart = Number(rating || 1000) * Number(arenaBalance.ratingRewardFactor || 0.012) * (won ? 1 : Number(arenaBalance.lossRewardMultiplier || 0.28));
  return Math.max(1, Math.round((base + ratingPart) * Number(league.rewardMultiplier || 1)));
}

function buildArenaSnapshot(userId) {
  const user = getUser(userId);
  const arena = normalizeArenaState(userId);
  const rating = Number(arena.rating || 1000);
  const league = getArenaLeague(rating);
  const freeLeft = Math.max(0, Number(arenaBalance.dailyFreeFights || 5) - Number(arena.freeUsed || 0));
  const extraLeft = Math.max(0, Number(arenaBalance.maxExtraFightsFromKeys || 0) - Number(arena.extraUsed || 0));
  const hasKey = Number(user.dungeon_keys || 0) > 0;
  const stage = getArenaStageInfo();
  const battleClass = getBattleClassByKey(arena.battleClass || 'vanguard');
  const defenseClass = getBattleClassByKey(arena.defense?.classKey || arena.battleClass || 'vanguard');
  const defenseTactic = getDefenseTacticByKey(arena.defense?.tactic || 'balanced');
  return {
    rating,
    league,
    bestLeague: getArenaLeagueByKey(arena.bestLeague || league.key),
    freeLeft,
    extraLeft,
    keys: Number(user.dungeon_keys || 0),
    canFightFree: freeLeft > 0,
    canFightWithKey: freeLeft <= 0 && extraLeft > 0 && hasKey,
    dailyFreeFights: Number(arenaBalance.dailyFreeFights || 5),
    maxExtraFightsFromKeys: Number(arenaBalance.maxExtraFightsFromKeys || 0),
    day: arena.day,
    stage,
    canFightFree: stage.active && freeLeft > 0,
    canFightWithKey: stage.active && freeLeft <= 0 && extraLeft > 0 && hasKey,
    restDay: !stage.active,
    battleClass,
    battleClasses,
    defense: { class: defenseClass, tactic: defenseTactic, log: arena.defenseLog || [] },
    defenseTactics: arenaDefenseTactics.filter((tactic) => (defenseClass.defenseTactics || []).includes(tactic.key) || tactic.key === 'balanced'),
    leagues: (arenaBalance.leagues || []).map((entry) => ({
      ...entry,
      current: entry.key === league.key,
      winRewardPreview: arenaRewardForLeague(entry, Math.max(rating, entry.minRating || 0), true),
      lossRewardPreview: arenaRewardForLeague(entry, Math.max(rating, entry.minRating || 0), false),
    })),
    attackedTodayCount: Object.keys(arena.attackedToday || {}).length,
    history: (arena.fights || []).slice(-10).reverse(),
  };
}


function setArenaBattleClass(userId, classKey) {
  const arena = normalizeArenaState(userId);
  const battleClass = getBattleClassByKey(classKey);
  arena.battleClass = battleClass.key;
  arena.defense ||= { classKey: battleClass.key, tactic: 'balanced' };
  if (!arena.defense.classKey) arena.defense.classKey = battleClass.key;
  saveUserArenaState(userId, arena);
  addTransaction(userId, 'arena_class_set', 0, { classKey: battleClass.key });
  addAnalyticsEvent(userId, 'arena_class_selected', { classKey: battleClass.key });
  return { battleClass, arena: buildArenaSnapshot(userId), state: getProfile(userId) };
}

function setArenaDefense(userId, classKey, tacticKey) {
  const battleClass = getBattleClassByKey(classKey);
  const allowed = new Set([...(battleClass.defenseTactics || []), 'balanced']);
  const tactic = getDefenseTacticByKey(tacticKey);
  if (!allowed.has(tactic.key)) throw new Error('Эта тактика не подходит выбранному классу защиты.');
  const arena = normalizeArenaState(userId);
  arena.defense = { classKey: battleClass.key, tactic: tactic.key };
  saveUserArenaState(userId, arena);
  addTransaction(userId, 'arena_defense_set', 0, { classKey: battleClass.key, tacticKey: tactic.key });
  addAnalyticsEvent(userId, 'arena_defense_configured', { classKey: battleClass.key, tacticKey: tactic.key });
  return { defense: { class: battleClass, tactic }, arena: buildArenaSnapshot(userId), state: getProfile(userId) };
}

function startArenaFight(userId, options = {}) {
  const user = getUser(userId);
  if (Number(user.level || 1) < Number(arenaBalance.unlockLevel || 1)) throw new Error(`Арена откроется на уровне ${arenaBalance.unlockLevel}.`);
  applyPassive(userId);
  const currentUser = getUser(userId);
  const arena = normalizeArenaState(userId);
  const stage = getArenaStageInfo();
  if (!stage.active) throw new Error('Сегодня выходной арены. Следующий этап начнётся после четверга.');
  const league = getArenaLeague(arena.rating || 1000);
  const freeLeft = Math.max(0, Number(arenaBalance.dailyFreeFights || 5) - Number(arena.freeUsed || 0));
  const extraLeft = Math.max(0, Number(arenaBalance.maxExtraFightsFromKeys || 0) - Number(arena.extraUsed || 0));
  let entryType = 'free';
  if (freeLeft > 0) arena.freeUsed = Number(arena.freeUsed || 0) + 1;
  else {
    if (!options.useKey) throw new Error('Бесплатные бои на сегодня закончились. Можно провести бой за ключ.');
    if (extraLeft <= 0) throw new Error('Дневной лимит дополнительных боёв за ключи исчерпан.');
    if (Number(currentUser.dungeon_keys || 0) <= 0) throw new Error('Нет ключей для дополнительного боя.');
    updateUserFields(userId, { dungeon_keys: Number(currentUser.dungeon_keys || 0) - 1 });
    arena.extraUsed = Number(arena.extraUsed || 0) + 1;
    entryType = 'key';
  }

  const derived = computeDerived(getUser(userId), getUpgrades(userId));
  const player = arenaBuildFighter(getUser(userId), derived, arena.rating || 1000, league, true, arena.battleClass || 'vanguard', null);
  const enemy = findArenaOpponent(userId, arena.rating || 1000, league, arena.attackedToday || {});
  const duel = simulateArenaDuel(player, enemy);
  const won = Boolean(duel.won);
  const reward = arenaRewardForLeague(league, arena.rating || 1000, won);
  const enemyAdvantage = Math.max(-3, Math.min(4, Math.round((Number(enemy.rating || arena.rating) - Number(arena.rating || 1000)) / 80)));
  const ratingDelta = won
    ? Number(arenaBalance.winRatingDelta || 16) + enemyAdvantage
    : Number(arenaBalance.lossRatingDelta || -8) + Math.min(3, enemyAdvantage);
  const nextRating = Math.max(Number(arenaBalance.softResetRatingFloor || 900), Number(arena.rating || 1000) + ratingDelta);
  const nextLeague = getArenaLeague(nextRating);
  const defenderBefore = Number(enemy.rating || 1000);
  let defenderAfter = defenderBefore;
  if (!enemy.isBot && enemy.id) {
    const opponentArena = normalizeArenaState(enemy.id);
    const defenderDelta = won
      ? -Math.max(4, Math.round(Math.abs(ratingDelta) * 0.7))
      : Math.max(3, Math.round(Math.abs(ratingDelta) * 0.45));
    defenderAfter = Math.max(Number(arenaBalance.softResetRatingFloor || 900), defenderBefore + defenderDelta);
    opponentArena.rating = defenderAfter;
    const defenderLeague = getArenaLeague(defenderAfter);
    if (defenderLeague.minRating >= (getArenaLeagueByKey(opponentArena.bestLeague)?.minRating || 0)) opponentArena.bestLeague = defenderLeague.key;
    opponentArena.defenseLog = [...(opponentArena.defenseLog || []), { attackerId: Number(userId), attackerName: currentUser.first_name || currentUser.username || 'Грибник', won: !won, ratingDelta: defenderDelta, ratingBefore: defenderBefore, ratingAfter: defenderAfter, createdAt: nowIso() }].slice(-20);
    saveUserArenaState(enemy.id, opponentArena);
  }
  const result = {
    id: Date.now(),
    won,
    entryType,
    reward,
    ratingDelta,
    ratingBefore: Number(arena.rating || 1000),
    ratingAfter: nextRating,
    leagueKey: league.key,
    leagueName: league.name,
    battleClass: player.battleClass,
    enemy: { id: enemy.id, name: enemy.name, rating: defenderBefore, ratingAfter: defenderAfter, leagueName: enemy.leagueName, isBot: Boolean(enemy.isBot), battleClass: enemy.battleClass, defenseTactic: enemy.defenseTactic },
    playerHp: Math.round(duel.playerHp),
    enemyHp: Math.round(duel.enemyHp),
    log: duel.log,
    createdAt: nowIso(),
  };
  arena.rating = nextRating;
  arena.attackedToday ||= {};
  if (!enemy.isBot && enemy.id) arena.attackedToday[String(enemy.id)] = nowIso();
  if (nextLeague.minRating >= (getArenaLeagueByKey(arena.bestLeague)?.minRating || 0)) arena.bestLeague = nextLeague.key;
  arena.fights = [...(arena.fights || []), result].slice(-20);
  saveUserArenaState(userId, arena);
  const freshUser = getUser(userId);
  updateUserFields(userId, {
    spores: toNumber(Number(freshUser.spores || 0) + reward),
    points: toNumber(Number(freshUser.points || 0) + reward),
    total_earned: toNumber(Number(freshUser.total_earned || 0) + reward),
  });
  addTransaction(userId, 'arena_fight', reward, { won, ratingDelta, entryType, league: league.key, opponent: enemy.name, rewardIsWithdrawable: false });
  addArenaFight({
    fight_id: `arena:${userId}:${result.id}`,
    attacker_user_id: Number(userId),
    defender_user_id: enemy.isBot ? null : Number(enemy.id),
    defender_is_bot: Boolean(enemy.isBot),
    attacker_rating_before: result.ratingBefore,
    attacker_rating_after: result.ratingAfter,
    defender_rating_before: defenderBefore,
    defender_rating_after: defenderAfter,
    league_key: league.key,
    won,
    reward,
    rating_delta: ratingDelta,
    entry_type: entryType,
    log: duel.log,
    created_at: result.createdAt,
  });
  addAnalyticsEvent(userId, 'arena_fight_finished', { won, reward, ratingDelta, league: league.key, entryType, opponentIsBot: Boolean(enemy.isBot), battleClass: arena.battleClass || 'vanguard' });
  return { result, arena: buildArenaSnapshot(userId), state: getProfile(userId) };
}

function serializeState(state) {
  const { user, upgradeLevels, derived, ownedCosmetics, ownedMutations, mutationInventory, mutationProgress } = state;
  const mutationCollection = buildMutationCollection(user, ownedMutations, mutationInventory, mutationProgress, derived);
  return {
    profile: {
      id: user.telegram_id,
      username: user.username || '',
      firstName: user.first_name,
      level: user.level,
      xp: user.xp,
      xpToNext: xpToNextLevel(user.level),
      spores: toNumber(user.spores),
      points: toNumber(user.points || 0),
      rewardSpores: toNumber(user.reward_spores),
      streak: user.streak,
      totalClicks: user.total_clicks,
      totalEarned: toNumber(user.total_earned),
      totalSpent: toNumber(user.total_spent),
      mushroomStage: derived.mushroomStage,
      talentPoints: buildTalentSnapshot(user).available,
      activeSkin: user.active_skin,
      activeHat: user.active_hat,
      activeAura: user.active_aura,
      activeBackground: user.active_background,
      activeTrail: user.active_trail,
      activeMutationHat: user.active_mutation_hat,
      activeMutationColor: user.active_mutation_color,
      activeMutationStem: user.active_mutation_stem,
      activeMutationScent: user.active_mutation_scent,
      activeMutationPremium: user.active_mutation_premium,
      dungeonKeys: Number(user.dungeon_keys || 0),
      petEggs: Number(user.pet_eggs || 0),
      petSporeJars: Number(user.pet_spore_jars || 0),
      activePetId: user.active_pet_id || null,
      dungeonRunsUsed: { meadow: Number(user.meadow_runs_used || 0), mycelium: Number(user.mycelium_runs_used || 0) },
    },
    stats: {
      clickPower: derived.clickPower,
      passivePerSec: derived.passivePerSec,
      incomeMultiplier: derived.globalMultiplier,
      xpMultiplier: derived.xpMultiplier,
      critChance: derived.critChance,
      critMultiplier: derived.critMultiplier,
      dailyMultiplier: derived.dailyMultiplier,
      upgradeDiscount: derived.upgradeDiscount,
      comboChance: derived.comboChance,
      comboMultiplier: derived.comboMultiplier,
      dungeonPower: derived.dungeonPower,
      armorReduction: derived.armorReduction,
      bossDamageBonus: derived.bossDamageBonus,
      skillPower: derived.skillPower,
      poisonBoost: derived.poisonBoost,
      healPower: derived.healPower,
      rogueAttack: derived.rogueAttack,
      rogueDefense: derived.rogueDefense,
      rogueCrit: derived.rogueCrit,
      rogueCombo: derived.rogueCombo,
      rogueBlock: derived.rogueBlock,
      maxHpBonus: derived.maxHpBonus,
      luckyChest: derived.luckyChest,
      autoClickBurst: derived.autoClickBurst,
    },
    upgrades: upgrades.map((upgrade) => {
      const level = upgradeLevels[upgrade.key] || 0;
      return { ...upgrade, level, nextCost: getUpgradeCostForUser(upgrade, level, derived) };
    }),
    starStore: starStore.map((item) => {
      const availabilityInfo = getStoreItemAvailability(user, item);
      return {
        ...item,
        available: availabilityInfo.available,
        availability: availabilityInfo.availability,
        availabilityReason: availabilityInfo.reason,
        owned: item.grant?.cosmetic ? ownedCosmetics.includes(item.grant.cosmetic) : false,
        equipped: item.grant?.cosmetic ? [user.active_skin, user.active_hat, user.active_aura, user.active_background, user.active_trail].includes(item.grant.cosmetic) : false,
      };
    }),
    cosmetics: cosmetics.map((item) => {
      const unlock = getCosmeticUnlockStatus(item, user, state.dungeonProgress);
      return {
        ...item,
        owned: ownedCosmetics.includes(item.key),
        equipped: [user.active_skin, user.active_hat, user.active_aura, user.active_background, user.active_trail].includes(item.key),
        unlockedByProgress: unlock.unlocked,
        unlockRequirements: unlock.requirements,
      };
    }),
    mutations: mutationCollection,
    artifacts: mutationCollection.list.filter((item) => item.slot === 'premium'),
    chests: buildChestSnapshot(state.chests),
    dungeons: buildDungeonSnapshot(state),
    talents: buildTalentSnapshot(user),
    articles: listArticles(),
    transactions: listTransactions(user.telegram_id, 24),
    economy: buildEconomySnapshot(state),
    weekly: buildWeeklySnapshot(user.telegram_id),
    battlePass: buildBattlePassSnapshot(user.telegram_id),
    referrals: buildReferralSnapshot(user.telegram_id),
    pets: buildPetsSnapshot(user.telegram_id),
    arena: buildArenaSnapshot(user.telegram_id),
    leaderboard: getLeaderboardSnapshot(user.telegram_id),
    retention: buildRetentionSnapshot(user.telegram_id, state),
    monetization: buildMonetizationSnapshot(user.telegram_id, state),
    onboarding: buildOnboardingSnapshot(state),
  };
}

function getProfile(userId) {
  return serializeState(applyPassive(userId));
}

function clickMushroom(userId) {
  const state = applyPassive(userId);
  const { user, derived } = state;
  const crit = Math.random() < derived.critChance;
  const combo = Math.random() < derived.comboChance;
  const gain = toNumber(derived.clickPower * (crit ? derived.critMultiplier : 1) * (combo ? derived.comboMultiplier : 1));
  let xp = user.xp + Math.max(1, Math.floor((crit ? 4 : 2) * derived.xpMultiplier + (combo ? 3 : 0)));
  let level = user.level;
  ({ xp, level } = applyLevelUps(level, xp));
  updateUserFields(userId, {
    spores: toNumber(user.spores + gain),
    reward_spores: toNumber(user.reward_spores + gain),
    points: toNumber((user.points || 0) + gain),
    total_earned: toNumber(user.total_earned + gain),
    total_clicks: user.total_clicks + (combo ? 2 : 1),
    xp,
    level,
    last_active_at: nowIso(),
  });
  addTransaction(userId, 'click', gain, { crit, combo });
  if ((user.total_clicks || 0) < 20) addAnalyticsEvent(userId, 'onboarding_step_seen', { step: 'click' });
  recordWeeklyProgress(userId, 'clicks', combo ? 2 : 1);
  maybeCompleteReferralMilestone(userId);
  return { gain, crit, combo, critMultiplier: derived.critMultiplier, comboMultiplier: derived.comboMultiplier, state: getProfile(userId) };
}

function claimDaily(userId) {
  const state = applyPassive(userId);
  const { user, derived } = state;
  const now = new Date();
  const lastDaily = user.last_daily_at ? new Date(user.last_daily_at) : null;
  if (lastDaily && sameDay(now, lastDaily)) throw new Error('Ежедневный бонус уже получен сегодня.');
  let streak = 1;
  if (lastDaily) {
    const diffDays = Math.floor((startOfDay(now) - startOfDay(lastDaily)) / (1000 * 60 * 60 * 24));
    streak = diffDays === 1 ? Math.min(14, user.streak + 1) : 1;
  }
  const amount = Math.round((12 + streak * 4 + user.level * 1.2) * derived.dailyMultiplier);
  updateUserFields(userId, {
    spores: toNumber(user.spores + amount),
    reward_spores: toNumber(user.reward_spores + amount),
    points: toNumber((user.points || 0) + amount),
    total_earned: toNumber(user.total_earned + amount),
    last_daily_at: nowIso(),
    streak,
  });
  addTransaction(userId, 'daily_claim', amount, { streak });
  addAnalyticsEvent(userId, 'daily_claimed', { streak, amount });
  maybeCompleteReferralMilestone(userId);
  return { amount, streak, state: getProfile(userId) };
}

function buyUpgrade(userId, upgradeKey) {
  const state = applyPassive(userId);
  const upgrade = upgrades.find((item) => item.key === upgradeKey);
  if (!upgrade) throw new Error('Улучшение не найдено.');
  const currentLevel = state.upgradeLevels[upgrade.key] || 0;
  const cost = getUpgradeCostForUser(upgrade, currentLevel, state.derived);
  if (state.user.spores < cost) throw new Error('Недостаточно спор.');
  updateUpgradeLevel(userId, upgrade.key, currentLevel + 1);
  updateUserFields(userId, { spores: toNumber(state.user.spores - cost), total_spent: toNumber(state.user.total_spent + cost) });
  addTransaction(userId, 'upgrade_buy', -cost, { upgradeKey, level: currentLevel + 1 });
  recordWeeklyProgress(userId, 'upgrades', 1);
  return { cost, upgrade, state: getProfile(userId) };
}

function spinWheel(userId) {
  const state = applyPassive(userId);
  const tickets = Number(state.user.wheel_tickets || 0);
  if (tickets <= 0) throw new Error(`Нужен билет рулетки. 1 билет продаётся за ${WHEEL_STARS_COST} ⭐ в магазине.`);
  const segments = wheelSegments.map((segment) => ({ ...segment, weight: segment.jackpot ? segment.weight * state.derived.jackpotWeightMultiplier : segment.weight }));
  const segment = weightedRandom(segments);
  const reward = Math.round(Number(segment.value || 0));
  updateUserFields(userId, {
    astrals: toNumber((state.user.astrals || 0) + reward),
    wheel_tickets: tickets - 1,
  });
  addTransaction(userId, 'wheel_spin', reward, { segment: segment.label, spinType: 'ticket', currency: 'astrals', expectedValue: 4.5, expectedOver100Uses: 450 });
  recordWeeklyProgress(userId, 'wheelSpins', 1);
  recordWeeklyProgress(userId, 'astralsWon', reward);
  return { segment, reward, state: getProfile(userId) };
}

function buyCosmeticWithSpores(userId, itemKey) {
  const state = applyPassive(userId);
  const item = cosmetics.find((entry) => entry.key === itemKey && entry.currency === 'spores');
  if (!item) throw new Error('Предмет не найден или продаётся не за споры.');
  if (userOwnsCosmetic(userId, item.key)) throw new Error('Этот предмет уже куплен.');
  const unlock = getCosmeticUnlockStatus(item, state.user, state.dungeonProgress);
  if (!unlock.unlocked) throw new Error(`Сначала открой: ${unlock.requirements.filter((entry) => !entry.ok).map((entry) => entry.text).join(', ')}.`);
  if (state.user.spores < item.price) throw new Error('Недостаточно спор.');
  addUserCosmetic(userId, item.key, item.category);
  updateUserFields(userId, { spores: toNumber(state.user.spores - item.price), total_spent: toNumber(state.user.total_spent + item.price), [`active_${item.category}`]: item.key });
  addTransaction(userId, 'cosmetic_buy', -item.price, { itemKey: item.key });
  return { item, state: getProfile(userId) };
}

function equipCosmetic(userId, itemKey) {
  applyPassive(userId);
  const item = cosmetics.find((entry) => entry.key === itemKey);
  if (!item) throw new Error('Предмет не найден.');
  if (!userOwnsCosmetic(userId, item.key)) throw new Error('Этот предмет ещё не куплен.');
  updateUserFields(userId, { [`active_${item.category}`]: item.key });
  addTransaction(userId, 'cosmetic_equip', 0, { itemKey: item.key });
  return { item, state: getProfile(userId) };
}

function requestWithdraw(userId, amount) {
  const state = applyPassive(userId);
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) throw new Error('Укажите корректную сумму вывода.');
  if (numericAmount < WITHDRAW_MIN) throw new Error(`Минимальная сумма вывода — ${WITHDRAW_MIN}.`);
  if (state.user.reward_spores < numericAmount) throw new Error('Недостаточно выводимого баланса.');
  updateUserFields(userId, { reward_spores: toNumber(state.user.reward_spores - numericAmount) });
  const request = createWithdrawRequest(userId, numericAmount);
  addTransaction(userId, 'withdraw_request', -numericAmount, { requestId: request.id });
  return { request, state: getProfile(userId) };
}

const FIRST_PURCHASE_BONUS = { spores: 180, dungeonKeys: 1, petEggs: 1 };
const COMEBACK_FREE_REWARD = { spores: 160, dungeonKeys: 1 };
const STICKY_QUEST_TAB_BY_ACTION = {
  clicks: 'farm',
  upgrades: 'farm',
  mutationLevels: 'mutations',
  talentSpent: 'talents',
  meadowClears: 'dungeons',
  myceliumClears: 'dungeons',
  chestsOpened: 'chests',
  eliteChestsOpened: 'chests',
};

function getStoreItemAvailability(user, item) {
  const availability = item?.availability || 'always';
  const result = { available: true, reason: '', availability };
  if (availability === 'first_purchase' && user?.first_stars_purchase_at) return { ...result, available: false, reason: 'Доступно только до первой оплаты.' };
  if (availability === 'comeback') {
    const pendingAt = user?.comeback_offer_pending_at ? new Date(user.comeback_offer_pending_at).getTime() : 0;
    const claimedAt = user?.last_comeback_claim_at ? new Date(user.last_comeback_claim_at).getTime() : 0;
    if (!pendingAt || claimedAt >= pendingAt) return { ...result, available: false, reason: 'Появляется после паузы 24+ часов.' };
  }
  return result;
}

function buildStickyQuests(userId) {
  const weekly = buildWeeklySnapshot(userId);
  const tasks = (weekly.tasks || [])
    .filter((task) => !task.claimed)
    .map((task) => ({
      key: task.key,
      title: task.title,
      description: task.description,
      progress: Number(task.progress || 0),
      target: Number(task.target || 1),
      pct: Math.min(100, Math.round((Number(task.progress || 0) / Math.max(1, Number(task.target || 1))) * 100)),
      rewardText: task.rewardText,
      actionTab: STICKY_QUEST_TAB_BY_ACTION[task.action] || 'tasks',
      claimable: Boolean(task.canClaim),
    }))
    .sort((a, b) => {
      if (b.claimable !== a.claimable) return Number(b.claimable) - Number(a.claimable);
      return b.pct - a.pct;
    })
    .slice(0, 3);
  return tasks;
}

function buildRetentionSnapshot(userId, state) {
  const { user, derived } = state;
  const now = new Date();
  const lastDaily = user.last_daily_at ? new Date(user.last_daily_at) : null;
  const dailyReady = !(lastDaily && sameDay(now, lastDaily));
  const nextReward = Math.round((12 + Math.min(14, Number(user.streak || 0) + (dailyReady ? 1 : 0)) * 4 + Number(user.level || 1) * 1.2) * Number(derived.dailyMultiplier || 1));
  const comebackPendingAt = user.comeback_offer_pending_at ? new Date(user.comeback_offer_pending_at).getTime() : 0;
  const comebackClaimedAt = user.last_comeback_claim_at ? new Date(user.last_comeback_claim_at).getTime() : 0;
  const showComeback = Boolean(comebackPendingAt && comebackClaimedAt < comebackPendingAt);
  return {
    streak: {
      current: Number(user.streak || 0),
      dailyReady,
      nextReward,
      ring: Array.from({ length: 7 }, (_v, idx) => ({ day: idx + 1, active: idx < Math.min(7, Number(user.streak || 0)) })),
    },
    comeback: {
      show: showComeback,
      gapHours: Number(user.last_session_gap_hours || 0),
      freeRewardText: rewardSummaryText(COMEBACK_FREE_REWARD),
      premiumSku: 'comeback_relaunch_pack',
      premiumTitle: 'Пак возвращения',
      premiumHint: 'Мягкий буст после паузы: ключи, сундук, яйцо и AFK-ускорение.',
    },
    stickyQuests: buildStickyQuests(userId),
  };
}

function buildMonetizationSnapshot(userId, state) {
  const { user } = state;
  const firstPurchaseBonusAvailable = !user.first_stars_purchase_at;
  const spotlight = starStore
    .map((item) => ({ ...item, availabilityInfo: getStoreItemAvailability(user, item) }))
    .filter((item) => item.availabilityInfo.available)
    .sort((a, b) => Number(Boolean(b.availability === 'first_purchase')) - Number(Boolean(a.availability === 'first_purchase')) || Number(a.starsAmount || 0) - Number(b.starsAmount || 0))
    .slice(0, 3)
    .map((item) => ({ sku: item.sku, title: item.title, badge: item.badge, starsAmount: item.starsAmount, valueLabel: item.valueLabel || '', description: item.description }));
  return {
    firstPurchaseBonusAvailable,
    firstPurchaseBonusText: rewardSummaryText(FIRST_PURCHASE_BONUS),
    featuredSku: firstPurchaseBonusAvailable ? 'starter_founder_pack' : 'streak_keeper_pack',
    spotlight,
  };
}

function buildOnboardingSnapshot(state) {
  const user = state.user;
  const shouldShow = !user.onboarding_completed_at && Number(user.total_clicks || 0) < 12;
  return {
    shouldShow,
    title: 'Mushroom Forge Premium',
    subtitle: 'Фарм, коллекция и PvE/PvP внутри Telegram Mini App.',
    ctaSku: 'starter_founder_pack',
    perks: [
      'Кликай и усиливай гриб через прокачку и таланты.',
      'Собирай питомцев, мутации и сундуки для сильных билдов.',
      'Premium-пак даёт мягкий старт без жёсткого pay-to-win.',
    ],
  };
}

function claimComebackOffer(userId) {
  const state = applyPassive(userId);
  const user = state.user;
  const pendingAt = user.comeback_offer_pending_at ? new Date(user.comeback_offer_pending_at).getTime() : 0;
  const claimedAt = user.last_comeback_claim_at ? new Date(user.last_comeback_claim_at).getTime() : 0;
  if (!pendingAt || claimedAt >= pendingAt) throw new Error('Сейчас бонус возвращения недоступен.');
  grantBundle(userId, COMEBACK_FREE_REWARD, 'comeback_reward', { source: 'retention', rewardText: rewardSummaryText(COMEBACK_FREE_REWARD) });
  updateUserFields(userId, { last_comeback_claim_at: nowIso() });
  addAnalyticsEvent(userId, 'comeback_offer_claimed', { reward: COMEBACK_FREE_REWARD, gapHours: Number(user.last_session_gap_hours || 0) });
  return { reward: COMEBACK_FREE_REWARD, state: getProfile(userId) };
}

function completeOnboarding(userId) {
  const user = applyPassive(userId).user;
  if (!user.onboarding_completed_at) {
    updateUserFields(userId, { onboarding_completed_at: nowIso() });
    addAnalyticsEvent(userId, 'onboarding_completed', { totalClicks: Number(user.total_clicks || 0) });
  }
  return { ok: true, state: getProfile(userId) };
}

function createInvoiceForSku(userId, sku) {
  applyPassive(userId);
  const item = starStore.find((entry) => entry.sku === sku);
  if (!item) throw new Error('Товар не найден.');
  const user = getUser(userId);
  const availabilityInfo = getStoreItemAvailability(user, item);
  if (!availabilityInfo.available) throw new Error(availabilityInfo.reason || 'Этот оффер сейчас недоступен.');
  if (item.grant?.talentPoints) {
    const currentPaid = Number(user.bonus_talent_points || 0);
    const paidCap = getPaidTalentPointCap(user.level || 1);
    if (currentPaid >= paidCap) throw new Error(`Лимит покупных очков талантов для твоего уровня уже достигнут (${paidCap}). Повышай уровень, чтобы открыть следующий лимит.`);
  }
  const recent = recentPendingPurchase(userId, sku);
  if (recent) return { item, payload: recent.payload, reused: true };
  const payload = `${sku}:${userId}:${Date.now()}:${Math.random().toString(36).slice(2, 10)}`;
  createPurchase(userId, sku, payload, item.kind, item.starsAmount, { grant: item.grant, createdFrom: 'miniapp' });
  return { item, payload, reused: false };
}

function applyStoreGrant(userId, item, meta = {}) {
  const state = applyPassive(userId);
  const patch = {};
  const firstPurchase = !state.user.first_stars_purchase_at;
  if (item.grant.spores) patch.spores = toNumber(state.user.spores + item.grant.spores);
  if (item.grant.clickBoostHours) patch.active_boost_click_until = new Date(Date.now() + item.grant.clickBoostHours * 3600 * 1000).toISOString();
  if (item.grant.passiveBoostHours) patch.active_boost_passive_until = new Date(Date.now() + item.grant.passiveBoostHours * 3600 * 1000).toISOString();
  if (item.grant.dungeonKeys) patch.dungeon_keys = Number(state.user.dungeon_keys || 0) + Number(item.grant.dungeonKeys);
  if (item.grant.petEggs) patch.pet_eggs = Number(state.user.pet_eggs || 0) + Number(item.grant.petEggs);
  if (item.grant.battlePassPremium) patch.battle_pass_premium = true;
  if (item.grant.chest) addChest(userId, item.grant.chest, 1);
  if (item.grant.cosmetic) {
    const cosmetic = cosmetics.find((entry) => entry.key === item.grant.cosmetic);
    if (cosmetic) {
      addUserCosmetic(userId, cosmetic.key, cosmetic.category);
      patch[`active_${cosmetic.category}`] = cosmetic.key;
    }
  }
  if (item.grant.talentPoints) {
    const currentPaid = Number(state.user.bonus_talent_points || 0);
    const paidCap = getPaidTalentPointCap(state.user.level || 1);
    const grant = Math.max(0, Math.min(Number(item.grant.talentPoints || 0), paidCap - currentPaid));
    if (grant > 0) patch.bonus_talent_points = currentPaid + grant;
  }
  if (firstPurchase) {
    if (FIRST_PURCHASE_BONUS.spores) patch.spores = toNumber(Number(patch.spores ?? state.user.spores) + Number(FIRST_PURCHASE_BONUS.spores));
    if (FIRST_PURCHASE_BONUS.dungeonKeys) patch.dungeon_keys = Number((patch.dungeon_keys ?? state.user.dungeon_keys ?? 0)) + Number(FIRST_PURCHASE_BONUS.dungeonKeys);
    if (FIRST_PURCHASE_BONUS.petEggs) patch.pet_eggs = Number((patch.pet_eggs ?? state.user.pet_eggs ?? 0)) + Number(FIRST_PURCHASE_BONUS.petEggs);
    patch.first_stars_purchase_at = nowIso();
  }
  patch.last_offer_purchase_at = nowIso();
  updateUserFields(userId, patch);
  addTransaction(userId, meta.txType || 'stars_purchase', 0, { sku: item.sku, starsAmount: item.starsAmount, grant: item.grant, firstPurchaseBonus: firstPurchase ? FIRST_PURCHASE_BONUS : null, ...meta });
  if (firstPurchase) addAnalyticsEvent(userId, 'stars_first_purchase_bonus', { sku: item.sku, bonus: FIRST_PURCHASE_BONUS });
  return { item, state: getProfile(userId) };
}

function parsePurchasePayload(payload) {
  const raw = String(payload || '').trim();
  const parts = raw.split(':');
  if (parts.length < 4) return null;
  const [sku, userIdRaw, issuedAtRaw] = parts;
  const userId = Number(userIdRaw);
  const issuedAt = Number(issuedAtRaw);
  if (!sku || !Number.isFinite(userId) || !Number.isFinite(issuedAt)) return null;
  return { sku, userId, issuedAt, raw };
}

function ensurePurchaseRecordFromPayment(payment, telegramUserId) {
  const parsed = parsePurchasePayload(payment?.invoice_payload || '');
  if (!parsed) throw new Error('Некорректный invoice payload.');
  if (Number(telegramUserId || 0) && Number(telegramUserId) !== parsed.userId) throw new Error('Платёж пришёл от другого пользователя, чем указан в payload.');
  let purchase = getPurchaseByPayload(parsed.raw);
  if (purchase) return purchase;
  const item = starStore.find((entry) => entry.sku === parsed.sku);
  if (!item) throw new Error('SKU не найден в магазине.');
  createPurchase(parsed.userId, item.sku, parsed.raw, item.kind, Number(payment?.total_amount || item.starsAmount || 0), {
    grant: item.grant,
    createdFrom: 'payment-recovery',
    recoveredFromSuccessfulPayment: true,
    currency: payment?.currency || 'XTR',
  });
  return getPurchaseByPayload(parsed.raw);
}

function grantPurchase(payload, options = {}) {
  const payment = options?.payment || null;
  let purchase = getPurchaseByPayload(payload);
  if (!purchase && payment) purchase = ensurePurchaseRecordFromPayment(payment, options.telegramUserId);
  if (!purchase) throw new Error('Покупка не найдена.');
  if (purchase.status === 'paid') return { alreadyApplied: true, purchase, state: getProfile(purchase.user_id) };
  const item = starStore.find((entry) => entry.sku === purchase.sku);
  if (!item) throw new Error('SKU не найден в магазине.');
  if (payment) {
    if (String(payment.currency || 'XTR') !== 'XTR') throw new Error('Некорректная валюта платежа.');
    if (Number(payment.total_amount || 0) !== Number(item.starsAmount || 0)) throw new Error('Некорректная сумма платежа.');
    if (Number(purchase.stars_amount || 0) !== Number(item.starsAmount || 0)) throw new Error('Сумма pending-покупки не совпадает с SKU.');
    if (Number(options.telegramUserId || 0) && Number(options.telegramUserId) !== Number(purchase.user_id)) throw new Error('Покупка принадлежит другому пользователю.');
  }
  const meta = {
    ...purchase.meta,
    appliedAt: nowIso(),
    telegramPaymentChargeId: payment?.telegram_payment_charge_id || purchase.meta?.telegramPaymentChargeId || null,
    providerPaymentChargeId: payment?.provider_payment_charge_id || purchase.meta?.providerPaymentChargeId || null,
    totalAmount: Number(payment?.total_amount || purchase.stars_amount || item.starsAmount || 0),
    currency: payment?.currency || purchase.meta?.currency || 'XTR',
  };
  const result = applyStoreGrant(purchase.user_id, item, { txType: 'stars_purchase', purchasePayload: payload, paymentChargeId: meta.telegramPaymentChargeId });
  updatePurchaseStatus(payload, 'paid', meta);
  addAnalyticsEvent(purchase.user_id, 'stars_purchase_paid', { sku: item.sku, starsAmount: item.starsAmount, kind: item.kind });
  if (item.grant?.battlePassPremium) addAnalyticsEvent(purchase.user_id, 'battle_pass_premium_unlocked', { sku: item.sku });
  return { alreadyApplied: false, purchase, item, state: result.state, meta };
}

function getAdminSelfPanel(userId) {
  return {
    state: getProfile(userId),
    store: starStore.map((item) => ({
      sku: item.sku,
      title: item.title,
      description: item.description,
      badge: item.badge,
      kind: item.kind,
      starsAmount: item.starsAmount,
    })),
  };
}

function adminClaimFreeSku(userId, sku) {
  const item = starStore.find((entry) => entry.sku === sku);
  if (!item) throw new Error('Товар не найден.');
  const result = applyStoreGrant(userId, item, { txType: 'admin_free_purchase', source: 'admin-panel' });
  addModerationLog(userId, 'admin_free_purchase', { userId: Number(userId), sku: item.sku, starsAmount: item.starsAmount });
  return { item, state: result.state };
}

function adminGrantSelfKeys(userId, amount) {
  const numeric = Math.max(1, Math.min(100, Number(amount || 1)));
  const user = applyPassive(userId).user;
  updateUserFields(userId, { dungeon_keys: Number(user.dungeon_keys || 0) + numeric });
  addTransaction(userId, 'admin_self_keys', 0, { amount: numeric, source: 'admin-panel' });
  addModerationLog(userId, 'admin_keys_granted', { userId: Number(userId), amount: numeric });
  return { amount: numeric, state: getProfile(userId) };
}

function equipMutation(userId, mutationKey) {
  applyPassive(userId);
  const mutation = mutations.find((item) => item.key === mutationKey);
  if (!mutation) throw new Error('Мутация не найдена.');
  if (!userOwnsMutation(userId, mutation.key)) throw new Error('Мутация ещё не получена.');
  const fieldBySlot = { hat: 'active_mutation_hat', color: 'active_mutation_color', stem: 'active_mutation_stem', scent: 'active_mutation_scent', premium: 'active_mutation_premium' };
  updateUserFields(userId, { [fieldBySlot[mutation.slot]]: mutation.key });
  addTransaction(userId, 'mutation_equip', 0, { mutationKey: mutation.key, slot: mutation.slot });
  return { mutation, state: getProfile(userId) };
}


function levelUpMutation(userId, mutationKey) {
  applyPassive(userId);
  const mutation = mutations.find((item) => item.key === mutationKey);
  if (!mutation) throw new Error('Мутация не найдена.');
  if (!userOwnsMutation(userId, mutation.key)) throw new Error('Сначала получи эту мутацию.');
  const state = getUserState(userId);
  const progress = state.mutationProgress[mutation.key] || getDefaultMutationProgress();
  const level = Number(progress.level || 1);
  const stars = Number(progress.stars || 0);
  const maxLevel = getMutationMaxLevel(stars);
  if (level >= maxLevel) throw new Error(`Сначала повысь звёздный ранг. Текущий предел уровня: ${maxLevel}.`);
  const cost = getMutationLevelCost(mutation, level, stars);
  if (state.user.spores < cost) throw new Error('Недостаточно спор для прокачки мутации.');
  updateUserFields(userId, { spores: toNumber(state.user.spores - cost), total_spent: toNumber(state.user.total_spent + cost) });
  const next = updateUserMutationProgress(userId, mutation.key, { level: level + 1 });
  addTransaction(userId, 'mutation_level', -cost, { mutationKey: mutation.key, level: next.level, stars: next.stars });
  recordWeeklyProgress(userId, 'mutationLevels', 1);
  return { mutation, progress: next, cost, state: getProfile(userId) };
}

function starUpMutation(userId, mutationKey) {
  applyPassive(userId);
  const mutation = mutations.find((item) => item.key === mutationKey);
  if (!mutation) throw new Error('Мутация не найдена.');
  if (!userOwnsMutation(userId, mutation.key)) throw new Error('Сначала получи эту мутацию.');
  const state = getUserState(userId);
  const progress = state.mutationProgress[mutation.key] || getDefaultMutationProgress();
  const stars = Number(progress.stars || 0);
  if (stars >= MUTATION_STAR_CAP) throw new Error('У мутации уже максимальный звёздный ранг.');
  const cost = getMutationStarCost(mutation, stars);
  const availableDuplicates = Math.max(0, Number(state.mutationInventory[mutation.key] || 0) - 1);
  if (availableDuplicates < cost.copies) throw new Error(`Нужно ${cost.copies} дубликат(ов) этой мутации.`);
  if (state.user.spores < cost.spores) throw new Error('Недостаточно спор для повышения звёздного ранга.');
  consumeMutationCopies(userId, [{ mutationKey: mutation.key, count: cost.copies }]);
  updateUserFields(userId, { spores: toNumber(state.user.spores - cost.spores), total_spent: toNumber(state.user.total_spent + cost.spores) });
  const next = updateUserMutationProgress(userId, mutation.key, { stars: stars + 1 });
  addTransaction(userId, 'mutation_star', -cost.spores, { mutationKey: mutation.key, stars: next.stars, copiesSpent: cost.copies });
  recordWeeklyProgress(userId, 'mutationStars', 1);
  return { mutation, progress: next, cost, state: getProfile(userId) };
}

function craftMutation(userId, rarity) {
  applyPassive(userId);
  const rarityIndex = rarityOrder.indexOf(rarity);
  if (rarityIndex < 0 || rarityIndex >= rarityOrder.length - 1) throw new Error('Эту редкость нельзя улучшить крафтом.');
  const nextRarity = rarityOrder[rarityIndex + 1];
  const owned = listUserMutations(userId);
  const pool = owned
    .map((entry) => {
      const mutation = mutations.find((item) => item.key === entry.mutation_key);
      return mutation ? { mutation, count: entry.count, duplicates: Math.max(0, entry.count - 1) } : null;
    })
    .filter(Boolean)
    .filter((entry) => entry.mutation.rarity === rarity && entry.duplicates > 0)
    .sort((a, b) => b.duplicates - a.duplicates);

  const totalDuplicates = pool.reduce((sum, entry) => sum + entry.duplicates, 0);
  if (totalDuplicates < 10) throw new Error(`Нужно 10 дубликатов редкости ${RARITY_LABELS[rarity].toLowerCase()}.`);

  let need = 10;
  const consumePlan = [];
  for (const entry of pool) {
    if (need <= 0) break;
    const take = Math.min(need, entry.duplicates);
    consumePlan.push({ mutationKey: entry.mutation.key, count: take });
    need -= take;
  }
  consumeMutationCopies(userId, consumePlan);

  const rewardPool = mutations.filter((item) => item.slot !== 'premium' && item.rarity === nextRarity);
  const notOwned = rewardPool.filter((item) => !userOwnsMutation(userId, item.key));
  const reward = weightedRandom((notOwned.length ? notOwned : rewardPool).map((item) => ({ item, weight: item.source === 'chest' ? 0.9 : 1.1 }))).item;
  addUserMutation(userId, reward.key, reward.slot, 'craft');
  addTransaction(userId, 'mutation_craft', 0, { fromRarity: rarity, toRarity: nextRarity, reward: reward.key });
  return { reward, state: getProfile(userId) };
}



function buildBattlePassSnapshot(userId) {
  const user = getUser(userId);
  const weekly = normalizeWeeklyState(userId);
  const points = weeklyTaskPoints(weekly);
  const finalArtifact = mutations.find((item) => item.key === battlePass.finalArtifact);
  return {
    ...battlePass,
    points,
    progress: Math.min(1, points / Math.max(1, Number(battlePass.finalPoints || 95))),
    premiumUnlocked: Boolean(user.battle_pass_premium),
    freeClaimed: Boolean(user.battle_pass_free_claimed),
    premiumClaimed: Boolean(user.battle_pass_premium_claimed),
    canClaimFree: points >= Number(battlePass.finalPoints || 95) && !user.battle_pass_free_claimed,
    canClaimPremium: Boolean(user.battle_pass_premium) && points >= Number(battlePass.finalPoints || 95) && !user.battle_pass_premium_claimed,
    finalArtifact: finalArtifact ? { key: finalArtifact.key, name: finalArtifact.name, rarity: finalArtifact.rarity, icon: finalArtifact.icon, description: finalArtifact.description, bonusSummary: describeBonuses(finalArtifact) } : null,
    freeRewardText: rewardSummaryText(battlePass.freeFinalReward || {}),
    premiumRewardText: rewardSummaryText(battlePass.premiumFinalReward || {}),
  };
}

function claimBattlePassFinal(userId, track = 'free') {
  applyPassive(userId);
  const pass = buildBattlePassSnapshot(userId);
  const user = getUser(userId);
  if (track === 'premium') {
    if (!pass.premiumUnlocked) throw new Error('Premium Battle Pass ещё не открыт.');
    if (!pass.canClaimPremium) throw new Error('Финальная premium-награда ещё недоступна или уже получена.');
    grantBundle(userId, battlePass.premiumFinalReward || {}, 'battle_pass_claim', { track: 'premium', passKey: battlePass.key });
    updateUserFields(userId, { battle_pass_premium_claimed: true });
  } else {
    if (!pass.canClaimFree) throw new Error('Финальная free-награда ещё недоступна или уже получена.');
    grantBundle(userId, battlePass.freeFinalReward || {}, 'battle_pass_claim', { track: 'free', passKey: battlePass.key });
    updateUserFields(userId, { battle_pass_free_claimed: true });
  }
  addAnalyticsEvent(userId, 'battle_pass_final_claimed', { track, passKey: battlePass.key });
  return { battlePass: buildBattlePassSnapshot(userId), state: getProfile(userId) };
}

function claimWeeklyTask(userId, taskKey) {
  applyPassive(userId);
  const task = weeklyTasks.tasks.find((item) => item.key === taskKey);
  if (!task) throw new Error('Недельная задача не найдена.');
  const weekly = normalizeWeeklyState(userId);
  const progress = Number(weekly.progress?.[task.key] || 0);
  if (weekly.taskClaims?.[task.key]) throw new Error('Награда за эту задачу уже забрана.');
  if (progress < Number(task.target || 0)) throw new Error('Задача ещё не выполнена.');
  const next = {
    ...weekly,
    taskClaims: { ...(weekly.taskClaims || {}), [task.key]: true },
  };
  setUserWeeklyProgress(userId, next);
  grantBundle(userId, task.reward, 'weekly_claim', { scope: 'task', taskKey: task.key, difficulty: task.difficulty, taskPoints: task.taskPoints });
  return { task: { ...task, rewardText: rewardSummaryText(task.reward) }, state: getProfile(userId) };
}

function claimWeeklyMilestone(userId, milestoneKey) {
  applyPassive(userId);
  const milestone = weeklyTasks.milestones.find((item) => item.key === milestoneKey);
  if (!milestone) throw new Error('Недельная веха не найдена.');
  const weekly = normalizeWeeklyState(userId);
  const points = weeklyTaskPoints(weekly);
  if (weekly.milestoneClaims?.[milestone.key]) throw new Error('Награда за эту веху уже забрана.');
  if (points < Number(milestone.points || 0)) throw new Error('Сначала накопи больше очков недели.');
  const next = {
    ...weekly,
    milestoneClaims: { ...(weekly.milestoneClaims || {}), [milestone.key]: true },
  };
  setUserWeeklyProgress(userId, next);
  grantBundle(userId, milestone.reward, 'weekly_claim', { scope: 'milestone', milestoneKey: milestone.key, points: milestone.points });
  return { milestone: { ...milestone, rewardText: rewardSummaryText(milestone.reward) }, state: getProfile(userId) };
}


function claimPetFreeEggs(userId) {
  applyPassive(userId);
  const user = getUser(userId);
  const weekKey = currentWeekKey();
  if (user.last_pet_free_claim_week === weekKey) throw new Error('Бесплатные яйца уже получены на этой неделе.');
  updateUserFields(userId, {
    pet_eggs: Number(user.pet_eggs || 0) + PET_FREE_EGGS_WEEKLY,
    last_pet_free_claim_week: weekKey,
  });
  addTransaction(userId, 'pet_free_eggs', 0, { eggs: PET_FREE_EGGS_WEEKLY, weekKey });
  return { eggsGranted: PET_FREE_EGGS_WEEKLY, pets: buildPetsSnapshot(userId), state: getProfile(userId) };
}

function hatchPetEgg(userId) {
  applyPassive(userId);
  const user = getUser(userId);
  if (Number(user.pet_eggs || 0) <= 0) throw new Error('У тебя нет яиц питомца.');
  const rarity = rollPetRarity();
  const pool = pets.filter((item) => item.rarity === rarity);
  const petBase = pool[Math.floor(Math.random() * pool.length)];
  const owned = getUserPets(userId);
  const created = createPetInstance(petBase.key, 'egg');
  owned.push(created);
  const patch = { pet_eggs: Number(user.pet_eggs || 0) - 1 };
  if (!user.active_pet_id) patch.active_pet_id = created.id;
  updateUserFields(userId, patch);
  saveUserPets(userId, owned);
  addTransaction(userId, 'pet_hatch', 0, { petKey: petBase.key, rarity, affixes: created.affixes });
  return { pet: serializePetInstance(created, patch.active_pet_id || user.active_pet_id), pets: buildPetsSnapshot(userId), state: getProfile(userId) };
}

function equipPet(userId, petId) {
  applyPassive(userId);
  const pet = getUserPets(userId).find((item) => item.id === petId);
  if (!pet) throw new Error('Питомец не найден.');
  updateUserFields(userId, { active_pet_id: petId });
  addTransaction(userId, 'pet_equip', 0, { petId, petKey: pet.petKey });
  return { pet: serializePetInstance(pet, petId), pets: buildPetsSnapshot(userId), state: getProfile(userId) };
}

function levelPet(userId, petId) {
  applyPassive(userId);
  const user = getUser(userId);
  const owned = getUserPets(userId);
  const pet = owned.find((item) => item.id === petId);
  if (!pet) throw new Error('Питомец не найден.');
  const currentLevel = Number(pet.level || 1);
  if (currentLevel >= PET_LEVEL_CAP) throw new Error('Питомец уже достиг максимального уровня.');
  const base = petBaseMap().get(pet.petKey);
  const cost = petLevelCost(currentLevel, base?.rarity || 'common');
  if (Number(user.pet_spore_jars || 0) < cost) throw new Error('Недостаточно банок спор.');
  pet.level = currentLevel + 1;
  saveUserPets(userId, owned);
  updateUserFields(userId, { pet_spore_jars: Number(user.pet_spore_jars || 0) - cost });
  addTransaction(userId, 'pet_level_up', 0, { petId, petKey: pet.petKey, level: pet.level, cost });
  return { pet: serializePetInstance(pet, getUser(userId).active_pet_id), cost, pets: buildPetsSnapshot(userId), state: getProfile(userId) };
}

function breedPets(userId, petAId, petBId) {
  applyPassive(userId);
  if (!petAId || !petBId || petAId === petBId) throw new Error('Выбери двух разных питомцев.');
  const owned = getUserPets(userId);
  const petA = owned.find((item) => item.id === petAId);
  const petB = owned.find((item) => item.id === petBId);
  if (!petA || !petB) throw new Error('Один из питомцев не найден.');
  const baseA = petBaseMap().get(petA.petKey);
  const baseB = petBaseMap().get(petB.petKey);
  const rarityOrderPet = ['common', 'rare', 'ultra'];
  const roll = Math.random();
  let childBase = null;
  if (roll < 0.36) childBase = baseA;
  else if (roll < 0.72) childBase = baseB;
  else if (roll < 0.92) {
    const baseRarity = Math.random() < 0.5 ? baseA.rarity : baseB.rarity;
    const pool = pets.filter((item) => item.rarity === baseRarity);
    childBase = pool[Math.floor(Math.random() * pool.length)] || baseA;
  } else {
    const best = Math.max(rarityOrderPet.indexOf(baseA.rarity), rarityOrderPet.indexOf(baseB.rarity));
    const pool = pets.filter((item) => rarityOrderPet.indexOf(item.rarity) >= Math.min(2, best + 1));
    childBase = pool[Math.floor(Math.random() * pool.length)] || baseA;
  }
  const created = createPetInstance(childBase.key, 'breed', [...(petA.affixes || []), ...(petB.affixes || [])]);
  owned.push(created);
  saveUserPets(userId, owned);
  addTransaction(userId, 'pet_breed', 0, { petA: petA.petKey, petB: petB.petKey, child: childBase.key, affixes: created.affixes });
  return { pet: serializePetInstance(created, getUser(userId).active_pet_id), pets: buildPetsSnapshot(userId), state: getProfile(userId) };
}

function selectByRarity(pool, weights) {
  const filtered = pool.map((item) => ({ item, weight: weights[item.rarity] || 0 })).filter((entry) => entry.weight > 0);
  return filtered.length ? weightedRandom(filtered).item : null;
}

function meadowRarityWeights(tier) {
  return {
    common: Math.max(10, 78 - tier * 5.2),
    rare: 22 + tier * 3.2,
    epic: Math.max(1.8, 1 + tier * 1.8),
    legendary: Math.max(0.35, (tier - 2) * 0.85),
    mythic: tier >= 10 ? Math.max(0.25, (tier - 9) * 0.55) : 0,
  };
}

function chestRarityWeights(chestKey, luckBonus = 0) {
  const chest = chestDefinitions.find((item) => item.key === chestKey);
  const weights = { ...(chest?.weights || chestDefinitions[0].weights) };
  if (luckBonus > 0) {
    const shift = 1 + luckBonus;
    weights.epic *= shift;
    weights.legendary *= 1 + luckBonus * 1.25;
    weights.mythic *= 1 + luckBonus * 1.5;
    weights.common *= Math.max(0.65, 1 - luckBonus * 0.6);
  }
  return weights;
}

function openChest(userId, chestKey) {
  const state = applyPassive(userId);
  const chest = chestDefinitions.find((item) => item.key === chestKey);
  if (!chest) throw new Error('Сундук не найден.');
  if (Number(state.chests[chestKey] || 0) <= 0) throw new Error('У тебя нет такого сундука.');

  removeChest(userId, chestKey, 1);
  const poolSource = chest.family === 'astral' ? 'astral-chest' : 'chest';
  const pool = mutations.filter((item) => item.slot !== 'premium' && item.source === poolSource);
  const pityFloor = getPityMinimumRarity(state.pity, chest.family === 'astral' ? 'astral' : 'chest');
  const weights = clampRarityFloor(chestRarityWeights(chestKey, state.derived.luckyChest), pityFloor);
  const rarityReward = selectByRarity(pool, weights);
  if (!rarityReward) throw new Error('Не удалось определить награду из сундука.');
  const sameRarityPool = pool.filter((item) => item.rarity === rarityReward.rarity);
  const notOwned = sameRarityPool.filter((item) => !userOwnsMutation(userId, item.key));
  const reward = weightedRandom((notOwned.length ? notOwned : sameRarityPool).map((item) => ({ item, weight: 1 }))).item;
  const isNew = addUserMutation(userId, reward.key, reward.slot, 'chest');
  const pityState = updatePityAfterDrop(userId, chest.family === 'astral' ? 'astral' : 'chest', reward.rarity);
  addTransaction(userId, 'chest_open', 0, { chestKey, family: chest.family, reward: reward.key, rarity: reward.rarity, isNew, pity: pityState });
  recordWeeklyProgress(userId, 'chestsOpened', 1);
  return { chest, reward, isNew, pity: pityState, state: getProfile(userId) };
}

function randomSymbol() {
  return DUNGEON_SYMBOLS[Math.floor(Math.random() * DUNGEON_SYMBOLS.length)];
}

function generateBoard() {
  const board = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    const rowCells = [];
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      let symbol = randomSymbol();
      let guard = 0;
      while (((col >= 2 && rowCells[col - 1] === symbol && rowCells[col - 2] === symbol) || (row >= 2 && board[row - 1][col] === symbol && board[row - 2][col] === symbol)) && guard < 12) {
        symbol = randomSymbol();
        guard += 1;
      }
      rowCells.push(symbol);
    }
    board.push(rowCells);
  }
  return ensurePlayableBoard(board).board;
}

function boardHasAvailableMove(board) {
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const from = { row, col };
      for (const delta of [{ row: 1, col: 0 }, { row: 0, col: 1 }]) {
        const to = { row: row + delta.row, col: col + delta.col };
        if (to.row >= BOARD_SIZE || to.col >= BOARD_SIZE) continue;
        if (findMatches(swapCells(board, from, to)).length) return true;
      }
    }
  }
  return false;
}

function shuffleBoard(board) {
  const flat = board.flat();
  for (let i = flat.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [flat[i], flat[j]] = [flat[j], flat[i]];
  }
  const next = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) next.push(flat.slice(row * BOARD_SIZE, (row + 1) * BOARD_SIZE));
  return next;
}

function ensurePlayableBoard(board) {
  let next = cloneBoard(board);
  let shuffled = false;
  let guard = 0;
  while ((findMatches(next).length || !boardHasAvailableMove(next)) && guard < 60) {
    next = shuffleBoard(next);
    shuffled = true;
    guard += 1;
  }
  if (!boardHasAvailableMove(next)) return { board: generateBoard(), shuffled: true };
  return { board: next, shuffled };
}

function cloneBoard(board) { return board.map((row) => [...row]); }
function isAdjacent(a, b) { return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1; }
function swapCells(board, a, b) {
  const next = cloneBoard(board);
  const temp = next[a.row][a.col];
  next[a.row][a.col] = next[b.row][b.col];
  next[b.row][b.col] = temp;
  return next;
}

function findMatches(board) {
  const matches = new Set();
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    let streak = 1;
    for (let col = 1; col <= BOARD_SIZE; col += 1) {
      const current = col < BOARD_SIZE ? board[row][col] : null;
      const prev = board[row][col - 1];
      if (current === prev) streak += 1;
      else {
        if (streak >= 3) for (let i = 0; i < streak; i += 1) matches.add(`${row}:${col - 1 - i}`);
        streak = 1;
      }
    }
  }
  for (let col = 0; col < BOARD_SIZE; col += 1) {
    let streak = 1;
    for (let row = 1; row <= BOARD_SIZE; row += 1) {
      const current = row < BOARD_SIZE ? board[row][col] : null;
      const prev = board[row - 1][col];
      if (current === prev) streak += 1;
      else {
        if (streak >= 3) for (let i = 0; i < streak; i += 1) matches.add(`${row - 1 - i}:${col}`);
        streak = 1;
      }
    }
  }
  return [...matches].map((value) => {
    const [row, col] = value.split(':').map(Number);
    return { row, col, symbol: board[row][col] };
  });
}

function collapseBoard(board, matches) {
  const next = cloneBoard(board);
  for (const match of matches) next[match.row][match.col] = null;
  for (let col = 0; col < BOARD_SIZE; col += 1) {
    const compact = [];
    for (let row = BOARD_SIZE - 1; row >= 0; row -= 1) if (next[row][col]) compact.push(next[row][col]);
    for (let row = BOARD_SIZE - 1; row >= 0; row -= 1) next[row][col] = compact[BOARD_SIZE - 1 - row] || randomSymbol();
  }
  return ensurePlayableBoard(next);
}

function getPlayerDungeonStats(user, derived) {
  const maxHp = Math.round((55 + user.level * 4 + derived.dungeonPower * 10) * (1 + derived.maxHpBonus));
  return { hp: maxHp, maxHp, mana: 0, shield: 0 };
}

function getBossStats(tier, dungeonKey) {
  const dungeon = dungeons.find((item) => item.key === dungeonKey) || dungeons[0];
  const name = dungeon.bossPool[(tier - 1) % dungeon.bossPool.length];
  return { name, hp: Math.round(55 + tier * 18), maxHp: Math.round(55 + tier * 18), attack: Math.round(9 + tier * 2.5), poison: 0 };
}

function consumeDungeonEntry(userId, user, dungeonKey) {
  if (dungeonKey === 'animal-glade') return 'free';
  const field = dungeonKey === 'mycelium' ? 'mycelium_runs_used' : 'meadow_runs_used';
  const runsLeft = getRunsLeft(user, dungeonKey);
  if (runsLeft > 0) {
    updateUserFields(userId, {
      [field]: Number(user[field] || 0) + 1,
      dungeon_runs_used: Number(user.dungeon_runs_used || 0) + 1,
    });
    return 'daily';
  }
  if (Number(user.dungeon_keys || 0) > 0) {
    updateUserFields(userId, { dungeon_keys: Number(user.dungeon_keys || 0) - 1 });
    return 'key';
  }
  throw new Error('У этого подземелья закончились 2 бесплатные попытки на сегодня. Используй ключ или дождись следующего дня.');
}

function buildSkillList(derived) { return derived.activeSkills.map((skill) => ({ ...skill, unlocked: true })); }


function animalMonsterName(tier, index) {
  const pool = ['Щетинистый ёжебор', 'Грибной барсук', 'Слизневый шакал', 'Колючий вепреспор', 'Зубастый грибожук'];
  return pool[(tier + index) % pool.length];
}

function createAnimalSession(userId, tier, state) {
  const dungeon = dungeons.find((item) => item.key === 'animal-glade');
  const entryType = consumeDungeonEntry(userId, state.user, 'animal-glade');
  const refreshed = getUserState(userId);
  const totalBattles = weightedRandom([{ item: 1, weight: 40 }, { item: 2, weight: 35 }, { item: 3, weight: 25 }]).item;
  const monsters = Array.from({ length: totalBattles }, (_, index) => {
    const maxHp = Math.round((44 + tier * 18 + index * 12) * (1.08 + tier * 0.08));
    return { name: animalMonsterName(tier, index), hp: maxHp, maxHp };
  });
  const session = {
    startedAt: nowIso(),
    dungeonKey: 'animal-glade',
    dungeonName: dungeon.name,
    tier,
    mode: 'clickhunt',
    entryType,
    turn: 1,
    phase: 'battle',
    totalBattles,
    battleIndex: 1,
    currentIndex: 0,
    monsters,
    player: { clickDamage: Math.max(1, Math.round(refreshed.derived.clickPower * (1 + refreshed.derived.dungeonPower * 0.18))) },
    log: [`Вход в ${dungeon.name} • сложность ${tier}`],
  };
  saveDungeonSession(userId, session);
  addTransaction(userId, 'dungeon_start', 0, { dungeonKey: 'animal-glade', tier, entryType });
  return session;
}

function awardAnimalReward(userId, tier, derived, meta = {}) {
  const progress = getUserDungeonProgress(userId);
  const petState = getUserPetState(userId);
  const user = getUser(userId);
  const jarsReward = Math.max(1, tier);
  const sporesReward = Math.round((8 + tier * 4) * (1 + derived.dungeonPower * 0.08));
  const xpGain = Math.round((8 + tier * 3) * derived.xpMultiplier);
  let xp = user.xp + xpGain;
  let level = user.level;
  ({ xp, level } = applyLevelUps(level, xp));
  updateUserFields(userId, {
    pet_spore_jars: Number(user.pet_spore_jars || 0) + jarsReward,
    spores: toNumber(user.spores + sporesReward),
    reward_spores: toNumber(user.reward_spores + sporesReward),
    points: toNumber((user.points || 0) + sporesReward),
    total_earned: toNumber(user.total_earned + sporesReward),
    xp,
    level,
  });
  updateDungeonProgress(userId, {
    animal_glade_highest_tier: Math.max(Number(progress.animal_glade_highest_tier || 0), tier),
    animal_glade_completions: Number(progress.animal_glade_completions || 0) + 1,
  });
  updateUserPetState(userId, { lastAnimalTier: Math.max(Number(petState.lastAnimalTier || 0), tier) });
  addTransaction(userId, meta.auto ? 'dungeon_autoclear' : 'dungeon_clear', 0, { dungeonKey: 'animal-glade', tier, petSporeJars: jarsReward, sporesReward, auto: Boolean(meta.auto) });
  return { dungeonKey: 'animal-glade', tier, jarsReward, sporesReward, xpGain, state: getProfile(userId) };
}

function animalDungeonHit(userId) {
  applyPassive(userId);
  const session = getDungeonSession(userId);
  if (!session || session.mode !== 'clickhunt') throw new Error('Нет активного похода на Поляну животных.');
  const derived = getUserState(userId).derived;
  const crit = Math.random() < derived.critChance;
  const combo = Math.random() < derived.comboChance;
  const current = session.monsters[session.currentIndex];
  const damage = Math.max(1, Math.round(derived.clickPower * (1 + derived.dungeonPower * 0.18 + derived.bossDamageBonus * 0.1) * (crit ? derived.critMultiplier : 1) * (combo ? derived.comboMultiplier : 1)));
  current.hp = Math.max(0, current.hp - damage);
  session.turn += 1;
  session.log.push(`${crit ? 'Крит! ' : ''}${combo ? 'Комбо! ' : ''}${current.name} получает ${damage} урона.`);
  if (current.hp <= 0) {
    session.log.push(`${current.name} повержен.`);
    if (session.currentIndex >= session.monsters.length - 1) {
      clearDungeonSession(userId);
      const reward = awardAnimalReward(userId, session.tier, derived);
      return { result: 'win', reward, state: reward.state };
    }
    session.currentIndex += 1;
    session.battleIndex = session.currentIndex + 1;
    session.log.push(`Появляется ${session.monsters[session.currentIndex].name}.`);
  }
  saveDungeonSession(userId, session);
  return { result: 'ongoing', session: serializeDungeonSession(session), state: getProfile(userId), damage, crit, combo };
}

function animalDungeonAutoClear(userId) {
  applyPassive(userId);
  const state = getUserState(userId);
  if (state.dungeonSession) throw new Error('Сначала заверши текущий поход или покинь его.');
  const lastTier = Number(getUserPetState(userId).lastAnimalTier || 0);
  if (lastTier <= 0) throw new Error('Сначала пройди хотя бы 1 уровень Поляны животных вручную.');
  return awardAnimalReward(userId, lastTier, state.derived, { auto: true });
}

function createMeadowSession(userId, tier, state) {
  const dungeon = dungeons.find((item) => item.key === 'fungal-meadow');
  const entryType = consumeDungeonEntry(userId, state.user, 'fungal-meadow');
  const refreshed = getUserState(userId);
  const session = {
    startedAt: nowIso(),
    dungeonKey: 'fungal-meadow',
    dungeonName: dungeon.name,
    tier,
    mode: 'match3',
    entryType,
    turn: 1,
    board: generateBoard(),
    player: getPlayerDungeonStats(refreshed.user, refreshed.derived),
    boss: getBossStats(tier, 'fungal-meadow'),
    log: [`Вход в ${dungeon.name} • сложность ${tier}`],
    temp: { nextSwordMultiplier: 1 },
    activeSkills: buildSkillList(refreshed.derived),
  };
  saveDungeonSession(userId, session);
  addTransaction(userId, 'dungeon_start', 0, { dungeonKey: 'fungal-meadow', tier, entryType });
  return session;
}

function createRogueliteSession(userId, tier, state) {
  const dungeon = dungeons.find((item) => item.key === 'mycelium');
  const entryType = consumeDungeonEntry(userId, state.user, 'mycelium');
  const refreshed = getUserState(userId);
  const levelBonus = Math.max(0, refreshed.user.level - 1);
  const maxHp = Math.round((126 + tier * 9 + levelBonus * 4.6) * (1 + refreshed.derived.maxHpBonus));
  const session = {
    startedAt: nowIso(),
    dungeonKey: 'mycelium',
    dungeonName: dungeon.name,
    tier,
    mode: 'roguelite',
    entryType,
    turn: 1,
    totalBattles: 5,
    battleIndex: 1,
    phase: 'battle',
    wellUsed: false,
    clearedBattle: false,
    rewardChoices: [],
    player: {
      hp: maxHp,
      maxHp,
      attack: Math.round((19 + tier * 2.1 + levelBonus * 0.24) * (1 + refreshed.derived.rogueAttack)),
      defense: Math.round((6 + tier * 0.95 + levelBonus * 0.12) * (1 + refreshed.derived.rogueDefense)),
      critChance: 0.18 + refreshed.derived.rogueCrit,
      critMultiplier: 1.95,
      comboChance: 0.16 + refreshed.derived.rogueCombo,
      blockChance: 0.18 + refreshed.derived.rogueBlock,
      blockPower: 0.58,
    },
    enemy: null,
    log: [`Вход в ${dungeon.name} • tier ${tier}`],
  };
  session.enemy = createRogueEnemy(session);
  saveDungeonSession(userId, session);
  addTransaction(userId, 'dungeon_start', 0, { dungeonKey: 'mycelium', tier, entryType });
  return session;
}

function createDungeonSession(userId, dungeonKey, tier, state) {
  const dungeon = dungeons.find((item) => item.key === dungeonKey);
  if (!dungeon) throw new Error('Подземелье не найдено.');
  if (tier < 1 || tier > dungeon.maxTier) throw new Error('Некорректный уровень подземелья.');
  if (state.dungeonSession) throw new Error('Сначала заверши текущий поход или покинь его.');
  const progress = state.dungeonProgress;
  const highest = dungeonKey === 'animal-glade' ? (progress.animal_glade_highest_tier || 0) : (dungeonKey === 'fungal-meadow' ? (progress.fungal_meadow_highest_tier || 0) : (progress.mycelium_highest_tier || 0));
  const unlocked = true;
  if (tier > highest + 1) throw new Error(`Сначала открой сложность ${highest + 1}.`);
  if (dungeon.mode === 'clickhunt') return createAnimalSession(userId, tier, state);
  return dungeon.mode === 'match3' ? createMeadowSession(userId, tier, state) : createRogueliteSession(userId, tier, state);
}

function awardMeadowReward(userId, session, derived) {
  const progress = getUserDungeonProgress(userId);
  const pity = getUserPity(userId);
  const eligible = mutations.filter((item) => item.slot !== 'premium' && item.source === 'meadow');
  const weights = clampRarityFloor(meadowRarityWeights(session.tier), getPityMinimumRarity(pity, 'meadow'));
  const seed = selectByRarity(eligible, weights);
  const rarity = seed?.rarity || 'common';
  const sameRarity = eligible.filter((item) => item.rarity === rarity);
  const notOwned = sameRarity.filter((item) => !userOwnsMutation(userId, item.key));
  const rewardMutation = weightedRandom((notOwned.length ? notOwned : sameRarity).map((item) => ({ item, weight: 1 }))).item;
  const isNew = addUserMutation(userId, rewardMutation.key, rewardMutation.slot, 'dungeon');
  const pityState = updatePityAfterDrop(userId, 'meadow', rewardMutation.rarity);

  const user = getUser(userId);
  const sporesReward = Math.round((12 + session.tier * 8) * (1 + derived.dungeonPower * 0.07));
  const xpGain = Math.round((11 + session.tier * 4) * derived.xpMultiplier);
  let xp = user.xp + xpGain;
  let level = user.level;
  ({ xp, level } = applyLevelUps(level, xp));
  updateUserFields(userId, {
    spores: toNumber(user.spores + sporesReward),
    reward_spores: toNumber(user.reward_spores + sporesReward),
    points: toNumber((user.points || 0) + sporesReward),
    total_earned: toNumber(user.total_earned + sporesReward),
    xp,
    level,
  });
  updateDungeonProgress(userId, {
    fungal_meadow_highest_tier: Math.max(progress.fungal_meadow_highest_tier || 0, session.tier),
    fungal_meadow_completions: Number(progress.fungal_meadow_completions || 0) + 1,
    mycelium_unlocked: true,
  });
  addTransaction(userId, 'dungeon_clear', sporesReward, { dungeonKey: session.dungeonKey, tier: session.tier, mutation: rewardMutation.key, rarity: rewardMutation.rarity, isNew, pity: pityState });
  recordWeeklyProgress(userId, 'meadowClears', 1);
  maybeCompleteReferralMilestone(userId);
  return { mutation: rewardMutation, isNew, sporesReward, xpGain, pity: pityState };
}

function bossTurn(session, derived) {
  const lines = [];
  if (session.boss.poison > 0) {
    const poisonTick = Math.max(1, Math.round(session.boss.poison));
    session.boss.hp = Math.max(0, session.boss.hp - poisonTick);
    session.boss.poison = Math.max(0, session.boss.poison * 0.74 - 1);
    lines.push(`Яд наносит боссу ${poisonTick} урона.`);
    if (session.boss.hp <= 0) return { over: true, lines, outcome: 'win' };
  }
  let bossDamage = Math.round(session.boss.attack * (1 + Math.max(0, session.tier - 1) * 0.05));
  const blocked = Math.min(session.player.shield, bossDamage);
  bossDamage -= blocked;
  bossDamage = Math.max(1, Math.round(bossDamage * (1 - derived.armorReduction)));
  session.player.hp = Math.max(0, session.player.hp - bossDamage);
  lines.push(`Босс атакует на ${bossDamage} урона.`);
  session.player.shield = 0;
  if (session.player.hp <= 0) return { over: true, lines, outcome: 'lose' };
  session.turn += 1;
  return { over: false, lines };
}

function resolveBoardAction(session, board, derived) {
  let currentBoard = cloneBoard(board);
  let cascade = 0;
  const lines = [];
  let shuffled = false;
  while (true) {
    const matches = findMatches(currentBoard);
    if (!matches.length) break;
    cascade += 1;
    const counts = matches.reduce((acc, item) => { acc[item.symbol] = (acc[item.symbol] || 0) + 1; return acc; }, {});
    const chainFactor = 1 + (cascade - 1) * 0.15;
    if (counts.sword) {
      const swordMultiplier = session.temp.nextSwordMultiplier || 1;
      const damage = Math.round(counts.sword * (5 + session.tier * 1.5) * derived.dungeonPower * (1 + derived.bossDamageBonus) * chainFactor * swordMultiplier);
      session.boss.hp = Math.max(0, session.boss.hp - damage);
      lines.push(`Совпадение мечей x${counts.sword}: ${damage} урона.`);
      session.temp.nextSwordMultiplier = 1;
    }
    if (counts.mana) {
      session.player.mana = Math.min(30, session.player.mana + counts.mana);
      lines.push(`Совпадение маны x${counts.mana}: +${counts.mana} маны.`);
    }
    if (counts.shield) {
      const shield = Math.round(counts.shield * (2.2 + session.tier * 0.35) * chainFactor);
      session.player.shield += shield;
      lines.push(`Совпадение щита x${counts.shield}: +${shield} щита.`);
    }
    if (counts.heal) {
      const heal = Math.round(counts.heal * (3 + session.tier * 0.4) * derived.healPower * chainFactor);
      session.player.hp = Math.min(session.player.maxHp, session.player.hp + heal);
      lines.push(`Совпадение лечения x${counts.heal}: +${heal} HP.`);
    }
    if (counts.poison) {
      const poison = Math.round(Math.ceil(counts.poison / 3) * (3 + session.tier * 0.5) * derived.poisonBoost * chainFactor);
      session.boss.poison += poison;
      lines.push(`Совпадение яда x${counts.poison}: яд ${poison}.`);
    }
    const collapse = collapseBoard(currentBoard, matches);
    currentBoard = collapse.board;
    shuffled = shuffled || collapse.shuffled;
  }
  session.board = currentBoard;
  if (shuffled) lines.push('Поле перемешано: старых ходов больше не было.');
  return { lines, shuffled };
}

function executeMeadowResolution(userId, session, actionSummary) {
  const state = getUserState(userId);
  const derived = state.derived;
  session.log.push(...actionSummary.lines);
  if (session.boss.hp <= 0) {
    const reward = awardMeadowReward(userId, session, derived);
    clearDungeonSession(userId);
    return { result: 'win', reward, state: getProfile(userId) };
  }
  const bossPhase = bossTurn(session, derived);
  session.log.push(...bossPhase.lines);
  if (bossPhase.over && bossPhase.outcome === 'lose') {
    refundDungeonEntry(userId, session.entryType, session.dungeonKey);
    addTransaction(userId, 'dungeon_fail', 0, { dungeonKey: session.dungeonKey, tier: session.tier, entryRefunded: session.entryType });
    clearDungeonSession(userId);
    return { result: 'lose', reward: null, state: getProfile(userId) };
  }
  if (bossPhase.over && bossPhase.outcome === 'win') {
    const reward = awardMeadowReward(userId, session, derived);
    clearDungeonSession(userId);
    return { result: 'win', reward, state: getProfile(userId) };
  }
  saveDungeonSession(userId, session);
  return { result: 'ongoing', reward: null, state: getProfile(userId) };
}

function createRogueEnemy(session) {
  const isBoss = session.battleIndex === session.totalBattles;
  const tierBase = session.tier * 1.1 + session.battleIndex * 1.35;
  const hp = Math.round((isBoss ? 74 : 22) + tierBase * (isBoss ? 11 : 5.2));
  const attack = Math.round((isBoss ? 8 : 4) + tierBase * (isBoss ? 1.65 : 0.92));
  return {
    name: isBoss ? dungeons.find((item) => item.key === 'mycelium').bossPool[(session.tier - 1) % dungeons.find((item) => item.key === 'mycelium').bossPool.length] : `Страж грибницы ${session.battleIndex}`,
    hp,
    maxHp: hp,
    attack,
    isBoss,
  };
}

function rogueRewardChoices() {
  const candidates = [
    { stat: 'attack', title: 'Острые споры', text: '+7 к атаке' },
    { stat: 'defense', title: 'Плотная кора', text: '+5 к защите' },
    { stat: 'crit', title: 'Хищный инстинкт', text: '+8% к криту' },
    { stat: 'combo', title: 'Ускоренный ритм', text: '+9% к комбо' },
    { stat: 'block', title: 'Мицелийный щит', text: '+10% к блоку' },
  ];
  return candidates.sort(() => Math.random() - 0.5).slice(0, 3).map((entry, idx) => ({ id: `${entry.stat}-${idx}-${Date.now()}`, ...entry }));
}

function rogueBattleStep(session, action) {
  const lines = [];
  if (action === 'guard') {
    session.player.tempGuard = 0.62;
    const guardHeal = Math.max(6, Math.round(session.player.maxHp * 0.1));
    session.player.hp = Math.min(session.player.maxHp, session.player.hp + guardHeal);
    lines.push(`Гриб уходит в защитную стойку и восстанавливает ${guardHeal} HP.`);
  }
  let playerDamage = session.player.attack;
  const crit = action === 'strike' && Math.random() < session.player.critChance;
  const combo = action === 'strike' && Math.random() < session.player.comboChance;
  if (crit) playerDamage = Math.round(playerDamage * session.player.critMultiplier);
  if (combo) playerDamage += Math.round(session.player.attack * 0.9);
  if (action === 'strike') {
    session.enemy.hp = Math.max(0, session.enemy.hp - playerDamage);
    lines.push(`Ты наносишь ${playerDamage} урона${crit ? ' (крит)' : ''}${combo ? ' (комбо)' : ''}.`);
  }
  if (session.enemy.hp <= 0) return { outcome: 'win', lines };

  let enemyDamage = Math.max(0, session.enemy.attack - session.player.defense);
  if (session.player.tempGuard) enemyDamage = Math.max(1, Math.round(enemyDamage * (1 - session.player.tempGuard)));
  const blocked = Math.random() < session.player.blockChance;
  if (blocked) enemyDamage = Math.max(0, Math.round(enemyDamage * (1 - session.player.blockPower)));
  session.player.hp = Math.max(0, session.player.hp - enemyDamage);
  session.player.tempGuard = 0;
  lines.push(`${session.enemy.name} бьёт на ${enemyDamage}${blocked ? ' (блок)' : ''}.`);
  if (session.player.hp <= 0) return { outcome: 'lose', lines };
  if (action === 'strike') {
    const afterHitHeal = Math.max(0, Math.round(session.player.maxHp * 0.03));
    if (afterHitHeal) {
      session.player.hp = Math.min(session.player.maxHp, session.player.hp + afterHitHeal);
      lines.push(`Мицелий восстанавливает ${afterHitHeal} HP после удачного обмена ударами.`);
    }
  }
  return { outcome: 'ongoing', lines };
}

function awardMyceliumReward(userId, session, derived) {
  const progress = getUserDungeonProgress(userId);
  const chestWeights = getMyceliumChestWeightsByTier(session.tier);
  const chestKey = weightedRandom(Object.entries(chestWeights).filter(([, weight]) => Number(weight) > 0).map(([key, weight]) => ({ item: key, weight }))).item;
  addChest(userId, chestKey, 1);

  const user = getUser(userId);
  const sporesReward = Math.round((18 + session.tier * 12) * (1 + derived.dungeonPower * 0.07));
  const xpGain = Math.round((18 + session.tier * 7) * derived.xpMultiplier);
  let xp = user.xp + xpGain;
  let level = user.level;
  ({ xp, level } = applyLevelUps(level, xp));
  updateUserFields(userId, {
    spores: toNumber(user.spores + sporesReward),
    reward_spores: toNumber(user.reward_spores + sporesReward),
    points: toNumber((user.points || 0) + sporesReward),
    total_earned: toNumber(user.total_earned + sporesReward),
    xp,
    level,
  });
  updateDungeonProgress(userId, {
    mycelium_unlocked: true,
    mycelium_highest_tier: Math.max(progress.mycelium_highest_tier || 0, session.tier),
    mycelium_completions: Number(progress.mycelium_completions || 0) + 1,
  });
  addTransaction(userId, 'dungeon_clear', sporesReward, { dungeonKey: 'mycelium', tier: session.tier, chestKey });
  recordWeeklyProgress(userId, 'myceliumClears', 1);
  maybeCompleteReferralMilestone(userId);
  return { chest: chestDefinitions.find((item) => item.key === chestKey), sporesReward, xpGain };
}

function startDungeonRun(userId, dungeonKey, tier) {
  const state = applyPassive(userId);
  createDungeonSession(userId, dungeonKey, Number(tier || 1), state);
  return { session: serializeDungeonSession(getDungeonSession(userId)), state: getProfile(userId) };
}

function dungeonSwap(userId, from, to) {
  applyPassive(userId);
  const session = getDungeonSession(userId);
  if (!session) throw new Error('Нет активного похода.');
  if (session.mode !== 'match3') throw new Error('Эта механика доступна только в Грибной поляне.');
  if (!from || !to) throw new Error('Укажи две клетки для перестановки.');
  if (!isAdjacent(from, to)) throw new Error('Можно менять только соседние клетки.');
  const swapped = swapCells(session.board, from, to);
  const matches = findMatches(swapped);
  if (!matches.length) {
    session.log.push('Перестановка не создала комбинацию. Босс контратакует.');
    const result = executeMeadowResolution(userId, session, { lines: [] });
    return { message: 'Нет совпадения', ...result, session: serializeDungeonSession(getDungeonSession(userId)) };
  }
  const action = resolveBoardAction(session, swapped, getUserState(userId).derived);
  const result = executeMeadowResolution(userId, session, action);
  return { message: 'Ход выполнен', ...result, session: serializeDungeonSession(getDungeonSession(userId)) };
}

function dungeonUseSkill(userId, skillKey) {
  applyPassive(userId);
  const session = getDungeonSession(userId);
  if (!session) throw new Error('Нет активного похода.');
  if (session.mode !== 'match3') throw new Error('Навыки сейчас доступны только в Грибной поляне.');
  const state = getUserState(userId);
  const derived = state.derived;
  const skill = mutationSkills[skillKey];
  if (!skill) throw new Error('Навык не найден.');
  if (!derived.activeSkills.some((item) => item.key === skillKey)) throw new Error('Этот навык ещё не открыт мутациями.');
  if (session.player.mana < skill.manaCost) throw new Error('Недостаточно маны.');
  session.player.mana -= skill.manaCost;
  const lines = [`Использован навык: ${skill.name}.`];
  if (skillKey === 'arcane_pulse') {
    const damage = Math.round((24 + session.tier * 6) * derived.dungeonPower * (1 + derived.skillPower));
    session.boss.hp = Math.max(0, session.boss.hp - damage);
    lines.push(`Импульс наносит ${damage} урона.`);
  } else if (skillKey === 'moon_heal') {
    const heal = Math.round((18 + session.tier * 3) * derived.healPower);
    session.player.hp = Math.min(session.player.maxHp, session.player.hp + heal);
    lines.push(`Восстановлено ${heal} HP.`);
  } else if (skillKey === 'toxic_bloom') {
    const poison = Math.round((7 + session.tier * 1.5) * derived.poisonBoost);
    session.boss.poison += poison;
    lines.push(`На босса наложен яд ${poison}.`);
  } else if (skillKey === 'mirror_combo') {
    session.temp.nextSwordMultiplier = (session.temp.nextSwordMultiplier || 1) * 2;
    lines.push('Следующее совпадение мечей нанесёт двойной урон.');
  } else if (skillKey === 'spore_barrier') {
    session.player.shield += Math.round(16 + session.tier * 3);
    lines.push('Вокруг гриба вырос плотный барьер.');
  }
  const result = executeMeadowResolution(userId, session, { lines });
  return { message: 'Навык применён', ...result, session: serializeDungeonSession(getDungeonSession(userId)) };
}

function dungeonAction(userId, action) {
  applyPassive(userId);
  const session = getDungeonSession(userId);
  if (!session) throw new Error('Нет активного похода.');
  if (session.mode === 'clickhunt') return animalDungeonHit(userId);
  if (session.mode !== 'roguelite') throw new Error('Эта команда доступна только в Грибнице.');
  if (session.phase !== 'battle') throw new Error('Сначала выбери улучшение или продолжи путь.');
  if (!['strike', 'guard'].includes(action)) throw new Error('Неизвестное действие.');

  const step = rogueBattleStep(session, action);
  session.turn += 1;
  session.log.push(...step.lines);
  if (step.outcome === 'lose') {
    refundDungeonEntry(userId, session.entryType, 'mycelium');
    addTransaction(userId, 'dungeon_fail', 0, { dungeonKey: 'mycelium', tier: session.tier, battleIndex: session.battleIndex, entryRefunded: session.entryType });
    clearDungeonSession(userId);
    return { result: 'lose', state: getProfile(userId) };
  }
  if (step.outcome === 'win') {
    session.clearedBattle = true;
    if (session.battleIndex === session.totalBattles) {
      const reward = awardMyceliumReward(userId, session, getUserState(userId).derived);
      clearDungeonSession(userId);
      return { result: 'win', reward, state: getProfile(userId) };
    }
    session.phase = 'reward';
    session.rewardChoices = rogueRewardChoices();
    session.log.push('Победа. Выбери одно усиление перед следующей схваткой.');
  }
  saveDungeonSession(userId, session);
  return { result: step.outcome === 'win' ? 'reward' : 'ongoing', session: serializeDungeonSession(session), state: getProfile(userId) };
}

function dungeonChooseReward(userId, rewardId) {
  applyPassive(userId);
  const session = getDungeonSession(userId);
  if (!session) throw new Error('Нет активного похода.');
  if (session.mode !== 'roguelite') throw new Error('Эта команда доступна только в Грибнице.');
  if (session.phase !== 'reward') throw new Error('Сейчас нельзя выбирать усиление.');
  const choice = (session.rewardChoices || []).find((item) => item.id === rewardId);
  if (!choice) throw new Error('Усиление не найдено.');
  if (choice.stat === 'attack') session.player.attack += 5;
  else if (choice.stat === 'defense') session.player.defense += 4;
  else if (choice.stat === 'crit') session.player.critChance += 0.06;
  else if (choice.stat === 'combo') session.player.comboChance += 0.07;
  else if (choice.stat === 'block') session.player.blockChance += 0.08;
  session.log.push(`Выбрано усиление: ${choice.title} (${choice.text}).`);
  session.rewardChoices = [];
  session.phase = 'battle';
  session.battleIndex += 1;
  if (session.battleIndex === session.totalBattles && !session.wellUsed) {
    session.player.hp = session.player.maxHp;
    session.wellUsed = true;
    session.log.push('Перед боссом найден целительный колодец. Здоровье восстановлено полностью.');
  }
  session.enemy = createRogueEnemy(session);
  saveDungeonSession(userId, session);
  return { result: 'battle', session: serializeDungeonSession(session), state: getProfile(userId) };
}

function abandonDungeon(userId) {
  const session = getDungeonSession(userId);
  if (!session) throw new Error('Нет активного похода.');
  clearDungeonSession(userId);
  addTransaction(userId, 'dungeon_abandon', 0, { dungeonKey: session.dungeonKey, tier: session.tier });
  return { abandoned: true, state: getProfile(userId) };
}


function serializeEconomyLite(economy = {}) {
  return {
    wheelStarsCost: economy.wheelStarsCost,
    dungeonDailyRuns: economy.dungeonDailyRuns,
    premiumBonuses: economy.premiumBonuses || { activeItems: [] },
    pity: economy.pity || {},
    pityThresholds: economy.pityThresholds || {},
    wheelOdds: economy.wheelOdds || [],
    dungeonRunsLeft: economy.dungeonRunsLeft || { meadow: 0, mycelium: 0 },
    dungeonKeys: economy.dungeonKeys || 0,
    dungeonKeyHint: economy.dungeonKeyHint || '',
  };
}

function serializeRealtimeState(full) {
  return {
    profile: full.profile,
    stats: full.stats,
    economy: serializeEconomyLite(full.economy),
    leaderboard: { currentUser: full.leaderboard?.currentUser || null },
    mutations: { activeSkills: full.mutations?.activeSkills || [] },
  };
}

function serializeBootstrapLite(full) {
  return {
    ...serializeRealtimeState(full),
    upgrades: full.upgrades || [],
  };
}

function getBootstrapLite(userId) {
  return serializeBootstrapLite(getProfile(userId));
}

function getRealtimeSummary(userId) {
  return serializeRealtimeState(getProfile(userId));
}

function getTabData(userId, tab) {
  const full = getProfile(userId);
  if (tab === 'farm') return serializeBootstrapLite(full);
  if (tab === 'talents') return {
    profile: full.profile,
    talents: full.talents,
    stats: full.stats,
  };
  if (tab === 'mutations') return {
    profile: full.profile,
    mutations: full.mutations,
    economy: { ...serializeEconomyLite(full.economy), pity: full.economy?.pity || {}, pityThresholds: full.economy?.pityThresholds || {} },
  };
  if (tab === 'dungeons') return {
    profile: full.profile,
    stats: full.stats,
    dungeons: full.dungeons,
    economy: { ...serializeEconomyLite(full.economy), dungeonDailyRuns: full.economy?.dungeonDailyRuns || 0 },
  };
  if (tab === 'chests') return {
    profile: full.profile,
    chests: full.chests,
    mutations: { list: (full.mutations?.list || []).filter((item) => item.source === 'chest' || item.source === 'astral-chest') },
  };
  if (tab === 'pets') return {
    profile: full.profile,
    pets: full.pets,
    stats: full.stats,
  };
  if (tab === 'arena') return {
    profile: full.profile,
    stats: full.stats,
    arena: full.arena,
  };
  if (tab === 'shop') return {
    profile: full.profile,
    starStore: full.starStore || [],
    cosmetics: full.cosmetics || [],
    mutations: { list: (full.mutations?.list || []).filter((item) => item.slot === 'premium') },
    battlePass: full.battlePass,
    economy: serializeEconomyLite(full.economy),
  };
  if (tab === 'tasks') return {
    weekly: full.weekly,
    battlePass: full.battlePass,
    referrals: full.referrals,
  };
  if (tab === 'news') return {
    articles: full.articles || [],
  };
  if (tab === 'leaderboard') return {
    profile: full.profile,
    leaderboard: full.leaderboard,
  };
  if (tab === 'profile') return {
    profile: full.profile,
    leaderboard: full.leaderboard,
    transactions: full.transactions || [],
  };
  return serializeBootstrapLite(full);
}

function clickMushroomLite(userId) {
  const result = clickMushroom(userId);
  return { ...result, state: serializeRealtimeState(result.state) };
}

module.exports = {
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
  grantPurchase,
  applyReferralCode,
  claimWeeklyTask,
  claimWeeklyMilestone,
  claimBattlePassFinal,
  claimPetFreeEggs,
  hatchPetEgg,
  equipPet,
  levelPet,
  breedPets,
  buildArenaSnapshot,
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
  WITHDRAW_MIN,
  PAID_SPIN_COST,
};
