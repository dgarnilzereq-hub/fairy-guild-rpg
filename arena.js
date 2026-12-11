(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function injectArenaTab() {
    const nav = document.querySelector('nav, .bottom-nav, #bottomNav') || document.querySelector('[data-tab]')?.parentElement;
    if (!nav || document.getElementById('tabArenaBtn')) return;

    const btn = document.createElement('button');
    btn.id = 'tabArenaBtn';
    btn.className = nav.querySelector('button')?.className || 'nav-btn';
    btn.innerHTML = '<div style="font-size:18px;">⚔️</div><div style="font-size:11px;">Арена</div>';
    btn.onclick = openArenaScreen;
    nav.appendChild(btn);

    const mainContainer = document.getElementById('screenGuild')?.parentElement || document.body;
    const screen = document.createElement('div');
    screen.id = 'screenArena';
    screen.style.cssText = 'display:none;padding-bottom:80px;';
    screen.innerHTML =
      '<h2 class="section-title">⚔️ PvP-Арена и Рейтинг</h2>' +
      '<div class="card" style="margin-bottom:12px;text-align:center;">' +
        '<div style="font-size:13px;color:#8b92b8;">Вызывайте отряды других магов на дуэль!</div>' +
        '<div style="font-size:12px;color:#f5d76e;margin-top:4px;">Награда за победу: 💰 +300 · 💎 +15 (тратится ⚡ 15)</div>' +
      '</div>' +
      '<div id="arenaList"><div class="loading">Загрузка бойцов...</div></div>';
    mainContainer.appendChild(screen);

    nav.querySelectorAll('button').forEach(b => {
      if (b.id !== 'tabArenaBtn') {
        b.addEventListener('click', () => {
          document.getElementById('screenArena').style.display = 'none';
          btn.classList.remove('active');
        });
      }
    });
  }

  function openArenaScreen() {
    document.querySelectorAll('[id^="screen"]').forEach(s => { s.style.display = 'none'; });
    document.querySelectorAll('nav button, .bottom-nav button, #bottomNav button').forEach(b => b.classList.remove('active'));
    const scr = document.getElementById('screenArena');
    const btn = document.getElementById('tabArenaBtn');
    if (scr) scr.style.display = 'block';
    if (btn) btn.classList.add('active');
    loadArenaPlayers();
  }

  async function loadArenaPlayers() {
    const el = document.getElementById('arenaList');
    if (!el) return;
    el.innerHTML = '<div class="loading">Поиск соперников...</div>';
    const { data: players, error } = await window.db
      .from('players')
      .select('id, username, level, guilds(name)')
      .order('level', { ascending: false })
      .limit(20);

    if (error || !players) {
      el.innerHTML = '<div class="empty">Не удалось загрузить рейтинг</div>';
      return;
    }

    el.innerHTML = players.map((p, idx) => {
      const isMe = window.currentUser && p.id === window.currentUser.id;
      const guildName = p.guilds && p.guilds.name ? '🏰 ' + esc(p.guilds.name) : 'Без гильдии';
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '#' + (idx + 1);
      return '<div class="card" style="margin-bottom:8px;">' +
        '<div class="card-row">' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title">' + medal + ' ' + esc(p.username) + (isMe ? ' (Вы)' : '') + '</div>' +
            '<div class="card-meta"><span>Ур. ' + p.level + '</span><span>' + guildName + '</span></div>' +
          '</div>' +
          (isMe
            ? '<span class="badge badge-rare">Ваш ранг</span>'
            : '<button class="btn-sm btn-gold" onclick="window.startPvpDuel(\'' + p.id + '\', \'' + esc(p.username) + '\')">⚔️ Вызов</button>') +
        '</div>' +
      '</div>';
    }).join('');
  }

  window.startPvpDuel = async function (enemyId, enemyName) {
    const me = window.currentPlayer;
    if (!me || me.energy < 15) return window.showToast('Нужно 15 энергии ⚡');

    const [myRes, enemyRes] = await Promise.all([
      window.db.from('heroes').select('*').eq('player_id', window.currentUser.id).eq('is_unlocked', true).order('power', { ascending: false }).limit(4),
      window.db.from('heroes').select('*').eq('player_id', enemyId).eq('is_unlocked', true).order('power', { ascending: false }).limit(4)
    ]);

    const myHeroes = myRes.data || [];
    const enemyHeroes = enemyRes.data || [];
    if (!myHeroes.length) return window.showToast('У вас нет магов для боя!');

    const myPower = myHeroes.reduce((s, h) => s + h.power, 0);
    const enemyPower = enemyHeroes.length ? enemyHeroes.reduce((s, h) => s + h.power, 0) : 120;

    let myHp = myPower * 4;
    let enemyHp = enemyPower * 4;
    const logs = ['⚔️ Дуэль: ' + esc(me.username) + ' (Мощь ' + myPower + ') VS ' + esc(enemyName) + ' (Мощь ' + enemyPower + ')'];

    while (myHp > 0 && enemyHp > 0) {
      const dmgToEnemy = Math.floor(myPower * (0.85 + Math.random() * 0.4));
      enemyHp -= dmgToEnemy;
      logs.push('🔥 Ваш отряд наносит <b>' + dmgToEnemy + '</b> урона!');
      if (enemyHp <= 0) break;

      const dmgToMe = Math.floor(enemyPower * (0.85 + Math.random() * 0.4));
      myHp -= dmgToMe;
      logs.push('💥 Отряд ' + esc(enemyName) + ' наносит <b>' + dmgToMe + '</b> урона!');
    }

    const won = myHp > 0;
    const newEnergy = Math.max(0, me.energy - 15);
    const newGold = won ? me.gold + 300 : me.gold;
    const newGems = won ? me.gems + 15 : me.gems;

    await window.db.from('players').update({ energy: newEnergy, gold: newGold, gems: newGems }).eq('id', window.currentUser.id);
    if (window.refreshPlayer) await window.refreshPlayer();

    alert(
      (won ? '🏆 ПОБЕДА НА АРЕНЕ!\nНаграда: +300 💰 и +15 💎' : '💀 ПОРАЖЕНИЕ НА АРЕНЕ\nУсильте магов в разделе «Отряд»!') +
      '\n\nХод боя:\n' + logs.slice(-6).join('\n').replace(/<[^>]*>/g, '')
    );
    loadArenaPlayers();
  };

  function init() {
    setInterval(injectArenaTab, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
