const money = cents => `$${(cents / 100).toFixed(2)}`;
const el = (tag, attrs = {}, text) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  return n;
};

function card(p) {
  const c = el('article', { class: 'card', 'data-testid': 'product-card', 'data-product-id': p.id });
  c.append(p.image
    ? el('div', { class: 'img', 'data-testid': 'product-image', 'aria-hidden': 'true' }, p.image)
    : el('div', { class: 'img placeholder', 'data-testid': 'image-placeholder' }, 'No image'));
  c.append(el('h3', { 'data-testid': 'product-name' }, p.name));
  c.append(el('div', { class: 'price', 'data-testid': 'product-price' }, money(p.priceCents)));
  if (!p.inStock) c.append(el('span', { class: 'badge sold-out', 'data-testid': 'sold-out-badge' }, 'Sold out'));
  else if (p.stock <= 5) c.append(el('span', { class: 'badge low-stock', 'data-testid': 'low-stock-badge' }, 'Low stock'));
  const btn = el('button', { type: 'button', 'data-testid': 'add-to-cart' }, 'Add to cart');
  if (!p.inStock) btn.disabled = true; // cart behaviour arrives in Sprint 2
  c.append(btn);
  return c;
}

async function init() {
  const status = document.querySelector('[data-testid="catalog-status"]');
  try {
    const [v, list] = await Promise.all([fetch('/api/version').then(r => r.json()), fetch('/api/products').then(r => r.json())]);
    document.querySelector('[data-testid="build-version"]').textContent = `v${v.version}`;
    const root = document.getElementById('products');
    list.products.forEach(p => root.append(card(p)));
    status.textContent = `${list.products.length} products`;
  } catch {
    status.textContent = 'Could not load products';
  }
}
init();
