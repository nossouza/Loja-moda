import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, 'data');
const UPLOADS = path.join(__dirname, 'public', 'uploads');
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

let stripe = null;
if (process.env.STRIPE_SECRET_KEY) {
  const { default: Stripe } = await import('stripe');
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
}

// ── Simple JSON storage (serialised writes) ──────────────────
let writeChain = Promise.resolve();
const read = async (name) => JSON.parse(await fs.readFile(path.join(DATA, name), 'utf8'));
const write = (name, data) =>
  (writeChain = writeChain.then(() =>
    fs.writeFile(path.join(DATA, name), JSON.stringify(data, null, 2))));

const money = (n) => Math.round(n * 100) / 100;
const slugify = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const app = express();
app.use(express.json({ limit: '12mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Placeholder garment silhouettes (SVG, transparent background) ──
// Rendered with fabric shading so they read well under the spotlight.
const SIL = {
  gown: {
    d: 'M262 118 L272 116 L288 186 Q300 194 312 186 L328 116 L338 118 L346 196 Q354 262 342 330 Q336 362 344 392 Q384 540 470 770 Q300 800 130 770 Q216 540 256 392 Q264 362 258 330 Q246 262 254 196 Z',
    folds: ['M300 400 Q296 600 292 785', 'M285 396 Q250 580 205 778', 'M315 396 Q350 580 395 778', 'M270 392 Q215 600 160 770', 'M330 392 Q385 600 440 770'],
    lines: ['M258 330 Q300 344 342 330'],
  },
  dress: {
    d: 'M266 120 L274 118 L290 190 Q300 200 310 190 L326 118 L334 120 L348 200 Q358 280 346 360 Q352 520 380 700 Q300 718 220 700 Q248 520 254 360 Q242 280 252 200 Z',
    folds: ['M262 210 Q300 250 338 210', 'M258 236 Q300 282 342 236', 'M290 380 Q284 540 268 705', 'M312 380 Q318 540 334 705'],
    lines: [],
  },
  coat: {
    d: 'M268 98 Q300 116 332 98 L348 106 Q422 128 442 190 Q462 330 457 525 L407 530 Q402 390 394 270 Q414 470 374 708 Q300 724 226 708 Q186 470 206 270 Q198 390 193 530 L143 525 Q138 330 158 190 Q178 128 252 106 Z',
    folds: ['M232 300 Q214 500 232 704', 'M368 300 Q386 500 368 704', 'M300 330 L300 716', 'M420 260 Q432 400 432 520', 'M180 260 Q168 400 168 520'],
    lines: ['M268 98 L300 320 L332 98', 'M300 320 L300 716'],
  },
  cape: {
    d: 'M268 108 Q300 124 332 108 Q362 112 374 142 Q472 360 488 690 Q300 732 112 690 Q128 360 226 142 Q238 112 268 108 Z',
    folds: ['M272 165 Q222 420 182 704', 'M300 175 Q300 450 300 720', 'M328 165 Q378 420 418 704', 'M252 152 Q170 400 140 692', 'M348 152 Q430 400 460 692'],
    lines: ['M226 142 Q300 176 374 142'],
  },
  blazer: {
    d: 'M268 120 Q300 136 332 120 L350 126 L444 160 Q456 320 449 500 L409 503 Q406 350 396 262 Q382 350 392 486 Q300 506 208 486 Q218 350 204 262 Q194 350 191 503 L151 500 Q144 320 156 160 L250 126 Z',
    folds: ['M240 300 Q232 400 238 488', 'M360 300 Q368 400 362 488', 'M424 220 Q434 360 430 495', 'M176 220 Q166 360 170 495'],
    lines: ['M268 120 L252 170 L276 182 L300 340 L324 182 L348 170 L332 120', 'M300 340 L300 500', 'M296 380 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0'],
  },
  trouser: {
    d: 'M226 140 L374 140 L380 168 Q414 450 446 752 L330 758 Q312 460 300 300 Q288 460 270 758 L154 752 Q186 450 220 168 Z',
    folds: ['M246 200 Q232 480 212 754', 'M354 200 Q368 480 388 754', 'M300 300 L300 320'],
    lines: ['M222 168 L378 168', 'M300 140 L300 300'],
  },
  knit: {
    d: 'M262 108 L338 108 L342 166 Q422 176 447 232 Q472 380 472 522 L432 532 L420 302 Q422 422 412 548 Q300 564 188 548 Q178 422 180 302 L168 532 L128 522 Q128 380 153 232 Q178 176 258 166 Z',
    folds: ['M262 130 L338 130', 'M262 150 L338 150', 'M240 260 Q230 400 238 540', 'M360 260 Q370 400 362 540', 'M300 200 Q296 380 300 556'],
    lines: ['M188 530 Q300 546 412 530', 'M130 508 L170 516', 'M470 508 L430 516'],
  },
  corset: {
    d: 'M222 210 Q262 186 300 200 Q338 186 378 210 L392 236 Q374 340 386 500 Q300 528 214 500 Q226 340 208 236 Z',
    folds: [],
    lines: ['M246 214 Q238 360 246 506', 'M272 204 Q266 360 272 516', 'M300 202 L300 520', 'M328 204 Q334 360 328 516', 'M354 214 Q362 360 354 506', 'M240 140 L246 212', 'M360 140 L354 212'],
  },
  bag: {
    d: 'M160 420 Q300 380 440 420 Q456 600 300 650 Q144 600 160 420 Z',
    folds: ['M200 450 Q300 430 400 450', 'M210 560 Q300 600 390 560'],
    lines: [],
    extra: '<path d="M215 420 Q300 170 385 420" fill="none" stroke="url(#metal)" stroke-width="14" stroke-linecap="round"/>',
  },
};

const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hex2rgb(a).map((v, i) => Math.round(v + (hex2rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

app.get('/img/look.svg', (req, res) => {
  const s = SIL[req.query.k] || SIL.dress;
  const c = /^#[0-9a-f]{6}$/i.test(req.query.c) ? req.query.c : '#1a1a1c';
  const hi = mix(c, '#fff4e6', 0.32), lo = mix(c, '#000000', 0.7);
  const fold = (d) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="10" filter="url(#b)"/>` +
    `<path d="${d}" transform="translate(5 0)" fill="none" stroke="#fff" stroke-opacity=".10" stroke-width="4" filter="url(#b)"/>`;
  res.set('Cache-Control', 'public, max-age=86400').type('image/svg+xml').send(
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
<defs>
  <linearGradient id="f" x1="0" x2="1"><stop offset="0" stop-color="${lo}"/><stop offset=".3" stop-color="${c}"/><stop offset=".5" stop-color="${hi}"/><stop offset=".7" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
  <radialGradient id="h" cx=".5" cy="0" r=".75"><stop offset="0" stop-color="#fff6ea" stop-opacity=".38"/><stop offset="1" stop-color="#fff6ea" stop-opacity="0"/></radialGradient>
  <linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
  <linearGradient id="metal" x1="0" x2="1"><stop offset="0" stop-color="#555"/><stop offset=".5" stop-color="#eee"/><stop offset="1" stop-color="#555"/></linearGradient>
  <filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
  <clipPath id="c"><path d="${s.d}"/></clipPath>
</defs>
${s.extra || ''}
<g clip-path="url(#c)">
  <rect width="600" height="800" fill="url(#f)"/>
  ${s.folds.map(fold).join('')}
  <rect width="600" height="800" fill="url(#h)"/>
  <rect width="600" height="800" fill="url(#v)"/>
  ${s.lines.map((d) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="2"/>`).join('')}
</g>
</svg>`);
});

// ── Public API ───────────────────────────────────────────────
app.get('/api/config', (_req, res) => {
  res.json({
    brand: config.brand, currency: config.currency, locale: config.locale,
    shipping: config.shipping, provinces: config.provinces,
    taxRates: config.taxRates, categories: config.categories, silhouettes: config.silhouettes,
    payments: stripe ? 'stripe' : 'demo',
  });
});

app.get('/api/products', async (_req, res) => {
  res.json((await read('products.json')).filter((p) => p.active));
});

app.get('/api/products/:slug', async (req, res) => {
  const p = (await read('products.json')).find((x) => x.slug === req.params.slug && x.active);
  p ? res.json(p) : res.status(404).json({ error: 'Product not found' });
});

// Computes totals on the server — never trust prices from the browser.
function priceCart(items, products, province) {
  const lines = [];
  for (const it of items || []) {
    const p = products.find((x) => x.id === it.id && x.active);
    const qty = Math.max(1, Math.min(10, parseInt(it.qty, 10) || 1));
    if (!p) throw new Error('A product in your bag is no longer available.');
    if (!(it.size in p.sizes)) throw new Error(`Invalid size for ${p.name}.`);
    if (p.sizes[it.size] < qty) throw new Error(`Only ${p.sizes[it.size]} left of ${p.name} in ${it.size}.`);
    const color = p.colors.find((c) => c.name === it.color)?.name || p.colors[0]?.name || '';
    lines.push({ id: p.id, name: p.name, size: it.size, color, qty, unitPrice: p.price, total: money(p.price * qty) });
  }
  if (!lines.length) throw new Error('Your bag is empty.');
  const subtotal = money(lines.reduce((s, l) => s + l.total, 0));
  const shipping = subtotal >= config.shipping.freeOver ? 0 : config.shipping.flatRate;
  const tax = config.taxRates[province];
  if (!tax) throw new Error('Please choose a valid province.');
  const taxAmount = money((subtotal + shipping) * tax.rate);
  return { lines, subtotal, shipping, taxLabel: tax.label, tax: taxAmount, total: money(subtotal + shipping + taxAmount) };
}

async function markPaid(orderId) {
  const orders = await read('orders.json');
  const order = orders.find((o) => o.id === orderId);
  if (!order || order.status !== 'pending') return order;
  const products = await read('products.json');
  for (const l of order.lines) {
    const p = products.find((x) => x.id === l.id);
    if (p && l.size in p.sizes) p.sizes[l.size] = Math.max(0, p.sizes[l.size] - l.qty);
  }
  order.status = 'paid';
  order.paidAt = new Date().toISOString();
  await write('products.json', products);
  await write('orders.json', orders);
  return order;
}

app.post('/api/checkout', async (req, res) => {
  try {
    const { items, customer = {} } = req.body;
    const required = ['name', 'email', 'address', 'city', 'province', 'postal'];
    for (const f of required) if (!String(customer[f] || '').trim()) throw new Error('Please complete all delivery fields.');
    if (!/^\S+@\S+\.\S+$/.test(customer.email)) throw new Error('Please enter a valid email.');
    if (!/^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(customer.postal.trim())) throw new Error('Please enter a valid Canadian postal code (e.g. M5V 2T6).');

    const products = await read('products.json');
    const priced = priceCart(items, products, customer.province);
    const order = {
      id: 'ORD-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
      createdAt: new Date().toISOString(),
      status: 'pending',
      customer: Object.fromEntries(required.concat('phone').map((k) => [k, String(customer[k] || '').trim().slice(0, 200)])),
      ...priced,
    };
    const orders = await read('orders.json');
    orders.unshift(order);
    await write('orders.json', orders);

    if (!stripe) {
      await markPaid(order.id); // demo mode: payment is simulated
      return res.json({ redirect: `/#/success/${order.id}` });
    }

    const cents = (n) => Math.round(n * 100);
    const cur = config.currency.toLowerCase();
    const line_items = priced.lines.map((l) => ({
      quantity: l.qty,
      price_data: { currency: cur, unit_amount: cents(l.unitPrice), product_data: { name: `${l.name} — ${l.color} / ${l.size}` } },
    }));
    if (priced.shipping) line_items.push({ quantity: 1, price_data: { currency: cur, unit_amount: cents(priced.shipping), product_data: { name: 'Shipping' } } });
    line_items.push({ quantity: 1, price_data: { currency: cur, unit_amount: cents(priced.tax), product_data: { name: `Sales tax (${priced.taxLabel})` } } });

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      customer_email: order.customer.email,
      metadata: { orderId: order.id },
      success_url: `${BASE_URL}/#/success/${order.id}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${BASE_URL}/#/checkout`,
    });
    res.json({ redirect: session.url });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/orders/:id', async (req, res) => {
  let order = (await read('orders.json')).find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (stripe && order.status === 'pending' && req.query.session_id) {
    const s = await stripe.checkout.sessions.retrieve(String(req.query.session_id));
    if (s.payment_status === 'paid' && s.metadata?.orderId === order.id) order = await markPaid(order.id);
  }
  // Return only what the confirmation page needs.
  res.json({ id: order.id, status: order.status, lines: order.lines, subtotal: order.subtotal,
    shipping: order.shipping, tax: order.tax, taxLabel: order.taxLabel, total: order.total,
    firstName: order.customer.name.split(' ')[0] });
});

// ── Admin API ────────────────────────────────────────────────
const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const admin = express.Router();
admin.use((req, res, next) =>
  safeEq(req.get('x-admin-password') || '', ADMIN_PASSWORD) ? next() : res.status(401).json({ error: 'Unauthorized' }));

admin.get('/products', async (_req, res) => res.json(await read('products.json')));

function cleanProduct(b, existing = {}) {
  const name = String(b.name || '').trim();
  if (!name) throw new Error('Name is required');
  const price = Number(b.price);
  if (!(price >= 0)) throw new Error('Price must be a number');
  return {
    ...existing,
    name,
    slug: existing.slug || slugify(name) + '-' + crypto.randomBytes(2).toString('hex'),
    category: String(b.category || config.categories[0]),
    price: money(price),
    compareAt: b.compareAt ? money(Number(b.compareAt)) : null,
    description: String(b.description || ''),
    details: Array.isArray(b.details) ? b.details.map(String).filter(Boolean) : [],
    colors: Array.isArray(b.colors) ? b.colors.filter((c) => c && c.name).map((c) => ({ name: String(c.name), hex: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#cccccc' })) : [],
    sizes: Object.fromEntries(Object.entries(b.sizes || {}).map(([k, v]) => [String(k), Math.max(0, parseInt(v, 10) || 0)])),
    images: Array.isArray(b.images) ? b.images.map(String).filter(Boolean) : [],
    tone: /^#[0-9a-f]{6}$/i.test(b.tone) ? b.tone : existing.tone || '#d9ccb8',
    featured: !!b.featured,
    active: b.active !== false,
    isNew: !!b.isNew,
    kind: config.silhouettes.includes(b.kind) ? b.kind : existing.kind || 'dress',
    look: parseInt(b.look, 10) || existing.look || null,
    material: String(b.material || ''),
    edition: b.edition ? String(b.edition) : null,
  };
}

admin.post('/products', async (req, res) => {
  try {
    const products = await read('products.json');
    const p = { id: 'p' + crypto.randomBytes(4).toString('hex'), ...cleanProduct(req.body) };
    products.push(p);
    await write('products.json', products);
    res.json(p);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

admin.put('/products/:id', async (req, res) => {
  try {
    const products = await read('products.json');
    const i = products.findIndex((p) => p.id === req.params.id);
    if (i < 0) return res.status(404).json({ error: 'Not found' });
    products[i] = cleanProduct(req.body, products[i]);
    await write('products.json', products);
    res.json(products[i]);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

admin.delete('/products/:id', async (req, res) => {
  const products = (await read('products.json')).filter((p) => p.id !== req.params.id);
  await write('products.json', products);
  res.json({ ok: true });
});

admin.get('/orders', async (_req, res) => res.json(await read('orders.json')));

admin.put('/orders/:id', async (req, res) => {
  const allowed = ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status' });
  const orders = await read('orders.json');
  const o = orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Not found' });
  o.status = req.body.status;
  if (req.body.tracking !== undefined) o.tracking = String(req.body.tracking).slice(0, 100);
  await write('orders.json', orders);
  res.json(o);
});

admin.post('/upload', async (req, res) => {
  const m = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/.exec(req.body.dataUrl || '');
  if (!m) return res.status(400).json({ error: 'Send a PNG, JPG, WEBP or GIF image' });
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  const file = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  await fs.writeFile(path.join(UPLOADS, file), Buffer.from(m[2], 'base64'));
  res.json({ url: `/uploads/${file}` });
});

app.use('/api/admin', admin);

app.listen(PORT, () => {
  console.log(`\n  ${config.brand.name} → ${BASE_URL}`);
  console.log(`  Admin        → ${BASE_URL}/admin.html`);
  console.log(`  Payments     → ${stripe ? 'Stripe (live checkout)' : 'DEMO mode (set STRIPE_SECRET_KEY to accept real payments)'}`);
  if (ADMIN_PASSWORD === 'admin123') console.log('  ⚠  Using default admin password — set ADMIN_PASSWORD before going live.\n');
});
