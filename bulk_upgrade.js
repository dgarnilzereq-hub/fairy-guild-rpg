(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  let mult = 1;

  function injectMultiplierBar() {
    const heroesScreen = document.getElementById('screenHeroes') || document.getElementById('heroesList')?.parentElement;
    if (!heroesScreen) return;

    if (!document.getElementById('upgradeMultBar')) {
      const bar = document.createElement('div');
      bar.id = 'upgradeMultBar';
      bar.style.cssText = 'display:flex;gap:6px;margin-bottom:12px;background:#141a3d;padding:6px;border-radius:10px;border:1px solid rgba(212,175,55,0.3);';
      [1, 3, 5, 10].forEach(m => {
        const b = document.createElement('button');
        b.dataset.mult = String(m);
        b.textContent = 'x' + m;
        b.style.cssText = 'flex:1;padding:8px 0;border-radius:7px;border:none;font-weight:800;font-size:13px;cursor:pointer;transition:0.2s;';
        b.onclick = () => {
          mult = m;
          updateBarStyles();
          patchHeroButtons();
        };
        bar.appendChild(b);
      });
      const list = document.getElementById('heroesList');
      if (list) heroesScreen.insertBefore(bar, list);
      else heroesScreen.insertBefore(bar, heroesScreen.firstChild);
      updateBarStyles();
    }

    patchHeroButtons();
  }

  function updateBarStyles() {
    const bar = document.getElementById('upgradeMultBar');
    if (!bar) return;
    bar.querySelectorAll('button').forEach(b => {
      const active = Number(b.dataset.mult) === mult;
      b.style.background = active ? 'linear-gradient(135deg,#d4af37,#f5d76e)' : '#1a2148';
      b.style.color = active ? '#0a0e27' : '#8b92b8';
    });
  }

  function patchHeroButtons() {
    const list = document.getElementById('heroesList');
    if (!list) return;
    const gold = window.currentPlayer ? window.currentPlayer.gold : 0;
    const cost = 200 * mult;

    list.querySelectorAll('button').forEach(btn => {
      const oc = btn.getAttribute('onclick') || '';
      const m = oc.match(/upgradeHero\((\d+)\)/);
      if (!m) return;
      const heroId = Number(m[1]);
      btn.innerHTML = 'Улучшить x' + mult + '<br><small>' + cost + ' 💰</small>';
      btn.disabled = gold < cost;
      btn.onclick = function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.bulkUpgradeHero(heroId, mult);
      };
    });
  }

  window.bulkUpgradeHero = async function (heroId, times) {
    const p = window.currentPlayer;
    const cost = 200 * times;
    if (!p || p.gold < cost) return window.showToast('Нужно ' + cost + ' золота 💰');

    const { data: hero } = await window.db.from('heroes').select('*').eq('id', heroId).single();
    if (!hero || hero.player_id !== window.currentUser.id) return window.showToast('Маг не найден');

    const newLevel = hero.level + times;
    const gainPerLevel = 20 + (hero.stars || 1) * 5;
    const newPower = hero.power + gainPerLevel * times;

    const { error: hErr } = await window.db.from('heroes').update({
      level: newLevel,
      power: newPower
    }).eq('id', heroId);
    if (hErr) return window.showToast('Ошибка улучшения');

    await window.db.from('players').update({
      gold: p.gold - cost
    }).eq('id', window.currentUser.id);

    window.showToast('✨ ' + hero.name + ' +' + times + ' ур. (Мощь: ' + newPower + ')!');
    if (window.refreshPlayer) await window.refreshPlayer();

    const tabHeroes = Array.from(document.querySelectorAll('button, div')).find(el => el.textContent && el.textContent.trim().includes('Отряд'));
    if (tabHeroes) tabHeroes.click();
  };

  setInterval(injectMultiplierBar, 800);
})();
