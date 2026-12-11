(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function getGuildKey(guildId) {
    return 'ft_guild_xp_' + guildId;
  }

  function getGuildStats(guildId) {
    const xp = Number(localStorage.getItem(getGuildKey(guildId)) || 0);
    const level = Math.floor(xp / 1000) + 1;
    const progress = xp % 1000;
    const bonusPct = (level - 1) * 5;
    return { xp, level, progress, bonusPct };
  }

  function injectGuildPanel() {
    const guildScreen = document.getElementById('screenGuild');
    if (!guildScreen || document.getElementById('guildTreasuryBlock')) return;

    const block = document.createElement('div');
    block.id = 'guildTreasuryBlock';
    block.style.cssText = 'margin-top:16px;';
    block.innerHTML =
      '<h2 class="section-title">🏰 Зал и Казна Гильдии</h2>' +
      '<div id="guildTreasuryContent"><div class="loading">Загрузка данных гильдии...</div></div>';

    guildScreen.appendChild(block);
    renderGuildTreasury();
  }

  async function renderGuildTreasury() {
    const box = document.getElementById('guildTreasuryContent');
    const p = window.currentPlayer;
    if (!box || !p) return;

    if (!p.guild_id) {
      box.innerHTML =
        '<div class="card" style="text-align:center;">' +
          '<div class="card-desc">Вы пока не состоите в гильдии. Вступите в существующую или создайте свою выше, чтобы открыть Казну и благословения!</div>' +
        '</div>';
      return;
    }

    const [gRes, mRes] = await Promise.all([
      window.db.from('guilds').select('*').eq('id', p.guild_id).maybeSingle(),
      window.db.from('players').select('id, username, level').eq('guild_id', p.guild_id).order('level', { ascending: false })
    ]);

    const guild = gRes.data;
    const members = mRes.data || [];
    if (!guild) return;

    const stats = getGuildStats(guild.id);
    const pct = Math.min(100, Math.floor((stats.progress / 1000) * 100));

    const membersHtml = members.map(m =>
      '<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:12px;">' +
        '<span>🧙 ' + esc(m.username) + (m.id === p.id ? ' (Вы)' : '') + '</span>' +
        '<span style="color:#f5d76e;">Ур. ' + m.level + '</span>' +
      '</div>'
    ).join('');

    box.innerHTML =
      '<div class="card" style="border:1px solid #d4af37;margin-bottom:10px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<div class="card-title" style="margin:0;">🏰 ' + esc(guild.name) + '</div>' +
          '<span class="badge badge-legendary">Ранг гильдии: Ур. ' + stats.level + '</span>' +
        '</div>' +
        '<div class="card-desc" style="margin-bottom:8px;">' + esc(guild.description || 'Гильдия бесстрашных магов') + '</div>' +
        '<div style="font-size:12px;color:#7ecefd;margin-bottom:4px;">Опыт казны: ' + stats.progress + ' / 1000 XP (Бонус отряда: +' + stats.bonusPct + '%)</div>' +
        '<div style="height:8px;background:#0a0e27;border-radius:4px;overflow:hidden;margin-bottom:12px;">' +
          '<div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#d4af37,#f5d76e);transition:width 0.3s;"></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">' +
          '<button class="btn-sm btn-gold" style="padding:10px;" onclick="window.donateToGuild(' + guild.id + ')">💰 Вклад (300 💰)</button>' +
          '<button class="btn-sm btn-blue" style="padding:10px;" onclick="window.blessGuildSquad(' + guild.id + ')">✨ Бафф отряда</button>' +
        '</div>' +
        '<div style="font-size:11px;color:#8b92b8;text-transform:uppercase;margin-bottom:4px;">👥 Участники гильдии (' + members.length + ')</div>' +
        '<div>' + membersHtml + '</div>' +
      '</div>';
  }

  window.donateToGuild = async function (guildId) {
    const p = window.currentPlayer;
    if (!p || p.gold < 300) return window.showToast('Нужно 300 золота 💰');

    const { error } = await window.db.from('players').update({
      gold: p.gold - 300
    }).eq('id', window.currentUser.id);

    if (error) return window.showToast('Ошибка взноса в казну');

    const curXp = Number(localStorage.getItem(getGuildKey(guildId)) || 0);
    const oldLvl = Math.floor(curXp / 1000) + 1;
    const newXp = curXp + 250;
    const newLvl = Math.floor(newXp / 1000) + 1;
    localStorage.setItem(getGuildKey(guildId), String(newXp));

    if (newLvl > oldLvl) {
      window.showToast('🎉 Гильдия достигла ' + newLvl + ' уровня!');
    } else {
      window.showToast('🏰 Внесено 300 💰 (+250 XP в казну)');
    }

    if (window.refreshPlayer) await window.refreshPlayer();
    renderGuildTreasury();
  };

  window.blessGuildSquad = async function (guildId) {
    const p = window.currentPlayer;
    if (!p) return;
    const stats = getGuildStats(guildId);
    if (stats.level < 2) return window.showToast('Повысьте гильдию до 2-го уровня вкладами!');

    const claimKey = 'ft_guild_bless_' + window.currentUser.id + '_lvl_' + stats.level;
    if (localStorage.getItem(claimKey)) return window.showToast('Благословение ' + stats.level + '-го уровня уже получено!');

    const { data: heroes } = await window.db.from('heroes')
      .select('*')
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true);

    if (!heroes || !heroes.length) return window.showToast('Нет открытых магов!');

    const bonusPower = stats.level * 15;
    for (const h of heroes) {
      await window.db.from('heroes').update({ power: h.power + bonusPower }).eq('id', h.id);
    }

    localStorage.setItem(claimKey, '1');
    window.showToast('✨ Все ваши маги получили +' + bonusPower + ' мощи от гильдии!');
  };

  setInterval(() => {
    injectGuildPanel();
  }, 1500);

  window.renderGuildTreasury = renderGuildTreasury;
})();
