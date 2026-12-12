// === ИНВЕНТАРЬ (50 - 1268 МЕСТ) ===
const INV_MAX_SLOTS = 1268;
const INV_START_SLOTS = 50;

function getInvData() {
  const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 'guest';
  const raw = localStorage.getItem('fg_inv_' + uid);
  return raw ? JSON.parse(raw) : { capacity: INV_START_SLOTS, items: [] };
}

function saveInvData(data) {
  const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 'guest';
  localStorage.setItem('fg_inv_' + uid, JSON.stringify(data));
}

function getInvUsedSlots(data) {
  return data.items.reduce((sum, item) => sum + (item.qty || 1), 0);
}
// Цена расширения (+10 слотов за золото)
function getInvExpandCost(cap) {
  return 500 + Math.floor((cap - INV_START_SLOTS) / 10) * 250;
}

// Расширение инвентаря до 1268 мест
async function expandInventory() {
  const data = getInvData();
  if (data.capacity >= INV_MAX_SLOTS) return showToast('Достигнут максимум: 1268 мест!');
  if (typeof currentPlayer === 'undefined' || !currentPlayer) return showToast('Сначала войдите в игру');

  const cost = getInvExpandCost(data.capacity);
  if (currentPlayer.gold < cost) return showToast(`Нужно ${cost} 💰 золота!`);

  const newGold = currentPlayer.gold - cost;
  const { error } = await db.from('players').update({ gold: newGold }).eq('id', currentUser.id);
  if (error) return showToast('Ошибка списания золота');

  currentPlayer.gold = newGold;
  if (typeof renderProfile === 'function') renderProfile();

  data.capacity = Math.min(INV_MAX_SLOTS, data.capacity + 10);
  saveInvData(data);
  renderInventoryUI();
  showToast(`🎒 Место увеличено до ${data.capacity}!`);
}

// Выдача наград: обычные (gold, xp, gems) -> сразу на баланс, предметы (items) -> в рюкзак
async function addRewardsToPlayer({ gold = 0, xp = 0, gems = 0, items = [] }) {
  if ((gold > 0 || xp > 0 || gems > 0) && typeof currentPlayer !== 'undefined' && currentPlayer) {
    let newXp = (currentPlayer.xp || 0) + xp;
    let newLvl = currentPlayer.level || 1;
    while (newXp >= newLvl * 100) { newXp -= newLvl * 100; newLvl++; }

    const updates = {
      gold: (currentPlayer.gold || 0) + gold,
      gems: (currentPlayer.gems || 0) + gems,
      xp: newXp,
      level: newLvl
    };
    await db.from('players').update(updates).eq('id', currentUser.id);
    Object.assign(currentPlayer, updates);
    if (typeof renderProfile === 'function') renderProfile();
  }

  if (items && items.length > 0) {
    const data = getInvData();
    let used = getInvUsedSlots(data);

    for (const item of items) {
      const qty = item.qty || 1;
      if (used + qty > data.capacity) {
        showToast(`⚠️ Рюкзак полон! «${item.name}» не поместился`);
        continue;
      }
      const existing = data.items.find(x => x.id === item.id);
      if (existing) existing.qty += qty;
      else data.items.push({ ...item, qty });
      used += qty;
    }
    saveInvData(data);
  }
}
// Использование ивентового предмета (опыт, золото или алмазы из рюкзака)
async function useInvItem(itemId) {
  const data = getInvData();
  const idx = data.items.findIndex(x => x.id === itemId);
  if (idx === -1) return;

  const item = data.items[idx];
  const val = item.value || 0;

  if (item.type === 'gold') await addRewardsToPlayer({ gold: val });
  else if (item.type === 'gems') await addRewardsToPlayer({ gems: val });
  else if (item.type === 'xp') await addRewardsToPlayer({ xp: val });

  if (item.qty > 1) item.qty -= 1;
  else data.items.splice(idx, 1);

  saveInvData(data);
  renderInventoryUI();
  showToast(`✨ Использовано: ${item.name}`);
}

// Отрисовка окна инвентаря
function renderInventoryUI() {
  let modal = document.getElementById('invModalOverlay');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'invModalOverlay';
    modal.className = 'modal-overlay';
    modal.style.display = 'none';
    modal.onclick = e => { if (e.target === modal) modal.style.display = 'none'; };
    document.body.appendChild(modal);
  }

  const data = getInvData();
  const used = getInvUsedSlots(data);
  const isMax = data.capacity >= INV_MAX_SLOTS;
  const cost = getInvExpandCost(data.capacity);

  const itemsHtml = data.items.length === 0
    ? '<div class="empty">Рюкзак пуст. Награды из боев и ивентов появятся здесь!</div>'
    : data.items.map(item => {
        const canUse = ['gold', 'gems', 'xp'].includes(item.type);
        return `
          <div class="card rarity-${item.rarity || 'common'}" style="margin-bottom:8px;">
            <div class="card-row">
              <div style="flex:1;min-width:0;">
                <div class="card-title">${esc(item.name)} <span style="color:var(--gold-lt);">x${item.qty}</span></div>
                <div class="card-desc">${esc(item.desc || '')}</div>
              </div>
              ${canUse ? `<button class="btn-sm btn-gold" onclick="useInvItem('${item.id}')">Исп.</button>` : ''}
            </div>
          </div>`;
      }).join('');

  modal.innerHTML = `
    <div class="modal-box" style="max-height:82vh;display:flex;flex-direction:column;">
      <div class="card-row" style="margin-bottom:10px;">
        <h3 style="margin:0;">🎒 Рюкзак (${used}/${data.capacity})</h3>
        <button class="btn-sm btn-crimson" onclick="document.getElementById('invModalOverlay').style.display='none'">✕</button>
      </div>
      <div style="margin-bottom:12px;">
        <button class="btn btn-gold" style="margin:0;padding:9px;font-size:13px;" ${isMax ? 'disabled' : ''} onclick="expandInventory()">
          ${isMax ? 'Максимум: 1268 мест' : `+10 мест за ${cost} 💰`}
        </button>
      </div>
      <div style="overflow-y:auto;flex:1;padding-right:2px;">${itemsHtml}</div>
    </div>`;
  modal.style.display = 'flex';
}

// Автоматическая кнопка Рюкзака вверху справа (не мешает чату и нижним кнопкам)
window.addEventListener('DOMContentLoaded', () => {
  const btn = document.createElement('button');
  btn.id = 'floatingInvBtn';
  btn.textContent = '🎒';
  btn.title = 'Инвентарь';
  btn.style.cssText = 'position:fixed;right:12px;top:68px;z-index:90;width:42px;height:42px;border-radius:50%;border:2px solid var(--gold);background:var(--card2);font-size:20px;box-shadow:0 4px 12px rgba(0,0,0,0.5);cursor:pointer;';
  btn.onclick = renderInventoryUI;
  document.body.appendChild(btn);
});
