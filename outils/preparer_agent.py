#!/usr/bin/env python3
"""Prépare le dossier de travail d'un agent de rédaction : texte source découpé et numéroté + requêtes réelles.
Sortie : ../seo-cache/pour-agents/<clé>.txt  et  <clé>.requetes.txt
Usage : python3 outils/preparer_agent.py <id Promet | slug hors-catalogue> "titre court pour les requêtes" [premier-chapitre dernier-chapitre]"""
import json, os, re, sys, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import ROOT, CACHE, slugify

def sections(key):
    src = os.path.join(ROOT, "seo", "sources", "oeuvres", f"{key}.txt")
    if not os.path.exists(src): src = os.path.join(ROOT, "seo", "sources", "hors-catalogue", f"{key}.txt")
    if os.path.exists(src):
        t = open(src, encoding="utf-8").read()
        parts = re.split(r"^=== (.+?) ===$", t, flags=re.M)
        return [(parts[i], parts[i + 1].strip()) for i in range(1, len(parts), 2)]
    d = json.load(open(os.path.join(CACHE, "oeuvres", f"{key}.json"), encoding="utf-8"))
    return [(re.sub(r"\s+", " ", c["titre"]), c["texte"].strip()) for c in d["chapitres"]]

def main():
    key, court = sys.argv[1], sys.argv[2]
    a, b = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1, 10 ** 6)
    out = os.path.join(CACHE, "pour-agents"); os.makedirs(out, exist_ok=True)
    secs = sections(key)
    suffix = f"-{a}-{b}" if len(sys.argv) > 4 else ""
    with open(os.path.join(out, f"{key}{suffix}.txt"), "w", encoding="utf-8") as fh:
        for k, (t, x) in enumerate(secs, 1):
            if a <= k <= b: fh.write(f"\n\n##### SECTION {k} : {t}\n\n{x}\n")
    q = []
    for f in sorted(glob.glob(os.path.join(CACHE, "demande", f"sugg-{slugify(court)}-*.json"))):
        q += json.load(open(f, encoding="utf-8"))
    open(os.path.join(out, f"{key}.requetes.txt"), "w", encoding="utf-8").write("\n".join(dict.fromkeys(q)) + "\n")
    print(key, len(secs), "sections ;", sum(len(x.split()) for k, (t, x) in enumerate(secs, 1) if a <= k <= b), "mots ;", len(set(q)), "requêtes")
    for k, (t, x) in enumerate(secs, 1): print(f"  {k:3d} {t[:60]} ({len(x.split())} mots)")

if __name__ == "__main__":
    main()
