# 開発に参加する

不具合の報告、書き方の追加の提案、ドキュメントの修正などを歓迎します。

## 報告・提案

- 不具合は [Issue](https://github.com/monou-jp/hoursdock/issues/new/choose) の「不具合の報告」から。**設定（data-hours など）と、確認した日時（日本時間）** があると再現できます。
- 医院や店舗の実際の電話番号・住所など、公開したくない情報は書かないでください。
- 脆弱性は公開の Issue ではなく、[SECURITY.md](SECURITY.md) の方法で報告してください。

## 開発の準備

Node.js 18 以降が必要です。

```sh
git clone https://github.com/monou-jp/hoursdock.git
cd hoursdock
npm install
```

| コマンド | 内容 |
|---|---|
| `npm test` | テストを実行（`test/*.test.js`、Node.js 標準のテストランナー） |
| `npm run build` | `src/hoursdock.js` から `dist/`（非圧縮・圧縮・CSS）を作り、`docs/` にもコピー |
| `npm run serve` | `http://localhost:8080/` で examples と docs を確認 |
| `npm run screenshots` | `docs/img/` の画像を撮り直す（Chrome が必要。`CHROME_PATH` で場所を指定できる） |
| `npm run check` | ビルド・テスト・成果物が最新かの確認をまとめて実行 |

## 変更の手順

1. `src/hoursdock.js` を編集する（`dist/` と `docs/hoursdock.*` は直接編集しない）
2. テストを `test/hoursdock.test.js` に足す。日時は `at('2026-12-23 11:40')` のように日本時間で書く
3. `npm run build && npm test`
4. 書き方や属性を増やした場合は、`README.md`・`docs/guide.html`・`types/hoursdock.d.ts` も直す
5. 利用者に影響する変更は `CHANGELOG.md` の先頭に書く
6. `dist/` と `docs/` の更新分も含めてコミットし、プルリクエストを作る

CI では、Node.js 18〜24 でのテストと、`dist/` が `src/` から作り直したものと一致するかを確かめます。

## 方針

- 依存ライブラリは増やさない（開発用の道具は除く）
- 古い書き方を壊さない。書き方を増やすときは、既存の設定の意味が変わらないようにする
- 表示する文字はすべて `textContent` で入れる（`innerHTML` を使わない）
- 文言は、利用者の施設の患者さん・お客さんが読む言葉として、平易な日本語にする

## リリース（管理者向け）

1. `package.json` と `src/hoursdock.js` の `VERSION`・先頭コメントの版を上げる
2. `CHANGELOG.md` を更新し、README・docs の CDN の URL の版を書き換える
3. `npm run check`
4. コミットし、`git tag vX.Y.Z && git push --tags`
5. GitHub の Releases に変更点を書く

## 祝日データの更新

内閣府が翌年の祝日を公表したら（例年2月ごろ）、`src/hoursdock.js` の `HOLIDAYS` と `OFFICIAL` に追加し、テストを足してリリースしてください。公表データは [内閣府「国民の祝日について」](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html) にあります。
