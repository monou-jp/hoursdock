# 変更履歴

この形式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) に、版の付け方は [セマンティック バージョニング](https://semver.org/lang/ja/) に従います。

## [1.1.0] - 2026-12-24

### 追加
- 表示の種類を追加: `calendar`（月のカレンダー）と `notice`（この先の臨時休診・祝日・臨時診療の一覧）
- 公表データのない年の祝日を、祝日法の規定（ハッピーマンデー、振替休日、国民の休日、春分・秋分の近似式）から計算するようにした。`holidayEstimate: false` で止められる
- `最終金曜` `第1・最終水` のような「最終◯曜日」の書き方
- `9:00-17:00(受付16:30まで)` のように、かっこで受付終了を書ける
- `data-soon`: 受付終了の何分前から「まもなく受付終了」を出すか
- `data-jsonld`: 構造化データ（schema.org）を `<head>` に入れる
- `data-days`（notice）、`data-week-start`（calendar）
- JavaScript API: `upcoming()` `month()` `day()` に日付文字列を渡せる、`HoursDock.validate()` `HoursDock.holidays()` `HoursDock.holiday()` `HoursDock.css`
- CSP 環境向けに `dist/hoursdock.css` と、`css: false` `cssNonce` の設定
- TypeScript の型定義 `types/hoursdock.d.ts`
- サンプル集 `examples/`、確認用サーバー `npm run serve`、ドキュメントサイトに「マニュアル」「設定を作る」ページ
- `status()` の戻り値に `soon` `special` `holidayEstimated`

### 修正
- 開始が24時以降の時間帯（`25:00-27:00` など）が、開始前から「営業中」になっていた
- 24時間を超える時間帯や、同じ日の重なった時間帯がエラーにならなかった
- `data-open` に `(受付10:30まで)` と書くと理由として扱われ、受付終了が消えていた
- `.ics` の取り消し済み予定（STATUS:CANCELLED）や、アラーム（VALARM）内の件名を休みとして扱っていた。件名の `\n` などのエスケープを戻すようにした
- `data-labels` の `__proto__` キーで文言オブジェクトのプロトタイプが書き換わる余地があった。`data-preset="__proto__"` で文言が消えていた
- 「本日休診（臨時休診）」のように、理由に「休診」を含むと文言が重なっていた（「本日臨時休診」と表示）
- 振替休日・国民の休日の名前を「休日」から「振替休日」「国民の休日」にした
- 24時ちょうどの終了が「翌0:00」と表示されていた（「24:00」と表示）
- 時間表の背景色を半透明にし、ダークモードのサイトでも文字が読めるようにした
- `data-from` の指す要素に時間の指定がないとき（id の重複など）、何も言わずに空の表を出していた。エラーにして理由を出すようにした
- 読み込み中に `destroy()` した表示に、あとから .ics の結果を反映しないようにした

### 変更
- ファイルの配置を変更: ソースは `src/`、配布用は `dist/`。CDN の URL は `.../hoursdock@1.1.0/dist/hoursdock.min.js` になる（1.0.0 の URL はそのまま使えます）

## [1.0.0] - 2026-12-24

- 最初の公開

[1.1.0]: https://github.com/monou-jp/hoursdock/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/monou-jp/hoursdock/releases/tag/v1.0.0
