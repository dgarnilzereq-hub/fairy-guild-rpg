(function () {
  'use strict';

  const CLASSES = {
    dragon_slayer:  { name: 'Убийца драконов',           icon: '🐉', color: '#ff6b6b' },
    ice_mage:       { name: 'Маг льда',                  icon: '❄️', color: '#4bcffa' },
    requip_knight:  { name: 'Рыцарь Перевоплощения',     icon: '⚔️', color: '#ffa502' },
    celestial_mage: { name: 'Заклинатель Звёздных Духов', icon: '🔑', color: '#ffd32a' },
    default_mage:   { name: 'Маг гильдии',               icon: '✨', color: '#a55eea' }
  };

  const HERO_RULES = [
    { match: ['нацу', 'огненный убийца', '🔥', 'лаксус', 'лаксас', 'громовой убийца', '⚡', 'гажил', 'маг теней', '🌑', 'венди', 'друид природы', '🌿'], classKey: 'dragon_slayer' },
    { match: ['грей', 'ледяной маг', '❄', 'дождия', 'джувия', 'водный маг', '💧'], classKey: 'ice_mage' },
    { match: ['эльза', 'эрза', 'перевоплощения', '🗡', 'эльфман', 'титан-маг', '🪨', 'мираджейн', 'мира', 'маг феникса', '🦅'], classKey: 'requip_knight' },
    { match: ['люси', 'небесный маг', '⭐'], classKey: 'celestial_mage' }
  ];

  // Сопоставление картинок в бою с реальными именами персонажей
  const BATTLE_IMG_NAMES = {
    'IMG_2709.webp': 'Нацу',
    'IMG_2710.jpeg': 'Грей',
    'IMG_2711.webp': 'Эльфман',
    'IMG_2712.jpeg': 'Люси',
    'IMG_2713.webp': 'Эльза',
    'IMG_2714.webp': 'Гажил',
    'IMG_2715.webp': 'Венди',
    'IMG_2716.webp': 'Лаксус',
    'IMG_2717.webp': 'Мираджейн',
    'IMG_2718.png':  'Джувия'
  };

  window.getHeroClassByName = function (rawName) {
    const name = (rawName || '').toLowerCase().trim();
    for (const rule of HERO_RULES) {
      if (rule.match.some(keyword => name.includes(keyword))) {
        return CLASSES[rule.classKey];
      }
    }
    return CLASSES.default_mage;
  };

  function applyClassBadgesAndNames() {
    const nick = (typeof window.currentPlayer !== 'undefined' && window.currentPlayer && window.currentPlayer.username)
      ? window.currentPlayer.username
      : null;

    // 1. Никнейм Главного Героя в карточке лидера и создании персонажа
    if (nick) {
      const mainTitle = document.querySelector('#mainHeroFormationCard .card-title');
      if (mainTitle && !mainTitle.textContent.includes(nick)) {
        const lvl = window.currentPlayer.level || 1;
        mainTitle.textContent = `👑 ${nick} (${lvl} ур.)`;
      }
      const creatorTitle = document.querySelector('#heroCreatorModal h2');
      if (creatorTitle && !creatorTitle.textContent.includes(nick)) {
        creatorTitle.textContent = `⚔️ Герой: ${nick}`;
      }
    }

    // 2. Бейджи классов в Отряде и Призыве
    document.querySelectorAll('#heroesList .card-title, #summonResult .card-title').forEach(titleEl => {
      const card = titleEl.closest('.card');
      if (!card || card.dataset.classAdded) return;
      const heroName = titleEl.textContent.trim();
      if (!heroName) return;

      const cls = window.getHeroClassByName(heroName);
      const badge = document.createElement('div');
      badge.className = 'hero-class-badge';
      badge.style.cssText = `color:${cls.color};font-size:12px;font-weight:700;margin-top:2px;margin-bottom:6px;letter-spacing:0.2px;`;
      badge.textContent = `${cls.icon} ${cls.name}`;
      titleEl.insertAdjacentElement('afterend', badge);
      card.dataset.classAdded = '1';
    });

    // 3. Реальные имена персонажей и никнейм ГГ прямо над полоской HP в бою
    document.querySelectorAll('#bAllyFormation > div > div').forEach(unitCard => {
      const img = unitCard.querySelector('img');
      if (!img) return;
      const src = img.getAttribute('src') || '';
      const divs = unitCard.querySelectorAll('div');
      if (divs.length < 2) return;

      const circleDiv = divs[0];
      const nameDiv = divs[1];
      const isLeader = (circleDiv.textContent || '').includes('👑') || (circleDiv.textContent || '').includes('Лидер');

      let realName = BATTLE_IMG_NAMES[src] || '';
      if (isLeader && nick) realName = nick;

      if (realName && nameDiv.textContent !== realName) {
        nameDiv.textContent = realName;
        nameDiv.style.color = isLeader ? '#f5d76e' : '#ffffff';
        nameDiv.style.fontSize = '10px';
      }
    });
  }

  const observer = new MutationObserver(applyClassBadgesAndNames);
  observer.observe(document.body, { childList: true, subtree: true });
  setInterval(applyClassBadgesAndNames, 250);
})();
