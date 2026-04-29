const upgrades = [
  { key: 'capillary-roots', name: 'Капиллярные корни', description: '+1.15 к силе клика за уровень', baseCost: 20, growth: 1.62, icon: '🌱' },
  { key: 'spore-farm', name: 'Споровая ферма', description: '+0.012 спор/сек пассивно за уровень', baseCost: 32, growth: 1.68, icon: '🏭' },
  { key: 'moon-lamp', name: 'Лунная лампа', description: '+4.2% ко всем доходам за уровень', baseCost: 50, growth: 1.74, icon: '🌙' },
  { key: 'forest-lab', name: 'Лесная лаборатория', description: '+6% к удаче находок и +4% к XP за уровень', baseCost: 88, growth: 1.84, icon: '🧪' },
  { key: 'dew-condensers', name: 'Конденсаторы росы', description: '+1.3% к шансу крита и +0.08 к силе крита', baseCost: 122, growth: 1.88, icon: '💧' },
  { key: 'mycelium-network', name: 'Мицелийный узел', description: '+0.016 спор/сек и +1.8% к daily', baseCost: 168, growth: 1.9, icon: '🕸️' },
  { key: 'royal-greenhouse', name: 'Королевская теплица', description: '+6% к клику и +1.8% к пассиву', baseCost: 238, growth: 1.95, icon: '🏛️' },
  { key: 'alchemist-press', name: 'Алхимический пресс', description: '-2% к цене улучшений', baseCost: 315, growth: 1.97, icon: '⚙️' },
  { key: 'spore-reactor', name: 'Реактор спор', description: '+0.35 к клику, +0.009/сек и +2.5% XP', baseCost: 410, growth: 2.01, icon: '⚛️' },
];

const wheelSegments = [
  { label: '+1 астралл', value: 1, weight: 255, color: '#4d5e7e' },
  { label: '+5 астраллов', value: 5, weight: 699, color: '#56c9ff' },
  { label: '+10 астраллов', value: 10, weight: 40, color: '#6ff2c8' },
  { label: '+50 астраллов', value: 50, weight: 5, color: '#ffd166' },
  { label: '+100 астраллов', value: 100, weight: 1, color: '#a98dff', jackpot: true },
];

const cosmetics = [
  { key: 'forest-sprout', name: 'Лесной росток', category: 'skin', price: 0, currency: 'spores', rarity: 'common', color: '#72e5a1', previewImage: '/assets/mushroom-base.png', bonusText: 'Стартовый скин без бонусов.' },
  { key: 'amber-cap', name: 'Янтарная шляпка', category: 'skin', price: 340, currency: 'spores', rarity: 'rare', color: '#ffb35c', previewImage: '/assets/mushroom-base.png', unlockPoints: 220, unlockLevel: 2, bonusText: 'Первая цель ранней игры.' },
  { key: 'lunar-bloom', name: 'Лунный цвет', category: 'skin', price: 1250, currency: 'spores', rarity: 'epic', color: '#b7c4ff', previewImage: '/assets/mushroom-base.png', unlockPoints: 900, unlockLevel: 5, bonusText: 'Осознанная mid-game цель.' },
  { key: 'ember-warden', name: 'Страж углей', category: 'skin', price: 3600, currency: 'spores', rarity: 'epic', color: '#ff7d55', previewImage: '/assets/mushroom-base.png', unlockPoints: 5200, unlockLevel: 12, unlockMeadowTier: 6, bonusText: 'Поздняя цель для агрессивного билда.' },
  { key: 'glass-root', name: 'Стеклянный корень', category: 'hat', price: 740, currency: 'spores', rarity: 'rare', color: '#9cf6ff', unlockPoints: 600, unlockLevel: 4, bonusText: 'Редкий головной венец за стабильный прогресс.' },
  { key: 'biolume-aura', name: 'Биолюм-аура', category: 'aura', price: 780, currency: 'spores', rarity: 'rare', color: '#6ef4ff', unlockPoints: 650, unlockLevel: 4, bonusText: 'Стабильная цель после первых апгрейдов.' },
  { key: 'rain-orbit', name: 'Орбита дождя', category: 'aura', price: 2400, currency: 'spores', rarity: 'epic', color: '#8db8ff', unlockPoints: 2400, unlockLevel: 8, unlockMeadowTier: 4, bonusText: 'Глубокая mid-game цель.' },
  { key: 'moon-glade', name: 'Фон Лунная поляна', category: 'background', price: 0, currency: 'spores', rarity: 'common', color: '#10203f', bonusText: 'Базовый лесной фон.' },
  { key: 'twilight-glen', name: 'Фон Сумеречный овраг', category: 'background', price: 1750, currency: 'spores', rarity: 'rare', color: '#34438f', unlockPoints: 1700, unlockLevel: 6, unlockMeadowTier: 3, bonusText: 'Награда за уверенный прогресс на Поляне.' },
  { key: 'spore-dust', name: 'Шлейф спор', category: 'trail', price: 0, currency: 'spores', rarity: 'common', color: '#8df7d8', bonusText: 'Стартовый шлейф.' },
  { key: 'pollen-comet', name: 'Комета пыльцы', category: 'trail', price: 620, currency: 'spores', rarity: 'rare', color: '#ffd67d', unlockPoints: 420, unlockLevel: 3, bonusText: 'Красивая ранняя цель без ломания экономики.' },
  { key: 'royal-spore', name: 'Королевская спора', category: 'trail', price: 2900, currency: 'spores', rarity: 'epic', color: '#d8b0ff', unlockPoints: 4200, unlockLevel: 9, unlockMyceliumTier: 3, bonusText: 'Почётный след для игроков, дошедших до Грибницы.' },
  { key: 'obsidian-emperor', name: 'Обсидиановый император', category: 'skin', price: null, currency: 'stars', rarity: 'legendary', color: '#9da6ff', premium: true, previewImage: '/assets/skin-obsidian-emperor.png', bonuses: { globalMultiplier: 0.03 }, bonusText: '+3% ко всем доходам.' },
  { key: 'coral-oracle', name: 'Коралловый оракул', category: 'skin', price: null, currency: 'stars', rarity: 'legendary', color: '#ff8ca7', premium: true, previewImage: '/assets/skin-coral-oracle.png', bonuses: { xpMultiplier: 0.06 }, bonusText: '+6% к опыту.' },
  { key: 'frostborne-mantle', name: 'Ледяная мантия', category: 'skin', price: null, currency: 'stars', rarity: 'legendary', color: '#9be8ff', premium: true, previewImage: '/assets/skin-frostborne-mantle.png', bonuses: { passiveMultiplier: 0.04, globalMultiplier: 0.015 }, bonusText: '+4% к пассиву и +1.5% к доходам.' },
  { key: 'solar-diadem', name: 'Солнечная диадема', category: 'hat', price: null, currency: 'stars', rarity: 'epic', color: '#ffd166', premium: true, previewImage: '/assets/skin-starlight-regalia.png', bonuses: { clickMultiplier: 0.04 }, bonusText: '+4% к доходу от клика.' },
  { key: 'starlight-regalia', name: 'Звёздная регалия', category: 'hat', price: null, currency: 'stars', rarity: 'legendary', color: '#d6c8ff', premium: true, previewImage: '/assets/skin-starlight-regalia.png', bonuses: { critMultiplier: 0.08 }, bonusText: '+0.08 к силе критического удара.' },
  { key: 'chrono-spores', name: 'Хроноспоры', category: 'aura', price: null, currency: 'stars', rarity: 'legendary', color: '#7efff1', premium: true, previewImage: '/assets/store-cover-premium.png', bonuses: { passiveMultiplier: 0.05 }, bonusText: '+5% к пассивному доходу.' },
  { key: 'nectar-swarm', name: 'Нектарный рой', category: 'aura', price: null, currency: 'stars', rarity: 'epic', color: '#ffdb84', premium: true, previewImage: '/assets/store-cover-premium.png', bonuses: { dailyMultiplier: 0.08 }, bonusText: '+8% к daily.' },
  { key: 'royal-terrarium', name: 'Фон Королевский террариум', category: 'background', price: null, currency: 'stars', rarity: 'legendary', color: '#9f8cff', premium: true, previewImage: '/assets/store-cover-premium.png', bonuses: { luckyChest: 0.05, xpMultiplier: 0.02 }, bonusText: '+5% к качеству находок и +2% к опыту.' },
  { key: 'neon-metro', name: 'Фон Неоновый улей', category: 'background', price: null, currency: 'stars', rarity: 'legendary', color: '#73d0ff', premium: true, previewImage: '/assets/store-cover-premium.png', bonuses: { upgradeDiscount: 0.025 }, bonusText: '-2.5% к стоимости улучшений.' },
  { key: 'comet-dust', name: 'Хвост кометы', category: 'trail', price: null, currency: 'stars', rarity: 'epic', color: '#8ffff3', premium: true, previewImage: '/assets/store-cover-premium.png', bonuses: { critChance: 0.012 }, bonusText: '+1.2% к шансу критического удара.' },
  { key: 'phoenix-sparks', name: 'Искры феникса', category: 'trail', price: null, currency: 'stars', rarity: 'legendary', color: '#ff8b6a', premium: true, previewImage: '/assets/store-cover-premium.png', bonuses: { clickMultiplier: 0.035, critChance: 0.008 }, bonusText: '+3.5% к клику и +0.8% к криту.' },
];


const petAffixes = [
  { key: 'nimble', name: 'Проворный', description: '+4% к силе клика.', bonuses: { clickMultiplier: 0.04 } },
  { key: 'sleepy', name: 'Сонный', description: '+5% к пассивному доходу.', bonuses: { passiveMultiplier: 0.05 } },
  { key: 'sharp', name: 'Острозубый', description: '+1.5% к шансу крита.', bonuses: { critChance: 0.015 } },
  { key: 'echoing', name: 'Эхо-комбо', description: '+4% к шансу комбо.', bonuses: { comboChance: 0.04 } },
  { key: 'amber', name: 'Янтарный', description: '+2% ко всем доходам.', bonuses: { globalMultiplier: 0.02 } },
  { key: 'burrowing', name: 'Норный', description: '+4% к силе подземелий.', bonuses: { dungeonPower: 0.04 } },
  { key: 'scholar', name: 'Учёный', description: '+4% к опыту.', bonuses: { xpMultiplier: 0.04 } },
  { key: 'plump', name: 'Упитанный', description: '+6% к максимальному HP.', bonuses: { maxHp: 0.06 } },
  { key: 'mystic', name: 'Мистический', description: '+6% к силе навыков.', bonuses: { skillPower: 0.06 } },
  { key: 'venomous', name: 'Ядовитый', description: '+8% к силе яда.', bonuses: { poisonBoost: 0.08 } },
  { key: 'careful', name: 'Заботливый', description: '+7% к лечению.', bonuses: { healPower: 0.07 } },
  { key: 'lucky', name: 'Удачливый', description: '+4% к качеству сундуков.', bonuses: { luckyChest: 0.04 } },
  { key: 'thorny', name: 'Колючий', description: '+6% к урону по боссам.', bonuses: { bossDamage: 0.06 } },
  { key: 'guarded', name: 'Броневой', description: '+3% к снижению урона.', bonuses: { armor: 0.03 } },
  { key: 'greedy', name: 'Скупщик', description: '+2.5% к скидке улучшений.', bonuses: { upgradeDiscount: 0.025 } },
  { key: 'electric', name: 'Электрический', description: '+0.08 к силе крита.', bonuses: { critMultiplier: 0.08 } },
  { key: 'sticky', name: 'Липкий', description: '+0.08 к силе комбо.', bonuses: { comboMultiplier: 0.08 } },
  { key: 'forager', name: 'Собиратель', description: '+6% к daily-бонусу.', bonuses: { dailyMultiplier: 0.06 } },
  { key: 'rogue', name: 'Разведчик', description: '+5% к атаке в Грибнице.', bonuses: { rogueAttack: 0.05 } },
  { key: 'warded', name: 'Стойкий', description: '+5% к защите в Грибнице.', bonuses: { rogueDefense: 0.05 } },
];

const pets = [
  { key: 'mossling-snail', name: 'Моховой Улитон', rarity: 'common', icon: '🐌', style: 'улитка с мшистой раковиной и мягким зелёным свечением', abilityName: 'Влажный след', abilityDescription: 'Постоянно усиливает пассивный доход.', bonuses: { passiveMultiplier: 0.08 } },
  { key: 'twig-sparrow', name: 'Прутиковый Чирк', rarity: 'common', icon: '🐦', style: 'воробей из веточек и листьев', abilityName: 'Укол крыла', abilityDescription: 'Даёт бонус к силе клика.', bonuses: { clickMultiplier: 0.1 } },
  { key: 'spore-ferret', name: 'Споровый Хорёк', rarity: 'common', icon: '🦦', style: 'юркий зверёк с хвостом из спор', abilityName: 'Серия наскоков', abilityDescription: 'Повышает шанс комбо.', bonuses: { comboChance: 0.07 } },
  { key: 'glow-moth', name: 'Светопыльный Мотылёк', rarity: 'common', icon: '🦋', style: 'люминесцентный мотылёк с пыльцой спор', abilityName: 'Пыль знаний', abilityDescription: 'Даёт больше опыта.', bonuses: { xpMultiplier: 0.08 } },
  { key: 'capy-sprout', name: 'Ростковая Капибара', rarity: 'common', icon: '🐹', style: 'уютная капибара с проросшей шляпкой гриба', abilityName: 'Тихая гармония', abilityDescription: 'Усиливает ежедневный бонус.', bonuses: { dailyMultiplier: 0.1 } },
  { key: 'reed-frog', name: 'Камышовый Квакун', rarity: 'common', icon: '🐸', style: 'квакша в камышовой короне', abilityName: 'Болотный компресс', abilityDescription: 'Повышает силу лечения.', bonuses: { healPower: 0.12 } },
  { key: 'burrow-badger', name: 'Норный Барсук', rarity: 'common', icon: '🦡', style: 'барсук, оплетённый корнями и мицелием', abilityName: 'Крепкая нора', abilityDescription: 'Усиливает силу подземелий.', bonuses: { dungeonPower: 0.08 } },
  { key: 'crystal-fox', name: 'Кристальный Лисохвост', rarity: 'rare', icon: '🦊', style: 'лисица с кристаллами в хвосте', abilityName: 'Призматический выпад', abilityDescription: 'Даёт критический шанс и силу крита.', bonuses: { critChance: 0.03, critMultiplier: 0.16 } },
  { key: 'beetle-drummer', name: 'Жук-Барабанщик', rarity: 'rare', icon: '🪲', style: 'бронзовый жук с панцирем-барабаном', abilityName: 'Ритм панциря', abilityDescription: 'Увеличивает шанс и силу комбо.', bonuses: { comboChance: 0.08, comboMultiplier: 0.15 } },
  { key: 'dew-otter', name: 'Росный Выдрок', rarity: 'rare', icon: '🦦', style: 'выдра с росой и водяной гривой', abilityName: 'Роса мастера', abilityDescription: 'Снижает цену улучшений и добавляет пассив.', bonuses: { upgradeDiscount: 0.04, passiveMultiplier: 0.05 } },
  { key: 'thorn-lynx', name: 'Шипастая Рысь', rarity: 'rare', icon: '🐈', style: 'хищная рысь с шипами и янтарными глазами', abilityName: 'Охота на альфу', abilityDescription: 'Сильнее бьёт боссов и усиливает подземелья.', bonuses: { bossDamage: 0.14, dungeonPower: 0.05 } },
  { key: 'misty-gecko', name: 'Туманный Геккон', rarity: 'rare', icon: '🦎', style: 'геккон с полупрозрачной кожей и дымкой спор', abilityName: 'Туман находок', abilityDescription: 'Повышает качество сундуков и доходы.', bonuses: { luckyChest: 0.1, globalMultiplier: 0.03 } },
  { key: 'astral-owl', name: 'Астральная Сова', rarity: 'ultra', icon: '🦉', style: 'сова с галактическими глазами и орбитой спор', abilityName: 'Ночной караул', abilityDescription: 'Раз в час на 5 минут совершает автоматические клики по грибу.', bonuses: { clickMultiplier: 0.14, autoClickBurst: 1 } },
  { key: 'myco-wolf', name: 'Мицелиевый Волк', rarity: 'ultra', icon: '🐺', style: 'волк из корней и светящихся нитей мицелия', abilityName: 'Инстинкт стаи', abilityDescription: 'Мощно усиливает подземелья, криты и комбо.', bonuses: { dungeonPower: 0.14, critChance: 0.025, comboChance: 0.06 } },
  { key: 'sun-stag', name: 'Солнечный Олень', rarity: 'ultra', icon: '🦌', style: 'олень с солнечной грибной кроной', abilityName: 'Золотой урожай', abilityDescription: 'Усиливает пассив, все доходы и ежедневные награды.', bonuses: { passiveMultiplier: 0.14, globalMultiplier: 0.06, dailyMultiplier: 0.12 } },
];

const mutationSkills = {
  arcane_pulse: { key: 'arcane_pulse', name: 'Чародейский импульс', icon: '✨', manaCost: 6, description: 'Мощный магический удар по боссу.' },
  moon_heal: { key: 'moon_heal', name: 'Лунное восстановление', icon: '🌙', manaCost: 5, description: 'Восстанавливает здоровье игрока.' },
  toxic_bloom: { key: 'toxic_bloom', name: 'Ядовитое цветение', icon: '☣️', manaCost: 5, description: 'Накладывает сильный яд на врага.' },
  mirror_combo: { key: 'mirror_combo', name: 'Зеркальный комбо-удар', icon: '🪞', manaCost: 6, description: 'Следующая атака получает двойной множитель.' },
  spore_barrier: { key: 'spore_barrier', name: 'Споровый барьер', icon: '🛡️', manaCost: 5, description: 'Даёт большой щит на один ход.' },
};

function makeMutation(slot, index, key, name, rarity, bonuses, description, extra = {}) {
  return { key, slot, index, name, rarity, bonuses, description, icon: extra.icon || '🧬', source: extra.source || 'dungeon', skill: extra.skill || null };
}

const rarityOrder = ['common', 'rare', 'epic', 'legendary', 'mythic'];

const mutations = [
  // Hat
  makeMutation('hat', 1, 'hat-razor-cap', 'Бритвенная шляпка', 'common', { critChance: 0.03 }, '+3% к шансу крита.', { icon: '🪒', source: 'meadow' }),
  makeMutation('hat', 2, 'hat-twin-gills', 'Двойные пластинки', 'rare', { comboChance: 0.12, comboMultiplier: 0.12 }, 'Чаще срабатывает двойной клик.', { icon: '🌀', source: 'meadow' }),
  makeMutation('hat', 3, 'hat-velvet-cap', 'Бархатная шляпка', 'rare', { passiveMultiplier: 0.09, globalMultiplier: 0.03 }, 'Стабильный AFK-фарм.', { icon: '🧵', source: 'meadow' }),
  makeMutation('hat', 4, 'hat-thunder-cap', 'Грозовая шляпка', 'epic', { critMultiplier: 0.35 }, '+0.35 к силе крита.', { icon: '⚡', source: 'meadow' }),
  makeMutation('hat', 5, 'hat-monarch-cap', 'Монаршая шляпка', 'epic', { clickMultiplier: 0.12 }, '+12% к доходу от клика.', { icon: '👑', source: 'meadow' }),
  makeMutation('hat', 6, 'hat-mirror-cap', 'Зеркальная шляпка', 'epic', { luckyChest: 0.08, dungeonPower: 0.04 }, 'Повышает качество находок и трофеев.', { icon: '🪞', source: 'meadow' }),
  makeMutation('hat', 7, 'hat-hunter-cap', 'Охотничья шляпка', 'legendary', { bossDamage: 0.16, dungeonPower: 0.09 }, 'Сильнее против боссов.', { icon: '🏹', source: 'meadow' }),
  makeMutation('hat', 8, 'hat-runic-cap', 'Руническая шляпка', 'legendary', { skillPower: 0.22, dungeonPower: 0.08 }, 'Магический архетип шляпки.', { icon: '🔮', source: 'meadow', skill: 'arcane_pulse' }),
  makeMutation('hat', 9, 'hat-blood-cap', 'Кровавый колпак', 'legendary', { clickMultiplier: 0.08, critChance: 0.03, passiveMultiplier: -0.03 }, 'Агрессия в обмен на AFK.', { icon: '🩸', source: 'meadow' }),
  makeMutation('hat', 10, 'hat-star-cap', 'Звёздная шляпка', 'mythic', { globalMultiplier: 0.08, xpMultiplier: 0.1 }, 'Редчайший универсальный предмет.', { icon: '🌟', source: 'chest' }),

  // Color
  makeMutation('color', 1, 'color-amber-flare', 'Янтарная вспышка', 'common', { clickMultiplier: 0.06 }, '+6% к клику.', { icon: '🟠', source: 'meadow' }),
  makeMutation('color', 2, 'color-mint-haze', 'Мятная дымка', 'common', { passiveMultiplier: 0.08 }, '+8% к пассиву.', { icon: '🟢', source: 'meadow' }),
  makeMutation('color', 3, 'color-azure-vein', 'Лазурная жила', 'rare', { xpMultiplier: 0.1 }, '+10% к опыту.', { icon: '🔵', source: 'meadow' }),
  makeMutation('color', 4, 'color-violet-noise', 'Фиолетовый шум', 'rare', { luckyChest: 0.08, xpMultiplier: 0.04 }, 'Чаще приносит удачные находки.', { icon: '🟣', source: 'meadow' }),
  makeMutation('color', 5, 'color-crimson-flow', 'Багровый поток', 'epic', { critChance: 0.03, critMultiplier: 0.2 }, 'Крит-билд цвета.', { icon: '🔴', source: 'meadow' }),
  makeMutation('color', 6, 'color-aurora-film', 'Северное сияние', 'epic', { globalMultiplier: 0.05, passiveMultiplier: 0.05 }, 'Ровный буст всем доходам.', { icon: '🌈', source: 'meadow' }),
  makeMutation('color', 7, 'color-toxic-bloom', 'Токсичный цвет', 'legendary', { poisonBoost: 0.35, dungeonPower: 0.06 }, 'Усиливает яд.', { icon: '☣️', source: 'meadow', skill: 'toxic_bloom' }),
  makeMutation('color', 8, 'color-moonwash', 'Лунный отлив', 'legendary', { healPower: 0.28, passiveMultiplier: 0.06 }, 'Поддержка и восстановление.', { icon: '🌙', source: 'meadow', skill: 'moon_heal' }),
  makeMutation('color', 9, 'color-prismatic', 'Призматический спектр', 'legendary', { skillPower: 0.16, luckyChest: 0.12 }, 'Гибрид магии и удачи грибника.', { icon: '💠', source: 'chest' }),
  makeMutation('color', 10, 'color-celestial', 'Небесный оттенок', 'mythic', { globalMultiplier: 0.09, rogueCrit: 0.08 }, 'Лейт-гейм цвет для критов.', { icon: '🌌', source: 'chest' }),

  // Stem
  makeMutation('stem', 1, 'stem-iron-fiber', 'Железная ножка', 'common', { armor: 0.05, rogueDefense: 0.08 }, 'Немного защиты.', { icon: '🪵', source: 'meadow' }),
  makeMutation('stem', 2, 'stem-hollow-jump', 'Пружинная ножка', 'rare', { comboChance: 0.1 }, '+10% к шансу комбо.', { icon: '🦿', source: 'meadow' }),
  makeMutation('stem', 3, 'stem-silver-spine', 'Серебряный стержень', 'rare', { dungeonPower: 0.08 }, 'Общая сила подземелий.', { icon: '⚙️', source: 'meadow' }),
  makeMutation('stem', 4, 'stem-mirror-reed', 'Зеркальный камыш', 'epic', { comboMultiplier: 0.18, rogueCombo: 0.08 }, 'Усиливает комбо-связки.', { icon: '🪞', source: 'meadow', skill: 'mirror_combo' }),
  makeMutation('stem', 5, 'stem-bastion', 'Бастионная ножка', 'epic', { armor: 0.08, rogueBlock: 0.1 }, 'Солидная защита для roguelite.', { icon: '🛡️', source: 'meadow' }),
  makeMutation('stem', 6, 'stem-glacier-core', 'Ледяной стержень', 'epic', { healPower: 0.12, passiveMultiplier: 0.06 }, 'Удобен для затяжных заходов.', { icon: '🧊', source: 'meadow' }),
  makeMutation('stem', 7, 'stem-warroot', 'Военный корень', 'legendary', { rogueAttack: 0.18, clickMultiplier: 0.05 }, 'Сильнее бьёт в Грибнице.', { icon: '⚔️', source: 'meadow' }),
  makeMutation('stem', 8, 'stem-barrier-bloom', 'Барьерная ножка', 'legendary', { rogueBlock: 0.16, armor: 0.05 }, 'Часто блокирует входящий урон.', { icon: '🧱', source: 'chest', skill: 'spore_barrier' }),
  makeMutation('stem', 9, 'stem-ancient-pillar', 'Древний столб', 'legendary', { maxHp: 0.12, rogueDefense: 0.12 }, '+12% к запасу HP и защите.', { icon: '🏛️', source: 'chest' }),
  makeMutation('stem', 10, 'stem-worldroot', 'Корень мира', 'mythic', { rogueAttack: 0.12, rogueDefense: 0.12, dungeonPower: 0.1 }, 'Универсальный лейт-гейм стержень.', { icon: '🌳', source: 'chest' }),

  // Scent
  makeMutation('scent', 1, 'scent-sugar-fog', 'Сладкий туман', 'common', { dailyMultiplier: 0.08 }, '+8% к daily.', { icon: '🍯', source: 'meadow' }),
  makeMutation('scent', 2, 'scent-moss-breath', 'Мшистое дыхание', 'rare', { passiveMultiplier: 0.07, healPower: 0.08 }, 'AFK и выживание.', { icon: '🌿', source: 'meadow' }),
  makeMutation('scent', 3, 'scent-dry-spice', 'Сухая пряность', 'rare', { critChance: 0.025, comboChance: 0.06 }, 'Гибрид крит/комбо.', { icon: '🌶️', source: 'meadow' }),
  makeMutation('scent', 4, 'scent-cinder', 'Пепельный запах', 'epic', { bossDamage: 0.12, clickMultiplier: 0.05 }, 'Больше урона боссам.', { icon: '🔥', source: 'meadow' }),
  makeMutation('scent', 5, 'scent-orchid', 'Орхидейный шлейф', 'epic', { xpMultiplier: 0.12, globalMultiplier: 0.03 }, 'Развитие и стабильность.', { icon: '🌺', source: 'meadow' }),
  makeMutation('scent', 6, 'scent-lucid', 'Люцидный аромат', 'epic', { skillPower: 0.12, healPower: 0.1 }, 'Магическая поддержка.', { icon: '🪄', source: 'meadow' }),
  makeMutation('scent', 7, 'scent-phantom', 'Фантомный запах', 'legendary', { comboChance: 0.14, comboMultiplier: 0.22 }, 'Мощный комбо-билд.', { icon: '👻', source: 'meadow' }),
  makeMutation('scent', 8, 'scent-fortress', 'Фортификационный аромат', 'legendary', { rogueBlock: 0.18, armor: 0.06 }, 'Стойкость в длинных забегах.', { icon: '🏰', source: 'chest' }),
  makeMutation('scent', 9, 'scent-astral-incense', 'Астральные благовония', 'legendary', { luckyChest: 0.12, skillPower: 0.12 }, 'Чуть лучше сундуки и магия.', { icon: '🕯️', source: 'chest' }),
  makeMutation('scent', 10, 'scent-void-musk', 'Мускус пустоты', 'mythic', { critChance: 0.04, critMultiplier: 0.35, rogueCrit: 0.1 }, 'Редчайший критовый аромат.', { icon: '🕳️', source: 'chest' }),


  // Astral chest mutations
  makeMutation('hat', 11, 'hat-aurora-crown', 'Авроральная корона', 'epic', { skillPower: 0.1, critChance: 0.02 }, 'Нестандартный гибрид магии и крита.', { icon: '🌌', source: 'astral-chest', skill: 'arcane_pulse' }),
  makeMutation('hat', 12, 'hat-singularity-cap', 'Шляпка сингулярности', 'mythic', { globalMultiplier: 0.09, bossDamage: 0.15 }, 'Редчайшая сила для поздней игры.', { icon: '🪐', source: 'astral-chest' }),
  makeMutation('color', 11, 'color-prismatic-flux', 'Призматический поток', 'epic', { comboChance: 0.09, xpMultiplier: 0.08 }, 'Быстрый рост и частые комбо.', { icon: '🌈', source: 'astral-chest' }),
  makeMutation('color', 12, 'color-celestial-dye', 'Небесный окрас', 'legendary', { luckyChest: 0.18, xpMultiplier: 0.06 }, 'Разгоняет редкие сундуки и рост аккаунта.', { icon: '☄️', source: 'astral-chest' }),
  makeMutation('stem', 11, 'stem-comet-spine', 'Кометный стержень', 'legendary', { rogueAttack: 0.16, critChance: 0.02 }, 'Мощный атакующий корень для Грибницы.', { icon: '🚀', source: 'astral-chest' }),
  makeMutation('stem', 12, 'stem-quantum-bark', 'Квантовая кора', 'mythic', { rogueDefense: 0.14, rogueBlock: 0.14, maxHp: 0.1 }, 'Почти неуязвимая защитная ветка.', { icon: '🧿', source: 'astral-chest' }),
  makeMutation('scent', 11, 'scent-nova-perfume', 'Аромат сверхновой', 'legendary', { critMultiplier: 0.28, comboMultiplier: 0.18 }, 'Взрывной burst-билд.', { icon: '💥', source: 'astral-chest' }),
  makeMutation('scent', 12, 'scent-echo-incense', 'Эхо-благовония', 'epic', { healPower: 0.14, skillPower: 0.1, passiveMultiplier: 0.04 }, 'Комфортный магический AFK-билд.', { icon: '🎐', source: 'astral-chest', skill: 'moon_heal' }),

  // Premium artifacts
  makeMutation('premium', 1, 'artifact-heart-grove', 'Сердце рощи', 'legendary', { passiveMultiplier: 0.18, healPower: 0.22 }, 'Событийный артефакт выживания.', { icon: '💚', source: 'event' }),
  makeMutation('premium', 2, 'artifact-prism-core', 'Призматическое ядро', 'legendary', { skillPower: 0.24, luckyChest: 0.12 }, 'Событийный артефакт магии и находок.', { icon: '💎', source: 'event' }),
  makeMutation('premium', 3, 'artifact-omen-lantern', 'Фонарь знамения', 'legendary', { jackpotChance: 0.18, critChance: 0.03 }, 'Артефакт удачи.', { icon: '🏮', source: 'event' }),
  makeMutation('premium', 4, 'artifact-arcane-seed', 'Арканное семя', 'mythic', { globalMultiplier: 0.08, skillPower: 0.26 }, 'Редчайший магический артефакт.', { icon: '🌰', source: 'event' }),
  makeMutation('premium', 5, 'artifact-toxic-idol', 'Токсичный идол', 'legendary', { poisonBoost: 0.5, bossDamage: 0.1 }, 'Яд и боссы.', { icon: '🗿', source: 'event' }),
  makeMutation('premium', 6, 'artifact-mirror-relic', 'Зеркальная реликвия', 'mythic', { comboChance: 0.18, comboMultiplier: 0.3, rogueCombo: 0.1 }, 'Король комбо-билдов.', { icon: '🪞', source: 'event' }),
  makeMutation('premium', 7, 'artifact-spore-carnival-crown', 'Корона Спорового Карнавала', 'mythic', { globalMultiplier: 0.035, comboChance: 0.04, xpMultiplier: 0.04 }, 'Финальный артефакт premium battle pass уникального события «Споровый Карнавал». Даёт мягкий универсальный бонус без pay2win.', { icon: '🎪', source: 'battle-pass' }),
];

const chestDefinitions = [
  { key: 'mycelium-cache', name: 'Тайник грибницы', icon: '🧰', family: 'mycelium', source: 'mycelium', guaranteedRarity: 'common', weights: { common: 65, rare: 25, epic: 8, legendary: 2, mythic: 0 } },
  { key: 'mycelium-chest', name: 'Сундук грибницы', icon: '📦', family: 'mycelium', source: 'mycelium', guaranteedRarity: 'rare', weights: { common: 38, rare: 38, epic: 17, legendary: 6, mythic: 1 } },
  { key: 'elder-mycelium-chest', name: 'Древний сундук грибницы', icon: '🗝️', family: 'mycelium', source: 'mycelium', guaranteedRarity: 'epic', weights: { common: 10, rare: 34, epic: 34, legendary: 18, mythic: 4 } },
  { key: 'astral-casket', name: 'Лунный ларец', icon: '🌠', family: 'astral', source: 'astral', guaranteedRarity: 'epic', weights: { common: 0, rare: 18, epic: 52, legendary: 24, mythic: 6 } },
  { key: 'celestial-vault', name: 'Небесный реликварий', icon: '✨', family: 'astral', source: 'astral', guaranteedRarity: 'legendary', weights: { common: 0, rare: 4, epic: 36, legendary: 46, mythic: 14 } },
];

const dungeons = [
  {
    key: 'animal-glade',
    name: 'Поляна животных',
    icon: '🐾',
    description: 'Простое кликовое подземелье для фарма банок спор питомцев. На высоких уровнях без сильных кликов пройти трудно.',
    maxTier: 20,
    mode: 'clickhunt',
    bossPool: ['Щетинистый ёжебор', 'Слизневый шакал', 'Колючий вепреспор'],
  },
  {
    key: 'fungal-meadow',
    name: 'Грибная поляна',
    icon: '🍄',
    description: 'Матч-3 битва с боссом. Чем выше tier, тем лучше шанс на редкие мутации.',
    maxTier: 12,
    mode: 'match3',
    bossPool: ['Старый спорник', 'Моховой великан', 'Слизневый пастырь', 'Гнилой олень', 'Король опят'],
  },
  {
    key: 'mycelium',
    name: 'Грибница',
    icon: '🕸️',
    description: 'Roguelite-забег: открыта со старта, 2 бесплатных захода в день. После них вход по ключам, а при поражении бесплатная попытка или ключ возвращаются.',
    maxTier: 8,
    mode: 'roguelite',
    unlockBy: { dungeonKey: 'fungal-meadow', tier: 3 },
    bossPool: ['Сердце грибницы', 'Пожиратель спор', 'Матка мицелия'],
  },
];

const referralProgram = {
  threshold: { level: 3, points: 250 },
  inviterReward: { spores: 180, chest: 'mycelium-chest', talentPoints: 1 },
  recruitReward: { spores: 90, chest: 'mycelium-cache' },
};

const referralEvent = {
  key: 'mycelium-call-01',
  title: 'Зов Грибницы',
  description: 'LiveOps-событие на 7 дней: приводи новых грибников, доводи их до порога и получай бонусы сверх обычной реферальной награды.',
  durationDays: 7,
  startOffsetDays: 0,
  threshold: referralProgram.threshold,
  bonusPerCompletedRecruit: { spores: 120, dungeonKeys: 1 },
  milestoneRewards: [
    { completed: 1, reward: { petSporeJars: 4 } },
    { completed: 3, reward: { petEggs: 1, chest: 'mycelium-cache' } },
    { completed: 5, reward: { talentPoints: 1, chest: 'astral-casket' } },
  ],
};

const weeklyTasks = {
  tasks: [
    { key: 'weekly-clicks', title: 'Шорох спор', description: 'Сделай 600 кликов по грибу.', action: 'clicks', target: 600, taskPoints: 12, difficulty: 'normal', reward: { spores: 140 } },
    { key: 'weekly-upgrades', title: 'Лесной инженер', description: 'Купи 14 улучшений.', action: 'upgrades', target: 14, taskPoints: 12, difficulty: 'normal', reward: { spores: 180, dungeonKeys: 1 } },
    { key: 'weekly-mutation-levels', title: 'Катализатор спор', description: 'Повысь уровни мутаций 8 раз.', action: 'mutationLevels', target: 8, taskPoints: 14, difficulty: 'normal', reward: { spores: 200 } },
    { key: 'weekly-talents', title: 'Голос леса', description: 'Потрать 3 очка талантов.', action: 'talentSpent', target: 3, taskPoints: 14, difficulty: 'normal', reward: { spores: 180, chest: 'mycelium-cache' } },
    { key: 'weekly-meadow', title: 'Покоритель поляны', description: 'Пройди Грибную поляну 7 раз.', action: 'meadowClears', target: 7, taskPoints: 18, difficulty: 'hard', reward: { spores: 240, chest: 'mycelium-cache' } },
    { key: 'weekly-mycelium', title: 'Сердце грибницы', description: 'Пройди Грибницу 5 раз.', action: 'myceliumClears', target: 5, taskPoints: 20, difficulty: 'hard', reward: { spores: 280, chest: 'mycelium-chest' } },
    { key: 'weekly-chests', title: 'Кладоискатель', description: 'Открой 8 сундуков.', action: 'chestsOpened', target: 8, taskPoints: 16, difficulty: 'hard', reward: { spores: 220, chest: 'mycelium-cache' } },
    { key: 'weekly-elite-chests', title: 'Шёпот кроны', description: 'Открой 2 редких сундука.', action: 'eliteChestsOpened', target: 2, taskPoints: 16, difficulty: 'hard', reward: { spores: 260, chest: 'astral-casket' } },
  ],
  milestones: [
    { key: 'weekly-ms-20', points: 20, reward: { spores: 180 } },
    { key: 'weekly-ms-45', points: 45, reward: { spores: 260, chest: 'mycelium-cache' } },
    { key: 'weekly-ms-70', points: 70, reward: { spores: 380, chest: 'elder-mycelium-chest' } },
    { key: 'weekly-ms-95', points: 95, reward: { spores: 520, chest: 'astral-casket' } },
  ],
};

const battlePass = {
  key: 'spore-carnival-01',
  title: 'Premium Battle Pass: Споровый Карнавал',
  description: 'Уникальное мероприятие с косметикой, ресурсами и финальным артефактом. Прогресс идёт через weekly-очки, поэтому покупка не заменяет активную игру.',
  premiumSku: 'premium_battle_pass_spore_carnival',
  finalPoints: 95,
  finalArtifact: 'artifact-spore-carnival-crown',
  freeFinalReward: { spores: 520, chest: 'astral-casket' },
  premiumFinalReward: { artifact: 'artifact-spore-carnival-crown', spores: 680, petSporeJars: 8 },
};

const starStore = [
  { sku: 'starter_founder_pack', title: 'Founder Welcome Pack', description: 'Одноразовый стартовый набор для первого платежа: много спор, яйца питомцев, ключи и 24 часа AFK-бустa. Лучший вход в премиум-слой.', starsAmount: 79, kind: 'bundle', grant: { spores: 480, petEggs: 2, dungeonKeys: 2, passiveBoostHours: 24 }, badge: 'Welcome -45%', availability: 'first_purchase', valueLabel: 'x2 value' },
  { sku: 'comeback_relaunch_pack', title: 'Возвращение героя', description: 'Пак для игроков, которые вернулись в игру: споры, яйцо, ключи, сундук и мягкий AFK-буст на 24 часа.', starsAmount: 69, kind: 'bundle', grant: { spores: 520, petEggs: 1, dungeonKeys: 2, chest: 'mycelium-cache', passiveBoostHours: 24 }, badge: 'Comeback', availability: 'comeback', valueLabel: 'retention offer' },
  { sku: 'streak_keeper_pack', title: 'Streak Keeper Pack', description: 'Маленький retention-пак: споры, 1 ключ и 2 часа ускоренного фарма, чтобы не выпадать из темпа.', starsAmount: 33, kind: 'bundle', grant: { spores: 160, dungeonKeys: 1, clickBoostHours: 2 }, badge: 'Daily push', valueLabel: 'quick boost' },
  { sku: 'premium_battle_pass_spore_carnival', title: 'Premium Battle Pass: Споровый Карнавал', description: 'Открывает premium-награды события. Финальная награда — уникальный артефакт Корона Спорового Карнавала, который требует активного прогресса по weekly-очкам.', starsAmount: 129, kind: 'battle_pass', grant: { battlePassPremium: true }, badge: 'Battle Pass' },
  { sku: 'pet_egg_1', title: 'Яйцо питомца', description: 'Мгновенно добавляет 1 яйцо. Внутри — случайный питомец с 1–4 аффиксами для твоего билда.', starsAmount: 39, kind: 'pet', grant: { petEggs: 1 }, badge: 'Питомец' },
  { sku: 'pet_egg_5', title: 'Гнездо питомцев x5', description: 'Пять яиц со скидкой для коллекции, скрещивания и поиска сильных аффиксов.', starsAmount: 175, kind: 'pet', grant: { petEggs: 5 }, badge: 'Лучше цена' },
  { sku: 'spores_220', title: 'Горсть спор x220', description: 'Небольшой стартовый запас для ранних улучшений без скачка через весь прогресс.', starsAmount: 35, kind: 'currency', grant: { spores: 220 }, badge: 'Старт' },
  { sku: 'spores_760', title: 'Мешочек спор x760', description: 'Удобное ускорение midgame: хватит на несколько апгрейдов или подготовку к подземелью.', starsAmount: 92, kind: 'currency', grant: { spores: 760 }, badge: 'Выгодно' },
  { sku: 'spores_1900', title: 'Сундук спор x1900', description: 'Большой запас для активной прокачки. Не заменяет уровни, таланты и прохождение контента.', starsAmount: 210, kind: 'currency', grant: { spores: 1900 }, badge: 'Большой пак' },
  { sku: 'click_boost_2h', title: 'Шторм мицелия — 2 часа', description: 'На 2 часа усиливает активную игру: +45% к доходу от клика. Лучше всего включать перед фармом.', starsAmount: 29, kind: 'bonus', grant: { clickBoostHours: 2, clickMultiplier: 1.45 }, badge: 'Актив' },
  { sku: 'passive_boost_24h', title: 'Тихий туман — 24 часа', description: 'На сутки усиливает AFK-доход: +28% к пассиву. Мягкий буст для возвращения в игру.', starsAmount: 45, kind: 'bonus', grant: { passiveBoostHours: 24, passiveMultiplier: 1.28 }, badge: 'AFK' },
  { sku: 'dungeon_key_1', title: 'Ключ подземелья x1', description: 'Открывает 1 дополнительный поход после дневных бесплатных попыток.', starsAmount: 25, kind: 'dungeon', grant: { dungeonKeys: 1 }, badge: 'Ключ' },
  { sku: 'dungeon_key_5', title: 'Связка ключей x5', description: 'Пять дополнительных походов для фарма мутаций, сундуков и прогресса по задачам.', starsAmount: 99, kind: 'dungeon', grant: { dungeonKeys: 5 }, badge: 'Для фарма' },
  { sku: 'talent_seed_1', title: 'Семя таланта x1', description: 'Добавляет 1 бонусное очко таланта. Покупка ограничена прогрессом уровня, чтобы сохранить честный баланс.', starsAmount: 24, kind: 'talent', grant: { talentPoints: 1 }, badge: 'Мягкий буст' },
  { sku: 'talent_seed_3', title: 'Семена таланта x3', description: 'Три бонусных очка для тонкой настройки билда. Лимит зависит от уровня игрока.', starsAmount: 68, kind: 'talent', grant: { talentPoints: 3 }, badge: 'Билд' },
  { sku: 'astral_casket_1', title: 'Лунный ларец', description: 'Сундук с отдельной линией редких мутаций. Хороший выбор для расширения коллекции.', starsAmount: 59, kind: 'chest', grant: { chest: 'astral-casket' }, badge: 'Astral' },
  { sku: 'celestial_vault_1', title: 'Небесный реликварий', description: 'Премиальный сундук с повышенным шансом на легендарные и мифические мутации.', starsAmount: 119, kind: 'chest', grant: { chest: 'celestial-vault' }, badge: 'Mythic' },
  { sku: 'premium_skin_obsidian', title: 'Обсидиановый император', description: 'Легендарный скин с тёмным сиянием. Даёт небольшой универсальный бонус: +3% ко всем доходам.', starsAmount: 89, kind: 'cosmetic', grant: { cosmetic: 'obsidian-emperor' }, badge: 'Легенда' },
  { sku: 'premium_skin_coral', title: 'Коралловый оракул', description: 'Яркий премиум-скин для быстрого роста. Бонус: +6% к опыту.', starsAmount: 86, kind: 'cosmetic', grant: { cosmetic: 'coral-oracle' }, badge: 'XP' },
  { sku: 'premium_skin_frost', title: 'Ледяная мантия', description: 'Холодный сияющий образ для AFK-стиля. Бонус: +4% к пассиву и +1.5% к доходам.', starsAmount: 92, kind: 'cosmetic', grant: { cosmetic: 'frostborne-mantle' }, badge: 'AFK' },
  { sku: 'premium_hat_solar', title: 'Солнечная диадема', description: 'Эпический головной убор для активного фарма. Бонус: +4% к доходу от клика.', starsAmount: 65, kind: 'cosmetic', grant: { cosmetic: 'solar-diadem' }, badge: 'Клик' },
  { sku: 'premium_hat_starlight', title: 'Звёздная регалия', description: 'Звёздная шляпа для крит-билдов. Бонус: +0.08 к силе критического удара.', starsAmount: 99, kind: 'cosmetic', grant: { cosmetic: 'starlight-regalia' }, badge: 'Crit' },
  { sku: 'premium_aura_chrono', title: 'Хроноспоры', description: 'Пульсирующая аура времени для спокойного прогресса. Бонус: +5% к пассивному доходу.', starsAmount: 72, kind: 'cosmetic', grant: { cosmetic: 'chrono-spores' }, badge: 'Пассив' },
  { sku: 'premium_aura_nectar', title: 'Нектарный рой', description: 'Сияющая аура ежедневных наград. Бонус: +8% к daily-бонусу.', starsAmount: 72, kind: 'cosmetic', grant: { cosmetic: 'nectar-swarm' }, badge: 'Daily' },
  { sku: 'premium_bg_royal', title: 'Королевский террариум', description: 'Премиальный фон для коллекционеров. Бонус: +5% к качеству находок и +2% к опыту.', starsAmount: 94, kind: 'cosmetic', grant: { cosmetic: 'royal-terrarium' }, badge: 'Luck' },
  { sku: 'premium_bg_neon', title: 'Неоновый улей', description: 'Неоновый фон с мягкой экономией ресурсов. Бонус: -2.5% к стоимости улучшений.', starsAmount: 84, kind: 'cosmetic', grant: { cosmetic: 'neon-metro' }, badge: 'Скидка' },
  { sku: 'premium_trail_comet', title: 'Хвост кометы', description: 'Эпический шлейф с искрами критов. Бонус: +1.2% к шансу критического удара.', starsAmount: 61, kind: 'cosmetic', grant: { cosmetic: 'comet-dust' }, badge: 'Crit%' },
  { sku: 'premium_trail_phoenix', title: 'Искры феникса', description: 'Легендарный шлейф для burst-стиля. Бонус: +3.5% к клику и +0.8% к криту.', starsAmount: 92, kind: 'cosmetic', grant: { cosmetic: 'phoenix-sparks' }, badge: 'Burst' },
];



const battleClasses = [
  {
    key: 'vanguard',
    name: 'Страж Спор',
    icon: '🛡️',
    style: 'defense',
    description: 'Живучий класс для защиты и стабильной арены. Меньше burst, больше стойкости.',
    bonuses: { hp: 0.18, defense: 0.16, attack: -0.04, counter: 0.04 },
    defenseTactics: ['balanced', 'fortress', 'counter'],
  },
  {
    key: 'duelist',
    name: 'Мицелиевый Дуэлянт',
    icon: '⚔️',
    style: 'burst',
    description: 'Атакующий класс для быстрых побед: крит, комбо и высокий урон.',
    bonuses: { attack: 0.16, critChance: 0.025, comboChance: 0.035, hp: -0.06 },
    defenseTactics: ['balanced', 'ambush', 'evasion'],
  },
  {
    key: 'alchemist',
    name: 'Споровый Алхимик',
    icon: '🧪',
    style: 'control',
    description: 'Контрольный класс: стабильный урон, восстановление и полезная защита.',
    bonuses: { attack: 0.06, hp: 0.06, regen: 0.8, defense: 0.04 },
    defenseTactics: ['balanced', 'regen', 'fortress'],
  },
  {
    key: 'trickster',
    name: 'Трюфельный Ловкач',
    icon: '🌀',
    style: 'evasion',
    description: 'Рискованный класс через уклонение и комбо. Может удивлять более сильных соперников.',
    bonuses: { attack: 0.08, evade: 0.055, comboChance: 0.025, defense: -0.05 },
    defenseTactics: ['balanced', 'evasion', 'ambush'],
  },
];

const arenaDefenseTactics = [
  { key: 'balanced', name: 'Сбалансированная защита', description: 'Без перекосов: хороший вариант по умолчанию.', bonuses: {} },
  { key: 'fortress', name: 'Глухая оборона', description: 'Больше HP и защиты, но ниже атака.', bonuses: { hp: 0.12, defense: 0.12, attack: -0.06 } },
  { key: 'ambush', name: 'Засада', description: 'Выше burst-урон, но ниже живучесть.', bonuses: { attack: 0.12, critChance: 0.02, hp: -0.06 } },
  { key: 'counter', name: 'Контратака', description: 'Шанс ответного удара после полученного урона.', bonuses: { counter: 0.08, defense: 0.04 } },
  { key: 'evasion', name: 'Уклонение', description: 'Выше шанс избежать атаки, но меньше защиты.', bonuses: { evade: 0.08, defense: -0.04 } },
  { key: 'regen', name: 'Регенерация', description: 'Восстановление здоровья в каждом раунде боя.', bonuses: { regen: 1.2, hp: 0.05 } },
];

const arenaBalance = {
  dailyFreeFights: 5,
  maxExtraFightsFromKeys: 5,
  unlockLevel: 6,
  stageLengthDays: 3,
  weeklyRestDay: 4,
  stageSoftResetRatio: 0.15,
  winRewardBase: 26,
  lossRewardBase: 8,
  ratingRewardFactor: 0.012,
  lossRewardMultiplier: 0.28,
  winRatingDelta: 16,
  lossRatingDelta: -8,
  softResetRatingFloor: 900,
  leagues: [
    { key: 'bronze', name: 'Бронза', minRating: 0, rewardMultiplier: 1, enemyPower: 0.92, badge: '🥉' },
    { key: 'silver', name: 'Серебро', minRating: 1100, rewardMultiplier: 1.18, enemyPower: 1.02, badge: '🥈' },
    { key: 'gold', name: 'Золото', minRating: 1250, rewardMultiplier: 1.42, enemyPower: 1.13, badge: '🥇' },
    { key: 'platinum', name: 'Платина', minRating: 1450, rewardMultiplier: 1.72, enemyPower: 1.27, badge: '💠' },
    { key: 'diamond', name: 'Алмаз', minRating: 1650, rewardMultiplier: 2.08, enemyPower: 1.43, badge: '💎' },
    { key: 'mythic', name: 'Мифик', minRating: 1900, rewardMultiplier: 2.55, enemyPower: 1.65, badge: '🌌' },
  ],
  recommendedItemStatRange: { percentMin: 0.01, percentMax: 0.05, regenMin: 0.1, regenMax: 0.3 },
};

function xpToNextLevel(level) {
  return Math.round(28 + level * 12 + level * level * 2.15);
}

function getUpgradeCost(upgrade, level, discount = 0) {
  return Math.max(1, Math.round(upgrade.baseCost * Math.pow(upgrade.growth, level) * (1 - Math.min(0.4, Math.max(0, discount)))));
}

module.exports = {
  upgrades,
  wheelSegments,
  starStore,
  arenaBalance,
  battleClasses,
  arenaDefenseTactics,
  battlePass,
  cosmetics,
  mutations,
  mutationSkills,
  dungeons,
  chestDefinitions,
  rarityOrder,
  xpToNextLevel,
  getUpgradeCost,
  weeklyTasks,
  referralProgram,
  referralEvent,
  petAffixes,
  pets,
};
