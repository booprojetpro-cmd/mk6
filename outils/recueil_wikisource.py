#!/usr/bin/env python3
"""Télécharge un recueil Wikisource (une sous-page par texte) vers seo/sources/textes/<recueil>/<slug>.txt + index.json.
Le titre en tête du texte est retiré ; strophes et vers conservés.
Usage : python3 outils/recueil_wikisource.py <id_ou_slug_recueil> "Page Wikisource du recueil" [préfixe de section à ignorer ...]"""
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wikisource as W
from commun import slugify, ROOT

def strip_title(txt, titre):
    blocks = txt.split("\n\n")
    k = lambda s: re.sub(r"[^a-z0-9]", "", slugify(s))
    while blocks and (k(blocks[0]) == k(titre) or (k(titre) and k(blocks[0]).startswith(k(titre)) and len(blocks[0]) < len(titre) + 25)):
        blocks.pop(0)
    return "\n\n".join(blocks).strip()

def main():
    rid, page = sys.argv[1], sys.argv[2]
    skip = [s.lower() for s in sys.argv[3:]]
    out = os.path.join(ROOT, "seo", "sources", "textes", rid); os.makedirs(out, exist_ok=True)
    t, h = W.parse(page)
    subs = W.subpages(t, h)
    idx, used = [], set()
    for s in subs:
        name = s.split("/", 1)[1]
        last = name.split("/")[-1]
        if any(last.lower().startswith(x) for x in skip): continue
        try: st, sh = W.parse(s)
        except Exception as e: print("échec", s, e); continue
        txt = strip_title(W.to_text(sh), last)
        if len(txt.split()) < 20: continue
        slug = slugify(last) or slugify(name)
        if slug in used: slug = slugify(name)
        used.add(slug)
        open(os.path.join(out, slug + ".txt"), "w", encoding="utf-8").write(txt + "\n")
        idx.append({"ordre": len(idx) + 1, "slug": slug, "titre": last, "section": "/".join(name.split("/")[:-1]),
                    "source": "https://fr.wikisource.org/wiki/" + st.replace(" ", "_")})
        time.sleep(0.35)
    json.dump(idx, open(os.path.join(out, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(idx), "textes ->", out)

if __name__ == "__main__":
    main()
