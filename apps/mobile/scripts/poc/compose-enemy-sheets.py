"""試作: 外部の CC0 素材で敵の絵を差し替えた enemies-*.png を作る（比較用。main では使わない）。

    python3 apps/mobile/scripts/poc/compose-enemy-sheets.py <素材を置いたディレクトリ> <出力ディレクトリ>

素材ディレクトリには次を git clone しておく。
  sp/    https://github.com/sparklinlabs/superpowers-asset-packs （CC0。LICENSE.txt）
  crawl/ https://github.com/crawl/tiles （releases/Nov-2015/mon。CC0。TILES_UNDER_UNKNOWN_LICENSE.md の絵は使わない）

1 コマを 128px（今の 32px の 4 倍）にして、8 列 x 15 段の並びは enemies.png と同じにする。
UV は割合で決まるので、コマの大きさを変えてもアプリ側は変えなくてよい。
差し替えない段は今の enemies.png を 4 倍に広げて置く（見た目は変わらない）。
差し替えるのは こそ泥・サビムシ・眠り蜘蛛・オーク の 4 段で、どれも右向きにそろえる。
"""

import os
import sys

from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
CURRENT = os.path.join(HERE, "../../assets/sprites/enemies.png")
CELL, UNIT = 128, 4
ORDER = [
    "rat", "goblin", "orc", "bat", "jelly", "thief", "rustbug", "mage",
    "sleeper", "wraith", "brute", "berserker", "sorcerer", "knight", "shopkeeper",
]
# 32px のときの動き（enemy-sprites.mjs の POSES と同じ並び）: 待機 2・歩き 4・攻撃 2
BOB = [0, 1, 0, -1, 0, -1, 0, 1]
LUNGE = [0, 0, 0, 0, 0, 0, -1, 3]


def grid(path, cols, rows):
    im = Image.open(path).convert("RGBA")
    w, h = im.width // cols, im.height // rows
    return lambda c, r: im.crop((c * w, r * h, (c + 1) * w, (r + 1) * h))


def place(frames, scale, flip, synth=False):
    """コマを右向きにそろえ、scale 倍に広げ、足元をコマの下端に合わせて 128px のコマに置く"""
    box = frames[0].getbbox()
    for f in frames[1:]:
        b = f.getbbox()
        box = (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    cells = []
    for i, f in enumerate(frames):
        f = f.crop(box)
        if flip:
            f = f.transpose(Image.FLIP_LEFT_RIGHT)
        f = f.resize((round(f.width * scale), round(f.height * scale)), Image.NEAREST)
        cell = Image.new("RGBA", (CELL, CELL))
        dx = LUNGE[i] * UNIT if synth else 0
        dy = BOB[i] * UNIT // 2 if synth else 0
        x = (CELL - f.width) // 2 + dx
        y = CELL - 2 * UNIT - f.height + dy
        cell.paste(f, (x, y), f)
        cells.append(cell)
    return cells


def still(path, scale, flip):
    """1 枚絵（Dungeon Crawl）。待機・歩きは上下に揺らし、攻撃は前へ突き出す"""
    im = Image.open(path).convert("RGBA")
    return place([im] * 8, scale, flip, synth=True)


def sheet(path, cols, rows, picks, scale, flip):
    """コマの並んだ絵。picks は (列, 段) を 8 つ（待機 2・歩き 4・攻撃 2）"""
    at = grid(path, cols, rows)
    return place([at(c, r) for c, r in picks], scale, flip)


def ninja(n, scale=6):
    """忍者アドベンチャー: 16px の 4 列（下・上・左・右）x 4 段（歩き）。右向きの列を使い、攻撃は突き出す"""
    at = grid(f"{SRC}/sp/ninja-adventure/monsters/{n}.png", 4, 4)
    frames = [at(3, r) for r in [0, 2, 0, 1, 2, 3, 0, 0]]
    return place(frames, scale, False, synth=True)


PRE = f"{SRC}/sp/prehistoric-platformer/monsters"
MON = f"{SRC}/crawl/releases/Nov-2015/mon"
SETS = {
    "dino": {
        "orc": sheet(f"{PRE}/tyrannosaurus-1.png", 6, 4,
                     [(0, 0), (3, 0), (0, 1), (1, 1), (3, 1), (4, 1), (2, 2), (4, 2)], 1, True),
        "thief": sheet(f"{PRE}/mini-tyrannosaurus-1.png", 6, 4,
                       [(0, 0), (3, 0), (0, 1), (1, 1), (2, 1), (3, 1), (4, 1), (5, 1)], 2, False),
        "rustbug": sheet(f"{PRE}/turtle-1.png", 6, 4,
                         [(0, 0), (3, 0), (0, 1), (1, 1), (2, 1), (3, 1), (2, 2), (5, 2)], 2, True),
        "sleeper": sheet(f"{PRE}/dragon-1.png", 4, 4,
                         [(0, 0), (2, 0), (0, 0), (1, 0), (2, 0), (3, 0), (1, 1), (3, 1)], 1.5, False),
    },
    "crawl": {
        "orc": still(f"{MON}/dragons/swamp_dragon.png", UNIT, True),
        "thief": still(f"{MON}/animals/jackal.png", UNIT, True),
        "rustbug": still(f"{MON}/animals/giant_cockroach.png", UNIT, True),
        "sleeper": still(f"{MON}/animals/wolf_spider.png", UNIT, True),
    },
    "ninja": {
        "orc": ninja(8),
        "thief": ninja(5),
        "rustbug": ninja(15),
        "sleeper": ninja(12),
    },
}

current = Image.open(CURRENT).convert("RGBA")
for name, rows in SETS.items():
    out = Image.new("RGBA", (CELL * 8, CELL * len(ORDER)))
    for r, kind in enumerate(ORDER):
        if kind in rows:
            for c, cell in enumerate(rows[kind]):
                out.paste(cell, (c * CELL, r * CELL), cell)
        else:
            row = current.crop((0, r * 32, 256, r * 32 + 32)).resize((CELL * 8, CELL), Image.NEAREST)
            out.paste(row, (0, r * CELL), row)
    out.save(os.path.join(OUT, f"enemies-{name}.png"), optimize=True)
    print(name, out.size)
