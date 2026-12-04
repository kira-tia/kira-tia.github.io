# きらティア 作品サイト

絵本・ゲーム・動画をまとめて見せるサイトです。GitHub Pages で公開しています。

## しくみ

- `works.json` … 作品の一覧（1作品 = 1件）。サイトはこれを読んで並べる
- `index.html` … トップページ（最新作・えほん・ゲーム・どうが）
- `book.html?id=<id>` … めくれる絵本ビューア（スマホは1ページずつ、横長の画面では見ひらき）
- `books/<id>/001.webp …` … 絵本のページ画像、`cover.webp` は一覧用の表紙
- `games/<id>/` … HTMLゲーム一式
- `assets/` … 共通のCSS・JS
- `tools/add_book.py` … 絵本PDFをページ画像にして `works.json` に登録するスクリプト

## 作品の追加

### 絵本（PDF）
```
python3 tools/add_book.py <PDF> <id> "<タイトル>" --series "フルーツパティシエ きらティア" --date YYYY-MM-DD
```
- id は英数字。きらティア本編は `ep1`、`ep2a`（前編）、`ep2b`（後編）… の形
- 同じ id で実行すると差し替え
- 必要: poppler（pdftoppm）、ImageMagick

### ゲーム
`games/<id>/index.html` と表紙 `games/<id>/cover.webp`（16:9）を置き、`works.json` に追加:
```json
{ "id": "nana-maze", "type": "game", "title": "ナナのジュエルめいろ", "date": "2026-12-04", "desc": "", "path": "games/nana-maze/index.html", "cover": "games/nana-maze/cover.webp" }
```

### 動画（YouTube）
`works.json` に追加（youtube は動画URLの `v=` のあとのID）:
```json
{ "id": "op-movie", "type": "video", "title": "オープニング", "date": "2026-12-04", "desc": "", "youtube": "xxxxxxxxxxx" }
```

## 注意
- 1ファイル100MBまで、サイト全体は1GBまでが目安（絵本1冊はおよそ4〜10MB）
- 元のPDFはここには置かず、Googleドライブで保管する
- 公開前の下書き・未発表の絵は置かない（このリポジトリは公開されている）
- `date` から30日以内の作品には NEW が付く
