// 手元で examples/ と docs/ を確認するための簡易サーバー（依存なし）
//   npm run serve  →  http://localhost:8080/examples/
// .ics の読み込みは file:// では動かないため、このサーバー経由で開いてください。
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(import.meta.url), '..', '..'));
const port = Number(process.env.PORT) || 8080;
const types = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ics': 'text/calendar; charset=utf-8',
    '.md': 'text/plain; charset=utf-8', '.ico': 'image/x-icon'
};

createServer(async (req, res) => {
    try {
        let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        let file = normalize(join(root, path));
        // リポジトリの外や、隠しファイル（.git など）は見せない
        if (!(file + sep).startsWith(root + sep) && file !== root) throw Object.assign(new Error(), { code: 403 });
        if (path.split('/').some(p => p.startsWith('.') && p.length > 1) || path.includes('node_modules')) throw Object.assign(new Error(), { code: 403 });
        if ((await stat(file)).isDirectory()) {
            if (!path.endsWith('/')) { res.writeHead(301, { Location: path + '/' }); return res.end(); }
            file = join(file, 'index.html');
        }
        const body = await readFile(file);
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        res.end(body);
    } catch (e) {
        const code = e.code === 403 ? 403 : 404;
        res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(code === 403 ? '403 Forbidden' : '404 Not Found');
    }
}).listen(port, '127.0.0.1', () => {
    console.log(`http://localhost:${port}/examples/  （終了は Ctrl+C）`);
});
