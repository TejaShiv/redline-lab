const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { seedUsers, seedRecords } = require('./data');

const PORT = Number(process.env.PORT) || 8000;
const HOST = process.env.HOST || '127.0.0.1';
const MODE = process.env.LAB_MODE || 'vulnerable';
const ADMIN_KEY = process.env.LAB_ADMIN_KEY || 'redline-local-admin';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const VALID_MODES = ['vulnerable', 'fixed'];

if (VALID_MODES.includes(MODE) === false) {
  console.error('LAB_MODE must be vulnerable or fixed, got ' + MODE);
  process.exit(1);
}

const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'requests.jsonl');
fs.mkdirSync(LOG_DIR, { recursive: true });

let state;

function resetState() {
  state = {
    users: seedUsers.map((u) => ({ ...u })),
    records: seedRecords.map((r) => ({ ...r })),
    sessions: new Map()
  };
}

resetState();

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.on('finish', () => {
    const entry = {
      ts: new Date().toISOString(),
      method: req.method,
      path: req.path,
      user_id: req.user ? req.user.id : null,
      status: res.statusCode,
      mode: MODE
    };
    fs.appendFile(LOG_FILE, JSON.stringify(entry) + '\n', (err) => {
      if (err) console.error('Log write failed', err.message);
    });
  });
  next();
});

app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', CORS_ORIGIN);
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Lab-Admin');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const match = header.match(/^Bearer (.+)$/);
  const userId = match ? state.sessions.get(match[1]) : undefined;
  if (userId === undefined) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  const user = state.users.find((u) => u.id === userId);
  req.user = { id: user.id, username: user.username };
  next();
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', mode: MODE });
});

app.post('/login', (req, res) => {
  const body = req.body || {};
  const username = body.username;
  const password = body.password;
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  const user = state.users.find((u) => u.username === username);
  if (user === undefined || user.password !== password) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  state.sessions.set(token, user.id);
  req.user = { id: user.id, username: user.username };
  res.json({ token, user_id: user.id });
});

app.get('/records', requireAuth, (req, res) => {
  const own = state.records.filter((r) => r.owner_id === req.user.id);
  res.json(own);
});

app.get('/records/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const record = state.records.find((r) => r.id === id);
  if (record === undefined) {
    return res.status(404).json({ error: 'not_found' });
  }
  if (MODE === 'fixed' && record.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'forbidden' });
  }
  res.json(record);
});

app.post('/reset', (req, res) => {
  if (req.get('x-lab-admin') !== ADMIN_KEY) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  resetState();
  fs.writeFileSync(LOG_FILE, '');
  res.json({ reset: true });
});

app.use((req, res) => {
  res.status(404).json({ error: 'not_found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'bad_request' });
  }
  console.error(err);
  res.status(500).json({ error: 'server_error' });
});

app.listen(PORT, HOST, () => {
  console.log('Redline lab running at http://' + HOST + ':' + PORT + ' in ' + MODE + ' mode');
});
