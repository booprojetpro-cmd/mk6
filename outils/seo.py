#!/usr/bin/env python3
"""Génère les pages SEO statiques (livres/), sitemap.xml et robots.txt depuis app.html.
Usage : python3 outils/seo.py   (depuis n'importe où)"""
import json, re, unicodedata, os, glob, html
from collections import defaultdict
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://editionspromet.fr"
OUT = os.path.join(ROOT, "livres")
E = lambda s: html.escape(str(s), quote=True)

def slugify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def load():
    src = open(os.path.join(ROOT, "app.html"), encoding="utf-8").read()
    i = src.index("const BOOKS = ") + len("const BOOKS = ")
    books, _ = json.JSONDecoder().raw_decode(src[i:])
    m = re.search(r"const AUDIO_BOOKS\s*=\s*\{(.*?)\};", src, re.S)
    audio = {int(k) for k in re.findall(r"^\s*(\d+)\s*:", m.group(1), re.M)}
    def idset(name):
        m = re.search(r"const %s\s*=\s*new Set\(\[(.*?)\]\)" % name, src, re.S)
        return {int(x) for x in re.findall(r"\d+", m.group(1))} if m else set()
    return books, audio, idset("ENGLISH_BOOK_IDS"), idset("FREE_BOOK_IDS")

def trunc(s, n):
    s = re.sub(r"\s+", " ", s).strip()
    if len(s) <= n: return s
    cut = s[:n - 1].rsplit(" ", 1)[0].rstrip(" ,;:.—-")
    return cut + "…"

def make_title(t, a, audio):
    tail = "résumé, lire en ligne et livre audio" if audio else "résumé et lire en ligne"
    for c in (f"{t} — {a} : {tail} | Éditions Promet",
              f"{t} — {a} : résumé et lecture | Éditions Promet",
              f"{t} — {a} | Éditions Promet",
              f"{t} — {a} | Promet",
              f"{t} | Éditions Promet", f"{t} | Promet"):
        if len(c) <= 65: return c
    return trunc(t, 58) + " | Promet"

CSS_LINK = '<link rel="stylesheet" href="seo.css">'
FONT = '<link rel="preload" as="font" type="font/woff2" href="../assets/anton.woff2" crossorigin>'

def head(title, desc, canon, image=None, extra="", og_type="website"):
    img = ""
    if image:
        img = (f'<meta property="og:image" content="{E(image)}">'
               f'<meta name="twitter:image" content="{E(image)}">')
    return f'''<!doctype html>
<html lang="fr-FR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#050505">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="{canon}">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="PROMET">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{canon}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{E(title)}">
<meta name="twitter:description" content="{E(desc)}">
{img}
<link rel="icon" type="image/png" href="../icon.png">
{FONT}
{CSS_LINK}
{extra}
</head>
<body>
<header class="haut"><div class="cadre"><a class="logo" href="../index.html" aria-label="PROMET, accueil"><img src="../assets/promet.png" alt="PROMET" width="158" height="53"></a>
<nav aria-label="Navigation"><a href="index.html">Tous les livres</a><a href="livres-audio.html">Livres audio</a><a class="bt" href="../app.html">Ouvrir PROMET</a></nav></div></header>
<main class="cadre">
'''

FOOT = '''</main>
<footer class="pied"><div class="cadre">
<nav aria-label="Pied de page"><a href="../index.html">Accueil</a><a href="../catalogue.html">Catalogue</a><a href="index.html">Tous les livres</a><a href="livres-audio.html">Livres audio</a><a href="../defi-lecture-2027.html">Défi lecture 2027</a><a href="../tarif.html">Tarif</a><a href="../faq.html">FAQ</a><a href="../mentions-legales.html">Mentions légales</a><a href="../confidentialite.html">Confidentialité</a></nav>
<p>Promet France · © 2026 Promet.</p></div></footer>
</body>
</html>
'''

def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace("</", "<\\/") + "</script>"

def crumbs(items):
    return ld({"@context": "https://schema.org", "@type": "BreadcrumbList",
               "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": u}
                                   for i, (n, u) in enumerate(items)]})

def main():
    books, audio, english, free = load()
    for b in books:
        b["lang"] = "en" if b["id"] in english else "fr"
        b["audio"] = b["id"] in audio
        b["free"] = b["id"] in free
    used = set(); 
    for b in books:
        s = slugify(b["title"] + " " + b["author"]) or f"livre-{b['id']}"
        if s in used: s = f"{s}-{b['id']}"
        used.add(s); b["slug"] = s
    cats = defaultdict(list); auths = defaultdict(list)
    for b in books:
        cats[b["category"]].append(b); auths[b["author"]].append(b)
    cat_slug = {c: "categorie-" + slugify(c) for c in cats}
    auth_slug = {a: "auteur-" + slugify(a) for a in auths if len(auths[a]) >= 2}
    assert len(set(cat_slug.values())) == len(cat_slug) and len(set(auth_slug.values())) == len(auth_slug)

    for f in glob.glob(os.path.join(OUT, "*.html")): os.remove(f)
    def write(name, content):
        with open(os.path.join(OUT, name + ".html"), "w", encoding="utf-8") as fh: fh.write(content)

    key = lambda b: slugify(b["title"])
    def card(b):
        syn = trunc(b["synopsis"], 130)
        badge = ' <span class="etiq">Audio</span>' if b["audio"] else ""
        return (f'<li class="carte"><a href="{b["slug"]}.html"><img src="../couverture/{E(b["cover"])}" alt="Couverture de {E(b["title"])}" width="80" height="120" loading="lazy">'
                f'<span><strong>{E(b["title"])}</strong>{badge}<em>{E(b["author"])}</em><small>{E(syn)}</small></span></a></li>')

    # pages livres
    for b in books:
        t, a = b["title"], b["author"]; slug = b["slug"]
        url = f"{SITE}/livres/{slug}.html"
        img = f"{SITE}/couverture/{b['cover']}"
        desc = trunc(f"{t} de {a} : {b['synopsis']}", 155)
        title = make_title(t, a, b["audio"])
        en = b["lang"] == "en"
        book_ld = {"@context": "https://schema.org", "@type": "Book", "@id": url + "#livre", "name": t,
                   "author": {"@type": "Person", "name": a}, "inLanguage": b["lang"], "genre": b["category"],
                   "image": img, "description": trunc(b["synopsis"], 500),
                   "publisher": {"@type": "Organization", "name": "Éditions Promet", "url": SITE + "/"},
                   "url": url,
                   "offers": {"@type": "Offer", "priceCurrency": "EUR", "price": "0" if b["free"] else "2.99",
                              "availability": "https://schema.org/InStock",
                              "url": f"{SITE}/app.html#livre-{b['id']}"}}
        if b["audio"]:
            book_ld["workExample"] = {"@type": "Audiobook", "inLanguage": b["lang"], "name": f"{t} (livre audio)"}
        qa = [(f"Peut-on lire {t} en ligne ?",
               f"Oui. {t} de {a} est disponible à la lecture en ligne sur PROMET, directement dans votre navigateur, sur mobile comme sur ordinateur."
               + (" Cette édition est en anglais." if en else "")
               + (" C’est une des éditions gratuites de PROMET." if b["free"] else " L’accès FREE est gratuit ; le livre à l’unité s’achète 2,99 €.")),
              (f"Existe-t-il un livre audio de {t} ?",
               (f"Oui, {t} est disponible en livre audio sur PROMET : vous pouvez l’écouter directement depuis la fiche du livre." if b["audio"]
                else f"Pas encore de version audio de {t} sur PROMET. Le texte complet est en revanche disponible à la lecture en ligne, et le catalogue de livres audio s’agrandit régulièrement.")),
              (f"De quoi parle {t} ?", trunc(b["synopsis"], 400))]
        faq_ld = {"@context": "https://schema.org", "@type": "FAQPage",
                  "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": x}} for q, x in qa]}
        bc = crumbs([("Accueil", SITE + "/"), ("Tous les livres", SITE + "/livres/index.html"),
                     (b["category"], f"{SITE}/livres/{cat_slug[b['category']]}.html"), (t, url)])
        h = head(title, desc, url, img, ld(book_ld) + bc + ld(faq_ld), "book")
        same = [x for x in cats[b["category"]] if x["id"] != b["id"]]
        same.sort(key=lambda x: (not x["audio"], (x["id"] * 7919 + b["id"] * 104729) % 1009))
        same = same[:8]
        h += f'<nav class="fil" aria-label="Fil d’Ariane"><a href="../index.html">Accueil</a> › <a href="index.html">Tous les livres</a> › <a href="{cat_slug[b["category"]]}.html">{E(b["category"])}</a></nav>\n'
        h += '<article class="fiche">\n'
        h += f'<img class="couv" src="../couverture/{E(b["cover"])}" alt="Couverture de {E(t)} par {E(a)}" width="300" height="450">\n<div class="texte">\n'
        h += f'<h1>{E(t)}</h1>\n<p class="auteur">de '
        h += (f'<a href="{auth_slug[a]}.html">{E(a)}</a>' if a in auth_slug else E(a)) + '</p>\n'
        h += f'<p class="meta"><a class="etiq" href="{cat_slug[b["category"]]}.html">{E(b["category"])}</a>'
        if b["audio"]: h += ' <span class="etiq audio">🎧 Livre audio disponible</span>'
        if b["free"]: h += ' <span class="etiq">Édition gratuite</span>'
        if en: h += ' <span class="etiq">Édition en anglais</span>'
        h += '</p>\n'
        h += f'<h2>Résumé : {E(t)}</h2>\n<p class="synopsis">{E(b["synopsis"])}</p>\n'
        if en: h += f'<p class="note">Cette édition de {E(t)} est en anglais ; le résumé ci-dessus est en français.</p>\n'
        h += (f'<p class="cta"><a class="bt gros" href="../app.html#livre-{b["id"]}">Lire ce livre sur Promet</a></p>\n'
              '<p class="offre">Accès FREE gratuit · livre à l’unité dès 2,99 € · sans abonnement</p>\n')
        h += '</div></article>\n<section class="faq"><h2>Questions fréquentes</h2>\n'
        for q, x in qa: h += f'<details><summary>{E(q)}</summary><p>{E(x)}</p></details>\n'
        h += '</section>\n'
        h += f'<section><h2>Dans la même catégorie : {E(b["category"])}</h2><ul class="liste">\n' + "\n".join(card(x) for x in same) + '\n</ul>\n'
        h += f'<p class="liens"><a href="{cat_slug[b["category"]]}.html">Tous les livres « {E(b["category"])} »</a>'
        if a in auth_slug: h += f' · <a href="{auth_slug[a]}.html">Tous les livres de {E(a)}</a>'
        h += '</p></section>\n'
        write(slug, h + FOOT)

    def listing(name, title, h1, intro, items, crumb_extra, desc=None, audio_flag=False):
        url = f"{SITE}/livres/{name}.html"
        desc = desc or trunc(intro, 155)
        bc = crumbs([("Accueil", SITE + "/"), ("Tous les livres", SITE + "/livres/index.html")] + ([(h1, url)] if name != "index" else []))
        il = ld({"@context": "https://schema.org", "@type": "CollectionPage", "name": h1, "url": url, "inLanguage": "fr-FR"})
        h = head(title, desc, url, None, bc + il)
        h += f'<h1 class="titre-liste">{E(h1)}</h1>\n<p class="chapo">{intro}</p>\n{crumb_extra}<ul class="liste">\n'
        h += "\n".join(card(x) for x in sorted(items, key=key)) + "\n</ul>\n"
        write(name, h + FOOT)

    cat_nav = '<p class="liens cats">' + " ".join(f'<a href="{cat_slug[c]}.html">{E(c)} ({len(cats[c])})</a>' for c in sorted(cats, key=slugify)) + '</p>\n'
    listing("index", f"Tous les livres à lire en ligne : {len(books)} titres | Éditions Promet",
            "Tous les livres", f"{len(books)} grands livres à lire en ligne sur PROMET, par catégorie ou par ordre alphabétique. {len(audio)} sont aussi disponibles en livre audio.",
            books, cat_nav)
    for c, lst in cats.items():
        listing(cat_slug[c], f"Livres {c} : lire en ligne ({len(lst)} titres) | Éditions Promet",
                f"Livres : {c}", f"Les {len(lst)} livres de la catégorie {E(c)} à lire en ligne sur PROMET : résumés, couvertures et lecture directe. <a href=\"index.html\">Toutes les catégories</a>.", lst, "")
    for a, s in auth_slug.items():
        lst = auths[a]
        listing(s, trunc(f"{a} : livres à lire en ligne ({len(lst)} titres) | Promet", 65),
                f"{a} : ses livres", f"Les {len(lst)} livres de {E(a)} disponibles sur PROMET : résumés et lecture en ligne.", lst, "")
    al = [b for b in books if b["audio"]]
    listing("livres-audio", f"Livres audio gratuits en français : {len(al)} titres | Éditions Promet",
            "Livres audio", f"{len(al)} livres à écouter sur PROMET, avec le texte à lire en parallèle. Choisissez un titre et lancez l’écoute.", al, "")

    # sitemap
    today = date.today().isoformat()
    urls = [("/", "1.0"), ("/catalogue.html", "0.8"), ("/app.html", "0.8"), ("/livres/index.html", "0.8"), ("/livres/livres-audio.html", "0.8"), ("/defi-lecture-2027.html", "0.9")]
    for p in ("tarif", "faq", "mode-de-lecture", "obtenir-gratuitement", "seulement-chez-nous", "relations", "presse", "telechargement",
              "devenir-auteur", "devenir-partenaire", "affiliation", "mentions-legales", "conditions-utilisation", "confidentialite", "nous-contacter"):
        if os.path.exists(os.path.join(ROOT, p + ".html")): urls.append((f"/{p}.html", "0.4"))
    urls += [(f"/livres/{n}.html", "0.6") for n in sorted(cat_slug.values())]
    urls += [(f"/livres/{n}.html", "0.5") for n in sorted(auth_slug.values())]
    urls += [(f"/livres/{b['slug']}.html", "0.7") for b in books]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, p in urls:
        sm.append(f"  <url><loc>{SITE}{u}</loc><lastmod>{today}</lastmod><priority>{p}</priority></url>")
    sm.append("</urlset>")
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(sm) + "\n")
    open(os.path.join(ROOT, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nDisallow: /ebook/\nDisallow: /admin/\n\nSitemap: {SITE}/sitemap.xml\n")
    print(f"{len(books)} livres, {len(cats)} catégories, {len(auth_slug)} auteurs, {len(al)} audio, {len(urls)} URLs sitemap")

main()
