import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
export function createServer() {
  return http.createServer(async (req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end(); return; }
    let file;
    if (pathname === '/' || pathname.startsWith('/p/') || pathname.startsWith('/direct/')) file = 'demo/index.html';
    else if (pathname === '/install') file = 'demo/install.html';
    else file = pathname.slice(1);
    const absolute = path.resolve(root, file);
    if (!absolute.startsWith(root)) { res.writeHead(403).end(); return; }
    try {
      const data = await readFile(absolute);
      const type = absolute.endsWith('.html') ? 'text/html; charset=utf-8' : absolute.endsWith('.js') ? 'application/javascript; charset=utf-8' : absolute.endsWith('.json') ? 'application/json' : absolute.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(data);
    } catch { res.writeHead(404).end('Not found'); }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.INSTAQUIET_PORT || 4196);
  createServer().listen(port, '127.0.0.1', () => console.log(`Preview: http://127.0.0.1:${port}\nInstall guide: http://127.0.0.1:${port}/install`));
}
