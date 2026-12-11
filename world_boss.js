(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MAX_BOSS_HP = 5000000;

  const ANIME_PORTRAITS = {
    flame_dragon: { bg: 'linear-gradient(135deg,#ff416c,#ff4b2b)', icon: '🔥', title: 'Огненный Дракон' },
    ice_make:     { bg: 'linear-gradient(135deg,#00c6ff,#0072ff)', icon: '❄️', title: 'Созидание Льда' },
    celestial:    { bg: 'linear-gradient(135deg,#f7971e,#ffd200)', icon: '⭐', title: 'Звёздный Маг' },
    requip:       { bg: 'linear-gradient(135deg,#c31432,#240b36)', icon: '🗡️', title: 'Перевоплощение' },
    titan:        { bg: 'linear-gradient(135deg,#616161,#9bc5c3)', icon: '🪨', title: 'Магия Земли' },
    shadow:       { bg: 'linear-gradient(135deg,#232526,#414345)', icon: '🌑', title: 'Теневой Дракон' },
    lightning:    { bg: 'linear-gradient(135deg,#8e2de2,#4a00e0)', icon: '⚡', title: 'Громовой Дракон' },
    phoenix:      { bg: 'linear-gradient(135deg,#f12711,#f5af19)', icon: '🦅', title: 'Пламя Феникса' },
    nature:       { bg: 'linear-gradient(135deg,#11998e,#38ef7d)', icon: '🌿', title: 'Сила Природы' },
    water:        { bg: 'linear-gradient(135deg,#1a2980,#26d0ce)', icon: '💧', title: 'Водяной Поток' }
  };

  function getAnimeAvatarHtml(text) {
    for (const key in ANIME_PORTRAITS) {
      const p = ANIME_PORTRAITS[key];
      if (text.includes(p.icon)) {
        return '<div style="width:44px;height:44px;border-radius:12px;background:' + p.bg + ';display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:0 0 12px rgba(212,175,55,0.45);border:1.5px solid #f5d76e;flex-shrink:0;">' + p.icon + '</div>';
      }
    }
    return '';
  }

  function enhanceHeroPortraits() {
    document.querySelectorAll('#heroesList .card-row, #summonResult .card').forEach(card => {
      if (card.dataset.styledPortrait) return;
      const titleEl = card.querySelector('.card-title');
      if (!titleEl) return;
      const avatar = getAnimeAvatarHtml(titleEl.textContent || '');
      if (avatar && card.classList.contains('card-row')) {
        const wrap = document.createElement('div');
        wrap.style.marginRight = '10px';
        wrap.innerHTML = avatar;
        card.insertBefore(wrap, card.firstChild);
        card.dataset.styledPortrait = '1';
      }
    });
  }

  async function getGlobalBossDamage() {
    const { data } = await window.db
      .from('chat_messages')
      .select('message')
      .eq('channel', 'global')
      .like('message', '[BOSS_DMG:%')
      .order('created_at', { ascending: false })
      .limit(100);

    let totalDmg = 0;
    (data || []).forEach(row => {
      const m = row.message.match(/\[BOSS_DMG:(\d+)\]/);
      if (m) totalDmg += Number(m[1]);
    });
    return totalDmg % MAX_BOSS_HP;
  }

  function injectWorldBoss() {
    const guildScreen = document.getElementById('screenGuild');
    if (!guildScreen || document.getElementById('worldBossBlock')) return;

    const block = document.createElement('div');
    block.id = 'worldBossBlock';
    block.style.cssText = 'margin-bottom:14px;';
    block.innerHTML =
      '<h2 class="section-title">🐉 Мировой Босс Сервера</h2>' +
      '<div class="card" style="border:2px solid #c72e42;background:linear-gradient(180deg,#260b1c,#141a3d);">' +
        '<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">' +
          '<div style="width:54px;height:54px;border-radius:14px;background:linear-gradient(135deg,#0f0c29,#302b63,#c72e42);display:flex;align-items:center;justify-content:center;font-size:30px;border:2px solid #f5d76e;box-shadow:0 0 15px rgba(199,46,66,0.6);">🐲</div>' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title" style="color:#ff6b6b;margin:0;">Акнология: Король Драконов</div>' +
            '<div class="card-desc">Общий рейд для всех игроков сервера!</div>' +
          '</div>' +
        '</div>' +
        '<div style="height:12px;background:#0a0e27;border-radius:6px;overflow:hidden;margin-bottom:4px;border:1px solid rgba(255,255,255,0.15);">' +
          '<div id="worldBossHpBar" style="height:100%;width:100%;background:linear-gradient(90deg,#ff416c,#ff4b2b);transition:width 0.4s;"></div>' +
        '</div>' +
        '<div id="worldBossHpTxt" style="font-size:12px;color:#f5d76e;margin-bottom:10px;text-align:right;">HP: 50000 / 50000</div>' +
        '<button id="attackWorldBossBtn" class="btn btn-gold" style="width:100%;padding:11px;font-weight:800;" onclick="window.attackWorldBoss()">⚔️ Атаковать Босса (⚡ 10 → 💰 +250 · 💎 +10)</button>' +
      '</div>';

    guildScreen.insertBefore(block, guildScreen.firstChild);
    refreshWorldBoss();
  }

  async function refreshWorldBoss() {
    const bar = document.getElementById('worldBossHpBar');
    const txt = document.getElementById('worldBossHpTxt');
    if (!bar || !txt) return;
    const dmg = await getGlobalBossDamage();
    const curHp = Math.max(1, MAX_BOSS_HP - dmg);
    bar.style.width = ((curHp / MAX_BOSS_HP) * 100) + '%';
    txt.textContent = 'HP Босса: ' + curHp + ' / ' + MAX_BOSS_HP;
  }

  window.attackWorldBoss = async function () {
    const p = window.currentPlayer;
    if (!p || !window.currentUser) return;
    if (p.energy < 10) return window.showToast('Нужно 10 энергии ⚡');

    const btn = document.getElementById('attackWorldBossBtn');
    if (btn) btn.disabled = true;

    const { data: heroes } = await window.db.from('heroes')
      .select('*')
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true)
      .order('power', { ascending: false })
      .limit(4);

    if (!heroes || !heroes.length) {
      if (btn) btn.disabled = false;
      return window.showToast('Сначала призовите магов!');
    }

    const totalPower = heroes.reduce((s, h) => s + h.power, 0);
    const hit = Math.floor(totalPower * (1.2 + Math.random() * 0.6));

    const prevDmg = await getGlobalBossDamage();
    const killed = (prevDmg + hit) >= MAX_BOSS_HP;

    await window.db.from('chat_messages').insert({
      player_id: window.currentUser.id,
      guild_id: p.guild_id || null,
      channel: 'global',
      message: '[BOSS_DMG:' + hit + '] 🐲 ' + esc(p.username) + ' нанёс ' + hit + ' урона Акнологии!'
    });

    const bonusGold = killed ? 1250 : 250;
    const bonusGems = killed ? 60 : 10;

    await window.db.from('players').update({
      energy: p.energy - 10,
      gold: p.gold + bonusGold,
      gems: p.gems + bonusGems
    }).eq('id', window.currentUser.id);

    window.showToast(killed
      ? '🏆 ВЫ ДОБИЛИ АКНОЛОГИЮ! +' + bonusGold + ' 💰 и +' + bonusGems + ' 💎!'
      : '⚔️ Урон: ' + hit + '! Награда: +2500 💰 и +210 💎');

    if (window.refreshPlayer) await window.refreshPlayer();
    await refreshWorldBoss();
    if (btn) btn.disabled = false;
  };

  setInterval(() => {
    injectWorldBoss();
    enhanceHeroPortraits();
  }, 1500);
})();
