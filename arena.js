(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const ARENA_BOTS = [
    { id: 'bot_gray', username: '❄️ Грей (Маг льда)', level: 5, guild: 'Fairy Tail', power: 260, emoji: '❄️' },
    { id: 'bot_erza', username: '🗡️ Эрза (Титания)', level: 8, guild: 'Fairy Tail', power: 480, emoji: '🗡️' },
    { id: 'bot_laxus', username: '⚡ Лаксус (Громовержец)', level: 12, guild: 'Громовержцы', power: 820, emoji: '⚡' },
    { id: 'bot_gildarts', username: '💥 Гилдартс (Маг S-класса)', level: 18, guild: 'Fairy Tail', power: 1400, emoji: '💥' }
  ];

  function injectArenaTab() {
    if (document.getElementById('tabArenaBtn')) return;
    const chatBtn = Array.from(document.querySelectorAll('button, div')).find(el => el.textContent && el.textContent.trim().includes('Чат') && el.parentElement && el.parentElement.children.length >= 4);
    const nav = chatBtn ? chatBtn.parentElement : null;
    if (!nav) return;

    const btn = chatBtn.cloneNode(true);
    btn.id = 'tabArenaBtn';
    btn.classList.remove('active');
    btn.innerHTML = btn.innerHTML.replace('💬', '⚔️').replace('Чат', 'Арена');
    if (!btn.innerHTML.includes('Арена')) btn.innerHTML = '<div style="font-size:18px;">⚔️</div><div style="font-size:11px;">Арена</div>';
    btn.onclick = openArenaScreen;
    nav.appendChild(btn);

    const guildScr = document.getElementById('screenGuild');
    const mainContainer = guildScr ? guildScr.parentElement : document.body;
    const screen = document.createElement('div');
    screen.id = 'screenArena';
    screen.style.cssText = 'display:none;padding-bottom:80px;';
    screen.innerHTML =
      '<h2 class="section-title">⚔️ PvP-Арена и Рейтинг</h2>' +
      '<div class="card" style="margin-bottom:12px;text-align:center;">' +
        '<div style="font-size:13px;color:#8b92b8;">Вызывайте магов и отряды других игроков на дуэль!</div>' +
        '<div style="font-size:12px;color:#f5d76e;margin-top:4px;">Награда за победу: 💰 +300 · 💎 +15 (тратится ⚡ 15)</div>' +
      '</div>' +
      '<div id="arenaList"><div class="loading">Загрузка бойцов...</div></div>';
    mainContainer.appendChild(screen);

    Array.from(nav.children).forEach(b => {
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

    const { data: players } = await window.db
      .from('players')
      .select('id, username, level, guilds(name)')
      .order('level', { ascending: false })
      .limit(20);

    const realList = (players || []).map(p => ({
      id: p.id,
      username: p.username,
      level: p.level,
      guild: p.guilds && p.guilds.name ? p.guilds.name : 'Без гильдии',
      isBot: false,
      botPower: 0
    }));

    const botList = ARENA_BOTS.map(b => ({
      id: b.id,
      username: b.username,
      level: b.level,
      guild: b.guild,
      isBot: true,
      botPower: b.power
    }));

    const combined = [...realList, ...botList].sort((a, b) => b.level - a.level);

    el.innerHTML = combined.map((p, idx) => {
      const isMe = window.currentUser && p.id === window.currentUser.id;
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '#' + (idx + 1);
      return '<div class="card" style="margin-bottom:8px;">' +
        '<div class="card-row">' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title">' + medal + ' ' + esc(p.username) + (isMe ? ' (Вы)' : '') + '</div>' +
            '<div class="card-meta"><span>Ур. ' + p.level + '</span><span>🏰 ' + esc(p.guild) + '</span></div>' +
          '</div>' +
          (isMe
            ? '<span class="badge badge-rare">Ваш ранг</span>'
            : '<button class="btn-sm btn-gold" onclick="window.startPvpDuel(\'' + p.id + '\', \'' + esc(p.username) + '\', ' + p.botPower + ')">⚔️ Вызов</button>') +
        '</div>' +
      '</div>';
    }).join('');
  }

  window.startPvpDuel = async function (enemyId, enemyName, botPower) {
    const me = window.currentPlayer;
    if (!me || me.energy < 15) return window.showToast('Нужно 15 энергии ⚡');

    const myRes = await window.db.from('heroes').select('*').eq('player_id', window.currentUser.id).eq('is_unlocked', true).order('power', { ascending: false }).limit(4);
    const myHeroes = myRes.data || [];
    if (!myHeroes.length) return window.showToast('У вас нет магов для боя!');

    let enemyPower = botPower || 0;
    if (!enemyPower) {
      const enemyRes = await window.db.from('heroes').select('*').eq('player_id', enemyId).eq('is_unlocked', true).order('power', { ascending: false }).limit(4);
      const enemyHeroes = enemyRes.data || [];
      enemyPower = enemyHeroes.length ? enemyHeroes.reduce((s, h) => s + h.power, 0) : 150;
    }

    const myPower = myHeroes.reduce((s, h) => s + h.power, 0);
    let myHp = myPower * 4;
    let enemyHp = enemyPower * 4;
    const maxMyHp = myHp;
    const maxEnemyHp = enemyHp;

    let modal = document.getElementById('pvpModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pvpModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:350;background:rgba(5,8,20,0.96);display:flex;flex-direction:column;padding:16px;color:#e8e8f0;font-family:-apple-system,sans-serif;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML =
      '<div style="font-size:18px;font-weight:800;color:#f5d76e;margin-bottom:12px;">⚔️ Дуэль на Арене</div>' +
      '<div class="card" style="margin-bottom:8px;">' +
        '<div style="font-weight:700;">🛡️ ' + esc(me.username) + ' (Мощь: ' + myPower + ')</div>' +
        '<div style="height:8px;background:#0a0e27;border-radius:4px;overflow:hidden;margin:6px 0;"><div id="pvpMyHpBar" style="height:100%;width:100%;background:#2ecc71;transition:width 0.3s;"></div></div>' +
        '<div id="pvpMyHpTxt" style="font-size:12px;color:#8b92b8;">HP ' + myHp + ' / ' + maxMyHp + '</div>' +
      '</div>' +
      '<div class="card" style="margin-bottom:10px;border:1px solid #c72e42;">' +
        '<div style="font-weight:700;">🔥 ' + esc(enemyName) + ' (Мощь: ' + enemyPower + ')</div>' +
        '<div style="height:8px;background:#0a0e27;border-radius:4px;overflow:hidden;margin:6px 0;"><div id="pvpEnHpBar" style="height:100%;width:100%;background:#c72e42;transition:width 0.3s;"></div></div>' +
        '<div id="pvpEnHpTxt" style="font-size:12px;color:#8b92b8;">HP ' + enemyHp + ' / ' + maxEnemyHp + '</div>' +
      '</div>' +
      '<div id="pvpLog" style="flex:1;background:#141a3d;border-radius:10px;padding:10px;overflow-y:auto;font-size:13px;line-height:1.5;margin-bottom:10px;"></div>' +
      '<button id="pvpCloseBtn" class="btn btn-gold" style="display:none;width:100%;padding:12px;font-weight:800;">Закрыть</button>';

    const logEl = document.getElementById('pvpLog');
    const addLog = txt => {
      const d = document.createElement('div');
      d.style.marginBottom = '4px';
      d.innerHTML = txt;
      logEl.appendChild(d);
      logEl.scrollTop = logEl.scrollHeight;
    };

    addLog('⚔️ Начало поединка!');
    await sleep(500);

    while (myHp > 0 && enemyHp > 0) {
      const dmgToEnemy = Math.floor(myPower * (0.85 + Math.random() * 0.4));
      enemyHp = Math.max(0, enemyHp - dmgToEnemy);
      document.getElementById('pvpEnHpBar').style.width = ((enemyHp / maxEnemyHp) * 100) + '%';
      document.getElementById('pvpEnHpTxt').textContent = 'HP ' + enemyHp + ' / ' + maxEnemyHp;
      addLog('🔥 Ваш отряд атакует: <b style="color:#f5d76e;">-' + dmgToEnemy + ' HP</b>');
      await sleep(550);
      if (enemyHp <= 0) break;

      const dmgToMe = Math.floor(enemyPower * (0.85 + Math.random() * 0.4));
      myHp = Math.max(0, myHp - dmgToMe);
      document.getElementById('pvpMyHpBar').style.width = ((myHp / maxMyHp) * 100) + '%';
      document.getElementById('pvpMyHpTxt').textContent = 'HP ' + myHp + ' / ' + maxMyHp;
      addLog('💥 ' + esc(enemyName) + ' контратакует: <b style="color:#ff6b6b;">-' + dmgToMe + ' HP</b>');
      await sleep(550);
    }

    const won = myHp > 0;
    const newEnergy = Math.max(0, me.energy - 15);
    const newGold = won ? me.gold + 300 : me.gold;
    const newGems = won ? me.gems + 15 : me.gems;

    await window.db.from('players').update({ energy: newEnergy, gold: newGold, gems: newGems }).eq('id', window.currentUser.id);
    if (window.refreshPlayer) await window.refreshPlayer();

    addLog(won
      ? '<br><b style="color:#2ecc71;font-size:15px;">🏆 ПОБЕДА! Награда: +300 💰 и +15 💎</b>'
      : '<br><b style="color:#ff6b6b;font-size:15px;">💀 ПОРАЖЕНИЕ! Прокачайте отряд!</b>');

    const closeBtn = document.getElementById('pvpCloseBtn');
    closeBtn.style.display = 'block';
    closeBtn.onclick = () => {
      modal.style.display = 'none';
      loadArenaPlayers();
    };
  };

  function init() {
    setInterval(injectArenaTab, 1500);
  }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
