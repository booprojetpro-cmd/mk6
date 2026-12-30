#!/usr/bin/env python3
"""Contrôle des pages générées (livres/, oeuvres/, listes/, etudes/, pages de confiance) avant publication :
liens internes, JSON-LD valide, <title> (10-70 car.), meta description (50-170 car.), un seul <h1>, canonical,
titres et descriptions en double, pages orphelines (aucun lien entrant depuis une autre page du site), sitemaps.
Usage : python3 outils/verifier_seo.py   (code de sortie 1 en cas d'erreur bloquante)"""
import os, re, json, glob, sys, html
from collections import defaultdict
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://editionspromet.fr"
pages = sorted(set(glob.glob(R + "/livres/**/*.html", recursive=True) + glob.glob(R + "/oeuvres/**/*.html", recursive=True)
                   + glob.glob(R + "/methode/**/*.html", recursive=True) + glob.glob(R + "/citations/*.html") + glob.glob(R + "/listes/*.html") + glob.glob(R + "/etudes/*.html")
                   + [R + "/" + p for p in ("a-propos.html", "charte-editoriale.html", "bac-francais-2027.html", "bac-francais-2028.html", "ressources-enseignants.html", "fiches-de-lecture.html", "explications-lineaires.html", "quiz-litterature.html") if os.path.exists(R + "/" + p)]))
bad, warn = 0, 0
titles, descs, inbound = defaultdict(list), defaultdict(list), defaultdict(int)
noindex = set()   # pages volontairement hors de l'index : ni doublon à signaler, ni présence attendue dans un sitemap
def err(*a):
    global bad; bad += 1; print("ERREUR", *a)
def avert(*a):
    global warn; warn += 1
    if warn <= 40: print("avert.", *a)
for f in pages:
    s = open(f, encoding="utf-8").read()
    rel = os.path.relpath(f, R)
    for h in re.findall(r'(?:href|src)="([^"#?]+)', s):
        if h.startswith(("http", "mailto:", "data:")):
            if h.startswith(SITE + "/") and "app.html" not in h:
                tgt = os.path.join(R, h[len(SITE) + 1:])
                if h.endswith(".html") and not os.path.exists(tgt): err("LIEN ABSOLU CASSÉ", rel, h)
            continue
        tgt = os.path.normpath(os.path.join(os.path.dirname(f), h))
        if not os.path.exists(tgt): err("LIEN CASSÉ", rel, h)
        elif tgt.endswith(".html") and tgt != f: inbound[os.path.relpath(tgt, R)] += 1
    for j in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try: json.loads(j)
        except Exception as e: err("JSON-LD", rel, e)
    m = re.search(r"<title>(.*?)</title>", s)
    t = html.unescape(m.group(1)) if m else ""
    if not 10 <= len(t) <= 70: avert("TITRE longueur", len(t), rel)
    hors = '<meta name="robots" content="noindex' in s
    if hors: noindex.add(rel)
    else: titles[t].append(rel)
    m = re.search(r'<meta name="description" content="([^"]*)"', s)
    d = html.unescape(m.group(1)) if m else ""
    if not 50 <= len(d) <= 170: avert("DESCRIPTION longueur", len(d), rel)
    if not hors: descs[d].append(rel)
    if s.count("<h1") != 1: err("H1", s.count("<h1"), rel)
    if f'<link rel="canonical" href="{SITE}/{rel}">' not in s: err("CANONICAL", rel)
    if "%%MAJ" in s: err("DATE NON REMPLACÉE", rel)
for t, l in titles.items():
    if len(l) > 1: avert("TITRE EN DOUBLE", t, l[:3])
for d, l in descs.items():
    if len(l) > 1 and d: avert("DESCRIPTION EN DOUBLE", d[:60], l[:3])
# orphelines : pas de lien entrant (hors listes/index, qui sont liées depuis le pied de page des pages)
for f in pages:
    rel = os.path.relpath(f, R)
    if inbound[rel] == 0 and rel not in ("livres/index.html",): err("ORPHELINE", rel)
# sitemaps
sm = open(R + "/sitemap.xml", encoding="utf-8").read()
locs = []
for x in re.findall(r"<loc>([^<]+)</loc>", sm):
    locs += re.findall(r"<loc>([^<]+)</loc>", open(R + "/" + x[len(SITE) + 1:], encoding="utf-8").read())
missing = [os.path.relpath(f, R) for f in pages if f"{SITE}/{os.path.relpath(f, R)}" not in locs and os.path.relpath(f, R) not in noindex]
for x in sorted(noindex):
    if f"{SITE}/{x}" in locs: err("PAGE NOINDEX DANS UN SITEMAP", x)
for m in missing: err("ABSENTE DU SITEMAP", m)
for u in locs:
    p = u[len(SITE) + 1:] or "index.html"
    if not os.path.exists(os.path.join(R, p)): err("SITEMAP → 404", u)
print(f"{len(pages)} pages, {len(locs)} URL dans les sitemaps, {bad} erreurs, {warn} avertissements")
sys.exit(1 if bad else 0)
