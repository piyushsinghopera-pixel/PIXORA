#!/usr/bin/env python3
"""Regenerate the self-hosted subset fonts in src/assets/fonts/.

Why: the full Japanese fonts are multi-MB. This subsets them (fonttools)
to exactly the glyphs used in src/App.tsx + index.html, plus the full
hiragana/katakana blocks, producing ~400 KB total of woff2.

Prereqs (once):
    npm install --no-save @expo-google-fonts/shippori-mincho-b1 \
        @expo-google-fonts/zen-kaku-gothic-new @expo-google-fonts/outfit
    pip install fonttools brotli

Run after adding new Japanese text to the page:
    python3 scripts/subset-fonts.py
"""

import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
app = (ROOT / "src/App.tsx").read_text(encoding="utf-8")
html = (ROOT / "index.html").read_text(encoding="utf-8")
chars = set(app) | set(html)

keep = {chr(c) for c in range(0x20, 0x7F)}
keep |= set("—–·×✦₹“”‘’€£¥")
keep |= {chr(c) for c in range(0xA0, 0x100)}
keep |= {chr(c) for c in range(0x3040, 0x3100)}  # hiragana + katakana
keep |= {ch for ch in chars if ord(ch) >= 0x2E80}  # CJK actually used
unicodes = ",".join(f"U+{ord(c):04X}" for c in sorted(keep))
print("charset size:", len(keep))

NM = ROOT / "node_modules/@expo-google-fonts"
OUT = ROOT / "src/assets/fonts"
OUT.mkdir(parents=True, exist_ok=True)

jobs = [
    (NM / "shippori-mincho-b1/700Bold/ShipporiMinchoB1_700Bold.ttf", OUT / "shippori-700.woff2"),
    (NM / "shippori-mincho-b1/800ExtraBold/ShipporiMinchoB1_800ExtraBold.ttf", OUT / "shippori-800.woff2"),
    (NM / "zen-kaku-gothic-new/500Medium/ZenKakuGothicNew_500Medium.ttf", OUT / "zen-500.woff2"),
    (NM / "zen-kaku-gothic-new/700Bold/ZenKakuGothicNew_700Bold.ttf", OUT / "zen-700.woff2"),
    (NM / "zen-kaku-gothic-new/900Black/ZenKakuGothicNew_900Black.ttf", OUT / "zen-900.woff2"),
]
for w, name in [(400, "Regular"), (500, "Medium"), (600, "SemiBold"), (700, "Bold"), (800, "ExtraBold"), (900, "Black")]:
    jobs.append((NM / f"outfit/{w}{name}/Outfit_{w}{name}.ttf", OUT / f"outfit-{w}.woff2"))

for src, out in jobs:
    subprocess.run(
        ["pyftsubset", str(src), f"--output-file={out}", "--flavor=woff2",
         f"--unicodes={unicodes}", "--layout-features=*", "--desubroutinize"],
        check=True,
    )
    print(out.name, out.stat().st_size)
