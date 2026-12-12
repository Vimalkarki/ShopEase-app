// ShopEase server (Sprint 0 skeleton): static site + small JSON API. Zero npm dependencies.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { resetDb, createUser, listProducts } = require('./db');
const pkg = require('./package.json');

const PORT = Number(process.env.PORT || 3000);
const APP_ENV = process.env.APP_ENV || 'local'; // local | ci | qa | staging | production
// Test endpoints are ON for local, ci, qa and OFF everywhere else, unless explicitly overridden.
const TEST_API = (process.env.ENABLE_TEST_API ?? (['local', 'ci', 'qa'].includes(APP_ENV) ? 'true' : 'false')) === 'true';
const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};
const readJson = req => new Promise(resolve => {
  let data = '';
  req.on('data', c => (data += c));
  req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { resolve(null); } });
});

async function handleApi(req, res, url) {
  const { pathname } = url;
  if (req.method === 'GET' && pathname === '/api/version') {
    return send(res, 200, { name: 'shopease', version: pkg.version, env: APP_ENV });
  }
  if (req.method === 'GET' && pathname === '/api/products') {
    return send(res, 200, { products: listProducts() });
  }
  if (pathname.startsWith('/api/test/')) {
    if (!TEST_API) return send(res, 404, { error: 'Not found' });
    if (req.method === 'POST' && pathname === '/api/test/reset') {
      resetDb();
      return send(res, 200, { reset: true });
    }
    if (req.method === 'POST' && pathname === '/api/test/users') {
      const body = await readJson(req);
      if (!body || !body.email || !body.password) return send(res, 400, { error: 'email and password are required' });
      try {
        return send(res, 201, createUser(body));
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) return send(res, 409, { error: 'Email already registered' });
        throw e;
      }
    }
  }
  return send(res, 404, { error: 'Not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    const file = path.join(PUBLIC, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname).replace(/^(\.\.[/\\])+/, ''));
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Server error' });
  }
});

server.listen(PORT, () => console.log(`ShopEase v${pkg.version} [${APP_ENV}] on http://localhost:${PORT} (test API ${TEST_API ? 'ON' : 'OFF'})`));
