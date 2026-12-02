// ═══════════════════════════════════════════════════════════
//  Storefront — dark couture edition
// ═══════════════════════════════════════════════════════════
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
let CFG, PRODUCTS = [];
let bag = [];
try { bag = JSON.parse(localStorage.getItem('bag') || '[]'); } catch {}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Number(n).toLocaleString('en-CA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const fmt = (n) => `$${num(n)}`;
const priceHTML = (p) => `<span class="price">${fmt(p.price)}<small>${CFG.currency}</small></span>`;
const pad = (n) => String(n ?? '').padStart(2, '0');
const find = (id) => PRODUCTS.find((p) => p.id === id);
const inStock = (p) => Object.values(p.sizes).some((n) => n > 0);
const hasPhoto = (p) => !!p.images?.length;
const img = (p, i = 0) => p.images?.[i] || '';
const SCENE = { runway: '/img/scene/runway.jpg', spot: '/img/scene/spotlight.jpg', podium: '/img/scene/podium.jpg' };

/** A real photograph that "switches on": dark until the lights come up.
 *  Pieces without their own photograph stand on the empty podium, waiting to be unveiled. */
const stage = (p, { src, cls = '', light = true, tag = 'div', href = '' } = {}) => {
  const photo = src || img(p);
  return `
  <${tag} class="stage ${photo ? 'has-piece' : 'empty'} ${cls}" ${light ? 'data-light' : ''} ${href ? `href="${href}"` : ''}>
    <img class="set" src="${photo || SCENE.podium}" alt="${photo ? esc(p.name) : ''}" loading="lazy" decoding="async" />
    ${photo ? '' : '<span class="await caps">Unveiling soon</span>'}
  </${tag}>`;
};

function saveBag() {
  try { localStorage.setItem('bag', JSON.stringify(bag)); } catch {}
  renderBag();
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

// ── Lighting: stages switch on as they enter, off as they leave ──
let lightObs, revealObs;
function lightUp(el) {
  if (el.classList.contains('lit')) return;
  el.classList.add('lit', 'flicker');
  setTimeout(() => el.classList.remove('flicker'), 1200);
}
function observe() {
  lightObs?.disconnect(); revealObs?.disconnect();
  lightObs = new IntersectionObserver((entries) => entries.forEach((e) => {
    const target = e.target.closest('.look') || e.target;
    if (e.intersectionRatio >= 0.45) { lightUp(e.target); target.classList.add('lit'); }
    else if (e.intersectionRatio < 0.12 && e.target.dataset.light !== 'stay') { e.target.classList.remove('lit'); target.classList.remove('lit'); }
  }), { threshold: [0, 0.12, 0.45] });
  $$('[data-light]', app).forEach((el) => lightObs.observe(el));
  revealObs = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); }
  }), { threshold: 0.2 });
  $$('.reveal', app).forEach((el) => revealObs.observe(el));
}

// ═══ Pages ═══════════════════════════════════════════════
function home() {
  const looks = [...PRODUCTS].sort((a, b) => (a.look || 99) - (b.look || 99));
  const shown = looks.filter(hasPhoto);
  const B = CFG.brand;
  const words = [B.collection, B.season, 'Numbered editions', 'Made by hand', B.collection, B.season, 'Numbered editions', 'Made by hand'];
  app.innerHTML = `
    <section class="hero" id="hero">
      <div class="hero-photo" aria-hidden="true">
        <img class="amb" src="${SCENE.runway}" alt="" />
        <img class="main" src="${SCENE.runway}" alt="" fetchpriority="high" />
      </div>
      <div class="hero-meta">
        <div class="left">
          <span class="caps muted">${esc(B.collection)} · ${esc(B.season)}</span>
          <h1>${esc(B.tagline)}</h1>
        </div>
        <div></div>
        <div class="right"><a class="link" href="#/collection">Enter the collection</a></div>
      </div>
    </section>

    <div class="marquee" aria-hidden="true"><div class="marquee-track">
      ${[...words, ...words].map((w, i) => `<span>${i % 2 ? esc(w) : `<b>${esc(w)}</b>`}</span><span>✦</span>`).join('')}
    </div></div>

    <section class="spot" data-light>
      <div class="spot-photo"><img src="${SCENE.spot}" alt="A look under a single spotlight" loading="lazy" /></div>
      <div class="spot-text">
        <span class="caps muted">${esc(B.season)}</span>
        <h2>The <em>show</em></h2>
        <p>Each piece walks alone, under a single light.</p>
      </div>
    </section>

    ${shown.length ? `<div class="runway">
      ${shown.map((p) => `
      <section class="look">
        <div class="look-side left">
          <span class="look-num">${pad(p.look)}</span>
          <span class="caps muted">Look ${pad(p.look)} · ${esc(p.category)}</span>
          <h3>${esc(p.name)}</h3>
          <span class="muted">${esc(p.material)}</span>
          <div class="mobile-only" style="flex-direction:column;gap:14px;align-items:inherit">${priceHTML(p)}<a class="link" href="#/p/${p.slug}">Discover</a></div>
        </div>
        ${stage(p, { tag: 'a', href: `#/p/${p.slug}` })}
        <div class="look-side right">
          ${p.edition ? `<span class="caps" style="color:var(--accent)">${esc(p.edition)}</span>` : '<span class="caps muted">Atelier piece</span>'}
          ${priceHTML(p)}
          <a class="link" href="#/p/${p.slug}">Discover the piece</a>
        </div>
      </section>`).join('')}
    </div>` : ''}

    <section class="home-collection">
      <div class="related-head reveal"><h2>The collection</h2><a class="link" href="#/collection">All pieces</a></div>
      <div class="grid">${looks.slice(0, 6).map(card).join('')}</div>
    </section>

    <section class="manifesto">
      <blockquote class="reveal">“We work in the dark so that the <em>light</em> has something to reveal.”</blockquote>
      <a class="link reveal" href="#/maison">The Maison</a>
    </section>

    <section class="pillars">
      <div class="reveal"><i>I.</i><h3>Numbered editions</h3><p class="muted">Most pieces exist in editions of fewer than thirty, numbered by hand and never reproduced.</p></div>
      <div class="reveal"><i>II.</i><h3>The atelier</h3><p class="muted">Cut, draped and finished by hand from the rarest silks, cashmere and leathers.</p></div>
      <div class="reveal"><i>III.</i><h3>Private client</h3><p class="muted">Complimentary express delivery, fittings and alterations by appointment.</p></div>
    </section>`;

  // Hero: the house lights come up after the intro
  setTimeout(() => $('.hero')?.classList.add('on'), introDelay);
}

const card = (p) => `
  <a class="card" href="#/p/${p.slug}">
    ${stage(p, { light: false })}
    <span class="card-tag caps">Look ${pad(p.look)}</span>
    ${!inStock(p) ? '<span class="card-tag right caps">Sold out</span>' : p.edition ? `<span class="card-tag right caps">${esc(p.edition.replace('Numbered edition', 'Edition'))}</span>` : ''}
    <div class="card-info"><h3>${esc(p.name)}</h3>${priceHTML(p)}</div>
  </a>`;

function collection(params) {
  const cat = params.get('cat') || 'All';
  const list = PRODUCTS.filter((p) => cat === 'All' || p.category === cat).sort((a, b) => (a.look || 99) - (b.look || 99));
  app.innerHTML = `
    <div class="page-head fade-in">
      <span class="caps muted">${esc(CFG.brand.collection)}</span>
      <h1>${cat === 'All' ? 'The Collection' : esc(cat)}</h1>
    </div>
    <nav class="filters">${['All', ...CFG.categories].map((c) => `<a class="${c === cat ? 'active' : ''}" href="#/collection${c === 'All' ? '' : `?cat=${encodeURIComponent(c)}`}">${c}</a>`).join('')}</nav>
    <div class="grid">${list.map(card).join('') || '<p class="muted" style="padding:80px;text-align:center;grid-column:1/-1">No pieces in this category yet.</p>'}
    </div>`;
}

function product(slug) {
  const p = PRODUCTS.find((x) => x.slug === slug);
  if (!p) return notFound();
  let color = p.colors[0]?.name, size = null;
  const sizes = Object.entries(p.sizes);
  if (sizes.length === 1 && sizes[0][1] > 0) size = sizes[0][0];
  const related = PRODUCTS.filter((x) => x.id !== p.id).sort((a, b) => (a.category === p.category ? -1 : 1) - (b.category === p.category ? -1 : 1)).slice(0, 3);

  app.innerHTML = `
    <div class="pdp">
      <div class="pdp-stage">
        ${stage(p, { light: false, cls: 'main-stage' })}
        ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((s, i) => `<button data-img="${i}" class="${i ? '' : 'active'}" aria-label="Image ${i + 1}"><img src="${esc(s)}" alt="" /></button>`).join('')}</div>` : ''}
      </div>
      <div class="pdp-info fade-in">
        <div class="crumbs caps"><a href="#/collection">Collection</a> &nbsp;/&nbsp; <a href="#/collection?cat=${encodeURIComponent(p.category)}">${esc(p.category)}</a></div>
        <div style="display:flex;flex-direction:column;gap:18px">
          <span class="caps muted">Look ${pad(p.look)}</span>
          <h1>${esc(p.name)}</h1>
          ${priceHTML(p)}
          ${p.edition ? `<span class="edition caps">${esc(p.edition)}</span>` : ''}
        </div>
        <p class="lede">${esc(p.description)}</p>
        ${p.colors.length ? `<div><div class="opt-label caps"><span>Colour</span><b id="colorName">${esc(color)}</b></div>
          <div class="color-opts">${p.colors.map((c, i) => `<button class="color-opt ${i ? '' : 'active'}" data-color="${esc(c.name)}" data-hex="${c.hex}" style="background:${c.hex}" aria-label="${esc(c.name)}"></button>`).join('')}</div></div>` : ''}
        <div><div class="opt-label caps"><span>Size</span><a href="#/services">Size guide</a></div>
          <div class="size-opts">${sizes.map(([s, n]) => `<button class="size-opt ${s === size ? 'active' : ''}" data-size="${esc(s)}" ${n ? '' : 'disabled'}>${esc(s)}</button>`).join('')}</div>
          <div class="stock-note" id="stockNote"></div></div>
        <div class="actions">
          <button class="btn block" id="addBtn" ${inStock(p) ? '' : 'disabled'}></button>
          <a class="btn ghost block" href="mailto:${esc(CFG.brand.email)}?subject=${encodeURIComponent('Private appointment — ' + p.name)}">Request a private appointment</a>
        </div>
        <div>
          <details open><summary>Composition &amp; craft</summary><ul>${[p.material, ...p.details].filter(Boolean).map((d) => `<li>${esc(d)}</li>`).join('')}</ul></details>
          <details><summary>Delivery &amp; returns</summary><p>Complimentary express delivery across Canada, presented in our signature box. Returns are accepted within 14 days, unworn and with the numbered seal intact.</p></details>
          <details><summary>Care</summary><p>Entrust this piece to a specialist cleaner. Store on the padded hanger and in the cotton garment cover provided.</p></details>
        </div>
      </div>
    </div>
    ${related.length ? `<section class="related"><div class="related-head"><h2>Continue the show</h2><a class="link" href="#/collection">All looks</a></div>
      <div class="grid">${related.map(card).join('')}</div></section>` : ''}`;

  const main = $('.main-stage');
  setTimeout(() => lightUp(main), 250);

  const addBtn = $('#addBtn');
  const update = () => {
    const n = size ? p.sizes[size] : 0;
    $('#stockNote').textContent = size && n <= 2 ? (n === 1 ? 'The last piece in this size' : `Only ${n} remaining in this size`) : '';
    addBtn.textContent = !inStock(p) ? 'Sold out' : size ? 'Add to bag' : 'Select a size';
  };
  update();
  $$('.color-opt', app).forEach((b) => (b.onclick = () => {
    $$('.color-opt', app).forEach((x) => x.classList.remove('active'));
    b.classList.add('active'); color = b.dataset.color; $('#colorName').textContent = color;
  }));
  $$('.size-opt', app).forEach((b) => (b.onclick = () => {
    $$('.size-opt', app).forEach((x) => x.classList.remove('active'));
    b.classList.add('active'); size = b.dataset.size; update();
  }));
  $$('[data-img]', app).forEach((b) => (b.onclick = () => {
    $$('[data-img]', app).forEach((x) => x.classList.remove('active')); b.classList.add('active');
    $('.set', main).src = p.images[+b.dataset.img];
  }));
  addBtn.onclick = () => {
    if (!size) return toast('Please select a size');
    const line = bag.find((l) => l.id === p.id && l.size === size && l.color === color);
    if ((line ? line.qty : 0) + 1 > p.sizes[size]) return toast('No further pieces available in this size');
    line ? line.qty++ : bag.push({ id: p.id, size, color, qty: 1 });
    saveBag(); openBag();
  };
}

function totals(province) {
  const subtotal = bag.reduce((s, l) => s + (find(l.id)?.price || 0) * l.qty, 0);
  const shipping = !subtotal || subtotal >= CFG.shipping.freeOver ? 0 : CFG.shipping.flatRate;
  const t = CFG.taxRates[province];
  const tax = t ? Math.round((subtotal + shipping) * t.rate * 100) / 100 : null;
  return { subtotal, shipping, tax, taxLabel: t?.label, total: subtotal + shipping + (tax || 0) };
}

function checkout() {
  if (!bag.length) { app.innerHTML = `<div class="container empty" style="padding-top:200px"><h2>Your selection is empty</h2><a class="btn" href="#/collection">Discover the collection</a></div>`; return; }
  app.innerHTML = `
    <div class="container">
      <div class="page-head"><span class="caps muted">Secure checkout</span><h1 style="font-size:clamp(48px,7vw,110px)">Checkout</h1></div>
      <div class="checkout">
        <form id="coForm" novalidate>
          <h2>Delivery</h2>
          <div class="form-grid">
            <div class="field full"><label>Full name</label><input name="name" autocomplete="name" required /></div>
            <div class="field"><label>Email</label><input name="email" type="email" autocomplete="email" required /></div>
            <div class="field"><label>Telephone</label><input name="phone" type="tel" autocomplete="tel" /></div>
            <div class="field full"><label>Address</label><input name="address" autocomplete="street-address" required /></div>
            <div class="field"><label>City</label><input name="city" autocomplete="address-level2" required /></div>
            <div class="field"><label>Province</label><select name="province" required>
              <option value="">Select</option>${Object.entries(CFG.provinces).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
            <div class="field"><label>Postal code</label><input name="postal" autocomplete="postal-code" placeholder="A1A 1A1" required /></div>
            <div class="field"><label>Country</label><input value="Canada" disabled /></div>
          </div>
          <p class="error" id="coErr"></p>
          ${CFG.payments === 'demo' ? '<p class="notice">Demonstration mode — no payment will be taken. Connect Stripe on the server to accept real payments.</p>' : ''}
          <button class="btn block" id="payBtn" style="margin-top:26px">${CFG.payments === 'stripe' ? 'Continue to secure payment' : 'Place order'}</button>
        </form>
        <aside class="summary" id="coSummary"></aside>
      </div>
    </div>`;
  const form = $('#coForm');
  const paint = () => {
    const t = totals(form.province.value);
    $('#coSummary').innerHTML = `<span class="caps muted">Your selection</span>
      ${bag.map((l) => { const p = find(l.id); return p ? `<div class="row"><span><span class="serif" style="font-size:16px">${esc(p.name)}</span><br/><span class="muted">${esc(l.color)} · ${esc(l.size)} · ×${l.qty}</span></span><span>${fmt(p.price * l.qty)}</span></div>` : ''; }).join('')}
      <div class="row" style="margin-top:10px"><span class="muted">Subtotal</span><span>${fmt(t.subtotal)}</span></div>
      <div class="row"><span class="muted">Express delivery</span><span>${t.shipping ? fmt(t.shipping) : 'Complimentary'}</span></div>
      <div class="row"><span class="muted">Tax${t.taxLabel ? ` · ${t.taxLabel}` : ''}</span><span>${t.tax == null ? '—' : fmt(t.tax)}</span></div>
      <div class="row total"><span>Total</span><span>${fmt(t.total)} <small class="caps muted" style="font-family:var(--sans)">${CFG.currency}</small></span></div>`;
  };
  paint();
  form.province.onchange = paint;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('#payBtn'); btn.disabled = true; $('#coErr').textContent = '';
    try {
      const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: bag, customer: Object.fromEntries(new FormData(form)) }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      if (CFG.payments === 'demo') { bag = []; saveBag(); }
      location.href = data.redirect;
    } catch (err) { $('#coErr').textContent = err.message || 'Something went wrong.'; btn.disabled = false; }
  };
}

async function success(id, params) {
  app.innerHTML = `<div class="container success"><p class="caps muted">Confirming your order</p></div>`;
  const qs = params.get('session_id') ? `?session_id=${encodeURIComponent(params.get('session_id'))}` : '';
  const r = await fetch(`/api/orders/${encodeURIComponent(id)}${qs}`);
  if (!r.ok) return notFound();
  const o = await r.json();
  if (o.status !== 'pending') { bag = []; saveBag(); await loadProducts(); }
  app.innerHTML = `
    <div class="container success fade-in">
      <span class="caps" style="color:var(--accent)">Order ${esc(o.id)}</span>
      <h1>Thank you, <em>${esc(o.firstName)}</em>.</h1>
      <p class="muted" style="max-width:480px">${o.status === 'pending' ? 'We are awaiting confirmation of your payment.' : 'Your pieces are being prepared by our atelier. A client advisor will be in touch to arrange delivery.'}</p>
      <div class="summary">
        ${o.lines.map((l) => `<div class="row"><span><span class="serif" style="font-size:16px">${esc(l.name)}</span><br/><span class="muted">${esc(l.color)} · ${esc(l.size)} · ×${l.qty}</span></span><span>${fmt(l.total)}</span></div>`).join('')}
        <div class="row"><span class="muted">Express delivery</span><span>${o.shipping ? fmt(o.shipping) : 'Complimentary'}</span></div>
        <div class="row"><span class="muted">Tax · ${esc(o.taxLabel)}</span><span>${fmt(o.tax)}</span></div>
        <div class="row total"><span>Total</span><span>${fmt(o.total)}</span></div>
      </div>
      <a class="link" href="#/collection">Return to the collection</a>
    </div>`;
}

function maison() {
  const B = CFG.brand;
  app.innerHTML = `<div class="container"><div class="page-head fade-in"><span class="caps muted">The House</span><h1>${esc(B.house)} <em>${esc(B.name)}</em></h1></div>
    <div class="prose fade-in"><p style="font-family:var(--serif);font-size:26px;line-height:1.4;color:var(--ink)">${esc(B.about)}</p>
    <h2>Shadow &amp; light</h2><p>Our name means shadow. Every collection begins in a dark studio with a single lamp — a piece is only finished when it holds the light on its own. Volume, drape and texture are our only ornaments.</p>
    <h2>The atelier</h2><p>Each garment is cut, draped and finished by hand. We work with a small circle of mills in Como, Biella and Lyon, and with tanneries that have worked leather the same way for generations.</p>
    <h2>Numbered editions</h2><p>Our most demanding pieces are produced in numbered editions and are never remade. Each carries a hand-stitched label bearing its number and a certificate of authenticity.</p></div></div>`;
}

function services() {
  app.innerHTML = `<div class="container"><div class="page-head fade-in"><span class="caps muted">At your service</span><h1>Client Services</h1></div>
    <div class="prose fade-in">
      <h2>Delivery</h2><p>Complimentary express delivery across Canada, insured and signature-required, presented in our signature box. Orders are dispatched within 2 business days; made-to-order pieces within 8–10 weeks.</p>
      <h2>Taxes</h2><p>Applicable GST, HST, PST or QST is calculated at checkout according to your province.</p>
      <h2>Returns</h2><p>Unworn pieces with the numbered seal intact may be returned within 14 days of delivery. Made-to-order pieces are final.</p>
      <h2>Size guide</h2><p>FR 34 (CA 2) · FR 36 (CA 4) · FR 38 (CA 6) · FR 40 (CA 8) · FR 42 (CA 10). Outerwear and knitwear are cut generously; we suggest your usual size.</p>
      <h2>Private appointments</h2><p>Discover the collection privately, in our salon or at your residence, with fittings and alterations by our atelier. Write to <a href="mailto:${esc(CFG.brand.email)}">${esc(CFG.brand.email)}</a>.</p>
    </div></div>`;
}

function notFound() {
  app.innerHTML = `<div class="container empty" style="padding-top:200px"><h2>Lost in the dark</h2><a class="btn" href="#/">Return home</a></div>`;
}

// ── Bag drawer ───────────────────────────────────────────────
function renderBag() {
  bag = bag.filter((l) => find(l.id));
  const count = bag.reduce((s, l) => s + l.qty, 0);
  $('#bagCount').textContent = `(${count})`;
  if (!bag.length) {
    $('#bagItems').innerHTML = `<div class="empty"><p class="caps">Your selection is empty</p><a class="link" href="#/collection" data-close>Discover the collection</a></div>`;
    $('#bagFoot').innerHTML = '';
    return;
  }
  $('#bagItems').innerHTML = bag.map((l, i) => {
    const p = find(l.id);
    return `<div class="line-item">${stage(p, { light: false, cls: 'lit' })}
      <div><h4>${esc(p.name)}</h4><div class="meta">${esc(l.color)} · ${esc(l.size)}</div>
        <div class="qty"><button data-dec="${i}" aria-label="Decrease">−</button><span>${l.qty}</span><button data-inc="${i}" aria-label="Increase">+</button></div>
        <button class="remove" data-rm="${i}">Remove</button></div>
      <div class="serif">${fmt(p.price * l.qty)}</div></div>`;
  }).join('');
  const t = totals();
  $('#bagFoot').innerHTML = `
    <div class="row"><span class="muted">Express delivery</span><span>Complimentary</span></div>
    <div class="row total"><span>Subtotal</span><span>${fmt(t.subtotal)}</span></div>
    <p class="muted" style="font-size:11px">Taxes calculated at checkout.</p>
    <a class="btn block" href="#/checkout" data-close>Proceed to checkout</a>`;
}
function openBag() { document.body.classList.add('bag-open', 'locked'); }
function closeBag() { document.body.classList.remove('bag-open', 'locked'); }
$('#bagBtn').onclick = openBag;
$('#closeBag').onclick = closeBag;
$('#overlay').onclick = closeBag;
$('#drawer').addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('[data-close]')) closeBag();
  const i = +(t.dataset.inc ?? t.dataset.dec ?? t.dataset.rm ?? -1);
  if (i < 0) return;
  const l = bag[i], p = find(l.id);
  if (t.dataset.inc !== undefined) { if (l.qty < (p.sizes[l.size] || 0)) l.qty++; else toast('No further pieces available'); }
  if (t.dataset.dec !== undefined) l.qty > 1 ? l.qty-- : bag.splice(i, 1);
  if (t.dataset.rm !== undefined) bag.splice(i, 1);
  saveBag();
});
$('#menuBtn').onclick = () => document.body.classList.toggle('menu-open');
$('#menu').onclick = (e) => { if (e.target.closest('a')) document.body.classList.remove('menu-open'); };
$('#newsletter').onsubmit = (e) => { e.preventDefault(); e.target.reset(); toast('Welcome to our correspondence'); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeBag(); document.body.classList.remove('menu-open'); } });
addEventListener('scroll', () => $('#header').classList.toggle('solid', scrollY > 60), { passive: true });

// ── Router ───────────────────────────────────────────────────
function route() {
  const [path, qs] = (location.hash.slice(1) || '/').split('?');
  const params = new URLSearchParams(qs);
  const parts = path.split('/').filter(Boolean);
  closeBag(); document.body.classList.remove('menu-open');
  window.scrollTo(0, 0);
  if (!parts.length) home();
  else if (parts[0] === 'collection' || parts[0] === 'shop') collection(params);
  else if (parts[0] === 'p') product(decodeURIComponent(parts[1] || ''));
  else if (parts[0] === 'checkout') checkout();
  else if (parts[0] === 'success') success(parts[1], params);
  else if (parts[0] === 'maison' || parts[0] === 'about') maison();
  else if (parts[0] === 'services' || parts[0] === 'shipping') services();
  else notFound();
  observe();
  $('#header').classList.toggle('solid', scrollY > 60);
}

async function loadProducts() { PRODUCTS = await (await fetch('/api/products')).json(); }

// The intro plays once per visit; afterwards the lights come up quickly.
let introDelay = 300;
(async function init() {
  let seen = false;
  try { seen = sessionStorage.getItem('intro') === '1'; sessionStorage.setItem('intro', '1'); } catch {}
  CFG = await (await fetch('/api/config')).json();
  const B = CFG.brand;
  $('#introLogo').textContent = B.name;
  introDelay = seen ? 300 : 2100;
  setTimeout(() => $('#intro').classList.add('done'), seen ? 0 : 1700);
  await loadProducts();
  document.title = `${B.name} — ${B.tagline}`;
  $('#logo').textContent = $('#footMark').textContent = B.name;
  $('#menuFoot').textContent = `${B.collection} · ${B.season}`;
  $('#footEmail').href = `mailto:${B.email}`;
  $('#copy').textContent = `© ${new Date().getFullYear()} ${B.house} ${B.name} · ${B.announcement}`;
  renderBag();
  addEventListener('hashchange', () => { introDelay = 300; route(); });
  route();
})();
