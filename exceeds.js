(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const EXCEEDS = [
    { id: 'happy', name: '🐱 Хэппи', role: 'Спутник Огненного Дракона', bonusPerLvl: 40, unlockCost: 0, currency: 'gold', upgBase: 500, desc: 'Даёт +40 мощи всем магам в строю за каждый уровень' },
    { id: 'carla', name: '🤍 Шарли', role: 'Мастер Предвидения', bonusPerLvl: 55, unlockCost: 1500, currency: 'gold', upgBase: 800, desc: 'Даёт +55 мощи всем магам в строю за каждый уровень' },
    { id: 'lily', name: '🐆 Пантерлили', role: 'Командир Стражи', bonusPerLvl: 80, unlockCost: 60, currency: 'gems', upgBase: 1200, desc: 'Даёт +80 мощи всем магам в строю за каждый уровень' }
  ];

  function getStateKey() {
    return 'ft_exceeds_state_' + (window.currentUser ? window.currentUser.id : 'guest');
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(getStateKey());
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { active: 'happy', levels: { happy: 1, carla: 0, lily: 0 } };
  }

  function saveState(st) {
    localStorage.setItem(getStateKey(), JSON.stringify(st));
  }

  function renderExceedsPanel() {
    const formScreen = document.getElementById('screenFormation');
    if (!formScreen || !window.currentUser) return;

    let box = document.getElementById('exceedsCompanionBlock');
    if (!box) {
      box = document.createElement('div');
      box.id = 'exceedsCompanionBlock';
      box.style.cssText = 'margin-top:14px;';
      formScreen.appendChild(box);
    }

    const st = loadState();
    const activePet = EXCEEDS.find(x => x.id === st.active) || EXCEEDS[0];
    const activeLvl = st.levels[activePet.id] || 1;
    const totalBonus = activePet.bonusPerLvl * activeLvl;

    const cardsHtml = EXCEEDS.map(pet => {
      const lvl = st.levels[pet.id] || 0;
      const unlocked = lvl > 0;
      const isSelected = st.active === pet.id;
      const upgCost = pet.upgBase * Math.max(1, lvl);

      let btnHtml = '';
      if (!unlocked) {
        const icon = pet.currency === 'gems' ? '💎' : '💰';
        btnHtml = '<button class="btn-sm btn-gold" onclick="window.unlockExceed(\'' + pet.id + '\')">Открыть (' + pet.unlockCost + ' ' + icon + ')</button>';
      } else {
        btnHtml =
          '<div style="display:flex;gap:5px;">' +
            '<button class="btn-sm ' + (isSelected ? 'btn-gold' : 'btn-blue') + '" onclick="window.selectExceed(\'' + pet.id + '\')">' + (isSelected ? 'В строю ✓' : 'Выбрать') + '</button>' +
            '<button class="btn-sm btn-gold" onclick="window.upgradeExceed(\'' + pet.id + '\')">+1 ур. (' + upgCost + ' 💰)</button>' +
          '</div>';
      }

      return '<div style="padding:8px 10px;margin-bottom:6px;border-radius:10px;background:' + (isSelected ? 'rgba(126,206,253,0.14)' : 'rgba(10,14,39,0.65)') + ';border:1px solid ' + (isSelected ? '#7ecefd' : 'rgba(255,255,255,0.08)') + ';">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
          '<div style="min-width:0;flex:1;">' +
            '<div style="font-size:13px;font-weight:800;">' + pet.name + (unlocked ? ' <span style="color:#f5d76e;">(Ур. ' + lvl + ')</span>' : ' <span style="color:#8b92b8;">(Закрыт)</span>') + '</div>' +
            '<div style="font-size:11px;color:#8b92b8;">' + pet.desc + '</div>' +
          '</div>' +
          '<div style="flex-shrink:0;">' + btnHtml + '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    box.innerHTML =
      '<h2 class="section-title">🐱 Питомец-Иксид Отряда</h2>' +
      '<div class="card" style="border:1.5px solid #7ecefd;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<span style="font-size:12px;color:#8b92b8;">Активен: <b style="color:#fff;">' + activePet.name + '</b></span>' +
          '<span class="badge badge-rare">Бонус строя: +' + totalBonus + ' ⚔️</span>' +
        '</div>' +
        cardsHtml +
      '</div>';
  }

  window.selectExceed = function (petId) {
    const st = loadState();
    if (!st.levels[petId]) return;
    st.active = petId;
    saveState(st);
    window.showToast('🐱 Спутник отряда изменён!');
    renderExceedsPanel();
  };

  window.unlockExceed = async function (petId) {
    const p = window.currentPlayer;
    const pet = EXCEEDS.find(x => x.id === petId);
    if (!p || !pet || !window.currentUser) return;

    if (pet.currency === 'gems') {
      if (p.gems < pet.unlockCost) return window.showToast('Нужно ' + pet.unlockCost + ' кристаллов 💎');
      await window.db.from('players').update({ gems: p.gems - pet.unlockCost }).eq('id', window.currentUser.id);
    } else {
      if (p.gold < pet.unlockCost) return window.showToast('Нужно ' + pet.unlockCost + ' золота 💰');
      await window.db.from('players').update({ gold: p.gold - pet.unlockCost }).eq('id', window.currentUser.id);
    }

    const st = loadState();
    st.levels[petId] = 1;
    st.active = petId;
    saveState(st);

    await applyExceedBonusToSquad(pet.bonusPerLvl);
    window.showToast('🎉 ' + pet.name + ' присоединился к отряду!');
    if (window.refreshPlayer) await window.refreshPlayer();
    renderExceedsPanel();
  };

  window.upgradeExceed = async function (petId) {
    const p = window.currentPlayer;
    const pet = EXCEEDS.find(x => x.id === petId);
    if (!p || !pet || !window.currentUser) return;

    const st = loadState();
    const curLvl = st.levels[petId] || 1;
    const cost = pet.upgBase * curLvl;
    if (p.gold < cost) return window.showToast('Нужно ' + cost + ' золота 💰');

    await window.db.from('players').update({ gold: p.gold - cost }).eq('id', window.currentUser.id);

    st.levels[petId] = curLvl + 1;
    st.active = petId;
    saveState(st);

    await applyExceedBonusToSquad(pet.bonusPerLvl);
    window.showToast('✨ ' + pet.name + ' повышен до ' + (curLvl + 1) + ' ур.! (+' + pet.bonusPerLvl + ' мощи магам)');
    if (window.refreshPlayer) await window.refreshPlayer();
    renderExceedsPanel();
  };

  async function applyExceedBonusToSquad(bonus) {
    const { data: heroes } = await window.db.from('heroes')
      .select('*')
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true)
      .limit(5);

    if (!heroes || !heroes.length) return;
    for (const h of heroes) {
      await window.db.from('heroes').update({ power: h.power + bonus }).eq('id', h.id);
    }
  }

  setInterval(() => {
    const formScreen = document.getElementById('screenFormation');
    if (formScreen && formScreen.style.display !== 'none') {
      renderExceedsPanel();
    }
  }, 1000);
})();
