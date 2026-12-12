// === МАГИЯ И УНИКАЛЬНЫЕ НАВЫКИ ДЛЯ СТРОЯ 6 НА 6 (ПЕРЕД, ЦЕНТР, ТЫЛ) ===
const UNIQUE_HERO_SKILLS = {
  flame_dragon: { id: 'u_flame', name: '🔥 Крыло Огненного Дракона', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 1.25, cd: 2, effect: 'burn', desc: 'Урон по переднему ряду и центру (125%) + Ожог' },
  ice_make:     { id: 'u_ice',   name: '❄️ Ледяной Молот', target: 'single', targetTxt: '1 враг', mult: 1.5, cd: 2, effect: 'chill', desc: 'Урон по 1 врагу (150%) + Замедление' },
  celestial:    { id: 'u_cel',   name: '⭐ Призыв Звёздного Духа', target: 'single', targetTxt: '1 враг + Союзник', mult: 1.35, cd: 2, effect: 'heal_ally', desc: 'Урон 135% + Лечит союзника' },
  requip:       { id: 'u_req',   name: '🗡️ Танец Небесных Клинков', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 1.3, cd: 2, effect: 'bleed', desc: 'Урон по переднему ряду и центру (130%) + Кровотечение' },
  titan:        { id: 'u_tit',   name: '🪨 Удар Титана', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 1.15, cd: 2, effect: 'shield', desc: 'Урон по переду и центру (115%) + Щит' },
  shadow:       { id: 'u_shd',   name: '🌑 Теневой Клык', target: 'back_plus_front', targetTxt: 'Тыл + 1 передний', mult: 1.3, cd: 2, effect: 'weaken', desc: 'Урон по тылу и 1 переднему (130%) + Ослабление' },
  lightning:    { id: 'u_lgh',   name: '⚡ Громовой Разряд', target: 'back_plus_front', targetTxt: 'Тыл + 1 передний', mult: 1.35, cd: 2, effect: 'stun_chance', desc: 'Урон по тылу и 1 переднему (135%) + Шанс шока' },
  phoenix:      { id: 'u_phx',   name: '🦅 Вспышка Феникса', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 1.25, cd: 2, effect: 'burn', desc: 'Урон по переду и центру (125%) + Поджог' },
  nature:       { id: 'u_nat',   name: '🌿 Дыхание Небесного Дракона', target: 'single', targetTxt: '1 враг + Отряд', mult: 1.25, cd: 2, effect: 'heal_team', desc: 'Урон 125% + Лечит весь отряд' },
  water:        { id: 'u_wat',   name: '💧 Водяной Кнут', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 1.2, cd: 2, effect: 'armor_break', desc: 'Урон по переду и центру (120%) + Пробитие брони' }
};

const HERO_ULTIMATES_DB = {
  flame_dragon: { id: 'ult_flame', name: '🔥 Багровый Лотос: Взрывной Клинок', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 2.1, effect: 'burn_heavy', desc: 'Урон всем врагам (210%) + Ожог' },
  ice_make:     { id: 'ult_ice',   name: '❄️ Ледяной Гейзер', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 2.25, effect: 'freeze', desc: 'Урон переду и центру (225%) + Заморозка' },
  celestial:    { id: 'ult_cel',   name: '⭐ Урано Метрия', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 2.0, effect: 'heal_team', desc: 'Урон всем (200%) + Лечение отряда' },
  requip:       { id: 'ult_req',   name: '🗡️ Доспех Чистилища: Удар', target: 'back_plus_front', targetTxt: 'Тыл + 1 передний', mult: 2.35, effect: 'bleed', desc: 'Критический удар по тылу (235%)' },
  titan:        { id: 'ult_tit',   name: '🪨 Гнев Гиганта', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 2.15, effect: 'shield_team', desc: 'Урон переду и центру (215%) + Щит отряду' },
  shadow:       { id: 'ult_shd',   name: '🌑 Рёв Теневого Дракона', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 2.05, effect: 'weaken', desc: 'Урон всем (205%) + Ослабление' },
  lightning:    { id: 'ult_lgh',   name: '⚡ Суд Громового Дракона', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 2.1, effect: 'stun_chance', desc: 'Удар молнии по всем (210%)' },
  phoenix:      { id: 'ult_phx',   name: '🦅 Душа Сатаны: Тёмный Взрыв', target: 'back_plus_front', targetTxt: 'Тыл + 1 передний', mult: 2.3, effect: 'burn_heavy', desc: 'Урон по тылу (230%) + Сильный ожог' },
  nature:       { id: 'ult_nat',   name: '🌿 Млечный Путь: Благословение', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 1.85, effect: 'heal_team', desc: 'Урон всем (185%) + Мощное исцеление' },
  water:        { id: 'ult_wat',   name: '💧 Крылья Любви: Водяной Смерч', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 2.0, effect: 'armor_break', desc: 'Урон всем (200%) + Разрушение защиты' }
};

const GENERAL_MAGIC_POOL = [
  // 10 лвл — 1 противник
  { id: 'm10_fire', reqLvl: 10, heroOnly: false, target: 'single', targetTxt: '1 враг', tier: '10 ур.', name: '🔸 Искра Огня', mult: 1.2, cd: 1, effect: null, desc: 'Слабая магия: бьёт 1 врага (120%)' },
  { id: 'm10_ice',  reqLvl: 10, heroOnly: false, target: 'single', targetTxt: '1 враг', tier: '10 ур.', name: '🔸 Ледяная Игла', mult: 1.2, cd: 1, effect: null, desc: 'Слабая магия: бьёт 1 врага (120%)' },
  { id: 'm10_heal', reqLvl: 10, heroOnly: false, target: 'single', targetTxt: '1 враг + Союзник', tier: '10 ур.', name: '🔸 Малое Исцеление', mult: 0.7, cd: 2, effect: 'heal_ally', desc: 'Слабая магия: урон 70% + лечит союзника' },

  // 30 лвл — Передний ряд + Центр
  { id: 'm30_bolt', reqLvl: 30, heroOnly: false, target: 'front_and_mid', targetTxt: 'Перед + Центр', tier: '30 ур.', name: '🔹 Огненный Шквал', mult: 1.1, cd: 2, effect: null, desc: 'Средняя магия: бьёт передний ряд и центр (110%)' },
  { id: 'm30_wave', reqLvl: 30, heroOnly: false, target: 'front_and_mid', targetTxt: 'Перед + Центр', tier: '30 ур.', name: '🔹 Ледяной Фронт', mult: 1.1, cd: 2, effect: null, desc: 'Средняя магия: бьёт передний ряд и центр (110%)' },
  { id: 'm30_shld', reqLvl: 30, heroOnly: false, target: 'front_and_mid', targetTxt: 'Перед + Центр', tier: '30 ур.', name: '🔹 Барьер Авангарда', mult: 0.85, cd: 2, effect: 'shield', desc: 'Средняя магия: удар по переду и центру + щит' },

  // 50 лвл — Тыл + 1 передний (если тыла нет -> бьёт как 30 ур. по переду и центру)
  { id: 'm50_nova', reqLvl: 50, heroOnly: false, target: 'back_plus_front', targetTxt: 'Тыл + 1 передний (резерв: Перед + Центр)', tier: '50 ур.', name: '🟣 Прорыв Эфира', mult: 1.2, cd: 2, effect: null, desc: 'Нормальная магия: бьёт тыл и 1 переднего; если тыла нет — бьёт перед и центр' },
  { id: 'm50_star', reqLvl: 50, heroOnly: false, target: 'back_plus_front', targetTxt: 'Тыл + 1 передний (резерв: Перед + Центр)', tier: '50 ур.', name: '🟣 Звёздный Обстрел', mult: 1.2, cd: 2, effect: null, desc: 'Нормальная магия: бьёт тыл и 1 переднего; если тыла нет — бьёт перед и центр' },
  { id: 'm50_heal', reqLvl: 50, heroOnly: false, target: 'back_plus_front', targetTxt: 'Тыл + 1 передний + Отряд', tier: '50 ур.', name: '🟣 Свет Искупления', mult: 0.95, cd: 3, effect: 'heal_team', desc: 'Нормальная магия: удар по тылу (или переду/центру) + лечение отряда' },

  // 70 лвл — ВСЕ 6 врагов + дебафф (ТОЛЬКО для Главного Героя!)
  { id: 'm70_burn', reqLvl: 70, heroOnly: true, target: 'all_enemies', targetTxt: 'Все 6 врагов (Только ГГ)', tier: '70 ур. 👑', name: '🌟 Катаклизм Пламени', mult: 1.4, cd: 3, effect: 'burn_heavy', desc: 'Только ГГ: бьёт ВСЕХ 6 врагов (140%) + Сильный Ожог' },
  { id: 'm70_frz',  reqLvl: 70, heroOnly: true, target: 'all_enemies', targetTxt: 'Все 6 врагов (Только ГГ)', tier: '70 ур. 👑', name: '🌟 Ледниковый Период', mult: 1.35, cd: 3, effect: 'freeze', desc: 'Только ГГ: бьёт ВСЕХ 6 врагов (135%) + Заморозка' },
  { id: 'm70_cur',  reqLvl: 70, heroOnly: true, target: 'all_enemies', targetTxt: 'Все 6 врагов (Только ГГ)', tier: '70 ур. 👑', name: '🌟 Печать Зерефа', mult: 1.35, cd: 3, effect: 'armor_break', desc: 'Только ГГ: бьёт ВСЕХ 6 врагов (135%) + Дебафф брони' }
];

// Умный подбор целей по формации 6 бойцов (0-1 Перед, 2-3 Центр, 4-5 Тыл)
window.resolveMagicTargets = function (targetType, enemies) {
  const alive = enemies.filter(e => e.hp > 0);
  if (!alive.length) return [];

  const front = enemies.filter((e, idx) => idx < 2 && e.hp > 0);
  const mid   = enemies.filter((e, idx) => (idx === 2 || idx === 3) && e.hp > 0);
  const back  = enemies.filter((e, idx) => idx >= 4 && e.hp > 0);

  if (targetType === 'all_enemies') return alive;

  if (targetType === 'front_and_mid') {
    const fm = [...front, ...mid];
    return fm.length > 0 ? fm : back;
  }

  if (targetType === 'back_plus_front') {
    // Если тыл жив — бьём весь тыл + 1 живого из переднего ряда (или центра)
    if (back.length > 0) {
      const extra = front[0] || mid[0];
      return extra ? [...back, extra] : back;
    }
    // Если тыла уже нет — срабатывает как магия по переду и центру!
    const fm = [...front, ...mid];
    return fm.length > 0 ? fm : alive;
  }

  // single (10 ур.) — 1 первый живой враг спереди назад
  return [alive[0]];
};
