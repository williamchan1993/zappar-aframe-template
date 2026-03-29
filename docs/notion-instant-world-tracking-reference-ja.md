# Zappar Universal AR（A-Frame）: Instant World Tracking ページの追加内容・障害メモ

この章では、**Instant World Tracking（`zappar-instant`）** 向けに追加したページと周辺実装を整理します。

1. **専用 URL**（`world-tracking/`）と **Vite マルチページ**での取り込み
2. **シーン・UI・スクリプト**（配置トグル、モデル切替、回転／スケールスライダー）
3. **モデル切替時の glTF 読み込みエラー**の原因と対処
4. **SLAM（Instant World）と 8th Wall 系の差**を踏まえた **UX 方針**
5. **端末状態によるパフォーマンス差**に関する注意

---

## **1. 背景と目的**

**Universal AR SDK** の **Instant World Tracking** により、床・テーブルなどの水平面を基準にコンテンツを配置する体験を、**独立した Web ページ**として用意する。

- エントリ HTML: **`world-tracking/index.html`**
- クライアント JS: **`src/world-tracking.js`**（このページ専用の A-Frame コンポーネント登録と初期化のみをまとめる）

---

## **2. URL と Vite（マルチページ）**

- **Instant World 体験の URL**: `.../world-tracking/`（`world-tracking/index.html` をフォルダ配下として参照）

`vite.config.js` の `build.rollupOptions.input` に **`world-tracking/index.html`** を追加し、本番ビルド成果物に含める。

**開発サーバー**でも同パスで `world-tracking/index.html` が開ける想定。

---

## **3. Instant ページ（`world-tracking/`）の実装要点**

### **3-1. シーン構成**

- `zappar-camera` / `zappar-permissions-ui`
- `zappar-instant="placement-mode: true"` を持つ **`instant-group`**
- 子にディレクショナルライト・**配置対象モデル（`#model`）**・影を受ける床（`a-box`）
- DOM 上の **配置モード切替ボタン**（`#zappar-placement-ui`）

### **3-2. カスタムコンポーネント（`tap-place`）**

- 配置ボタンで `zappar-instant` の **`placement-mode`** をトグル
- **配置モード中**はモデルの **`animation-mixer` の `timeScale` を 0**、確定後は **1**
- モデル切替後も配置状態とアニメ速度を揃えるため、**`worldTrackingState.placementMode`** と **`tap-place`** を連携

**登録**: **`src/world-tracking.js`** のみで `AFRAME.registerComponent('tap-place', ...)` を行う（Instant ページ外では読み込まない）。

### **3-3. モデル調整 UI（`model-tuning`）**

- **Y 回転**と**一様スケール**のスライダー（`src/world-tracking.css` でスタイル）
- シーン **`loaded`** 後に `#model` の属性を読み、スライダー初期値と同期

### **3-4. モデル切替（`model-switcher`）**

- `public/models/` 配下の複数 GLB（例: `waving.glb`、`cloth_jacket.glb`、`office_chair.glb`、`potted_plant.glb`）をロスター化
- **「Change model」**でインデックスを進め、`#model` の **`gltf-model`** を差し替え
- **`model-loaded`** 後に **`animation-mixer` を現在の配置モードに合わせて再適用**（読み込み世代カウンタで連打時の取り違えを抑制）

### **3-5. アセット（`a-assets`）**

- 各 `a-asset-item` に `id` を付与し、プリロード対象とする
- **URL 解決**のため、読み込み直後に **`src` を絶対 URL に正規化するインラインスクリプト**を `<a-assets>` 内に置く（詳細は **§5**）

### **3-6. スタイル分割**

- **`src/world-tracking.css`**: Instant ページのオーバーレイ UI のみ（汎用 `style.css` と混在させない）

---

## **4. UX 方針: SLAM（Instant World）は 8th Wall より「弱い」前提で設計する**

**Zappar Universal AR の Instant World Tracking**は、体験・環境・端末によって **ドリフト**（コンテンツが実空間からずれる）や **再ローカライズの難しさ**が、**8th Wall 系のワールド配置**と比べて **ユーザー体感として不利**になりやすい、という前提に立つのが安全である。

その前提に合わせ、**「ワールドの中心／モデルの基準をユーザーが何度でも取り直せる」UI** を用意するのが望ましい。

| 観点         | 推奨                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------ |
| **再配置**   | 配置確定前は **`placement-mode: true`** に戻せる導線を明示する（本ページでは配置ボタンでトグル） |
| **認知**     | 「一度置いたら絶対にズレない」ではなく、「ずれたらもう一度置き直せる」と説明できる文面にする     |
| **代替手段** | 位置の **絶対的な安定**が最優先なら **Image Tracking** など、別アンカー方式の検討                |

本ページはこの **「しばしば置き直せる」** 体験を前提に置いている。

---

## **5. 障害メモ: モデル切替時の `gltf-model` エラー**

### **5-1. 現象**

- **Change model** 後にコンソールへ次が出ることがある。
  - `Unexpected token '<', "<!DOCTYPE "... is not valid JSON`（`components:gltf-model:warn`）
  - `Tried to remove Object3D of type: mesh which was not defined`（`core:a-entity:warn`）
- モデルが表示されず、**元のモデルに戻しても復旧しない**場合がある。

### **5-2. 原因（要約）**

- `gltf-model="#assetId"` のとき、A-Frame は `a-asset-item` の **`src` 文字列**をそのまま THREE のローダへ渡す。
- **`src` が相対パス（例: `../models/foo.glb`）**の場合、**ロードのタイミングやベース URL** によって **HTML（`index.html` や 404 ページ）を取得**することがある。
- ローダが glTF として解釈に失敗し、**`<!DOCTYPE` を含む応答**が **JSON パースエラー**として見える。
- 失敗後、`gltf-model` の **remove / mesh** が不整合になり、**`Object3D` 削除まわりの警告**が続く。

### **5-3. 対処（本リポジトリで採用した方法）**

1. **切替時**は `#id` ではなく、**`new URL('../models/ファイル名', window.location.href).href` で得た絶対 URL** を `gltf-model` に渡す。
2. 差し替え前に **`gltf-model` を `removeAttribute`** し、**次フレームの `requestAnimationFrame` で** 新 URL をセットする。
3. **`<a-assets>` 内のインラインスクリプト**で、各 `a-asset-item` の **`src` を同じ基準の絶対 URL にそろえる**。

これにより **常に `.glb` バイナリ**が返りやすくなり、上記エラーは解消できる。

---

## **6. パフォーマンスと端末状態**

Instant World / 映像 AR 全般に共通し、**実機のパフォーマンスは端末状態に強く依存**する。

| 要因                             | 内容                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------- |
| **SoC / GPU**                    | 解像度・シャドウ・ポリゴン・スキニングアニメが重いとフレームが落ち、追従体感も悪化しやすい。 |
| **熱・バッテリ**                 | スロットリングでカメラ FPS とトラッキング更新が落ちることがある。                            |
| **照明・テクスチャの乏しい環境** | 特徴点が取りにくく、トラッキング品質が下がりやすい（Instant で目立ちやすい）。               |
| **同時稼働**                     | 他アプリ・ブラウザタブ・録画との競合。                                                       |

デモ時は **負荷の低いモデル・影の設定**にし、**検証端末の条件を記録**しておくと再現性が上がる。

---

## **7. ファイル一覧（Instant 追加分の目安）**

| 種別            | パス                                                                     |
| --------------- | ------------------------------------------------------------------------ |
| ページ          | `world-tracking/index.html`                                              |
| エントリ        | `src/world-tracking.js`                                                  |
| スタイル        | `src/world-tracking.css`                                                 |
| 状態共有        | `src/world-tracking-state.js`                                            |
| コンポーネント  | `src/components/tap-place.js`、`model-tuning.js`、`model-switcher.js`    |
| 3D 配置アセット | `public/models/*.glb`（ロスターに列挙したファイル）                      |
| ビルド          | `vite.config.js` の `rollupOptions.input` に `world-tracking/index.html` |

---

## **8. 確認チェックリスト（Instant ページ）**

- [ ] `https://…/world-tracking/` で **カメラ許可**が出る
- [ ] **配置** → **再生（lift）** のトグルでアニメが意図どおり
- [ ] **モデル切替**で全ロスターが表示され、**§5 の HTML パース警告が出ない**
- [ ] **回転・スケール**スライダーがモデルに反映される
- [ ] `yarn build` で **`world-tracking/index.html` が dist に含まれる**

---
