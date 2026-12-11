# 動作確認・テストエビデンスレポート（関東風カード背景色：濃い青 / ディープブルー系）

- 実施日: 2026-12-12
- ベースコミット: `9964f5c`（PR #2 マージ済み `main`）
- 対象ブランチ: `ryou061029/feat-kanto-bg-deep-blue`（未コミット）
- 設計書: `docs/charcoal-timer-design.md`

---

## 1. 変更・新規作成ファイル一覧

### 変更
- `docs/charcoal-timer-design.md` — 関東風カード背景色・枠線・バナー配色をパターン 1（濃い青 / ディープブルー系）へ先行更新。斜め視野での未稼働カード（`#111622`）との視認性改善理由および改定履歴を追記
- `css/styles.css` — `.timer-card.style-kanto`（`background: #1e3a8a; border-color: #60a5fa; color: #f8fafc;`）および `.style-banner.kanto`（`background: #172554; color: #dbeafe; border: 1px solid #60a5fa;`）へ更新。`.is-warning` / `.is-finished` の定義順・`!important` 優先順位を維持
- `tests/charcoal-timer.test.mjs` — 静的構造テストの関東風配色アサーションを新カラーコード（`#1e3a8a`, `#60a5fa`, `#f8fafc`, `#172554`, `#dbeafe`）へ更新し、`.is-warning` / `.is-finished` の `border-color: var(--danger) !important;` 検証を追加

### 新規作成
- `docs/reports/2026-12-12_kanto-bg-deep-blue.md` — 本エビデンスレポート

---

## 2. 自動テスト・配信確認結果

### 2.1 Node.js 自動検証テスト
- 実行環境: Node.js `v24.20.0`（標準モジュールのみ、外部パッケージ追加なし）
- 実行コマンド: `node --test tests/charcoal-timer.test.mjs`
- 結果: **7 件中 7 件 PASS（fail 0 / skipped 0）**

```text
✔ isTimerEmpty は初期状態のみ true を返す (0.946ms)
✔ 空き席への移動: 稼働中・関東風・警告中の時間/状態をリセットせず移動先へ引き継ぎ、名称・位置・グループ色は各席に維持される (0.7869ms)
✔ 使用中のお席同士の入れ替え: 双方のタイマー状態がリセットされず入れ替わり、席属性は維持される (0.2378ms)
✔ 相席カード（isExtra: true）から空き席へ移動した場合、元の相席カードは削除されず空の初期状態で残る (0.3761ms)
✔ 空のお席を移動元に指定した場合および不正指定はガードされる (0.1741ms)
✔ localStorage (ensowa_timer_prod_v1) への保存と loadState() の baseId 配色同期互換性が保たれる (0.4034ms)
✔ HTML / CSS / JS の静的構造: 関東風配色・警告優先順位・席移動UI・専門用語不使用を確認 (1.5614ms)
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 191.4409
```

### 2.2 ローカル HTTP サーバー配信確認（`node:http`）
- Node.js 標準 `node:http` サーバー経由で全アセット（10 ファイル）の HTTP 200 応答・MIME 型・非空レスポンスを確認済み。
  - `200 text/html /` (1465B)
  - `200 text/css /css/styles.css` (10450B)
  - `200 application/javascript /js/main.js` (1932B)
  - `200 application/javascript /js/config.js` (1574B)
  - `200 application/javascript /js/state.js` (7655B)
  - `200 application/javascript /js/render.js` (10101B)
  - `200 application/javascript /js/modal.js` (5054B)
  - `200 application/javascript /js/audio.js` (2087B)
  - `200 application/javascript /js/icon.js` (1147B)
  - `200 application/javascript /js/wakeLock.js` (689B)

### 2.3 配色・コントラストおよび優先順位確認
- `.timer-card.style-kanto`（`#1e3a8a`）と文字色 `#f8fafc` のコントラスト比は約 10.6:1、`.style-banner.kanto`（`#172554`）と文字色 `#dbeafe` は約 12.5:1 で十分な視認性を確保。
- `.timer-card.style-kanto` は `.timer-card.is-warning` / `.timer-card.is-finished` より前に定義されており、残り 10 分未満・00:00 終了時の赤枠（`border-color: var(--danger) !important;`）・発光・点滅・赤文字（`color: var(--danger) !important;`）が優先されることを確認済み。
- カード内の `.icon-btn`（`rgba(148, 163, 184, 0.16)`）・`.set-bar`（未完 / 完了 `#38bdf8` / 現在 `#22c55e`）・リング背景（`rgba(148, 163, 184, 0.18)`）・S/K/L リング色（`#38bdf8` / `#22c55e` / `#f59e0b`）はいずれも `#1e3a8a` 背景上で視認性を維持。
- 旧カラーコード（`#172542`, `#3b5998`, `#1e3a6d`, `#4d72b8`）のコード・テスト内残存なしを確認済み。

---

## 3. 実機（ブラウザ／iPad・スマホ等）で確認すべき項目

ローカル HTTP サーバー（例: `python -m http.server 8080` 等）で `index.html` を開き、以下を確認してください（対象ファイル: `css/styles.css`, `index.html`）。

1. **斜め視野での視認性・識別性**
   - 任意の席で「関東風」を選択した際、未稼働カード（`#111622`）および京風カード（`#f8fafc`）と、正面だけでなく斜め角度からも一目で区別できる濃い青背景（`#1e3a8a`）＋明るい青枠線（`#60a5fa`）になっていること。
   - 「関東風」バナー（`#172554` 背景・`#dbeafe` 文字・`#60a5fa` 枠線）がカード背景に埋もれずくっきり読めること。
2. **カード内要素のコントラスト**
   - 左上リセットボタン（`↻`）・右上相席削除ボタン（`×`）・下部 5 セットバー（完了・現在・未完了）・リング背景・S（水色 `#38bdf8`）／小上がり（緑 `#22c55e`）／L（アンバー `#f59e0b`）の各リング色が `#1e3a8a` 背景上で見やすいこと。
3. **警告・終了状態および席移動モードの優先表示**
   - 関東風タイマーが残り 10 分未満（`.is-warning`）になった際に赤枠・赤発光・赤文字が優先表示されること。
   - 00:00 到達時（`.is-finished`）に赤枠点滅アニメーションが損なわれず視認できること。
   - 席移動モードで関東風カードを移動元選択した際の青発光強調（`.is-move-source`）が判別できること。
