#!/usr/bin/env python3
"""Build dist/drift-bay.zip from the playable files only."""
import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "index.html",
    "style.css",
    "levels.js",
    "core.js",
    "sound.js",
    "paint.js",
    "world.js",
    "hud.js",
    "screens.js",
    "game.js",
]
OUT = ROOT / "dist" / "drift-bay.zip"

OUT.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name in FILES:
        source = ROOT / name
        info = zipfile.ZipInfo(name, date_time=(2026, 12, 25, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        archive.writestr(info, source.read_bytes(), compresslevel=9)

print(f"{OUT.relative_to(ROOT)}: {OUT.stat().st_size} bytes, {len(FILES)} files")
