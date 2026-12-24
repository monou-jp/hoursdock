// ドキュメント用の画像を、ヘッドレス Chrome で撮り直す
//   npm run build && npm run screenshots
// Chrome の場所は自動で探します。見つからない場合は CHROME_PATH で指定してください。
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].filter(Boolean);
const chrome = candidates.find(p => existsSync(p));
if (!chrome) {
    console.error('Chrome が見つかりません。CHROME_PATH=/path/to/chrome を指定してください。');
    process.exit(1);
}

// [出力ファイル, ページ, 幅, 高さ, 倍率]
const shots = [
    ['docs/img/states.png', 'scripts/shots/states.html', 960, 600, 2],
    ['docs/img/table.png', 'scripts/shots/table.html', 960, 600, 2],
    ['docs/img/calendar.png', 'scripts/shots/calendar.html', 960, 600, 2],
    ['docs/img/phone.png', 'scripts/shots/phone.html', 960, 600, 2],
    ['docs/img/og.png', 'scripts/shots/og.html', 1200, 630, 1],
    ['docs/img/playground.png', 'docs/playground.html', 1280, 900, 1]
];

const profile = mkdtempSync(join(tmpdir(), 'hoursdock-shot-'));
try {
    for (const [out, page, w, h, scale] of shots) {
        const url = pathToFileURL(join(root, page)).href + (page.includes('playground') ? '#hours=%E6%9C%88%E7%81%AB%E6%B0%B4%E9%87%91+9%3A00-12%3A00%2F11%3A30%2C+16%3A00-19%3A00%2F18%3A30%3B+%E6%9C%A8%E5%9C%9F+9%3A00-12%3A00%2F11%3A30&closed=%E6%97%A5%E7%A5%9D%2C+%E7%AC%AC2%E5%9C%9F%E6%9B%9C%2C+12%2F29-1%2F3%28%E5%B9%B4%E6%9C%AB%E5%B9%B4%E5%A7%8B%29&preset=clinic&holidays=closed&soon=30&views=badge%2Ctable' : '');
        execFileSync(chrome, [
            '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
            '--force-color-profile=srgb', '--blink-settings=preferredColorScheme=1',
            `--user-data-dir=${profile}`, `--window-size=${w},${h}`, `--force-device-scale-factor=${scale}`,
            '--virtual-time-budget=3000', `--screenshot=${join(root, out)}`, url
        ], { stdio: 'ignore' });
        console.log(out);
    }
} finally {
    rmSync(profile, { recursive: true, force: true });
}
