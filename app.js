(function(){
'use strict';

var CART_KEY = 'mysoul-shop-cart-v1';
var MIN_ORDER = window.SHOP_MIN_ORDER || 1000;
var ORDER_URL = window.SHOP_ORDER_URL || '';
var DISHES = window.SHOP_DISHES || [];
var BY_ID = {};
DISHES.forEach(function(d){ BY_ID[d.id] = d; });

var cart = load();

var CUTLERY = window.SHOP_CUTLERY || {base:2, price:100, items:['palochki','vasabi','imbir']};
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
  CUTLERY.items.forEach(function(id){
    var v = parseInt(saved[id], 10);
    out[id] = isNaN(v) ? CUTLERY.base : Math.max(0, v);
  });
  return out;
}
function saveCutlery(){ localStorage.setItem(CUTLERY_KEY, JSON.stringify(cutleryQty)); }
function resetCutlery(){ CUTLERY.items.forEach(function(id){ cutleryQty[id] = CUTLERY.base; }); saveCutlery(); }
function cutleryExtra(){
  return CUTLERY.items.reduce(function(s,id){ return s + Math.max(0,(cutleryQty[id]||0) - CUTLERY.base) * CUTLERY.price; }, 0);
}

function count(){
  return Object.keys(cart).reduce(function(s,k){ return s + cart[k]; }, 0);
}
function itemsTotal(){
  return Object.keys(cart).reduce(function(s,k){
    var d = BY_ID[k]; return d ? s + d.price * cart[k] : s;
  }, 0);
}
function grandTotal(){ return itemsTotal() + cutleryExtra(); }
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
document.getElementById('cartBarBtn').addEventListener('click', function(){ openSheet('cart'); });
document.getElementById('sheetClose').addEventListener('click', closeSheet);
backdrop.addEventListener('click', function(e){ if(e.target === backdrop) closeSheet(); });
document.getElementById('backToCart').addEventListener('click', function(){ showView('cart'); });

function renderCartList(){
  var list = document.getElementById('cartList');
  var ids = Object.keys(cart);
  if(!ids.length){
    list.innerHTML = '<p class="sheet-empty">'+window.SHOP_TXT.empty+'</p>';
    document.getElementById('cartFooter').hidden = true;
    return;
  }
  document.getElementById('cartFooter').hidden = false;
  list.innerHTML = ids.map(function(id){
    var d = BY_ID[id]; if(!d) return '';
    var qty = cart[id];
    return '<div class="cart-row">'
      + '<img src="'+d.photo+'" alt="" loading="lazy" width="52" height="52">'
      + '<div class="name">'+esc(d.name)+'<div class="price">'+fmt(d.price)+' ₽ · '+fmt(d.price*qty)+' ₽ итого</div></div>'
      + '<div class="stepper"><button class="minus" data-id="'+id+'" aria-label="Меньше">−</button><span class="qty">'+qty+'</span><button class="plus" data-id="'+id+'" aria-label="Больше">+</button></div>'
      + '</div>';
  }).join('');
  list.querySelectorAll('.minus').forEach(function(b){ b.addEventListener('click', function(){ setQty(b.dataset.id, cart[b.dataset.id]-1); }); });
  list.querySelectorAll('.plus').forEach(function(b){ b.addEventListener('click', function(){ setQty(b.dataset.id, cart[b.dataset.id]+1); }); });

  renderCutlery();
  document.getElementById('cartTotal').textContent = fmt(grandTotal())+' ₽';
  var it = itemsTotal();
  var minHint = document.getElementById('minHint');
  var goBtn = document.getElementById('goCheckout');
  if(it < MIN_ORDER){
    minHint.hidden = false;
    minHint.textContent = 'Соберите заказ ещё на '+fmt(MIN_ORDER - it)+' ₽ — минимальная сумма доставки '+fmt(MIN_ORDER)+' ₽.';
    goBtn.disabled = true;
  } else {
    minHint.hidden = true;
    goBtn.disabled = false;
  }
}

function renderCutlery(){
  CUTLERY.items.forEach(function(id){
    var qtyEl = document.getElementById('cutleryQty-'+id);
    var priceEl = document.getElementById('cutleryPrice-'+id);
    if(!qtyEl) return;
    var qty = cutleryQty[id] || 0;
    qtyEl.textContent = qty;
    var extra = Math.max(0, qty - CUTLERY.base) * CUTLERY.price;
    priceEl.classList.toggle('extra', extra > 0);
    priceEl.textContent = qty === 0 ? 'не нужно' : (extra > 0 ? '+'+fmt(extra)+' ₽' : 'бесплатно');
  });
}
function setCutleryQty(id, qty){
  cutleryQty[id] = Math.max(0, Math.min(20, qty));
  saveCutlery();
  renderCutlery();
  renderCartBar();
  document.getElementById('cartTotal').textContent = fmt(grandTotal())+' ₽';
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
  CUTLERY.items.forEach(function(id){ cutlery[id] = cutleryQty[id] || 0; });
  var payload = {
    at: new Date().toISOString(),
    items: items,
    itemsTotal: itemsTotal(),
    cutlery: cutlery,
    cutleryExtra: cutleryExtra(),
    total: grandTotal(),
    name: form.name.value.trim(),
    phone: form.phone.value.trim(),
    address: form.address.value.trim(),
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

/* ---------- chip nav highlight ---------- */
var nav = document.getElementById('chipNav');
var links = nav ? [].slice.call(nav.querySelectorAll('a')) : [];
var byId = {};
links.forEach(function(a){ byId[a.getAttribute('href').slice(1)] = a; });
var heads = [].slice.call(document.querySelectorAll('main h2[id]'));
var active = null;
function mark(id){
  if(active === id) return;
  active = id;
  links.forEach(function(a){ a.classList.remove('on'); });
  var a = byId[id]; if(!a) return;
  a.classList.add('on');
  var r = a.getBoundingClientRect(), nr = nav.getBoundingClientRect();
  if(r.left < nr.left+8 || r.right > nr.right-8){
    nav.scrollTo({left: a.offsetLeft - nav.clientWidth/2 + a.offsetWidth/2, behavior:'smooth'});
  }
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
addEventListener('keydown', function(e){ if(e.key === 'Escape'){ closeLightbox(); closeSheet(); } });

renderCartBar();
renderCartList();
})();
