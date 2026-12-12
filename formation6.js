(function () {
  'use strict';

  const SLOT_META = [
    { idx: 0, title: '1. Передний ряд (❤️ ОЗ)' },
    { idx: 1, title: '2. Передний ряд (❤️ ОЗ)' },
    { idx: 2, title: '3. Центр (👑 Только Главный)' },
    { idx: 3, title: '4. Второй круг (🌪️ Ветер / 💧 Вода)' },
    { idx: 4, title: '5. Тыл (🪨 Земля / 🔥 Огонь)' },
    { idx: 5, title: '6. Тыл (🪨 Земля / 🔥 Огонь)' }
  ];

  window.getMainHeroSlot = function () {
    const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 'guest';
    const saved = localStorage.getItem('fg_main_slot_' + uid);
    return saved !== null ? Number(saved) : 2;
  };

  window.setMainHeroSlot = function (slotIdx) {
    const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 'guest';
    localStorage.setItem('fg_main_slot_' + uid, String(slotIdx));
    renderMainHeroBanner();
    if (typeof window.showToast === 'function') {
      window.showToast('👑 Позиция Главного Героя: ' + SLOT_META[slotIdx].title);
    }
  };

    function renderMainHeroBanner() {
    const container = document.getElementById('mainHeroFormationCard');
    if (!container) return;
    const p = window.currentPlayer;
    const curSlot = window.getMainHeroSlot();
    const heroName = p ? p.username : 'Главный Герой';
    const heroLvl = p ? (p.level || 1) : 1;

    const mc = (typeof window.getMainHeroProfile === 'function') ? window.getMainHeroProfile() : null;
    const clsName = mc ? mc.className : '🐉 Убийца Драконов';
    const portrait = mc ? mc.portrait : 'IMG_2709.webp';

    const options = SLOT_META.map(s =>
      `<option value="${s.idx}" ${s.idx === curSlot ? 'selected' : ''}>${s.title}</option>`
    ).join('');

    container.innerHTML = `
      <div class="card" style="border:2px solid #f5d76e;background:linear-gradient(135deg,#1d1442,#2a0e24);margin-bottom:12px;">
        <div class="card-row" style="margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${portrait}" style="width:52px;height:52px;border-radius:12px;border:2px solid #f5d76e;object-fit:cover;">
            <div>
              <div class="card-title" style="color:#f5d76e;margin:0;">👑 ${heroName} (${heroLvl} ур.)</div>
              <div style="font-size:12px;color:#7ecefd;font-weight:700;">${clsName}</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <button class="btn-sm btn-gold" onclick="if(window.openHeroMagicModal) window.openHeroMagicModal('flame_dragon', '${heroName}', true)">📖 Магия</button>
            <button class="btn-sm btn-purple" style="font-size:11px;padding:5px 8px;" onclick="if(window.openHeroCreatorModal) window.openHeroCreatorModal()">🎭 Класс</button>
          </div>
        </div>
        <div style="font-size:11px;color:#8b92b8;margin-bottom:4px;">Позиция Главного Героя в строю:</div>
        <select onchange="window.setMainHeroSlot(Number(this.value))" style="width:100%;padding:9px;border-radius:8px;background:#0a0e27;color:#f5d76e;border:1px solid #d4af37;font-weight:700;font-size:13px;">
          ${options}
        </select>
      </div>`;
  }
  }

  setInterval(() => {
    const targetParent = document.getElementById('heroesList')?.parentElement;
    if (targetParent && !document.getElementById('mainHeroFormationCard')) {
      const div = document.createElement('div');
      div.id = 'mainHeroFormationCard';
      targetParent.insertBefore(div, targetParent.firstChild);
      renderMainHeroBanner();
    }
  }, 800);
})();
