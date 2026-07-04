// test-server.js
// Spins up a tiny local server that wraps api/waitlist.js so we can hit it
// with curl and exercise the full request → handler → Resend path.
// Run: node test-server.js  (then in another shell: see usage below)

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ENV_PATH = path.join(__dirname, '.env');
for (const raw of fs.readFileSync(ENV_PATH, 'utf8').split('\n')) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const i = line.indexOf('=');
  if (i < 0) continue;
  let v = line.slice(i + 1).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  process.env[line.slice(0, i).trim()] = v;
}

const waitlist = require('./api/waitlist.js');

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');

  const vReq = {
    method: req.method,
    headers: req.headers,
    body: raw ? safeJson(raw) : {},
  };

  let statusCode = 200;
  const vRes = {
    setHeader(k, v) { res.setHeader(k, v); },
    status(c) { statusCode = c; res.statusCode = c; return this; },
    end(chunk) { res.end(chunk); },
    json(obj) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); },
  };

  try {
    await waitlist(vReq, vRes);
  } catch (err) {
    console.error('handler threw:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: 'handler crashed' }));
    }
  }
});

function safeJson(raw) {
  try { return JSON.parse(raw); } catch { return {}; }
}

const PORT = process.env.PORT || 8765;
server.listen(PORT, () => {
  console.log(`Test server up: http://localhost:${PORT}`);
  console.log('Try:');
  console.log(`  curl -X POST http://localhost:${PORT}/api/waitlist -H 'Content-Type: application/json' -d '{"email":"founder@yourcompany.ai"}'`);
});