/* =========================================================
   MARCH BY HUGO · script.js
   Carrito, promo 2x$1000, transferencia, WhatsApp y banners
   ========================================================= */

(function () {
  'use strict';

  /* ---------- CONFIG ---------- */
  const WHATSAPP_NUMBER = '526648518347';
  const PRICE_SINGLE = 599;
  const PRICE_PAIR = 1000;
  const STORAGE_KEY = 'mbh_cart_v1';
  const PLACEHOLDER_IMG = 'img/logo.jpg';

  /* ---------- DOM ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- STATE ---------- */
  let cart = loadCart();
  let toastTimer = null;

  /* ---------- UTILIDADES ---------- */
  function money(n) {
    return '$' + Number(n).toLocaleString('es-MX');
  }

  function safeText(str) {
    return String(str ?? '').replace(/[<>&"]/g, c => ({
      '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;'
    }[c]));
  }

  function loadCart() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(data)) return [];
      return data
        .filter(it => it && it.id)
        .map(it => ({
          id:    String(it.id),
          name:  String(it.name ?? 'Playera'),
          size:  String(it.size ?? 'M'),
          price: Number(it.price) || PRICE_SINGLE,
          img:   String(it.img ?? PLACEHOLDER_IMG),
          qty:   Math.max(1, parseInt(it.qty, 10) || 1)
        }));
    } catch (e) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (e) { /* sin almacenamiento */ }
  }

  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------- TOTALES ---------- */
  function computeTotals() {
    const count = cart.reduce((acc, it) => acc + it.qty, 0);
    const pairs = Math.floor(count / 2);
    const singles = count % 2;
    return { count, pairs, singles, total: pairs * PRICE_PAIR + singles * PRICE_SINGLE };
  }

  function promoText() {
    const { count, pairs, singles } = computeTotals();
    if (!count) return '';
    if (!pairs) return `Agrega 1 más y aprovecha 2 × ${money(PRICE_PAIR)} MXN`;
    if (!singles) return `Promo aplicada: ${pairs} par(es) a ${money(PRICE_PAIR)} MXN`;
    return `${pairs} par(es) a ${money(PRICE_PAIR)} + ${singles} playera a ${money(PRICE_SINGLE)}`;
  }

  function buildConcept() {
    return 'Playera ' + cart.map(it => {
      const model = it.name.replace('Playera ', '');
      return `${model} ${it.size}${it.qty > 1 ? ' x' + it.qty : ''}`;
    }).join(', ');
  }

  /* ---------- WHATSAPP ---------- */
  function buildWhatsAppURL(paid) {
    const { count, total, pairs } = computeTotals();
    const lines = ['Hola March by Hugo 👋 Quiero hacer un pedido:', ''];

    cart.forEach((it, i) => {
      lines.push(`${i + 1}. ${it.name} — Talla ${it.size} — ${it.qty} pza(s)`);
    });

    lines.push('', `Total de playeras: ${count}`);
    if (pairs) lines.push(promoText());
    lines.push(`Total a pagar: ${money(total)} MXN`, '');

    if (paid) {
      lines.push(`Ya hice la transferencia. Concepto: ${buildConcept()}.`);
      lines.push('Adjunto mi comprobante.');
    } else {
      lines.push('¿Me confirman disponibilidad y datos de pago? Gracias.');
    }

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  /* ---------- CARRITO ---------- */
  function updateCartUI() {
    const { count, total } = computeTotals();
    $('#cartCount').textContent = count;
    $('#cartTotal').textContent = money(total);
    $('#cartNote').textContent = promoText();
    renderCartItems();
  }

  function renderCartItems() {
    const box = $('#cartItems');

    if (!cart.length) {
      box.innerHTML = `
        <div class="cart-empty">
          <p>Tu carrito está vacío.</p>
          <span>Agrega tus playeras favoritas 🖤</span>
        </div>`;
      return;
    }

    box.innerHTML = cart.map((item, idx) => `
      <div class="cart-item">
        <img class="cart-item-img" src="${safeText(item.img)}" alt="${safeText(item.name)}" />
        <div class="cart-item-info">
          <p class="cart-item-name">${safeText(item.name)}</p>
          <p class="cart-item-meta">Talla: <strong>${safeText(item.size)}</strong></p>
          <div class="cart-item-row">
            <div class="qty">
              <button type="button" class="qty-btn" data-act="dec" data-idx="${idx}" aria-label="Quitar una">−</button>
              <span class="qty-num">${item.qty}</span>
              <button type="button" class="qty-btn" data-act="inc" data-idx="${idx}" aria-label="Agregar una">+</button>
            </div>
            <span class="cart-item-price">${money(item.price * item.qty)}</span>
          </div>
          <button type="button" class="cart-item-remove" data-act="remove" data-idx="${idx}">Eliminar</button>
        </div>
      </div>
    `).join('');
  }

  function addToCart(product) {
    const existing = cart.find(it => it.id === product.id && it.size === product.size);
    if (existing) existing.qty += 1;
    else cart.push({ ...product, qty: 1 });

    saveCart();
    updateCartUI();
    toast(`${product.name} (${product.size}) agregada al carrito`);
  }

  function setCartOpen(open) {
    const panel = $('#cartPanel');
    panel.classList.toggle('open', open);
    panel.setAttribute('aria-hidden', String(!open));
    $('#overlay').classList.toggle('show', open);
    document.body.classList.toggle('no-scroll', open);
  }

  /* ---------- CATÁLOGO ---------- */
  function bindCatalog() {
    $$('.product').forEach(card => {
      const flip = $('.flip', card);
      const flipBtn = $('.flip-btn', card);
      const sizes = $('.sizes', card);
      const addBtn = $('.add-btn', card);

      function toggleFlip() {
        const flipped = flip.classList.toggle('flipped');
        flipBtn.textContent = flipped ? 'Ver frente' : 'Ver espalda';
      }

      flip.addEventListener('click', toggleFlip);
      flipBtn.addEventListener('click', toggleFlip);
      flip.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleFlip();
        }
      });

      sizes.addEventListener('click', e => {
        const btn = e.target.closest('.size');
        if (!btn) return;
        $$('.size', sizes).forEach(b => b.classList.toggle('active', b === btn));
      });

      addBtn.addEventListener('click', () => {
        const size = $('.size.active', card);
        if (!size) {
          toast('Selecciona una talla (S, M o G)');
          sizes.classList.remove('shake');
          void sizes.offsetWidth;
          sizes.classList.add('shake');
          return;
        }

        addToCart({
          id: card.dataset.id,
          name: card.dataset.name,
          size: size.dataset.size,
          price: Number(card.dataset.price) || PRICE_SINGLE,
          img: $('.face-front img', card).getAttribute('src')
        });

        addBtn.classList.add('added');
        setTimeout(() => addBtn.classList.remove('added'), 900);
      });
    });
  }

  function bindCart() {
    $('#cartBtn').addEventListener('click', () => setCartOpen(true));
    $('#cartClose').addEventListener('click', () => setCartOpen(false));
    $('#overlay').addEventListener('click', () => setCartOpen(false));

    $('#clearCart').addEventListener('click', () => {
      if (!cart.length) return;
      cart = [];
      saveCart();
      updateCartUI();
      toast('Carrito vaciado');
    });

    $('#cartItems').addEventListener('click', e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const idx = Number(btn.dataset.idx);
      const act = btn.dataset.act;
      if (!cart[idx]) return;

      if (act === 'inc') cart[idx].qty += 1;
      if (act === 'dec') cart[idx].qty -= 1;
      if (act === 'remove' || cart[idx].qty <= 0) cart.splice(idx, 1);

      saveCart();
      updateCartUI();
    });
  }

  /* ---------- TRANSFERENCIA ---------- */
  function bindPayment() {
    const pay = $('#pay');

    $('#payBtn').addEventListener('click', () => {
      if (!cart.length) return toast('Tu carrito está vacío');

      $('#concept').textContent = buildConcept();
      $('#payTotal').textContent = money(computeTotals().total) + ' MXN';
      $('#otherPay').href = buildWhatsAppURL(false);
      $('#proof').hidden = true;
      $('#paidBtn').hidden = false;
      pay.hidden = false;
    });

    $('#paidBtn').addEventListener('click', () => {
      $('#sendBtn').href = buildWhatsAppURL(true);
      $('#proof').hidden = false;
      $('#paidBtn').hidden = true;
    });

    $('#copyClabe').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#clabe').textContent.trim());
        toast('CLABE copiada');
      } catch (e) {
        toast('Cópiala manualmente');
      }
    });

    $('#payClose').addEventListener('click', () => { pay.hidden = true; });

    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!pay.hidden) pay.hidden = true;
      else setCartOpen(false);
    });
  }

  /* ---------- MENÚ MÓVIL ---------- */
  function bindMenu() {
    const btn = $('#menuBtn');
    const nav = $('#nav');

    function setMenu(open) {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? '✕' : '☰';
    }

    btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    $$('a, .cart-btn', nav).forEach(el => el.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', e => {
      if (!nav.contains(e.target) && !btn.contains(e.target)) setMenu(false);
    });
  }

  /* ---------- HEADER Y BANNERS ---------- */
  function bindScroll() {
    const header = $('#header');
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 30);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const banners = $$('.bg-banners img');
    const map = { inicio: 0, catalogo: 1, drop: 2, faq: 0 };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        banners.forEach((img, i) => img.classList.toggle('on', i === map[entry.target.id]));
      });
    }, { rootMargin: '-45% 0px -54% 0px' });

    Object.keys(map).forEach(id => observer.observe($('#' + id)));
  }

  /* ---------- INIT ---------- */
  function init() {
    bindCatalog();
    bindCart();
    bindPayment();
    bindMenu();
    bindScroll();
    updateCartUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();