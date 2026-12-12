(function () {
  'use strict';

  window.MAIN_HERO_CLASSES = {
    dragon_slayer: {
      id: 'dragon_slayer',
      name: '🐉 Убийца Драконов',
      roleText: 'Сокрушительный урон огнём и ярость',
      atkMult: 1.25,
      hpMult: 4.8,
      portraits: { male: 'IMG_2709.webp', female: 'IMG_2717.webp' },
      skill: { id: 'mc_dragon', name: '🔥 Рёв Огненного Дракона', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 1.4, cd: 2, effect: 'burn_heavy', desc: 'Урон переду и центру (140%) + Сильный ожог' },
      ult:   { id: 'mc_dragon_ult', name: '🐉 Тайное Искусство: Багровый Лотос', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 2.3, effect: 'burn_heavy', desc: 'Урон всем 6 врагам (230%) + Ожог' }
    },
    ice_mage: {
      id: 'ice_mage',
      name: '❄️ Маг Льда',
      roleText: 'Заморозка врагов и ледяная броня',
      atkMult: 1.1,
      hpMult: 5.4,
      portraits: { male: 'IMG_2710.jpeg', female: 'IMG_2718.png' },
      skill: { id: 'mc_ice', name: '❄️ Ледяной Молот Созидания', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 1.25, cd: 2, effect: 'freeze', desc: 'Урон переду и центру (125%) + Шанс заморозки' },
      ult:   { id: 'mc_ice_ult', name: '🌨️ Абсолютный Ледяной Гейзер', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 2.1, effect: 'freeze', desc: 'Урон всем 6 врагам (210%) + Заморозка' }
    },
    requip_knight: {
      id: 'requip_knight',
      name: '⚔️ Рыцарь Перевоплощения',
      roleText: 'Сбалансированный боец в доспехах (Атака + ОЗ)',
      atkMult: 1.18,
      hpMult: 5.5,
      portraits: { male: 'IMG_2711.webp', female: 'IMG_2713.webp' },
      skill: { id: 'mc_knight', name: '🗡️ Танец Небесных Клинков', target: 'front_and_mid', targetTxt: 'Перед + Центр', mult: 1.35, cd: 2, effect: 'armor_break', desc: 'Урон переду и центру (135%) + Пробитие брони' },
      ult:   { id: 'mc_knight_ult', name: '👑 Доспех Чистилища: Суд', target: 'back_plus_front', targetTxt: 'Тыл + 1 передний', mult: 2.5, effect: 'shield_team', desc: 'Урон 250% по тылу + Щит отряду' }
    },
    celestial_mage: {
      id: 'celestial_mage',
      name: '🔑 Заклинатель Звёздных Духов',
      roleText: 'Контроль: звёздные духи блокируют магию и ход врагов',
      atkMult: 1.08,
      hpMult: 5.0,
      portraits: { male: 'IMG_2714.webp', female: 'IMG_2712.jpeg' },
      skill: { id: 'mc_cel', name: '⭐ Призыв Духа: Звёздные Цепи', target: 'back_plus_front', targetTxt: 'Тыл + 1 передний', mult: 1.2, cd: 2, effect: 'silence_stun', desc: 'Звёздный дух связывает врагов и блокирует их магию/ход (120%)' },
      ult:   { id: 'mc_cel_ult', name: '🌌 Урано Метрия: Суд Звёзд', target: 'all_enemies', targetTxt: 'Все 6 врагов', mult: 2.05, effect: 'silence_stun', desc: 'Все 88 созвездий блокируют ход и магию всех врагов (205%)' }
    }
  };

  window.getMainHeroProfile = function () {
    const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 'guest';
    const raw = localStorage.getItem('fg_main_hero_' + uid);
    return raw ? JSON.parse(raw) : null;
  };

  window.saveMainHeroProfile = function (data) {
    const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 'guest';
    localStorage.setItem('fg_main_hero_' + uid, JSON.stringify(data));
  };
  let selectedGender = 'male';
  let selectedClassId = 'dragon_slayer';

  window.openHeroCreatorModal = function () {
    let modal = document.getElementById('heroCreatorModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'heroCreatorModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:400;background:rgba(6,9,24,0.97);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;';
      document.body.appendChild(modal);
    }

    const cur = window.getMainHeroProfile();
    if (cur) {
      selectedGender = cur.gender || 'male';
      selectedClassId = cur.classId || 'dragon_slayer';
    }

    const clsList = Object.values(window.MAIN_HERO_CLASSES);
    const activeCls = window.MAIN_HERO_CLASSES[selectedClassId];
    const previewImg = activeCls.portraits[selectedGender];

    const classesHtml = clsList.map(c => {
      const isSel = c.id === selectedClassId;
      return `
        <div onclick="window.selectCreatorClass('${c.id}')" style="padding:10px;border-radius:10px;border:2px solid ${isSel ? '#f5d76e' : '#2a3468'};background:${isSel ? 'rgba(212,175,55,0.15)' : '#141a3d'};margin-bottom:8px;cursor:pointer;">
          <div style="font-weight:800;font-size:14px;color:${isSel ? '#f5d76e' : '#fff'};">${c.name}</div>
          <div style="font-size:11px;color:#8b92b8;margin-top:2px;">${c.roleText}</div>
          <div style="font-size:11px;color:#7ecefd;margin-top:3px;">✨ Навык: ${c.skill.name}</div>
        </div>`;
    }).join('');

    modal.innerHTML = `
      <div style="width:100%;max-width:420px;background:#1a2148;border:2px solid #d4af37;border-radius:16px;padding:18px;color:#fff;">
        <h2 style="text-align:center;color:#f5d76e;font-size:20px;margin:0 0 6px;">⚔️ Создание Главного Героя</h2>
        <div style="text-align:center;font-size:12px;color:#8b92b8;margin-bottom:14px;">Выберите пол и магический класс вашего лидера</div>

        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;background:#141a3d;padding:10px;border-radius:12px;border:1px solid rgba(212,175,55,0.3);">
          <img src="${previewImg}" style="width:68px;height:68px;border-radius:12px;border:2px solid #f5d76e;object-fit:cover;flex-shrink:0;">
          <div style="flex:1;">
            <div style="font-size:11px;color:#8b92b8;margin-bottom:6px;">Пол персонажа:</div>
            <div style="display:flex;gap:8px;">
              <button onclick="window.selectCreatorGender('male')" style="flex:1;padding:8px;border-radius:8px;border:1px solid #d4af37;font-weight:700;font-size:12px;background:${selectedGender === 'male' ? '#d4af37' : 'transparent'};color:${selectedGender === 'male' ? '#0a0e27' : '#fff'};">👨 Мужской</button>
              <button onclick="window.selectCreatorGender('female')" style="flex:1;padding:8px;border-radius:8px;border:1px solid #d4af37;font-weight:700;font-size:12px;background:${selectedGender === 'female' ? '#d4af37' : 'transparent'};color:${selectedGender === 'female' ? '#0a0e27' : '#fff'};">👩 Женский</button>
            </div>
          </div>
        </div>

        <div style="max-height:42vh;overflow-y:auto;margin-bottom:12px;">${classesHtml}</div>

        <button onclick="window.confirmMainHero()" class="btn btn-gold" style="width:100%;padding:13px;font-weight:800;font-size:15px;">✨ Начать путь мага</button>
      </div>`;
    modal.style.display = 'flex';
  };

  window.selectCreatorGender = function (g) {
    selectedGender = g;
    window.openHeroCreatorModal();
  };

  window.selectCreatorClass = function (cid) {
    selectedClassId = cid;
    window.openHeroCreatorModal();
  };

  window.confirmMainHero = function () {
    const cls = window.MAIN_HERO_CLASSES[selectedClassId];
    window.saveMainHeroProfile({
      gender: selectedGender,
      classId: selectedClassId,
      className: cls.name,
      portrait: cls.portraits[selectedGender]
    });
    const modal = document.getElementById('heroCreatorModal');
    if (modal) modal.style.display = 'none';
    if (typeof window.showToast === 'function') window.showToast(`🎉 Выбран класс: ${cls.name}!`);
    // Обновляем карточку Главного Героя на экране
    const oldCard = document.getElementById('mainHeroFormationCard');
    if (oldCard) oldCard.remove();
  };

  // Автоматически открываем окно при входе, если ГГ ещё не создан
  setInterval(() => {
    if (typeof window.currentUser !== 'undefined' && window.currentUser && typeof window.currentPlayer !== 'undefined' && window.currentPlayer) {
      if (!window.getMainHeroProfile() && !document.getElementById('heroCreatorModal')) {
        window.openHeroCreatorModal();
      }
    }
  }, 1000);
})();
  // Подключаем класс и блокировку магии к бою без редактирования battle.js
  setInterval(() => {
    const mc = window.getMainHeroProfile ? window.getMainHeroProfile() : null;
    if (!mc || !window.MAIN_HERO_CLASSES) return;
    const cls = window.MAIN_HERO_CLASSES[mc.classId];
    if (!cls) return;

    if (typeof UNIQUE_HERO_SKILLS !== 'undefined') UNIQUE_HERO_SKILLS.flame_dragon = cls.skill;
    if (typeof HERO_ULTIMATES_DB !== 'undefined') HERO_ULTIMATES_DB.flame_dragon = cls.ult;

    const leaderCard = document.querySelector('#bAllyFormation img[src="IMG_2709.webp"]');
    if (leaderCard && mc.portrait && !leaderCard.src.endsWith(mc.portrait)) {
      leaderCard.src = mc.portrait;
    }
  }, 400);
