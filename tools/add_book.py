#!/usr/bin/env python3
"""絵本PDFをサイト用のページ画像に変換し、works.json に登録する。

使い方:
  python3 tools/add_book.py <PDFのパス または 画像フォルダ> <id> "<タイトル>" [--series "シリーズ名"] [--date 2026-12-04] [--desc "ひとこと"]

例:
  python3 tools/add_book.py ep3b.pdf ep3b "第3話 後編" --series "フルーツパティシエ きらティア"

- books/<id>/001.webp ... に1ページずつ保存（横1100px）
- books/<id>/cover.webp に一覧用の表紙（横480px）
- 同じ id がすでにあれば、画像と登録内容を差し替える
必要なもの: pdftoppm (poppler), ImageMagick の convert
"""
import argparse, datetime, json, pathlib, shutil, subprocess, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE_W, COVER_W, QUALITY = 1100, 480, 80


def run(*cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("id")
    ap.add_argument("title")
    ap.add_argument("--series", default="フルーツパティシエ きらティア")
    ap.add_argument("--date", default=datetime.date.today().isoformat())
    ap.add_argument("--desc", default="")
    a = ap.parse_args()

    out = ROOT / "books" / a.id
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)

    with tempfile.TemporaryDirectory() as tmp:
        src = pathlib.Path(a.pdf)
        if src.is_dir():
            # 画像フォルダ：ファイル名の順（01.png, 02.png …）でページにする
            pngs = sorted(p for p in src.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"))
        else:
            # PDF：横1100pxに収まる解像度で書き出す（A4縦なら約133dpi）
            run("pdftoppm", "-scale-to-x", str(PAGE_W), "-scale-to-y", "-1", "-png", a.pdf, f"{tmp}/p")
            pngs = sorted(pathlib.Path(tmp).glob("p-*.png"))
        for i, png in enumerate(pngs, 1):
            run("convert", str(png), "-strip", "-resize", f"{PAGE_W}x>", "-quality", str(QUALITY), str(out / f"{i:03d}.webp"))
        run("convert", str(pngs[0]), "-strip", "-resize", f"{COVER_W}x", "-quality", "82", str(out / "cover.webp"))
        w, h = subprocess.check_output(["identify", "-format", "%w %h", str(out / "001.webp")]).decode().split()

    works_path = ROOT / "works.json"
    works = json.loads(works_path.read_text(encoding="utf-8")) if works_path.exists() else []
    entry = {
        "id": a.id, "type": "book", "series": a.series, "title": a.title,
        "date": a.date, "desc": a.desc, "pages": len(pngs),
        "ratio": round(int(w) / int(h), 4),
    }
    works = [x for x in works if x.get("id") != a.id] + [entry]
    works_path.write_text(json.dumps(works, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    size = sum(p.stat().st_size for p in out.iterdir()) / 1e6
    print(f"{a.id}: {len(pngs)}ページ, {size:.1f}MB")


if __name__ == "__main__":
    main()
