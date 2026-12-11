(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  function injectShop() {
    const guildScreen = document.getElementById('screenGuild');
    if (!guildScreen || document.getElementById('dailyAndShopBlock')) return;

    const block = document.createElement('div');
    block.id = 'dailyAndShopBlock';
    block.style.cssText = 'margin-top:16px;';
    block.innerHTML =
      '<h2 class="section-title">🎁 Ежедневный сундук и Лавка</h2>' +
      '<div class="card" style="margin-bottom:10px;border:1px solid #d4af37;">' +
        '<div class="card-row">' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title">🎁 Награда за вход в гильдию</div>' +
            '<div class="card-desc">Бесплатно раз в день: 💎 +50 · 💰 +500</div>' +
          '</div>' +
          '<button id="claimDailyBtn" class="btn-sm btn-gold" onclick="window.claimDailyReward()">Забрать</button>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-bottom:8px;">' +
        '<div class="card-row">' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title">⚔️ Клинок Алого Дракона</div>' +
            '<div class="card-desc">Усиливает лучшего мага (+25 мощи)</div>' +
          '</div>' +
          '<button class="btn-sm btn-blue" onclick="window.buyShopItem(\'sword\')">400 💰</button>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-bottom:8px;">' +
        '<div class="card-row">' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title">🔮 Древний Гримуар</div>' +
            '<div class="card-desc">Мощное усиление лучшего мага (+65 мощи)</div>' +
          '</div>' +
          '<button class="btn-sm btn-blue" onclick="window.buyShopItem(\'book\')">900 💰</button>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-bottom:8px;">' +
        '<div class="card-row">' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title">💎 Обмен на кристаллы</div>' +
            '<div class="card-desc">Получить +25 кристаллов для призыва</div>' +
          '</div>' +
          '<button class="btn-sm btn-gold" onclick="window.buyShopItem(\'gems\')">1000 💰</button>' +
        '</div>' +
      '</div>';

    guildScreen.appendChild(block);
    updateDailyBtn();
  }

  function updateDailyBtn() {
    const btn = document.getElementById('claimDailyBtn');
    if (!btn || !window.currentUser) return;
    const key = 'ft_daily_' + window.currentUser.id;
    const last = Number(localStorage.getItem(key) || 0);
    const ready = Date.now() - last >= 24 * 60 * 60 * 1000;
    btn.disabled = !ready;
    btn.textContent = ready ? 'Забрать' : 'Получено ✓';
  }

  window.claimDailyReward = async function () {
    const p = window.currentPlayer;
    if (!p || !window.currentUser) return;
    const key = 'ft_daily_' + window.currentUser.id;
    const last = Number(localStorage.getItem(key) || 0);
    if (Date.now() - last < 24 * 60 * 60 * 1000) return window.showToast('Приходите завтра!');

    const { error } = await window.db.from('players').update({
      gems: p.gems + 50,
      gold: p.gold + 500
    }).eq('id', window.currentUser.id);

    if (error) return window.showToast('Ошибка получения награды');
    localStorage.setItem(key, String(Date.now()));
    window.showToast('🎁 Получено +50 💎 и +500 💰!');
    updateDailyBtn();
    if (window.refreshPlayer) await window.refreshPlayer();
  };

  window.buyShopItem = async function (type) {
    const p = window.currentPlayer;
    if (!p || !window.currentUser) return;
    const prices = { sword: 400, book: 900, gems: 1000 };
    const cost = prices[type];
    if (p.gold < cost) return window.showToast('Недостаточно золота 💰');

    if (type === 'gems') {
      const { error } = await window.db.from('players').update({
        gold: p.gold - cost,
        gems: p.gems + 25
      }).eq('id', window.currentUser.id);
      if (error) return window.showToast('Ошибка покупки');
      window.showToast('💎 Куплено +25 кристаллов!');
      if (window.refreshPlayer) await window.refreshPlayer();
      return;
    }

    const { data: heroes } = await window.db.from('heroes')
      .select('*')
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true)
      .order('power', { ascending: false })
      .limit(1);

    if (!heroes || !heroes.length) return window.showToast('Сначала призовите мага!');
    const topHero = heroes[0];
    const bonus = type === 'sword' ? 25 : 65;

    const { error: hErr } = await window.db.from('heroes').update({
      power: topHero.power + bonus
    }).eq('id', topHero.id);
    if (hErr) return window.showToast('Ошибка усиления');

    await window.db.from('players').update({ gold: p.gold - cost }).eq('id', window.currentUser.id);
    window.showToast('✨ ' + topHero.name + ' получил +' + bonus + ' мощи!');
    if (window.refreshPlayer) await window.refreshPlayer();
  };

  setInterval(injectShop, 1500);
})();
