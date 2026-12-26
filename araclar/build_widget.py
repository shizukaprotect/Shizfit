#!/usr/bin/env python3
"""Widget'taki Shizu resimlerini (her kıyafet için bir tane) maskotun çiziminden üretir. Gerekenler: opencv, numpy, pillow."""
import json
import pathlib
import re

from PIL import Image

from build_shizu import kes, renk

KOK = pathlib.Path(__file__).resolve().parent.parent
HEDEF = KOK / "app/src/main/res/drawable-nodpi"


def kiyafet():
    s = (KOK / "web/engine.js").read_text(encoding="utf-8")
    s = s[s.index("const KIYAFET = ") + 16:]
    s = s[:s.index("];") + 1]
    s = re.sub(r"([{,] ?)(\w+):", r'\1"\2":', s)
    return json.loads(re.sub(r"(?<![\d])\.(\d)", r"0.\1", s))


if __name__ == "__main__":
    HEDEF.mkdir(parents=True, exist_ok=True)
    for i, g in enumerate(kiyafet()):
        k = renk(kes(0), g).crop((0, 0, 400, 400)).resize((264, 264), Image.LANCZOS)
        k.save(HEDEF / f"shizu_{i}.png")
        print(i, (HEDEF / f"shizu_{i}.png").stat().st_size)
