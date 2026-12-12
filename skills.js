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
// === ХРАНЕНИЕ И ОКНО НАСТРОЙКИ 4 СЛОТОВ МАГИИ ===
window.getHeroSkillLoadout = function (heroKey, isMainHero = false) {
  const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 'guest';
  const raw = localStorage.getItem(`fg_skills_${uid}_${heroKey}`);
  if (raw) return JSON.parse(raw);

  const unique = UNIQUE_HERO_SKILLS[heroKey];
  const ult = HERO_ULTIMATES_DB[heroKey];
  return {
    slots: [unique ? unique.id : 'm10_fire', 'm10_ice', null],
    ult: ult ? ult.id : null
  };
};

window.saveHeroSkillLoadout = function (heroKey, loadout) {
  const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 'guest';
  localStorage.setItem(`fg_skills_${uid}_${heroKey}`, JSON.stringify(loadout));
};

window.getSkillById = function (skillId, heroKey) {
  if (!skillId) return null;
  if (UNIQUE_HERO_SKILLS[heroKey]?.id === skillId) return { ...UNIQUE_HERO_SKILLS[heroKey], isUnique: true };
  if (HERO_ULTIMATES_DB[heroKey]?.id === skillId) return { ...HERO_ULTIMATES_DB[heroKey], isUlt: true };
  return GENERAL_MAGIC_POOL.find(m => m.id === skillId) || null;
};

// Окно настройки 4 слотов (1-3 обычная/уникальная, 4-й ульта)
window.openHeroMagicModal = function (heroKey, heroName, isMainHero = false) {
  let modal = document.getElementById('magicModalOverlay');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'magicModalOverlay';
    modal.className = 'modal-overlay';
    modal.style.zIndex = '250';
    modal.onclick = e => { if (e.target === modal) modal.style.display = 'none'; };
    document.body.appendChild(modal);
  }

  const playerLvl = (typeof currentPlayer !== 'undefined' && currentPlayer) ? (currentPlayer.level || 1) : 1;
  const loadout = window.getHeroSkillLoadout(heroKey, isMainHero);
  const uniqueSkill = UNIQUE_HERO_SKILLS[heroKey];
  const ultSkill = HERO_ULTIMATES_DB[heroKey];

  const availablePool = [];
  if (uniqueSkill) availablePool.push({ ...uniqueSkill, isUnique: true, badge: 'Уникальный' });
  GENERAL_MAGIC_POOL.forEach(m => {
    if (m.heroOnly && !isMainHero) return; // 70 лвл только для ГГ
    availablePool.push({ ...m, unlocked: playerLvl >= m.reqLvl, badge: m.tier });
  });

  const renderSlotRow = (slotIdx) => {
    const curId = loadout.slots[slotIdx];
    const curSkill = window.getSkillById(curId, heroKey);
    const options = availablePool.map(sk => {
      const locked = sk.unlocked === false;
      const selected = sk.id === curId ? 'selected' : '';
      return `<option value="${sk.id}" ${selected} ${locked ? 'disabled' : ''}>${sk.name} [${sk.targetTxt}] ${locked ? `(нужен ${sk.reqLvl} ур. ГГ)` : ''}</option>`;
    }).join('');

    return `
      <div class="card" style="padding:10px;margin-bottom:8px;border-color:rgba(212,175,55,0.4);">
        <div style="font-size:12px;color:var(--gold-lt);font-weight:700;margin-bottom:4px;">Слот ${slotIdx + 1} (Обычный / Уникальный)</div>
        <select onchange="window.setHeroSlotSkill('${heroKey}', ${slotIdx}, this.value, ${isMainHero}, '${heroName}')" style="width:100%;padding:8px;border-radius:6px;background:var(--bg2);color:#fff;border:1px solid #3a4685;font-size:13px;">
          <option value="">— Пусто (Обычная атака) —</option>
          ${options}
        </select>
        ${curSkill ? `<div style="font-size:11px;color:#8b92b8;margin-top:4px;">🎯 Зона: <b>${curSkill.targetTxt}</b> · ${curSkill.desc}</div>` : ''}
      </div>`;
  };

  modal.innerHTML = `
    <div class="modal-box" style="max-height:85vh;overflow-y:auto;">
      <div class="card-row" style="margin-bottom:10px;">
        <h3 style="margin:0;font-size:16px;">📖 Магия: ${heroName}</h3>
        <button class="btn-sm btn-crimson" onclick="document.getElementById('magicModalOverlay').style.display='none'">✕</button>
      </div>
      <div style="font-size:12px;color:#8b92b8;margin-bottom:10px;">
        Уровень ГГ: <b style="color:var(--gold-lt);">${playerLvl} ур.</b> (10 ур. — 1 цель, 30 ур. — перед+центр, 50 ур. — тыл+1 перед${isMainHero ? ', 70 ур. — все 6 врагов' : ''}).
      </div>
      ${renderSlotRow(0)}
      ${renderSlotRow(1)}
      ${renderSlotRow(2)}
      <div class="card" style="padding:10px;border:1px solid #f39c12;background:rgba(243,156,18,0.08);">
        <div style="font-size:12px;color:#f39c12;font-weight:800;margin-bottom:4px;">🔥 Слот 4 — Ультимативная магия (100% Ярости)</div>
        <div style="font-size:13px;font-weight:700;">${ultSkill ? ultSkill.name : 'Ультимейт'}</div>
        <div style="font-size:11px;color:#8b92b8;margin-top:3px;">${ultSkill ? `🎯 ${ultSkill.targetTxt} · ${ultSkill.desc}` : ''}</div>
      </div>
    </div>`;
  modal.style.display = 'flex';
};

window.setHeroSlotSkill = function (heroKey, slotIdx, skillId, isMainHero, heroName) {
  const loadout = window.getHeroSkillLoadout(heroKey, isMainHero);
  loadout.slots = loadout.slots.map((id, i) => (i !== slotIdx && id === skillId) ? null : id);
  loadout.slots[slotIdx] = skillId || null;
  window.saveHeroSkillLoadout(heroKey, loadout);
  window.openHeroMagicModal(heroKey, heroName, isMainHero);
};

// Авто-добавление кнопки "📖 Магия" на карточки героев в Отряде
const HERO_NAME_TO_KEY = [
  { key: 'flame_dragon', match: ['Огненный Убийца', '🔥'] },
  { key: 'ice_make',     match: ['Ледяной Маг', '❄'] },
  { key: 'celestial',    match: ['Небесный Маг', '⭐'] },
  { key: 'requip',       match: ['Перевоплощения', '🗡'] },
  { key: 'titan',        match: ['Титан-Маг', '🪨'] },
  { key: 'shadow',       match: ['Маг Теней', '🌑'] },
  { key: 'lightning',    match: ['Громовой Убийца', '⚡'] },
  { key: 'phoenix',      match: ['Маг Феникса', '🦅'] },
  { key: 'nature',       match: ['Друид Природы', '🌿'] },
  { key: 'water',        match: ['Водный Маг', '💧'] }
];

setInterval(() => {
  document.querySelectorAll('#heroesList .card').forEach(card => {
    if (card.dataset.magicBtnAdded) return;
    const titleEl = card.querySelector('.card-title');
    if (!titleEl) return;
    const txt = titleEl.textContent || '';
    const found = HERO_NAME_TO_KEY.find(h => h.match.some(m => txt.includes(m)));
    if (!found) return;

    const btn = document.createElement('button');
    btn.className = 'btn-sm btn-purple';
    btn.style.cssText = 'margin-top:8px;width:100%;font-size:12px;padding:7px;';
    btn.textContent = '📖 Настроить магию (Слоты 1-4)';
    btn.onclick = () => window.openHeroMagicModal(found.key, txt.trim(), false);
    card.appendChild(btn);
    card.dataset.magicBtnAdded = '1';
  });
}, 800);
