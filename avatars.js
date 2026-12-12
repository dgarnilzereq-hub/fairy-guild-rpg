(function () {
  'use strict';

  // Полный список картинок всех 10 героев
  const HERO_ART = [
    { key: 'flame_dragon', match: ['Огненный Убийца', '🔥'], img: 'IMG_2709.webp', border: '#ff4b2b' },
    { key: 'ice_make',     match: ['Ледяной Маг', '❄'],       img: 'IMG_2710.jpeg', border: '#00c6ff' },
    { key: 'celestial',    match: ['Небесный Маг', '⭐'],      img: 'IMG_2712.jpeg', border: '#ffd200' },
    { key: 'requip',       match: ['Перевоплощения', '🗡'],    img: 'IMG_2713.webp', border: '#c31432' },
    { key: 'titan',        match: ['Титан-Маг', '🪨'],         img: 'IMG_2711.webp', border: '#9bc5c3' },
    { key: 'shadow',       match: ['Маг Теней', '🌑'],         img: 'IMG_2714.webp', border: '#8e44ad' },
    { key: 'lightning',    match: ['Громовой Убийца', '⚡'],   img: 'IMG_2716.webp', border: '#9b59b6' },
    { key: 'phoenix',      match: ['Маг Феникса', '🦅'],       img: 'IMG_2717.webp', border: '#f39c12' },
    { key: 'nature',       match: ['Друид Природы', '🌿'],     img: 'IMG_2715.webp', border: '#2ecc71' },
    { key: 'water',        match: ['Водный Маг', '💧'],        img: 'IMG_2718.png',  border: '#3498db' }
  ];

  function findArt(text) {
    if (!text) return null;
    return HERO_ART.find(h => h.img && h.match.some(m => text.includes(m))) || null;
  }

  function createPortraitEl(art, size) {
    const wrap = document.createElement('div');
    wrap.style.cssText = `width:${size}px;height:${size}px;border-radius:12px;overflow:hidden;border:2px solid ${art.border};box-shadow:0 0 12px ${art.border}66;flex-shrink:0;background:#141a3d;display:flex;align-items:center;justify-content:center;`;
    
    const img = document.createElement('img');
    img.src = art.img;
    img.alt = art.key;
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
    img.onerror = () => { wrap.style.display = 'none'; };
    
    wrap.appendChild(img);
    return wrap;
  }

  function applyAnimeAvatars() {
    document.querySelectorAll('#heroesList .card-row, #summonResult .card').forEach(card => {
      if (card.dataset.artApplied) return;
      const titleEl = card.querySelector('.card-title');
      if (!titleEl) return;

      const art = findArt(titleEl.textContent);
      if (!art) return;

      const oldBox = card.firstElementChild;
      if (oldBox && !oldBox.querySelector('.card-title') && oldBox.tagName === 'DIV' && oldBox.style.marginRight === '10px') {
        oldBox.remove();
      }

      if (card.classList.contains('card-row')) {
        const portrait = createPortraitEl(art, 56);
        portrait.style.marginRight = '10px';
        card.insertBefore(portrait, card.firstChild);
      } else {
        const emojiDiv = card.querySelector('div[style*="font-size:44px"]');
        if (emojiDiv) {
          const portrait = createPortraitEl(art, 84);
          portrait.style.margin = '0 auto 8px';
          emojiDiv.replaceWith(portrait);
        }
      }
      card.dataset.artApplied = '1';
    });

    document.querySelectorAll('#battleAllies > div').forEach(box => {
      if (box.dataset.artApplied) return;
      const nameDiv = box.firstElementChild;
      if (!nameDiv) return;

      const art = findArt(nameDiv.textContent);
      if (!art) return;

      const portrait = createPortraitEl(art, 38);
      portrait.style.marginBottom = '4px';
      box.insertBefore(portrait, nameDiv);
      box.dataset.artApplied = '1';
    });
  }

    // Принудительный фикс вкладки "Чат" в нижнем меню
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('#bottomNav button, .nav-btn');
    if (!btn) return;
    if (btn.textContent.includes('Чат') || btn.dataset.screen === 'screenChat') {
      document.querySelectorAll('#content > div, .screen').forEach(s => {
        s.style.display = 'none';
        s.classList.remove('active');
      });
      const chatScreen = document.getElementById('screenChat');
      if (chatScreen) {
        chatScreen.style.display = 'block';
        chatScreen.classList.add('active');
      }
      document.querySelectorAll('#bottomNav button, .nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (typeof window.loadChat === 'function') window.loadChat();
      if (typeof window.subscribeChat === 'function') window.subscribeChat();
    }
  }, true);

    // Мгновенное обновление уровня и урона героев после нажатия на кнопку прокачки
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const txt = btn.textContent || '';
    if (txt.includes('Улучшить') || /\bx(3|5|10)\b/.test(txt)) {
      setTimeout(() => {
        if (typeof window.loadHeroes === 'function') window.loadHeroes();
        if (typeof window.renderFormation === 'function') window.renderFormation();
        if (typeof window.refreshPlayer === 'function') window.refreshPlayer();
      }, 450);
    }
  });

  setInterval(applyAnimeAvatars, 600);
})();
