// src/hoursdock.js から配布用のファイルを作り、GitHub Pages（docs/）にもコピーする
//   dist/hoursdock.js      … そのままの版（読みやすい）
//   dist/hoursdock.min.js  … 圧縮版
//   dist/hoursdock.css     … 標準の CSS（CSP で <style> の挿入が許されない環境向け）
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { minify } from 'terser';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const srcPath = join(root, 'src/hoursdock.js');
const src = readFileSync(srcPath, 'utf8');
const lib = require(srcPath);

if (lib.version !== pkg.version) {
    console.error(`版の番号が違います: src=${lib.version} package.json=${pkg.version}`);
    process.exit(1);
}
if (!src.includes(`HoursDock v${pkg.version} `)) {
    console.error(`src/hoursdock.js の先頭コメントの版を ${pkg.version} にしてください`);
    process.exit(1);
}

const banner = `/*! HoursDock v${pkg.version} | (c) 2026 monou-jp (https://monou.jp) | BSD-3-Clause */`;
const min = await minify(src, {
    compress: { passes: 2 },
    mangle: true,
    format: { comments: false, preamble: banner, ascii_only: false }
});
const css = `/*! HoursDock v${pkg.version} | BSD-3-Clause | hoursdock.js が自動で入れる CSS と同じ内容です */\n` +
    lib.css.replace(/}/g, '}\n');

mkdirSync(join(root, 'dist'), { recursive: true });
const out = { 'hoursdock.js': src, 'hoursdock.min.js': min.code + '\n', 'hoursdock.css': css };
for (const [name, body] of Object.entries(out)) {
    writeFileSync(join(root, 'dist', name), body.replace(/\r\n/g, '\n'));
    copyFileSync(join(root, 'dist', name), join(root, 'docs', name));
    console.log(`dist/${name}  ${(Buffer.byteLength(body) / 1024).toFixed(1)} KB`);
}
