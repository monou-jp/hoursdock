# HoursDock

[![CI](https://github.com/monou-jp/hoursdock/actions/workflows/ci.yml/badge.svg)](https://github.com/monou-jp/hoursdock/actions/workflows/ci.yml)
[![License: BSD-3-Clause](https://img.shields.io/badge/license-BSD--3--Clause-blue.svg)](LICENSE)

**「診療中」「受付終了」「本日休診」を自動で切り替える表示ライブラリ**

診療時間を日本語で書くだけで、ホームページに「いまの状態」と「次に開く日時」を表示します。午前・午後の2部制、受付終了、第2・第4土曜、最終金曜、祝日、年末年始、臨時休診、深夜営業に対応。週間の時間表・休診日カレンダー・臨時休診のお知らせも、同じ設定から作れます。

![1日の表示の移り変わり](docs/img/states.png)

- **ドキュメント・デモ**: https://monou-jp.github.io/hoursdock/
- **設定を作る（入力して HTML を作るページ）**: https://monou-jp.github.io/hoursdock/playground.html
- **マニュアル**: https://monou-jp.github.io/hoursdock/guide.html

## こんなときに

- 「今日は何時まで？」という電話の問い合わせを減らしたい
- 祝日や第2土曜の休みを、毎回手で書き換えたくない
- 臨時休診のお知らせを出し忘れたくない
- 静的な HTML サイトに、診療時間表と「診療中」の表示を付けたい
- 夜まで営業する店で、ラストオーダーの時刻を案内したい

## 特徴

- `月火水金 9:00-12:00/11:30` `第2・4土` `最終金曜` `12/29-1/3(年末年始)` のような日本語で設定できる
- 受付終了・昼休み・診療前・終了後を区別し、次に開く日時も出す。「まもなく受付終了」も出せる
- 4種類の表示: いまの状態 / 週間の時間表 / 月のカレンダー / この先のお知らせ
- 祝日は内閣府の公表データを内蔵し、公表前の年は祝日法から計算するので年が変わっても止まらない
- 深夜営業（`18:00-2:00`）に対応
- 検索エンジン向けの構造化データ（schema.org）を同じ設定から作れる
- 見る人の端末がどの国の時刻設定でも、日本時間で判定する
- 医院（clinic）・店舗（shop）・事務所（office）の文言を同梱。個別の言い回しも変えられる
- 休診日をカレンダーアプリで管理し、.ics ファイルで読み込める
- 依存ライブラリなし、外部への通信なし、サーバー不要。圧縮版 約32KB（gzip 約12KB）
- CSP 環境向けの CSS ファイル、TypeScript の型定義を同梱

## すぐに使う

```html
<div data-hoursdock
     data-hours="月火水金 9:00-12:00/11:30, 16:00-19:00/18:30; 木土 9:00-12:00/11:30"
     data-closed="日祝, 第2土曜, 12/29-1/3(年末年始)"></div>

<script src="https://cdn.jsdelivr.net/gh/monou-jp/hoursdock@1.1.0/dist/hoursdock.min.js" defer></script>
```

CDN を使わない場合は [`dist/hoursdock.min.js`](dist/hoursdock.min.js) をダウンロードしてサイトに置き、`src` をその場所に変えてください。

時間表・カレンダー・お知らせは、`data-from` で設定を使い回して並べられます。

```html
<div id="clinic" data-hoursdock data-hours="..." data-closed="..."></div>
<div data-hoursdock="table"    data-from="#clinic"></div>
<div data-hoursdock="calendar" data-from="#clinic"></div>
<div data-hoursdock="notice"   data-from="#clinic"></div>
```

| 週間の時間表 | カレンダーとお知らせ |
|---|---|
| ![週間の時間表](docs/img/table.png) | ![休診日カレンダーとお知らせ](docs/img/calendar.png) |

## 手元で試す

Node.js 18 以降が必要です（テストと圧縮のためだけに使います。ライブラリ本体は Node.js なしで動きます）。

```sh
git clone https://github.com/monou-jp/hoursdock.git
cd hoursdock
npm install
npm test           # テスト
npm run serve      # http://localhost:8080/examples/ でサンプル集を開く
```

[`examples/`](examples/) に、医院・飲食店・事務所・.ics・CSP・JavaScript API のサンプルがあります。HTML をダブルクリックで開いても動きます（.ics のサンプルだけは `npm run serve` が必要です）。

## 書き方の要点

| 属性 | 例 | 内容 |
|---|---|---|
| `data-hoursdock` | `table` | 表示の種類。`badge`（省略時） / `table` / `calendar` / `notice` |
| `data-hours` | `平日 9:00-12:00/11:30, 14:00-18:00` | `曜日 開始-終了/受付終了`。同じ日の時間帯は `,`、曜日の組は `;` で区切る |
| `data-closed` | `日祝, 第2土曜, 12/29-1/3(年末年始)` | 休み。曜日・第◯曜日・最終◯曜日・毎年の日付・年つきの日付 |
| `data-open` | `2026-12-30 9:00-11:00(臨時診療)` | 臨時の時間 |
| `data-holidays` | `normal` | 祝日も曜日どおり開ける（既定は休み） |
| `data-preset` | `shop` | 文言の種類。`clinic` / `shop` / `office` |
| `data-soon` | `30` | 受付終了の30分前から「まもなく受付終了」 |
| `data-labels` | `{"open":"受付中です"}` | 文言の一部を変える（JSON） |
| `data-ics` | `/holidays.ics` | 休みを登録したカレンダーファイル |
| `data-jsonld` | `{"@type":"MedicalClinic","name":"○○医院"}` | 構造化データを `<head>` に入れる |
| `data-from` | `#clinic` | 別の要素の設定を使い回す |

すべての属性・書き方・優先順位は [マニュアル](https://monou-jp.github.io/hoursdock/guide.html) にあります。

## JavaScript から使う

```js
// 画面なしで判定だけ使う（Node.js でも動く）
const s = HoursDock.create({ hours: '平日 9:00-18:00', closed: '土日祝, 第3水曜' });
s.status();        // { status, isOpen, label, detail, closesAt, next, ... }
s.upcoming(30);    // この先30日の臨時休診・祝日・臨時診療
s.month(2026, 12); // 月の一覧
s.jsonLd({ '@type': 'MedicalClinic', name: '○○医院' });

HoursDock.validate({ hours: '月 9:00-12:00' });  // 書き間違いの確認
HoursDock.holidays(2028);                        // 祝日の一覧

document.addEventListener('hoursdock:change', e => console.log(e.detail.status));
```

`status` は `open`（受付中） / `last`（受付終了・診療は継続中） / `before` / `break` / `after` / `closed` です。

## 注意点

- 祝日は、2026・2027年は内閣府の公表データ、それ以外の年は祝日法から計算した値を使います。春分・秋分の日は計算による推定なので、公表後は版を上げるか `HoursDock.addHolidays()` で公表データを入れてください。
- 優先順位は「臨時の時間 → 日付指定の休み → 休みの曜日・祝日 → 通常の曜日」です。
- 書き間違いがあると表示せず、コンソールに理由を出します。公開前に [設定を作るページ](https://monou-jp.github.io/hoursdock/playground.html) で確認してください。
- 急な休診は自動では反映されません。`data-closed` を更新するか、.ics を使ってください。
- .ics の繰り返し予定（RRULE）と時刻つきの予定は読みません。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版。Internet Explorer では動きません。

## リポジトリの構成

```
src/hoursdock.js      ソース（編集するのはここ）
dist/                 配布用（npm run build で作る。CDN から配るためコミットする）
types/                TypeScript の型定義
test/                 テスト（node --test）
examples/             サンプル集
docs/                 GitHub Pages（ドキュメントサイト）
scripts/              ビルド・確認用サーバー・スクリーンショット撮影
```

## 開発に参加する

不具合の報告や改善の提案を歓迎します。[CONTRIBUTING.md](CONTRIBUTING.md) をご覧ください。脆弱性は [SECURITY.md](SECURITY.md) の方法で非公開で報告してください。変更履歴は [CHANGELOG.md](CHANGELOG.md) にあります。

## ライセンス

[BSD 3-Clause License](LICENSE) © 2026 門王 (https://monou.jp)

ドキュメントサイトの写真は [Unsplash](https://unsplash.com/) のもので、撮影者は [docs/index.html](docs/index.html) の末尾に記載しています。
