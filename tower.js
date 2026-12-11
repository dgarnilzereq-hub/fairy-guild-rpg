(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const FLOOR_GUARDIANS = [
    '⚔️ Страж Врат Башни',
    '🐺 Призрачный Волк',
    '🔥 Огненный Голем',
    '❄️ Ледяной Рыцарь',
    '👑 Джерар: Маг Небесных Тел',
    '🌑 Тёмный Ассасин',
    '⚡ Громовой Страж',
    '🐉 Дракон Эфириона',
    '💀 Владыка Бездны',
    '👑 Зереф: Тёмный Император'
  ];

  let stopAutoClimb = false;

  function getFloorKey() {
    return 'ft_tower_floor_' + (window.currentUser ? window.currentUser.id : 'guest');
  }

  function getCurrentFloor() {
    return Number(localStorage.getItem(getFloorKey()) || 1);
  }

  function getFloorStats(floor) {
    const isBoss = floor % 5 === 0;
    const guardName = isBoss
      ? FLOOR_GUARDIANS[(Math.floor(floor / 5) - 1) % FLOOR_GUARDIANS.length]
      : FLOOR_GUARDIANS[(floor - 1) % FLOOR_GUARDIANS.length];
    const power = Math.floor((180 + floor * 110) * (isBoss ? 1.35 : 1.0));
    const goldReward = (150 + floor * 35) * (isBoss ? 2 : 1);
    const gemReward = isBoss ? 30 : 10;
    return { floor, isBoss, guardName, power, goldReward, gemReward };
  }

  function injectTowerBlock() {
    const guildScreen = document.getElementById('screenGuild');
    if (!guildScreen || document.getElementById('towerTrialBlock')) return;

    const block = document.createElement('div');
    block.id = 'towerTrialBlock';
    block.style.cssText = 'margin-bottom:14px;';
    block.innerHTML =
      '<h2 class="section-title">🗼 Райская Башня (Авто-штурм)</h2>' +
      '<div id="towerTrialCard" class="card" style="border:2px solid #8e2de2;background:linear-gradient(180deg,#1d1145,#141a3d);"></div>';

    const bossBlock = document.getElementById('worldBossBlock');
    if (bossBlock && bossBlock.nextSibling) {
      guildScreen.insertBefore(block, bossBlock.nextSibling);
    } else {
      guildScreen.insertBefore(block, guildScreen.firstChild);
    }
    renderTowerCard();
  }

  function renderTowerCard() {
    const card = document.getElementById('towerTrialCard');
    if (!card || !window.currentUser) return;
    const floor = getCurrentFloor();
    const st = getFloorStats(floor);

    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<div class="card-title" style="margin:0;color:#d6a2ff;">Этаж ' + st.floor + ' / 100</div>' +
        (st.isBoss ? '<span class="badge badge-legendary">🔥 БОСС ЭТАЖА</span>' : '<span class="badge badge-rare">Авто-штурм</span>') +
      '</div>' +
      '<div style="font-size:14px;font-weight:700;margin-bottom:4px;">' + esc(st.guardName) + '</div>' +
      '<div class="card-meta" style="margin-bottom:10px;">' +
        '<span>⚔️ Мощь врага: ' + st.power + '</span>' +
        '<span style="color:#f5d76e;">Награда: 💰 +' + st.goldReward + ' · 💎 +' + st.gemReward + '</span>' +
      '</div>' +
      '<button class="btn btn-gold" style="width:100%;padding:11px;font-weight:800;" onclick="window.startTowerFloor()">🗼 Авто-штурм с ' + st.floor + ' этажа (⚡ 0)</button>';
  }

  window.startTowerFloor = async function () {
    const me = window.currentPlayer;
    if (!me || !window.currentUser) return;

    let floor = getCurrentFloor();
    if (floor > 100) return window.showToast('🏆 Вы покорили все 100 этажей Башни!');

    const { data: heroes } = await window.db.from('heroes')
      .select('*')
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true)
      .order('power', { ascending: false })
      .limit(4);

    if (!heroes || !heroes.length) return window.showToast('Сначала призовите магов!');

    stopAutoClimb = false;
    const myPower = heroes.reduce((s, h) => s + h.power, 0);
    let totalGold = 0;
    let totalGems = 0;
    let clearedCount = 0;

    let modal = document.getElementById('towerModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'towerModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:360;background:rgba(5,8,20,0.97);display:flex;flex-direction:column;padding:16px;color:#e8e8f0;font-family:-apple-system,sans-serif;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '<div id="twHeader" style="font-size:17px;font-weight:800;color:#d6a2ff;">🗼 Райская Башня — Этаж ' + floor + '</div>' +
        '<button id="twStopBtn" style="background:#c72e42;border:none;color:#fff;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;">Стоп</button>' +
      '</div>' +
      '<div class="card" style="margin-bottom:8px;">' +
        '<div style="font-weight:700;">🛡️ Отряд ' + esc(me.username) + ' (Мощь: ' + myPower + ')</div>' +
        '<div style="height:8px;background:#0a0e27;border-radius:4px;overflow:hidden;margin:6px 0;"><div id="twMyBar" style="height:100%;width:100%;background:#2ecc71;transition:width 0.2s;"></div></div>' +
        '<div id="twMyTxt" style="font-size:12px;color:#8b92b8;">HP</div>' +
      '</div>' +
      '<div class="card" style="margin-bottom:10px;border:1px solid #8e2de2;">' +
        '<div id="twEnemyName" style="font-weight:700;">Страж</div>' +
        '<div style="height:8px;background:#0a0e27;border-radius:4px;overflow:hidden;margin:6px 0;"><div id="twEnBar" style="height:100%;width:100%;background:#8e2de2;transition:width 0.2s;"></div></div>' +
        '<div id="twEnTxt" style="font-size:12px;color:#8b92b8;">HP</div>' +
      '</div>' +
      '<div id="twLog" style="flex:1;background:#141a3d;border-radius:10px;padding:10px;overflow-y:auto;font-size:13px;line-height:1.5;margin-bottom:10px;"></div>' +
      '<button id="twCloseBtn" class="btn btn-gold" style="display:none;width:100%;padding:12px;font-weight:800;">Забрать награду и выйти</button>';

    document.getElementById('twStopBtn').onclick = () => {
      stopAutoClimb = true;
      document.getElementById('twStopBtn').textContent = 'Остановка...';
      document.getElementById('twStopBtn').disabled = true;
    };

    const logEl = document.getElementById('twLog');
    const addLog = t => {
      const d = document.createElement('div');
      d.style.marginBottom = '4px';
      d.innerHTML = t;
      logEl.appendChild(d);
      logEl.scrollTop = logEl.scrollHeight;
    };

    while (floor <= 100 && !stopAutoClimb) {
      const st = getFloorStats(floor);
      document.getElementById('twHeader').textContent = '🗼 Райская Башня — Этаж ' + st.floor;
      document.getElementById('twEnemyName').textContent = st.guardName + ' (Мощь: ' + st.power + ')';

      let myHp = myPower * 4;
      let enemyHp = st.power * 4;
      const maxMy = myHp;
      const maxEn = enemyHp;

      document.getElementById('twMyBar').style.width = '100%';
      document.getElementById('twEnBar').style.width = '100%';
      document.getElementById('twMyTxt').textContent = 'HP ' + myHp + ' / ' + maxMy;
      document.getElementById('twEnTxt').textContent = 'HP ' + enemyHp + ' / ' + maxEn;

      addLog('<b style="color:#d6a2ff;">━━━ Этаж ' + st.floor + ': ' + esc(st.guardName) + ' ━━━</b>');
      await sleep(300);

      while (myHp > 0 && enemyHp > 0) {
        const d1 = Math.floor(myPower * (0.9 + Math.random() * 0.35));
        enemyHp = Math.max(0, enemyHp - d1);
        document.getElementById('twEnBar').style.width = ((enemyHp / maxEn) * 100) + '%';
        document.getElementById('twEnTxt').textContent = 'HP ' + enemyHp + ' / ' + maxEn;
        addLog('🔥 Ваш отряд: <b style="color:#f5d76e;">-' + d1 + ' HP</b>');
        await sleep(220);
        if (enemyHp <= 0) break;

        const d2 = Math.floor(st.power * (0.85 + Math.random() * 0.35));
        myHp = Math.max(0, myHp - d2);
        document.getElementById('twMyBar').style.width = ((myHp / maxMy) * 100) + '%';
        document.getElementById('twMyTxt').textContent = 'HP ' + myHp + ' / ' + maxMy;
        addLog('💥 Страж: <b style="color:#ff6b6b;">-' + d2 + ' HP</b>');
        await sleep(220);
      }

      if (myHp > 0) {
        clearedCount++;
        totalGold += st.goldReward;
        totalGems += st.gemReward;
        floor++;
        localStorage.setItem(getFloorKey(), String(floor));
        addLog('<b style="color:#2ecc71;">✅ Этаж ' + st.floor + ' пройден! (+' + st.goldReward + ' 💰, +' + st.gemReward + ' 💎)</b>');
        await sleep(450);
      } else {
        addLog('<br><b style="color:#ff6b6b;font-size:14px;">💀 Поражение на ' + st.floor + '-м этаже!</b>');
        break;
      }
    }

    if (clearedCount > 0) {
      const freshPlayer = window.currentPlayer || me;
      await window.db.from('players').update({
        gold: freshPlayer.gold + totalGold,
        gems: freshPlayer.gems + totalGems
      }).eq('id', window.currentUser.id);
      if (window.refreshPlayer) await window.refreshPlayer();
      addLog('<br><b style="color:#f5d76e;font-size:15px;">🏆 Итог штурма: пройдено этажей ' + clearedCount + ' (+' + totalGold + ' 💰 и +' + totalGems + ' 💎)!</b>');
    } else if (stopAutoClimb) {
      addLog('<br><b style="color:#8b92b8;">⏸️ Штурм остановлен.</b>');
    }

    document.getElementById('twStopBtn').style.display = 'none';
    const cBtn = document.getElementById('twCloseBtn');
    cBtn.style.display = 'block';
    cBtn.onclick = () => {
      modal.style.display = 'none';
      renderTowerCard();
    };
  };

  setInterval(() => {
    injectTowerBlock();
  }, 1500);
})();
    
