#!/usr/bin/env python3
"""Génère tout le site SEO statique depuis app.html, seo/donnees.json et seo/contenu/.
  livres/<slug>.html              hub de chaque œuvre (URL historiques conservées)
  livres/<slug>/<type>.html       sous-pages rédigées (si seo/contenu/oeuvres/<id>.json existe et a passé les contrôles)
  livres/<slug-recueil>/<texte>.html  poèmes, fables, contes (seo/contenu/textes/<id>/*.json)
  livres/categorie-*, auteur-*, index, livres-audio   listes
  listes/, etudes/, bac-francais-2027.html, a-propos.html, charte-editoriale.html
  sitemap.xml (index) + sitemaps/*.xml, robots.txt, llms.txt
Usage : python3 outils/seo.py"""
import json, os, re, glob, sys
from collections import defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
import pages_contenu as PC
import pages_site as PS
import pages_methode as PM

OUT = os.path.join(ROOT, "livres")
STOP_NOMS = {"Dieu", "Roi", "Monsieur", "Madame", "Mademoiselle", "Mon", "Ma", "Ciel", "Mort", "Ange", "Chœur", "Seigneur",
             "Sire", "Messieurs", "Mesdames", "Votre", "Notre", "Son", "Sa", "Ses", "Oui", "Non", "Ah", "Oh", "Eh", "Hélas",
             "Christ", "Jésus", "Amour", "Nature", "Monseigneur", "Altesse", "Majesté", "Excellence", "Saint", "Sainte",
             "The", "And", "Mr", "Mrs", "God", "Lord", "Sir", "Chapitre", "Chapter", "Livre", "Acte", "Scène", "Fin", "Note"}

def load_data():
    f = os.path.join(ROOT, "seo", "donnees.json")
    d = json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}
    return {int(k): v for k, v in d.items()}

def niveau_a():
    """Identifiants des œuvres les plus demandées (seo/mots-cles.csv, niveau A)."""
    import csv
    f = os.path.join(ROOT, "seo", "mots-cles.csv")
    return {int(x["id"]) for x in csv.DictReader(open(f, encoding="utf-8")) if x["niveau"] == "A"} if os.path.exists(f) else set()

def noms(d):
    return [n for n, c in d.get("noms", []) if n not in STOP_NOMS][:6]

def rares(d):
    return [w for w in d.get("vocabulaire_rare", []) if len(w) >= 6 and not re.search(r"(oit|oient|ois|oyent|oyoit)$", w)][:6]

def card(page, b, data):
    d = data.get(b["id"], {})
    extra = []
    if d: extra.append(f'{d["pages"]} p. · {duree(d["lecture_min"])} de lecture')
    badge = ' <span class="etiq">Audio</span>' if b["audio"] else ""
    return (f'<li class="carte"><a href="{page.rel("livres/" + b["slug"] + ".html")}"><img src="{page.rel(thumb(b))}" alt="" width="80" height="120" loading="lazy" decoding="async">'
            f'<span><strong>{E(b["title"])}</strong>{badge}<em>{E(b["author"])}</em><small>{E(" · ".join(extra) or trunc(b["synopsis"], 110))}</small></span></a></li>')

def thumb(b):
    """Vignette WebP (outils/vignettes.py) si présente, sinon la couverture d'origine."""
    w = os.path.splitext(b["cover"])[0] + ".webp"
    return f"livres/img/{w}" if os.path.exists(os.path.join(OUT, "img", w)) else f"couverture/{b['cover']}"

FICTION = {"Roman", "Classiques", "Drame", "Aventure", "Historique", "Comédie", "Fantastique", "Policier", "Romance", "Ados",
           "Contes", "Science-fiction", "Thriller", "Jeunesse", "Contemporain", "Famille", "Humour", "Erotique", "Fantasy",
           "Horreur", "Dystopie", "Anticipation"}

def facts(b, d, pct, contenu):
    rows = [("Auteur", E(b["author"])), ("Catégorie", E(b["category"]))]
    if contenu.get("date"): rows.append(("Date", E(contenu["date"])))
    if contenu.get("genre"): rows.append(("Genre", E(contenu["genre"])))
    rows.append(("Langue de l’édition", "anglais" if b["lang"] == "en" else "français"))
    if d:
        rows += [("Longueur", f'{nb(d["mots"])} mots' + f' (≈ {d["pages"]} pages de 250 mots)'),
                 ("Temps de lecture", f'{duree(d["lecture_min"])} à 230 mots/min')]
        if b["audio"]: rows.append(("Livre audio", (f'{duree(d["ecoute_min"])}' if d.get("ecoute_reelle") else "disponible") + " sur PROMET"))
        else: rows.append(("Temps d’écoute estimé", f'{duree(d["ecoute_min"])} (lecture à voix haute, 150 mots/min)'))
        if d["chapitres"] > 1: rows.append(("Sections dans notre édition", str(d["chapitres"])))
        if d["indice"] == "Kandel-Moles" and pct is not None:
            rows.append(("Lisibilité", f'{d["lisibilite"]}/100 (Kandel-Moles, {d["niveau"]}) — plus facile à lire que {pct} % des œuvres françaises du catalogue'))
        rows.append(("Phrases", f'{nb(d["mots_par_phrase"])} mots par phrase en moyenne'))
        n = noms(d) if b["category"] in FICTION else []
        if n: rows.append(("Personnages et lieux les plus cités", E(", ".join(n))))
    body = "".join(f"<tr><th scope=\"row\">{k}</th><td>{v}</td></tr>" for k, v in rows)
    return f'<table class="faits"><caption>{E(b["title"])} en chiffres (édition Promet)</caption>{body}</table>\n'

def reponse_directe(b, d, contenu):
    if contenu.get("reponse_directe"): return contenu["reponse_directe"]
    t, a = b["title"], b["author"]
    if not d: return f"{t} est une œuvre de {a}, à lire en ligne sur PROMET."
    s = f"{t}, {de(a)}, compte {nb(d['mots'])} mots dans l’édition Promet, soit environ {d['pages']} pages"
    s += f" et {duree(d['lecture_min'])} de lecture"
    if b["audio"] and d.get("ecoute_reelle"): s += f" ou {duree(d['ecoute_min'])} d’écoute en livre audio"
    s += "."
    if d["lecture_min"] <= 120: s += " Il se lit en une soirée."
    elif d["lecture_min"] >= 900: s += " C’est une lecture au long cours."
    return s

def best_title(t, a, subs):
    if subs: cands = [f"{t} ({a}) : résumé, personnages, analyse", f"{t} : résumé, personnages, analyse", f"{t} : résumé et analyse"]
    else: cands = [f"{t} {de(a)} : résumé, nombre de pages, lire en ligne", f"{t} ({a}) : résumé, nombre de pages, lire en ligne", f"{t} ({a}) : résumé et lecture en ligne",
                   f"{t} {de(a)} : résumé et lecture", f"{t} : résumé et lecture en ligne", f"{t} ({a}) : résumé", f"{t} : résumé"]
    for c in cands:
        if len(c) <= 64: return c
    return trunc(t, 62)

def faq_hub(b, d, subs):
    t, a = b["title"], b["author"]
    qa = []
    if d:
        qa.append((f"Combien de pages fait {t} ?",
                   f"L’édition Promet de {t} compte {nb(d['mots'])} mots, l’équivalent d’environ {d['pages']} pages de livre (250 mots par page). "
                   + "Le nombre de pages d’une édition papier varie selon le format et la police."))
        qa.append((f"Combien de temps faut-il pour lire {t} ?",
                   f"Environ {duree(d['lecture_min'])} à une vitesse moyenne de 230 mots par minute"
                   + (f", soit {round(d['lecture_min'] / 30)} séances de 30 minutes." if d["lecture_min"] > 60 else ".")))
        if d["chapitres"] > 1:
            qa.append((f"Combien de chapitres compte {t} ?", f"Notre édition de {t} est découpée en {d['chapitres']} sections (chapitres, parties, actes ou textes selon l’œuvre)."))
    qa.append((f"Où lire {t} en ligne ?",
               f"Sur PROMET, dans le navigateur, sur mobile comme sur ordinateur. "
               + ("Ce livre fait partie des éditions gratuites." if b["free"] else "Le compte FREE est gratuit et donne un livre à garder chaque mois ; le livre s’achète aussi à l’unité pour 2,99 €.")))
    qa.append((f"Existe-t-il un livre audio de {t} ?",
               f"Oui : {t} est disponible en livre audio" + (" en français" if b["audio_lang"] != b["lang"] else "") + " sur PROMET" + (", avec le texte à suivre en parallèle." if d and b["audio_lang"] == b["lang"] else ".") if b["audio"]
               else f"Pas encore sur PROMET. Le texte intégral se lit en ligne, et le catalogue audio s’agrandit chaque semaine."))
    return qa

def hub(b, data, pct, cats, auths, cat_slug, auth_slug, contenus, textes, reg):
    t, a, slug = b["title"], b["author"], b["slug"]
    p = Page(f"livres/{slug}.html")
    d = data.get(b["id"], {})
    c = contenus.get(b["id"], {})
    subs = PC.subpages(b, c) if c else PC.LEGERES.get(b["id"], [])
    img = f"{SITE}/couverture/{b['cover']}"
    title = best_title(t, a, subs if c else [])
    desc = trunc(reponse_directe(b, d, c) + " " + b["synopsis"], 155)
    book = {"@context": "https://schema.org", "@type": "Book", "@id": p.url + "#livre", "name": t, "url": p.url,
            "author": {"@type": "Person", "name": a}, "inLanguage": b["lang"], "genre": b["category"], "image": img,
            "description": trunc(b["synopsis"], 500), "publisher": {"@id": ORG_ID}, "isAccessibleForFree": b["free"],
            "offers": {"@type": "Offer", "priceCurrency": "EUR", "price": "0" if b["free"] else "2.99",
                       "availability": "https://schema.org/InStock", "url": app_link(b["id"], slug)}}
    if d:
        book["numberOfPages"] = d["pages"]; book["timeRequired"] = iso_duree(d["lecture_min"])
    if b["audio"]:
        ab = {"@type": "Audiobook", "name": f"{t} (livre audio)", "inLanguage": b["audio_lang"], "contentUrl": b["audio_url"],
              "readBy": {"@type": "Person", "name": "Voix de synthèse Éditions Promet"}, "publisher": {"@id": ORG_ID}}
        if d.get("ecoute_reelle"): ab["duration"] = iso_duree(d["ecoute_min"])
        book["workExample"] = ab
    qa = faq_hub(b, d, subs)
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": x}} for q, x in qa]}
    cr = [("Accueil", SITE + "/"), ("Tous les livres", SITE + "/livres/index.html"),
          (b["category"], f"{SITE}/livres/{cat_slug[b['category']]}.html"), (t, p.url)]
    h = p.head(title, desc, img, [org_ld(), book, crumbs_ld(cr), faq], "book")
    h += crumbs_html(cr, p.rel)
    cta = app_link(b["id"], slug, "audio" if b["audio"] else "livre")
    cta_label = f"Écouter {trunc(t, 28)} dans PROMET" if b["audio"] else f"Lire {trunc(t, 30)} dans PROMET"
    h += '<article class="fiche">\n'
    h += f'<img class="couv" src="{p.rel(thumb(b))}" alt="Couverture de {E(t)}, {E(a)}" width="300" height="450" fetchpriority="high">\n<div class="texte">\n'
    h += f'<h1>{E(t)}</h1>\n<p class="auteur">de ' + (f'<a href="{auth_slug[a]}.html">{E(a)}</a>' if a in auth_slug else E(a)) + '</p>\n'
    h += f'<p class="reponse">{E(reponse_directe(b, d, c))}</p>\n'
    h += f'<p class="meta"><a class="etiq" href="{cat_slug[b["category"]]}.html">{E(b["category"])}</a>'
    if b["audio"]: h += ' <span class="etiq audio">Livre audio</span>'
    if b["free"]: h += ' <span class="etiq">Édition gratuite</span>'
    if b["lang"] == "en": h += ' <span class="etiq">Édition en anglais</span>'
    h += '</p>\n'
    h += f'<p class="cta"><a class="bt gros" href="{E(cta)}">{E(cta_label)}</a></p>\n<p class="offre">Compte FREE gratuit · livre à l’unité 2,99 € · pass sans abonnement</p>\n'
    h += '</div></article>\n'
    if subs:
        h += '<nav class="sous" aria-label="Fiches sur ' + E(t) + '"><h2>Fiches sur ' + E(t) + '</h2><ul>' + "".join(
            f'<li><a href="{slug}/{s}.html">{E(lab)}</a></li>' for s, lab, _ in subs) + '</ul></nav>\n'
    if b["id"] in textes:
        h += PC.textes_index_html(p, b, textes[b["id"]])
    h += f'<section><h2>De quoi parle {E(t)} ?</h2>\n<p class="synopsis">{E(b["synopsis"])}</p>\n'
    if b["lang"] == "en": h += f'<p class="note">Cette édition est en anglais ; le résumé est en français.</p>\n'
    h += '</section>\n'
    h += facts(b, d, pct.get(b["id"]), c)
    ch = [x for x in PC.table_chapitres(b["id"]) if not slugify(t).startswith(slugify(x))]
    if ch and 1 < len(ch) <= 80 and b["id"] not in textes:
        h += f'<section><h2>Sommaire de {E(t)}</h2><ol class="sommaire">' + "".join(f"<li>{E(x)}</li>" for x in ch) + '</ol></section>\n'
    inc = PC.incipit(b["id"])
    if inc:
        h += f'<section><h2>Comment commence {E(t)} ?</h2><blockquote class="incipit"><p>{E(inc)}</p></blockquote>'
        h += f'<p class="note">Premières lignes du texte, tirées de l’édition Promet. La suite se lit <a href="{E(app_link(b["id"], slug, "lecture"))}">dans PROMET</a>.</p></section>\n'
    h += '<section class="faq"><h2>Questions fréquentes</h2>\n' + "".join(
        f'<details><summary>{E(q)}</summary><p>{E(x)}</p></details>\n' for q, x in qa) + '</section>\n'
    same_a = [x for x in auths[a] if x["id"] != b["id"]][:6]
    if same_a:
        h += f'<section><h2>Autres livres de {E(a)}</h2><ul class="liste">' + "\n".join(card(p, x, data) for x in same_a) + '</ul></section>\n'
    same = [x for x in cats[b["category"]] if x["id"] != b["id"] and x["author"] != a]
    same.sort(key=lambda x: (not x["audio"], (x["id"] * 7919 + b["id"] * 104729) % 1009))
    h += f'<section><h2>À lire aussi : {E(b["category"])}</h2><ul class="liste">' + "\n".join(card(p, x, data) for x in same[:6]) + '</ul>\n'
    h += f'<p class="liens"><a href="{cat_slug[b["category"]]}.html">Tous les livres « {E(b["category"])} »</a>'
    if a in auth_slug: h += f' · <a href="{auth_slug[a]}.html">Tous les livres de {E(a)}</a>'
    h += '</p></section>\n'
    h += f'<p class="maj">Fiche rédigée par la Rédaction Éditions Promet · mise à jour le <time datetime="%%MAJISO%%">%%MAJ%%</time> · <a href="../charte-editoriale.html">notre méthode</a></p>\n'
    write_page(p.path, h + p.foot((cta_label, cta)), reg)
    for s, lab, fn in subs:
        fn(b, c, d, reg)

def listing(path, title, h1, intro, items, data, reg, extra="", desc=None, crumb=None):
    p = Page(path)
    cr = crumb or [("Accueil", SITE + "/"), ("Tous les livres", SITE + "/livres/index.html"), (h1, p.url)]
    if path == "livres/index.html": cr = [("Accueil", SITE + "/"), ("Tous les livres", p.url)]
    il = {"@context": "https://schema.org", "@type": "CollectionPage", "name": h1, "url": p.url, "inLanguage": "fr-FR",
          "isPartOf": {"@type": "WebSite", "name": "Éditions Promet", "url": SITE + "/"},
          "mainEntity": {"@type": "ItemList", "numberOfItems": len(items), "itemListElement": [
              {"@type": "ListItem", "position": k + 1, "url": f"{SITE}/livres/{x['slug']}.html", "name": x["title"]} for k, x in enumerate(items[:100])]}}
    h = p.head(title, desc or trunc(re.sub(r"<[^>]+>", "", intro), 155), None, [org_ld(), crumbs_ld(cr), il])
    h += crumbs_html(cr, p.rel)
    h += f'<h1 class="titre-liste">{E(h1)}</h1>\n<p class="chapo">{intro}</p>\n{extra}<ul class="liste">\n'
    h += "\n".join(card(p, x, data) for x in items) + "\n</ul>\n"
    write_page(p.path, h + p.foot(), reg)

def main():
    books = load_app()
    data = load_data()
    fr = sorted((data[b["id"]]["lisibilite"], b["id"]) for b in books if b["id"] in data and data[b["id"]]["indice"] == "Kandel-Moles")
    pct = {i: round(100 * k / max(1, len(fr) - 1)) for k, (_, i) in enumerate(fr)}
    contenus = PC.load_contenus(books)
    textes = PC.load_textes(books)
    cats, auths = defaultdict(list), defaultdict(list)
    for b in books: cats[b["category"]].append(b); auths[b["author"]].append(b)
    cat_slug = {c: "categorie-" + slugify(c) for c in cats}
    auth_slug = {a: "auteur-" + slugify(a) for a in auths if len(auths[a]) >= 2}
    reg = []
    PC.AUDIOS[:] = [b for b in books if b["audio"]]
    demandees = niveau_a()
    for b in books:
        if b["id"] not in contenus:
            l = PC.subpages_legeres(b, b["id"] in demandees and b["lang"] == "fr" and data.get(b["id"], {}).get("mots", 0) > 3000)
            if l: PC.LEGERES[b["id"]] = l
    memoriser_pages([f for d_ in ("livres", "oeuvres", "listes", "etudes", "methode", "citations") for f in glob.glob(os.path.join(ROOT, d_, "**", "*.html"), recursive=True)]
                    + [f for f in glob.glob(os.path.join(ROOT, "*.html")) if "%%" not in f and os.path.relpath(f, ROOT) in LASTMOD])
    # on repart de zéro dans livres/ (pages générées uniquement ; seo.css et img/ restent)
    for f in glob.glob(os.path.join(OUT, "*.html")) + glob.glob(os.path.join(OUT, "*", "*.html")):
        if "/img/" not in f: os.remove(f)
    for b in books:
        hub(b, data, pct, cats, auths, cat_slug, auth_slug, contenus, textes, reg)
    key = lambda b: slugify(b["title"])
    cat_nav = '<p class="liens cats">' + " ".join(f'<a href="{cat_slug[c]}.html">{E(c)} ({len(cats[c])})</a>' for c in sorted(cats, key=slugify)) + '</p>\n'
    al = [b for b in books if b["audio"]]
    listing("livres/index.html", f"{len(books)} livres classiques à lire en ligne | Éditions Promet", "Tous les livres",
            f"{len(books)} classiques du domaine public à lire en ligne sur PROMET, avec pour chacun le nombre de mots, le temps de lecture et la lisibilité. {len(al)} existent aussi en livre audio.",
            sorted(books, key=key), data, reg, cat_nav)
    for c, lst in cats.items():
        tot = sum(data.get(x["id"], {}).get("lecture_min", 0) for x in lst)
        short = min((x for x in lst if x["id"] in data), key=lambda x: data[x["id"]]["mots"], default=None)
        intro = f"Les {len(lst)} livres « {E(c)} » de PROMET, à lire en ligne."
        if short: intro += f" Le plus court, <a href=\"{short['slug']}.html\">{E(short['title'])}</a>, se lit en {duree(data[short['id']]['lecture_min'])}."
        intro += f" Lire toute la catégorie demanderait environ {duree(tot)}. <a href=\"index.html\">Toutes les catégories</a>."
        listing(f"livres/{cat_slug[c]}.html", trunc(f"Livres {c} à lire en ligne : {len(lst)} classiques | Promet", 65),
                f"Livres : {c}", intro, sorted(lst, key=key), data, reg)
    for a, s in auth_slug.items():
        lst = sorted(auths[a], key=lambda x: data.get(x["id"], {}).get("mots", 0))
        tot = sum(data.get(x["id"], {}).get("mots", 0) for x in lst)
        intro = f"Les {len(lst)} livres de {E(a)} sur PROMET, du plus court au plus long"
        intro += f" : {nb(tot)} mots au total, soit environ {duree(tot / 230)} de lecture." if tot else "."
        x = PM.auteurs().get(a)
        extra = ""
        if x:
            byid_ = {y["id"]: y for y in books}
            lien_ = lambda m: f'<a href="{byid_[int(m[1])]["slug"]}.html">{E(byid_[int(m[1])]["title"])}</a>'
            extra = f'<div class="redac"><section><h2>Qui est {E(a)} ?</h2><p>{E(x["bio"])}</p></section>\n<section><h2>Par quel livre commencer ?</h2><p>{re.sub(r"{(\d+)}", lien_, E(x["commencer"]))}</p></section></div>\n<h2>Tous ses livres sur PROMET</h2>\n'
        listing(f"livres/{s}.html", trunc(f"{a} : ses livres et par où commencer" if x else f"{a} : {len(lst)} livres à lire en ligne | Éditions Promet", 65),
                f"{a} : ses livres", intro, lst, data, reg, extra)
    listing("livres/livres-audio.html", f"{len(al)} livres audio gratuits à écouter en ligne | Éditions Promet", "Livres audio",
            f"{len(al)} classiques à écouter sur PROMET, avec le texte à suivre en parallèle. Durées réelles, du plus court au plus long.",
            sorted(al, key=lambda x: data.get(x["id"], {}).get("ecoute_min", 0)), data, reg)
    PS.generate(books, data, pct, contenus, textes, cats, auths, cat_slug, auth_slug, reg)
    PC.generate_hors_catalogue(books, data, reg)
    PM.generate(books, data, contenus, textes, reg)
    PS.sitemaps_robots_llms(books, reg, save_lastmod(reg))
    print(len(reg), "pages générées")

if __name__ == "__main__":
    main()
