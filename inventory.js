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
