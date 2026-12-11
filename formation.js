(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.db) return;

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MAX_SLOTS = 5;

  function getFormationKey() {
    return 'ft_formation_ids_' + (window.currentUser ? window.currentUser.id : 'guest');
  }

  function getSavedIds() {
    try {
      const raw = localStorage.getItem(getFormationKey());
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.map(Number) : [];
    } catch (e) {
      return [];
    }
  }

  function saveIds(ids) {
    localStorage.setItem(getFormationKey(), JSON.stringify(ids.slice(0, MAX_SLOTS)));
  }

  // Перехват запросов к таблице heroes (бой, арена, башня, РБ),
  // чтобы в бой всегда шли именно выбранные 5 героев из Строя
  function patchHeroesQuery() {
    if (!window.db || window.db._formationPatched) return;
    const origFrom = window.db.from.bind(window.db);
    window.db.from = function (table) {
      const builder = origFrom(table);
      if (table !== 'heroes') return builder;

      const origSelect = builder.select.bind(builder);
      builder.select = function () {
        const q = origSelect.apply(this, arguments);
        const origLimit = q.limit ? q.limit.bind(q) : null;
        if (origLimit) {
          q.limit = function (n) {
            if (n === 4) {
              const selectedIds = getSavedIds();
              if (selectedIds.length > 0 && window.currentUser) {
                return origFrom('heroes')
                  .select('*')
                  .eq('player_id', window.currentUser.id)
                  .in('id', selectedIds);
              }
              return origLimit(MAX_SLOTS);
            }
            return origLimit(n);
          };
        }
        return q;
      };
      return builder;
    };
    window.db._formationPatched = true;
  }

  // Создаём отдельный экран Строя и отдельную кнопку в нижнем меню
  function setupSeparateFormationTab() {
    const guildScreen = document.getElementById('screenGuild');
    const nav = document.querySelector('nav, .bottom-nav, #bottomNav');
    if (!guildScreen || !nav || document.getElementById('tabFormationBtn')) return;

    // 1. Создаём отдельный экран #screenFormation
    const mainContainer = guildScreen.parentElement || document.body;
    let formScreen = document.getElementById('screenFormation');
    if (!formScreen) {
      formScreen = document.createElement('div');
      formScreen.id = 'screenFormation';
      formScreen.style.cssText = 'display:none;padding-bottom:80px;';
      formScreen.innerHTML = '<div id="customFormationBlock"></div>';
      mainContainer.appendChild(formScreen);
    }

    // 2. Переименовываем кнопку заданий обратно в «Задания»
    const buttons = Array.from(nav.querySelectorAll('button')).filter(b => b.id !== 'tabArenaBtn');
    if (buttons[1]) {
      buttons[1].innerHTML = '<div style="font-size:18px;">📜</div><div style="font-size:10px;">Задания</div>';
    }

    // 3. Добавляем отдельную 5-ю кнопку «Строй» в нижнее меню
    const btn = document.createElement('button');
    btn.id = 'tabFormationBtn';
    btn.className = buttons[0] ? buttons[0].className : 'nav-btn';
    btn.innerHTML = '<div style="font-size:18px;">🛡️</div><div style="font-size:10px;">Строй</div>';
    btn.onclick = openFormationScreen;

    // Вставляем «Строй» сразу после кнопки «Персонаж»
    if (buttons[0] && buttons[0].nextSibling) {
      nav.insertBefore(btn, buttons[0].nextSibling);
    } else {
      nav.appendChild(btn);
    }

    // Делаем шрифт в нижнем меню компактным, чтобы 5 кнопок ровно помещались на iPhone
    Array.from(nav.querySelectorAll('button')).forEach(b => {
      if (b.style.display !== 'none') {
        b.style.paddingLeft = '2px';
        b.style.paddingRight = '2px';
        const lbl = b.querySelector('div:last-child');
        if (lbl) lbl.style.fontSize = '10px';
      }
    });

    // Скрываем экран Строя при нажатии на любую другую нижнюю или верхнюю кнопку
    document.addEventListener('click', e => {
      const clickedBtn = e.target.closest('button');
      if (!clickedBtn || clickedBtn.id === 'tabFormationBtn') return;
      if (clickedBtn.closest('nav, .bottom-nav, #bottomNav, #topEventsNav')) {
        formScreen.style.display = 'none';
        btn.classList.remove('active');
      }
    });
  }

  function openFormationScreen() {
    document.querySelectorAll('[id^="screen"]').forEach(s => { s.style.display = 'none'; });
    document.querySelectorAll('nav button, .bottom-nav button, #bottomNav button').forEach(b => b.classList.remove('active'));
    const scr = document.getElementById('screenFormation');
    const btn = document.getElementById('tabFormationBtn');
    if (scr) scr.style.display = 'block';
    if (btn) btn.classList.add('active');
    renderFormationPanel();
  }

  async function renderFormationPanel() {
    const box = document.getElementById('customFormationBlock');
    if (!box || !window.currentUser) return;

    if (box.dataset.loading === '1') return;
    box.dataset.loading = '1';

    const { data: heroes } = await window.db.from('heroes')
      .select('*')
      .eq('player_id', window.currentUser.id)
      .eq('is_unlocked', true)
      .order('power', { ascending: false });

    box.dataset.loading = '0';
    const allHeroes = heroes || [];
    if (!allHeroes.length) {
      box.innerHTML = '<div class="card"><div class="card-desc">У вас пока нет открытых магов.</div></div>';
      return;
    }

    let selectedIds = getSavedIds().filter(id => allHeroes.some(h => h.id === id));
    if (!selectedIds.length) {
      selectedIds = allHeroes.slice(0, MAX_SLOTS).map(h => h.id);
      saveIds(selectedIds);
    }

    const activeHeroes = selectedIds.map(id => allHeroes.find(h => h.id === id)).filter(Boolean);
    const totalPower = activeHeroes.reduce((s, h) => s + h.power, 0);

    let slotsHtml = '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-bottom:12px;">';
    for (let i = 0; i < MAX_SLOTS; i++) {
      const h = activeHeroes[i];
      if (h) {
        const icon = (h.name || '🧙').trim().split(' ')[0];
        slotsHtml +=
          '<div onclick="window.toggleHeroInFormation(' + h.id + ')" style="background:linear-gradient(180deg,#232d66,#141a3d);border:1.5px solid #f5d76e;border-radius:10px;padding:6px 3px;text-align:center;cursor:pointer;">' +
            '<div style="font-size:20px;">' + esc(icon) + '</div>' +
            '<div style="font-size:9px;color:#fff;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">' + esc(h.name.replace(icon, '').trim() || h.name) + '</div>' +
            '<div style="font-size:9px;color:#f5d76e;">⚔️' + h.power + '</div>' +
            '<div style="font-size:8px;color:#ff6b6b;margin-top:2px;">✕ убрать</div>' +
          '</div>';
      } else {
        slotsHtml +=
          '<div style="background:rgba(10,14,39,0.7);border:1.5px dashed rgba(139,146,184,0.4);border-radius:10px;padding:6px 3px;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:76px;">' +
            '<div style="font-size:16px;color:#8b92b8;">+</div>' +
            '<div style="font-size:9px;color:#8b92b8;">Слот ' + (i + 1) + '</div>' +
          '</div>';
      }
    }
    slotsHtml += '</div>';

    const rosterHtml = allHeroes.map(h => {
      const inSquad = selectedIds.includes(h.id);
      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;margin-bottom:6px;border-radius:10px;background:' + (inSquad ? 'rgba(212,175,55,0.16)' : 'rgba(20,26,61,0.85)') + ';border:1px solid ' + (inSquad ? '#f5d76e' : 'rgba(255,255,255,0.08)') + ';">' +
        '<div style="min-width:0;flex:1;padding-right:8px;">' +
          '<div style="font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(h.name) + '</div>' +
          '<div style="font-size:11px;color:#8b92b8;">Ур. ' + h.level + ' · ⚔️ Мощь: ' + h.power + '</div>' +
        '</div>' +
        '<button class="btn-sm ' + (inSquad ? 'btn-crimson' : 'btn-gold') + '" style="padding:6px 12px;font-size:11px;flex-shrink:0;" onclick="window.toggleHeroInFormation(' + h.id + ')">' +
          (inSquad ? 'Убрать' : 'В строй') +
        '</button>' +
      '</div>';
    }).join('');

    box.innerHTML =
      '<h2 class="section-title">🛡️ Боевой Строй (' + activeHeroes.length + ' / ' + MAX_SLOTS + ')</h2>' +
      '<div class="card" style="border:1.5px solid #d4af37;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<span style="font-size:12px;color:#8b92b8;">Выберите до 5 магов в команду:</span>' +
          '<span style="font-size:12px;font-weight:800;color:#f5d76e;">Мощь строя: ⚔️ ' + totalPower + '</span>' +
        '</div>' +
        slotsHtml +
        '<div style="font-size:11px;color:#8b92b8;margin-bottom:8px;text-transform:uppercase;">Ваши маги:</div>' +
        '<div>' + rosterHtml + '</div>' +
      '</div>';
  }

  window.toggleHeroInFormation = function (heroId) {
    if (!window.currentUser) return;
    let ids = getSavedIds();
    if (ids.includes(heroId)) {
      if (ids.length <= 1) return window.showToast('В строю должен быть хотя бы 1 маг!');
      ids = ids.filter(id => id !== heroId);
      saveIds(ids);
      window.showToast('Маг убран из строя');
    } else {
      if (ids.length >= MAX_SLOTS) return window.showToast('В строю максимум ' + MAX_SLOTS + ' героев!');
      ids.push(heroId);
      saveIds(ids);
      window.showToast('✅ Маг поставлен в строй!');
    }
    renderFormationPanel();
  };

  setInterval(() => {
    patchHeroesQuery();
    setupSeparateFormationTab();
  }, 800);
})();
