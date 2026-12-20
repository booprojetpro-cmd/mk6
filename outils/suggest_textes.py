#!/usr/bin/env python3
"""Requêtes réelles (suggestions Google) pour les textes courts d'un recueil -> seo-cache/pour-agents/textes-<recueil>.requetes.json
Usage : python3 outils/suggest_textes.py <recueil> "nom auteur court" """
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import ROOT, CACHE, slugify
import demande as D
rid, aut = sys.argv[1], sys.argv[2]
idx = json.load(open(os.path.join(ROOT, "seo", "sources", "textes", rid, "index.json"), encoding="utf-8"))
out = {}
for x in idx:
    t = x["titre"].replace("’", "'").lower()
    res = []
    for q in (f"{t} {aut}", f"{t} analyse", f"{t} explication", f"{t} {aut} texte"):
        f = f"sugg-{slugify(q)}.json"
        res += D.cached(f, lambda q=q: (time.sleep(1.0), D.suggest(q))[1])
    out[x["slug"]] = list(dict.fromkeys(res))
json.dump(out, open(os.path.join(CACHE, "pour-agents", f"textes-{rid}.requetes.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(rid, len(out), "textes,", sum(len(v) for v in out.values()), "requêtes")
