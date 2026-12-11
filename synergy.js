(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  function detectSynergies(heroes) {
    const top4 = heroes.slice(0, 4);
    const keys = top4.map(h => h.hero_key || '');
    const names = top4.map(h => (h.name || '').toLowerCase());
    const active = [];

    const hasFire = keys.includes('flame_dragon') || names.some(n => n.includes('огнен') || n.includes('феникс'));
    const hasIce = keys.includes('ice_make') || names.some(n => n.includes('ледян'));
    const hasShadow = keys.includes('shadow') || names.some(n => n.includes('тен'));
    const hasStar = keys.includes('celestial') || names.some(n => n.includes('звёзд') || n.includes('звезд'));
    const dragonCount = names.filter(n => n.includes('дракон')).length;

    if (top4.length >= 4) {
      active.push({ title: '🛡️ Единство Гильдии (4/4)', desc: 'Полный боевой состав отряда', bonus: 50 });
    }
    if (dragonCount >= 2) {
      active.push({ title: '🐉 Стая Убийц Драконов', desc: '2+ мага драконьей магии в отряде', bonus: 85 });
    }
    if (hasFire && hasIce) {
      active.push({ title: '🔥❄️ Пламя и Лёд', desc: 'Соперничество Огня и Льда усиливает команду', bonus: 65 });
    }
    if (hasShadow && hasStar) {
      active.push({ title: '🌌 Затмение Звёзд', desc: 'Баланс Тьмы и Звёздного света', bonus: 75 });
    }

    return active;
  }

  async function renderSynergyPanel() {
    const heroesScreen = document.getElementById('screenHeroes') || document.getElementById('heroesList')?.parentElement;
    if (!heroesScreen || !window.currentUser) return;

    let box = document.getElementById('squadSynergyBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'squadSynergyBox';
      box.style.cssText = 'margin-bottom:12px;';
      const multBar = document.getElementById('upgradeMultBar');
      const list = document.getElementById('heroesList');
      if (multBar) heroesScreen.insertBefore(box, multBar);
      else if (list) heroesScreen.insertBefore(box, list);
      else heroesScreen.insertBefore(box, heroesScreen.firstChild);
    }

    if (box.dataset.loading === '1') return;
    box.dataset.loading = '1';

    const { data: heroes } = await window.db.from('heroes')
      .select('*')
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true)
      .order('power', { ascending: false });

    box.dataset.loading = '0';
    const list = heroes || [];
    const synergies = detectSynergies(list);
    const totalBonus = synergies.reduce((s, x) => s + x.bonus, 0);

    const claimKey = 'ft_syn_claimed_' + window.currentUser.id + '_' + totalBonus;
    const alreadyClaimed = totalBonus > 0 && localStorage.getItem(claimKey) === '1';

    if (!synergies.length) {
      box.innerHTML =
        '<div class="card" style="border:1px solid rgba(126,206,253,0.3);background:#141a3d;">' +
          '<div style="font-size:13px;font-weight:700;color:#7ecefd;">✨ Резонанс Отряда не активен</div>' +
          '<div style="font-size:12px;color:#8b92b8;margin-top:3px;">Призовите больше магов (Огонь + Лёд, Драконы или отряд из 4 магов), чтобы открыть командные баффы!</div>' +
        '</div>';
      return;
    }

    const itemsHtml = synergies.map(s =>
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:12px;">' +
        '<div><b style="color:#f5d76e;">' + s.title + '</b><div style="color:#8b92b8;font-size:11px;">' + s.desc + '</div></div>' +
        '<span style="color:#2ecc71;font-weight:800;">+' + s.bonus + ' ⚔️</span>' +
      '</div>'
    ).join('');

    box.innerHTML =
      '<div class="card" style="border:1.5px solid #7ecefd;background:linear-gradient(180deg,#122245,#141a3d);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<div style="font-size:14px;font-weight:800;color:#7ecefd;">✨ Активный Резонанс Отряда</div>' +
          '<span class="badge badge-epic">Бонус: +' + totalBonus + ' мощи</span>' +
        '</div>' +
        '<div style="margin-bottom:8px;">' + itemsHtml + '</div>' +
        '<button class="btn-sm btn-blue" style="width:100%;padding:9px;font-weight:800;" ' + (alreadyClaimed ? 'disabled' : '') + ' onclick="window.activateSquadSynergy(' + totalBonus + ')">' +
          (alreadyClaimed ? '✅ Резонанс применён к отряду' : '⚡ Активировать бонус (+' + totalBonus + ' мощи всем магам)') +
        '</button>' +
      '</div>';
  }

  window.activateSquadSynergy = async function (bonus) {
    if (!window.currentUser || bonus <= 0) return;
    const claimKey = 'ft_syn_claimed_' + window.currentUser.id + '_' + bonus;
    if (localStorage.getItem(claimKey) === '1') return window.showToast('Этот резонанс уже активирован!');

    const { data: heroes } = await window.db.from('heroes')
      .select('*')
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true)
      .order('power', { ascending: false })
      .limit(4);

    if (!heroes || !heroes.length) return;
    for (const h of heroes) {
      await window.db.from('heroes').update({ power: h.power + bonus }).eq('id', h.id);
    }

    localStorage.setItem(claimKey, '1');
    window.showToast('✨ Резонанс активирован! Все 4 мага получили +' + bonus + ' мощи!');
    renderSynergyPanel();

    const tabHeroes = Array.from(document.querySelectorAll('button, div')).find(el => el.textContent && el.textContent.trim().includes('Отряд'));
    if (tabHeroes) tabHeroes.click();
  };

  setInterval(() => {
    const heroesScreen = document.getElementById('screenHeroes');
    if (heroesScreen && heroesScreen.style.display !== 'none') {
      renderSynergyPanel();
    }
  }, 1500);
})();
