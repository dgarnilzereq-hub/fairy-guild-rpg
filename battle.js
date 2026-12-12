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
