#!/usr/bin/env python3
"""Télécharge un recueil Wikisource (une sous-page par texte) vers seo/sources/textes/<recueil>/<slug>.txt + index.json.
Le titre en tête du texte est retiré ; strophes et vers conservés.
Usage : python3 outils/recueil_wikisource.py <id_ou_slug_recueil> "Page Wikisource du recueil" [préfixe de section à ignorer ...]"""
import json, os, re, sys, time, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wikisource as W
from commun import slugify, ROOT

def strip_title(txt, titre):
    if titre.startswith("«"):   # titre = premier vers (« J’aime le souvenir… ») : ce vers fait partie du poème, on ne le retire pas
        return txt.strip()
    blocks = txt.split("\n\n")
    k = lambda s: re.sub(r"[^a-z0-9]", "", slugify(s))
    while blocks and (k(blocks[0]) == k(titre) or (k(titre) and k(blocks[0]).startswith(k(titre)) and len(blocks[0]) < len(titre) + 25)):
        blocks.pop(0)
    return "\n\n".join(blocks).strip()

def _k(s):
    return re.sub(r"[^a-z0-9]", "", slugify(s))

def nettoyer(txt, titre, autres):
    """Retire les scories Wikisource : avertissements de clé de tri, titre en capitales collé à son numéro
    (« ILA CIGALE ET LA FOURMI », « LXXXVIPAYSAGE »), renvois vers d'autres textes insérés entre deux vers,
    lignes réduites à un point, « FIN DES FABLES »."""
    out, premier = [], True
    for l in txt.split("\n"):
        s = l.strip()
        if not s: out.append(""); continue
        kk = _k(s)
        if "clé de tri par défaut" in s or s in (".", "FIN DES FABLES", "FIN DES FABLES."): continue
        if premier and s.upper() == s and (kk == _k(titre) or ( kk.endswith(_k(titre)) and len(kk) - len(_k(titre)) <= 8)):
            premier = False; continue
        if len(kk) > 5 and kk in autres and kk != _k(titre): continue
        premier = False
        out.append(s)
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip()

def nettoyer_dossier(rid):
    d = os.path.join(ROOT, "seo", "sources", "textes", rid)
    idx = json.load(open(os.path.join(d, "index.json"), encoding="utf-8"))
    autres = {_k(x["titre"]) for x in idx}
    n = 0
    for x in idx:
        f = os.path.join(d, x["slug"] + ".txt")
        a = open(f, encoding="utf-8").read()
        b = nettoyer(a, x["titre"], autres) + "\n"
        if a != b: open(f, "w", encoding="utf-8").write(b); n += 1
    print(rid, n, "fichiers nettoyés")

FABLE = False
def main():
    if sys.argv[1] == "--nettoyer":
        for rid in sys.argv[2:]: nettoyer_dossier(rid)
        return
    global FABLE
    rid, page = sys.argv[1], sys.argv[2]
    FABLE = "Fables" in page
    skip = [s.lower() for s in sys.argv[3:]]
    out = os.path.join(ROOT, "seo", "sources", "textes", rid); os.makedirs(out, exist_ok=True)
    t, h = W.parse(page)
    subs = W.subpages(t, h)
    # section de chaque texte (LIVRE I, SPLEEN ET IDÉAL…) d'après l'ordre de la page sommaire
    sect, cur, num = {}, "", 0
    for m in re.finditer(r'>\s*((?:LIVRE [IVXL]+)|SPLEEN ET IDÉAL|TABLEAUX PARISIENS|LE VIN|FLEURS DU MAL|RÉVOLTE|LA MORT)\s*<|href="/wiki/([^"#]+)"', h):
        if m.group(1): cur, num = m.group(1), 0
        else:
            x = urllib.parse.unquote(m.group(2)).replace("_", " ")
            if x not in sect: num += 1; sect[x] = (cur, num)
    idx, used = [], set()
    for s in subs:
        name = s.split("/", 1)[1]
        last = name.split("/")[-1]
        if any(last.lower().startswith(x) for x in skip): continue
        try: st, sh = W.parse(s)
        except Exception as e: print("échec", s, e); continue
        sh = re.sub(r"<h[2-4][^>]*>.*?</h[2-4]>", "", sh, count=1, flags=re.S)   # titre (et numéro) du texte
        txt = strip_title(W.to_text(sh), last)
        if FABLE: txt = re.sub(r"\n\s*\n", "\n", txt)   # les fables n'ont pas de strophes : lignes vides = sauts de page
        if len(txt.split()) < 20: continue
        slug = slugify(last) or slugify(name)
        if slug in used: slug = slugify(name)
        used.add(slug)
        open(os.path.join(out, slug + ".txt"), "w", encoding="utf-8").write(txt + "\n")
        sec, n = sect.get(s, ("", 0))
        sec = sec.title().replace("Livre ", "Livre ").replace(" Et ", " et ").replace("Idéal", "Idéal") if sec else ""
        idx.append({"ordre": len(idx) + 1, "slug": slug, "titre": last, "section": sec, "numero": n,
                    "source": "https://fr.wikisource.org/wiki/" + st.replace(" ", "_")})
        time.sleep(0.35)
    json.dump(idx, open(os.path.join(out, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    nettoyer_dossier(rid)
    print(len(idx), "textes ->", out)

if __name__ == "__main__":
    main()
