(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const ACHIEVEMENTS = [
    { id: 'lvl5', title: '🔥 Начало пути', desc: 'Достичь 5-го уровня мага', badge: 'Маг Гильдии', gems: 30, gold: 500, check: s => s.level >= 5 },
    { id: 'lvl10', title: '🐉 Убийца Драконов', desc: 'Достичь 10-го уровня мага', badge: 'Убийца Драконов', gems: 60, gold: 1200, check: s => s.level >= 10 },
    { id: 'squad5', title: '👥 Полный отряд', desc: 'Собрать 5 или более магов', badge: 'Командир Отряда', gems: 50, gold: 1000, check: s => s.heroesCount >= 5 },
    { id: 'tw15', title: '🗼 Покоритель Башни', desc: 'Дойти до 15-го этажа Райской Башни', badge: 'Покоритель Башни', gems: 80, gold: 2000, check: s => s.towerFloor >= 15 },
    { id: 'legend', title: '👑 Легенда Ишгара', desc: 'Дойти до 30-го этажа Башни или 15-го уровня', badge: 'Богоизбранный Маг', gems: 120, gold: 4000, check: s => s.towerFloor >= 30 || s.level >= 15 }
  ];

  function getTitleKey() {
    return 'ft_active_title_' + (window.currentUser ? window.currentUser.id : 'guest');
  }

  function applyTitleBadge() {
    if (!window.currentUser) return;
    const activeTitle = localStorage.getItem(getTitleKey());
    const header = document.querySelector('header, .top-bar, .profile-bar') || document.body;
    const lvlEl = Array.from(header.querySelectorAll('div, span')).find(el => el.textContent && el.textContent.trim().startsWith('Ур.'));
    if (!lvlEl) return;

    let tag = document.getElementById('playerTitleTag');
    if (!activeTitle) {
      if (tag) tag.remove();
      return;
    }
    if (!tag) {
      tag = document.createElement('span');
      tag.id = 'playerTitleTag';
      tag.style.cssText = 'margin-left:6px;padding:2px 6px;border-radius:6px;background:rgba(212,175,55,0.2);border:1px solid #d4af37;color:#f5d76e;font-size:10px;font-weight:800;';
      lvlEl.appendChild(tag);
    }
    tag.textContent = '[' + activeTitle + ']';
  }

  async function renderAchievements() {
    const guildScreen = document.getElementById('screenGuild');
    if (!guildScreen || !window.currentUser || !window.currentPlayer) return;

    let box = document.getElementById('achievementsBlock');
    if (!box) {
      box = document.createElement('div');
      box.id = 'achievementsBlock';
      box.style.cssText = 'margin-top:16px;';
      guildScreen.appendChild(box);
    }

    if (box.dataset.loading === '1') return;
    box.dataset.loading = '1';

    const { count } = await window.db.from('heroes')
      .select('*', { count: 'exact', head: true })
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true);

    box.dataset.loading = '0';

    const towerFloor = Number(localStorage.getItem('ft_tower_floor_' + window.currentUser.id) || 1);
    const stats = {
      level: window.currentPlayer.level || 1,
      heroesCount: count || 0,
      towerFloor: towerFloor
    };

    const activeTitle = localStorage.getItem(getTitleKey()) || '';

    const rowsHtml = ACHIEVEMENTS.map(a => {
      const done = a.check(stats);
      const claimKey = 'ft_ach_claimed_' + window.currentUser.id + '_' + a.id;
      const claimed = localStorage.getItem(claimKey) === '1';
      const isEquipped = activeTitle === a.badge;

      let actionBtn = '';
      if (!done) {
        actionBtn = '<span style="font-size:11px;color:#8b92b8;">В процессе</span>';
      } else if (!claimed) {
        actionBtn = '<button class="btn-sm btn-gold" onclick="window.claimAchievement(\'' + a.id + '\')">Забрать 💎' + a.gems + '</button>';
      } else {
        actionBtn = '<button class="btn-sm ' + (isEquipped ? 'btn-gold' : 'btn-blue') + '" onclick="window.equipTitle(\'' + a.badge + '\')">' + (isEquipped ? 'Титул надет ✓' : 'Надеть титул') + '</button>';
      }

      return '<div class="card" style="margin-bottom:8px;border:1px solid ' + (done ? 'rgba(212,175,55,0.5)' : 'rgba(255,255,255,0.08)') + ';">' +
        '<div class="card-row">' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title">' + a.title + '</div>' +
            '<div class="card-desc">' + a.desc + '</div>' +
            '<div style="font-size:11px;color:#f5d76e;margin-top:3px;">Титул: [' + a.badge + '] · 💎 +' + a.gems + ' · 💰 +' + a.gold + '</div>' +
          '</div>' +
          '<div>' + actionBtn + '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    box.innerHTML = '<h2 class="section-title">🏅 Достижения и Титулы</h2>' + rowsHtml;
  }

  window.claimAchievement = async function (achId) {
    const p = window.currentPlayer;
    const ach = ACHIEVEMENTS.find(x => x.id === achId);
    if (!p || !ach || !window.currentUser) return;

    const claimKey = 'ft_ach_claimed_' + window.currentUser.id + '_' + ach.id;
    if (localStorage.getItem(claimKey) === '1') return;

    const { error } = await window.db.from('players').update({
      gems: p.gems + ach.gems,
      gold: p.gold + ach.gold
    }).eq('id', window.currentUser.id);

    if (error) return window.showToast('Ошибка получения награды');

    localStorage.setItem(claimKey, '1');
    localStorage.setItem(getTitleKey(), ach.badge);
    window.showToast('🏅 Получено +' + ach.gems + ' 💎 и титул [' + ach.badge + ']!');
    applyTitleBadge();
    if (window.refreshPlayer) await window.refreshPlayer();
    renderAchievements();
  };

  window.equipTitle = function (badge) {
    if (!window.currentUser) return;
    localStorage.setItem(getTitleKey(), badge);
    window.showToast('👑 Надет титул [' + badge + ']!');
    applyTitleBadge();
    renderAchievements();
  };

  setInterval(() => {
    applyTitleBadge();
    const guildScreen = document.getElementById('screenGuild');
    if (guildScreen && guildScreen.style.display !== 'none') {
      renderAchievements();
    }
  }, 1500);
})();
