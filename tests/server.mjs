import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/thesiscamp(?=\/|$)/, '');
    const target = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`);
    if (!target.startsWith(root.endsWith(sep) ? root : `${root}${sep}`) || !['.html', '.js', '.css', '.png'].includes(extname(target))) {
      res.writeHead(403).end('Akses ditolak'); return;
    }
    const data = await readFile(target);
    res.writeHead(200, { 'Content-Type': `${types[extname(target)]}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).end(data);
  } catch { res.writeHead(404).end('Tidak ditemukan'); }
});
server.listen(4173, '127.0.0.1', () => console.log('ThesisCamp: http://127.0.0.1:4173/thesiscamp/ (demo: ?demo=1)'));
