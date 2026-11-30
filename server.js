const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const DECKS_DIR = path.join(ROOT, 'decks');
const PORT = Number(process.env.PORT || 4173);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
fs.mkdirSync(DECKS_DIR, { recursive: true });

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
function safeDeckId(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9-]*\.json$/i.test(id) ? path.join(DECKS_DIR, id) : null;
}
function deckSlug(name) {
  return String(name || 'untitled-deck').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64) || 'untitled-deck';
}
function validateDeck(deck) {
  if (!deck || !Array.isArray(deck.cards) || deck.cards.length !== 54) throw new Error('Deck must contain exactly 54 cards.');
  return deck;
}
function readBody(req, res, callback) {
  let body = '';
  req.on('data', chunk => { body += chunk; if (body.length > 20_000_000) { res.writeHead(413); res.end('Deck is too large'); req.destroy(); } });
  req.on('end', () => {
    try { callback(JSON.parse(body)); }
    catch (error) { if (!res.headersSent) sendJson(res, 400, { error: error.message || 'Invalid JSON.' }); }
  });
}

http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname); }
  catch { res.writeHead(400); return res.end('Invalid URL'); }

  if (req.method === 'GET' && pathname === '/api/decks') {
    const decks = fs.readdirSync(DECKS_DIR).filter(file => file.endsWith('.json')).flatMap(id => {
      try {
        const deck = JSON.parse(fs.readFileSync(path.join(DECKS_DIR, id), 'utf8'));
        if (!Array.isArray(deck.cards) || deck.cards.length !== 54) return [];
        const started = deck.cards.filter(card => card.title || card.subtitle || card.image || (card.lines || []).some(Boolean)).length;
        return [{ id, name: deck.name || id.replace(/\.json$/i, ''), started, updatedAt: deck.updatedAt || null }];
      } catch { return []; }
    }).sort((a, b) => a.name.localeCompare(b.name));
    return sendJson(res, 200, { decks });
  }

  const deckRoute = pathname.match(/^\/api\/decks\/([^/]+)$/);
  if (deckRoute && req.method === 'GET') {
    const file = safeDeckId(deckRoute[1]);
    if (!file || !fs.existsSync(file)) return sendJson(res, 404, { error: 'Deck not found.' });
    try { return sendJson(res, 200, JSON.parse(fs.readFileSync(file, 'utf8'))); }
    catch { return sendJson(res, 500, { error: 'Could not read this deck.' }); }
  }
  if (deckRoute && req.method === 'PUT') {
    const file = safeDeckId(deckRoute[1]);
    if (!file || !fs.existsSync(file)) return sendJson(res, 404, { error: 'Deck not found.' });
    return readBody(req, res, raw => {
      try {
        const deck = validateDeck(raw);
        fs.writeFileSync(file, `${JSON.stringify(deck, null, 2)}\n`);
        sendJson(res, 200, { saved: true, updatedAt: deck.updatedAt });
      } catch (error) { sendJson(res, 400, { error: error.message }); }
    });
  }
  if (req.method === 'POST' && pathname === '/api/decks') {
    return readBody(req, res, raw => {
      try {
        const deck = validateDeck(raw.deck);
        const name = String(raw.name || deck.name || 'Untitled deck').trim().slice(0, 40) || 'Untitled deck';
        deck.name = name;
        const base = deckSlug(name); let id = `${base}.json`, index = 2;
        while (fs.existsSync(path.join(DECKS_DIR, id))) id = `${base}-${index++}.json`;
        deck.updatedAt = new Date().toISOString();
        fs.writeFileSync(path.join(DECKS_DIR, id), `${JSON.stringify(deck, null, 2)}\n`, { flag: 'wx' });
        sendJson(res, 201, { id, name, updatedAt: deck.updatedAt });
      } catch (error) { sendJson(res, 400, { error: error.message }); }
    });
  }

  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  const target = path.resolve(ROOT, relative);
  if (!target.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(target, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream' }); res.end(data);
  });
}).listen(PORT, () => console.log(`Card Studio is ready at http://localhost:${PORT}`));
