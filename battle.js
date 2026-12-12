(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const HERO_IMG_MAP = {
    flame_dragon: 'IMG_2709.webp', ice_make: 'IMG_2710.jpeg',
    celestial: 'IMG_2712.jpeg', requip: 'IMG_2713.webp',
    titan: 'IMG_2711.webp', shadow: 'IMG_2714.webp',
    lightning: 'IMG_2716.webp', phoenix: 'IMG_2717.webp',
    nature: 'IMG_2715.webp', water: 'IMG_2718.png'
  };

  const HERO_ROLE_INFO = {
    titan:        { row: 'front', circle: '❤️ ОЗ',     hpMult: 5.5, atkMult: 0.9 },
    requip:       { row: 'front', circle: '❤️ ОЗ',     hpMult: 5.2, atkMult: 1.05 },
    nature:       { row: 'mid',   circle: '🌪️ Ветер',  hpMult: 4.2, atkMult: 1.05 },
    water:        { row: 'mid',   circle: '💧 Вода',   hpMult: 4.3, atkMult: 1.05 },
    flame_dragon: { row: 'back',  circle: '🔥 Огонь',  hpMult: 3.8, atkMult: 1.25 },
    ice_make:     { row: 'back',  circle: '🪨 Земля',  hpMult: 4.4, atkMult: 1.15 },
    celestial:    { row: 'back',  circle: '🪨 Земля',  hpMult: 4.2, atkMult: 1.15 },
    shadow:       { row: 'back',  circle: '🔥 Огонь',  hpMult: 3.9, atkMult: 1.25 },
    lightning:    { row: 'back',  circle: '🔥 Огонь',  hpMult: 3.8, atkMult: 1.3 },
    phoenix:      { row: 'back',  circle: '🔥 Огонь',  hpMult: 4.0, atkMult: 1.25 }
  };

  const ENEMY_POOL = [
    { name: 'Страж Чистилища', emoji: '👹' }, { name: 'Рыцарь Бездны', emoji: '💀' },
    { name: 'Тёмный Маг', emoji: '🧙‍♂️' }, { name: 'Капитан Стражи', emoji: '⚔️' }
  ];
  const BOSS_POOL = [
    { name: 'Элитный Хэйдс', emoji: '👑' }, { name: 'Зереф', emoji: '🌑' },
    { name: 'Акнология', emoji: '🐲' }
  ];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let battleState = null;
  let instantFinish = false;
   function mkEl(tag, css, parent, text) {
    const el = document.createElement(tag);
    if (css) el.style.cssText = css;
    if (text) el.textContent = text;
    if (parent) parent.appendChild(el);
    return el;
  }

  function ensureBattleModal() {
    if (document.getElementById('battleModal')) return;
    const modal = mkEl('div', 'position:fixed;inset:0;z-index:300;background:#090d24;display:none;flex-direction:column;justify-content:space-between;padding:10px;color:#fff;', document.body);
    modal.id = 'battleModal';

    const top = mkEl('div', 'display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;font-weight:800;', modal);
    const aBox = mkEl('div', 'flex:1;background:#141a3d;border:1px solid #d4af37;border-radius:8px;padding:6px;', top);
    aBox.innerHTML = '<span id="bAllyLeaderName" style="color:#f5d76e;">Герой</span> · <span id="bAllyTotalHp">0/0</span>';
    const eBox = mkEl('div', 'flex:1;background:#260b1c;border:1px solid #c72e42;border-radius:8px;padding:6px;text-align:right;', top);
    eBox.innerHTML = '<span id="bEnemyTotalHp">0/0</span> · <span id="bEnemyLeaderName" style="color:#ff8a8a;">Враг</span>';

    const banner = mkEl('div', 'text-align:center;min-height:22px;font-size:15px;font-weight:900;color:#f5d76e;', modal);
    banner.id = 'bSkillBanner';

    const field = mkEl('div', 'flex:1;display:flex;justify-content:space-between;align-items:center;gap:8px;overflow:hidden;', modal);
    const aForm = mkEl('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:5px;flex:1;', field);
    aForm.id = 'bAllyFormation';
    const eForm = mkEl('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:5px;flex:1;', field);
    eForm.id = 'bEnemyFormation';

    const bot = mkEl('div', 'display:flex;flex-direction:column;gap:6px;', modal);
    const logBox = mkEl('div', 'height:46px;background:#141a3d;border-radius:8px;padding:5px 8px;overflow-y:auto;font-size:11px;', bot);
    logBox.id = 'battleLog';

    const instBtn = mkEl('button', 'background:#8b1a2b;border:1px solid #d4af37;color:#f5d76e;padding:8px;border-radius:8px;font-weight:800;font-size:13px;', bot, 'Заверш. в 1 наж.');
    instBtn.id = 'bInstantBtn';
    instBtn.onclick = () => { instantFinish = true; instBtn.disabled = true; instBtn.textContent = 'Завершение...'; };

    const res = mkEl('div', 'display:none;position:absolute;inset:0;z-index:50;background:rgba(5,8,20,0.92);align-items:center;justify-content:center;padding:20px;', modal);
    res.id = 'battleResult';
    const card = mkEl('div', 'width:100%;max-width:320px;background:#1a2148;border:2px solid #d4af37;border-radius:12px;padding:16px;text-align:center;', res);
    mkEl('div', 'font-size:19px;font-weight:900;margin-bottom:8px;', card).id = 'battleResultText';
    mkEl('div', 'font-size:13px;margin-bottom:12px;', card).id = 'battleResultRewards';
    const cBtn = mkEl('button', 'width:100%;padding:11px;border-radius:8px;border:none;background:#d4af37;color:#0a0e27;font-weight:800;', card, 'Забрать и выйти');
    cBtn.onclick = () => { modal.style.display = 'none'; battleState = null; if (window.refreshPlayer) window.refreshPlayer(); };
  }
  function log(text) {
    if (instantFinish) return;
    const el = document.getElementById('battleLog');
    if (!el) return;
    const d = document.createElement('div');
    d.textContent = text;
    el.appendChild(d);
    el.scrollTop = el.scrollHeight;
  }

  function showSkillBanner(text) {
    if (instantFinish) return;
    const b = document.getElementById('bSkillBanner');
    if (!b) return;
    b.textContent = text;
    clearTimeout(b._t);
    b._t = setTimeout(() => { b.textContent = ''; }, 1100);
  }

  function renderUnitCard(u, isAlly) {
    const dead = u.hp <= 0;
    const hpPct = Math.max(0, (u.hp / Math.max(1, u.maxHp)) * 100);
    const col = dead ? '#333' : (u.isMainHero ? '#f5d76e' : (isAlly ? '#3498db' : '#c72e42'));
    const pic = u.img
      ? `<img src="${u.img}" style="width:34px;height:34px;border-radius:7px;object-fit:cover;">`
      : `<div style="font-size:18px;line-height:34px;">${u.emoji}</div>`;
    return `<div style="background:#141a3d;border:1.5px solid ${col};border-radius:8px;padding:3px;text-align:center;${dead ? 'opacity:0.3;' : ''}">
      <div style="font-size:8px;color:#8b92b8;">${u.circle || ''}</div>
      <div style="font-size:9px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(u.name)}</div>
      ${pic}
      <div style="height:4px;background:#0a0e27;border-radius:2px;margin-top:2px;"><div style="height:100%;width:${hpPct}%;background:#2ecc71;"></div></div>
    </div>`;
  }

  function renderArena() {
    if (!battleState) return;
    const { allies, enemies } = battleState;
    const sumHp = arr => arr.reduce((s, u) => s + Math.max(0, u.hp), 0);
    const maxHp = arr => arr.reduce((s, u) => s + u.maxHp, 0);

    document.getElementById('bAllyTotalHp').textContent = `${sumHp(allies)}/${maxHp(allies)}`;
    document.getElementById('bEnemyTotalHp').textContent = `${sumHp(enemies)}/${maxHp(enemies)}`;

    document.getElementById('bAllyFormation').innerHTML =
      `<div style="display:flex;flex-direction:column;gap:6px;">${renderUnitCard(allies[4], true)}${renderUnitCard(allies[5], true)}</div>` +
      `<div style="display:flex;flex-direction:column;gap:6px;">${renderUnitCard(allies[2], true)}${renderUnitCard(allies[3], true)}</div>` +
      `<div style="display:flex;flex-direction:column;gap:6px;">${renderUnitCard(allies[0], true)}${renderUnitCard(allies[1], true)}</div>`;

    document.getElementById('bEnemyFormation').innerHTML =
      `<div style="display:flex;flex-direction:column;gap:6px;">${renderUnitCard(enemies[0], false)}${renderUnitCard(enemies[1], false)}</div>` +
      `<div style="display:flex;flex-direction:column;gap:6px;">${renderUnitCard(enemies[2], false)}${renderUnitCard(enemies[3], false)}</div>` +
      `<div style="display:flex;flex-direction:column;gap:6px;">${renderUnitCard(enemies[4], false)}${renderUnitCard(enemies[5], false)}</div>`;
  }

  async function startBattle(quest) {
    const p = window.currentPlayer;
    if (!window.currentUser || !p) return window.showToast('Профиль не загружен');
    if (p.energy < quest.energy) return window.showToast('Недостаточно энергии ⚡');

    ensureBattleModal();
    instantFinish = false;
    const instBtn = document.getElementById('bInstantBtn');
    instBtn.textContent = 'Заверш. в 1 наж.';
    instBtn.disabled = false;

    document.getElementById('battleModal').style.display = 'flex';
    document.getElementById('battleResult').style.display = 'none';
    document.getElementById('battleLog').innerHTML = '';

    const { data: heroes } = await window.db.from('heroes')
      .select('*').eq('player_id', window.currentUser.id).eq('is_unlocked', true)
      .order('power', { ascending: false }).limit(5);

    if (!heroes || !heroes.length) {
      document.getElementById('battleModal').style.display = 'none';
      return window.showToast('Сначала призовите магов!');
    }

    const mainSlot = (typeof window.getMainHeroSlot === 'function') ? window.getMainHeroSlot() : 2;
    const mainPower = Math.max(120, (p.level || 1) * 45 + Math.floor(heroes[0].power * 0.8));
    const allies = new Array(6).fill(null);

    allies[mainSlot] = {
      slot: mainSlot, hero_key: 'flame_dragon', name: p.username || 'Главный Герой',
      circle: '👑 Лидер', emoji: '👑', img: HERO_IMG_MAP.flame_dragon,
      isMainHero: true, maxHp: mainPower * 5, hp: mainPower * 5, atk: mainPower, rage: 0, cd: new Array(3).fill(0), shield: 0
    };

    const freeSlots = { front: [0, 1].filter(s => s !== mainSlot), mid: [3].filter(s => s !== mainSlot), back: [4, 5].filter(s => s !== mainSlot) };
    const takeSlot = (pref) => {
      for (const k of [pref, 'front', 'back', 'mid']) {
        if (freeSlots[k] && freeSlots[k].length) return freeSlots[k].shift();
      }
      return null;
    };

    heroes.forEach(h => {
      const role = HERO_ROLE_INFO[h.hero_key] || { row: 'back', circle: '🔥 Огонь', hpMult: 4.0, atkMult: 1.0 };
      const idx = takeSlot(role.row);
      if (idx === null) return;
      allies[idx] = {
        slot: idx, hero_key: h.hero_key, name: h.name, circle: role.circle,
        emoji: '🧙', img: HERO_IMG_MAP[h.hero_key] || '', isMainHero: false,
        maxHp: Math.max(80, Math.floor(h.power * role.hpMult)), hp: Math.max(80, Math.floor(h.power * role.hpMult)),
        atk: Math.floor(h.power * role.atkMult), rage: 0, cd: new Array(3).fill(0), shield: 0
      };
    });

    for (let i = 0; i < 6; i++) {
      if (!allies[i]) allies[i] = { slot: i, name: 'Пусто', circle: '', emoji: '➖', maxHp: 1, hp: 0, atk: 0, rage: 0, cd: [0, 0, 0] };
    }

    const isBoss = quest.id === 'q4' || quest.id === 'q5';
    const baseHp = Math.max(90, Math.floor((quest.gold + quest.xp * 2) * (isBoss ? 0.55 : 0.35)));
    const baseAtk = Math.max(10, Math.floor(quest.gold / 18 + rnd(6, 15)));
    const leader = isBoss ? BOSS_POOL[rnd(0, BOSS_POOL.length - 1)] : ENEMY_POOL[0];
    const circles = ['❤️ ОЗ', '❤️ ОЗ', '🌪️ Ветер', '💧 Вода', '🪨 Земля', '🔥 Огонь'];

    const enemies = Array.from({ length: 6 }, (_, idx) => {
      const t = idx === 3 ? leader : ENEMY_POOL[idx % ENEMY_POOL.length];
      const m = idx === 3 ? 1.5 : 1.0;
      return { slot: idx, name: t.name, circle: circles[idx], emoji: t.emoji, maxHp: Math.floor(baseHp * m), hp: Math.floor(baseHp * m), atk: Math.floor(baseAtk * m), burn: 0, freeze: 0, armorBreak: 0 };
    });

    document.getElementById('bAllyLeaderName').textContent = allies[mainSlot].name;
    document.getElementById('bEnemyLeaderName').textContent = leader.name;
    battleState = { quest, allies, enemies, over: false };
    renderArena();
    log('⚔️ Бой 6 на 6 начался!');
    if (!instantFinish) await sleep(400);
    runBattleLoop();
  }
  async function runBattleLoop() {
    while (battleState && !battleState.over) {
      for (const ally of battleState.allies) {
        if (!battleState || battleState.over || ally.hp <= 0) continue;
        if (!battleState.enemies.some(e => e.hp > 0)) break;

        if (!Array.isArray(ally.cd)) ally.cd = new Array(3).fill(0);
        ally.cd = ally.cd.map(c => Math.max(0, c - 1));
        ally.rage = Math.min(100, ally.rage + 35);

        let sk = null;
        if (window.getHeroSkillLoadout && window.getSkillById) {
          const ld = window.getHeroSkillLoadout(ally.hero_key, ally.isMainHero);
          if (ally.rage >= 100 && ld.ult) {
            sk = window.getSkillById(ld.ult, ally.hero_key);
            ally.rage = 0;
          } else {
            for (let s = 0; s < 3; s++) {
              if (ld.slots[s] && ally.cd[s] === 0) {
                sk = window.getSkillById(ld.slots[s], ally.hero_key);
                if (sk) { ally.cd[s] = sk.cd || 2; break; }
              }
            }
          }
        }

        const targets = window.resolveMagicTargets
          ? window.resolveMagicTargets(sk ? sk.target : 'single', battleState.enemies)
          : [battleState.enemies.find(e => e.hp > 0)].filter(Boolean);

        const title = sk ? sk.name : 'Обычный удар';
        if (sk) showSkillBanner(ally.name + ': ' + title);

        let total = 0;
        for (const t of targets) {
          let dmg = Math.floor(ally.atk * (sk ? sk.mult : 1.0) * (0.9 + Math.random() * 0.25));
          if (t.armorBreak > 0) dmg = Math.floor(dmg * 1.35);
          t.hp = Math.max(0, t.hp - dmg);
          total += dmg;
          if (sk?.effect === 'burn' || sk?.effect === 'burn_heavy') t.burn = 2;
          if (sk?.effect === 'freeze') t.freeze = 1;
          if (sk?.effect === 'armor_break') t.armorBreak = 2;
        }

        if (sk?.effect === 'heal_ally') {
          const low = battleState.allies.filter(a => a.hp > 0).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp)).at(0);
          if (low) low.hp = Math.min(low.maxHp, low.hp + Math.floor(ally.atk * 0.9));
        } else if (sk?.effect === 'heal_team') {
          battleState.allies.forEach(a => { if (a.hp > 0) a.hp = Math.min(a.maxHp, a.hp + Math.floor(ally.atk * 0.6)); });
        } else if (sk?.effect === 'shield' || sk?.effect === 'shield_team') {
          ally.shield = 1;
        }

        log(ally.name + ' [' + title + '] -> ' + total + ' урона');
        renderArena();
        if (!instantFinish) await sleep(350);
        if (!battleState.enemies.some(e => e.hp > 0)) { await finishBattle(true); return; }
      }

      for (const en of battleState.enemies) {
        if (!battleState || battleState.over || en.hp <= 0) continue;
        if (en.burn > 0) { en.hp = Math.max(0, en.hp - Math.floor(en.maxHp * 0.08)); en.burn--; if (en.hp <= 0) { renderArena(); continue; } }
        if (en.armorBreak > 0) en.armorBreak--;
        if (en.freeze > 0) { en.freeze--; log(en.name + ' заморожен!'); continue; }

        const alive = battleState.allies.filter(a => a.hp > 0);
        if (!alive.length) { await finishBattle(false); return; }

        const front = alive.filter(a => a.slot < 2);
        const mid = alive.filter(a => a.slot === 2 || a.slot === 3);
        const pool = front.length ? front : (mid.length ? mid : alive);
        const target = pool[rnd(0, pool.length - 1)];

        let eDmg = Math.floor(en.atk * (0.85 + Math.random() * 0.3));
        if (target.shield > 0) { eDmg = Math.floor(eDmg * 0.4); target.shield = 0; }
        target.hp = Math.max(0, target.hp - eDmg);

        log(en.name + ' -> ' + target.name + ': -' + eDmg);
        renderArena();
        if (!instantFinish) await sleep(280);
        if (!battleState.allies.some(a => a.hp > 0)) { await finishBattle(false); return; }
      }
    }
  }

  async function finishBattle(won) {
    if (!battleState) return;
    battleState.over = true;
    const q = battleState.quest;
    const p = window.currentPlayer;
    const newEnergy = Math.max(0, p.energy - q.energy);
    let newXp = p.xp, newLevel = p.level, newGold = p.gold;
    if (won) {
      newXp += q.xp;
      newGold += q.gold;
      while (newXp >= newLevel * 100) { newXp -= newLevel * 100; newLevel++; }
    }
    await window.db.from('players').update({ energy: newEnergy, xp: newXp, level: newLevel, gold: newGold, last_seen: new Date().toISOString() }).eq('id', window.currentUser.id);

    let dropTxt = '';
    if (won && typeof addRewardsToPlayer === 'function') {
      const isBoss = q.id === 'q4' || q.id === 'q5';
      const loot = [{ id: 'magic_ore', name: '💎 Магический осколок', rarity: 'common', qty: 1, desc: 'Добыча за победу' }];
      if (isBoss) loot.push({ id: 'boss_relic', name: '👑 Реликвия Босса', rarity: 'epic', qty: 1, desc: 'Трофей за победу над боссом' });
      await addRewardsToPlayer({ items: loot });
      dropTxt = isBoss ? ' + 💎 и 👑 в 🎒!' : ' + 💎 в 🎒!';
    }

    document.getElementById('battleResult').style.display = 'flex';
    document.getElementById('battleResultText').textContent = won ? '🏆 ПОБЕДА!' : '💀 ПОРАЖЕНИЕ';
    document.getElementById('battleResultRewards').textContent = won
      ? '+' + q.gold + ' 💰, +' + q.xp + ' XP, -' + q.energy + ' ⚡' + dropTxt
      : 'Награда не получена. -' + q.energy + ' ⚡';
    if (window.refreshPlayer) await window.refreshPlayer();
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const m = (btn.getAttribute('onclick') || '').match(/doQuest\(['"]([^'"]+)['"]\)/);
    if (m) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const quest = (window.QUESTS || []).find(x => x.id === m[1]);
      if (quest) startBattle(quest);
    }
  }, true);

  setInterval(injectEnergyButton, 3000);
})();
