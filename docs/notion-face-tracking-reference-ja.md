# Zappar Universal AR（A-Frame）: Face Tracking ページの追加内容・メモ

この章では、**Face Tracking（`zappar-face` / ランドマーク / フェイスメッシュ）** 向けのデモページと実装を整理します。

構造・トーンは **`docs/notion-instant-world-tracking-reference-ja.md`**（Instant World Tracking 用メモ）と揃えています。マルチページ・ファイル分割方針も同じリポジトリ内で共通化しています。

公式: [Face Tracking（A-Frame）](https://docs.zap.works/universal-ar/a-frame/tracking/face-tracking/) · [Camera Setup](https://docs.zap.works/universal-ar/a-frame/getting-started/camera-setup/)

---

## **1. 背景と目的**

**Universal AR SDK** の **Face Tracking** で、顔座標系に追従するコンテンツ（ランドマーク・フェイスメッシュ・デモ用マーカー）を **単独の Web ページ**でまとめて確認できるようにする。

- エントリ HTML: **`face-tracking/index.html`**
- クライアント JS / スタイル: **`src/face-tracking.js`**、**`src/face-tracking.css`**
- **`aframe-extras` は未使用**（フェイスメッシュは Zappar 側の `primitive: face-mesh`）

---

## **2. URL と Vite（マルチページ）**

- **Face 体験の URL**: `.../face-tracking/`（`face-tracking/index.html`）

`vite.config.js` の `build.rollupOptions.input` に **`face-tracking/index.html`** を登録し、`dist/` にも出力する。

**Instant ページ**（`world-tracking/`）との関係・ファイル一覧の考え方は、**`notion-instant-world-tracking-reference-ja.md` §2 / §7** と同型。

---

## **3. 座標系（重要）**

[Face Tracking](https://docs.zap.works/universal-ar/a-frame/tracking/face-tracking/) の通り、**`zappar-face`** の原点は **頭の中心付近**で、

- **+X**: ユーザの向きで右
- **+Y**: 上
- **+Z**: 顔の前方（カメラ方向）

ランドマーク名の **left / right はユーザ視点**（ミラー表示の説明は Camera Setup を参照）。

---

## **4. シーン構成（`face-tracking/index.html`）**

### **4-1. カメラ・許可・互換**

- **`zappar-camera="user-facing: true; user-camera-mirror-mode: poses"`**  
  自撮り向けカメラと、プレビューとポーズの **ミラー整合**（[Camera Setup](https://docs.zap.works/universal-ar/a-frame/getting-started/camera-setup/)）。
- **`zappar-permissions-ui`** / **`zappar-compatibility-ui`**

### **4-2. `zappar-face`（`#face-anchor`）**

- **`face-mesh`（default）**  
  `geometry="primitive: face-mesh; face: #face-anchor"`、`fill-mouth` / `fill-eye-*` を指定。  
  エンティティ id: **`face-mesh-default-geometry`**（親グループ `face-mesh-default-group`）。
- **`face-mesh`（full-head-simplified）**  
  `model: full-head-simplified`、`fill-neck` 等。  
  id: **`face-mesh-fullhead-geometry`**（親 `face-mesh-fullhead-group`、初期は非表示）。
- **ゴールド球 `#demo-sphere-marker`**  
  **アクティブなフェイスメッシュの「頭頂側」頂点**に追従（§6）。`zappar-face` の子として剛体追従の親子関係に置く。

### **4-3. ランドマーク（`zappar-face-landmark`）**

- **`zappar-face` の子ではなくシーン側の兄弟**として配置（ドキュメント通り）。
- **13 点**の `target`（`eye-left` / `eyebrow-right` など）に小さな `a-box`。
- **`landmark-eyebrow-left` / `landmark-eyebrow-right`**  
  デモ・デバッグ用 id（他ランドマークとの区別）。

### **4-4. DOM 上の UI**

- 各レイヤの表示切替チェックボックス
- **`#face-anchor`** の **`zappar-visible` / `zappar-notvisible`** を **`#face-event-log`** に追記

---

## **5. `src/face-tracking.js` の役割**

### **5-1. シーン `loaded` 後の初期化**

- ログ用 **`zappar-visible` / `zappar-notvisible`** の購読
- チェックボックスと `visible` のバインド（ランドマークコンテナ、フェイスメッシュ default/full の排他、ゴールド球）

### **5-2. ゴールド球（フェイスメッシュ頂点ベース）**

`startFaceMeshTopSphereSync()` が **`requestAnimationFrame`** で毎フレーム:

1. **表示中**のフェイスメッシュを選択（`face-mesh-fullhead-group` が見えていれば **full-head**、そうでなければ **default**）。
2. その `object3D` 以下の **最初の `THREE.Mesh`** を取得。
3. **通常の Mesh**: 位置属性をワールド座標へ変換し、**`dot(vertexWorld, faceAnchor.up)` が最大**の頂点を「頭の上方向で一番高い点」として採用。
4. **`SkinnedMesh`**: 頂点ループの代わりに **`Box3.setFromObject`** の **8 頂点**で同様に `up` 方向の最大を近似。
5. **`FACE_MESH_TOP_EXTRA`**（既定 0.012）だけ **`face-anchor.up`** に押し出し、`#face-anchor` ローカルに変換して **`#demo-sphere-marker`** の `position` を更新。

**注意**: CPU 側のジオメトリと **GPU 専用モーフ**が一致しない場合、見た目の最上部とわずかにずれることがある。

---

## **6. `a-assets` とトラブル回避**

Instant ページと同様、**`<a-assets>` 内に `<script>` を置かない**（子要素をアセットとして待つ挙動で **タイムアウト**しやすい）。

Face ページでは **テクスチャを `a-assets` に載せない**方針で、フェイスメッシュは **単色マテリアル**としている（§4-2）。

過去に発生した **Face tracker /glTF まわり**の不具合は主に **別ページ・別原因**だが、**アセットブロックのデグレ**は Face でも同じ回避原則を適用する。

---

## **7. 公式機能と本デモの対応**

| 領域                             | 本デモでの扱い                                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zappar-face`                    | `face-anchor` で利用                                                                                                                                                                        |
| イベント                         | `zappar-visible` / `zappar-notvisible` をログ表示                                                                                                                                           |
| `zappar-face-landmark`           | 13 点すべてにキューブ                                                                                                                                                                       |
| Face mesh（default / full-head） | トグル・排他表示                                                                                                                                                                            |
| Head mask / ヘルメットオクルード | **本稿時点のデモからは外してある**（深度と可視性の都合で説明コストが高いため）。再追加する場合は [Head Masking](https://docs.zap.works/universal-ar/a-frame/tracking/face-tracking/) を参照 |
| ゴールド球                       | メッシュ上端追従（§5-2）                                                                                                                                                                    |

---

## **8. パフォーマンスと端末**

Face も **前面カメラ・顔特徴・解像度**に依存する。

| 要因                 | 内容                                                                   |
| -------------------- | ---------------------------------------------------------------------- |
| **照明**             | 顔が暗く特徴が弱いと追従が不安定になりやすい。                         |
| **毛・マスク・反射** | 顔の見え方が変わり、品質に影響。                                       |
| **同時負荷**         | フェイスメッシュ全頂点の走査・実機の熱でフレームが落ちると体感が悪化。 |

本デモの **ゴールド球用ループ**は頂点数に依存する。本番では **間引き（数フレームに 1 回）** や **バウンディング近似の固定利用** などの最適化を検討する。

---

## **9. ファイル一覧（Face 追加分）**

| 種別     | パス                                                                    |
| -------- | ----------------------------------------------------------------------- |
| ページ   | `face-tracking/index.html`                                              |
| エントリ | `src/face-tracking.js`                                                  |
| スタイル | `src/face-tracking.css`                                                 |
| ビルド   | `vite.config.js` の `rollupOptions.input` に `face-tracking/index.html` |

---

## **10. 確認チェックリスト**

- [ ] `.../face-tracking/` で **カメラ許可**が出る
- [ ] **ランドマーク**が顔に追従する
- [ ] **default / full-head** のフェイスメッシュ切替が動く
- [ ] **ゴールド球**が表示され、メッシュがオンのとき**頭頂付近**に追従する
- [ ] **`yarn build`** で `dist/face-tracking/index.html` が生成される

---
