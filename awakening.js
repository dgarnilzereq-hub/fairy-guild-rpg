(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const REQ_LEVEL = 50;
  const GOLD_COST = 2000;

  function patchAwakeningButtons() {
    const list = document.getElementById('heroesList');
    if (!list) return;

    list.querySelectorAll('.card').forEach(card => {
      const meta = card.querySelector('.card-meta');
      const row = card.querySelector('.card-row');
      if (!meta || !row) return;

      const lvlMatch = meta.textContent.match(/Ур\.\s*(\d+)/);
      const level = lvlMatch ? Number(lvlMatch[1]) : 1;

      const upgBtn = row.querySelector('button');
      const oc = upgBtn ? (upgBtn.getAttribute('onclick') || '') : '';
      const idMatch = oc.match(/upgradeHero\((\d+)\)/);
      if (!idMatch) return;
      const heroId = Number(idMatch[1]);

      const starsEl = card.querySelector('.stars');
      const isAwakened = (starsEl && (starsEl.textContent.match(/★/g) || []).length >= 2) || card.dataset.awakened === '1';
      if (isAwakened && !card.dataset.sClassStyled) {
        card.style.boxShadow = '0 0 14px rgba(245, 215, 110, 0.35)';
        card.style.borderColor = '#f5d76e';
        const title = card.querySelector('.card-title');
        if (title && !title.innerHTML.includes('S-КЛАСС')) {
          title.innerHTML += ' <span style="font-size:10px;background:linear-gradient(135deg,#f5d76e,#d4af37);color:#0a0e27;padding:2px 6px;border-radius:6px;font-weight:900;vertical-align:middle;">S-КЛАСС</span>';
        }
        card.dataset.sClassStyled = '1';
      }

      if (level >= REQ_LEVEL && !card.querySelector('.awaken-btn')) {
        const btnWrap = document.createElement('div');
        btnWrap.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid rgba(212,175,55,0.2);';
        btnWrap.innerHTML =
          '<button class="btn awaken-btn" style="width:100%;padding:8px;font-size:12px;font-weight:800;background:linear-gradient(135deg,#ff416c,#f5af19);color:#fff;border:none;border-radius:8px;cursor:pointer;" onclick="window.awakenHero(' + heroId + ')">' +
            '🔥 Пробудить в S-Класс (+1★ и +35% мощи · ' + GOLD_COST + ' 💰)' +
          '</button>';
        card.appendChild(btnWrap);
      }
    });
  }

  window.awakenHero = async function (heroId) {
    const p = window.currentPlayer;
    if (!p || p.gold < GOLD_COST) return window.showToast('Нужно ' + GOLD_COST + ' золота 💰');

    const { data: hero } = await window.db.from('heroes').select('*').eq('id', heroId).single();
    if (!hero || hero.player_id !== window.currentUser.id) return window.showToast('Маг не найден');
    if (hero.level < REQ_LEVEL) return window.showToast('Нужен ' + REQ_LEVEL + ' уровень мага!');

    const newStars = Math.min(5, (hero.stars || 1) + 1);
    const newPower = Math.floor(hero.power * 1.35) + 150;

    const { error: hErr } = await window.db.from('heroes').update({
      level: 1,
      stars: newStars,
      power: newPower,
      rarity: hero.rarity === 'common' ? 'rare' : (hero.rarity === 'rare' ? 'epic' : 'legendary')
    }).eq('id', heroId);

    if (hErr) return window.showToast('Ошибка пробуждения');

    await window.db.from('players').update({
      gold: p.gold - GOLD_COST
    }).eq('id', window.currentUser.id);

    window.showToast('🔥 ' + hero.name + ' прошёл экзамен S-класса! Мощь: ' + newPower + '!');
    if (window.refreshPlayer) await window.refreshPlayer();

    const tabHeroes = Array.from(document.querySelectorAll('button, div')).find(el => el.textContent && el.textContent.trim().includes('Отряд'));
    if (tabHeroes) tabHeroes.click();
  };

  setInterval(patchAwakeningButtons, 900);
})();
