(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const SPIN_COST = 1000;
  const PRIZES = [
    { id: 'gems', label: '💎 +35 Кристаллов', color: '#00c6ff' },
    { id: 'power', label: '⚔️ +120 Мощи магу', color: '#ff4b2b' },
    { id: 'energy', label: '⚡ Полная энергия', color: '#2ecc71' },
    { id: 'star', label: '⭐ +1 Звезда магу', color: '#f5d76e' },
    { id: 'jackpot', label: '💰 ДЖЕКПОТ +3500 💰', color: '#8e2de2' }
  ];

  let spinning = false;

  function injectRoulette() {
    const guildScreen = document.getElementById('screenGuild');
    if (!guildScreen || document.getElementById('guildRouletteBlock')) return;

    const block = document.createElement('div');
    block.id = 'guildRouletteBlock';
    block.style.cssText = 'margin-top:16px;';
    block.innerHTML =
      '<h2 class="section-title">🎰 Колесо Фортуны Гильдии</h2>' +
      '<div class="card" style="border:2px solid #f5d76e;background:linear-gradient(180deg,#241542,#141a3d);text-align:center;">' +
        '<div style="font-size:12px;color:#8b92b8;margin-bottom:8px;">Испытайте удачу и выиграйте кристаллы, звёзды или джекпот!</div>' +
        '<div id="rouletteDisplay" style="padding:14px 10px;margin-bottom:10px;border-radius:10px;background:#0a0e27;border:1.5px solid #d4af37;font-size:16px;font-weight:900;color:#f5d76e;min-height:52px;display:flex;align-items:center;justify-content:center;">' +
          '🎁 Нажмите «Крутить»' +
        '</div>' +
        '<button id="spinRouletteBtn" class="btn btn-gold" style="width:100%;padding:11px;font-weight:800;" onclick="window.spinGuildRoulette()">🎰 Крутить барабан (' + SPIN_COST + ' 💰)</button>' +
      '</div>';

    const shopBlock = document.getElementById('dailyAndShopBlock');
    if (shopBlock && shopBlock.nextSibling) {
      guildScreen.insertBefore(block, shopBlock.nextSibling);
    } else {
      guildScreen.appendChild(block);
    }
  }

  window.spinGuildRoulette = async function () {
    if (spinning) return;
    const p = window.currentPlayer;
    if (!p || !window.currentUser) return;
    if (p.gold < SPIN_COST) return window.showToast('Нужно ' + SPIN_COST + ' золота 💰');

    spinning = true;
    const btn = document.getElementById('spinRouletteBtn');
    const disp = document.getElementById('rouletteDisplay');
    if (btn) btn.disabled = true;

    await window.db.from('players').update({
      gold: p.gold - SPIN_COST
    }).eq('id', window.currentUser.id);
    if (window.refreshPlayer) await window.refreshPlayer();

    const winPrize = PRIZES[Math.floor(Math.random() * PRIZES.length)];

    for (let i = 0; i < 14; i++) {
      const temp = PRIZES[i % PRIZES.length];
      if (disp) {
        disp.style.color = temp.color;
        disp.textContent = temp.label;
      }
      await new Promise(r => setTimeout(r, 70 + i * 15));
    }

    if (disp) {
      disp.style.color = winPrize.color;
      disp.textContent = '🎉 ' + winPrize.label;
    }

    const fresh = window.currentPlayer || p;
    if (winPrize.id === 'gems') {
      await window.db.from('players').update({ gems: fresh.gems + 35 }).eq('id', window.currentUser.id);
    } else if (winPrize.id === 'jackpot') {
      await window.db.from('players').update({ gold: fresh.gold + 3500 }).eq('id', window.currentUser.id);
    } else if (winPrize.id === 'energy') {
      await window.db.from('players').update({ energy: fresh.max_energy || 100 }).eq('id', window.currentUser.id);
    } else if (winPrize.id === 'power' || winPrize.id === 'star') {
      const { data: heroes } = await window.db.from('heroes')
        .select('*')
        .eq('player_id', window.currentUser.id)
        .eq('is_unlocked', true)
        .order('power', { ascending: false });

      if (heroes && heroes.length) {
        if (winPrize.id === 'power') {
          const top = heroes[0];
          await window.db.from('heroes').update({ power: top.power + 120 }).eq('id', top.id);
        } else {
          const target = heroes[Math.floor(Math.random() * heroes.length)];
          const nextStars = Math.min(5, (target.stars || 1) + 1);
          await window.db.from('heroes').update({ stars: nextStars, power: target.power + 100 }).eq('id', target.id);
        }
      } else {
        await window.db.from('players').update({ gems: fresh.gems + 35 }).eq('id', window.currentUser.id);
      }
    }

    window.showToast('🎰 Выигрыш: ' + winPrize.label + '!');
    if (window.refreshPlayer) await window.refreshPlayer();
    if (btn) btn.disabled = false;
    spinning = false;
  };

  setInterval(injectRoulette, 1500);
})();
