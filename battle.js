(function () {
  'use strict';

  if (typeof window === 'undefined') return;
  if (!window.db) { console.warn('battle.js: db не найден'); return; }

  const ULTIMATES = {
    flame_dragon: '🔥 Рёв Огненного Дракона!',
    ice_make: '❄️ Ледяная Стена!',
    celestial: '⭐ Звёздный Взрыв!',
    requip: '🗡️ Клинок Перевоплощения!',
    titan: '🪨 Титанический Удар!',
    shadow: '🌑 Тень Пожирателя!',
    lightning: '⚡ Гром Дракона!',
    phoenix: '🦅 Пламя Феникса!',
    nature: '🌿 Гнев Природы!',
    water: '💧 Водоворот Бездны!'
  };
  const HERO_EMOJI = {
    flame_dragon: '🔥', ice_make: '❄️', celestial: '⭐', requip: '🗡️',
    titan: '🪨', shadow: '🌑', lightning: '⚡', phoenix: '🦅',
    nature: '🌿', water: '💧'
  };
  const MONSTER_NAMES = ['🐺 Волк-мутант', '👹 Гоблин-воин', '🦂 Скорпион', '🐉 Молодой дракон', '💀 Скелет-маг', '🕷️ Гигантский паук'];
  const BOSS_NAMES = ['👺 Тёмный Лорд', '🐲 Древний Дракон', '💀 Король Мёртвых', '🦁 Гигантский Зверь', '🔥 Ифрит'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function rnd(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function injectEnergyButton() {
    const screen = document.getElementById('screenGuild');
    if (!screen || document.getElementById('energyRestoreBtn')) return;
    const wrap = document.createElement('div');
    wrap.id = 'energyRestoreWrap';
    wrap.style.cssText = 'margin-bottom:10px;';
    wrap.innerHTML = `<button id="energyRestoreBtn" class="btn btn-blue" style="padding:10px;font-size:13px;">⚡ Восстановить энергию (+50 ⚡ за 300 💰)</button>`;
    const first = screen.querySelector('h2.section-title');
    if (first && first.nextSibling) screen.insertBefore(wrap, first.nextSibling);
    else screen.insertBefore(wrap, screen.firstChild);
    document.getElementById('energyRestoreBtn').addEventListener('click', restoreEnergy);
    updateEnergyButtonVisibility();
  }

  function updateEnergyButtonVisibility() {
    const btn = document.getElementById('energyRestoreBtn');
    if (!btn) return;
    const p = window.currentPlayer;
    if (!p) { btn.style.display = 'none'; return; }
    const full = p.energy >= p.max_energy;
    btn.style.display = full ? 'none' : 'block';
    btn.disabled = full || p.gold < 300;
    btn.textContent = p.gold < 300 ? '⚡ Восстановить энергию (не хватает 💰)' : '⚡ Восстановить энергию (+50 ⚡ за 300 💰)';
  }

  async function restoreEnergy() {
    const p = window.currentPlayer;
    if (!p) return;
    if (p.gold < 300) { window.showToast('Нужно 300 золота 💰'); return; }
    if (p.energy >= p.max_energy) { window.showToast('Энергия уже полна'); return; }
    const newEnergy = Math.min(p.max_energy, p.energy + 50);
    const { error } = await window.db.from('players').update({ gold: p.gold - 300, energy: newEnergy }).eq('id', window.currentUser.id);
    if (error) { window.showToast('Ошибка восстановления'); return; }
    window.showToast('⚡ Энергия восстановлена!');
    if (typeof window.refreshPlayer === 'function') await window.refreshPlayer();
    updateEnergyButtonVisibility();
  }

  let battleState = null;
  let speedMultiplier = 1;

  function ensureBattleModal() {
    if (document.getElementById('battleModal')) return;
    const modal = document.createElement('div');
    modal.id = 'battleModal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(5,8,20,0.96);display:none;flex-direction:column;padding:12px;padding-top:max(12px,env(safe-area-inset-top));padding-bottom:max(12px,env(safe-area-inset-bottom));overflow-y:auto;font-family:-apple-system,sans-serif;color:#e8e8f0;';
    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-shrink:0;">
        <div id="battleTitle" style="font-size:17px;font-weight:800;color:#f5d76e;">⚔️ Бой</div>
        <div style="display:flex;gap:8px;">
          <button id="battleSpeedBtn" style="background:#222a5c;border:1px solid #d4af37;color:#f5d76e;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;">Скорость x1</button>
          <button id="battleCloseBtn" style="background:transparent;border:1px solid #c72e42;color:#c72e42;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;display:none;">✕</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr;gap:10px;flex-shrink:0;">
        <div>
          <div style="font-size:11px;color:#8b92b8;margin-bottom:6px;">🛡️ Ваш отряд</div>
          <div id="battleAllies" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;"></div>
        </div>
        <div>
          <div style="font-size:11px;color:#8b92b8;margin-bottom:6px;">👹 Противник</div>
          <div id="battleEnemy"></div>
        </div>
      </div>
      <div id="battleLog" style="flex:1;min-height:110px;margin-top:10px;background:#141a3d;border:1px solid rgba(212,175,55,0.25);border-radius:10px;padding:10px;overflow-y:auto;font-size:12px;line-height:1.5;"></div>
      <div id="battleResult" style="display:none;margin-top:10px;padding:14px;border-radius:12px;background:#1a2148;border:2px solid #d4af37;text-align:center;">
        <div id="battleResultText" style="font-size:16px;font-weight:800;margin-bottom:10px;"></div>
        <div id="battleResultRewards" style="font-size:13px;color:#8b92b8;margin-bottom:12px;"></div>
        <button id="battleResultClose" class="btn btn-gold" style="width:100%;padding:12px;border-radius:8px;border:none;font-weight:800;">Закрыть</button>
      </div>`;
    document.body.appendChild(modal);
    document.getElementById('battleCloseBtn').addEventListener('click', closeBattle);
    document.getElementById('battleResultClose').addEventListener('click', closeBattle);
    document.getElementById('battleSpeedBtn').addEventListener('click', () => {
      speedMultiplier = speedMultiplier === 1 ? 2 : 1;
      document.getElementById('battleSpeedBtn').textContent = 'Скорость x' + speedMultiplier;
    });
  }

  function openBattleModal() {
    ensureBattleModal();
    document.getElementById('battleModal').style.display = 'flex';
    document.getElementById('battleResult').style.display = 'none';
    document.getElementById('battleLog').innerHTML = '';
    document.getElementById('battleCloseBtn').style.display = 'none';
    speedMultiplier = 1;
    document.getElementById('battleSpeedBtn').textContent = 'Скорость x1';
  }

  function closeBattle() {
    const m = document.getElementById('battleModal');
    if (m) m.style.display = 'none';
    battleState = null;
    if (typeof window.refreshPlayer === 'function') window.refreshPlayer();
    updateEnergyButtonVisibility();
    if (typeof window.renderQuests === 'function') window.renderQuests();
  }
  function renderAllies() {
    const el = document.getElementById('battleAllies');
    if (!battleState || !el) return;
    el.innerHTML = battleState.allies.map((a, i) => {
      const hpPct = Math.max(0, (a.hp / a.maxHp) * 100);
      const ragePct = Math.max(0, Math.min(100, a.rage));
      const dead = a.hp <= 0;
      return `<div id="ally-${i}" style="background:${dead ? '#1a1a1a' : '#1a2148'};border:1px solid ${dead ? '#333' : 'rgba(212,175,55,0.4)'};border-radius:10px;padding:8px;${dead ? 'opacity:0.45;' : ''};transition:transform 0.15s;">
        <div style="font-size:12px;font-weight:700;margin-bottom:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${a.emoji} ${esc(a.name)}</div>
        <div style="height:6px;background:#0a0e27;border-radius:3px;overflow:hidden;margin-bottom:3px;"><div style="height:100%;width:${hpPct}%;background:#e74c3c;transition:width 0.25s;"></div></div>
        <div style="font-size:10px;color:#8b92b8;">HP ${Math.max(0, a.hp)}/${a.maxHp}</div>
        <div style="height:4px;background:#0a0e27;border-radius:2px;overflow:hidden;margin-top:3px;"><div style="height:100%;width:${ragePct}%;background:#f39c12;transition:width 0.25s;"></div></div>
        <div style="font-size:9px;color:#f5d76e;margin-top:2px;">Ярость ${Math.floor(a.rage)}%</div>
      </div>`;
    }).join('');
  }

  function renderEnemy() {
    const el = document.getElementById('battleEnemy');
    if (!battleState || !el) return;
    const e = battleState.enemy;
    const hpPct = Math.max(0, (e.hp / e.maxHp) * 100);
    const dead = e.hp <= 0;
    el.innerHTML = `<div id="enemyCard" style="background:${dead ? '#1a1a1a' : '#2a0a1a'};border:2px solid ${dead ? '#333' : '#c72e42'};border-radius:12px;padding:12px;${dead ? 'opacity:0.45;' : ''};transition:transform 0.15s;">
      <div style="font-size:16px;font-weight:800;margin-bottom:6px;">${e.emoji} ${esc(e.name)}</div>
      <div style="height:10px;background:#0a0e27;border-radius:5px;overflow:hidden;margin-bottom:4px;"><div style="height:100%;width:${hpPct}%;background:#c72e42;transition:width 0.25s;"></div></div>
      <div style="font-size:11px;color:#8b92b8;">HP ${Math.max(0, e.hp)}/${e.maxHp} · ⚔️ ${e.atk}</div>
    </div>`;
  }

  function log(text) {
    const el = document.getElementById('battleLog');
    if (!el) return;
    const div = document.createElement('div');
    div.style.cssText = 'margin-bottom:4px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);';
    div.innerHTML = text;
    el.appendChild(div);
    el.scrollTop = el.scrollHeight;
  }

  function floatDamage(targetId, amount, color) {
    const target = document.getElementById(targetId);
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const div = document.createElement('div');
    div.textContent = '-' + amount;
    div.style.cssText = `position:fixed;left:${rect.left + rect.width / 2}px;top:${rect.top + rect.height / 3}px;color:${color || '#ff6b6b'};font-weight:900;font-size:22px;z-index:400;pointer-events:none;text-shadow:0 2px 6px rgba(0,0,0,0.9);transform:translate(-50%,0);animation:dmgFloat 0.9s ease-out forwards;`;
    if (!document.getElementById('dmgFloatStyle')) {
      const style = document.createElement('style');
      style.id = 'dmgFloatStyle';
      style.textContent = '@keyframes dmgFloat{0%{opacity:1;transform:translate(-50%,0) scale(1);}100%{opacity:0;transform:translate(-50%,-60px) scale(1.4);}}';
      document.head.appendChild(style);
    }
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 950);
  }

  function shake(targetId) {
    const t = document.getElementById(targetId);
    if (!t) return;
    t.style.transform = 'translateX(-5px)';
    setTimeout(() => { t.style.transform = 'translateX(5px)'; }, 80);
    setTimeout(() => { t.style.transform = ''; }, 160);
  }

  function flash() {
    const f = document.createElement('div');
    f.style.cssText = 'position:fixed;inset:0;background:radial-gradient(circle,rgba(255,200,50,0.6),transparent 70%);z-index:350;pointer-events:none;opacity:1;transition:opacity 0.5s;';
    document.body.appendChild(f);
    setTimeout(() => { f.style.opacity = '0'; }, 50);
    setTimeout(() => f.remove(), 600);
  }

  async function startBattle(quest) {
    if (!window.currentUser || !window.currentPlayer) { window.showToast('Профиль не загружен'); return; }
    if (window.currentPlayer.energy < quest.energy) { window.showToast('Недостаточно энергии ⚡'); return; }
    openBattleModal();
    document.getElementById('battleTitle').textContent = '⚔️ ' + quest.name;
    log('🔄 Загрузка отряда...');
    const { data: heroes, error } = await window.db.from('heroes').select('*').eq('player_id', window.currentUser.id).eq('is_unlocked', true).order('power', { ascending: false }).limit(4);
    if (error || !heroes || !heroes.length) { log('❌ Нет доступных магов!'); return; }
    const allies = heroes.map(h => ({ id: h.id, hero_key: h.hero_key, name: h.name, emoji: HERO_EMOJI[h.hero_key] || '🧙', maxHp: Math.max(50, h.power * 4), hp: Math.max(50, h.power * 4), atk: h.power, rage: 0 }));
    const isBoss = quest.id === 'q4' || quest.id === 'q5';
    const enemyMaxHp = Math.floor((quest.gold + quest.xp * 2) * (isBoss ? 1.4 : 1.0));
    const enemy = { name: isBoss ? BOSS_NAMES[rnd(0, BOSS_NAMES.length - 1)] : MONSTER_NAMES[rnd(0, MONSTER_NAMES.length - 1)], emoji: isBoss ? '👑' : '👹', maxHp: Math.max(120, enemyMaxHp), hp: Math.max(120, enemyMaxHp), atk: Math.max(8, Math.floor(quest.gold / 12 + rnd(5, 20))) };
    battleState = { quest, allies, enemy, over: false };
    log(`⚔️ Бой начался! ${isBoss ? '🔥 БОСС' : 'Враг'}: ${enemy.emoji} ${esc(enemy.name)}`);
    renderAllies();
    renderEnemy();
    await sleep(600 / speedMultiplier);
    battleLoop();
  }

  async function battleLoop() {
    if (!battleState) return;
    while (!battleState.over) {
      for (let i = 0; i < battleState.allies.length; i++) {
        if (battleState.over) return;
        const ally = battleState.allies[i];
        if (ally.hp <= 0) continue;
        if (battleState.enemy.hp <= 0) break;
        ally.rage = Math.min(100, ally.rage + 35);
        const ultReady = ally.rage >= 100;
        let dmg = ally.atk + rnd(0, Math.floor(ally.atk * 0.3));
        let ultimateText = '';
        if (ultReady) {
          dmg = Math.floor(dmg * 2.2);
          ally.rage = 0;
          ultimateText = ULTIMATES[ally.hero_key] || '💥 Ультимативный удар!';
          flash();
        }
        battleState.enemy.hp -= dmg;
        renderAllies();
        renderEnemy();
        shake('enemyCard');
        floatDamage('enemyCard', dmg, ultReady ? '#f5d76e' : '#ff6b6b');
        if (ultimateText) {
          log(`<b style="color:#f5d76e;">✨ ${esc(ally.name)}: ${esc(ultimateText)}</b> — <b style="color:#ff6b6b;">${dmg}</b> урона!`);
          await sleep(550 / speedMultiplier);
        } else {
          log(`${ally.emoji} ${esc(ally.name)} → ${dmg} урона`);
          await sleep(400 / speedMultiplier);
        }
        if (battleState.enemy.hp <= 0) {
          battleState.enemy.hp = 0;
          renderEnemy();
          log(`<b style="color:#2ecc71;">🎉 ${esc(battleState.enemy.name)} повержен!</b>`);
          await finishBattle(true);
          return;
        }
        await sleep(250 / speedMultiplier);
      }
      if (battleState.over) return;
      const aliveAllies = battleState.allies.filter(a => a.hp > 0);
      if (!aliveAllies.length) { await finishBattle(false); return; }
      const targetIdx = battleState.allies.indexOf(aliveAllies[rnd(0, aliveAllies.length - 1)]);
      const target = battleState.allies[targetIdx];
      const enemyDmg = battleState.enemy.atk + rnd(0, Math.floor(battleState.enemy.atk * 0.3));
      target.hp = Math.max(0, target.hp - enemyDmg);
      renderAllies();
      shake('ally-' + targetIdx);
      floatDamage('ally-' + targetIdx, enemyDmg, '#ff6b6b');
      log(`${battleState.enemy.emoji} ${esc(battleState.enemy.name)} → ${esc(target.name)}: <b style="color:#ff6b6b;">${enemyDmg}</b> урона`);
      if (target.hp <= 0) log(`<b style="color:#c72e42;">💀 ${esc(target.name)} пал в бою!</b>`);
      await sleep(600 / speedMultiplier);
      if (battleState.allies.every(a => a.hp <= 0)) { await finishBattle(false); return; }
    }
  }

    async function finishBattle(won) {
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
    if (won && newLevel > p.level) log(`<b style="color:#f5d76e;">🎉 Новый уровень: ${newLevel}!</b>`);

    let dropText = '';
    if (won && typeof addRewardsToPlayer === 'function') {
      const isBoss = q.id === 'q4' || q.id === 'q5';
      const loot = [
        { id: 'magic_ore', name: '💎 Магический осколок', rarity: 'common', qty: 1, desc: 'Добыча за выполнение задания' }
      ];
      if (isBoss) {
        loot.push({ id: 'boss_relic', name: '👑 Реликвия Босса', rarity: 'epic', qty: 1, desc: 'Редкий трофей за победу над сильным врагом' });
      }
      await addRewardsToPlayer({ items: loot });
      dropText = isBoss ? '<br><span style="color:#d6a2ff;">🎒 В рюкзак: 💎 Магический осколок и 👑 Реликвия Босса!</span>' : '<br><span style="color:#7ecefd;">🎒 В рюкзак: 💎 Магический осколок!</span>';
    }

    const resultBox = document.getElementById('battleResult');
    if (resultBox) resultBox.style.display = 'block';
    document.getElementById('battleResultText').innerHTML = won ? '<span style="color:#2ecc71;">🏆 ПОБЕДА!</span>' : '<span style="color:#ff6b6b;">💀 ПОРАЖЕНИЕ</span>';
    document.getElementById('battleResultRewards').innerHTML = won ? `💰 +${q.gold} золота &nbsp; ✨ +${q.xp} XP &nbsp; ⚡ -${q.energy} энергии${dropText}` : `Награда не получена. ⚡ -${q.energy} энергии`;
    document.getElementById('battleCloseBtn').style.display = 'inline-block';
    if (typeof window.refreshPlayer === 'function') await window.refreshPlayer();
    updateEnergyButtonVisibility();
  }

  function init() {
    injectEnergyButton();
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('button');
      if (!btn) return;
      const oc = btn.getAttribute('onclick') || '';
      const m = oc.match(/doQuest\(['"]([^'"]+)['"]\)/);
      if (m) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const quest = (window.QUESTS || []).find(x => x.id === m[1]);
        if (quest) startBattle(quest);
      }
    }, true);
    updateEnergyButtonVisibility();
    setInterval(() => { injectEnergyButton(); updateEnergyButtonVisibility(); }, 3000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
