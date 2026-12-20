#!/usr/bin/env python3
"""Étape 2 de la chaîne SEO : nettoie le texte extrait et le découpe en chapitres.
Entrée  : ../seo-cache/textes/<id>.txt (pages séparées par \\f, voir extraire_textes.py)
Sortie  : ../seo-cache/oeuvres/<id>.json  {id, titre, auteur, promet, table, chapitres:[{titre, page, texte}], texte}
Le découpage suit la TABLE des PDF Promet (titre + numéro de page imprimé) ; sinon une seule section.
Usage : python3 outils/texte.py [id ...]"""
import json, os, re, sys, unicodedata
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(os.path.dirname(ROOT), "seo-cache")
SRC, OUT = os.path.join(CACHE, "textes"), os.path.join(CACHE, "oeuvres")

def books():
    src = open(os.path.join(ROOT, "app.html"), encoding="utf-8").read()
    i = src.index("const BOOKS = ") + len("const BOOKS = ")
    return json.JSONDecoder().raw_decode(src[i:])[0]

def norm_line(l):
    return l.replace("\u202f", " ").replace("\xa0", " ").rstrip("\n")

def parse_table(page):
    """TABLE\\nTitre (sur 1 à 3 lignes)\\nN\\n… -> [(titre, N)]"""
    lines = [norm_line(l).strip() for l in page.split("\n")][1:]
    out, buf = [], []
    for l in lines:
        if re.fullmatch(r"\d{1,4}", l):
            if buf: out.append((" ".join(buf).strip(), int(l)))
            buf = []
        elif l:
            buf.append(l)
    return out

def clean(raw):
    pages = raw.split("\f")
    # en-tête courant des PDF Promet : 1re ligne = titre court, 2e ligne = numéro de page imprimé
    heads = Counter()
    for p in pages:
        ls = p.split("\n")
        if len(ls) > 2 and re.fullmatch(r"\d{1,4}", ls[1].strip()): heads[ls[0].strip()] += 1
    head = heads.most_common(1)[0][0] if heads and heads.most_common(1)[0][1] > len(pages) * 0.4 else None
    table, body = [], []  # body : [(page imprimée, texte)]
    in_table = False
    for p in pages:
        ls = p.split("\n")
        if ls and ls[0].strip() == "TABLE":
            table += parse_table(p); in_table = True; continue
        if head and len(ls) > 2 and ls[0].strip() == head and re.fullmatch(r"\d{1,4}", ls[1].strip()):
            body.append((int(ls[1]), "\n".join(ls[2:]))); continue
        if head and not body:  # couverture, mentions, suite de table
            if in_table and table: table += parse_table("TABLE\n" + p)
            continue
        body.append((None, p))
    return head, table, body

def join_lines(t):
    t = norm_line(t)
    t = re.sub(r"(\w)\u2010\s*\n\s*(\w)", r"\1\2", t)        # césure de mise en page « voi‐ tures »
    t = re.sub(r"[ \t]+\n", " ", t)                            # justification : ligne finissant par une espace = même ligne
    t = re.sub(r"[ \t]{2,}", " ", t)
    return t

def to_paragraphs(t):
    """Lignes -> paragraphes : fin de paragraphe si la ligne est courte et finit par une ponctuation forte."""
    ls = [l.strip() for l in t.split("\n")]
    width = sorted(len(l) for l in ls if l)[int(len([l for l in ls if l]) * 0.9)] if any(ls) else 60
    paras, cur = [], []
    for l in ls:
        if not l:
            if cur: paras.append(" ".join(cur)); cur = []
            continue
        cur.append(l)
        if len(l) < width * 0.8 and re.search(r"[.!?»…:]\)?$", l):
            paras.append(" ".join(cur)); cur = []
    if cur: paras.append(" ".join(cur))
    return [re.sub(r"\s+", " ", p) for p in paras if p.strip()]


def key(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().upper()
    return re.sub(r"[^A-Z0-9]", "", s)

def split_on_headings(table, body):
    """Coupe le texte exactement sur la ligne de titre de chaque entrée de la TABLE,
    cherchée à partir de sa page imprimée ; à défaut, coupe au début de la page."""
    lines, page_start = [], {}
    for pg, t in body:
        if pg is not None and pg not in page_start: page_start[pg] = len(lines)
        lines += t.split("\n")
    keys = [key(l) for l in lines]
    cuts, pos = [], 0
    for titre, pg in table:
        start = max(pos, page_start.get(pg, pos))
        k = key(titre)
        found = None
        for j in range(start, min(len(lines), start + 400)):
            if not keys[j]: continue
            # le titre peut tenir sur plusieurs lignes : on concatène jusqu'à 4 lignes
            acc = ""
            for m in range(j, min(len(lines), j + 4)):
                acc += keys[m]
                if acc == k or (len(acc) >= 12 and k.startswith(acc) and m == j + 3) or (len(k) > 30 and acc.startswith(k[:30])):
                    found = j; break
                if not k.startswith(acc): break
            if found is not None: break
        if found is None: found = start
        cuts.append((titre, pg, found)); pos = found + 1
    out = []
    if cuts and cuts[0][2] > 0:
        out.append({"titre": "(début)", "page": None, "texte": join_lines("\n".join(lines[:cuts[0][2]]))})
    for i, (titre, pg, a) in enumerate(cuts):
        b = cuts[i + 1][2] if i + 1 < len(cuts) else len(lines)
        out.append({"titre": titre, "page": pg, "texte": join_lines("\n".join(lines[a:b]))})
    return out

def process(b):
    f = os.path.join(SRC, f"{b['id']}.txt")
    if not os.path.exists(f): return None
    raw = open(f, encoding="utf-8").read()
    head, table, body = clean(raw)
    promet = "Éditions PROMET" in raw[:3000]
    chapitres = []
    if table and any(pg for pg, _ in body):
        chapitres = split_on_headings(table, body)
    else:
        chapitres = [{"titre": "(texte)", "page": None, "texte": join_lines("\n".join(t for _, t in body))}]
    texte = "\n".join(c["texte"] for c in chapitres)
    d = {"id": b["id"], "titre": b["title"], "auteur": b["author"], "promet": promet, "entete": head,
         "table": table, "chapitres": chapitres, "texte": texte}
    os.makedirs(OUT, exist_ok=True)
    json.dump(d, open(os.path.join(OUT, f"{b['id']}.json"), "w", encoding="utf-8"), ensure_ascii=False)
    return d

if __name__ == "__main__":
    ids = {int(x) for x in sys.argv[1:]}
    n = 0
    for b in books():
        if ids and b["id"] not in ids: continue
        if process(b): n += 1
    print(n, "œuvres traitées ->", OUT)
