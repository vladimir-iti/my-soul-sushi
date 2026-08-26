(function(){
'use strict';

var CART_KEY = 'mysoul-shop-cart-v1';
var DELIVERY = window.SHOP_DELIVERY || {freeFrom:2000, fee:200};
var FULFILL_KEY = 'mysoul-shop-fulfillment-v1';
var fulfillment = localStorage.getItem(FULFILL_KEY) === 'pickup' ? 'pickup' : 'delivery';
var ORDER_URL = window.SHOP_ORDER_URL || '';
var DISHES = window.SHOP_DISHES || [];
var BY_ID = {};
DISHES.forEach(function(d){ BY_ID[d.id] = d; });

var cart = load();

var CUTLERY = window.SHOP_CUTLERY || {base:2, items:[
  {id:'priborov',price:30},{id:'vasabi',price:50},{id:'imbir',price:50},{id:'sous',price:60}
]};
var CUTLERY_PRICE = {};
CUTLERY.items.forEach(function(i){ CUTLERY_PRICE[i.id] = i.price; });
var CUTLERY_KEY = 'mysoul-shop-cutlery-v1';
var cutleryQty = loadCutlery();

function load(){
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; }
  catch(e){ return {}; }
}
function save(){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

function loadCutlery(){
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(CUTLERY_KEY)) || {}; } catch(e){}
  var out = {};
  CUTLERY.items.forEach(function(i){
    var v = parseInt(saved[i.id], 10);
    out[i.id] = isNaN(v) ? CUTLERY.base : Math.max(0, v);
  });
  return out;
}
function saveCutlery(){ localStorage.setItem(CUTLERY_KEY, JSON.stringify(cutleryQty)); }
function resetCutlery(){ CUTLERY.items.forEach(function(i){ cutleryQty[i.id] = CUTLERY.base; }); saveCutlery(); }
function cutleryExtra(){
  return CUTLERY.items.reduce(function(s,i){ return s + Math.max(0,(cutleryQty[i.id]||0) - CUTLERY.base) * i.price; }, 0);
}

function count(){
  return Object.keys(cart).reduce(function(s,k){ return s + cart[k]; }, 0);
}
function itemsTotal(){
  return Object.keys(cart).reduce(function(s,k){
    var d = BY_ID[k]; return d ? s + d.price * cart[k] : s;
  }, 0);
}
function orderSubtotal(){ return itemsTotal() + cutleryExtra(); }
function deliveryFee(){
  if(fulfillment === 'pickup') return 0;
  return orderSubtotal() >= DELIVERY.freeFrom ? 0 : DELIVERY.fee;
}
function grandTotal(){ return orderSubtotal() + deliveryFee(); }
function fmt(n){ return n.toLocaleString('ru-RU'); }

/* ---------- render dish card steppers ---------- */
function renderDishControls(id){
  var qty = cart[id] || 0;
  document.querySelectorAll('[data-dish="'+id+'"]').forEach(function(card){
    var addBtn = card.querySelector('.add-btn');
    var stepper = card.querySelector('.stepper');
    if(qty > 0){
      addBtn.hidden = true;
      stepper.hidden = false;
      stepper.querySelector('.qty').textContent = qty;
    } else {
      addBtn.hidden = false;
      stepper.hidden = true;
    }
  });
}

function setQty(id, qty){
  qty = Math.max(0, Math.min(99, qty));
  if(qty === 0) delete cart[id]; else cart[id] = qty;
  save();
  renderDishControls(id);
  renderCartBar();
  renderCartList();
}

document.querySelectorAll('.dish').forEach(function(card){
  var id = card.dataset.dish;
  var addBtn = card.querySelector('.add-btn');
  var stepper = card.querySelector('.stepper');
  addBtn.addEventListener('click', function(){
    setQty(id, (cart[id]||0) + 1);
    addBtn.classList.add('added');
    setTimeout(function(){ addBtn.classList.remove('added'); }, 500);
  });
  stepper.querySelector('.minus').addEventListener('click', function(){ setQty(id, (cart[id]||0) - 1); });
  stepper.querySelector('.plus').addEventListener('click', function(){ setQty(id, (cart[id]||0) + 1); });
  renderDishControls(id);
});

/* ---------- cart bar ---------- */
var cartBar = document.getElementById('cartBar');
var cartBarInfo = document.getElementById('cartBarInfo');
var navCount = document.getElementById('navCartCount');

function plural(n, one, few, many){
  var n10 = n % 10, n100 = n % 100;
  if(n10===1 && n100!==11) return one;
  if(n10>=2 && n10<=4 && (n100<10 || n100>=20)) return few;
  return many;
}

function renderCartBar(){
  var c = count(), t = grandTotal();
  if(c > 0){
    cartBar.classList.add('show');
    cartBarInfo.innerHTML = '<b>'+fmt(t)+' ₽</b><span>'+c+' '+plural(c,'товар','товара','товаров')+'</span>';
  } else {
    cartBar.classList.remove('show');
  }
  if(c > 0){ navCount.textContent = c; navCount.classList.add('show'); }
  else { navCount.classList.remove('show'); }
}

/* ---------- sheet ---------- */
var backdrop = document.getElementById('sheetBackdrop');
var sheet = document.getElementById('sheet');
var cartView = document.getElementById('cartViewBody');
var checkoutView = document.getElementById('checkoutView');

function openSheet(view){
  backdrop.classList.add('show');
  sheet.classList.add('show');
  showView(view || 'cart');
  document.body.style.overflow = 'hidden';
}
function closeSheet(){
  backdrop.classList.remove('show');
  sheet.classList.remove('show');
  document.body.style.overflow = '';
}
function showView(view){
  if(view === 'checkout'){
    cartView.classList.add('hide');
    checkoutView.classList.add('show');
  } else {
    cartView.classList.remove('hide');
    checkoutView.classList.remove('show');
  }
}

document.getElementById('navCartBtn').addEventListener('click', function(){ openSheet('cart'); });
cartBar.addEventListener('click', function(){ openSheet('cart'); });
document.getElementById('sheetClose').addEventListener('click', closeSheet);
backdrop.addEventListener('click', function(e){ if(e.target === backdrop) closeSheet(); });
document.getElementById('backToCart').addEventListener('click', function(){ showView('cart'); });

function renderCartList(){
  var list = document.getElementById('cartList');
  var ids = Object.keys(cart);
  if(!ids.length){
    list.classList.add('is-empty');
    list.innerHTML = '<p class="sheet-empty">'+window.SHOP_TXT.empty+'</p>'
      + '<button type="button" class="empty-cta" id="emptyCta">'+window.SHOP_TXT.emptyCta+'</button>';
    document.getElementById('cartFooter').hidden = true;
    document.getElementById('emptyCta').addEventListener('click', closeSheet);
    return;
  }
  list.classList.remove('is-empty');
  document.getElementById('cartFooter').hidden = false;
  list.innerHTML = ids.map(function(id){
    var d = BY_ID[id]; if(!d) return '';
    var qty = cart[id];
    return '<div class="cart-row">'
      + '<img src="'+d.photo+'" alt="" loading="lazy" width="52" height="52">'
      + '<div class="name">'+esc(d.name)+'<div class="price">'+fmt(d.price)+' ₽</div></div>'
      + '<div class="stepper"><button class="minus" data-id="'+id+'" aria-label="Меньше">−</button><span class="qty">'+qty+'</span><button class="plus" data-id="'+id+'" aria-label="Больше">+</button></div>'
      + '</div>';
  }).join('');
  list.querySelectorAll('.minus').forEach(function(b){ b.addEventListener('click', function(){ setQty(b.dataset.id, cart[b.dataset.id]-1); }); });
  list.querySelectorAll('.plus').forEach(function(b){ b.addEventListener('click', function(){ setQty(b.dataset.id, cart[b.dataset.id]+1); }); });

  renderCutlery();
  renderDeliveryHint();
}

function renderDeliveryHint(){
  var fee = deliveryFee();
  var text, free;
  if(fulfillment === 'pickup'){ text = window.SHOP_TXT.pickupFree; free = true; }
  else if(fee === 0){ text = window.SHOP_TXT.deliveryFree; free = true; }
  else { text = window.SHOP_TXT.deliveryFee; free = false; }
  ['deliveryHint', 'deliveryHintCheckout'].forEach(function(id){
    var el = document.getElementById(id);
    if(!el) return;
    el.textContent = text;
    el.classList.toggle('free', free);
  });
  var ct = document.getElementById('cartTotal'); if(ct) ct.textContent = fmt(grandTotal())+' ₽';
  var cot = document.getElementById('checkoutTotal'); if(cot) cot.textContent = fmt(grandTotal())+' ₽';
}

function renderCutlery(){
  CUTLERY.items.forEach(function(i){
    var id = i.id;
    var qtyEl = document.getElementById('cutleryQty-'+id);
    var priceEl = document.getElementById('cutleryPrice-'+id);
    if(!qtyEl) return;
    var qty = cutleryQty[id] || 0;
    qtyEl.textContent = qty;
    var extra = Math.max(0, qty - CUTLERY.base) * i.price;
    priceEl.classList.toggle('extra', extra > 0);
    priceEl.textContent = qty === 0 ? 'не нужно' : (extra > 0 ? '+'+fmt(extra)+' ₽' : 'бесплатно');
  });
}
function setCutleryQty(id, qty){
  cutleryQty[id] = Math.max(0, Math.min(20, qty));
  saveCutlery();
  renderCutlery();
  renderCartBar();
  renderDeliveryHint();
}
document.querySelectorAll('.cutlery-row').forEach(function(row){
  var id = row.dataset.cutlery;
  row.querySelector('.minus').addEventListener('click', function(){ setCutleryQty(id, (cutleryQty[id]||0)-1); });
  row.querySelector('.plus').addEventListener('click', function(){ setCutleryQty(id, (cutleryQty[id]||0)+1); });
});

function esc(s){
  var d = document.createElement('div'); d.textContent = s; return d.innerHTML;
}

document.getElementById('goCheckout').addEventListener('click', function(){ showView('checkout'); });

/* ---------- способ получения: доставка / самовывоз ---------- */
var fulfillDelivery = document.getElementById('fulfillDelivery');
var fulfillPickup = document.getElementById('fulfillPickup');
function applyFulfillment(){
  var addressField = document.getElementById('addressField');
  var addressInput = document.getElementById('addressInput');
  var pickupNote = document.getElementById('pickupNote');
  var pickup = fulfillment === 'pickup';
  addressField.hidden = pickup;
  addressInput.required = !pickup;
  pickupNote.hidden = !pickup;
  renderDeliveryHint();
  renderCartBar();
}
if(fulfillDelivery && fulfillPickup){
  fulfillDelivery.checked = fulfillment !== 'pickup';
  fulfillPickup.checked = fulfillment === 'pickup';
  fulfillDelivery.addEventListener('change', function(){ fulfillment = 'delivery'; localStorage.setItem(FULFILL_KEY, fulfillment); applyFulfillment(); });
  fulfillPickup.addEventListener('change', function(){ fulfillment = 'pickup'; localStorage.setItem(FULFILL_KEY, fulfillment); applyFulfillment(); });
  applyFulfillment();
}

/* ---------- маска телефона: +7 (999) 999-99-99 ---------- */
var phoneInput = document.getElementById('phoneInput');
if(phoneInput){
  function formatPhone(raw){
    var d = raw.replace(/\D/g, '');
    if(d.charAt(0) === '8') d = '7' + d.slice(1);
    if(d.charAt(0) !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var out = '+7';
    if(d.length > 1) out += ' (' + d.slice(1, 4);
    if(d.length >= 4) out += ')';
    if(d.length > 4) out += ' ' + d.slice(4, 7);
    if(d.length >= 7) out += '-';
    if(d.length > 7) out += d.slice(7, 9);
    if(d.length >= 9) out += '-';
    if(d.length > 9) out += d.slice(9, 11);
    return out;
  }
  phoneInput.addEventListener('input', function(){
    phoneInput.value = formatPhone(phoneInput.value);
    var pos = phoneInput.value.length;
    phoneInput.setSelectionRange(pos, pos);
  });
  phoneInput.addEventListener('focus', function(){
    if(!phoneInput.value) phoneInput.value = '+7 ';
  });
}

/* ---------- checkout submit ---------- */
var form = document.getElementById('checkoutForm');
form.addEventListener('submit', function(e){
  e.preventDefault();
  var btn = document.getElementById('submitBtn');
  var msg = document.getElementById('formMsg');
  var items = Object.keys(cart).map(function(id){
    var d = BY_ID[id];
    return { name: d.name, qty: cart[id], price: d.price };
  });
  var cutlery = {};
  CUTLERY.items.forEach(function(i){ cutlery[i.id] = cutleryQty[i.id] || 0; });
  var payload = {
    at: new Date().toISOString(),
    items: items,
    itemsTotal: itemsTotal(),
    cutlery: cutlery,
    cutleryExtra: cutleryExtra(),
    fulfillment: fulfillment,
    deliveryFee: deliveryFee(),
    total: grandTotal(),
    name: form.name.value.trim(),
    phone: form.phone.value.trim(),
    address: fulfillment === 'pickup' ? '' : form.address.value.trim(),
    comment: form.comment.value.trim(),
    payment: form.payment.value
  };
  btn.disabled = true; btn.classList.add('loading'); btn.textContent = window.SHOP_TXT.submitting;
  msg.hidden = true; msg.className = 'form-msg';

  fetch(ORDER_URL, {
    method: 'POST', mode: 'no-cors', headers: {'Content-Type':'text/plain'},
    body: JSON.stringify(payload)
  }).then(function(){
    cart = {}; save();
    resetCutlery();
    DISHES.forEach(function(d){ renderDishControls(d.id); });
    renderCartBar(); renderCartList();
    msg.hidden = false; msg.classList.add('ok'); msg.textContent = window.SHOP_TXT.success;
    btn.disabled = false; btn.classList.remove('loading'); btn.textContent = window.SHOP_TXT.submit;
    form.reset();
    setTimeout(function(){ closeSheet(); showView('cart'); msg.hidden = true; }, 3200);
  }).catch(function(){
    msg.hidden = false; msg.classList.add('err'); msg.textContent = window.SHOP_TXT.error;
    btn.disabled = false; btn.classList.remove('loading'); btn.textContent = window.SHOP_TXT.submit;
  });
});

/* ---------- sections dropdown ---------- */
var sectionsBtn = document.getElementById('sectionsBtn');
var sectionsMenu = document.getElementById('sectionsMenu');
var links = sectionsMenu ? [].slice.call(sectionsMenu.querySelectorAll('a')) : [];
var byId = {};
links.forEach(function(a){ byId[a.getAttribute('href').slice(1)] = a; });
var heads = [].slice.call(document.querySelectorAll('main h2[id]'));
var active = null;
function mark(id){
  if(active === id) return;
  active = id;
  links.forEach(function(a){ a.classList.remove('on'); });
  var a = byId[id]; if(a) a.classList.add('on');
}
function pick(){
  var navH = document.querySelector('.nav').offsetHeight;
  var cur = heads[0];
  for(var i=0;i<heads.length;i++){ if(heads[i].getBoundingClientRect().top <= navH + 16) cur = heads[i]; }
  if(cur) mark(cur.id);
}
addEventListener('scroll', pick, {passive:true});
addEventListener('resize', pick, {passive:true});
pick();

function openSectionsMenu(){
  sectionsMenu.classList.add('show');
  sectionsBtn.classList.add('open');
  sectionsBtn.setAttribute('aria-expanded', 'true');
}
function closeSectionsMenu(){
  sectionsMenu.classList.remove('show');
  sectionsBtn.classList.remove('open');
  sectionsBtn.setAttribute('aria-expanded', 'false');
}
sectionsBtn.addEventListener('click', function(){
  if(sectionsMenu.classList.contains('show')) closeSectionsMenu(); else openSectionsMenu();
});
document.addEventListener('click', function(e){
  if(!sectionsMenu.classList.contains('show')) return;
  if(sectionsMenu.contains(e.target) || e.target === sectionsBtn || sectionsBtn.contains(e.target)) return;
  closeSectionsMenu();
});
links.forEach(function(a){ a.addEventListener('click', closeSectionsMenu); });

/* ---------- lightbox ---------- */
var lightbox = document.getElementById('lightbox');
var lightboxImg = document.getElementById('lightboxImg');
document.querySelectorAll('.dish-photo img').forEach(function(img){
  img.addEventListener('click', function(){
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.classList.add('show');
  });
});
function closeLightbox(){ lightbox.classList.remove('show'); lightboxImg.src=''; }
document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
lightbox.addEventListener('click', function(e){ if(e.target === lightbox) closeLightbox(); });
addEventListener('keydown', function(e){ if(e.key === 'Escape'){ closeLightbox(); closeSheet(); closeSectionsMenu(); } });

renderCartBar();
renderCartList();

/* ---------- hero: подзаголовок по ширине "MY SOUL" ---------- */
function syncHeroTagline(){
  var word = document.querySelector('.hero-word');
  var tag = document.querySelector('.hero-tagline');
  if(!word || !tag) return;
  var target = word.getBoundingClientRect().width;
  if(!target) return;
  tag.style.fontSize = '';
  tag.style.letterSpacing = '0px';
  var fontSize = parseFloat(getComputedStyle(tag).fontSize);
  var base = tag.getBoundingClientRect().width;
  var n = tag.textContent.trim().length;
  if(n < 2 || base <= 0) return;
  var spacing = (target - base) / n;
  var minSpacing = -0.4, maxSpacing = 5;
  if(spacing < minSpacing){
    var scale = target / (base + minSpacing * n);
    tag.style.fontSize = (fontSize * scale) + 'px';
    tag.style.letterSpacing = minSpacing + 'px';
  } else {
    tag.style.letterSpacing = Math.min(spacing, maxSpacing) + 'px';
  }
}
var taglineTimer;
addEventListener('resize', function(){
  clearTimeout(taglineTimer);
  taglineTimer = setTimeout(syncHeroTagline, 100);
}, {passive:true});
if(document.fonts && document.fonts.ready){ document.fonts.ready.then(syncHeroTagline); }
syncHeroTagline();
})();
