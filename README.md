# HoursDock

**「診療中」「受付終了」「本日休診」を自動で切り替える表示ライブラリ**

診療時間を日本語で書くだけで、いまの状態と次の診療時間を表示します。午前・午後の2部制、受付終了、第2・第4土曜、祝日、臨時休診に対応しています。

![1日の表示の移り変わり](docs/img/states.png)

## こんなときに

- 「今日は何時まで？」という電話の問い合わせを減らしたい
- 祝日や第2土曜の休みを、毎回手で書き換えたくない
- 静的な HTML サイトに、診療時間表と「診療中」の表示を付けたい
- 夜まで営業する店で、ラストオーダーの時刻を案内したい

## デモ・マニュアル

[https://monou-jp.github.io/hoursdock/](https://monou-jp.github.io/hoursdock/)

手元で確認する場合は、`docs/index.html` をブラウザで開いてください。

## 特徴

- `月火水金 9:00-12:00/11:30` のような日本語の書き方で設定できる
- 受付終了・昼休み・診療前・終了後を区別し、次に開く日時も出す
- 祝日、第◯曜日、年末年始、臨時休診・臨時診療に対応
- 深夜営業（18:00-2:00）に対応
- 週間の時間表と、検索エンジン向け構造化データも同じ設定から作れる
- 見る人の端末がどの国の時刻でも、日本時間で判定する
- 医院（clinic）・店舗（shop）・事務所（office）の文言を同梱
- 依存ライブラリなし、1ファイル（圧縮版は約18KB）

## 使い方の流れ

![使い方の流れ](docs/img/flow.svg)

## 使い方

```html
<div data-hoursdock
     data-hours="月火水金 9:00-12:00/11:30, 16:00-19:00/18:30; 木土 9:00-12:00/11:30"
     data-closed="日祝, 第2土曜, 12/29-1/3(年末年始)"></div>

<script src="hoursdock.js" defer></script>
```

圧縮版を使う場合は、`hoursdock.min.js` に読み替えてください。

CDN から読み込む場合:

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/hoursdock@1.0.0/hoursdock.min.js" defer></script>
```

## 画面の例

### 週間の時間表

![週間の時間表](docs/img/table.png)

## 指定できる項目

| 指定 | 既定値 | 内容 |
|---|---|---|
| `data-hoursdock` | `badge` | `table` にすると週間の時間表を出す |
| `data-hours` | なし | `曜日 開始-終了/受付終了`。同じ日の時間帯は `,`、曜日の組は `;` で区切る。曜日は `月-金` `平日` `毎日` `土日` `祝` `第2・4土` など |
| `data-closed` | なし | 休み。曜日（`日祝` `第2土曜`）、毎年の日付（`12/29-1/3`）、年つきの日付（`2026-08-13~2026-08-15`）。`(お盆)` のように理由を添えられる |
| `data-open` | なし | 臨時の時間。`2026-12-30 9:00-11:00(臨時診療)`。複数は `;` で区切る |
| `data-holidays` | `closed` | `normal` にすると祝日も曜日どおり。`data-hours` に `祝` があればそちらを優先 |
| `data-preset` | `clinic` | `shop` / `office` |
| `data-labels` | なし | 文言の上書き（JSON）。例: `{"open":"受付中です"}` |
| `data-detail` | `true` | `false` で補足文を出さない |
| `data-ics` | なし | 休診日カレンダー（.ics）のURL。件名に「休」を含む終日予定を休みにする（語は `data-ics-match` で変更） |
| `data-from` | なし | 別の要素の設定を使い回す（セレクタ） |

## JavaScript から使う

```js
// 画面なしで判定だけ使う
const s = HoursDock.create({ hours: '平日 9:00-18:00', closed: '第3水曜' });
s.status();            // { status, isOpen, label, detail, closesAt, next, ... }
s.jsonLd({ '@type': 'MedicalClinic', name: '○○医院' });   // 構造化データ

// 祝日を追加（内閣府CSVの文字列、配列、オブジェクトのいずれか）
HoursDock.addHolidays({ '2028-01-10': '成人の日' });
```

`status` は `open`（受付中） / `last`（受付終了・診療は継続中） / `before` / `break` / `after` / `closed` です。

## 注意点

- **祝日データは2026年と2027年を収録しています**（内閣府の公表分）。翌々年分は公表後に足してください。期間を過ぎるとコンソールに警告を出し、`status().holidayDataMissing` が `true` になります。
- 優先順位は「臨時の時間 → 日付指定の休み → 休みの曜日・祝日 → 通常の曜日」です。
- 書き間違いがあると表示せず、コンソールに理由を出します。公開前に一度確認してください。
- 急な休診は自動では反映されません。`data-closed` を更新するか、.ics を使ってください。
- .ics の繰り返し予定（RRULE）と時刻つきの予定は読みません。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版を想定しています。Internet Explorer では動きません。
動作確認は Chromium で行っています。ほかのブラウザで使う場合は、公開前に確認してください。

## テスト

```
npm test
```

Node.js 18 以降で動きます。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)
