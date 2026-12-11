(function () {
  'use strict';

  function setupTopEventsBar() {
    const guildScreen = document.getElementById('screenGuild');
    if (!guildScreen || document.getElementById('topEventsNav')) return;

    const mainContainer = guildScreen.parentElement || document.body;

    // Создаём отдельный экран для Ивентов (Лавка, Рулетка, Достижения)
    let eventsScreen = document.getElementById('screenEvents');
    if (!eventsScreen) {
      eventsScreen = document.createElement('div');
      eventsScreen.id = 'screenEvents';
      eventsScreen.style.cssText = 'display:none;padding-bottom:80px;';
      eventsScreen.innerHTML = '<h2 class="section-title">🎉 Ивенты, Лавка и Награды</h2><div id="eventsContainer"></div>';
      mainContainer.appendChild(eventsScreen);
    }

    // Создаём отдельный экран для РБ и Башни
    let bossScreen = document.getElementById('screenBosses');
    if (!bossScreen) {
      bossScreen = document.createElement('div');
      bossScreen.id = 'screenBosses';
      bossScreen.style.cssText = 'display:none;padding-bottom:80px;';
      bossScreen.innerHTML = '<h2 class="section-title">🐉 Рейд-Боссы и Башня</h2><div id="bossesContainer"></div>';
      mainContainer.appendChild(bossScreen);
    }

    // Создаём отдельный экран для Гильдии (Казна + Список гильдий + Призыв)
    let myGuildScreen = document.getElementById('screenMyGuild');
    if (!myGuildScreen) {
      myGuildScreen = document.createElement('div');
      myGuildScreen.id = 'screenMyGuild';
      myGuildScreen.style.cssText = 'display:none;padding-bottom:80px;';
      myGuildScreen.innerHTML = '<h2 class="section-title">🏰 Зал Гильдии</h2><div id="myGuildContainer"></div>';
      mainContainer.appendChild(myGuildScreen);
    }

    // Верхняя панель быстрых кнопок (Ивенты, РБ, Арена)
    const topBar = document.createElement('div');
    topBar.id = 'topEventsNav';
    topBar.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px 12px;background:#0e1330;border-bottom:1px solid rgba(212,175,55,0.3);position:sticky;top:0;z-index:90;';

    const topItems = [
      { id: 'topBtnBoss', icon: '🐉', label: 'РБ', target: 'screenBosses' },
      { id: 'topBtnTower', icon: '🗼', label: 'Башня', target: 'screenBosses' },
      { id: 'topBtnArena', icon: '⚔️', label: 'Арена', target: 'screenArena' },
      { id: 'topBtnEvents', icon: '🎁', label: 'Ивенты', target: 'screenEvents' }
    ];

    topItems.forEach(item => {
      const b = document.createElement('button');
      b.id = item.id;
      b.style.cssText = 'background:linear-gradient(180deg,#1e2759,#141a3d);border:1px solid rgba(212,175,55,0.45);border-radius:10px;padding:6px 4px;color:#f5d76e;font-weight:800;font-size:11px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;';
      b.innerHTML = '<span style="font-size:16px;">' + item.icon + '</span><span>' + item.label + '</span>';
      b.onclick = () => switchScreen(item.target);
      topBar.appendChild(b);
    });

    mainContainer.insertBefore(topBar, mainContainer.firstChild);
  }

  function switchScreen(screenId) {
    document.querySelectorAll('[id^="screen"]').forEach(s => { s.style.display = 'none'; });
    const target = document.getElementById(screenId);
    if (target) target.style.display = 'block';
    if (screenId === 'screenArena' && typeof window.loadArenaPlayers === 'function') {
      window.loadArenaPlayers();
    }
  }

  function distributeBlocks() {
    const eventsBox = document.getElementById('eventsContainer');
    const bossesBox = document.getElementById('bossesContainer');
    const guildBox = document.getElementById('myGuildContainer');

    // Переносим РБ и Башню в раздел РБ
    if (bossesBox) {
      ['worldBossBlock', 'towerTrialBlock'].forEach(id => {
        const el = document.getElementById(id);
        if (el && el.parentElement !== bossesBox) bossesBox.appendChild(el);
      });
    }

    // Переносим Лавку, Рулетку и Достижения в Ивенты
    if (eventsBox) {
      ['dailyAndShopBlock', 'guildRouletteBlock', 'achievementsBlock'].forEach(id => {
        const el = document.getElementById(id);
        if (el && el.parentElement !== eventsBox) eventsBox.appendChild(el);
      });
    }

    // Переносим Казну и список гильдий во вкладку Гильдия
    if (guildBox) {
      const treasury = document.getElementById('guildTreasuryBlock');
      if (treasury && treasury.parentElement !== guildBox) guildBox.appendChild(treasury);
      const guildsList = document.getElementById('guildsList');
      if (guildsList && guildsList.parentElement && guildsList.parentElement.id === 'screenGuild') {
        guildBox.appendChild(guildsList);
      }
    }
  }

  function reorganizeBottomNav() {
    const arenaBtn = document.getElementById('tabArenaBtn');
    if (arenaBtn) arenaBtn.style.display = 'none'; // Арена перенесена наверх

    const nav = document.querySelector('nav, .bottom-nav, #bottomNav');
    if (!nav || nav.dataset.reorganized === '1') return;

    const buttons = Array.from(nav.querySelectorAll('button')).filter(b => b.id !== 'tabArenaBtn');
    if (buttons.length < 4) return;

    // 1. Персонаж (Отряд)
    buttons[0].innerHTML = '<div style="font-size:18px;">🧙</div><div style="font-size:11px;">Персонаж</div>';
    buttons[0].onclick = () => switchScreen('screenHeroes');

    // 2. Строй (Задания и Призыв)
    buttons[1].innerHTML = '<div style="font-size:18px;">📜</div><div style="font-size:11px;">Строй</div>';
    buttons[1].onclick = () => switchScreen('screenGuild');

    // 3. Гильдия (Зал гильдии и Казна)
    buttons[2].innerHTML = '<div style="font-size:18px;">🏰</div><div style="font-size:11px;">Гильдия</div>';
    buttons[2].onclick = () => switchScreen('screenMyGuild');

    // 4. Чат остаётся четвёртым
    buttons[3].innerHTML = '<div style="font-size:18px;">💬</div><div style="font-size:11px;">Чат</div>';

    // Переносим кнопку Призыва магов внутрь экрана «Персонаж» для удобства
    const summonScr = document.getElementById('screenSummon');
    const heroesScr = document.getElementById('screenHeroes');
    if (summonScr && heroesScr && !document.getElementById('movedSummonWrap')) {
      const wrap = document.createElement('div');
      wrap.id = 'movedSummonWrap';
      wrap.style.marginTop = '16px';
      while (summonScr.firstChild) wrap.appendChild(summonScr.firstChild);
      heroesScr.appendChild(wrap);
    }

    nav.dataset.reorganized = '1';
  }

  setInterval(() => {
    const authScr = document.getElementById('authScreen');
    if (authScr && authScr.style.display !== 'none') return;
    setupTopEventsBar();
    distributeBlocks();
    reorganizeBottomNav();
  }, 800);
})();
