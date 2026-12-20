#!/usr/bin/env python3
"""Étape 1 de la chaîne SEO : extrait le texte de chaque PDF de ebook/ (PyMuPDF).
Sortie : ../seo-cache/textes/<id>.txt (hors repo, jamais publié), pages séparées par \f.
Usage : <venv>/bin/python outils/extraire_textes.py [--force]"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(os.path.dirname(ROOT), "seo-cache", "textes")

def books():
    src = open(os.path.join(ROOT, "app.html"), encoding="utf-8").read()
    i = src.index("const BOOKS = ") + len("const BOOKS = ")
    return json.JSONDecoder().raw_decode(src[i:])[0]

def one(b):
    import pymupdf
    out = os.path.join(CACHE, f"{b['id']}.txt")
    if os.path.exists(out) and "--force" not in sys.argv: return b["id"], "cache"
    parts = []
    for p in b["pdfs"]:
        f = os.path.join(ROOT, "ebook", p)
        if not os.path.exists(f): return b["id"], f"PDF absent {p}"
        try:
            with pymupdf.open(f) as d: parts += [pg.get_text() for pg in d]
        except Exception as e: return b["id"], f"erreur {e}"
    open(out, "w", encoding="utf-8").write("\f".join(parts))
    return b["id"], f"{len(parts)} p"

if __name__ == "__main__":
    os.makedirs(CACHE, exist_ok=True)
    with ProcessPoolExecutor(6) as ex:
        for i, r in ex.map(one, books()):
            if not r.startswith(("cache",)) and not r.endswith(" p"): print(i, r, flush=True)
    print("fini", len(os.listdir(CACHE)))
