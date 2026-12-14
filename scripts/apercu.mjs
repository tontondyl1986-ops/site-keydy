// Aperçu local du site pour relecture avant publication (jamais publié par ce script).
// Usage : npm run apercu  puis ouvrir http://127.0.0.1:18745/voir-keydy.html
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, normalize, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.vtt':'text/vtt','.xml':'application/xml','.json':'application/json'};
const port = Number(process.env.PORT || 18745);
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '') || 'index.html';
  if (path.startsWith('..')) { res.writeHead(403).end(); return; }
  try { const body = await readFile(join(root, path)); res.writeHead(200, {'Content-Type': types[extname(path)] || 'application/octet-stream'}).end(body); }
  catch { res.writeHead(404).end('Introuvable'); }
}).listen(port, '127.0.0.1', () => console.log(`Aperçu : http://127.0.0.1:${port}/voir-keydy.html (Ctrl+C pour arrêter)`));
