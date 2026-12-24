# セキュリティ

## 対応する版

| 版 | 対応 |
|---|---|
| 1.1.x | ○ |
| 1.0.x | × （1.1 に上げてください） |

## 脆弱性の報告

脆弱性を見つけた場合は、公開の Issue には書かず、GitHub の [Security Advisories（非公開の報告）](https://github.com/monou-jp/hoursdock/security/advisories/new) から報告してください。

- 再現の手順（設定の HTML、ブラウザ）と、想定される影響を書いてください
- 受け取りの連絡は、おおむね1週間以内にします
- 修正を公開するまでは、内容を公開しないようお願いします

## このライブラリの安全上の設計

- 表示する文字（設定・文言・.ics の件名）は、すべて `textContent` で入れ、HTML として解釈しません
- `eval`・`new Function`・インラインのイベント属性を使いません
- 外部への通信は、`data-ics` を指定したときの .ics ファイルの読み込みだけです（`credentials: 'same-origin'`）。閲覧者の情報は送りません
- 構造化データは `<script type="application/ld+json">` に `<` をエスケープして入れます
- 設定のオブジェクトをまとめるとき、`__proto__` などのキーは無視します
- CSP で `style-src 'unsafe-inline'` を許さない環境向けに、CSS ファイルと nonce の指定を用意しています

## 利用する側でできること

- CDN から読み込む場合は版を固定し、可能なら SRI（`integrity` 属性）を付けてください
- `data-ics` には、自分のサイトに置いたファイルを指定してください
