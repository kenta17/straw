// ===== CART STATE (persiste entre páginas via sessionStorage) =====
let cart = JSON.parse(sessionStorage.getItem('scb_cart') || '[]');
let currentOption = null;
let currentQty = 1;
let toppingCounts = {};

const TOPPINGS = [
  { value: 'Arcoíris',       emoji: '🌈', desc: 'Chispas de colores' },
  { value: 'Choconuez',      emoji: '🧠', desc: 'Almendras y nueces' },
  { value: 'Dulce de Leche', emoji: '🍮', desc: 'Dulce de leche' },
  { value: 'Nieve',          emoji: '❄️', desc: 'Coco rallado' },
  { value: 'Oreo',           emoji: '🖤', desc: 'Galleta Oreo' },
  { value: 'Rosachoc',       emoji: '🌸', desc: 'Chispas rosadas en forma de corazón' },
  { value: 'Chocomax',       emoji: '🍫', desc: 'Chispas de chocolate' },
];

function saveCart() { sessionStorage.setItem('scb_cart', JSON.stringify(cart)); }

// ===== PRECIOS DINÁMICOS (admin puede modificarlos) =====
const DEFAULT_PRICES = { 1:5, 4:19, 6:28, 12:57 };
function getPrice(units) {
  const saved = localStorage.getItem('scb_price_' + units);
  return saved !== null ? parseFloat(saved) : DEFAULT_PRICES[units];
}
function refreshPrices() {
  // Actualiza los textos de precio en las tarjetas del carrito
  const map = { 1:'1 Unidad', 4:'Combo 4 unidades', 6:'Combo 6 unidades', 12:'Combo 12 unidades' };
  document.querySelectorAll('.opt-card').forEach(card => {
    const onclick = card.getAttribute('onclick') || '';
    const match = onclick.match(/selectOption\(this,'[^']+',\d+,(\d+)\)/);
    if (!match) return;
    const units = parseInt(match[1]);
    const price = getPrice(units);
    // Actualiza precio en opt-price
    const priceEl = card.querySelector('.opt-price');
    if (priceEl) priceEl.textContent = price + ' Bs.';
    // Actualiza el onclick con el precio real
    card.setAttribute('onclick', `selectOption(this,'${map[units]}',${price},${units})`);
  });
}

function toggleCart() {
  document.getElementById('cartModal').classList.toggle('open');
}

function getTotalToppings() {
  return Object.values(toppingCounts).reduce((a,b) => a+b, 0);
}

function updateAddButton() {
  const btn = document.getElementById('btn-add');
  if (!btn) return;
  if (!currentOption) {
    btn.disabled = true;
    btn.style.opacity = '0.45';
    btn.style.cursor = 'not-allowed';
    return;
  }
  const max   = currentOption.units;
  const total = getTotalToppings();
  if (total === max) {
    btn.disabled = false;
    btn.style.opacity = '1';
    btn.style.cursor = 'pointer';
  } else {
    btn.disabled = true;
    btn.style.opacity = '0.45';
    btn.style.cursor = 'not-allowed';
  }
}

function renderToppingGrid() {
  const container = document.getElementById('topping-grid-container');
  if (!currentOption) {
    container.innerHTML = '<p style="color:var(--brown-mid);font-size:.88rem;">Elige primero una presentación.</p>';
    updateAddButton();
    return;
  }
  const max = currentOption.units;
  let html = '<div class="topping-grid">';
  TOPPINGS.forEach(t => {
    const cnt = toppingCounts[t.value] || 0;
    html += `<div class="topping-counter-card" id="tccard-${t.value.replace(/\s/g,'_')}">
      <div class="t-emoji">${t.emoji}</div>
      <div style="font-weight:700;font-size:.88rem;color:var(--brown);">${t.value}</div>
      <div class="t-desc">${t.desc}</div>
      <div class="tc-row">
        <button class="qty-btn" style="width:26px;height:26px;font-size:1rem;" onclick="changeToppingCount('${t.value}',-1)">−</button>
        <span class="qty-num" id="tcnum-${t.value.replace(/\s/g,'_')}" style="font-size:1rem;min-width:22px;">${cnt}</span>
        <button class="qty-btn" style="width:26px;height:26px;font-size:1rem;" onclick="changeToppingCount('${t.value}',1)">+</button>
      </div>
    </div>`;
  });
  html += '</div>';
  container.innerHTML = html;
  refreshCounterStyles();
  updateAddButton();
}

function changeToppingCount(value, delta) {
  const max     = currentOption ? currentOption.units : 1;
  const total   = getTotalToppings();
  const current = toppingCounts[value] || 0;
  if (delta > 0 && total >= max) {
    showToast(`⛔ Ya completaste las ${max} unidades del combo`);
    return;
  }
  const newVal = Math.max(0, current + delta);
  if (newVal === 0) delete toppingCounts[value];
  else toppingCounts[value] = newVal;
  const key   = value.replace(/\s/g,'_');
  const numEl = document.getElementById('tcnum-' + key);
  if (numEl) numEl.textContent = toppingCounts[value] || 0;
  refreshCounterStyles();
  updateToppingLimit();
  updateAddButton();
}

function refreshCounterStyles() {
  TOPPINGS.forEach(t => {
    const card = document.getElementById('tccard-' + t.value.replace(/\s/g,'_'));
    if (!card) return;
    const cnt = toppingCounts[t.value] || 0;
    card.style.borderColor = cnt > 0 ? 'var(--pink-dark)' : '#fce7f3';
    card.style.background  = cnt > 0 ? '#fce7f3'          : 'var(--white)';
  });
}

function selectOption(el, label, price, units) {
  document.querySelectorAll('.opt-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  currentOption = { label, price, units };
  document.getElementById('selectedOptionLabel').textContent = label + ' — ' + price + ' Bs.';
  toppingCounts = {};
  renderToppingGrid();
  updateToppingLimit();
  updateAddButton();
}

function updateToppingLimit() {
  const info = document.getElementById('topping-limit-info');
  if (!currentOption) {
    info.textContent = '(elige una presentación primero)';
    info.style.color = 'var(--brown-mid)';
    return;
  }
  const max   = currentOption.units;
  const total = getTotalToppings();
  const faltan = max - total;
  if (total === max) {
    info.textContent = `(${total}/${max} ✅ ¡Completo! Ya puedes agregar al carrito)`;
    info.style.color = 'var(--rose)';
  } else {
    info.textContent = `(${total}/${max} — te falta${faltan > 1 ? 'n' : ''} ${faltan} unidad${faltan > 1 ? 'es' : ''} por elegir)`;
    info.style.color = 'var(--brown-mid)';
  }
}

function enforceLimit() { updateToppingLimit(); updateAddButton(); }

function changeQty(delta) {
  currentQty = Math.max(1, currentQty + delta);
  document.getElementById('qtyDisplay').textContent = currentQty;
}

function getSelectedToppings() {
  const list = [];
  Object.entries(toppingCounts).forEach(([name,cnt]) => {
    for (let i = 0; i < cnt; i++) list.push(name);
  });
  return list;
}

function getToppingSummary() {
  return Object.entries(toppingCounts)
    .filter(([,cnt]) => cnt > 0)
    .map(([name,cnt]) => cnt > 1 ? `${name} ×${cnt}` : name)
    .join(', ');
}

function addToCart() {
  if (!currentOption) { showToast('⚠️ Elige una presentación primero'); return; }
  const total = getTotalToppings();
  const max   = currentOption.units;
  if (total < max) {
    showToast(`⚠️ Faltan ${max - total} unidad${(max-total)>1?'es':''} por elegir`);
    return;
  }
  if (total > max) { showToast(`⛔ El total supera las ${max} unidades`); return; }
  cart.push({
    id: Date.now(),
    option: currentOption.label,
    price:  currentOption.price,
    units:  currentOption.units,
    qty:    currentQty,
    toppings:        getSelectedToppings(),
    toppingsSummary: getToppingSummary()
  });
  saveCart();
  renderCart();
  resetForm();
  showToast('✅ ¡Agregado al carrito!');
}

function addToCartQuick(units, price) {
  const labels = {1:'1 Unidad',4:'Combo 4 unidades',6:'Combo 6 unidades',12:'Combo 12 unidades'};
  currentOption = { label: labels[units], price, units };
  currentQty    = 1;
  toppingCounts = {};
  document.getElementById('cartModal').classList.add('open');
  renderToppingGrid();
  updateToppingLimit();
  updateAddButton();
  showToast(`🍓 Elige ${units} sabor${units>1?'es':''} para completar tu combo`);
  document.querySelectorAll('.opt-card').forEach(c => {
    c.classList.remove('selected');
    if (c.textContent.includes('x'+units) || (units===1 && c.textContent.includes('1 Unidad')))
      c.classList.add('selected');
  });
  document.getElementById('selectedOptionLabel').textContent = labels[units] + ' — ' + price + ' Bs.';
  document.getElementById('qtyDisplay').textContent = 1;
}

function resetForm() {
  currentOption = null; currentQty = 1; toppingCounts = {};
  document.getElementById('qtyDisplay').textContent = '1';
  document.getElementById('selectedOptionLabel').textContent = '—';
  document.getElementById('topping-limit-info').textContent  = '(elige una presentación primero)';
  document.getElementById('topping-limit-info').style.color  = 'var(--brown-mid)';
  document.querySelectorAll('.opt-card').forEach(c => c.classList.remove('selected'));
  renderToppingGrid();
  updateAddButton();
}

function removeItem(id) { cart = cart.filter(i => i.id !== id); saveCart(); renderCart(); }
function clearCart()    { cart = []; saveCart(); renderCart(); }

function renderCart() {
  const container = document.getElementById('cartItems');
  const totalRow  = document.getElementById('cartTotalRow');
  const actions   = document.getElementById('cartActions');
  const countEl   = document.getElementById('cart-count');
  if (cart.length === 0) {
    container.innerHTML = '<div class="empty-cart"><div class="ec-icon">🛒</div><p>Tu carrito está vacío.<br>¡Elige una presentación y agrega sabores!</p></div>';
    totalRow.style.display = 'none'; actions.style.display = 'none'; countEl.textContent = '0';
    return;
  }
  let total = 0, count = 0, html = '';
  cart.forEach(item => {
    const sub = item.price * item.qty; total += sub; count += item.qty;
    html += `<div class="cart-item">
      <div class="cart-item-info">
        <h4>${item.option} × ${item.qty}</h4>
        <p>🍓 Sabores: ${item.toppingsSummary || item.toppings.join(', ')}</p>
        <p style="font-size:.78rem;color:var(--brown-mid);">${item.price} Bs. c/u</p>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="cart-item-price">${sub} Bs.</span>
        <button class="remove-item" onclick="removeItem(${item.id})">✕</button>
      </div>
    </div>`;
  });
  container.innerHTML = html;
  totalRow.style.display = 'flex'; actions.style.display = 'block';
  document.getElementById('cartTotal').textContent = total + ' Bs.';
  countEl.textContent = count;
  let msg = '¡Hola! Quisiera hacer un pedido de Strawberry Cream Bites 🍓\n\n';
  cart.forEach((item,i) => {
    msg += `${i+1}. ${item.option} × ${item.qty} = ${item.price*item.qty} Bs.\n   Sabores: ${item.toppingsSummary||item.toppings.join(', ')}\n`;
  });
  msg += `\n💰 TOTAL: ${total} Bs.\n📍 Oruro, Bolivia`;
  document.getElementById('cartWaLink').href = 'https://wa.me/59164798734?text=' + encodeURIComponent(msg);
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

function sendFormWA(e) {
  e.preventDefault();
  const nombre = document.querySelector('.contacto-form input[type=text]').value || 'Cliente';
  const tel    = document.querySelector('.contacto-form input[type=tel]').value   || '';
  const tipo   = document.querySelector('.contacto-form select').value             || 'Consulta general';
  const msg    = document.querySelector('.contacto-form textarea').value           || '';
  window.open('https://wa.me/59164798734?text=' + encodeURIComponent(
    `¡Hola! Soy ${nombre}.\nTel: ${tel}\nMotivo: ${tipo}\n\n${msg}`
  ), '_blank');
}

window.addEventListener('load', () => {
  refreshPrices();
  renderToppingGrid();
  renderCart();
  updateAddButton();
  document.getElementById('cartModal').addEventListener('click', function(e) {
    if (e.target === this) toggleCart();
  });
});
