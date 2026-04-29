const tg = window.Telegram?.WebApp;
const SYMBOLS = { sword: '⚔️', mana: '✨', shield: '🛡️', heal: '💚', poison: '☣️' };
const EFFECT_LABELS = {
  crit: 'Крит', combo: 'Комбо', click: 'Клик', afk: 'AFK', luck: 'Находки', progress: 'Прогресс', magic: 'Магия',
  poison: 'Яд', heal: 'Лечение', boss: 'Босс', roguelite: 'Roguelite', chest: 'Сундуки', income: 'Доход', utility: 'Утилити'
};
const state = {
  data: null,
  activeTab: 'farm',
  activeTabGroup: localStorage.getItem('mushroom-tab-group') || 'core',
  analyticsSessionId: localStorage.getItem('mushroom-analytics-session') || `sess_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,
  wheelRotation: 0,
  toastTimer: null,
  selectedCell: null,
  mutationFilters: { slot: 'all', effect: 'all', rarity: 'all', source: 'all', sort: 'rarity', search: '', ownership: 'all' },
  audioEnabled: localStorage.getItem('mushroom-audio') === 'on',
  lastServerSyncAt: 0,
  passiveTicker: null,
  autoSyncTimer: null,
  boardAnimLock: false,
  audioCtx: null,
  bgmTimer: null,
  bgmStep: 0,
  startParam: '',
  chatBootstrap: null,
  chatMessages: [],
  chatPoller: null,
  chatSearchTimer: null,
  panelSearchTimers: {},
  authInitData: '',
  liveCountersRaf: 0,
  menuOpen: false,
  loadedTabs: { farm: 0 },
  chat: { mode: 'channel', channel: 'general', peerId: null, peer: null, searchResults: [] },
};
localStorage.setItem('mushroom-analytics-session', state.analyticsSessionId);

const els = {
  appShell: document.getElementById('app-shell'),
  tabs: [...document.querySelectorAll('.tab-btn')],
  panels: [...document.querySelectorAll('.tab-panel')],
  userLine: document.getElementById('user-line'),
  levelBadge: document.getElementById('level-badge'),
  xpFill: document.getElementById('xp-fill'),
  xpText: document.getElementById('xp-text'),
  rankText: document.getElementById('rank-text'),
  heroStats: document.getElementById('hero-stats'),
  premiumBadges: document.getElementById('premium-badges'),
  premiumCount: document.getElementById('premium-count'),
  mushroomBtn: document.getElementById('mushroom-btn'),
  mushroomStage: document.getElementById('mushroom-stage'),
  mushroomPreviewName: document.getElementById('mushroom-preview-name'),
  mushroomPreviewImage: document.getElementById('mushroom-preview-image'),
  equippedCosmetics: document.getElementById('equipped-cosmetics'),
  activePetOrbit: document.getElementById('active-pet-orbit'),
  shopPreviewImage: document.getElementById('shop-preview-image'),
  shopPreviewTitle: document.getElementById('shop-preview-title'),
  shopPreviewText: document.getElementById('shop-preview-text'),
  clickFeedback: document.getElementById('click-feedback'),
  dailyBtn: document.getElementById('daily-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  syncBtn: document.getElementById('sync-btn'),
  audioToggle: document.getElementById('audio-toggle'),
  farmCompactStats: document.getElementById('farm-compact-stats'),
  upgradeDiscountText: document.getElementById('upgrade-discount-text'),
  upgradeList: document.getElementById('upgrade-list'),
  talentSummary: document.getElementById('talent-summary'),
  talentBranches: document.getElementById('talent-branches'),
  mutationSlots: document.getElementById('mutation-slots'),
  mutationSkills: document.getElementById('mutation-skills'),
  mutationSummary: document.getElementById('mutation-summary'),
  mutationSearch: document.getElementById('mutation-search'),
  mutationSlotFilter: document.getElementById('mutation-slot-filter'),
  mutationEffectFilter: document.getElementById('mutation-effect-filter'),
  mutationRarityFilter: document.getElementById('mutation-rarity-filter'),
  mutationSourceFilter: document.getElementById('mutation-source-filter'),
  mutationSortFilter: document.getElementById('mutation-sort-filter'),
  mutationQuickFilters: document.getElementById('mutation-quick-filters'),
  mutationSlotQuickFilters: document.getElementById('mutation-slot-quick-filters'),
  mutationStateQuickFilters: document.getElementById('mutation-state-quick-filters'),
  mutationResultsCount: document.getElementById('mutation-results-count'),
  craftGrid: document.getElementById('craft-grid'),
  mutationGroups: document.getElementById('mutation-groups'),
  artifactShowcase: document.getElementById('artifact-showcase'),
  petsSummary: document.getElementById('pets-summary'),
  petFreeEggsBtn: document.getElementById('pet-free-eggs-btn'),
  petHatchBtn: document.getElementById('pet-hatch-btn'),
  petsResourceGrid: document.getElementById('pets-resource-grid'),
  petsList: document.getElementById('pets-list'),
  petBreedA: document.getElementById('pet-breed-a'),
  petBreedB: document.getElementById('pet-breed-b'),
  petBreedBtn: document.getElementById('pet-breed-btn'),
  petAffixList: document.getElementById('pet-affix-list'),
  arenaSummary: document.getElementById('arena-summary'),
  arenaStatGrid: document.getElementById('arena-stat-grid'),
  arenaStageBox: document.getElementById('arena-stage-box'),
  arenaClassList: document.getElementById('arena-class-list'),
  arenaDefenseList: document.getElementById('arena-defense-list'),
  arenaFightBtn: document.getElementById('arena-fight-btn'),
  arenaKeyFightBtn: document.getElementById('arena-key-fight-btn'),
  arenaLog: document.getElementById('arena-log'),
  arenaLeagueList: document.getElementById('arena-league-list'),
  arenaHistory: document.getElementById('arena-history'),
  arenaDefenseLog: document.getElementById('arena-defense-log'),
  arenaShareBtn: document.getElementById('arena-share-btn'),
  dungeonMeta: document.getElementById('dungeon-meta'),
  dungeonEntryList: document.getElementById('dungeon-entry-list'),
  dungeonSessionTitle: document.getElementById('dungeon-session-title'),
  dungeonSessionWrap: document.getElementById('dungeon-session-wrap'),
  abandonDungeonBtn: document.getElementById('abandon-dungeon-btn'),
  chestsList: document.getElementById('chests-list'),
  chestRewardsList: document.getElementById('chest-rewards-list'),
  wheel: document.getElementById('wheel'),
  spinBtn: document.getElementById('spin-btn'),
  spinStock: document.getElementById('spin-stock'),
  wheelMeta: document.getElementById('wheel-meta'),
  historyList: document.getElementById('history-list'),
  starsStore: document.getElementById('stars-store'),
  premiumStore: document.getElementById('premium-store'),
  eventArtifactsNote: document.getElementById('event-artifacts-note'),
  cosmeticsStore: document.getElementById('cosmetics-store'),
  battlePassSummary: document.getElementById('battle-pass-summary'),
  battlePassCard: document.getElementById('battle-pass-card'),
  weeklySummary: document.getElementById('weekly-summary'),
  weeklyMilestones: document.getElementById('weekly-milestones'),
  weeklyTasks: document.getElementById('weekly-tasks'),
  referralSummary: document.getElementById('referral-summary'),
  referralBox: document.getElementById('referral-box'),
  referralList: document.getElementById('referral-list'),
  newsList: document.getElementById('news-list'),
  leaderboardUserRank: document.getElementById('leaderboard-user-rank'),
  leaderboardList: document.getElementById('leaderboard-list'),
  profileList: document.getElementById('profile-list'),
  pointsSummary: document.getElementById('points-summary'),
  withdrawAmount: document.getElementById('withdraw-amount'),
  withdrawBtn: document.getElementById('withdraw-btn'),
  transactionsList: document.getElementById('transactions-list'),
  articleModal: document.getElementById('article-modal'),
  articleClose: document.getElementById('article-close'),
  articleTag: document.getElementById('article-tag'),
  articleTitle: document.getElementById('article-title'),
  articleContent: document.getElementById('article-content'),
  dungeonRewardModal: document.getElementById('dungeon-reward-modal'),
  dungeonRewardClose: document.getElementById('dungeon-reward-close'),
  dungeonRewardTag: document.getElementById('dungeon-reward-tag'),
  dungeonRewardTitle: document.getElementById('dungeon-reward-title'),
  dungeonRewardList: document.getElementById('dungeon-reward-list'),
  chatChannelList: document.getElementById('chat-channel-list'),
  chatUserSearch: document.getElementById('chat-user-search'),
  chatUserSearchResults: document.getElementById('chat-user-search-results'),
  chatThreadList: document.getElementById('chat-thread-list'),
  chatTitle: document.getElementById('chat-title'),
  chatSubtitle: document.getElementById('chat-subtitle'),
  chatMessageList: document.getElementById('chat-message-list'),
  chatMessageInput: document.getElementById('chat-message-input'),
  chatSendBtn: document.getElementById('chat-send-btn'),
  moderationUserSearch: document.getElementById('moderation-user-search'),
  adminUserSearch: document.getElementById('admin-user-search'),
  panelClose: document.getElementById('panel-close'),
  sceneMenuToggle: document.getElementById('scene-menu-toggle'),
  sceneMenuDrawer: document.getElementById('scene-menu-drawer'),
  sceneMenuClose: document.getElementById('scene-menu-close'),
  sceneMenuList: document.getElementById('scene-menu-list'),
  toast: document.getElementById('toast'),
};

function fmt(value) { return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(Number(value || 0)); }
function pct(value) { return `${Math.round(Number(value || 0) * 100)}%`; }
function haptic(type = 'light') { tg?.HapticFeedback?.impactOccurred?.(type); }
function esc(value) { return String(value || '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }
function timeLabel(value) { try { return new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); } catch (_error) { return ''; } }


function shareTelegram(text, url = window.location.href) {
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  if (tg?.openTelegramLink) tg.openTelegramLink(shareUrl);
  else window.open(shareUrl, '_blank', 'noopener,noreferrer');
}

function trackClientEvent(eventName, properties = {}) {
  api('/api/analytics/event', { method: 'POST', body: JSON.stringify({ eventName, properties, sessionId: state.analyticsSessionId }) }).catch(() => {});
}

function applyTabGroup(group = state.activeTabGroup || 'core') {
  state.activeTabGroup = group;
  localStorage.setItem('mushroom-tab-group', group);
  document.querySelectorAll('.tab-group-btn').forEach((button) => button.classList.toggle('active', button.dataset.tabGroup === group));
  document.querySelectorAll('.tab-btn[data-group]').forEach((button) => {
    const visible = button.dataset.group === group || button.classList.contains('role-hidden') && group === 'service';
    button.classList.toggle('tab-group-hidden', !visible);
  });
}

function showToast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  els.toast.classList.toggle('error', !!isError);
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3200);
}


function rewardModalRow(icon, title, subtitle, value) {
  return `<div class="reward-row"><div class="left"><div class="reward-icon">${icon}</div><div class="reward-copy"><strong>${title}</strong><span>${subtitle || ''}</span></div></div><div class="reward-value">${value}</div></div>`;
}

function openDungeonRewardModal(type, reward = {}) {
  if (!els.dungeonRewardModal) return;
  const isMeadow = type === 'meadow';
  els.dungeonRewardTag.textContent = isMeadow ? 'Грибная поляна' : 'Грибница';
  els.dungeonRewardTitle.textContent = isMeadow ? 'Награды за прохождение Поляны' : 'Награды за прохождение Грибницы';
  const rows = [];
  if (reward.sporesReward) rows.push(rewardModalRow('🍄', 'Споры', 'Основная награда подземелья', `+${fmt(reward.sporesReward)}`));
  if (reward.xpGain) rows.push(rewardModalRow('⭐', 'Опыт', 'Рост уровня гриба', `+${fmt(reward.xpGain)}`));
  if (reward.mutation) {
    const rarity = reward.mutation.rarity ? `Редкость: ${String(reward.mutation.rarity).toUpperCase()}` : 'Новая мутация';
    const novelty = reward.isNew ? 'Новая находка' : 'Дубликат для крафта';
    rows.push(rewardModalRow('🧬', reward.mutation.name || 'Мутация', `${rarity} • ${novelty}`, reward.mutation.slot || 'мутация'));
  }
  if (reward.chest) rows.push(rewardModalRow('📦', reward.chest.name || 'Сундук', 'Добавлен во вкладку сундуков', '×1'));
  if (reward.pity) {
    const pityText = reward.pity.nextAt ? `До гарантии: ${reward.pity.nextAt}` : 'Гарантия обновлена';
    rows.push(rewardModalRow('✨', 'Pity-счётчик', pityText, reward.pity.scope || 'drop'));
  }
  if (!rows.length) rows.push(rewardModalRow('🏁', 'Поход завершён', 'Награды уже зачислены на аккаунт', 'Готово'));
  els.dungeonRewardList.innerHTML = rows.join('');
  els.dungeonRewardModal.classList.add('show');
}

function updateAudioButton() {
  if (els.audioToggle) els.audioToggle.textContent = `Звук: ${state.audioEnabled ? 'вкл' : 'выкл'}`;
}

function ensureAudio() {
  if (state.audioCtx) return state.audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  state.audioCtx = new Ctx();
  if (state.audioEnabled) startBackgroundMusic();
  return state.audioCtx;
}

function tone({ freq = 440, duration = 0.1, type = 'sine', gain = 0.03, when = 0 }) {
  const ctx = ensureAudio();
  if (!ctx || !state.audioEnabled) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + when);
  amp.gain.setValueAtTime(0.0001, ctx.currentTime + when);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + when + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + duration + 0.02);
}

function noiseHit(duration = 0.08, gain = 0.015) {
  const ctx = ensureAudio();
  if (!ctx || !state.audioEnabled) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  const amp = ctx.createGain();
  src.buffer = buffer;
  amp.gain.value = gain;
  src.connect(amp).connect(ctx.destination);
  src.start();
}

function playSfx(type) {
  if (!state.audioEnabled) return;
  ensureAudio();
  if (type === 'click') {
    tone({ freq: 520, duration: 0.05, type: 'triangle', gain: 0.025 });
    tone({ freq: 780, duration: 0.04, type: 'sine', gain: 0.012, when: 0.02 });
  } else if (type === 'wheel') {
    [392, 440, 523, 659].forEach((f, i) => tone({ freq: f, duration: 0.08, type: 'triangle', gain: 0.022, when: i * 0.06 }));
  } else if (type === 'meadow') {
    tone({ freq: 294, duration: 0.09, type: 'square', gain: 0.018 });
    tone({ freq: 370, duration: 0.08, type: 'triangle', gain: 0.02, when: 0.08 });
  } else if (type === 'rogue') {
    tone({ freq: 220, duration: 0.11, type: 'sawtooth', gain: 0.02 });
    noiseHit(0.07, 0.008);
  } else if (type === 'reward') {
    [523, 659, 784].forEach((f, i) => tone({ freq: f, duration: 0.12, type: 'sine', gain: 0.024, when: i * 0.05 }));
  }
}

function startBackgroundMusic() {
  const ctx = ensureAudio();
  if (!ctx || !state.audioEnabled || state.bgmTimer) return;
  const melody = [329.63, 392, 440, 392, 329.63, 293.66, 261.63, 293.66];
  const bass = [164.81, 146.83, 130.81, 146.83];
  state.bgmStep = 0;
  state.bgmTimer = setInterval(() => {
    if (!state.audioEnabled) return;
    const step = state.bgmStep % melody.length;
    tone({ freq: melody[step], duration: 0.32, type: 'triangle', gain: 0.012 });
    if (step % 2 === 0) tone({ freq: bass[(state.bgmStep / 2) % bass.length], duration: 0.5, type: 'sine', gain: 0.008 });
    if (step === 0 || step === 4) tone({ freq: 523.25, duration: 0.16, type: 'sine', gain: 0.006, when: 0.12 });
    state.bgmStep += 1;
  }, 620);
}

function stopBackgroundMusic() {
  clearInterval(state.bgmTimer);
  state.bgmTimer = null;
}

function toggleAudio(force) {
  state.audioEnabled = typeof force === 'boolean' ? force : !state.audioEnabled;
  localStorage.setItem('mushroom-audio', state.audioEnabled ? 'on' : 'off');
  updateAudioButton();
  if (state.audioEnabled) {
    ensureAudio();
    state.audioCtx?.resume?.();
    startBackgroundMusic();
    playSfx('reward');
  } else {
    stopBackgroundMusic();
  }
}

function filteredMutations(list = []) {
  const q = (state.mutationFilters.search || '').trim().toLowerCase();
  const sourceMap = { meadow: 'meadow', chest: 'chest', astral: 'astral-chest', event: 'event' };
  const filtered = list.filter((item) => {
    if (state.mutationFilters.slot !== 'all' && item.slot !== state.mutationFilters.slot) return false;
    if (state.mutationFilters.effect !== 'all' && !(item.effectTags || []).includes(state.mutationFilters.effect)) return false;
    if (state.mutationFilters.rarity !== 'all' && item.rarity !== state.mutationFilters.rarity) return false;
    if (state.mutationFilters.source !== 'all' && item.source !== sourceMap[state.mutationFilters.source]) return false;
    if (state.mutationFilters.ownership === 'owned' && !item.owned) return false;
    if (state.mutationFilters.ownership === 'locked' && item.owned) return false;
    if (!q) return true;
    return [item.name, item.description, item.slotName, item.rarityLabel, ...(item.effectTags || [])].join(' ').toLowerCase().includes(q);
  });
  const rarityRank = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };
  const sourceRank = { meadow: 0, chest: 1, 'astral-chest': 2, event: 3 };
  return filtered.sort((a, b) => {
    if (state.mutationFilters.sort === 'name') return a.name.localeCompare(b.name, 'ru');
    if (state.mutationFilters.sort === 'power') return (b.scaledPower || 0) - (a.scaledPower || 0) || (b.stars || 0) - (a.stars || 0);
    if (state.mutationFilters.sort === 'owned') return Number(b.owned) - Number(a.owned) || (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0);
    if (state.mutationFilters.sort === 'source') return (sourceRank[a.source] || 0) - (sourceRank[b.source] || 0) || (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0);
    if (state.mutationFilters.sort === 'slot') return (a.slotName || '').localeCompare(b.slotName || '', 'ru') || (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0);
    return (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0) || Number(b.owned) - Number(a.owned);
  });
}


function readCachedInitData() {
  try { return localStorage.getItem('mushroom-init-data') || ''; } catch (_error) { return ''; }
}

function cacheInitData(value) {
  if (!value) return '';
  try { localStorage.setItem('mushroom-init-data', value); } catch (_error) {}
  state.authInitData = value;
  return value;
}

function getTelegramInitData() {
  const live = tg?.initData || '';
  if (live) return cacheInitData(live);
  if (state.authInitData) return state.authInitData;
  const cached = readCachedInitData();
  if (cached) state.authInitData = cached;
  return cached;
}

function resolveStartParam() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('ref') || params.get('startapp') || '';
    const fromTelegram = tg?.initDataUnsafe?.start_param || '';
    const stored = localStorage.getItem('mushroom-start-param') || '';
    const value = fromUrl || fromTelegram || stored || '';
    if (value) localStorage.setItem('mushroom-start-param', value);
    return value;
  } catch (_error) {
    return tg?.initDataUnsafe?.start_param || '';
  }
}

async function api(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const initData = getTelegramInitData();
  if (initData) headers['x-telegram-init-data'] = initData;
  state.startParam ||= resolveStartParam();
  if (state.startParam) headers['x-start-param'] = state.startParam;
  const response = await fetch(url, { ...options, headers });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || 'Ошибка запроса');
  return json;
}

const DEFAULT_SLOTS = [
  { key: 'hat', name: 'Мутации шляпки', limit: 1 },
  { key: 'color', name: 'Мутации цвета', limit: 1 },
  { key: 'stem', name: 'Мутации ножки', limit: 1 },
  { key: 'scent', name: 'Мутации запаха', limit: 1 },
  { key: 'premium', name: 'Премиальный артефакт', limit: 1 },
];

function resolvedData() {
  const data = state.data || {};
  return {
    profile: { id: 0, username: '', firstName: 'Игрок', level: 1, xp: 0, xpToNext: 100, spores: 0, points: 0, rewardSpores: 0, streak: 0, totalClicks: 0, totalEarned: 0, totalSpent: 0, mushroomStage: 1, dungeonKeys: 0, talentPoints: 0, ...((data && data.profile) || {}) },
    stats: { clickPower: 1, passivePerSec: 0, incomeMultiplier: 1, xpMultiplier: 1, critChance: 0, critMultiplier: 1.5, dailyMultiplier: 1, upgradeDiscount: 0, comboChance: 0, comboMultiplier: 2, dungeonPower: 1, armorReduction: 0, bossDamageBonus: 0, skillPower: 0, poisonBoost: 0, healPower: 0, rogueAttack: 0, rogueDefense: 0, rogueCrit: 0, rogueCombo: 0, rogueBlock: 0, maxHpBonus: 0, luckyChest: 0, ...((data && data.stats) || {}) },
    upgrades: Array.isArray(data.upgrades) ? data.upgrades : [],
    mutations: { list: [], slots: DEFAULT_SLOTS, activeSkills: [], duplicatePoolByRarity: { common: 0, rare: 0, epic: 0, legendary: 0, mythic: 0 }, totalStars: 0, availableEffectTags: [], ...((data && data.mutations) || {}) },
    dungeons: { runsLeft: { animal: 0, meadow: 0, mycelium: 0 }, keys: 0, activeSkills: [], session: null, entries: [], ...((data && data.dungeons) || {}) },
    chests: { list: [], ...((data && data.chests) || {}) },
    weekly: { taskPoints: 0, tasks: [], milestones: [], ...((data && data.weekly) || {}) },
    referrals: { code: '', inviteUrl: '', threshold: {}, inviterReward: {}, recruitReward: {}, totalInvited: 0, completed: 0, list: [], ...((data && data.referrals) || {}) },
    talents: data.talents || { branches: [], available: 0, earned: 0, spent: 0 },
    articles: Array.isArray(data.articles) ? data.articles : [],
    transactions: Array.isArray(data.transactions) ? data.transactions : [],
    leaderboard: { metric: 'Очки грибника', top: [], currentUser: null, ...((data && data.leaderboard) || {}) },
    economy: { dungeonDailyRuns: 2, premiumBonuses: { activeItems: [] }, pity: {}, pityThresholds: {}, dungeonRunsLeft: { animal: 0, meadow: 0, mycelium: 0 }, dungeonKeys: 0, dungeonKeyHint: '', ...((data && data.economy) || {}) },
    starStore: Array.isArray(data.starStore) ? data.starStore : [],
    cosmetics: Array.isArray(data.cosmetics) ? data.cosmetics : [],
    pets: { eggs: 0, sporeJars: 0, freeClaimAvailable: false, pets: [], affixes: [], collection: [], lastAnimalTier: 0, ...((data && data.pets) || {}) },
    arena: { rating: 1000, league: {}, leagues: [], history: [], ...((data && data.arena) || {}) },
    battlePass: { points: 0, finalPoints: 95, finalArtifact: null, ...((data && data.battlePass) || {}) },
    artifacts: Array.isArray(data.artifacts) ? data.artifacts : [],
  };
}

function mergeState(patch = {}) {
  const current = state.data || {};
  state.data = {
    ...current,
    ...patch,
    profile: { ...(current.profile || {}), ...(patch.profile || {}) },
    stats: { ...(current.stats || {}), ...(patch.stats || {}) },
    mutations: patch.mutations ? { ...(current.mutations || {}), ...patch.mutations } : (current.mutations || undefined),
    dungeons: patch.dungeons ? { ...(current.dungeons || {}), ...patch.dungeons } : (current.dungeons || undefined),
    chests: patch.chests ? { ...(current.chests || {}), ...patch.chests } : (current.chests || undefined),
    weekly: patch.weekly ? { ...(current.weekly || {}), ...patch.weekly } : (current.weekly || undefined),
    referrals: patch.referrals ? { ...(current.referrals || {}), ...patch.referrals } : (current.referrals || undefined),
    leaderboard: patch.leaderboard ? { ...(current.leaderboard || {}), ...patch.leaderboard } : (current.leaderboard || undefined),
    economy: patch.economy ? { ...(current.economy || {}), ...patch.economy } : (current.economy || undefined),
    pets: patch.pets ? { ...(current.pets || {}), ...patch.pets } : (current.pets || undefined),
    arena: patch.arena ? { ...(current.arena || {}), ...patch.arena } : (current.arena || undefined),
    battlePass: patch.battlePass ? { ...(current.battlePass || {}), ...patch.battlePass } : (current.battlePass || undefined),
    artifacts: Array.isArray(patch.artifacts) ? patch.artifacts : (current.artifacts || []),
  };
  return state.data;
}

function renderCoreFromState() {
  const { profile, stats, mutations, leaderboard, economy } = resolvedData();
  els.userLine.textContent = `Игрок: ${profile.firstName}`;
  els.levelBadge.textContent = `Уровень ${profile.level}`;
  els.xpFill.style.width = `${Math.min(100, Math.round((Number(profile.xp || 0) / Math.max(1, Number(profile.xpToNext || 1))) * 100))}%`;
  els.xpText.textContent = `XP ${fmt(profile.xp)} / ${fmt(profile.xpToNext)}`;
  els.rankText.textContent = leaderboard.currentUser ? `Ранг #${leaderboard.currentUser.rank}` : 'Ранг —';
  els.mushroomStage.textContent = `Стадия роста ${profile.mushroomStage}`;
  updateAudioButton();
  els.upgradeDiscountText.textContent = `Скидка: ${pct(stats.upgradeDiscount)}`;
  els.heroStats.innerHTML = [
    cardStat('Очки', `${fmt(profile.points)}`, 'Главный рейтинг прогресса'),
    cardStat('Ресурсы', `${fmt(profile.spores)} спор`, `Таланты ${fmt(profile.talentPoints || 0)}`),
    cardStat('Клик', `+${fmt(stats.clickPower)}`, `Крит ${pct(stats.critChance)} ×${stats.critMultiplier}`),
    cardStat('Подземелья', `${fmt(stats.dungeonPower)} силы`, `Сундуки +${Math.round((stats.luckyChest || 0) * 100)}%`),
  ].join('');
  els.farmCompactStats.innerHTML = [
    miniCard('Пассив', `${fmt(stats.passivePerSec)}/сек`),
    miniCard('Daily', pct((stats.dailyMultiplier || 1) - 1)),
    miniCard('Ключи', fmt(profile.dungeonKeys)),
    miniCard('Споры', fmt(profile.spores)),
    miniCard('Таланты', fmt(profile.talentPoints || 0)),
  ].join('');
  const premium = [
    ...((economy.premiumBonuses && economy.premiumBonuses.activeItems) || []),
    ...(((stats.skillPower > 0) || (mutations.activeSkills || []).length) ? (mutations.activeSkills || []).map((skill) => ({ name: skill.name, bonusText: skill.description })) : []),
  ];
  els.premiumCount.textContent = `${premium.length} активных бонусов`;
  els.premiumBadges.innerHTML = premium.length ? premium.map((item) => `<div class="premium-chip"><strong>${item.name}</strong><span>${item.bonusText}</span></div>`).join('') : '<div class="premium-empty">Пока активны только базовые бонусы.</div>';
  applyMushroomSkin(profile);
}

async function ensureTabData(tab, force = false) {
  if (['chat', 'moderation', 'admin'].includes(tab)) return;
  if (!force && state.loadedTabs?.[tab]) return;
  const patch = await api(`/api/tab/${encodeURIComponent(tab)}`);
  mergeState(patch);
  state.loadedTabs[tab] = Date.now();
}


async function loadChatBootstrap() {
  const data = await api('/api/chat/bootstrap');
  state.chatBootstrap = data;
  state.chat.searchResults = (els.chatUserSearch?.value || '').trim() ? state.chat.searchResults : (data.suggestions || []);
  if (state.chat.mode === 'direct' && state.chat.peerId && !data.threads.some((item) => Number(item.peer.id) === Number(state.chat.peerId))) {
    const peer = state.chat.peer;
    if (peer) data.threads = [{ peer, lastMessage: { text: 'Новый диалог', created_at: new Date().toISOString(), id: 0 } }, ...(data.threads || [])];
  }
  renderChat();
  return data;
}

async function loadChannelMessages(channelKey = 'general') {
  const data = await api(`/api/chat/channel?channel=${encodeURIComponent(channelKey)}`);
  state.chat.mode = 'channel';
  state.chat.channel = data.channel || channelKey;
  state.chat.peerId = null;
  state.chat.peer = null;
  state.chatMessages = data.messages || [];
  renderChat(true);
}

async function loadDirectMessages(peerId) {
  const data = await api(`/api/chat/direct?peerId=${encodeURIComponent(peerId)}`);
  state.chat.mode = 'direct';
  state.chat.peerId = Number(peerId);
  state.chat.peer = data.peer || null;
  state.chatMessages = data.messages || [];
  renderChat(true);
}

async function searchChatUsersRemote(query) {
  const data = await api(`/api/chat/users?query=${encodeURIComponent(query || '')}`);
  state.chat.searchResults = data.users || [];
  renderChat();
}

function stopChatPolling() {
  clearInterval(state.chatPoller);
  state.chatPoller = null;
}

function startChatPolling() {
  stopChatPolling();
  const tick = async () => {
    try {
      if (!state.chatBootstrap) await loadChatBootstrap();
      else if (state.activeTab === 'chat') renderChat();
      if (state.chat.mode === 'direct' && state.chat.peerId) await loadDirectMessages(state.chat.peerId);
      else await loadChannelMessages(state.chat.channel || 'general');
      await loadChatBootstrap();
    } catch (_error) {}
  };
  tick();
  state.chatPoller = setInterval(() => { if (state.activeTab === 'chat') tick(); }, 4000);
}

function renderChat(scrollToBottom = false) {
  if (!els.chatChannelList || !els.chatMessageList) return;
  const channels = state.chatBootstrap?.channels || [];
  const threads = state.chatBootstrap?.threads || [];
  const searchResults = state.chat.searchResults || state.chatBootstrap?.suggestions || [];

  els.chatChannelList.innerHTML = channels.map((channel) => `
    <button class="chat-nav-btn ${state.chat.mode === 'channel' && state.chat.channel === channel.key ? 'active' : ''}" data-channel="${channel.key}">
      <strong>${esc(channel.title)}</strong><span>${esc(channel.description)}</span>
    </button>`).join('');

  els.chatThreadList.innerHTML = threads.length
    ? threads.map((thread) => `
      <button class="chat-thread-btn ${state.chat.mode === 'direct' && Number(state.chat.peerId) === Number(thread.peer.id) ? 'active' : ''}" data-peer="${thread.peer.id}">
        <div class="chat-thread-top"><strong>${esc(thread.peer.name)}</strong><span>${timeLabel(thread.lastMessage.created_at)}</span></div>
        <small>${thread.peer.username ? `@${esc(thread.peer.username)} • ` : ''}ур. ${thread.peer.level || 1}</small>
        <p>${esc(thread.lastMessage.text || '')}</p>
      </button>`).join('')
    : '<div class="empty-state compact">Личных переписок пока нет.</div>';

  els.chatUserSearchResults.innerHTML = searchResults.length
    ? searchResults.map((user) => `
      <button class="chat-user-btn" data-peer="${user.id}">
        <strong>${esc(user.name)}</strong><span>${user.username ? '@' + esc(user.username) : 'без username'}</span><small>ур. ${user.level || 1} • ${fmt(user.points || 0)} очков</small>
      </button>`).join('')
    : '<div class="empty-state compact">Игроки не найдены.</div>';

  const title = state.chat.mode === 'direct'
    ? (state.chat.peer?.name || 'Личная переписка')
    : (channels.find((item) => item.key === state.chat.channel)?.title || 'Общий канал');
  const subtitle = state.chat.mode === 'direct'
    ? `${state.chat.peer?.username ? '@' + state.chat.peer.username + ' • ' : ''}Личные сообщения видите только вы вдвоём`
    : 'Канал синхронизирован для всех игроков';
  els.chatTitle.textContent = title;
  els.chatSubtitle.textContent = subtitle;
  if (els.chatMessageInput) els.chatMessageInput.placeholder = state.chat.mode === 'direct' ? `Сообщение для ${title}...` : `Написать в канал «${title}»...`;

  els.chatMessageList.innerHTML = state.chatMessages.length
    ? state.chatMessages.map((message) => {
      const mine = Number(message.sender?.id || message.from_user_id) === Number(state.chatBootstrap?.currentUserId || 0);
      return `
        <div class="chat-message ${mine ? 'mine' : ''}">
          <div class="chat-message-head"><strong>${esc(message.sender?.name || 'Игрок')}</strong><span>${timeLabel(message.created_at)}</span></div>
          <div class="chat-message-body">${esc(message.text)}</div>
        </div>`;
    }).join('')
    : '<div class="empty-state">Сообщений пока нет. Начни разговор первым.</div>';

  if (scrollToBottom) els.chatMessageList.scrollTop = els.chatMessageList.scrollHeight + 9999;
}

async function openChatTabInitial() {
  if (!state.chatBootstrap) await loadChatBootstrap();
  if (state.chat.mode === 'direct' && state.chat.peerId) await loadDirectMessages(state.chat.peerId);
  else await loadChannelMessages(state.chat.channel || 'general');
  startChatPolling();
}

async function onSendChatMessage() {
  const text = (els.chatMessageInput?.value || '').trim();
  if (!text) return;
  try {
    if (state.chat.mode === 'direct') {
      if (!state.chat.peerId) throw new Error('Сначала выбери собеседника.');
      const result = await api('/api/chat/direct', { method: 'POST', body: JSON.stringify({ peerId: state.chat.peerId, text }) });
      state.chatMessages = result.messages || [];
      if (result.threads && state.chatBootstrap) state.chatBootstrap.threads = result.threads;
    } else {
      const result = await api('/api/chat/channel', { method: 'POST', body: JSON.stringify({ channel: state.chat.channel || 'general', text }) });
      state.chatMessages = result.messages || [];
    }
    if (els.chatMessageInput) els.chatMessageInput.value = '';
    renderChat(true);
    loadChatBootstrap().catch(() => {});
  } catch (e) {
    showToast(e.message, true);
  }
}

function translateTx(type) {
  return ({
    click: 'Клик', passive_income: 'Пассив', daily_claim: 'Daily', upgrade_buy: 'Улучшение', talent_buy: 'Талант', cosmetic_buy: 'Косметика',
    mutation_equip: 'Экипировка мутации', mutation_level: 'Уровень мутации', mutation_star: 'Звёздный ранг', mutation_craft: 'Крафт', dungeon_start: 'Старт подземелья', dungeon_clear: 'Победа', dungeon_fail: 'Поражение', dungeon_abandon: 'Побег',
    chest_open: 'Открытие сундука', withdraw_request: 'Вывод', stars_purchase: 'Stars', weekly_claim: 'Недельная награда', referral_join: 'Пришёл по рефералке', referral_reward: 'Реферальная награда',
  }[type] || type);
}

function applyMushroomSkin(profile) {
  const colorRarity = state.data?.mutations?.list?.find((item) => item.key === profile.activeMutationColor)?.rarity || 'common';
  const mutClasses = [
    profile.activeMutationHat ? 'mut-hat' : '',
    profile.activeMutationStem ? 'mut-stem' : '',
    profile.activeMutationScent ? 'mut-scent' : '',
    profile.activeMutationPremium ? 'mut-premium' : '',
    profile.activeMutationColor ? `color-${colorRarity}` : '',
  ].filter(Boolean).join(' ');
  els.mushroomBtn.className = `mushroom-button skin-${profile.activeSkin} hat-${profile.activeHat} aura-${profile.activeAura} trail-${profile.activeTrail} ${mutClasses}`;
  els.appShell.className = `app-shell bg-${profile.activeBackground}`;
}

function getAppearanceBundle(profile, cosmetics = [], premiumStore = []) {
  const cosmeticMap = new Map();
  [...cosmetics, ...premiumStore].forEach((item) => {
    const key = item.key || item.grant?.cosmetic;
    if (key) cosmeticMap.set(key, item);
  });
  const active = {
    skin: cosmeticMap.get(profile.activeSkin),
    hat: cosmeticMap.get(profile.activeHat),
    aura: cosmeticMap.get(profile.activeAura),
    background: cosmeticMap.get(profile.activeBackground),
    trail: cosmeticMap.get(profile.activeTrail),
  };
  const main = active.skin || active.hat || active.aura || { name: 'Лесной росток', previewImage: '/assets/mushroom-base.png', bonusText: 'Базовый образ гриба.' };
  return { active, main };
}

function renderAppearancePreview(profile, cosmetics = [], premiumStore = []) {
  const { active, main } = getAppearanceBundle(profile, cosmetics, premiumStore);
  const slots = [
    ['Скин', active.skin],
    ['Шляпка', active.hat],
    ['Аура', active.aura],
    ['Фон', active.background],
    ['Шлейф', active.trail],
  ];
  if (els.mushroomPreviewName) els.mushroomPreviewName.textContent = main.name || 'Лесной росток';
  if (els.mushroomPreviewImage) {
    els.mushroomPreviewImage.src = main.previewImage || '/assets/mushroom-base.png';
    els.mushroomPreviewImage.alt = main.name || 'Текущий образ гриба';
  }
  if (els.equippedCosmetics) {
    els.equippedCosmetics.innerHTML = slots.map(([label, item]) => `<div class="equipped-chip"><span>${label}</span><strong>${item?.name || 'Не выбрано'}</strong></div>`).join('');
  }
  if (els.shopPreviewImage) {
    els.shopPreviewImage.src = main.previewImage || '/assets/mushroom-base.png';
    els.shopPreviewImage.alt = main.name || 'Предпросмотр косметики';
  }
  if (els.shopPreviewTitle) els.shopPreviewTitle.textContent = main.name || 'Лесной росток';
  if (els.shopPreviewText) els.shopPreviewText.textContent = main.bonusText || 'Выбери или надень косметику, чтобы обновить внешний вид гриба.';
}

function renderWheelLabels() {
  if (!state.data?.wheelSegments) return;
  els.wheel.querySelectorAll('.wheel-label').forEach((node) => node.remove());
  const step = 360 / state.data.wheelSegments.length;
  state.data.wheelSegments.forEach((segment, index) => {
    const label = document.createElement('div');
    label.className = 'wheel-label';
    label.textContent = segment.label;
    label.style.transform = `rotate(${index * step + step / 2}deg) translateY(-126px) rotate(90deg)`;
    els.wheel.appendChild(label);
  });
}

function cardStat(label, value, sub) { return `<div class="stat-pill"><span>${label}</span><strong>${value}</strong><small>${sub}</small></div>`; }
function miniCard(label, value) { return `<div class="mini-card"><span>${label}</span><strong>${value}</strong></div>`; }
function starLine(count) { return `${'★'.repeat(Number(count || 0))}${'☆'.repeat(Math.max(0, 3 - Number(count || 0)))}`; }

function mutationCard(item) {
  const equipButton = item.owned
    ? `<button class="${item.equipped ? 'ghost-btn' : 'cta-btn'} equip-mutation" data-mutation="${item.key}">${item.equipped ? 'Надето' : 'Экипировать'}</button>`
    : '<button class="ghost-btn" disabled>Не получено</button>';
  const levelButton = item.owned
    ? `<button class="${item.nextLevelCost ? 'ghost-btn' : 'ghost-btn'} mutation-level" data-mutation="${item.key}" ${item.nextLevelCost ? '' : 'disabled'}>${item.nextLevelCost ? `Lvl +1 • ${fmt(item.nextLevelCost)}` : 'Лимит уровня'}</button>`
    : '';
  const starButton = item.owned
    ? `<button class="${item.nextStarCost && item.duplicates >= item.nextStarCost.copies ? 'cta-btn' : 'ghost-btn'} mutation-star" data-mutation="${item.key}" ${item.nextStarCost ? '' : 'disabled'}>${item.nextStarCost ? `★ ↑ • ${item.nextStarCost.copies} dup` : 'MAX ★'}</button>`
    : '';
  const effectLines = (item.effectSummary || []).map((line) => `<li>${line}</li>`).join('');
  return `
    <div class="mutation-card ${item.equipped ? 'equipped' : ''} ${!item.owned ? 'locked' : ''}">
      <div class="meta-row"><span class="tag-chip">${item.icon} ${item.slotName}</span><span class="status-chip">${item.rarityLabel}</span></div>
      <h4>${item.name}</h4>
      <p>${item.description}</p>
      <div class="mutation-progress-line"><strong>Ур. ${item.level || 0}/${item.maxLevel || 0}</strong><span>${item.owned ? starLine(item.stars) : '☆☆☆'}</span><small>${item.owned ? `сила бонуса +${fmt(item.scaledPower)}%` : item.lockedReason}</small></div>
      <div class="muted small">${item.skill ? `Навык: ${item.skill}` : item.visualHint || item.lockedReason}</div>
      <div class="muted small">Эффекты: ${(item.effectTags || []).map((tag) => EFFECT_LABELS[tag] || tag).join(' • ')}</div>
      <ul class="mutation-details">${effectLines}</ul>
      <div class="muted small">${item.count > 1 ? `Копий: ${item.count} • дубликаты: ${item.duplicates}` : (item.owned ? 'В коллекции' : 'Не открыто')}</div>
      <div class="mutation-actions">${equipButton}${levelButton}${starButton}</div>
    </div>`;
}

function storeCard(item, type = 'stars') {
  const reqText = (item.unlockRequirements || []).map((entry) => `${entry.ok ? '✓' : '•'} ${entry.text}`).join(' · ');
  const blockedByProgress = type === 'cosmetic' && !item.owned && item.unlockedByProgress === false;
  const preview = item.previewImage || '/assets/mushroom-base.png';
  const isPremium = item.currency === 'stars' || item.grant?.cosmetic;
  const kindIcon = ({ battle_pass: '🎟️', pet: '🥚', currency: '🍄', bonus: '✨', dungeon: '🗝️', talent: '🌿', chest: '📦', cosmetic: '👑' }[item.kind] || '⭐');
  const accentLabel = item.badge || item.category || item.source || 'Набор';
  const footerLabel = item.owned ? 'Уже есть в коллекции' : (type === 'cosmetic' ? `${fmt(item.price || 0)} спор` : `${item.starsAmount || '—'} Stars`);
  const action = item.owned
    ? `<button class="ghost-btn equip-cosmetic" data-item="${item.grant?.cosmetic || item.key}">${item.equipped ? 'Надето' : 'Надеть'}</button>`
    : blockedByProgress
      ? `<button class="ghost-btn" disabled>Откроется позже</button>`
      : `<button class="cta-btn ${type === 'cosmetic' ? 'buy-cosmetic' : 'buy-stars'}" data-${type === 'cosmetic' ? 'item' : 'sku'}="${type === 'cosmetic' ? item.key : item.sku}">${type === 'cosmetic' ? `Купить за ${fmt(item.price || 0)}` : `Получить за ${item.starsAmount} ⭐`}</button>`;
  return `
    <div class="store-card ${isPremium ? 'premium' : ''} ${blockedByProgress ? 'locked' : ''} store-card-redesign kind-${item.kind || type}">
      <div class="store-ribbon">${esc(accentLabel)}</div>
      <div class="top">
        <div class="copy">
          <div class="meta-row">
            <span class="tag-chip">${kindIcon} ${esc(item.kind || type)}</span>
            <span class="status-chip">${esc(item.rarity || item.kind || (type === 'cosmetic' ? 'cosmetic' : 'stars'))}</span>
          </div>
          <h4>${esc(item.title || item.name)}</h4>
          <p>${esc(item.description || item.bonusText || '')}</p>
          ${item.bonusText && item.description !== item.bonusText ? `<div class="store-perk-line">${esc(item.bonusText)}</div>` : ''}
          ${reqText ? `<div class="muted small unlock-line">${reqText}</div>` : ''}
        </div>
        <div class="store-thumb ${isPremium ? 'premium-art' : ''}"><img src="${preview}" alt="${esc(item.title || item.name)}" /></div>
      </div>
      <div class="store-footer">
        <div class="store-price-stack">
          <span class="muted">${footerLabel}</span>
          ${item.starsAmount ? `<strong class="stars-accent">${item.starsAmount} ⭐</strong>` : ''}
        </div>
        ${action}
      </div>
    </div>`;
}

function chestCard(item) {
  const poolLabel = item.family === 'astral' ? 'Лунная линия' : 'Трофей Грибницы';
  return `
    <div class="store-card ${item.count ? '' : 'locked'} chest-family-${item.family}">
      <div class="top"><div><div class="meta-row"><span class="tag-chip">${item.icon} ${item.name}</span><span class="status-chip">${item.count} шт.</span></div><h4>${poolLabel}</h4><p>Открой панель i, чтобы посмотреть текущие проценты выпадения с учётом удачи и pity.</p></div></div>
      <div class="store-footer"><span class="muted">${item.family === 'astral' ? 'Отдельный пул редких мутаций' : 'Чем лучше сундук, тем выше редкость'}</span><div class="inline-actions"><button class="ghost-btn tiny info-btn show-chest-info" data-chest="${item.key}" type="button">i</button><button class="cta-btn open-chest" data-chest="${item.key}" ${item.count ? '' : 'disabled'}>Открыть</button></div></div>
    </div>`;
}

function dungeonEntryCard(item) {
  const start = item.unlocked ? `<button class="cta-btn start-dungeon" data-dungeon="${item.key}" data-tier="${item.nextAvailableTier}">Сложность ${item.nextAvailableTier}</button>` : '<button class="ghost-btn" disabled>Закрыто</button>';
  const replay = item.unlocked && item.highestTier > 0 ? `<button class="ghost-btn start-dungeon" data-dungeon="${item.key}" data-tier="${item.highestTier}">Переиграть ${item.highestTier}</button>` : '';
  const pityNote = item.pityFloor ? ` • pity ${item.pityFloor}+` : '';
  const entryHint = item.key === 'animal-glade' ? 'Безлимитные заходы • награда: банки спор питомцев' : (item.key === 'mycelium' ? 'Открыта со старта • после 2 бесплатных попыток вход по ключам' : '2 бесплатных попытки, затем ключи');
  const runsText = item.key === 'animal-glade' ? '∞' : `${item.runsLeft}/2`;
  const autoBtn = item.key === 'animal-glade' && item.highestTier > 0 ? `<button class="ghost-btn animal-auto-clear">Автозачистка ${item.highestTier}</button>` : '';
  return `<div class="dungeon-entry ${item.unlocked ? '' : 'locked'}"><div class="meta-row"><span class="tag-chip">${item.icon} ${item.name}</span><span class="status-chip">Tier ${item.highestTier}/${item.maxTier}</span></div><h4>${item.description}</h4><p class="muted">${entryHint}</p><p class="muted">Прохождений: ${item.completions || 0} • Попытки: ${runsText}${pityNote}</p><div class="store-footer"><div class="inline-actions"><button class="ghost-btn tiny info-btn show-dungeon-info" data-dungeon="${item.key}" data-tier="${item.nextAvailableTier}" type="button">i</button>${start}</div>${replay}${autoBtn}</div></div>`;
}

function renderSession(session) {
  if (!session) {
    els.dungeonSessionTitle.textContent = 'Нет активного похода';
    els.dungeonSessionWrap.innerHTML = '<div class="empty-state">Запусти Грибную поляну для прямого фарма мутаций или Грибницу для сундуков и roguelite-забега.</div>';
    return;
  }
  els.dungeonSessionTitle.textContent = `${session.dungeonName} • Tier ${session.tier}`;
  if (session.mode === 'clickhunt') {
    const current = session.monsters?.[session.currentIndex] || null;
    els.dungeonSessionWrap.innerHTML = `
      <div class="battle-stats">
        <div class="battle-pill"><span>Сила клика</span><strong>${fmt(session.player.clickDamage || 0)}</strong><small>Монстров ${session.battleIndex}/${session.totalBattles}</small></div>
        <div class="battle-pill boss"><span>${current ? current.name : 'Победа'}</span><strong>${current ? fmt(current.hp) : 0} / ${current ? fmt(current.maxHp) : 0} HP</strong><small>Сложность ${session.tier}</small></div>
      </div>
      <div class="session-hint muted">Кликай по монстру. Здесь работают бонусы силы клика, критов, комбо и усиления подземелий.</div>
      <div class="rogue-actions"><button class="cta-btn animal-hit">Ударить монстра</button></div>
      <div class="battle-log">${session.log.map((line) => `<div class="history-row compact"><small>${line}</small></div>`).join('')}</div>`;
    return;
  }
  if (session.mode === 'match3') {
    els.dungeonSessionWrap.innerHTML = `
      <div class="battle-stats">
        <div class="battle-pill"><span>Игрок</span><strong>${fmt(session.player.hp)} / ${fmt(session.player.maxHp)} HP</strong><small>Мана ${fmt(session.player.mana)} • Щит ${fmt(session.player.shield)}</small></div>
        <div class="battle-pill boss"><span>${session.boss.name}</span><strong>${fmt(session.boss.hp)} / ${fmt(session.boss.maxHp)} HP</strong><small>Яд ${fmt(session.boss.poison || 0)} • Ход ${session.turn}</small></div>
      </div>
      <div class="skill-strip battle">${(session.activeSkills || []).map((skill) => `<button class="ghost-btn dungeon-skill" data-skill="${skill.key}">${skill.icon} ${skill.name} (${skill.manaCost})</button>`).join('') || '<span class="muted">Открой магические мутации для навыков.</span>'}</div>
      <div class="board-grid">${session.board.flatMap((row, r) => row.map((cell, c) => `<button class="board-cell ${cell}${state.selectedCell && state.selectedCell.row === r && state.selectedCell.col === c ? ' selected' : ''}" data-row="${r}" data-col="${c}">${SYMBOLS[cell]}</button>`)).join('')}</div>
      <div class="session-hint muted">Меняй соседние клетки. Мечи бьют, мана заряжает навыки, щиты держат удар, яд и лечение работают по ходу боя.</div>
      <div class="battle-log">${session.log.map((line) => `<div class="history-row compact"><small>${line}</small></div>`).join('')}</div>`;
    return;
  }
  const actionButtons = session.phase === 'battle'
    ? `<div class="rogue-actions"><button class="cta-btn rogue-action" data-action="strike">Атаковать</button><button class="ghost-btn rogue-action" data-action="guard">Защититься</button></div>`
    : `<div class="rogue-actions">${(session.rewardChoices || []).map((choice) => `<button class="cta-btn rogue-reward" data-reward="${choice.id}">${choice.title}<small>${choice.text}</small></button>`).join('')}</div>`;
  els.dungeonSessionWrap.innerHTML = `
    <div class="battle-stats">
      <div class="battle-pill"><span>Гриб</span><strong>${fmt(session.player.hp)} / ${fmt(session.player.maxHp)} HP</strong><small>ATK ${fmt(session.player.attack)} • DEF ${fmt(session.player.defense)} • Crit ${pct(session.player.critChance)} • Combo ${pct(session.player.comboChance)} • Block ${pct(session.player.blockChance)}</small></div>
      <div class="battle-pill boss"><span>${session.enemy.name}</span><strong>${fmt(session.enemy.hp)} / ${fmt(session.enemy.maxHp)} HP</strong><small>Схватка ${session.battleIndex}/${session.totalBattles}${session.enemy.isBoss ? ' • Босс' : ''}</small></div>
    </div>
    <div class="session-hint muted">После каждой победы ты выбираешь 1 усиление. Перед финальным боссом здоровье полностью восстанавливается в колодце.</div>
    ${actionButtons}
    <div class="battle-log">${session.log.map((line) => `<div class="history-row compact"><small>${line}</small></div>`).join('')}</div>`;
}


function renderSceneMenu() {
  if (!els.sceneMenuList) return;
  const items = els.tabs.filter((button) => !button.classList.contains('role-hidden'));
  els.sceneMenuList.innerHTML = items.map((button) => `<button class="ghost-btn scene-menu-item ${button.dataset.tab === state.activeTab ? 'active' : ''}" data-tab="${button.dataset.tab}">${button.innerHTML}</button>`).join('');
}

function refreshLiveCounters() {
  if (!state.data?.profile || !state.data?.stats) return;
  cancelAnimationFrame(state.liveCountersRaf || 0);
  state.liveCountersRaf = requestAnimationFrame(() => {
    const { profile, stats } = state.data;
    if (els.heroStats) {
      const cards = els.heroStats.querySelectorAll('.mini-card strong, .mini-card .big');
      if (cards.length >= 4) {
        cards[0].textContent = fmt(profile.points);
        cards[1].textContent = `${fmt(profile.spores)} спор`;
        cards[2].textContent = `+${fmt(stats.clickPower)}`;
        cards[3].textContent = `${fmt(stats.dungeonPower)} силы`;
      }
    }
    if (els.farmCompactStats) {
      const values = els.farmCompactStats.querySelectorAll('strong');
      if (values.length >= 5) {
        values[0].textContent = `${fmt(stats.passivePerSec)}/сек`;
        values[3].textContent = fmt(profile.spores);
        values[4].textContent = fmt(profile.talentPoints || 0);
      }
    }
    if (els.pointsSummary && state.activeTab === 'profile') {
      const pointNode = els.pointsSummary.querySelector('[data-live-points] strong');
      if (pointNode) pointNode.textContent = fmt(profile.points);
    }
  });
}

function renderPetsTab() {
  const { pets } = resolvedData();
  if (!els.petsSummary) return;
  const active = (pets.pets || []).find((item) => item.isActive);
  els.petsSummary.textContent = `Яиц ${fmt(pets.eggs || 0)} • Банок спор ${fmt(pets.sporeJars || 0)} • Активный: ${active ? active.name : 'нет'}`;
  if (els.petFreeEggsBtn) els.petFreeEggsBtn.disabled = !pets.freeClaimAvailable;
  if (els.petHatchBtn) els.petHatchBtn.disabled = Number(pets.eggs || 0) <= 0;
  if (els.petsResourceGrid) els.petsResourceGrid.innerHTML = [
    miniCard('Яйца', fmt(pets.eggs || 0)),
    miniCard('Банки спор', fmt(pets.sporeJars || 0)),
    miniCard('Бесплатно', pets.freeClaimAvailable ? 'Готово' : 'Получено'),
    miniCard('Авто-поляна', `Tier ${fmt(pets.lastAnimalTier || 0)}`),
  ].join('');
  if (els.petsList) els.petsList.innerHTML = (pets.pets || []).length ? pets.pets.map((pet) => `
    <div class="upgrade-card ${pet.isActive ? 'leveled' : ''}">
      <div class="top"><div><div class="meta-row"><span class="tag-chip">${pet.icon} ${pet.name}</span><span class="status-chip">${pet.rarityLabel} • ур. ${pet.level}/${pet.maxLevel}</span></div><h4>${pet.abilityName}</h4><p>${pet.abilityDescription}</p><p class="muted">${(pet.bonusSummary || []).join(' • ')}</p><div class="muted small">Аффиксы: ${(pet.affixes || []).map((a) => a.name).join(', ') || 'нет'}</div></div><div class="inline-actions"><button class="ghost-btn tiny pet-equip" data-pet="${pet.id}" ${pet.isActive ? 'disabled' : ''}>Активировать</button><button class="cta-btn tiny pet-level" data-pet="${pet.id}" ${pet.nextLevelCost ? '' : 'disabled'}>${pet.nextLevelCost ? `Ур. за ${pet.nextLevelCost} 🫙` : 'MAX'}</button></div></div>
    </div>`).join('') : '<div class="empty-state">Открой первое яйцо, чтобы получить питомца.</div>';
  if (els.petBreedA) {
    const options = ['<option value="">Родитель A</option>', ...(pets.pets || []).map((pet) => `<option value="${pet.id}">${pet.icon} ${pet.name} • ур.${pet.level}</option>`)].join('');
    const prev = els.petBreedA.value;
    els.petBreedA.innerHTML = options;
    if (prev) els.petBreedA.value = prev;
  }
  if (els.petBreedB) {
    const options = ['<option value="">Родитель B</option>', ...(pets.pets || []).map((pet) => `<option value="${pet.id}">${pet.icon} ${pet.name} • ур.${pet.level}</option>`)].join('');
    const prev = els.petBreedB.value;
    els.petBreedB.innerHTML = options;
    if (prev) els.petBreedB.value = prev;
  }
  if (els.petAffixList) els.petAffixList.innerHTML = (pets.affixes || []).map((affix) => `<div class="store-card"><div class="top"><div><div class="meta-row"><span class="tag-chip">${affix.name}</span></div><h4>${affix.description}</h4><p>${(affix.effectSummary || []).join(' • ')}</p></div></div></div>`).join('');
}


function renderArenaTab() {
  const data = resolvedData();
  const arena = data.arena || {};
  if (!els.arenaSummary || !arena.league) return;
  const stage = arena.stage || {};
  els.arenaSummary.textContent = `${arena.league.badge || ''} ${arena.league.name || 'Лига'} • рейтинг ${fmt(arena.rating || 0)}`;
  if (els.arenaStatGrid) els.arenaStatGrid.innerHTML = [
    miniCard('Рейтинг', fmt(arena.rating || 0)),
    miniCard('Лига', `${arena.league.badge || ''} ${arena.league.name || '—'}`),
    miniCard('Этап', stage.restDay ? 'Выходной' : (stage.name || 'Активен')),
    miniCard('Бои сегодня', `${fmt(arena.freeLeft || 0)}/${fmt(arena.dailyFreeFights || 0)}`),
    miniCard('За ключи', `${fmt(arena.extraLeft || 0)}/${fmt(arena.maxExtraFightsFromKeys || 0)}`),
    miniCard('Класс', `${arena.battleClass?.icon || ''} ${arena.battleClass?.name || '—'}`),
  ].join('');
  if (els.arenaStageBox) els.arenaStageBox.innerHTML = `<div class="history-row ${arena.restDay ? 'rest-day' : 'active-stage'}"><div><strong>${arena.restDay ? 'Сегодня выходной арены' : esc(stage.name || 'Этап арены')}</strong><small>${arena.restDay ? 'В четверг бои закрыты: можно менять защиту и готовить класс.' : `Этап длится 3 дня • до ${stage.endsAt ? new Date(stage.endsAt).toLocaleString('ru-RU') : 'конца этапа'}`}</small></div><span class="status-chip">${arena.attackedTodayCount || 0} атак сегодня</span></div>`;
  if (els.arenaClassList) els.arenaClassList.innerHTML = (arena.battleClasses || []).map((item) => `
    <button class="class-card ${arena.battleClass?.key === item.key ? 'active' : ''}" data-arena-class="${esc(item.key)}">
      <span>${esc(item.icon || '🍄')}</span><strong>${esc(item.name)}</strong><small>${esc(item.description || '')}</small>
    </button>`).join('');
  const defenseClass = arena.defense?.class || arena.battleClass || {};
  if (els.arenaDefenseList) els.arenaDefenseList.innerHTML = `
    <div class="defense-row"><label>Класс защиты</label><select class="input" id="arena-defense-class-select">${(arena.battleClasses || []).map((item) => `<option value="${esc(item.key)}" ${defenseClass.key === item.key ? 'selected' : ''}>${esc(item.icon || '')} ${esc(item.name)}</option>`).join('')}</select></div>
    <div class="defense-row"><label>Тактика</label><select class="input" id="arena-defense-tactic-select">${(arena.defenseTactics || []).map((item) => `<option value="${esc(item.key)}" ${arena.defense?.tactic?.key === item.key ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select></div>
    <button class="cta-btn" id="arena-defense-save">Сохранить защиту</button>
    <div class="muted small">Текущая защита: ${esc(defenseClass.name || '—')} • ${esc(arena.defense?.tactic?.name || '—')}</div>`;
  if (els.arenaFightBtn) {
    els.arenaFightBtn.disabled = !arena.canFightFree;
    els.arenaFightBtn.textContent = arena.restDay ? 'Выходной арены' : (arena.canFightFree ? 'Начать бой' : 'Бесплатные бои закончились');
  }
  if (els.arenaKeyFightBtn) {
    els.arenaKeyFightBtn.disabled = !arena.canFightWithKey;
    els.arenaKeyFightBtn.textContent = arena.canFightWithKey ? 'Бой за ключ' : 'Ключевой бой недоступен';
  }
  if (els.arenaLeagueList) els.arenaLeagueList.innerHTML = (arena.leagues || []).map((league) => `
    <div class="history-row arena-league ${league.current ? 'active' : ''}">
      <div><strong>${league.badge || ''} ${league.name}</strong><small>от ${fmt(league.minRating)} рейтинга • победа ${fmt(league.winRewardPreview)} • поражение ${fmt(league.lossRewardPreview)}</small></div>
      <span class="status-chip">×${Number(league.rewardMultiplier || 1).toFixed(2)}</span>
    </div>`).join('');
  const last = (arena.history || [])[0];
  if (els.arenaLog) {
    els.arenaLog.innerHTML = last ? `
      <div class="history-row compact"><small>${last.won ? 'Победа' : 'Поражение'} против ${esc(last.enemy?.name || 'соперника')} • ${last.reward} спор • рейтинг ${last.ratingDelta > 0 ? '+' : ''}${last.ratingDelta}</small></div>
      ${(last.log || []).map((line) => `<div class="history-row compact"><small>${esc(line)}</small></div>`).join('')}` : '<div class="empty-state">Проведи первый бой на арене.</div>';
  }
  if (els.arenaHistory) els.arenaHistory.innerHTML = (arena.history || []).length ? arena.history.map((fight) => `
    <div class="history-row">
      <div><strong>${fight.won ? 'Победа' : 'Поражение'} • ${esc(fight.enemy?.name || 'соперник')}</strong><small>${esc(fight.leagueName || '')} • ${fight.entryType === 'key' ? 'за ключ' : 'бесплатно'} • ${new Date(fight.createdAt).toLocaleString('ru-RU')}</small></div>
      <span class="status-chip">${fight.reward} спор • ${fight.ratingDelta > 0 ? '+' : ''}${fight.ratingDelta}</span>
    </div>`).join('') : '<div class="empty-state">История боёв появится здесь.</div>';
  if (els.arenaDefenseLog) els.arenaDefenseLog.innerHTML = (arena.defense?.log || []).length ? (arena.defense.log || []).slice().reverse().map((row) => `
    <div class="history-row"><div><strong>${row.won ? 'Защита удержалась' : 'Защита проиграла'}</strong><small>Атаковал ${esc(row.attackerName || 'грибник')} • ${new Date(row.createdAt).toLocaleString('ru-RU')}</small></div><span class="status-chip">${row.ratingDelta > 0 ? '+' : ''}${row.ratingDelta}</span></div>`).join('') : '<div class="empty-state">Когда тебя атакуют, лог появится здесь.</div>';
}


function renderActivePetOrbit() {
  if (!els.activePetOrbit) return;
  const pets = resolvedData().pets || {};
  const active = (pets.pets || []).find((item) => item.isActive || item.id === resolvedData().profile.activePetId);
  if (!active) {
    els.activePetOrbit.innerHTML = '<span class="pet-empty-dot">?</span>';
    els.activePetOrbit.classList.add('empty');
    els.activePetOrbit.title = 'Активный питомец не выбран';
    return;
  }
  els.activePetOrbit.classList.remove('empty');
  els.activePetOrbit.title = `${active.name} • ур. ${active.level}`;
  els.activePetOrbit.innerHTML = `<span class="pet-orbit-glow"></span><span class="pet-orbit-icon">${esc(active.icon || '🐾')}</span><small>${esc(active.name)}</small>`;
}

function renderArtifactShowcase() {
  if (!els.artifactShowcase) return;
  const data = resolvedData();
  const artifacts = (data.artifacts && data.artifacts.length ? data.artifacts : (data.mutations?.list || []).filter((item) => item.slot === 'premium')) || [];
  els.artifactShowcase.innerHTML = artifacts.length ? artifacts.map((item) => `
    <div class="artifact-card ${item.owned ? 'owned' : ''} ${item.key === data.profile.activeMutationPremium ? 'active' : ''}">
      <div class="artifact-icon">${esc(item.icon || '💠')}</div>
      <div><div class="meta-row"><span class="tag-chip">${esc(item.rarityLabel || item.rarity || 'artifact')}</span>${item.owned ? '<span class="status-chip">Получен</span>' : '<span class="status-chip">Событие</span>'}</div><h4>${esc(item.name)}</h4><p>${esc(item.description || '')}</p><small>${(item.bonusSummary || []).map(esc).join(' • ')}</small></div>
      ${item.owned ? `<button class="ghost-btn tiny equip-mutation" data-mutation="${esc(item.key)}">${item.key === data.profile.activeMutationPremium ? 'Активен' : 'Надеть'}</button>` : ''}
    </div>`).join('') : '<div class="empty-state">Артефакты появятся здесь после событий и premium battle pass.</div>';
}

function renderBattlePass() {
  if (!els.battlePassCard) return;
  const pass = resolvedData().battlePass || {};
  const pctValue = Math.round(Math.min(1, Number(pass.progress || 0)) * 100);
  if (els.battlePassSummary) els.battlePassSummary.textContent = `${fmt(pass.points || 0)}/${fmt(pass.finalPoints || 95)} очков • ${pass.premiumUnlocked ? 'Premium открыт' : 'Premium закрыт'}`;
  const artifact = pass.finalArtifact || {};
  els.battlePassCard.innerHTML = `
    <div class="battle-pass-hero">
      <div class="artifact-icon mega">${esc(artifact.icon || '🎪')}</div>
      <div><div class="meta-row"><span class="tag-chip">Уникальное мероприятие</span><span class="status-chip">финал ${fmt(pass.finalPoints || 95)} очк.</span></div><h4>${esc(artifact.name || 'Корона Спорового Карнавала')}</h4><p>${esc(artifact.description || pass.description || '')}</p><small>${(artifact.bonusSummary || []).map(esc).join(' • ')}</small></div>
    </div>
    <div class="progress-line"><span>Прогресс battle pass</span><strong>${pctValue}%</strong></div>
    <div class="progress"><div class="progress-fill" style="width:${pctValue}%"></div></div>
    <div class="battle-pass-rewards">
      <div><strong>Free финал</strong><small>${esc(pass.freeRewardText || '')}</small><button class="${pass.canClaimFree ? 'cta-btn' : 'ghost-btn'} battle-pass-claim" data-track="free" ${pass.canClaimFree ? '' : 'disabled'}>${pass.freeClaimed ? 'Получено' : 'Забрать'}</button></div>
      <div><strong>Premium финал</strong><small>${esc(pass.premiumRewardText || '')}</small><button class="${pass.canClaimPremium ? 'cta-btn' : 'ghost-btn'} battle-pass-claim" data-track="premium" ${pass.canClaimPremium ? '' : 'disabled'}>${pass.premiumClaimed ? 'Получено' : (pass.premiumUnlocked ? 'Забрать' : 'Открой в Stars')}</button></div>
    </div>`;
}

function render() {
  if (!state.data) return;
  const { profile, stats, upgrades, talents, mutations, dungeons, chests, weekly, referrals, articles, transactions, leaderboard, economy, starStore, cosmetics, arena, battlePass, artifacts, pets } = resolvedData();
  renderCoreFromState();

  els.upgradeList.innerHTML = upgrades.map((u) => `<div class="upgrade-card ${u.level > 0 ? 'leveled' : ''}"><div class="top"><div><div class="meta-row"><span class="tag-chip">${u.icon} ${u.name}</span><span class="status-chip">ур. ${u.level}</span></div><h4>${u.description}</h4><p class="muted">Следующий уровень: ${fmt(u.nextCost)} спор</p></div><button class="cta-btn upgrade-buy" data-upgrade="${u.key}">Купить</button></div></div>`).join('');

  if (els.talentSummary) els.talentSummary.textContent = `Свободно ${fmt(talents.available || 0)} • вложено ${fmt(talents.spent || 0)} из ${fmt(talents.earned || 0)}`;
  if (els.talentBranches) els.talentBranches.innerHTML = (talents.branches || []).map((branch) => `
    <div class="talent-branch">
      <div class="section-head compact"><div><p class="eyebrow">${branch.name}</p><h3>${branch.description}</h3></div></div>
      <div class="talent-node-list">${(branch.nodes || []).map((node) => `
        <div class="talent-node ${node.isUnlocked ? '' : 'locked'}">
          <div><strong>${node.name}</strong><small>${node.description}</small></div>
          <div class="meta-row"><span class="status-chip">${node.level}/${node.maxLevel}</span><button class="${node.isUnlocked && node.level < node.maxLevel && (talents.available || 0) > 0 ? 'cta-btn' : 'ghost-btn'} tiny buy-talent" data-node="${node.key}" ${node.isUnlocked && node.level < node.maxLevel && (talents.available || 0) > 0 ? '' : 'disabled'}>+1</button></div>
        </div>`).join('')}</div>
    </div>`).join('');

  const slotFieldMap = { hat: profile.activeMutationHat, color: profile.activeMutationColor, stem: profile.activeMutationStem, scent: profile.activeMutationScent, premium: profile.activeMutationPremium };
  els.mutationSummary.textContent = `${mutations.list.filter((m) => m.owned).length}/${mutations.list.length} собрано • ${mutations.totalStars || 0}★ суммарно`;
  if (els.mutationEffectFilter && !els.mutationEffectFilter.dataset.ready) {
    els.mutationEffectFilter.innerHTML = ['<option value="all">Все эффекты</option>', ...(mutations.availableEffectTags || []).map((tag) => `<option value="${tag}">${EFFECT_LABELS[tag] || tag}</option>`)].join('');
    els.mutationEffectFilter.dataset.ready = '1';
  }
  if (els.mutationQuickFilters) {
    const quick = ['crit', 'combo', 'click', 'afk', 'magic', 'roguelite', 'boss', 'chest'];
    els.mutationQuickFilters.innerHTML = ['all', ...quick].map((tag) => `<button class="ghost-btn quick-filter ${state.mutationFilters.effect === tag || (tag === 'all' && state.mutationFilters.effect === 'all') ? 'active' : ''}" data-effect="${tag === 'all' ? 'all' : tag}">${tag === 'all' ? 'Все' : (EFFECT_LABELS[tag] || tag)}</button>`).join('');
  }
  if (els.mutationSlotQuickFilters) {
    const slotItems = [['all','Все слоты'], ['hat','Шляпка'], ['color','Цвет'], ['stem','Ножка'], ['scent','Запах'], ['premium','Артефакт']];
    els.mutationSlotQuickFilters.classList.add('secondary');
    els.mutationSlotQuickFilters.innerHTML = slotItems.map(([slot,label]) => `<button class="ghost-btn quick-slot ${state.mutationFilters.slot === slot ? 'active' : ''}" data-slot="${slot}">${label}</button>`).join('');
  }
  if (els.mutationStateQuickFilters) {
    const stateItems = [['all','Все'], ['owned','Полученные'], ['locked','Закрытые']];
    els.mutationStateQuickFilters.classList.add('secondary');
    els.mutationStateQuickFilters.innerHTML = stateItems.map(([value,label]) => `<button class="ghost-btn quick-state ${state.mutationFilters.ownership === value ? 'active' : ''}" data-state="${value}">${label}</button>`).join('');
  }
  if (els.mutationSlotFilter) els.mutationSlotFilter.value = state.mutationFilters.slot;
  if (els.mutationEffectFilter) els.mutationEffectFilter.value = state.mutationFilters.effect;
  if (els.mutationRarityFilter) els.mutationRarityFilter.value = state.mutationFilters.rarity;
  if (els.mutationSourceFilter) els.mutationSourceFilter.value = state.mutationFilters.source;
  if (els.mutationSortFilter) els.mutationSortFilter.value = state.mutationFilters.sort;
  if (els.mutationSearch) els.mutationSearch.value = state.mutationFilters.search;
  els.mutationSlots.innerHTML = mutations.slots.map((slot) => {
    const active = mutations.list.find((item) => item.key === slotFieldMap[slot.key]);
    return `<div class="slot-card"><span class="slot-label">${slot.name}</span><strong>${active ? `${active.icon} ${active.name}` : 'Пусто'}</strong><small>${active ? `${active.description} • Ур. ${active.level}/${active.maxLevel} • ${starLine(active.stars)}` : 'Заполни слот подходящей мутацией.'}</small></div>`;
  }).join('');
  els.mutationSkills.innerHTML = mutations.activeSkills.length ? mutations.activeSkills.map((skill) => `<div class="skill-chip"><strong>${skill.icon} ${skill.name}</strong><span>${skill.description}</span></div>`).join('') : '<div class="premium-empty">Магические навыки открываются редкими мутациями.</div>';
  els.craftGrid.innerHTML = Object.entries(mutations.duplicatePoolByRarity).filter(([rarity]) => rarity !== 'mythic').map(([rarity, count]) => `<div class="mini-card craft-card"><span>${rarity}</span><strong>${fmt(count)}/10</strong><button class="${count >= 10 ? 'cta-btn' : 'ghost-btn'} craft-mutation" data-rarity="${rarity}" ${count >= 10 ? '' : 'disabled'}>Скрафтить</button></div>`).join('');
  const visibleMutations = filteredMutations(mutations.list);
  if (els.mutationResultsCount) els.mutationResultsCount.textContent = `Показано ${visibleMutations.length} из ${mutations.list.length} мутаций • Поляна epic pity ${economy.pity?.meadowEpicMisses || 0}/${economy.pityThresholds?.meadow?.epic || 0} • сундуки legendary pity ${economy.pity?.chestLegendaryMisses || 0}/${economy.pityThresholds?.chest?.legendary || 0}`; 
  const grouped = visibleMutations.reduce((acc, item) => {
    const key = `${item.slotName} • ${item.rarityLabel}`;
    acc[key] ||= [];
    acc[key].push(item);
    return acc;
  }, {});
  els.mutationGroups.innerHTML = Object.keys(grouped).length
    ? Object.entries(grouped).map(([title, items]) => `<div class="mutation-group top-gap"><div class="section-head compact"><h3>${title}</h3></div><div class="store-grid">${items.map(mutationCard).join('')}</div></div>`).join('')
    : '<div class="empty-state">По этому фильтру мутации не найдены.</div>';

  renderPetsTab();
  renderArenaTab();
  renderActivePetOrbit();
  renderArtifactShowcase();
  renderBattlePass();
  els.dungeonMeta.textContent = `Поляна животных: tier ${fmt(resolvedData().pets.lastAnimalTier || 0)} • Поляна: ${dungeons.runsLeft.meadow}/${economy.dungeonDailyRuns} • Грибница: ${dungeons.runsLeft.mycelium}/${economy.dungeonDailyRuns} • Ключи: ${dungeons.keys}`;
  els.dungeonEntryList.innerHTML = dungeons.entries.map(dungeonEntryCard).join('');
  renderSession(dungeons.session);

  els.chestsList.innerHTML = chests.list.map(chestCard).join('');
  const chestGroups = {
    'Уникальные мутации Грибницы': mutations.list.filter((item) => item.source === 'chest'),
    'Уникальные лунные мутации': mutations.list.filter((item) => item.source === 'astral-chest'),
  };
  els.chestRewardsList.innerHTML = Object.entries(chestGroups).map(([title, items]) => `<div class="mutation-group"><div class="section-head compact"><h3>${title}</h3></div><div class="store-grid">${items.map(mutationCard).join('')}</div></div>`).join('');

  const previewMap = new Map(cosmetics.map((item) => [item.key, item.previewImage]));
  const starsOnly = starStore.filter((item) => item.kind !== 'cosmetic');
  const premiumStore = starStore.filter((item) => item.kind === 'cosmetic').map((item) => ({ ...item, previewImage: previewMap.get(item.grant?.cosmetic) || item.previewImage || '/assets/store-cover-premium.png' }));
  els.starsStore.innerHTML = starsOnly.map((item) => storeCard(item)).join('');
  els.premiumStore.innerHTML = premiumStore.map((item) => storeCard(item)).join('');
  els.eventArtifactsNote.innerHTML = mutations.list.filter((item) => item.slot === 'premium').map((item) => `<div class="artifact-line"><strong>${item.icon} ${item.name}</strong><span>${item.description}</span></div>`).join('');
  els.cosmeticsStore.innerHTML = cosmetics.filter((item) => item.currency === 'spores').map((item) => storeCard(item, 'cosmetic')).join('');
  renderAppearancePreview(profile, cosmetics, premiumStore);

  if (els.weeklySummary) els.weeklySummary.textContent = `${weekly.taskPoints} очков недели`;
  if (els.weeklyMilestones) els.weeklyMilestones.innerHTML = weekly.milestones.map((item) => `<div class="milestone-card ${item.claimed ? 'claimed' : ''}"><div><strong>${fmt(item.points)} очков</strong><small>${esc(item.rewardText)}</small></div><button class="${item.canClaim ? 'cta-btn' : 'ghost-btn'} claim-milestone" data-milestone="${esc(item.key)}" ${item.canClaim ? '' : 'disabled'}>${item.claimed ? 'Получено' : 'Забрать'}</button></div>`).join('');
  if (els.weeklyTasks) els.weeklyTasks.innerHTML = weekly.tasks.map((task) => `<div class="weekly-card ${esc(task.difficulty)}"><div class="meta-row"><span class="tag-chip">${task.difficulty === 'hard' ? 'Сложная' : 'Обычная'}</span><span class="status-chip">+${fmt(task.taskPoints)} очк.</span></div><h4>${esc(task.title)}</h4><p>${esc(task.description)}</p><div class="progress-line"><span>${fmt(task.progress)}/${fmt(task.target)}</span><small>${esc(task.rewardText)}</small></div><div class="progress"><div class="progress-fill" style="width:${Math.min(100, Math.round((task.progress / task.target) * 100))}%"></div></div><div class="store-footer"><span class="muted">${task.claimed ? 'Награда забрана' : (task.canClaim ? 'Готово к получению' : 'В процессе')}</span><button class="${task.canClaim ? 'cta-btn' : 'ghost-btn'} claim-weekly" data-task="${esc(task.key)}" ${task.canClaim ? '' : 'disabled'}>${task.claimed ? 'Получено' : 'Забрать'}</button></div></div>`).join('');

  if (els.referralSummary) els.referralSummary.textContent = `${referrals.completed}/${referrals.totalInvited} доведены до награды`;
  if (els.referralBox) { const event = referrals.event || {}; els.referralBox.innerHTML = `<div class="referral-card"><p>Пригласи друга. Когда он дойдёт до <strong>${fmt(referrals.threshold.level)} уровня</strong> и <strong>${fmt(referrals.threshold.points)} очков</strong>, награды получат оба.</p><div class="muted small">Тебе: ${esc(referrals.inviterReward.text)}</div><div class="muted small">Другу: ${esc(referrals.recruitReward.text)}</div>${event.key ? `<div class="referral-event-box"><strong>${esc(event.title)}</strong><p>${esc(event.description)}</p><small>Бонус события за каждого дошедшего друга: ${esc(event.bonusPerCompletedRecruit?.text || '')}</small><div class="muted small">Активно до: ${event.endsAt ? new Date(event.endsAt).toLocaleDateString('ru-RU') : '—'} • выполнено ${fmt(event.completed || 0)}</div></div>` : ''}<div class="referral-link-row"><input class="input" readonly value="${esc(referrals.inviteUrl)}" /><button class="cta-btn copy-referral" data-link="${esc(referrals.inviteUrl)}">Копировать</button><button class="ghost-btn share-referral" data-link="${esc(referrals.inviteUrl)}">Поделиться</button></div></div>`; }
  if (els.referralList) els.referralList.innerHTML = referrals.list.length ? referrals.list.map((item) => `<div class="history-row"><div><strong>${esc(item.name)}</strong><small>Lvl ${fmt(item.level)} • ${fmt(item.points)} очк.</small></div><strong>${item.completed ? 'Готово' : 'В пути'}</strong></div><div class="muted small referral-progress">${esc(item.progressText)}</div>`).join('') : '<div class="history-row"><div><strong>Пока никого нет</strong><small>Поделись ссылкой с другом.</small></div></div>';

  els.newsList.innerHTML = articles.map((article) => `<article class="article-card"><div class="meta-row"><span class="tag-chip">${esc(article.tag)}</span>${article.featured ? '<span class="status-chip">featured</span>' : ''}</div><h3>${esc(article.title)}</h3><p>${esc(article.excerpt)}</p><div class="store-footer"><span class="muted">${new Date(article.published_at).toLocaleDateString('ru-RU')}</span><button class="ghost-btn read-article" data-article="${esc(article.slug)}">Читать</button></div></article>`).join('');

  els.leaderboardUserRank.textContent = leaderboard.currentUser ? `Твой ранг: #${leaderboard.currentUser.rank} • ${fmt(leaderboard.currentUser.score)} очк.` : 'Стань первым игроком';
  els.leaderboardList.innerHTML = leaderboard.top.map((entry) => `<div class="leaderboard-row ${entry.userId === profile.id ? 'me' : ''}"><div class="leaderboard-rank">#${entry.rank}</div><div class="leaderboard-main"><strong>${entry.firstName}</strong><span class="muted">Lvl ${entry.level} • Поляна ${entry.bestDungeonTier} • Грибница ${entry.bestMyceliumTier} • Мутаций ${entry.mutationsOwned}</span></div><div class="leaderboard-score">${fmt(entry.score)}</div></div>`).join('');

  els.profileList.innerHTML = `
    <div class="profile-item"><span>Активный скин</span><strong>${profile.activeSkin}</strong></div>
    <div class="profile-item"><span>Шляпка</span><strong>${profile.activeMutationHat || 'Пусто'}</strong></div>
    <div class="profile-item"><span>Цвет</span><strong>${profile.activeMutationColor || 'Пусто'}</strong></div>
    <div class="profile-item"><span>Ножка</span><strong>${profile.activeMutationStem || 'Пусто'}</strong></div>
    <div class="profile-item"><span>Запах</span><strong>${profile.activeMutationScent || 'Пусто'}</strong></div>
    <div class="profile-item"><span>Артефакт</span><strong>${profile.activeMutationPremium || 'Нет'}</strong></div>
    <div class="profile-item"><span>Всего кликов</span><strong>${fmt(profile.totalClicks)}</strong></div>
    <div class="profile-item"><span>Заработано</span><strong>${fmt(profile.totalEarned)}</strong></div>
    <div class="profile-item"><span>Ключи подземелий</span><strong>${fmt(profile.dungeonKeys)}</strong></div>
    <div class="profile-item"><span>Попытки Поляны</span><strong>${profile.dungeonRunsUsed.meadow}/${economy.dungeonDailyRuns}</strong></div>
    <div class="profile-item"><span>Попытки Грибницы</span><strong>${profile.dungeonRunsUsed.mycelium}/${economy.dungeonDailyRuns}</strong></div>`;
  if (els.pointsSummary) {
    els.pointsSummary.innerHTML = `
      <div class="profile-item" data-live-points><span>Очки</span><strong>${fmt(profile.points)}</strong></div>
      <div class="profile-item"><span>Текущий ранг</span><strong>${leaderboard.currentUser ? `#${leaderboard.currentUser.rank}` : '—'}</strong></div>
      <div class="profile-item"><span>Pity Поляны</span><strong>${economy.pity?.meadowEpicMisses || 0}/${economy.pityThresholds?.meadow?.epic || 0} до epic+</strong></div>
      <div class="profile-item"><span>Pity сундуков</span><strong>${economy.pity?.chestLegendaryMisses || 0}/${economy.pityThresholds?.chest?.legendary || 0} до legendary+</strong></div>
      <div class="profile-item"><span>Pity лунных сундуков</span><strong>${economy.pity?.astralLegendaryMisses || 0}/${economy.pityThresholds?.astral?.legendary || 0} до legendary+</strong></div>
      <div class="profile-item"><span>Свободные таланты</span><strong>${fmt(profile.talentPoints || 0)}</strong></div>`;
  }

  els.transactionsList.innerHTML = transactions.length ? transactions.map((item) => `<div class="history-row"><div><strong>${translateTx(item.type)}</strong><small>${new Date(item.created_at).toLocaleString('ru-RU')}</small></div><strong>${item.amount > 0 ? '+' : ''}${fmt(item.amount)}</strong></div>`).join('') : '<div class="history-row"><div><strong>Пока пусто</strong><small>Сделай первый клик.</small></div></div>';

  applyMushroomSkin(profile);
  bindDynamicEvents();
}

function bindDynamicEvents() {
  document.querySelectorAll('.upgrade-buy').forEach((button) => button.onclick = async () => { try { const result = await api('/api/upgrade', { method: 'POST', body: JSON.stringify({ upgradeKey: button.dataset.upgrade }) }); state.data = result.state; render(); showToast(`Улучшение куплено за ${fmt(result.cost)}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.buy-talent').forEach((button) => button.onclick = async () => { try { const result = await api('/api/talents/buy', { method: 'POST', body: JSON.stringify({ nodeKey: button.dataset.node }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Талант усилен: ${result.node.name}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.quick-filter').forEach((button) => button.onclick = () => { state.mutationFilters.effect = button.dataset.effect; render(); });
  document.querySelectorAll('.quick-slot').forEach((button) => button.onclick = () => { state.mutationFilters.slot = button.dataset.slot; render(); });
  document.querySelectorAll('.quick-state').forEach((button) => button.onclick = () => { state.mutationFilters.ownership = button.dataset.state; render(); });
  document.querySelectorAll('.buy-stars').forEach((button) => button.onclick = async () => { try { const result = await api('/api/store/invoice', { method: 'POST', body: JSON.stringify({ sku: button.dataset.sku }) }); if (tg?.openInvoice) tg.openInvoice(result.invoiceUrl, () => sync()); else window.location.href = result.invoiceUrl; } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.buy-cosmetic').forEach((button) => button.onclick = async () => { try { const result = await api('/api/cosmetics/buy', { method: 'POST', body: JSON.stringify({ itemKey: button.dataset.item }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Куплено: ${result.item.name}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.equip-cosmetic').forEach((button) => button.onclick = async () => { try { const result = await api('/api/cosmetics/equip', { method: 'POST', body: JSON.stringify({ itemKey: button.dataset.item }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Надето: ${result.item.name}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.equip-mutation').forEach((button) => button.onclick = async () => { try { const result = await api('/api/mutations/equip', { method: 'POST', body: JSON.stringify({ mutationKey: button.dataset.mutation }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Мутация активирована: ${result.mutation.name}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.mutation-level').forEach((button) => button.onclick = async () => { try { const result = await api('/api/mutations/level', { method: 'POST', body: JSON.stringify({ mutationKey: button.dataset.mutation }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Уровень повышен: ${result.mutation.name} → ${result.progress.level}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.mutation-star').forEach((button) => button.onclick = async () => { try { const result = await api('/api/mutations/star', { method: 'POST', body: JSON.stringify({ mutationKey: button.dataset.mutation }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Звёздный ранг: ${result.mutation.name} → ${starLine(result.progress.stars)}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.craft-mutation').forEach((button) => button.onclick = async () => { try { const result = await api('/api/mutations/craft', { method: 'POST', body: JSON.stringify({ rarity: button.dataset.rarity }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Скрафчено: ${result.reward.name}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.open-chest').forEach((button) => button.onclick = async () => { try { const result = await api('/api/chests/open', { method: 'POST', body: JSON.stringify({ chestKey: button.dataset.chest }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Из сундука: ${result.reward.name}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.claim-weekly').forEach((button) => button.onclick = async () => { try { const result = await api('/api/weekly/task-claim', { method: 'POST', body: JSON.stringify({ taskKey: button.dataset.task }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Награда недели: ${result.task.title}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.claim-milestone').forEach((button) => button.onclick = async () => { try { const result = await api('/api/weekly/milestone-claim', { method: 'POST', body: JSON.stringify({ milestoneKey: button.dataset.milestone }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Веха недели: ${result.milestone.points} очков`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.battle-pass-claim').forEach((button) => button.onclick = async () => { try { const result = await api('/api/battle-pass/final-claim', { method: 'POST', body: JSON.stringify({ track: button.dataset.track || 'free' }) }); state.data = result.state; render(); playSfx('reward'); showToast(button.dataset.track === 'premium' ? 'Premium-награда Battle Pass получена' : 'Free-награда Battle Pass получена'); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.copy-referral').forEach((button) => button.onclick = async () => { try { await navigator.clipboard.writeText(button.dataset.link); showToast('Ссылка скопирована'); } catch (_error) { showToast('Не удалось скопировать ссылку', true); } });
  document.querySelectorAll('.share-referral').forEach((button) => button.onclick = () => { shareTelegram('Я выращиваю гриб в Mushroom Forge 🍄 Забери стартовые награды и заходи по моей ссылке!', button.dataset.link || window.location.href); trackClientEvent('telegram_share_clicked', { source: 'referral' }); });
  document.querySelectorAll('.read-article').forEach((button) => button.onclick = () => openArticle(button.dataset.article));
  document.querySelectorAll('.start-dungeon').forEach((button) => button.onclick = async () => { try { const result = await api('/api/dungeons/start', { method: 'POST', body: JSON.stringify({ dungeonKey: button.dataset.dungeon, tier: Number(button.dataset.tier) }) }); state.selectedCell = null; state.data = result.state; render(); playSfx(button.dataset.dungeon === 'mycelium' ? 'rogue' : 'meadow'); showToast(`Поход начался: ${button.dataset.dungeon}`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.board-cell').forEach((button) => button.onclick = async () => {
    if (state.boardAnimLock) return;
    const current = { row: Number(button.dataset.row), col: Number(button.dataset.col) };
    if (!state.selectedCell) { state.selectedCell = current; render(); return; }
    if (state.selectedCell.row === current.row && state.selectedCell.col === current.col) { state.selectedCell = null; render(); return; }
    const from = state.selectedCell;
    const oldBoard = JSON.parse(JSON.stringify(state.data?.dungeons?.session?.board || []));
    try {
      state.boardAnimLock = true;
      const result = await api('/api/dungeons/swap', { method: 'POST', body: JSON.stringify({ from, to: current }) });
      state.selectedCell = null;
      await animateBoardTransition(oldBoard, result.state?.dungeons?.session?.board, from, current);
      state.data = result.state;
      render();
      if (result.result === 'win') { playSfx('reward'); openDungeonRewardModal('meadow', result.reward); showToast(`Победа! ${result.reward.mutation.name}`); }
      if (result.result === 'lose') showToast('Босс победил. Бесплатная попытка или ключ возвращены.', true);
    } catch (e) { state.selectedCell = null; render(); showToast(e.message, true); } finally { state.boardAnimLock = false; }
  });
  document.querySelectorAll('.dungeon-skill').forEach((button) => button.onclick = async () => { try { const result = await api('/api/dungeons/skill', { method: 'POST', body: JSON.stringify({ skillKey: button.dataset.skill }) }); state.data = result.state; render(); if (result.result === 'win') { playSfx('reward'); showToast(`Победа! ${result.reward.mutation.name}`); } } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.rogue-action').forEach((button) => button.onclick = async () => { try { const result = await api('/api/dungeons/action', { method: 'POST', body: JSON.stringify({ action: button.dataset.action }) }); state.data = result.state; render(); if (result.result === 'win') { playSfx('reward'); openDungeonRewardModal('mycelium', result.reward); showToast(`Победа! Получен сундук: ${result.reward.chest.name}`); } } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.rogue-reward').forEach((button) => button.onclick = async () => { try { const result = await api('/api/dungeons/reward', { method: 'POST', body: JSON.stringify({ rewardId: button.dataset.reward }) }); state.data = result.state; render(); playSfx('reward'); showToast('Усиление выбрано'); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.animal-hit').forEach((button) => button.onclick = async () => { try { const result = await api('/api/dungeons/action', { method: 'POST', body: JSON.stringify({ action: 'hit' }) }); state.data = result.state; render(); if (result.result === 'win') { playSfx('reward'); showToast(`Поляна животных очищена: +${fmt(result.reward.jarsReward)} банок спор`); } } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.animal-auto-clear').forEach((button) => button.onclick = async () => { try { const result = await api('/api/dungeons/animal-auto', { method: 'POST' }); state.data = result.state; render(); playSfx('reward'); showToast(`Автозачистка: +${fmt(result.jarsReward)} банок спор`); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.pet-equip').forEach((button) => button.onclick = async () => { try { const result = await api('/api/pets/equip', { method: 'POST', body: JSON.stringify({ petId: button.dataset.pet }) }); state.data = result.state; render(); showToast('Питомец активирован'); } catch (e) { showToast(e.message, true); } });
  document.querySelectorAll('.pet-level').forEach((button) => button.onclick = async () => { try { const result = await api('/api/pets/level', { method: 'POST', body: JSON.stringify({ petId: button.dataset.pet }) }); state.data = result.state; render(); playSfx('reward'); showToast('Питомец улучшен'); } catch (e) { showToast(e.message, true); } });
  if (els.arenaFightBtn) els.arenaFightBtn.onclick = async () => { try { const result = await api('/api/arena/fight', { method: 'POST', body: JSON.stringify({ useKey: false }) }); state.data = result.state; render(); playSfx(result.result?.won ? 'reward' : 'click'); showToast(result.result?.won ? `Победа на арене: +${fmt(result.result.reward)} спор` : `Поражение: +${fmt(result.result.reward)} спор`); } catch (e) { showToast(e.message, true); } };
  if (els.arenaKeyFightBtn) els.arenaKeyFightBtn.onclick = async () => { try { const result = await api('/api/arena/fight', { method: 'POST', body: JSON.stringify({ useKey: true }) }); state.data = result.state; render(); playSfx(result.result?.won ? 'reward' : 'click'); showToast(result.result?.won ? `Победа за ключ: +${fmt(result.result.reward)} спор` : `Поражение за ключ: +${fmt(result.result.reward)} спор`); } catch (e) { showToast(e.message, true); } };
  document.querySelectorAll('[data-arena-class]').forEach((button) => button.onclick = async () => { try { const result = await api('/api/arena/class', { method: 'POST', body: JSON.stringify({ classKey: button.dataset.arenaClass }) }); state.data = result.state; render(); showToast(`Класс выбран: ${result.battleClass.name}`); trackClientEvent('arena_class_ui_selected', { classKey: button.dataset.arenaClass }); } catch (e) { showToast(e.message, true); } });
  const defenseSave = document.getElementById('arena-defense-save');
  if (defenseSave) defenseSave.onclick = async () => { try { const result = await api('/api/arena/defense', { method: 'POST', body: JSON.stringify({ classKey: document.getElementById('arena-defense-class-select')?.value, tacticKey: document.getElementById('arena-defense-tactic-select')?.value }) }); state.data = result.state; render(); showToast('PvP-защита сохранена'); } catch (e) { showToast(e.message, true); } };
  if (els.arenaShareBtn) els.arenaShareBtn.onclick = () => { const arena = resolvedData().arena || {}; shareTelegram(`Я в ${arena.league?.name || 'арене'} Mushroom Forge с рейтингом ${fmt(arena.rating || 0)}! Попробуй обогнать меня 🍄⚔️`, window.location.href); trackClientEvent('telegram_share_clicked', { source: 'arena', rating: arena.rating, league: arena.league?.key }); };
}

function spawnClickBurst(gain) {
  const rect = els.mushroomBtn.getBoundingClientRect();
  for (let i = 0; i < 10; i += 1) {
    const node = document.createElement('span');
    node.className = 'burst-particle';
    const angle = (Math.PI * 2 * i) / 10;
    const distance = 30 + Math.random() * 60;
    node.style.left = `${rect.left + rect.width / 2}px`;
    node.style.top = `${rect.top + rect.height / 2}px`;
    node.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    node.style.setProperty('--dy', `${Math.sin(angle) * distance * -1}px`);
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 820);
  }
  const text = document.createElement('div');
  text.className = 'gain-float';
  text.textContent = `+${fmt(gain)}`;
  text.style.left = `${rect.left + rect.width / 2 - 48}px`;
  text.style.top = `${rect.top + 24}px`;
  document.body.appendChild(text);
  setTimeout(() => text.remove(), 950);
}

function animateWheel(segmentLabel) {
  const index = state.data.wheelSegments.findIndex((item) => item.label === segmentLabel);
  const step = 360 / state.data.wheelSegments.length;
  state.wheelRotation += 360 * 7 + (360 - (index * step + step / 2));
  els.wheel.style.transform = `rotate(${state.wheelRotation}deg)`;
}

async function animateBoardTransition(oldBoard, newBoard, from, to) {
  if (!oldBoard?.length || !newBoard?.length) return;
  const grid = document.querySelector('.board-grid');
  if (!grid) return;
  grid.classList.add('animating');
  const fromEl = grid.querySelector(`[data-row="${from.row}"][data-col="${from.col}"]`);
  const toEl = grid.querySelector(`[data-row="${to.row}"][data-col="${to.col}"]`);
  const clones = [];
  for (const [src, dst] of [[fromEl, toEl], [toEl, fromEl]]) {
    if (!src || !dst) continue;
    const s = src.getBoundingClientRect();
    const d = dst.getBoundingClientRect();
    const clone = src.cloneNode(true);
    clone.className = `board-fly ${src.className}`;
    clone.style.left = `${s.left}px`;
    clone.style.top = `${s.top}px`;
    document.body.appendChild(clone);
    requestAnimationFrame(() => { clone.style.transform = `translate(${d.left - s.left}px, ${d.top - s.top}px)`; });
    clones.push(clone);
  }
  await new Promise((resolve) => setTimeout(resolve, 190));
  clones.forEach((node) => { node.style.opacity = '0'; setTimeout(() => node.remove(), 220); });
  const changed = [];
  for (let r = 0; r < Math.max(oldBoard.length, newBoard.length); r += 1) {
    for (let c = 0; c < Math.max(oldBoard[0]?.length || 0, newBoard[0]?.length || 0); c += 1) {
      if (oldBoard?.[r]?.[c] !== newBoard?.[r]?.[c]) changed.push({ row: r, col: c });
    }
  }
  changed.forEach(({ row, col }) => grid.querySelector(`[data-row="${row}"][data-col="${col}"]`)?.classList.add('clearing'));
  await new Promise((resolve) => setTimeout(resolve, 170));
  grid.classList.remove('animating');
}


function startPassiveTicker() {
  clearInterval(state.passiveTicker);
  clearInterval(state.autoSyncTimer);
  state.lastServerSyncAt = Date.now();
  state.passiveTicker = setInterval(() => {
    if (!state.data?.profile || !state.data?.stats) return;
    const gain = Number(state.data.stats.passivePerSec || 0);
    if (!gain) return;
    state.data.profile.spores = Number((Number(state.data.profile.spores || 0) + gain).toFixed(3));
    state.data.profile.points = Number((Number(state.data.profile.points || 0) + gain).toFixed(3));
    state.data.profile.totalEarned = Number((Number(state.data.profile.totalEarned || 0) + gain).toFixed(3));
    refreshLiveCounters();
  }, 1000);
  state.autoSyncTimer = setInterval(() => sync(false), 15000);
}

function openArticle(slug) {
  const article = state.data?.articles?.find((item) => item.slug === slug);
  if (!article) return;
  els.articleTag.textContent = article.tag;
  els.articleTitle.textContent = article.title;
  els.articleContent.textContent = article.content;
  els.articleModal.classList.add('show');
}

async function sync(showErrors = true) {
  try {
    state.data = await api('/api/bootstrap');
    render();
    startPassiveTicker();
    loadChatBootstrap().then(() => { render(); }).catch(() => {});
  } catch (e) {
    if (showErrors) showToast(e.message || 'Не удалось синхронизировать игру', true);
  }
}
async function onClickMushroom() { try { ensureAudio(); playSfx('click'); const result = await api('/api/click', { method: 'POST' }); mergeState(result.state); renderCoreFromState(); refreshLiveCounters(); els.clickFeedback.textContent = `${result.crit ? `КРИТ ×${result.critMultiplier} ` : ''}${result.combo ? `КОМБО ×${result.comboMultiplier} ` : ''}+${fmt(result.gain)}`; els.clickFeedback.classList.add('show'); setTimeout(() => els.clickFeedback.classList.remove('show'), 650); spawnClickBurst(result.gain); } catch (e) { showToast(e.message, true); } }
async function onDaily() { try { const result = await api('/api/daily', { method: 'POST' }); state.data = result.state; render(); playSfx('reward'); showToast(`Бонус +${fmt(result.amount)} • серия ${result.streak}`); } catch (e) { showToast(e.message, true); } }
async function onWithdraw() { try { const amount = Number(els.withdrawAmount.value); const result = await api('/api/withdraw', { method: 'POST', body: JSON.stringify({ amount }) }); state.data = result.state; render(); els.withdrawAmount.value = ''; showToast(`Заявка #${result.request.id} отправлена`); } catch (e) { showToast(e.message, true); } }
async function onAbandonDungeon() { try { const result = await api('/api/dungeons/abandon', { method: 'POST' }); state.data = result.state; state.selectedCell = null; render(); showToast('Поход прерван'); } catch (e) { showToast(e.message, true); } }

function scrollToActivePanel() {
  const panel = document.getElementById(`tab-${state.activeTab}`);
  panel?.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function closeSceneMenu() {
  state.menuOpen = false;
  els.sceneMenuDrawer?.classList.remove('show');
}

function activateTab(tab) { state.activeTab = tab; els.tabs.forEach((item) => item.classList.toggle('active', item.dataset.tab === tab)); els.panels.forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tab}`)); renderSceneMenu(); closeSceneMenu(); setTimeout(scrollToActivePanel, 20); if (tab === 'chat') openChatTabInitial().catch((e) => showToast(e.message, true)); else stopChatPolling(); }
function initTabs() { els.tabs.forEach((button) => button.addEventListener('click', () => { haptic('light'); activateTab(button.dataset.tab); })); }
async function initTelegramUi() {
  tg?.ready?.();
  tg?.expand?.();
  tg?.setHeaderColor?.('#10172a');
  tg?.setBackgroundColor?.('#09101b');
  state.startParam = resolveStartParam();
  state.authInitData = getTelegramInitData();
  updateAudioButton();
  renderSceneMenu();
  if (!state.authInitData && !tg && !window.location.search.includes('dev=1')) {
    showToast('Открой игру из Telegram, чтобы корректно определить пользователя.', true);
  }
}
function mountEvents() {
  initTabs();
  els.mushroomBtn?.addEventListener('click', onClickMushroom);
  els.dailyBtn?.addEventListener('click', onDaily);
  els.refreshBtn?.addEventListener('click', sync);
  els.syncBtn?.addEventListener('click', sync);
  els.withdrawBtn?.addEventListener('click', onWithdraw);
  els.abandonDungeonBtn?.addEventListener('click', onAbandonDungeon);
  els.audioToggle?.addEventListener('click', () => toggleAudio());
  els.petFreeEggsBtn?.addEventListener('click', async () => { try { const result = await api('/api/pets/claim-free', { method: 'POST' }); state.data = result.state; render(); playSfx('reward'); showToast(`Получено ${result.eggsGranted} яйца`); } catch (e) { showToast(e.message, true); } });
  els.petHatchBtn?.addEventListener('click', async () => { try { const result = await api('/api/pets/hatch', { method: 'POST' }); state.data = result.state; render(); playSfx('reward'); showToast(`Вылупился: ${result.pet.name}`); } catch (e) { showToast(e.message, true); } });
  els.petBreedBtn?.addEventListener('click', async () => { try { const result = await api('/api/pets/breed', { method: 'POST', body: JSON.stringify({ petAId: els.petBreedA?.value, petBId: els.petBreedB?.value }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Скрещивание: ${result.pet.name}`); } catch (e) { showToast(e.message, true); } });
  els.mutationSearch?.addEventListener('input', (event) => { state.mutationFilters.search = event.target.value; render(); });
  els.mutationSlotFilter?.addEventListener('change', (event) => { state.mutationFilters.slot = event.target.value; render(); });
  els.mutationEffectFilter?.addEventListener('change', (event) => { state.mutationFilters.effect = event.target.value; render(); });
  els.mutationRarityFilter?.addEventListener('change', (event) => { state.mutationFilters.rarity = event.target.value; render(); });
  els.mutationSourceFilter?.addEventListener('change', (event) => { state.mutationFilters.source = event.target.value; render(); });
  els.mutationSortFilter?.addEventListener('change', (event) => { state.mutationFilters.sort = event.target.value; render(); });
  els.chatSendBtn?.addEventListener('click', onSendChatMessage);
  els.chatMessageInput?.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onSendChatMessage(); } });
  els.chatChannelList?.addEventListener('click', (event) => { const button = event.target.closest('[data-channel]'); if (!button) return; loadChannelMessages(button.dataset.channel).catch((e) => showToast(e.message, true)); });
  els.chatThreadList?.addEventListener('click', (event) => { const button = event.target.closest('[data-peer]'); if (!button) return; loadDirectMessages(button.dataset.peer).catch((e) => showToast(e.message, true)); });
  els.chatUserSearchResults?.addEventListener('click', (event) => { const button = event.target.closest('[data-peer]'); if (!button) return; loadDirectMessages(button.dataset.peer).catch((e) => showToast(e.message, true)); });
  els.chatUserSearch?.addEventListener('input', (event) => { clearTimeout(state.chatSearchTimer); const value = event.target.value.trim(); state.chatSearchTimer = setTimeout(() => { searchChatUsersRemote(value).catch(() => {}); }, 220); });
  els.moderationUserSearch?.addEventListener('input', (event) => { clearTimeout(state.panelSearchTimers.mod); const value = event.target.value.trim(); state.panelSearchTimers.mod = setTimeout(() => { loadModerationPanel(value).catch((e) => showToast(e.message, true)); }, 220); });
  els.adminUserSearch?.addEventListener('input', (event) => { clearTimeout(state.panelSearchTimers.admin); const value = event.target.value.trim(); state.panelSearchTimers.admin = setTimeout(() => { loadAdminPanel(value).catch((e) => showToast(e.message, true)); }, 220); });
  els.sceneMenuToggle?.addEventListener('click', () => { state.menuOpen = !state.menuOpen; els.sceneMenuDrawer?.classList.toggle('show', state.menuOpen); renderSceneMenu(); });
  els.panelClose?.addEventListener('click', () => activateTab('farm'));
  els.sceneMenuClose?.addEventListener('click', closeSceneMenu);
  els.sceneMenuDrawer?.addEventListener('click', (event) => { if (event.target === els.sceneMenuDrawer) closeSceneMenu(); });
  els.sceneMenuList?.addEventListener('click', (event) => { const button = event.target.closest('[data-tab]'); if (!button) return; activateTab(button.dataset.tab); });
  els.articleClose?.addEventListener('click', () => els.articleModal.classList.remove('show'));
  els.articleModal?.addEventListener('click', (event) => { if (event.target === els.articleModal) els.articleModal.classList.remove('show'); });
  els.dungeonRewardClose?.addEventListener('click', () => els.dungeonRewardModal.classList.remove('show'));
  els.dungeonRewardModal?.addEventListener('click', (event) => { if (event.target === els.dungeonRewardModal) els.dungeonRewardModal.classList.remove('show'); });
}


Object.assign(state, {
  chatReply: null,
  chatSse: null,
  moderation: null,
  adminPanel: null,
  unreadSummary: null,
  chatLiveReady: false,
});
Object.assign(els, {
  chatTabBadge: document.getElementById('chat-tab-badge'),
  moderationTabBtn: document.getElementById('moderation-tab-btn'),
  moderationTabBadge: document.getElementById('moderation-tab-badge'),
  adminTabBtn: document.getElementById('admin-tab-btn'),
  chatRolePill: document.getElementById('chat-role-pill'),
  chatReplyPreview: document.getElementById('chat-reply-preview'),
  chatReplyAuthor: document.getElementById('chat-reply-author'),
  chatReplyText: document.getElementById('chat-reply-text'),
  chatReplyCancel: document.getElementById('chat-reply-cancel'),
  moderationMessageList: document.getElementById('moderation-message-list'),
  moderationUserList: document.getElementById('moderation-user-list'),
  moderationSummary: document.getElementById('moderation-summary'),
  adminUserList: document.getElementById('admin-user-list'),
  adminSummary: document.getElementById('admin-summary'),
});

const baseRender = render;
const baseInitTelegramUi = initTelegramUi;

function messageMetaBadge(role) {
  return role && role !== 'player' ? `<span class="role-badge ${role}">${role === 'admin' ? 'admin' : 'mod'}</span>` : '';
}

function updateRoleVisibility() {
  const perms = state.chatBootstrap?.permissions || {};
  els.moderationTabBtn?.classList.toggle('role-hidden', !perms.canViewModerator);
  els.adminTabBtn?.classList.toggle('role-hidden', !perms.canViewAdmin);
}

function renderUnreadBadges() {
  const unread = state.chatBootstrap?.unread || state.unreadSummary;
  const total = Number(unread?.totals?.directUnread || 0) + Number(unread?.totals?.channelRepliesUnread || 0);
  if (els.chatTabBadge) {
    els.chatTabBadge.textContent = String(total);
    els.chatTabBadge.classList.toggle('hidden', total <= 0);
  }
  const modFlag = state.moderation?.recentMessages?.filter((item) => !item.deleted).length || 0;
  if (els.moderationTabBadge) {
    els.moderationTabBadge.textContent = String(Math.min(99, modFlag));
    els.moderationTabBadge.classList.toggle('hidden', !state.chatBootstrap?.permissions?.canViewModerator || modFlag <= 0);
  }
}

function clearReplyTarget() {
  state.chatReply = null;
  els.chatReplyPreview?.classList.add('hidden');
}

function setReplyTarget(message) {
  state.chatReply = message;
  if (!els.chatReplyPreview) return;
  els.chatReplyAuthor.textContent = `Ответ для ${message.sender?.name || 'игрока'}`;
  els.chatReplyText.textContent = message.text || '';
  els.chatReplyPreview.classList.remove('hidden');
  els.chatMessageInput?.focus();
}

async function loadChatBootstrap() {
  const data = await api('/api/chat/bootstrap');
  state.chatBootstrap = data;
  state.unreadSummary = data.unread;
  state.chat.searchResults = (els.chatUserSearch?.value || '').trim() ? state.chat.searchResults : (data.suggestions || []);
  updateRoleVisibility();
  renderUnreadBadges();
  if (state.activeTab === 'chat') renderChat();
  return data;
}

async function markChatRead(mode, payload) {
  try {
    const result = await api('/api/chat/read', { method: 'POST', body: JSON.stringify({ mode, ...payload }) });
    if (state.chatBootstrap) state.chatBootstrap.unread = result.unread;
    state.unreadSummary = result.unread;
    renderUnreadBadges();
  } catch (_error) {}
}

async function loadChannelMessages(channelKey) {
  const data = await api(`/api/chat/channel?channel=${encodeURIComponent(channelKey)}`);
  state.chat.mode = 'channel';
  state.chat.channel = data.channel || channelKey;
  state.chat.peerId = null;
  state.chat.peer = null;
  state.chatMessages = data.messages || [];
  renderChat(true);
  const lastId = state.chatMessages[state.chatMessages.length - 1]?.id;
  if (lastId) markChatRead('channel', { channel: state.chat.channel, messageId: lastId });
}

async function loadDirectMessages(peerId) {
  const data = await api(`/api/chat/direct?peerId=${encodeURIComponent(peerId)}`);
  state.chat.mode = 'direct';
  state.chat.peerId = Number(peerId);
  state.chat.peer = data.peer || null;
  state.chatMessages = data.messages || [];
  renderChat(true);
  const lastId = state.chatMessages[state.chatMessages.length - 1]?.id;
  if (lastId) markChatRead('direct', { peerId: Number(peerId), messageId: lastId });
}

function stopChatPolling() {
  clearInterval(state.chatPoller);
  state.chatPoller = null;
}

function ensureChatStream() {
  const initData = getTelegramInitData();
  if (state.chatSse || !initData) return;
  const url = `/api/chat/stream?initData=${encodeURIComponent(initData)}${state.startParam ? `&startParam=${encodeURIComponent(state.startParam)}` : ''}`;
  const source = new EventSource(url);
  state.chatSse = source;
  source.addEventListener('hello', (event) => {
    const payload = JSON.parse(event.data || '{}');
    state.unreadSummary = payload.unread || state.unreadSummary;
    if (state.chatBootstrap) state.chatBootstrap.unread = state.unreadSummary;
    renderUnreadBadges();
  });
  source.addEventListener('ping', () => {});
  source.addEventListener('unread_update', (event) => {
    const payload = JSON.parse(event.data || '{}');
    state.unreadSummary = payload.unread || state.unreadSummary;
    if (state.chatBootstrap) state.chatBootstrap.unread = state.unreadSummary;
    renderUnreadBadges();
    if (state.activeTab === 'chat' && state.chatBootstrap) renderChat();
  });
  source.addEventListener('channel_message', async (event) => {
    const payload = JSON.parse(event.data || '{}');
    state.unreadSummary = payload.unread || state.unreadSummary;
    if (state.chatBootstrap) state.chatBootstrap.unread = state.unreadSummary;
    if (state.activeTab === 'chat' && state.chat.mode === 'channel' && payload.channel === state.chat.channel) await loadChannelMessages(state.chat.channel);
    else loadChatBootstrap().catch(() => {});
  });
  source.addEventListener('direct_message', async (event) => {
    const payload = JSON.parse(event.data || '{}');
    state.unreadSummary = payload.unread || state.unreadSummary;
    if (state.chatBootstrap) state.chatBootstrap.unread = state.unreadSummary;
    const fromOther = Number(payload.message?.sender?.id || payload.message?.from_user_id || 0) !== Number(state.chatBootstrap?.currentUserId || 0);
    if (fromOther) {
      haptic('light');
      showToast(`Новое личное сообщение: ${payload.message?.sender?.name || 'игрок'}`);
    }
    if (state.activeTab === 'chat' && state.chat.mode === 'direct' && Number(state.chat.peerId) === Number(payload.peerId)) await loadDirectMessages(state.chat.peerId);
    else loadChatBootstrap().catch(() => {});
  });
  source.addEventListener('message_deleted', async () => {
    if (state.activeTab === 'chat') {
      if (state.chat.mode === 'direct' && state.chat.peerId) await loadDirectMessages(state.chat.peerId);
      else await loadChannelMessages(state.chat.channel || 'general');
    }
    if (state.activeTab === 'moderation') loadModerationPanel().catch(() => {});
  });
  source.addEventListener('role_update', async (event) => {
    const payload = JSON.parse(event.data || '{}');
    if (state.chatBootstrap) {
      state.chatBootstrap.currentRole = payload.role || state.chatBootstrap.currentRole;
    }
    await loadChatBootstrap().catch(() => {});
    if (state.activeTab === 'moderation') loadModerationPanel().catch(() => {});
    if (state.activeTab === 'admin') loadAdminPanel().catch(() => {});
  });
  source.addEventListener('moderation_update', async () => {
    await loadChatBootstrap().catch(() => {});
  });
  source.onerror = () => {
    source.close();
    state.chatSse = null;
    setTimeout(() => ensureChatStream(), 3000);
  };
}

function startChatPolling() { ensureChatStream(); }

function renderChat(scrollToBottom = false) {
  if (!els.chatChannelList || !els.chatMessageList) return;
  const channels = state.chatBootstrap?.channels || [];
  const threads = state.chatBootstrap?.threads || [];
  const searchResults = state.chat.searchResults || state.chatBootstrap?.suggestions || [];
  const unread = state.chatBootstrap?.unread || {};

  els.chatRolePill && (els.chatRolePill.textContent = `Роль: ${state.chatBootstrap?.currentRole || 'player'}`);

  els.chatChannelList.innerHTML = channels.map((channel) => {
    const badge = unread.channels?.[channel.key];
    const count = Number(badge?.unreadCount || 0);
    const replies = Number(badge?.unreadReplies || 0);
    return `
      <button class="chat-nav-btn ${state.chat.mode === 'channel' && state.chat.channel === channel.key ? 'active' : ''}" data-channel="${channel.key}">
        <strong>${esc(channel.title)}</strong>
        <span>${esc(channel.description)}</span>
        <small>${count ? `${count} новых` : '—'}${replies ? ` • ${replies} ответов` : ''}</small>
      </button>`;
  }).join('');

  els.chatThreadList.innerHTML = threads.length
    ? threads.map((thread) => `
      <button class="chat-thread-btn ${state.chat.mode === 'direct' && Number(state.chat.peerId) === Number(thread.peer.id) ? 'active' : ''}" data-peer="${thread.peer.id}">
        <div class="chat-thread-top"><strong>${esc(thread.peer.name)}</strong><span>${timeLabel(thread.lastMessage.created_at)}</span></div>
        <small>ур. ${thread.peer.level || 1} ${thread.unreadCount ? `• ${thread.unreadCount} новых` : ''}${thread.unreadReplies ? ` • ${thread.unreadReplies} ответов` : ''}</small>
        <p>${esc(thread.lastMessage.text || '')}</p>
      </button>`).join('')
    : '<div class="empty-state compact">Личных переписок пока нет.</div>';

  els.chatUserSearchResults.innerHTML = searchResults.length
    ? searchResults.map((user) => `
      <button class="chat-user-btn" data-peer="${user.id}">
        <strong>${esc(user.name)}</strong><span>ID ${user.id}</span><small>ур. ${user.level || 1} • ${fmt(user.points || 0)} очков ${user.role && user.role !== 'player' ? '• ' + user.role : ''}</small>
      </button>`).join('')
    : '<div class="empty-state compact">Игроки не найдены.</div>';

  const title = state.chat.mode === 'direct'
    ? (state.chat.peer?.name || 'Личная переписка')
    : (channels.find((item) => item.key === state.chat.channel)?.title || 'Общий канал');
  const subtitle = state.chat.mode === 'direct'
    ? `Личные сообщения только для двоих. Новые сообщения приходят мгновенно.`
    : 'Канал синхронизирован для всех игроков через поток обновлений';
  els.chatTitle.textContent = title;
  els.chatSubtitle.textContent = subtitle;
  if (els.chatMessageInput) els.chatMessageInput.placeholder = state.chat.mode === 'direct' ? `Сообщение для ${title}...` : `Написать в канал «${title}»...`;

  els.chatMessageList.innerHTML = state.chatMessages.length
    ? state.chatMessages.map((message) => {
      const mine = Number(message.sender?.id || message.from_user_id) === Number(state.chatBootstrap?.currentUserId || 0);
      return `
        <div class="chat-message ${mine ? 'mine' : ''} ${message.deleted ? 'deleted' : ''}">
          <div class="chat-message-head"><strong>${esc(message.sender?.name || 'Игрок')}</strong>${messageMetaBadge(message.sender?.role)}<span>${timeLabel(message.created_at)}</span></div>
          ${message.reply ? `<div class="chat-reply-inline"><small>Ответ на ${esc(message.reply.sender_name)}</small><p>${esc(message.reply.text)}</p></div>` : ''}
          <div class="chat-message-body">${esc(message.text)}</div>
          <div class="chat-message-actions">${!message.deleted ? `<button class="ghost-btn tiny reply-chat-msg" data-message="${message.id}">Ответить</button>` : ''}</div>
        </div>`;
    }).join('')
    : '<div class="empty-state">Сообщений пока нет. Начни разговор первым.</div>';

  if (scrollToBottom) els.chatMessageList.scrollTop = els.chatMessageList.scrollHeight + 9999;
}

async function openChatTabInitial() {
  if (!state.chatBootstrap) await loadChatBootstrap();
  ensureChatStream();
  if (state.chat.mode === 'direct' && state.chat.peerId) await loadDirectMessages(state.chat.peerId);
  else await loadChannelMessages(state.chat.channel || 'general');
}

async function onSendChatMessage() {
  const text = (els.chatMessageInput?.value || '').trim();
  if (!text) return;
  try {
    const replyToId = state.chatReply?.id || null;
    if (state.chat.mode === 'direct') {
      if (!state.chat.peerId) throw new Error('Сначала выбери собеседника.');
      const result = await api('/api/chat/direct', { method: 'POST', body: JSON.stringify({ peerId: state.chat.peerId, text, replyToId }) });
      state.chatMessages = result.messages || [];
      if (state.chatBootstrap) state.chatBootstrap.threads = result.threads || state.chatBootstrap.threads;
    } else {
      const result = await api('/api/chat/channel', { method: 'POST', body: JSON.stringify({ channel: state.chat.channel || 'general', text, replyToId }) });
      state.chatMessages = result.messages || [];
    }
    if (els.chatMessageInput) els.chatMessageInput.value = '';
    clearReplyTarget();
    renderChat(true);
    loadChatBootstrap().catch(() => {});
  } catch (e) {
    showToast(e.message, true);
  }
}

async function loadModerationPanel(query = '') {
  if (!state.chatBootstrap?.permissions?.canViewModerator) return;
  state.moderation = await api(`/api/chat/mod/bootstrap?query=${encodeURIComponent(query)}`);
  renderModeration();
}

async function loadAdminPanel(query = '') {
  if (!state.chatBootstrap?.permissions?.canViewAdmin) return;
  state.adminPanel = await api(`/api/chat/admin/bootstrap?query=${encodeURIComponent(query)}`);
  renderAdmin();
}

function renderModeration() {
  if (!els.moderationMessageList) return;
  const data = state.moderation;
  if (!data) {
    els.moderationMessageList.innerHTML = '<div class="empty-state">Нет доступа к модерации.</div>';
    return;
  }
  els.moderationSummary.textContent = `Пользователей: ${data.stats.totalUsers} • мутов: ${data.stats.mutedUsers} • банов: ${data.stats.bannedUsers} • ${data.stats.searchMode || ''}`;
  els.moderationMessageList.innerHTML = (data.recentMessages || []).map((msg) => `
    <div class="mod-msg-card ${msg.deleted ? 'deleted' : ''}">
      <div class="chat-message-head"><strong>${esc(msg.sender.name)}</strong>${messageMetaBadge(msg.sender.role)}<span>${timeLabel(msg.created_at)}</span></div>
      <small>${msg.scope === 'channel' ? `#${msg.channel}` : `ЛС → ${esc(msg.target?.name || 'игрок')}`}</small>
      ${msg.reply ? `<div class="chat-reply-inline"><small>Ответ на ${esc(msg.reply.sender_name)}</small><p>${esc(msg.reply.text)}</p></div>` : ''}
      <p>${esc(msg.text)}</p>
      <div class="mod-actions">${!msg.deleted ? `<button class="ghost-btn danger mod-delete" data-message="${msg.id}">Удалить</button>` : '<span class="muted">Удалено</span>'}</div>
    </div>`).join('');
  els.moderationUserList.innerHTML = !(data.users || []).length ? '<div class="empty-state compact">Введите имя, ID или @тег игрока для поиска.</div>' : (data.users || []).map((user) => `
    <div class="mod-user-card">
      <div><strong>${esc(user.name)}</strong> <small>${user.username ? '@' + esc(user.username) : ''}</small><div class="muted small">${fmt(user.points)} очков • ${user.role}</div></div>
      <div class="mod-actions">
        <button class="ghost-btn tiny mod-mute" data-user="${user.id}" data-minutes="60">Мут 1ч</button>
        <button class="ghost-btn tiny mod-unmute" data-user="${user.id}">Размут</button>
      </div>
    </div>`).join('');
}

function renderAdmin() {
  if (!els.adminUserList) return;
  const data = state.adminPanel;
  if (!data) {
    els.adminUserList.innerHTML = '<div class="empty-state">Нет доступа к админке.</div>';
    return;
  }
  els.adminSummary.textContent = `Всего игроков: ${data.stats.totalUsers} • модераторов: ${(data.users || []).filter((item) => item.role === 'moderator').length} • ${data.stats.searchMode || ''}`;
  els.adminUserList.innerHTML = !(data.users || []).length ? '<div class="empty-state compact">Сначала найди игрока по имени, ID или @тегу.</div>' : (data.users || []).map((user) => `
    <div class="mod-user-card">
      <div><strong>${esc(user.name)}</strong> <small>${user.username ? '@' + esc(user.username) : ''}</small><div class="muted small">${fmt(user.points)} очков • текущая роль: ${user.role}</div></div>
      <div class="mod-actions">
        <button class="ghost-btn tiny admin-role" data-user="${user.id}" data-role="player">Игрок</button>
        <button class="cta-btn tiny admin-role" data-user="${user.id}" data-role="moderator">Модер</button>
        <button class="ghost-btn danger tiny admin-ban" data-user="${user.id}" data-mode="ban">Бан</button>
        <button class="ghost-btn tiny admin-ban" data-user="${user.id}" data-mode="unban">Разбан</button>
      </div>
    </div>`).join('');
}

render = function renderV11() {
  baseRender();
  updateRoleVisibility();
  renderUnreadBadges();
  if (state.chatBootstrap && state.activeTab === 'chat') renderChat();
  if (state.activeTab === 'moderation') renderModeration();
  if (state.activeTab === 'admin') renderAdmin();
};

sync = async function syncV16(showErrors = true) {
  try {
    const manualRefresh = typeof showErrors !== 'boolean';
    const safeShowErrors = typeof showErrors === 'boolean' ? showErrors : true;
    if (!state.data) {
      mergeState(await api('/api/bootstrap-lite'));
      state.loadedTabs.farm = Date.now();
      render();
      if (!state.passiveTicker) startPassiveTicker();
      ensureChatStream();
      if (!state.chatBootstrap) loadChatBootstrap().catch(() => {});
      return;
    }
    mergeState(await api('/api/summary'));
    if (state.activeTab === 'farm') {
      renderCoreFromState();
      refreshLiveCounters();
    } else {
      render();
    }
    if (manualRefresh && state.activeTab && !['chat','moderation','admin'].includes(state.activeTab)) {
      await ensureTabData(state.activeTab, true);
      render();
    }
  } catch (e) {
    if ((typeof showErrors === 'boolean' ? showErrors : true)) showToast(e.message, true);
  }
};

activateTab = function activateTabV17(tab) {
  state.activeTab = tab;
  const overlay = tab !== 'farm';
  document.body.classList.toggle('panel-open', overlay);
  els.panelClose?.classList.toggle('hidden', !overlay);
  els.tabs.forEach((item) => item.classList.toggle('active', item.dataset.tab === tab));
  els.panels.forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tab}`));
  renderSceneMenu();
  closeSceneMenu();
  if (!overlay) setTimeout(scrollToActivePanel, 20);
  if (tab === 'chat') openChatTabInitial().catch((e) => showToast(e.message, true));
  else if (tab === 'moderation') loadModerationPanel((els.moderationUserSearch?.value || '').trim()).catch((e) => showToast(e.message, true));
  else if (tab === 'admin') loadAdminPanel((els.adminUserSearch?.value || '').trim()).catch((e) => showToast(e.message, true));
};

initTelegramUi = function initTelegramUiV11() {
  baseInitTelegramUi();
  cacheInitData(tg?.initData || state.authInitData || '');
  setTimeout(() => ensureChatStream(), 50);
};

mountEvents = function mountEventsV11() {
  initTabs();
  els.mushroomBtn?.addEventListener('click', onClickMushroom);
  els.dailyBtn?.addEventListener('click', onDaily);
  els.refreshBtn?.addEventListener('click', sync);
  els.syncBtn?.addEventListener('click', sync);
  els.withdrawBtn?.addEventListener('click', onWithdraw);
  els.abandonDungeonBtn?.addEventListener('click', onAbandonDungeon);
  els.audioToggle?.addEventListener('click', () => toggleAudio());
  els.petFreeEggsBtn?.addEventListener('click', async () => { try { const result = await api('/api/pets/claim-free', { method: 'POST' }); state.data = result.state; render(); playSfx('reward'); showToast(`Получено ${result.eggsGranted} яйца`); } catch (e) { showToast(e.message, true); } });
  els.petHatchBtn?.addEventListener('click', async () => { try { const result = await api('/api/pets/hatch', { method: 'POST' }); state.data = result.state; render(); playSfx('reward'); showToast(`Вылупился: ${result.pet.name}`); } catch (e) { showToast(e.message, true); } });
  els.petBreedBtn?.addEventListener('click', async () => { try { const result = await api('/api/pets/breed', { method: 'POST', body: JSON.stringify({ petAId: els.petBreedA?.value, petBId: els.petBreedB?.value }) }); state.data = result.state; render(); playSfx('reward'); showToast(`Скрещивание: ${result.pet.name}`); } catch (e) { showToast(e.message, true); } });
  els.mutationSearch?.addEventListener('input', (event) => { state.mutationFilters.search = event.target.value; render(); });
  els.mutationSlotFilter?.addEventListener('change', (event) => { state.mutationFilters.slot = event.target.value; render(); });
  els.mutationEffectFilter?.addEventListener('change', (event) => { state.mutationFilters.effect = event.target.value; render(); });
  els.mutationRarityFilter?.addEventListener('change', (event) => { state.mutationFilters.rarity = event.target.value; render(); });
  els.mutationSourceFilter?.addEventListener('change', (event) => { state.mutationFilters.source = event.target.value; render(); });
  els.mutationSortFilter?.addEventListener('change', (event) => { state.mutationFilters.sort = event.target.value; render(); });
  els.chatSendBtn?.addEventListener('click', onSendChatMessage);
  els.chatReplyCancel?.addEventListener('click', clearReplyTarget);
  els.chatMessageInput?.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onSendChatMessage(); } });
  els.chatChannelList?.addEventListener('click', (event) => { const button = event.target.closest('[data-channel]'); if (!button) return; loadChannelMessages(button.dataset.channel).catch((e) => showToast(e.message, true)); });
  els.chatThreadList?.addEventListener('click', (event) => { const button = event.target.closest('[data-peer]'); if (!button) return; loadDirectMessages(button.dataset.peer).catch((e) => showToast(e.message, true)); });
  els.chatUserSearchResults?.addEventListener('click', (event) => { const button = event.target.closest('[data-peer]'); if (!button) return; loadDirectMessages(button.dataset.peer).catch((e) => showToast(e.message, true)); });
  els.chatMessageList?.addEventListener('click', (event) => { const button = event.target.closest('.reply-chat-msg'); if (!button) return; const msg = state.chatMessages.find((item) => Number(item.id) === Number(button.dataset.message)); if (msg) setReplyTarget(msg); });
  els.chatUserSearch?.addEventListener('input', (event) => { clearTimeout(state.chatSearchTimer); const value = event.target.value.trim(); state.chatSearchTimer = setTimeout(() => { searchChatUsersRemote(value).catch(() => {}); }, 220); });
  els.moderationUserSearch?.addEventListener('input', (event) => { clearTimeout(state.panelSearchTimers.mod); const value = event.target.value.trim(); state.panelSearchTimers.mod = setTimeout(() => { loadModerationPanel(value).catch((e) => showToast(e.message, true)); }, 220); });
  els.adminUserSearch?.addEventListener('input', (event) => { clearTimeout(state.panelSearchTimers.admin); const value = event.target.value.trim(); state.panelSearchTimers.admin = setTimeout(() => { loadAdminPanel(value).catch((e) => showToast(e.message, true)); }, 220); });
  els.sceneMenuToggle?.addEventListener('click', () => { state.menuOpen = !state.menuOpen; els.sceneMenuDrawer?.classList.toggle('show', state.menuOpen); renderSceneMenu(); });
  els.sceneMenuClose?.addEventListener('click', closeSceneMenu);
  els.sceneMenuDrawer?.addEventListener('click', (event) => { if (event.target === els.sceneMenuDrawer) closeSceneMenu(); });
  els.sceneMenuList?.addEventListener('click', (event) => { const button = event.target.closest('[data-tab]'); if (!button) return; activateTab(button.dataset.tab); });
  els.moderationMessageList?.addEventListener('click', async (event) => {
    const del = event.target.closest('.mod-delete');
    if (!del) return;
    try {
      const result = await api('/api/chat/mod/delete-message', { method: 'POST', body: JSON.stringify({ messageId: Number(del.dataset.message), reason: 'Удалено модератором' }) });
      state.moderation = result.moderation;
      renderModeration();
      showToast('Сообщение удалено');
    } catch (e) { showToast(e.message, true); }
  });
  els.moderationUserList?.addEventListener('click', async (event) => {
    const mute = event.target.closest('.mod-mute');
    const unmute = event.target.closest('.mod-unmute');
    const button = mute || unmute;
    if (!button) return;
    try {
      const mode = mute ? 'mute' : 'unmute';
      const body = { userId: Number(button.dataset.user), mode, minutes: Number(button.dataset.minutes || 60) };
      const result = await api('/api/chat/mod/restrict', { method: 'POST', body: JSON.stringify(body) });
      state.moderation = result.moderation;
      renderModeration();
      showToast(mode === 'mute' ? 'Игрок временно ограничен' : 'Ограничение снято');
    } catch (e) { showToast(e.message, true); }
  });
  els.adminUserList?.addEventListener('click', async (event) => {
    const roleBtn = event.target.closest('.admin-role');
    const banBtn = event.target.closest('.admin-ban');
    if (!roleBtn && !banBtn) return;
    try {
      if (roleBtn) {
        const result = await api('/api/chat/admin/set-role', { method: 'POST', body: JSON.stringify({ userId: Number(roleBtn.dataset.user), role: roleBtn.dataset.role }) });
        state.adminPanel = result.admin;
        renderAdmin();
        showToast('Роль обновлена');
      } else if (banBtn) {
        const result = await api('/api/chat/mod/restrict', { method: 'POST', body: JSON.stringify({ userId: Number(banBtn.dataset.user), mode: banBtn.dataset.mode }) });
        state.moderation = result.moderation;
        loadAdminPanel().catch(() => {});
        showToast(banBtn.dataset.mode === 'ban' ? 'Игрок заблокирован в чате' : 'Блокировка снята');
      }
    } catch (e) { showToast(e.message, true); }
  });
  els.articleClose?.addEventListener('click', () => els.articleModal.classList.remove('show'));
  els.articleModal?.addEventListener('click', (event) => { if (event.target === els.articleModal) els.articleModal.classList.remove('show'); });
  els.dungeonRewardClose?.addEventListener('click', () => els.dungeonRewardModal.classList.remove('show'));
  els.dungeonRewardModal?.addEventListener('click', (event) => { if (event.target === els.dungeonRewardModal) els.dungeonRewardModal.classList.remove('show'); });
};


Object.assign(state, {
  chatPaging: { hasMore: false, nextBeforeId: null },
  adminAccount: null,
});
Object.assign(els, {
  moderationReportList: document.getElementById('moderation-report-list'),
  moderationLogList: document.getElementById('moderation-log-list'),
  reportSummary: document.getElementById('report-summary'),
  adminAccountBox: document.getElementById('admin-account-box'),
  adminGrantList: document.getElementById('admin-grant-list'),
});

const baseLoadModerationPanelV11 = loadModerationPanel;
const baseLoadAdminPanelV11 = loadAdminPanel;
const baseRenderAdminV11 = renderAdmin;

async function loadOlderChatHistory() {
  if (!state.chatPaging?.hasMore || !state.chatPaging?.nextBeforeId) return;
  try {
    let result;
    if (state.chat.mode === 'direct') {
      result = await api(`/api/chat/direct?peerId=${encodeURIComponent(state.chat.peerId)}&beforeId=${encodeURIComponent(state.chatPaging.nextBeforeId)}&limit=40`);
    } else {
      result = await api(`/api/chat/channel?channel=${encodeURIComponent(state.chat.channel || 'general')}&beforeId=${encodeURIComponent(state.chatPaging.nextBeforeId)}&limit=40`);
    }
    state.chatMessages = [...(result.messages || []), ...state.chatMessages];
    state.chatPaging = { hasMore: Boolean(result.hasMore), nextBeforeId: result.nextBeforeId || null };
    renderChat();
  } catch (e) {
    showToast(e.message, true);
  }
}

loadChannelMessages = async function loadChannelMessagesV12(channelKey) {
  const data = await api(`/api/chat/channel?channel=${encodeURIComponent(channelKey)}&limit=40`);
  state.chat.mode = 'channel';
  state.chat.channel = data.channel || channelKey;
  state.chat.peerId = null;
  state.chat.peer = null;
  state.chatMessages = data.messages || [];
  state.chatPaging = { hasMore: Boolean(data.hasMore), nextBeforeId: data.nextBeforeId || null };
  renderChat(true);
  const lastId = state.chatMessages[state.chatMessages.length - 1]?.id;
  if (lastId) markChatRead('channel', { channel: state.chat.channel, messageId: lastId });
};

loadDirectMessages = async function loadDirectMessagesV12(peerId) {
  const data = await api(`/api/chat/direct?peerId=${encodeURIComponent(peerId)}&limit=40`);
  state.chat.mode = 'direct';
  state.chat.peerId = Number(peerId);
  state.chat.peer = data.peer || null;
  state.chatMessages = data.messages || [];
  state.chatPaging = { hasMore: Boolean(data.hasMore), nextBeforeId: data.nextBeforeId || null };
  renderChat(true);
  const lastId = state.chatMessages[state.chatMessages.length - 1]?.id;
  if (lastId) markChatRead('direct', { peerId: state.chat.peerId, messageId: lastId });
};

renderChat = function renderChatV12(scrollToBottom = false) {
  if (!els.chatChannelList || !els.chatMessageList) return;
  const channels = state.chatBootstrap?.channels || [];
  const threads = state.chatBootstrap?.threads || [];
  const searchResults = state.chat.searchResults || state.chatBootstrap?.suggestions || [];
  const unread = state.chatBootstrap?.unread || {};

  els.chatRolePill && (els.chatRolePill.textContent = `Роль: ${state.chatBootstrap?.currentRole || 'player'}`);

  els.chatChannelList.innerHTML = channels.map((channel) => {
    const badge = unread.channels?.[channel.key];
    const count = Number(badge?.unreadCount || 0);
    const replies = Number(badge?.unreadReplies || 0);
    return `
      <button class="chat-nav-btn ${state.chat.mode === 'channel' && state.chat.channel === channel.key ? 'active' : ''}" data-channel="${channel.key}">
        <strong>${esc(channel.title)}</strong>
        <span>${esc(channel.description)}</span>
        <small>${count ? `${count} новых` : '—'}${replies ? ` • ${replies} ответов` : ''}</small>
      </button>`;
  }).join('');

  els.chatThreadList.innerHTML = threads.length
    ? threads.map((thread) => `
      <button class="chat-thread-btn ${state.chat.mode === 'direct' && Number(state.chat.peerId) === Number(thread.peer.id) ? 'active' : ''}" data-peer="${thread.peer.id}">
        <div class="chat-thread-top"><strong>${esc(thread.peer.name)}</strong><span>${timeLabel(thread.lastMessage.created_at)}</span></div>
        <small>ур. ${thread.peer.level || 1} ${thread.unreadCount ? `• ${thread.unreadCount} новых` : ''}${thread.unreadReplies ? ` • ${thread.unreadReplies} ответов` : ''}</small>
        <p>${esc(thread.lastMessage.text || '')}</p>
      </button>`).join('')
    : '<div class="empty-state compact">Личных переписок пока нет.</div>';

  els.chatUserSearchResults.innerHTML = searchResults.length
    ? searchResults.map((user) => `
      <button class="chat-user-btn" data-peer="${user.id}">
        <strong>${esc(user.name)}</strong><span>ID ${user.id}</span><small>ур. ${user.level || 1} • ${fmt(user.points || 0)} очков ${user.role && user.role !== 'player' ? '• ' + user.role : ''}</small>
      </button>`).join('')
    : '<div class="empty-state compact">Игроки не найдены.</div>';

  const title = state.chat.mode === 'direct'
    ? (state.chat.peer?.name || 'Личная переписка')
    : (channels.find((item) => item.key === state.chat.channel)?.title || 'Общий канал');
  const subtitle = state.chat.mode === 'direct'
    ? `Личные сообщения только для двоих. Новые сообщения приходят мгновенно.`
    : 'Канал синхронизирован для всех игроков через поток обновлений';
  els.chatTitle.textContent = title;
  els.chatSubtitle.textContent = subtitle;
  if (els.chatMessageInput) els.chatMessageInput.placeholder = state.chat.mode === 'direct' ? `Сообщение для ${title}...` : `Написать в канал «${title}»...`;

  const historyTop = state.chatPaging?.hasMore ? `<div class="chat-history-top"><button class="ghost-btn tiny" id="chat-load-more-btn">Загрузить более ранние сообщения</button></div>` : '';
  const body = state.chatMessages.length
    ? state.chatMessages.map((message) => {
      const mine = Number(message.sender?.id || message.from_user_id) === Number(state.chatBootstrap?.currentUserId || 0);
      const reportBtn = !mine && !message.deleted ? `<button class="ghost-btn tiny report-chat-msg" data-message="${message.id}">Жалоба</button>` : '';
      return `
        <div class="chat-message ${mine ? 'mine' : ''} ${message.deleted ? 'deleted' : ''}">
          <div class="chat-message-head"><strong>${esc(message.sender?.name || 'Игрок')}</strong>${messageMetaBadge(message.sender?.role)}<span>${timeLabel(message.created_at)}</span></div>
          ${message.reply ? `<div class="chat-reply-inline"><small>Ответ на ${esc(message.reply.sender_name)}</small><p>${esc(message.reply.text)}</p></div>` : ''}
          <div class="chat-message-body">${esc(message.text)}</div>
          <div class="chat-message-actions">${!message.deleted ? `<button class="ghost-btn tiny reply-chat-msg" data-message="${message.id}">Ответить</button>` : ''}${reportBtn}</div>
        </div>`;
    }).join('')
    : '<div class="empty-state">Сообщений пока нет. Начни разговор первым.</div>';
  els.chatMessageList.innerHTML = historyTop + body;
  if (scrollToBottom) els.chatMessageList.scrollTop = els.chatMessageList.scrollHeight + 9999;
};

onSendChatMessage = async function onSendChatMessageV12() {
  const text = (els.chatMessageInput?.value || '').trim();
  if (!text) return;
  try {
    const replyToId = state.chatReply?.id || null;
    if (state.chat.mode === 'direct') {
      if (!state.chat.peerId) throw new Error('Сначала выбери собеседника.');
      const result = await api('/api/chat/direct', { method: 'POST', body: JSON.stringify({ peerId: state.chat.peerId, text, replyToId }) });
      state.chatMessages = result.messages || [];
      state.chatPaging = { hasMore: Boolean(result.hasMore), nextBeforeId: result.nextBeforeId || null };
      if (state.chatBootstrap) state.chatBootstrap.threads = result.threads || state.chatBootstrap.threads;
    } else {
      const result = await api('/api/chat/channel', { method: 'POST', body: JSON.stringify({ channel: state.chat.channel || 'general', text, replyToId }) });
      state.chatMessages = result.messages || [];
      state.chatPaging = { hasMore: Boolean(result.hasMore), nextBeforeId: result.nextBeforeId || null };
    }
    if (els.chatMessageInput) els.chatMessageInput.value = '';
    clearReplyTarget();
    renderChat(true);
    loadChatBootstrap().catch(() => {});
  } catch (e) {
    showToast(e.message, true);
  }
};

loadModerationPanel = async function loadModerationPanelV12(query = '') {
  if (!state.chatBootstrap?.permissions?.canViewModerator) return;
  state.moderation = await api(`/api/chat/mod/bootstrap?query=${encodeURIComponent(query)}`);
  renderModeration();
};

loadAdminPanel = async function loadAdminPanelV12(query = '') {
  if (!state.chatBootstrap?.permissions?.canViewAdmin) return;
  state.adminPanel = await api(`/api/chat/admin/bootstrap?query=${encodeURIComponent(query)}`);
  state.adminAccount = await api('/api/chat/admin/account');
  renderAdmin();
};

renderModeration = function renderModerationV12() {
  if (!els.moderationMessageList) return;
  const data = state.moderation;
  if (!data) {
    els.moderationMessageList.innerHTML = '<div class="empty-state">Нет доступа к модерации.</div>';
    if (els.moderationReportList) els.moderationReportList.innerHTML = '';
    if (els.moderationLogList) els.moderationLogList.innerHTML = '';
    return;
  }
  els.moderationSummary.textContent = `Пользователей: ${data.stats.totalUsers} • мутов: ${data.stats.mutedUsers} • банов: ${data.stats.bannedUsers} • ${data.stats.searchMode || ''}`;
  if (els.reportSummary) els.reportSummary.textContent = `Открытых жалоб: ${data.stats.openReports || 0}`;
  els.moderationMessageList.innerHTML = (data.recentMessages || []).map((msg) => `
    <div class="mod-msg-card ${msg.deleted ? 'deleted' : ''}">
      <div class="chat-message-head"><strong>${esc(msg.sender.name)}</strong>${messageMetaBadge(msg.sender.role)}<span>${timeLabel(msg.created_at)}</span></div>
      <small>${msg.scope === 'channel' ? `#${msg.channel}` : `ЛС → ${esc(msg.target?.name || 'игрок')}`}${msg.reportsOpen ? ` • жалоб: ${msg.reportsOpen}` : ''}</small>
      ${msg.reply ? `<div class="chat-reply-inline"><small>Ответ на ${esc(msg.reply.sender_name)}</small><p>${esc(msg.reply.text)}</p></div>` : ''}
      <p>${esc(msg.text)}</p>
      <div class="mod-actions">${!msg.deleted ? `<button class="ghost-btn danger mod-delete" data-message="${msg.id}">Удалить</button>` : '<span class="muted">Удалено</span>'}</div>
    </div>`).join('');
  els.moderationUserList.innerHTML = !(data.users || []).length ? '<div class="empty-state compact">Введите имя, ID или @тег игрока для поиска.</div>' : (data.users || []).map((user) => `
    <div class="mod-user-card">
      <div><strong>${esc(user.name)}</strong> <small>${user.username ? '@' + esc(user.username) : ''}</small><div class="muted small">${fmt(user.points)} очков • ${user.role}</div></div>
      <div class="mod-actions">
        <button class="ghost-btn tiny mod-mute" data-user="${user.id}" data-minutes="60">Мут 1ч</button>
        <button class="ghost-btn tiny mod-unmute" data-user="${user.id}">Размут</button>
      </div>
    </div>`).join('');
  if (els.moderationReportList) els.moderationReportList.innerHTML = (data.reports || []).length ? (data.reports || []).map((report) => `
    <div class="mod-msg-card">
      <div class="chat-message-head"><strong>#${report.id}</strong><span>${timeLabel(report.created_at)}</span></div>
      <small>${report.scope === 'channel' ? `#${report.channel}` : 'Личные сообщения'} • жалоба от ${esc(report.reporter.name)}</small>
      <p><strong>${esc(report.reportedUser.name)}</strong>: ${esc(report.snapshot?.text || '')}</p>
      <div class="muted small">Причина: ${esc(report.reason)}</div>
      <div class="mod-actions"><button class="cta-btn tiny report-resolve" data-report="${report.id}" data-resolution="resolved">В работу</button><button class="ghost-btn tiny report-resolve" data-report="${report.id}" data-resolution="dismissed">Отклонить</button></div>
    </div>`).join('') : '<div class="empty-state compact">Открытых жалоб нет.</div>';
  if (els.moderationLogList) els.moderationLogList.innerHTML = (data.logs || []).length ? (data.logs || []).map((log) => `
    <div class="mod-user-card compact-log">
      <div><strong>${esc(log.actor?.name || 'Система')}</strong><div class="muted small">${esc(log.action)} • ${timeLabel(log.created_at)}</div></div>
      <div class="muted small">${esc(JSON.stringify(log.payload || {}))}</div>
    </div>`).join('') : '<div class="empty-state compact">Логов пока нет.</div>';
};

function renderAdminAccount() {
  const panel = state.adminAccount;
  if (!els.adminAccountBox || !els.adminGrantList) return;
  if (!panel?.state) {
    els.adminAccountBox.innerHTML = '<div class="empty-state compact">Нет данных по аккаунту.</div>';
    els.adminGrantList.innerHTML = '';
    return;
  }
  const profile = panel.state.profile || {};
  els.adminAccountBox.innerHTML = `
    <div class="mod-user-card">
      <div><strong>${esc(profile.firstName || 'Админ')}</strong><div class="muted small">ур. ${profile.level || 1} • ${fmt(profile.points || 0)} очков • ключей: ${fmt(profile.dungeonKeys || 0)}</div></div>
      <div class="muted small">Свободные таланты: ${fmt(profile.talentPoints || 0)} • ключи: ${fmt(profile.dungeonKeys || 0)}</div>
    </div>
    <div class="mod-actions top-gap"><button class="ghost-btn tiny admin-grant-keys" data-amount="1">+1 ключ</button><button class="ghost-btn tiny admin-grant-keys" data-amount="5">+5 ключей</button><button class="ghost-btn tiny admin-grant-keys" data-amount="10">+10 ключей</button></div>`;
  els.adminGrantList.innerHTML = (panel.store || []).slice(0, 18).map((item) => `
    <div class="mod-user-card compact-log">
      <div><strong>${esc(item.title)}</strong><div class="muted small">${esc(item.description || '')}</div></div>
      <div class="mod-actions"><button class="cta-btn tiny admin-free-sku" data-sku="${item.sku}">Выдать бесплатно</button></div>
    </div>`).join('');
}

renderAdmin = function renderAdminV12() {
  baseRenderAdminV11();
  renderAdminAccount();
};

const baseMountEventsV11 = mountEvents;
mountEvents = function mountEventsV12() {
  baseMountEventsV11();
  els.chatMessageList?.addEventListener('click', async (event) => {
    const reportBtn = event.target.closest('.report-chat-msg');
    const loadMoreBtn = event.target.closest('#chat-load-more-btn');
    if (loadMoreBtn) return loadOlderChatHistory();
    if (!reportBtn) return;
    const reason = window.prompt('Коротко укажи причину жалобы:', 'spam');
    if (reason === null) return;
    try {
      await api('/api/chat/report', { method: 'POST', body: JSON.stringify({ messageId: Number(reportBtn.dataset.message), reason }) });
      showToast('Жалоба отправлена модераторам');
    } catch (e) { showToast(e.message, true); }
  });
  els.moderationReportList?.addEventListener('click', async (event) => {
    const button = event.target.closest('.report-resolve');
    if (!button) return;
    try {
      const result = await api('/api/chat/mod/report-action', { method: 'POST', body: JSON.stringify({ reportId: Number(button.dataset.report), resolution: button.dataset.resolution }) });
      state.moderation = result.moderation;
      if (result.admin) state.adminPanel = result.admin;
      renderModeration();
      showToast('Жалоба обработана');
    } catch (e) { showToast(e.message, true); }
  });
  els.adminAccountBox?.addEventListener('click', async (event) => {
    const grantBtn = event.target.closest('.admin-grant-keys');
    if (!grantBtn) return;
    try {
      const result = await api('/api/chat/admin/account/grant-keys', { method: 'POST', body: JSON.stringify({ amount: Number(grantBtn.dataset.amount || 1) }) });
      state.data = result.state;
      state.adminAccount = await api('/api/chat/admin/account');
      render();
      renderAdmin();
      showToast(`Выдано ключей: ${result.amount}`);
    } catch (e) { showToast(e.message, true); }
  });
  els.adminGrantList?.addEventListener('click', async (event) => {
    const button = event.target.closest('.admin-free-sku');
    if (!button) return;
    try {
      const result = await api('/api/chat/admin/account/free-sku', { method: 'POST', body: JSON.stringify({ sku: button.dataset.sku }) });
      state.data = result.state;
      state.adminAccount = await api('/api/chat/admin/account');
      render();
      renderAdmin();
      showToast(`Бесплатно получено: ${result.item.title}`);
    } catch (e) { showToast(e.message, true); }
  });
};


Object.assign(els, {
  infoModal: document.getElementById('info-modal'),
  infoClose: document.getElementById('info-close'),
  infoTitle: document.getElementById('info-title'),
  infoSubtitle: document.getElementById('info-subtitle'),
  infoList: document.getElementById('info-list'),
  moderationShortcut: document.getElementById('moderation-shortcut'),
  adminShortcut: document.getElementById('admin-shortcut'),
  wheelOddsBtn: document.getElementById('wheel-odds-btn'),
});

const updateRoleVisibilityBaseV13 = updateRoleVisibility;
updateRoleVisibility = function updateRoleVisibilityV13() {
  updateRoleVisibilityBaseV13();
  const perms = state.chatBootstrap?.permissions || {};
  els.moderationShortcut?.classList.toggle('role-hidden', !perms.canViewModerator);
  els.adminShortcut?.classList.toggle('role-hidden', !perms.canViewAdmin);
  renderSceneMenu();
};

function openInfoModal(title, subtitle, rows = [], type = 'generic') {
  if (!els.infoModal || !els.infoList) return;
  els.infoTitle.textContent = title || 'Шансы';
  els.infoSubtitle.textContent = subtitle || '';
  if (type === 'wheel') {
    els.infoList.innerHTML = rows.map((row) => `<div class="info-row"><div><strong>${esc(row.label)}</strong><div class="muted small">Старый режим рулетки отключён в v17</div></div><div class="info-percent">${row.percent}%</div></div>`).join('');
  } else {
    els.infoList.innerHTML = rows.map((row) => `<div class="info-row"><div><strong>${esc(row.label || row.rarity || '')}</strong></div><div class="info-percent">${row.percent}%</div></div>`).join('');
  }
  els.infoModal.classList.add('show');
}

async function showDungeonInfo(dungeonKey, tier) {
  try {
    const data = await api(`/api/info/dungeon?dungeonKey=${encodeURIComponent(dungeonKey)}&tier=${encodeURIComponent(tier)}`);
    const rows = (data.rows || []).map((row) => ({ ...row, label: row.label || row.icon ? `${row.icon || ''} ${row.label || ''}`.trim() : row.rarity }));
    openInfoModal(data.title, data.subtitle, rows, data.type);
  } catch (e) { showToast(e.message, true); }
}

async function showChestInfo(chestKey) {
  try {
    const data = await api(`/api/info/chest?chestKey=${encodeURIComponent(chestKey)}`);
    openInfoModal(data.title, data.subtitle, data.rows || [], data.type);
  } catch (e) { showToast(e.message, true); }
}

async function showWheelOdds() {
  try {
    const data = await api('/api/info/wheel');
    openInfoModal(data.title, data.subtitle, data.rows || [], 'wheel');
  } catch (e) { showToast(e.message, true); }
}

function markBoardReveal(keys = []) {
  requestAnimationFrame(() => {
    keys.forEach((key) => {
      const [row, col] = key.split(':');
      const cell = document.querySelector(`.board-cell[data-row="${row}"][data-col="${col}"]`);
      if (cell) {
        cell.classList.add('drop-in');
        setTimeout(() => cell.classList.remove('drop-in'), 380);
      }
    });
  });
}

const animateBoardTransitionBaseV13 = animateBoardTransition;
animateBoardTransition = async function animateBoardTransitionV13(oldBoard, newBoard, from, to) {
  await animateBoardTransitionBaseV13(oldBoard, newBoard, from, to);
  const changed = [];
  for (let r = 0; r < Math.max(oldBoard.length, newBoard.length); r += 1) {
    for (let c = 0; c < Math.max(oldBoard[0]?.length || 0, newBoard[0]?.length || 0); c += 1) {
      if (oldBoard?.[r]?.[c] !== newBoard?.[r]?.[c]) changed.push(`${r}:${c}`);
    }
  }
  state.pendingBoardReveal = changed;
};

const renderSessionBaseV13 = renderSession;
renderSession = function renderSessionV13(session) {
  renderSessionBaseV13(session);
  if (session?.mode === 'match3' && Array.isArray(state.pendingBoardReveal) && state.pendingBoardReveal.length) {
    const keys = [...state.pendingBoardReveal];
    state.pendingBoardReveal = [];
    markBoardReveal(keys);
  }
};

const bindDynamicEventsBaseV13 = bindDynamicEvents;
bindDynamicEvents = function bindDynamicEventsV13() {
  bindDynamicEventsBaseV13();
  document.querySelectorAll('.show-dungeon-info').forEach((button) => button.onclick = () => showDungeonInfo(button.dataset.dungeon, button.dataset.tier));
  document.querySelectorAll('.show-chest-info').forEach((button) => button.onclick = () => showChestInfo(button.dataset.chest));
  els.wheelOddsBtn && (els.wheelOddsBtn.onclick = () => showWheelOdds());
  els.moderationShortcut && (els.moderationShortcut.onclick = () => activateTab('moderation'));
  els.adminShortcut && (els.adminShortcut.onclick = () => activateTab('admin'));
};

const mountEventsBaseV13 = mountEvents;
mountEvents = function mountEventsV13() {
  mountEventsBaseV13();
  els.infoClose?.addEventListener('click', () => els.infoModal.classList.remove('show'));
  els.infoModal?.addEventListener('click', (event) => { if (event.target === els.infoModal) els.infoModal.classList.remove('show'); });
  els.wheelOddsBtn?.addEventListener('click', showWheelOdds);
  els.moderationShortcut?.addEventListener('click', () => activateTab('moderation'));
  els.adminShortcut?.addEventListener('click', () => activateTab('admin'));
};

const renderBaseV13 = render;
render = function renderV13() {
  renderBaseV13();
  updateRoleVisibility();
};

mountEvents();
Promise.resolve(initTelegramUi()).finally(() => {
  renderSceneMenu();
  sync();
});

// === v15 overrides: payments diagnostics, compact moderation/admin panels, better board flow ===
els.moderationLogSearch = document.getElementById('moderation-log-search');
els.moderationMessagePager = document.getElementById('moderation-message-pager');
els.moderationReportPager = document.getElementById('moderation-report-pager');
els.moderationUserPager = document.getElementById('moderation-user-pager');
els.moderationLogPager = document.getElementById('moderation-log-pager');
els.adminUserPager = document.getElementById('admin-user-pager');
state.panelPages ||= { modMessages: 1, modReports: 1, modUsers: 1, modLogs: 1, adminUsers: 1 };
state.panelFilters ||= { modQuery: '', adminQuery: '', modLogActor: '' };

function pageItems(pageData) {
  if (Array.isArray(pageData)) return pageData;
  return pageData?.items || [];
}

function pagerHtml(pageData, target) {
  if (!pageData) return '';
  const page = Number(pageData.page || 1);
  const pages = Number(pageData.pages || 1);
  if (pages <= 1) return `<span class="pager-label">${pageData.total || 0} записей</span>`;
  return `
    <button class="ghost-btn tiny" data-page-target="${target}" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>← Назад</button>
    <span class="pager-label">Стр. ${page}/${pages}</span>
    <button class="ghost-btn tiny" data-page-target="${target}" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Вперёд →</button>`;
}

function shortPayload(log) {
  const p = log?.payload || {};
  if (p.reason) return `Причина: ${p.reason}`;
  if (p.userId) return `Игрок #${p.userId}`;
  if (p.messageId) return `Сообщение #${p.messageId}`;
  if (p.sku) return `SKU: ${p.sku}`;
  if (p.amount) return `Кол-во: ${p.amount}`;
  return Object.keys(p).length ? JSON.stringify(p) : 'Без деталей';
}

const renderAdminAccountV15 = renderAdminAccount;

loadModerationPanel = async function loadModerationPanelV15(query = '', overrides = {}) {
  if (!state.chatBootstrap?.permissions?.canViewModerator) return;
  const normalizedQuery = String(query || els.moderationUserSearch?.value || '').trim();
  const logActor = String(overrides.logActor ?? els.moderationLogSearch?.value ?? state.panelFilters.modLogActor ?? '').trim();
  if (normalizedQuery !== state.panelFilters.modQuery) {
    state.panelPages.modUsers = 1;
    state.panelPages.modMessages = 1;
    state.panelPages.modReports = 1;
  }
  if (logActor !== state.panelFilters.modLogActor) state.panelPages.modLogs = 1;
  state.panelFilters.modQuery = normalizedQuery;
  state.panelFilters.modLogActor = logActor;
  if (overrides.pageTarget === 'messages') state.panelPages.modMessages = Number(overrides.page || 1);
  if (overrides.pageTarget === 'reports') state.panelPages.modReports = Number(overrides.page || 1);
  if (overrides.pageTarget === 'users') state.panelPages.modUsers = Number(overrides.page || 1);
  if (overrides.pageTarget === 'logs') state.panelPages.modLogs = Number(overrides.page || 1);
  const url = `/api/chat/mod/bootstrap?query=${encodeURIComponent(normalizedQuery)}&messagePage=${state.panelPages.modMessages}&reportPage=${state.panelPages.modReports}&userPage=${state.panelPages.modUsers}&logPage=${state.panelPages.modLogs}&logActor=${encodeURIComponent(logActor)}`;
  state.moderation = await api(url);
  renderModeration();
};

loadAdminPanel = async function loadAdminPanelV15(query = '', overrides = {}) {
  if (!state.chatBootstrap?.permissions?.canViewAdmin) return;
  const normalizedQuery = String(query || els.adminUserSearch?.value || '').trim();
  if (normalizedQuery !== state.panelFilters.adminQuery) state.panelPages.adminUsers = 1;
  state.panelFilters.adminQuery = normalizedQuery;
  if (overrides.pageTarget === 'users') state.panelPages.adminUsers = Number(overrides.page || 1);
  const url = `/api/chat/admin/bootstrap?query=${encodeURIComponent(normalizedQuery)}&userPage=${state.panelPages.adminUsers}&messagePage=${state.panelPages.modMessages}&reportPage=${state.panelPages.modReports}&logPage=${state.panelPages.modLogs}&logActor=${encodeURIComponent(state.panelFilters.modLogActor || '')}`;
  state.adminPanel = await api(url);
  state.adminAccount = await api('/api/chat/admin/account');
  renderAdmin();
};

renderModeration = function renderModerationV15() {
  if (!els.moderationMessageList) return;
  const data = state.moderation;
  if (!data) {
    els.moderationMessageList.innerHTML = '<div class="empty-state">Нет доступа к модерации.</div>';
    if (els.moderationReportList) els.moderationReportList.innerHTML = '';
    if (els.moderationLogList) els.moderationLogList.innerHTML = '';
    return;
  }
  const messagePage = data.recentMessages || { items: [] };
  const reportPage = data.reports || { items: [] };
  const userPage = data.users || { items: [] };
  const logPage = data.logs || { items: [] };
  els.moderationSummary.textContent = `Пользователей: ${data.stats.totalUsers} • мутов: ${data.stats.mutedUsers} • банов: ${data.stats.bannedUsers} • ${data.stats.searchMode || ''}`;
  if (els.reportSummary) els.reportSummary.textContent = `Открытых жалоб: ${data.stats.openReports || 0}`;
  els.moderationMessageList.innerHTML = pageItems(messagePage).length ? pageItems(messagePage).map((msg) => `
    <div class="mod-msg-card compact ${msg.deleted ? 'deleted' : ''}">
      <div class="chat-message-head"><strong>${esc(msg.sender.name)}</strong>${messageMetaBadge(msg.sender.role)}<span>${timeLabel(msg.created_at)}</span></div>
      <small>${msg.scope === 'channel' ? `#${msg.channel}` : `ЛС → ${esc(msg.target?.name || 'игрок')}`}${msg.reportsOpen ? ` • жалоб: ${msg.reportsOpen}` : ''}</small>
      ${msg.reply ? `<div class="chat-reply-inline"><small>Ответ на ${esc(msg.reply.sender_name)}</small><p>${esc(msg.reply.text)}</p></div>` : ''}
      <p>${esc(msg.text)}</p>
      <div class="mod-actions">${!msg.deleted ? `<button class="ghost-btn danger tiny mod-delete" data-message="${msg.id}">Удалить</button>` : '<span class="muted">Удалено</span>'}</div>
    </div>`).join('') : '<div class="empty-state compact">Сообщений пока нет.</div>';
  if (els.moderationMessagePager) els.moderationMessagePager.innerHTML = pagerHtml(messagePage, 'mod-messages');

  els.moderationUserList.innerHTML = pageItems(userPage).length ? pageItems(userPage).map((user) => `
    <div class="mod-user-card compact-log">
      <div><strong>${esc(user.name)}</strong><div class="muted small">${fmt(user.points)} очков • ${user.role}</div></div>
      <div class="mod-actions">
        <button class="ghost-btn tiny mod-mute" data-user="${user.id}" data-minutes="60">Мут 1ч</button>
        <button class="ghost-btn tiny mod-unmute" data-user="${user.id}">Размут</button>
      </div>
    </div>`).join('') : '<div class="empty-state compact">Введите имя, ID или @тег игрока для поиска.</div>';
  if (els.moderationUserPager) els.moderationUserPager.innerHTML = pagerHtml(userPage, 'mod-users');

  if (els.moderationReportList) {
    els.moderationReportList.innerHTML = pageItems(reportPage).length ? pageItems(reportPage).map((report) => `
      <div class="mod-msg-card compact">
        <div class="chat-message-head"><strong>#${report.id}</strong><span>${timeLabel(report.created_at)}</span></div>
        <small>${report.scope === 'channel' ? `#${report.channel}` : 'Личные сообщения'} • жалоба от ${esc(report.reporter.name)}</small>
        <p><strong>${esc(report.reportedUser.name)}</strong>: ${esc(report.snapshot?.text || '')}</p>
        <div class="muted small">Причина: ${esc(report.reason)}</div>
        <div class="mod-actions"><button class="cta-btn tiny report-resolve" data-report="${report.id}" data-resolution="resolved">В работу</button><button class="ghost-btn tiny report-resolve" data-report="${report.id}" data-resolution="dismissed">Отклонить</button></div>
      </div>`).join('') : '<div class="empty-state compact">Открытых жалоб нет.</div>';
    if (els.moderationReportPager) els.moderationReportPager.innerHTML = pagerHtml(reportPage, 'mod-reports');
  }

  if (els.moderationLogList) {
    els.moderationLogList.innerHTML = pageItems(logPage).length ? pageItems(logPage).map((log) => `
      <div class="mod-user-card compact-log">
        <div><strong>${esc(log.actor?.name || 'Система')}</strong><div class="muted small">${esc(log.action)} • ${timeLabel(log.created_at)}</div></div>
        <div class="muted small">${esc(shortPayload(log))}</div>
      </div>`).join('') : '<div class="empty-state compact">Логов по текущему фильтру нет.</div>';
    if (els.moderationLogPager) els.moderationLogPager.innerHTML = pagerHtml(logPage, 'mod-logs');
  }
};

renderAdmin = function renderAdminV15() {
  if (!els.adminUserList) return;
  const data = state.adminPanel;
  if (!data) {
    els.adminUserList.innerHTML = '<div class="empty-state">Нет доступа к админке.</div>';
    renderAdminAccountV15();
    return;
  }
  const userPage = data.users || { items: [] };
  els.adminSummary.textContent = `Всего игроков: ${data.stats.totalUsers} • ${data.stats.searchMode || 'Ищи игрока вручную'}`;
  els.adminUserList.innerHTML = pageItems(userPage).length ? pageItems(userPage).map((user) => `
    <div class="mod-user-card compact-log">
      <div><strong>${esc(user.name)}</strong><div class="muted small">${fmt(user.points)} очков • роль: ${user.role}${user.username ? ` • @${esc(user.username)}` : ''}</div></div>
      <div class="mod-actions">
        <button class="ghost-btn tiny admin-role" data-user="${user.id}" data-role="player">Игрок</button>
        <button class="cta-btn tiny admin-role" data-user="${user.id}" data-role="moderator">Модер</button>
        <button class="ghost-btn danger tiny admin-ban" data-user="${user.id}" data-mode="ban">Бан</button>
        <button class="ghost-btn tiny admin-ban" data-user="${user.id}" data-mode="unban">Разбан</button>
      </div>
    </div>`).join('') : '<div class="empty-state compact">Сначала найди игрока по имени, ID или @тегу.</div>';
  if (els.adminUserPager) els.adminUserPager.innerHTML = pagerHtml(userPage, 'admin-users');
  renderAdminAccountV15();
};

activateTab = function activateTabV16(tab) {
  state.activeTab = tab;
  els.tabs.forEach((item) => item.classList.toggle('active', item.dataset.tab === tab));
  els.panels.forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tab}`));
  renderSceneMenu();
  closeSceneMenu();
  setTimeout(scrollToActivePanel, 20);
  if (tab === 'chat') openChatTabInitial().catch((e) => showToast(e.message, true));
  else if (tab === 'moderation') loadModerationPanel().catch((e) => showToast(e.message, true));
  else if (tab === 'admin') loadAdminPanel().catch((e) => showToast(e.message, true));
  else ensureTabData(tab).then(() => render()).catch((e) => showToast(e.message, true));
};

async function handlePanelPagerClick(target, page) {
  if (!page || page < 1) return;
  if (target === 'mod-messages') return loadModerationPanel(undefined, { pageTarget: 'messages', page });
  if (target === 'mod-reports') return loadModerationPanel(undefined, { pageTarget: 'reports', page });
  if (target === 'mod-users') return loadModerationPanel(undefined, { pageTarget: 'users', page });
  if (target === 'mod-logs') return loadModerationPanel(undefined, { pageTarget: 'logs', page });
  if (target === 'admin-users') return loadAdminPanel(undefined, { pageTarget: 'users', page });
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-page-target]');
  if (!button || button.disabled) return;
  handlePanelPagerClick(button.dataset.pageTarget, Number(button.dataset.page || 1)).catch((e) => showToast(e.message, true));
});

els.moderationLogSearch?.addEventListener('input', (event) => {
  clearTimeout(state.panelSearchTimers.modLog);
  const value = event.target.value.trim();
  state.panelSearchTimers.modLog = setTimeout(() => {
    loadModerationPanel(undefined, { logActor: value }).catch((e) => showToast(e.message, true));
  }, 220);
});

animateBoardTransition = async function animateBoardTransitionV15(oldBoard, newBoard, from, to) {
  if (!oldBoard?.length || !newBoard?.length) return;
  const grid = document.querySelector('.board-grid');
  if (!grid) return;
  grid.classList.add('animating');
  const fromEl = grid.querySelector(`[data-row="${from.row}"][data-col="${from.col}"]`);
  const toEl = grid.querySelector(`[data-row="${to.row}"][data-col="${to.col}"]`);
  [fromEl, toEl].forEach((el) => el?.classList.add('swap-highlight'));
  const clones = [];
  for (const [src, dst] of [[fromEl, toEl], [toEl, fromEl]]) {
    if (!src || !dst) continue;
    const s = src.getBoundingClientRect();
    const d = dst.getBoundingClientRect();
    const clone = src.cloneNode(true);
    clone.className = `board-fly ${src.className}`;
    clone.style.left = `${s.left}px`;
    clone.style.top = `${s.top}px`;
    clone.style.opacity = '0.98';
    document.body.appendChild(clone);
    requestAnimationFrame(() => {
      clone.style.transform = `translate(${d.left - s.left}px, ${d.top - s.top}px) scale(1.02)`;
    });
    clones.push(clone);
  }
  await new Promise((resolve) => setTimeout(resolve, 260));
  const changed = [];
  for (let r = 0; r < Math.max(oldBoard.length, newBoard.length); r += 1) {
    for (let c = 0; c < Math.max(oldBoard[0]?.length || 0, newBoard[0]?.length || 0); c += 1) {
      if (oldBoard?.[r]?.[c] !== newBoard?.[r]?.[c]) changed.push({ row: r, col: c });
    }
  }
  changed.forEach(({ row, col }, index) => {
    const cell = grid.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    if (!cell) return;
    cell.style.opacity = '0';
    cell.style.transform = 'translateY(-12px) scale(.9)';
    setTimeout(() => {
      cell.style.transition = 'transform .34s cubic-bezier(.16,1,.3,1), opacity .28s ease';
      cell.style.opacity = '1';
      cell.style.transform = 'translateY(0) scale(1)';
    }, 35 + index * 10);
    setTimeout(() => {
      cell.style.transition = '';
      cell.style.opacity = '';
      cell.style.transform = '';
    }, 520 + index * 10);
  });
  clones.forEach((node) => {
    node.style.opacity = '0';
    setTimeout(() => node.remove(), 260);
  });
  setTimeout(() => [fromEl, toEl].forEach((el) => el?.classList.remove('swap-highlight')), 260);
  await new Promise((resolve) => setTimeout(resolve, 420));
  grid.classList.remove('animating');
};


document.querySelectorAll('.tab-group-btn').forEach((button) => button.addEventListener('click', () => {
  applyTabGroup(button.dataset.tabGroup || 'core');
  trackClientEvent('tab_group_selected', { group: button.dataset.tabGroup || 'core' });
}));
applyTabGroup(state.activeTabGroup);


// === v21 overrides: aggressive Stars conversion, retention layer, premium onboarding ===
const STORE_KIND_LABELS_V21 = { battle_pass: 'battle pass', pet: 'pet', currency: 'currency', bonus: 'boost', dungeon: 'dungeon', talent: 'talent', chest: 'chest', cosmetic: 'premium', bundle: 'offer' };

function ensurePremiumLayersV21() {
  const farmPanel = document.getElementById('tab-farm');
  if (farmPanel && !document.getElementById('retention-hub')) farmPanel.insertAdjacentHTML('afterbegin', '<div id="retention-hub" class="top-gap"></div>');
  const shopPanel = document.getElementById('tab-shop');
  if (shopPanel && !document.getElementById('shop-conversion-hub')) shopPanel.insertAdjacentHTML('afterbegin', '<div id="shop-conversion-hub" class="top-gap"></div>');
  const tasksPanel = document.getElementById('tab-tasks');
  if (tasksPanel && !document.getElementById('sticky-quests-hub')) tasksPanel.insertAdjacentHTML('afterbegin', '<div id="sticky-quests-hub" class="top-gap"></div>');
  if (!document.getElementById('onboarding-modal-v21')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="modal" id="onboarding-modal-v21">
        <div class="modal-content premium-onboarding-shell">
          <button class="icon-btn premium-onboarding-close" id="premium-onboarding-close" type="button">✕</button>
          <div class="premium-onboarding-hero">
            <div>
              <div class="meta-row"><span class="tag-chip">Premium onboarding</span><span class="status-chip">Telegram-ready</span></div>
              <h2 id="premium-onboarding-title">Mushroom Forge Premium</h2>
              <p id="premium-onboarding-subtitle"></p>
              <div class="premium-onboarding-perks" id="premium-onboarding-perks"></div>
            </div>
            <div class="premium-onboarding-badge">
              <div class="premium-orb"></div>
              <strong>Welcome Pack</strong>
              <span>best value in Stars</span>
            </div>
          </div>
          <div class="premium-onboarding-flow">
            <div class="premium-onboarding-step"><span>01</span><strong>Tap to grow</strong><small>Кликай, усиливай доход и открывай уровни.</small></div>
            <div class="premium-onboarding-step"><span>02</span><strong>Build your loadout</strong><small>Мутации, питомцы и артефакты собираются в мощный билд.</small></div>
            <div class="premium-onboarding-step"><span>03</span><strong>Return every day</strong><small>Серия входов и comeback-офферы возвращают тебя в прогресс.</small></div>
          </div>
          <div class="premium-onboarding-actions">
            <button class="cta-btn premium-start-btn complete-onboarding" type="button">Начать путь</button>
            <button class="ghost-btn premium-stars-btn buy-stars" id="premium-onboarding-buy" type="button">Открыть Welcome Pack</button>
          </div>
        </div>
      </div>`);
  }
}

const storeCardBaseV21 = storeCard;
storeCard = function storeCardV21(item, type = 'stars') {
  const reqText = (item.unlockRequirements || []).map((entry) => `${entry.ok ? '✓' : '•'} ${entry.text}`).join(' · ');
  const blockedByProgress = type === 'cosmetic' && !item.owned && item.unlockedByProgress === false;
  const unavailable = type !== 'cosmetic' && item.available === false;
  const preview = item.previewImage || '/assets/mushroom-base.png';
  const isPremium = item.currency === 'stars' || item.grant?.cosmetic || type !== 'cosmetic';
  const kindIcon = ({ battle_pass: '🎟️', pet: '🥚', currency: '🍄', bonus: '✨', dungeon: '🗝️', talent: '🌿', chest: '📦', cosmetic: '👑', bundle: '💫' }[item.kind] || '⭐');
  const accentLabel = item.badge || item.category || item.source || 'Набор';
  const footerLabel = item.owned ? 'Уже есть в коллекции' : (type === 'cosmetic' ? `${fmt(item.price || 0)} спор` : `${item.starsAmount || '—'} Stars`);
  const action = item.owned
    ? `<button class="ghost-btn equip-cosmetic" data-item="${item.grant?.cosmetic || item.key}">${item.equipped ? 'Надето' : 'Надеть'}</button>`
    : blockedByProgress
      ? `<button class="ghost-btn" disabled>Откроется позже</button>`
      : unavailable
        ? `<button class="ghost-btn" disabled>${esc(item.availabilityReason || 'Недоступно')}</button>`
        : `<button class="cta-btn ${type === 'cosmetic' ? 'buy-cosmetic' : 'buy-stars'}" data-${type === 'cosmetic' ? 'item' : 'sku'}="${type === 'cosmetic' ? item.key : item.sku}">${type === 'cosmetic' ? `Купить за ${fmt(item.price || 0)}` : `Получить за ${item.starsAmount} ⭐`}</button>`;
  return `
    <div class="store-card ${isPremium ? 'premium' : ''} ${blockedByProgress || unavailable ? 'locked' : ''} store-card-redesign kind-${item.kind || type} ${item.availability ? `availability-${item.availability}` : ''}">
      <div class="store-ribbon">${esc(accentLabel)}</div>
      ${item.valueLabel ? `<div class="store-offer-pill">${esc(item.valueLabel)}</div>` : ''}
      <div class="top">
        <div class="copy">
          <div class="meta-row">
            <span class="tag-chip">${kindIcon} ${esc(STORE_KIND_LABELS_V21[item.kind] || item.kind || type)}</span>
            <span class="status-chip">${esc(item.availability === 'first_purchase' ? 'new player' : (item.availability === 'comeback' ? 'returning' : (item.rarity || item.kind || 'stars')))}</span>
          </div>
          <h4>${esc(item.title || item.name)}</h4>
          <p>${esc(item.description || item.bonusText || '')}</p>
          ${item.bonusText && item.description !== item.bonusText ? `<div class="store-perk-line">${esc(item.bonusText)}</div>` : ''}
          ${reqText ? `<div class="muted small unlock-line">${reqText}</div>` : ''}
          ${unavailable ? `<div class="muted small unlock-line">${esc(item.availabilityReason || '')}</div>` : ''}
        </div>
        <div class="store-thumb ${isPremium ? 'premium-art' : ''}"><img src="${preview}" alt="${esc(item.title || item.name)}" /></div>
      </div>
      <div class="store-footer">
        <div class="store-price-stack">
          <span class="muted">${footerLabel}</span>
          ${item.starsAmount ? `<strong class="stars-accent">${item.starsAmount} ⭐</strong>` : ''}
        </div>
        ${action}
      </div>
    </div>`;
};

function renderRetentionHubV21() {
  const hub = document.getElementById('retention-hub');
  if (!hub || !state.data) return;
  const retention = state.data.retention || {};
  const streak = retention.streak || {};
  const sticky = Array.isArray(retention.stickyQuests) ? retention.stickyQuests : [];
  const comeback = retention.comeback || {};
  hub.innerHTML = `
    <div class="retention-grid-v21">
      <div class="card premium-retention-card">
        <div class="section-head compact"><div><p class="eyebrow">Retention layer</p><h3>Daily streak</h3></div><span class="muted">${streak.dailyReady ? 'награда готова' : 'уже забрано сегодня'}</span></div>
        <div class="streak-row-v21">${(streak.ring || []).map((item) => `<div class="streak-node ${item.active ? 'active' : ''}"><span>${item.day}</span></div>`).join('')}</div>
        <div class="retention-copy-line"><strong>${fmt(streak.current || 0)} дней серии</strong><span>Следующий бонус: ${fmt(streak.nextReward || 0)} спор</span></div>
        <div class="farm-actions top-gap"><button class="cta-btn retention-daily-btn" id="retention-daily-btn" ${streak.dailyReady ? '' : 'disabled'}>Забрать daily</button><button class="ghost-btn goto-tab" data-tab="tasks">Открыть задачи</button></div>
      </div>
      <div class="card premium-retention-card ${comeback.show ? 'comeback-live' : ''}">
        <div class="section-head compact"><div><p class="eyebrow">Comeback</p><h3>${comeback.show ? 'Возвращение в прогресс' : 'Comeback-оффер'}</h3></div><span class="muted">${comeback.show ? `${fmt(comeback.gapHours || 0)}ч паузы` : 'активируется после 24ч'}</span></div>
        <p class="muted">${comeback.show ? `Бесплатный возврат: ${esc(comeback.freeRewardText || '')}` : 'Если игрок возвращается после паузы, показывается welcome-back бонус и Stars-предложение.'}</p>
        <div class="farm-actions top-gap">
          ${comeback.show ? '<button class="cta-btn claim-comeback" data-source="retention">Забрать comeback bonus</button>' : '<button class="ghost-btn" disabled>Пока неактивно</button>'}
          <button class="ghost-btn buy-stars" data-sku="${esc(comeback.premiumSku || 'comeback_relaunch_pack')}" ${comeback.show ? '' : 'disabled'}>${esc(comeback.premiumTitle || 'Открыть пак')}</button>
        </div>
      </div>
      <div class="card premium-retention-card sticky-card-v21">
        <div class="section-head compact"><div><p class="eyebrow">Sticky quests</p><h3>Держим в игре</h3></div><span class="muted">${sticky.length} активных</span></div>
        <div class="sticky-quest-list-v21">
          ${sticky.length ? sticky.map((quest) => `
            <div class="sticky-quest-item ${quest.claimable ? 'claimable' : ''}">
              <div class="sticky-quest-copy"><strong>${esc(quest.title)}</strong><small>${esc(quest.rewardText || '')}</small></div>
              <div class="sticky-quest-progress"><span>${fmt(quest.progress)}/${fmt(quest.target)}</span><div class="progress mini"><div class="progress-fill" style="width:${quest.pct || 0}%"></div></div></div>
              <div class="inline-actions">${quest.claimable ? `<button class="cta-btn tiny claim-weekly" data-task="${esc(quest.key)}">Забрать</button>` : `<button class="ghost-btn tiny goto-tab" data-tab="${esc(quest.actionTab || 'tasks')}">К задаче</button>`}</div>
            </div>`).join('') : '<div class="muted small">Все sticky-задачи закрыты. Зайди позже за новым циклом.</div>'}
        </div>
      </div>
    </div>`;
}

function renderShopConversionHubV21() {
  const hub = document.getElementById('shop-conversion-hub');
  if (!hub || !state.data) return;
  const monetization = state.data.monetization || {};
  const store = Array.isArray(state.data.starStore) ? state.data.starStore : [];
  const featured = store.find((item) => item.sku === monetization.featuredSku) || store.find((item) => item.availability === 'first_purchase' && item.available !== false) || store.find((item) => item.available !== false);
  const spotlight = Array.isArray(monetization.spotlight) ? monetization.spotlight : [];
  hub.innerHTML = `
    <div class="card stars-conversion-hero">
      <div class="stars-conversion-copy">
        <div class="meta-row"><span class="tag-chip">Stars conversion</span><span class="status-chip">premium funnel</span></div>
        <h3>${esc(featured?.title || 'Премиальные наборы')}</h3>
        <p>${esc(featured?.description || 'Сильнее офферы, welcome-бонус за первую оплату и лучший Telegram UX для покупки через Stars.')}</p>
        <div class="conversion-benefits-row">
          <span>${monetization.firstPurchaseBonusAvailable ? `🎁 Бонус первой оплаты: ${esc(monetization.firstPurchaseBonusText || '')}` : '⚡ Быстрая покупка в 1 тап через Telegram Stars'}</span>
          <span>✨ Мягкие бусты без жёсткого pay-to-win</span>
          <span>📈 Starter / comeback / retention офферы</span>
        </div>
        <div class="farm-actions top-gap">
          ${featured ? `<button class="cta-btn buy-stars" data-sku="${esc(featured.sku)}">${featured.starsAmount} ⭐ • открыть оффер</button>` : ''}
          <button class="ghost-btn goto-tab" data-tab="farm">Вернуться на поляну</button>
        </div>
      </div>
      <div class="stars-spotlight-list">${spotlight.map((item) => `<div class="spotlight-mini-card"><strong>${esc(item.title)}</strong><small>${esc(item.badge || '')}</small><span>${item.starsAmount} ⭐</span></div>`).join('')}</div>
    </div>`;
}

function renderStickyQuestsHubV21() {
  const hub = document.getElementById('sticky-quests-hub');
  if (!hub || !state.data) return;
  const sticky = state.data.retention?.stickyQuests || [];
  const monetization = state.data.monetization || {};
  hub.innerHTML = `
    <div class="card sticky-rail-card-v21">
      <div class="section-head compact"><div><p class="eyebrow">Sticky layer</p><h3>Quick return loop</h3></div><span class="muted">${sticky.length ? 'быстрый доступ к прогрессу' : 'все задачи закрыты'}</span></div>
      <div class="sticky-rail-grid-v21">
        <div class="sticky-rail-column">${sticky.map((quest) => `<button class="sticky-rail-pill goto-tab" data-tab="${esc(quest.actionTab || 'tasks')}"><strong>${esc(quest.title)}</strong><span>${fmt(quest.progress)}/${fmt(quest.target)}</span></button>`).join('') || '<div class="muted small">Ждём новый цикл активностей.</div>'}</div>
        <div class="sticky-rail-offer">
          <strong>Premium shortcut</strong>
          <small>${monetization.firstPurchaseBonusAvailable ? `Первая покупка даёт бонус: ${esc(monetization.firstPurchaseBonusText || '')}` : 'Лучшие бусты и ключи всегда под рукой.'}</small>
          <button class="ghost-btn goto-tab" data-tab="shop">Открыть магазин</button>
        </div>
      </div>
    </div>`;
}

function renderPremiumOnboardingV21() {
  ensurePremiumLayersV21();
  const modal = document.getElementById('onboarding-modal-v21');
  if (!modal || !state.data) return;
  const onboarding = state.data.onboarding || {};
  const profile = state.data.profile || {};
  const storageKey = `mf_onboarding_v21_${profile.id || 'guest'}`;
  const title = document.getElementById('premium-onboarding-title');
  const subtitle = document.getElementById('premium-onboarding-subtitle');
  const perks = document.getElementById('premium-onboarding-perks');
  const buyBtn = document.getElementById('premium-onboarding-buy');
  if (title) title.textContent = onboarding.title || 'Mushroom Forge Premium';
  if (subtitle) subtitle.textContent = onboarding.subtitle || '';
  if (perks) perks.innerHTML = (onboarding.perks || []).map((item) => `<div class="premium-perk-item">✦ ${esc(item)}</div>`).join('');
  if (buyBtn) buyBtn.dataset.sku = onboarding.ctaSku || 'starter_founder_pack';
  const dismissed = window.localStorage.getItem(storageKey) === '1';
  if (onboarding.shouldShow && !dismissed) modal.classList.add('show');
  else modal.classList.remove('show');
}

const bindDynamicEventsBaseV21 = bindDynamicEvents;
bindDynamicEvents = function bindDynamicEventsV21() {
  bindDynamicEventsBaseV21();
  document.querySelectorAll('.goto-tab').forEach((button) => button.onclick = () => activateTab(button.dataset.tab || 'farm'));
  document.querySelectorAll('.claim-comeback').forEach((button) => button.onclick = async () => { try { const result = await api('/api/retention/comeback-claim', { method: 'POST' }); state.data = result.state; render(); playSfx('reward'); showToast(`Comeback бонус: ${(state.data?.retention?.comeback?.freeRewardText) || 'получен'}`); } catch (e) { showToast(e.message, true); } });
  const retentionDailyBtn = document.getElementById('retention-daily-btn');
  if (retentionDailyBtn) retentionDailyBtn.onclick = () => onDaily();
  document.querySelectorAll('.complete-onboarding').forEach((button) => button.onclick = async () => {
    try {
      const result = await api('/api/onboarding/complete', { method: 'POST' });
      state.data = result.state;
      const storageKey = `mf_onboarding_v21_${state.data?.profile?.id || 'guest'}`;
      window.localStorage.setItem(storageKey, '1');
      document.getElementById('onboarding-modal-v21')?.classList.remove('show');
      render();
      showToast('Добро пожаловать в Mushroom Forge');
    } catch (e) { showToast(e.message, true); }
  });
  const premiumOnboardingClose = document.getElementById('premium-onboarding-close');
  if (premiumOnboardingClose) premiumOnboardingClose.onclick = async () => {
    const storageKey = `mf_onboarding_v21_${state.data?.profile?.id || 'guest'}`;
    window.localStorage.setItem(storageKey, '1');
    document.getElementById('onboarding-modal-v21')?.classList.remove('show');
    try { const result = await api('/api/onboarding/complete', { method: 'POST' }); state.data = result.state; render(); } catch (_e) {}
  };
  const onboardingModal = document.getElementById('onboarding-modal-v21');
  if (onboardingModal) onboardingModal.onclick = (event) => { if (event.target?.id === 'onboarding-modal-v21') document.getElementById('premium-onboarding-close')?.click(); };
};

const renderBaseV21 = render;
render = function renderV21() {
  ensurePremiumLayersV21();
  renderBaseV21();
  renderRetentionHubV21();
  renderShopConversionHubV21();
  renderStickyQuestsHubV21();
  renderPremiumOnboardingV21();
};

ensurePremiumLayersV21();
