const $ = (s, el = document) => el.querySelector(s);
const root = $('#root');
const dlg = $('#dlg');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let CFG, pass = '';
try { pass = sessionStorage.getItem('adminPass') || ''; } catch {}
let tab = 'orders';

const fmt = (n) => new Intl.NumberFormat(CFG.locale, { style: 'currency', currency: CFG.currency }).format(n || 0);
const STATUS = { pending: 'Aguardando pagamento', paid: 'Pago', shipped: 'Enviado', delivered: 'Entregue', cancelled: 'Cancelado', refunded: 'Reembolsado' };

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}

async function api(path, opts = {}) {
  const r = await fetch('/api/admin' + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'x-admin-password': pass },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (r.status === 401) { logout(); throw new Error('Senha incorreta'); }
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Erro');
  return data;
}

function logout() {
  pass = ''; try { sessionStorage.removeItem('adminPass'); } catch {}
  login();
}

function login(msg = '') {
  root.innerHTML = `
    <form class="login" id="loginForm">
      <h1 style="font-size:34px">${esc(CFG.brand.name)}</h1>
      <p class="muted">Painel administrativo</p>
      <input type="password" name="p" placeholder="Senha do admin" autofocus required />
      <p class="error">${esc(msg)}</p>
      <button class="btn block">Entrar</button>
      <a href="/" class="hint">← Voltar para a loja</a>
    </form>`;
  $('#loginForm').onsubmit = async (e) => {
    e.preventDefault();
    pass = e.target.p.value;
    try { await api('/orders'); try { sessionStorage.setItem('adminPass', pass); } catch {} shell(); }
    catch { login('Senha incorreta'); }
  };
}

function shell() {
  root.innerHTML = `
    <header class="adm-head">
      <h1>${esc(CFG.brand.name)} · Admin</h1>
      <div class="tabs">
        <button data-tab="orders" class="${tab === 'orders' ? 'active' : ''}">Pedidos</button>
        <button data-tab="products" class="${tab === 'products' ? 'active' : ''}">Produtos</button>
        <a href="/" target="_blank" class="small-btn" style="color:var(--ink);border-color:var(--line);padding:8px 16px">Ver loja ↗</a>
        <button id="logout">Sair</button>
      </div>
    </header>
    <div class="wrap" id="view"></div>`;
  root.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; shell(); }));
  $('#logout').onclick = logout;
  tab === 'orders' ? orders() : products();
}

// ── Orders ───────────────────────────────────────────────────
async function orders() {
  const list = await api('/orders');
  const paid = list.filter((o) => !['pending', 'cancelled', 'refunded'].includes(o.status));
  const revenue = paid.reduce((s, o) => s + o.subtotal, 0);
  const toShip = list.filter((o) => o.status === 'paid').length;
  $('#view').innerHTML = `
    <div class="stats">
      <div class="stat"><span>Faturamento (sem impostos)</span><b>${fmt(revenue)}</b></div>
      <div class="stat"><span>Pedidos pagos</span><b>${paid.length}</b></div>
      <div class="stat"><span>Ticket médio</span><b>${fmt(paid.length ? revenue / paid.length : 0)}</b></div>
      <div class="stat"><span>A enviar</span><b>${toShip}</b></div>
    </div>
    <div class="bar"><h2>Pedidos</h2></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Pedido</th><th>Data</th><th>Cliente</th><th>Itens</th><th>Total</th><th>Status</th><th>Rastreio</th></tr></thead>
      <tbody>${list.map((o) => `
        <tr>
          <td><b>${esc(o.id)}</b></td>
          <td>${new Date(o.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
          <td>${esc(o.customer.name)}<div class="order-detail">${esc(o.customer.email)}<br/>${esc(o.customer.address)}, ${esc(o.customer.city)} ${esc(o.customer.province)} ${esc(o.customer.postal)}</div></td>
          <td class="order-detail">${o.lines.map((l) => `${esc(l.name)} (${esc(l.color)}/${esc(l.size)}) ×${l.qty}`).join('<br/>')}</td>
          <td>${fmt(o.total)}</td>
          <td><select data-status="${esc(o.id)}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
          <td><input data-track="${esc(o.id)}" value="${esc(o.tracking || '')}" placeholder="Código" style="min-width:120px;padding:6px 8px" /></td>
        </tr>`).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:40px">Nenhum pedido ainda. Faça um pedido de teste na loja!</td></tr>'}
      </tbody></table></div>`;
  $('#view').querySelectorAll('[data-status]').forEach((s) => (s.onchange = async () => {
    await api(`/orders/${s.dataset.status}`, { method: 'PUT', body: { status: s.value } }); toast('Status atualizado'); orders();
  }));
  $('#view').querySelectorAll('[data-track]').forEach((i) => (i.onchange = async () => {
    const o = list.find((x) => x.id === i.dataset.track);
    await api(`/orders/${o.id}`, { method: 'PUT', body: { status: o.status, tracking: i.value } }); toast('Rastreio salvo');
  }));
}

// ── Products ─────────────────────────────────────────────────
const thumb = (p) => p.images?.[0] || '/img/scene/podium.jpg';

async function products() {
  const list = await api('/products');
  $('#view').innerHTML = `
    <div class="bar"><h2>Produtos</h2><button class="btn" id="newBtn">+ Novo produto</button></div>
    <div class="table-wrap"><table>
      <thead><tr><th></th><th>Look</th><th>Nome</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Status</th><th></th></tr></thead>
      <tbody>${list.map((p) => {
        const stock = Object.values(p.sizes).reduce((a, b) => a + b, 0);
        return `<tr>
          <td><img src="${thumb(p)}" alt="" /></td>
          <td>${p.look ? String(p.look).padStart(2, '0') : '—'}</td>
          <td><b>${esc(p.name)}</b>${p.featured ? ' <span class="pill">Destaque</span>' : ''}</td>
          <td>${esc(p.category)}</td>
          <td>${fmt(p.price)}${p.compareAt ? ` <s class="muted">${fmt(p.compareAt)}</s>` : ''}</td>
          <td>${stock}<div class="order-detail">${Object.entries(p.sizes).map(([s, n]) => `${esc(s)}:${n}`).join(' · ')}</div></td>
          <td><span class="pill ${p.active ? '' : 'off'}">${p.active ? 'Ativo' : 'Oculto'}</span></td>
          <td><button class="small-btn" data-edit="${p.id}">Editar</button></td>
        </tr>`; }).join('')}
      </tbody></table></div>`;
  $('#newBtn').onclick = () => edit(null);
  $('#view').querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => edit(list.find((p) => p.id === b.dataset.edit))));
}

function edit(p) {
  const isNew = !p;
  p = p || { name: '', category: CFG.categories[0], price: '', compareAt: '', description: '', details: [], colors: [{ name: '', hex: '#d9ccb8' }],
    sizes: { 'FR 34': 0, 'FR 36': 0, 'FR 38': 0, 'FR 40': 0 }, images: [], tone: '#1a1a1c', featured: false, active: true, isNew: true, kind: 'dress', look: '', material: '', edition: '' };
  let images = [...(p.images || [])];

  dlg.innerHTML = `
    <form class="dlg" id="pf">
      <h2>${isNew ? 'Novo produto' : 'Editar produto'}</h2>
      <div class="field"><label>Nome</label><input name="name" value="${esc(p.name)}" required /></div>
      <div class="three">
        <div class="field"><label>Categoria</label><select name="category">${CFG.categories.map((c) => `<option ${c === p.category ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div class="field"><label>Preço (${CFG.currency})</label><input name="price" type="number" step="0.01" min="0" value="${p.price}" required /></div>
        <div class="field"><label>Preço "de" (promoção)</label><input name="compareAt" type="number" step="0.01" min="0" value="${p.compareAt || ''}" /></div>
      </div>
      <div class="three">
        <div class="field"><label>Nº do look (ordem no desfile)</label><input name="look" type="number" min="1" value="${esc(p.look || '')}" /></div>
        <div class="field"><label>Material</label><input name="material" value="${esc(p.material || '')}" placeholder="Ex.: Cetim de seda" /></div>
        <div class="field"><label>Edição limitada</label><input name="edition" value="${esc(p.edition || '')}" placeholder="Ex.: Numbered edition of 12" /></div>
      </div>
      <div class="field"><label>Descrição</label><textarea name="description" rows="3">${esc(p.description)}</textarea></div>
      <div class="field"><label>Detalhes (um por linha)</label><textarea name="details" rows="3">${esc(p.details.join('\n'))}</textarea></div>
      <div class="two">
        <div class="field"><label>Cores — "Nome #hex" por linha</label><textarea name="colors" rows="3">${esc(p.colors.map((c) => `${c.name} ${c.hex}`).join('\n'))}</textarea></div>
        <div class="field"><label>Estoque por tamanho — "Tam: qtd" por linha</label><textarea name="sizes" rows="3">${esc(Object.entries(p.sizes).map(([s, n]) => `${s}: ${n}`).join('\n'))}</textarea></div>
      </div>
      <div class="field"><label>Fotos (a primeira é a principal)</label>
        <div class="thumbs" id="thumbs"></div>
        <input type="file" id="file" accept="image/*" multiple style="margin-top:8px" />
        <p class="hint">Dica: fotografe a peça em fundo preto com uma única luz de cima. Sem foto, a peça aparece no pódio vazio com "Unveiling soon". Envie a foto com fundo removido (PNG) para ela ficar em cima do pódio.</p>
      </div>
      <div class="two">
        <div class="two">
          <div class="field"><label>Silhueta provisória</label><select name="kind">${CFG.silhouettes.map((k) => `<option value="${k}" ${k === p.kind ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
          <div class="field"><label>Cor</label><input name="tone" type="color" value="${esc(p.tone || '#1a1a1c')}" style="height:46px;padding:4px" /></div>
        </div>
        <div class="checks" style="align-items:end">
          <label><input type="checkbox" name="active" ${p.active ? 'checked' : ''} />Visível na loja</label>
          <label><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''} />Destaque</label>
          <label><input type="checkbox" name="isNew" ${p.isNew ? 'checked' : ''} />Novidade</label>
        </div>
      </div>
      <p class="error" id="pfErr"></p>
      <div style="display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap">
        <div>${isNew ? '' : '<button type="button" class="small-btn" id="del" style="color:var(--sale)">Excluir</button>'}</div>
        <div style="display:flex;gap:10px"><button type="button" class="btn ghost" id="cancel">Cancelar</button><button class="btn">Salvar</button></div>
      </div>
    </form>`;

  const paintThumbs = () => {
    $('#thumbs').innerHTML = images.map((src, i) => `<div><img src="${esc(src)}" alt="" /><button type="button" data-rmimg="${i}">×</button></div>`).join('');
    $('#thumbs').querySelectorAll('[data-rmimg]').forEach((b) => (b.onclick = () => { images.splice(+b.dataset.rmimg, 1); paintThumbs(); }));
  };
  paintThumbs();

  $('#file').onchange = async (e) => {
    for (const f of e.target.files) {
      if (f.size > 8e6) { toast(`${f.name} é muito grande (máx. 8 MB)`); continue; }
      const dataUrl = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
      try { const { url } = await api('/upload', { method: 'POST', body: { dataUrl } }); images.push(url); paintThumbs(); }
      catch (err) { toast(err.message); }
    }
    e.target.value = '';
  };

  $('#cancel').onclick = () => dlg.close();
  if (!isNew) $('#del').onclick = async () => {
    if (!confirm(`Excluir "${p.name}"? Isso não pode ser desfeito.`)) return;
    await api(`/products/${p.id}`, { method: 'DELETE' }); dlg.close(); toast('Produto excluído'); products();
  };

  $('#pf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = {
      name: f.name.value, category: f.category.value, price: f.price.value, compareAt: f.compareAt.value || null,
      description: f.description.value,
      details: f.details.value.split('\n').map((s) => s.trim()).filter(Boolean),
      colors: f.colors.value.split('\n').map((s) => s.trim()).filter(Boolean).map((line) => {
        const m = line.match(/^(.*?)\s*(#[0-9a-f]{6})?$/i); return { name: m[1].trim(), hex: m[2] || '#cccccc' };
      }),
      sizes: Object.fromEntries(f.sizes.value.split('\n').map((s) => s.split(':')).filter((a) => a[0].trim()).map(([s, n]) => [s.trim(), parseInt(n, 10) || 0])),
      images, tone: f.tone.value, kind: f.kind.value, look: f.look.value, material: f.material.value, edition: f.edition.value || null, active: f.active.checked, featured: f.featured.checked, isNew: f.isNew.checked,
    };
    try {
      await api(isNew ? '/products' : `/products/${p.id}`, { method: isNew ? 'POST' : 'PUT', body });
      dlg.close(); toast('Produto salvo'); products();
    } catch (err) { $('#pfErr').textContent = err.message; }
  };
  dlg.showModal();
}

(async () => {
  CFG = await (await fetch('/api/config')).json();
  document.title = `${CFG.brand.name} · Admin`;
  pass ? shell() : login();
})();
