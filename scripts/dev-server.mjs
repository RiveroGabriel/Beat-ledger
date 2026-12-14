import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT || 3000);
const ROOT = fileURLToPath(new URL('../public/', import.meta.url));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname.startsWith('/api/')) {
    res.writeHead(501, { 'Content-Type': MIME['.json'] });
    res.end(
      JSON.stringify({
        error: 'local-dev',
        message:
          'El backend no corre en este servidor simple. La app queda en Modo Local / Demo. Para probar las funciones con credenciales usá `vercel dev`.',
      }),
    );
    return;
  }

  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) {
    pathname += 'index.html';
  }
  const safePath = normalize(pathname).replace(/^([.][.][/\\])+/, '');
  const filePath = join(ROOT, safePath);

  if (!filePath.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) {
    res.writeHead(403, { 'Content-Type': MIME['.json'] });
    res.end(JSON.stringify({ error: 'forbidden' }));
    return;
  }

  try {
    const data = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
    });
    res.end(data);
  } catch {
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(await readFile(join(ROOT, 'index.html')));
  }
}).listen(PORT, () => {
  console.log(`Prod.Gived Vault (modo demo) -> http://localhost:${PORT}`);
  console.log(
    'Para probar el backend real local: `npm i -g vercel && vercel dev` (requiere variables cargadas).',
  );
});
