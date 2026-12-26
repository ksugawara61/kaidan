# ドット風の日本語フォント（DotGothic16、SIL OFL 1.1）を、ゲームで使う文字だけに絞る。
#   pip install fonttools
#   curl -sSLo /tmp/DotGothic16-Regular.ttf https://raw.githubusercontent.com/google/fonts/main/ofl/dotgothic16/DotGothic16-Regular.ttf
#   python3 apps/mobile/scripts/font-subset.py /tmp/DotGothic16-Regular.ttf
#
# 元のフォントは約 2MB あり、web では読み込みが重い。アプリごとに、そのアプリと core に書かれている
# 日本語の文字（ログ・道具の名前・画面の文字）と、ASCII・かな・全角記号だけを残す（約 260KB）。
# プレイヤーが付ける名前などで含まれない漢字が出たときは、端末の標準のフォントで描かれる。
# 文字を足したら（新しい道具の名前など）このスクリプトを流し直す。
import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[3]
# アプリごとに、そのアプリと core に書かれている文字だけを残す（kaidan と道中）
TARGETS = {
    ROOT / "apps/mobile/assets/fonts/DotGothic16-subset.ttf": [
        ROOT / "packages/core/src",
        ROOT / "apps/mobile/src",
    ],
    ROOT / "apps/dochu/assets/fonts/DotGothic16-subset.ttf": [
        ROOT / "packages/dochu-core/src",
        ROOT / "apps/dochu/src",
    ],
}

# ASCII・全角の記号とかな・カタカナ・全角英数と、パッドなどで使う記号
BASE = (
    [*range(0x20, 0x7F), *range(0x3000, 0x3100), *range(0xFF00, 0xFFEF)]
    + [0x00D7, 0x2010, 0x2015, 0x2022, 0x2025, 0x2026, *range(0x2190, 0x2194)]
    + [0x25B2, 0x25B6, 0x25BC, 0x25C0, 0x25CB, 0x25CF, 0x25E2, 0x25E3, 0x25E4, 0x25E5, 0x2605, 0x2606]
)


def used_chars(sources: list[pathlib.Path]) -> set[str]:
    chars: set[str] = set()
    for src in sources:
        for path in src.rglob("*.ts*"):
            chars |= {c for c in path.read_text(encoding="utf-8") if ord(c) >= 0x3000}
    return chars


def subset(out: pathlib.Path, sources: list[pathlib.Path]) -> None:
    text = "".join(map(chr, BASE)) + "".join(sorted(used_chars(sources)))
    with tempfile.NamedTemporaryFile("w", suffix=".txt", encoding="utf-8") as f:
        f.write(text)
        f.flush()
        subprocess.run(
            [
                "pyftsubset",
                sys.argv[1],
                f"--text-file={f.name}",
                f"--output-file={out}",
                "--layout-features=*",
                "--no-hinting",
                "--desubroutinize",
            ],
            check=True,
        )
    print(f"{out.relative_to(ROOT)}: {out.stat().st_size} bytes")


def main() -> None:
    for out, sources in TARGETS.items():
        subset(out, sources)


if __name__ == "__main__":
    main()
