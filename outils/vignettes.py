#!/usr/bin/env python3
"""Vignettes WebP des couvertures pour les pages SEO (300 px de large, ~15-25 Ko) -> livres/img/.
Usage : <venv>/bin/python outils/vignettes.py   (Pillow requis)"""
import os, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, out = os.path.join(ROOT, "couverture"), os.path.join(ROOT, "livres", "img")
os.makedirs(out, exist_ok=True); n = 0
for f in sorted(os.listdir(src)):
    if not f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")): continue
    dst = os.path.join(out, os.path.splitext(f)[0] + ".webp")
    if os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(os.path.join(src, f)): continue
    im = Image.open(os.path.join(src, f)).convert("RGB")
    im.thumbnail((300, 450), Image.LANCZOS)
    im.save(dst, "WEBP", quality=72, method=6); n += 1
print(n, "vignettes ->", out)
