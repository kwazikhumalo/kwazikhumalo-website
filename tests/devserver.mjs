// Local server for testing: serves public/ and runs the real enquiry functions. node tests/devserver.mjs 8790
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { handleEnquiry } from '../server/enquiry-core.mjs'; import { createChallenge } from '../server/guard.mjs';
const root = path.resolve('public'), port = +process.argv[2] || 8790;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/challenge') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(createChallenge())); }
  if (u.pathname === '/api/enquiry') {
    let raw = ''; for await (const c of req) raw += c;
    let body = null; try { body = JSON.parse(raw); } catch {}
    const out = await handleEnquiry(body, { ip: req.socket.remoteAddress, origin: req.headers.origin || '', env: process.env });
    res.writeHead(out.status, { 'content-type': 'application/json' }); return res.end(JSON.stringify(out.body));
  }
  const f = path.join(root, u.pathname === '/' ? 'index.html' : u.pathname);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(port);
