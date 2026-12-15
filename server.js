const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 8000;
const ROOT = process.cwd();
const houses = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};

http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  if (url.pathname.startsWith('/api/house')) {
    const code = url.pathname.split('/')[3]?.toUpperCase();
    if (req.method === 'GET' && code) {
      const data = houses.get(code);
      return data ? send(res, 200, data) : send(res, 404, { error: 'Household not found' });
    }
    if (req.method === 'POST') {
      let raw = '';
      req.on('data', chunk => (raw += chunk));
      req.on('end', () => {
        try {
          const data = JSON.parse(raw);
          if (!data.code) return send(res, 400, { error: 'Missing code' });
          houses.set(data.code.toUpperCase(), data);
          return send(res, 200, { ok: true });
        } catch {
          return send(res, 400, { error: 'Invalid JSON' });
        }
      });
      return;
    }
  }

  let filePath = path.join(ROOT, url.pathname === '/' ? (fs.existsSync(path.join(ROOT, 'index.html')) ? 'index.html' : 'Morning_Monsters.html') : url.pathname);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return send(res, 404, 'Not found', 'text/plain');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}).listen(PORT, () => console.log(`Morning Monsters server running at http://localhost:${PORT}`));
