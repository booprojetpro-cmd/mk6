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
import pages_listes as PL

OUT = os.path.join(ROOT, "livres")
STOP_NOMS = {"Dieu", "Roi", "Monsieur", "Madame", "Mademoiselle", "Mon", "Ma", "Ciel", "Mort", "Ange", "Chœur", "Seigneur",
             "Sire", "Messieurs", "Mesdames", "Votre", "Notre", "Son", "Sa", "Ses", "Oui", "Non", "Ah", "Oh", "Eh", "Hélas",
             "Christ", "Jésus", "Amour", "Nature", "Monseigneur", "Altesse", "Majesté", "Excellence", "Saint", "Sainte",
             "Mme", "Mlle", "Mmes", "Mlles", "The", "And", "Mr", "Mrs", "God", "Lord", "Sir", "Chapitre", "Chapter", "Livre", "Acte", "Scène", "Fin", "Note",
             "Vous", "Nous", "Moi", "Toi", "Lui", "Elle", "Elles", "Eux", "Ils", "Mais", "Que", "Qui", "Quoi", "Pour", "Les", "Des", "Une", "Est",
             "Tout", "Tous", "Bien", "Bon", "Vos", "Ton", "Voir", "Page", "Haut", "Père", "Fils", "Loi", "Etat", "État", "États", "Van", "New", "Rien",
             "Puis", "Alors", "Ainsi", "Jamais", "Quand", "Voilà", "Voici", "Comment", "Pourquoi", "Allons", "Voyons", "Midi"}

def load_data():
    f = os.path.join(ROOT, "seo", "donnees.json")
    d = json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}
    d = {int(k): v for k, v in d.items()}
    for i, m in durees_audio().items():   # durée mesurée sur le fichier mp3 : elle remplace toute estimation
        if i in d: d[i].update(ecoute_min=m, ecoute_reelle=True)
    return d

def durees_audio():
    """{id: minutes} mesurées avec ffprobe sur chaque livre audio (seo/audio-durees.json, à compléter à chaque nouvel audio)."""
    f = os.path.join(ROOT, "seo", "audio-durees.json")
    return {int(k): v for k, v in json.load(open(f)).items()} if os.path.exists(f) else {}

def niveau_a():
    """Identifiants des œuvres les plus demandées (seo/mots-cles.csv, niveau A)."""
    import csv
    f = os.path.join(ROOT, "seo", "mots-cles.csv")
    return {int(x["id"]) for x in csv.DictReader(open(f, encoding="utf-8")) if x["niveau"] == "A"} if os.path.exists(f) else set()

def noms(d):
    return [n for n, c in d.get("noms", []) if n not in STOP_NOMS][:6]

def rares(d):
    return [w for w in d.get("vocabulaire_rare", []) if len(w) >= 6 and not re.search(r"(oit|oient|ois|oyent|oyoit)$", w)][:6]

def card(page, b, data, audio=False):
    d = data.get(b["id"], {})
    extra = []
    ecoute = audio and os.path.exists(os.path.join(OUT, b["slug"], "livre-audio.html"))
    cible = f'livres/{b["slug"]}/livre-audio.html' if ecoute else f'livres/{b["slug"]}.html'   # page des livres audio : on ouvre le lecteur, pas la fiche
    if audio and durees_audio().get(b["id"]): extra.append(f'{duree(durees_audio()[b["id"]])} d’écoute')
    if d and not audio: extra.append(f'{d["pages"]} p. · {duree(d["lecture_min"])} de lecture')
    badge = ' <span class="etiq">Audio</span>' if b["audio"] else ""
    return (f'<li class="carte"><a href="{page.rel(cible)}"><img src="{page.rel(thumb(b))}" alt="" width="80" height="120" loading="lazy" decoding="async">'
            f'<span><strong>{E(b["title"])}</strong>{badge}<em>{E(b["author"])}</em><small>{E(" · ".join(extra) or trunc(b["synopsis"], 110))}</small></span></a></li>')

def thumb(b):
    """Vignette WebP (outils/vignettes.py) si présente, sinon la couverture d'origine."""
    w = os.path.splitext(b["cover"])[0] + ".webp"
    return f"livres/img/{w}" if os.path.exists(os.path.join(OUT, "img", w)) else f"couverture/{b['cover']}"

FICTION = {"Roman", "Classiques", "Drame", "Aventure", "Historique", "Comédie", "Fantastique", "Policier", "Romance", "Ados",
           "Contes", "Science-fiction", "Thriller", "Jeunesse", "Contemporain", "Famille", "Humour", "Erotique", "Fantasy",
           "Horreur", "Dystopie", "Anticipation"}

def chapitres_reels(b, d, c):
    """Nombre de chapitres à annoncer : (nombre, vrai). Avec une fiche validée, on compte les chapitres qu'elle résume un par un ;
    si l'œuvre n'est pas découpée en chapitres (pièces, lettres, entretiens), on n'annonce rien."""
    ch = (c or {}).get("chapitres")
    if not ch: return d["chapitres"], False
    corps = [x["titre"] for x in ch if not re.match(r"(préface|avant-propos|notice|introduction|épître|dédicace|au lecteur)", x["titre"], re.I)]
    if corps and all(re.search(r"\bchapitre (\d+|[ivxlc]+|premier)\b", t, re.I) for t in corps): return len(corps), True
    return 0, False

def facts(b, d, pct, contenu):
    rows = [("Auteur", E(b["author"])), ("Catégorie", E(b["category"]))]
    if contenu.get("date"): rows.append(("Date", E(contenu["date"])))
    if contenu.get("genre"): rows.append(("Genre", E(contenu["genre"])))
    rows.append(("Langue de l’édition", "anglais" if b["lang"] == "en" else "français"))
    rows.append(("Formats", "Lecture en ligne, PDF à télécharger" + (", livre audio" if b["audio"] else "")))
    rows.append(("Prix", "Gratuit" if b["free"] else "Premier livre offert avec le compte gratuit, sinon 2,99 €"))
    if d:
        rows += [("Longueur", f'{nb(d["mots"])} mots' + f' (≈ {d["pages"]} pages de 250 mots)'),
                 ("Temps de lecture", f'{duree(d["lecture_min"])} à 230 mots/min')]
        if b["audio"]: rows.append(("Livre audio", (f'{duree(d["ecoute_min"])}' if d.get("ecoute_reelle") else "disponible") + " sur PROMET"))
        else: rows.append(("Temps d’écoute estimé", f'{duree(d["ecoute_min"])} (lecture à voix haute, 150 mots/min)'))
        n_ch, vrai = chapitres_reels(b, d, contenu)
        if n_ch > 1: rows.append(("Chapitres" if vrai else "Sections dans notre édition", str(n_ch)))
        if d["indice"] == "Kandel-Moles" and pct is not None:
            rows.append(("Lisibilité", f'{d["lisibilite"]}/100 (Kandel-Moles, {d["niveau"]}) — plus ' + (f'facile à lire que {pct} %' if pct >= 50 else f'difficile à lire que {100 - pct} %') + ' des œuvres françaises du catalogue'))
        rows.append(("Phrases", f'{nb(d["mots_par_phrase"])} mots par phrase en moyenne'))
        n = noms(d) if b["category"] in FICTION else []
        if n: rows.append(("Personnages et lieux les plus cités", E(", ".join(n))))
    body = "".join(f"<tr><th scope=\"row\">{k}</th><td>{v}</td></tr>" for k, v in rows)
    return f'<table class="faits"><caption>{E(b["title"])} en chiffres (édition Promet)</caption>{body}</table>\n'

def longueur(b, d):
    """« 31 990 mots, soit environ 128 pages et 2 h 19 de lecture »."""
    x = f"{nb(d['mots'])} mots, soit environ {d['pages']} pages et {duree(d['lecture_min'])} de lecture"
    if b["audio"] and d.get("ecoute_reelle"): x += f" ou {duree(d['ecoute_min'])} d’écoute en livre audio"
    return x

def phrases_debut(s, n):
    """Premières phrases entières d'un texte, n mots au plus (au moins une phrase)."""
    out = ""
    for x in re.findall(r".+?[.!?…](?:\s*»)?(?:\s+|$)", s.strip() + " "):
        if out and len((out + x).split()) > n: break
        out += x
    return (out or s).strip()

def reponse_directe(b, d, contenu):
    """D'abord ce que raconte le livre, ensuite le temps qu'il demande."""
    if contenu.get("reponse_directe"): return contenu["reponse_directe"]
    s = phrases_debut(b["synopsis"], 48)
    if not d: return s
    return f"{s} {b['title']}, {de(b['author'])} : {longueur(b, d)}."

def best_title(b, fiche, n=62):
    """Titre de la page livre : l'œuvre et l'auteur, puis ce que la page donne vraiment (fiche, lecture en ligne, PDF, livre audio).
    Le premier candidat qui tient en n caractères gagne ; si rien ne tient, on raccourcit le titre de l'œuvre, jamais le mot-clé."""
    t, a = b["title"], b["author"]
    if fiche and b["audio"]: suites = ["fiche de lecture, livre audio et PDF", "fiche de lecture et livre audio", "fiche de lecture"]
    elif fiche: suites = ["fiche de lecture, texte en ligne et PDF", "fiche de lecture et texte en ligne", "fiche de lecture et PDF", "fiche de lecture"]
    elif b["audio"]: suites = ["livre audio, PDF et résumé court", "livre audio, PDF, résumé", "livre audio et PDF"]
    elif b["lang"] == "en": suites = ["texte anglais en ligne, PDF, résumé", "texte anglais en ligne et PDF", "texte en anglais et PDF"]
    else: suites = ["lire en ligne, PDF et résumé court", "lire en ligne, PDF, résumé", "lire en ligne et PDF"]
    noms = [f"{t} ({a})", f"{t} ({nom_court(a)})"] if "(" not in t else []
    for x in suites:
        for q in noms:
            if len(f"{q} : {x}") <= n: return f"{q} : {x}"
    for x in suites:
        if len(f"{t} : {x}") <= n: return f"{t} : {x}"
    x = suites[-1]
    return f"{trunc(t, n - len(x) - 3)} : {x}"

def phrases_entieres(src, n):
    """Les premières phrases entières qui tiennent en n caractères (chaîne vide si la première est déjà trop longue)."""
    out = ""
    for x in re.findall(r".+?[.!?…](?:\s*»)?(?:\s+|$)", re.sub(r"\s+", " ", src).strip() + " "):
        if len((out + x).strip()) > n: break
        out += x
    return out.strip()

def accroche(src, n):
    """Phrases entières si possible ; sinon le début coupé à une virgule, jamais au milieu d'un groupe de mots."""
    src = re.sub(r"\s+", " ", src).strip()
    out = phrases_entieres(src, n)
    if len(out) >= 60 or out == src: return out
    debut = src[:n - 1]
    k = max(debut.rfind(","), debut.rfind(";"), debut.rfind(" :"))
    if k >= 40: return debut[:k].rstrip(" ,;:") + "…"
    return trunc(src, n)

def description(b, d, c):
    """Meta description : ce que raconte le livre, en phrases entières, puis ce que le visiteur obtient. Rien qui ne soit pas vrai sur la page.
    Plusieurs fins possibles, de la plus complète à la plus courte : on garde la première qui laisse la place à une phrase entière."""
    if b["free"]: fins = [" Livre gratuit : lecture en ligne et PDF avec un simple compte.", " Livre gratuit, en ligne et en PDF."]
    elif c:
        parts = [lab for k, lab in (("resume", "résumé"), ("themes", "analyse"), ("personnages", "personnages"), ("citations", "citations"), ("quiz", "quiz")) if c.get(k)]
        suite = ". Livre audio gratuit." if b["audio"] else ". Texte à lire en ligne."
        fins = [" Fiche gratuite : " + ", ".join(parts) + suite, " Fiche gratuite : " + ", ".join(parts[:3]) + ".", " Fiche de lecture gratuite."]
    elif b["audio"]:
        fins = ([f" Livre audio gratuit ({duree(d['ecoute_min'])}), texte en ligne et PDF.", f" Livre audio gratuit ({duree(d['ecoute_min'])})."] if d.get("ecoute_reelle")
                else [" Livre audio gratuit, texte en ligne et PDF.", " Livre audio gratuit."])
    elif d:
        fins = [f" {d['pages']} pages, {duree(d['lecture_min'])} de lecture. En ligne ou en PDF : premier livre offert.",
                f" {d['pages']} pages, {duree(d['lecture_min'])} de lecture. Premier livre offert.", " En ligne ou en PDF : premier livre offert."]
    else: fins = [" À lire en ligne ou en PDF : premier livre offert avec le compte gratuit.", " En ligne ou en PDF : premier livre offert."]
    src = c.get("reponse_directe") or b["synopsis"]
    for fin in fins:
        x = phrases_entieres(src, 157 - len(fin))
        if len(x) >= 60: return x + fin
    return accroche(src, 157 - len(fins[1])) + fins[1]

def desc_liste(debut, titres, fin, n=156):
    """Description d'une page de liste : le début, autant de titres entiers que possible, puis la fin."""
    out = []
    for t in titres:
        if len(debut + ", ".join(out + [t]) + "…" + fin) > n: break
        out.append(t)
    if not out: return trunc(debut.rstrip(" :") + "." + fin, n)
    return debut + ", ".join(out) + ("…" if len(out) < len(titres) else ".") + fin

def offre_html(b, p):
    """Sous le bouton : la vraie promesse (1 ticket par mois avec le compte gratuit = un livre au choix, gardé pour toujours, PDF compris)."""
    if b["free"]:
        return '<p class="offre"><strong>Ce livre est gratuit.</strong> Lecture en ligne et PDF avec un simple compte, sans carte bancaire.</p>\n'
    return ('<p class="offre"><strong>Votre premier livre est offert.</strong> Créez un compte gratuit et choisissez ce livre : il est à vous pour toujours, en ligne et en PDF.</p>\n'
            f'<p class="offre fin">Sans carte bancaire · sans abonnement · ensuite 2,99 € le livre, ou un livre offert chaque mois · <a href="{p.rel("tarif.html")}">tous les tarifs</a></p>\n')

def comment_lire(b, lire):
    t = b["title"]
    e2 = ("<strong>Ouvrez ce livre.</strong> Il fait partie des éditions gratuites : aucun ticket à utiliser." if b["free"]
          else "<strong>Choisissez ce livre.</strong> Le compte gratuit donne un ticket par mois : il débloque le livre de votre choix, pour toujours.")
    fin = "" if b["free"] else '<p class="note">Ticket du mois déjà utilisé ? Le livre coûte 2,99 €, payé une fois. Aucun abonnement, aucun prélèvement automatique.</p>'
    return (f'<section class="comment"><h2>Comment lire {E(t)} sur PROMET ?</h2>\n<ol class="etapes">'
            '<li><strong>Créez un compte gratuit.</strong> Une adresse e-mail ou un compte Google suffit, sans carte bancaire.</li>'
            f'<li>{e2}</li>'
            '<li><strong>Lisez où vous voulez.</strong> Téléphone, tablette ou ordinateur : votre page est gardée et le PDF se télécharge.</li></ol>\n'
            f'<p class="cta"><a class="bt" href="{E(lire)}">Lire {E(trunc(t, 34))} dans PROMET</a></p>{fin}</section>\n')

def reperes(lst, data):
    """Repères calculés sur les textes d'un auteur (au moins trois livres mesurés) : le plus court, le plus long, le plus facile, les livres audio."""
    m = [x for x in lst if x["id"] in data]
    if len(m) < 3: return ""
    court, long_ = min(m, key=lambda x: data[x["id"]]["mots"]), max(m, key=lambda x: data[x["id"]]["mots"])
    f = lambda x: f'<a href="{x["slug"]}.html">{E(x["title"])}</a> ({data[x["id"]]["pages"]} pages, {duree(data[x["id"]]["lecture_min"])} de lecture)'
    out = [f"Le plus court : {f(court)}.", f"Le plus long : {f(long_)}."]
    fr = [x for x in m if data[x["id"]].get("indice") == "Kandel-Moles" and x["category"] not in ("Drame", "Comédie", "Poésie")]
    if len(fr) >= 3:
        facile = max(fr, key=lambda x: data[x["id"]]["lisibilite"])
        out.append(f'Le plus facile à lire, d’après la longueur des phrases et des mots : <a href="{facile["slug"]}.html">{E(facile["title"])}</a> (lisibilité {data[facile["id"]]["lisibilite"]}/100).')
    au = [x for x in lst if x["audio"]]
    if au: out.append("En livre audio gratuit : " + ", ".join(f'<a href="{x["slug"]}/livre-audio.html">{E(x["title"])}</a>' for x in au) + ".")
    return '<ul class="reperes">' + "".join(f"<li>{x}</li>" for x in out) + "</ul>\n"

CAT_TITRE = {"Ados": "Classiques pour adolescents", "Anticipation": "Littérature d’anticipation", "Art": "Livres sur l’art", "Aventure": "Romans d’aventure",
             "Biographie": "Biographies et mémoires", "Business": "Livres de business", "Classiques": "Grands classiques de la littérature",
             "Comédie": "Comédies du théâtre classique", "Contemporain": "Littérature moderne", "Contes": "Contes classiques", "Cuisine": "Livres de cuisine anciens",
             "Développement": "Réussite et développement", "Développement personnel": "Développement personnel", "Drame": "Drames et tragédies",
             "Dystopie": "Dystopies", "Économie": "Livres d’économie", "Erotique": "Littérature érotique classique", "Essai": "Essais",
             "Fantastique": "Littérature fantastique", "Fantasy": "Fantasy et merveilleux", "Histoire": "Livres d’histoire", "Historique": "Romans historiques",
             "Horreur": "Récits d’horreur", "Humour": "Livres d’humour", "Jeunesse": "Livres jeunesse", "Philosophie": "Livres de philosophie",
             "Policier": "Romans policiers classiques", "Politique": "Livres politiques", "Psychologie": "Livres de psychologie", "Roman": "Romans classiques",
             "Romance": "Romans d’amour", "Santé": "Livres de santé anciens", "Science": "Livres de science", "Science-fiction": "Science-fiction classique",
             "Spiritualité": "Livres de spiritualité", "Stratégie": "Livres de stratégie", "Thriller": "Thrillers classiques", "Voyage": "Récits de voyage"}
PRODUITS = set()      # livres dont la page porte aussi le type Product (prix dans Google) : les plus demandés d'abord, à étendre après contrôle dans la Search Console
SANS_INDEX = {37}     # même ouvrage que le 36 (La Richesse des nations) : page gardée à son URL, mais hors de l'index et des sitemaps
MAIGRES = set()       # pages auteur de deux livres sans présentation rédigée : hors de l'index tant qu'elles n'ont pas de texte (seo/contenu/methode/auteurs.json)

def difficulte(b, d, pct):
    """Réponse chiffrée, sans jugement sur les idées ; rien pour le théâtre et la poésie (les répliques et les vers faussent l'indice)."""
    if pct is None or d.get("indice") != "Kandel-Moles" or b["category"] in ("Drame", "Comédie", "Poésie"): return None
    m = d["mots_par_phrase"]
    ph = "courtes" if m < 15 else "de longueur moyenne" if m < 22 else "longues" if m < 30 else "très longues"
    if pct >= 66: v = "Plutôt facile"
    elif pct >= 33: v = "Difficulté moyenne"
    else: v = "Plutôt exigeant"
    return (f"{v} pour la langue : les phrases sont {ph} ({nb(m)} mots en moyenne) et la lisibilité mesurée est de {d['lisibilite']}/100, " + (f"meilleure que celle de {pct} %" if pct >= 50 else f"moins bonne que celle de {100 - pct} %") + " des œuvres françaises du catalogue. "
            "Cette mesure porte sur la longueur des phrases et des mots, pas sur la difficulté des idées.")

JEUNES = {"Jeunesse", "Contes", "Ados", "Aventure"}
MOTS_VIDES = set("""le la les un une des du de et en au aux ce cette ces son sa ses leur leurs il elle ils elles on qui que quoi dont où ne pas plus sans sur sous dans par pour avec entre
est sont était être avoir fait faire mais ou donc car comme tout tous toute toutes deux trois livre roman auteur œuvre texte édition traduction chapitre récit histoire siècle première premier grand grande
puis ici encore même aussi très peu bien ainsi celle celui ceux quand chaque aucun rien autre autres vie monde homme ans""".split())
def voisins(books, data):
    """{id: [livres proches]} : mots rares communs aux présentations, même genre, longueur voisine ; un autre auteur à chaque fois."""
    import math
    sac = {}
    for b in books:
        w = [x for x in re.findall(r"[a-zà-ÿœæ]{4,}", b["synopsis"].lower()) if x not in MOTS_VIDES]
        sac[b["id"]] = {re.sub(r"(ement|ements|ique|iques|euse|euses|eurs|eur|ants|ant|ées|ée|és|es|s|x|e)$", "", x) for x in w}
    df = defaultdict(int)
    for v in sac.values():
        for x in v: df[x] += 1
    idf = {x: math.log(len(books) / n) for x, n in df.items() if n > 1}
    norme = {i: math.sqrt(sum(idf.get(x, 0) ** 2 for x in v)) or 1 for i, v in sac.items()}
    f = os.path.join(ROOT, "seo", "voisins.json")   # choix faits à la main pour les œuvres les plus demandées
    choisis = {int(k): v for k, v in json.load(open(f, encoding="utf-8")).items()} if os.path.exists(f) else {}
    byid = {b["id"]: b for b in books}
    out = {}
    for b in books:
        i, sc = b["id"], []
        for o in books:
            j = o["id"]
            if j in JAMAIS_PROPOSES or j == i or o["author"] == b["author"] or slugify(o["title"]) == slugify(b["title"]) or o["lang"] != b["lang"]: continue
            s = sum(idf.get(x, 0) ** 2 for x in sac[i] & sac[j]) / (norme[i] * norme[j])
            if o["category"] == b["category"]: s += 0.22
            elif {o["category"], b["category"]} & JEUNES and not {o["category"], b["category"]} <= JEUNES: s -= 0.10
            elif (o["category"] in FICTION) == (b["category"] in FICTION): s += 0.03
            else: s -= 0.10
            if i in data and j in data: s -= 0.03 * min(2, abs(math.log(data[i]["mots"] / data[j]["mots"])))
            else: s -= 0.03
            sc.append((s, j, o))
        sc.sort(key=lambda x: (-x[0], x[1]))
        res, vus = [byid[j] for j in choisis.get(i, []) if j in byid][:6], defaultdict(int)
        for _, _, o in sc:
            if len(res) >= 6: break
            if o in res: continue
            if vus[o["author"]] >= 2: continue
            vus[o["author"]] += 1; res.append(o)
        out[i] = res
    return out

def faq_hub(b, d, subs, pct=None, contenu=None):
    t, a = b["title"], b["author"]
    qa = []
    if d:
        qa.append((f"Combien de pages fait {t} ?",
                   f"L’édition Promet {de_titre(t)} compte {nb(d['mots'])} mots, l’équivalent d’environ {d['pages']} pages de livre (250 mots par page). "
                   + "Le nombre de pages d’une édition papier varie selon le format et la police."))
        qa.append((f"Combien de temps faut-il pour lire {t} ?",
                   f"Environ {duree(d['lecture_min'])} à une vitesse moyenne de 230 mots par minute"
                   + (f", soit {round(d['lecture_min'] / 30)} séances de 30 minutes." if d["lecture_min"] > 60 else ".")))
        r = difficulte(b, d, pct)
        if r: qa.append((f"Le texte {de_titre(t)} est-il difficile à lire ?", r))
        n_ch, vrai = chapitres_reels(b, d, contenu)
        if vrai and n_ch > 1:
            qa.append((f"Combien de chapitres compte {t} ?", f"L’œuvre compte {n_ch} chapitres. Notre page « résumé par chapitre » les résume un par un, dans l’ordre du texte."))
        elif n_ch > 1:
            qa.append((f"Combien de chapitres compte {t} ?", f"Notre édition {de_titre(t)} est découpée en {d['chapitres']} sections (chapitres, parties, actes ou textes selon l’œuvre)."))
    qa.append((f"Où lire {t} en ligne ?",
               "Sur PROMET, dans le navigateur, sur téléphone comme sur ordinateur. "
               + ("Ce livre fait partie des éditions gratuites : un simple compte suffit." if b["free"]
                  else f"Le compte gratuit donne un livre au choix chaque mois, à garder pour toujours : {t} peut être celui-là. Sinon, le livre coûte 2,99 €, payé une fois, sans abonnement.")))
    qa.append((f"Peut-on télécharger {t} en PDF ?",
               "Oui, gratuitement : ce livre fait partie des éditions gratuites de PROMET. Créez un compte, ouvrez le livre, puis téléchargez son PDF." if b["free"]
               else f"Oui. Sur PROMET, un livre que vous possédez se télécharge en PDF. Le compte gratuit donne un livre au choix chaque mois, à garder pour toujours : il suffit de choisir {t}. Sinon, le livre coûte 2,99 €, payé une fois."))
    if b["audio"]:
        oui = f"Oui : {t} est disponible en livre audio" + (" en français" if b["audio_lang"] != b["lang"] else "") + " sur PROMET" + (", avec le texte à suivre en parallèle." if d and b["audio_lang"] == b["lang"] else ".")
        qa.append((f"Existe-t-il un livre audio {de_titre(t)} ?", oui + " Il s’écoute en entier, gratuitement et sans inscription, sur la page du livre audio."))
    else:
        qa.append((f"Existe-t-il un livre audio {de_titre(t)} ?", "Pas encore sur PROMET. Le texte intégral se lit en ligne, et le catalogue audio s’agrandit chaque semaine."))
    return qa

VOISINS = {}
JAMAIS_PROPOSES = {830}   # au catalogue, mais jamais suggéré sur la page d'un autre livre
LISTES = {}   # slug du livre -> [(chemin de la liste, titre)] : listes où figure le livre
def lire_listes():
    """Relit les listes publiées pour relier chaque fiche aux listes qui la citent."""
    for f in sorted(glob.glob(os.path.join(ROOT, "listes", "*.html"))):
        if f.endswith("index.html"): continue
        s = open(f, encoding="utf-8").read()
        h1 = re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S)
        corps = re.search(r"<article.*?</article>", s, re.S)
        if not h1 or not corps: continue
        for x in dict.fromkeys(re.findall(r'href="\.\./livres/([^"/]+?)(?:\.html|/livre-audio\.html)"', corps.group())):
            LISTES.setdefault(x, []).append(("listes/" + os.path.basename(f), re.sub(r"<[^>]+>", "", h1.group(1)).replace("\u00a0", " ")))

def hub(b, data, pct, cats, auths, cat_slug, auth_slug, contenus, textes, reg):
    t, a, slug = b["title"], b["author"], b["slug"]
    p = Page(f"livres/{slug}.html")
    d = data.get(b["id"], {})
    c = contenus.get(b["id"], {})
    subs = PC.subpages(b, c) if c else PC.LEGERES.get(b["id"], [])
    img = f"{SITE}/couverture/{b['cover']}"
    inc = PC.incipit(b["id"])
    title = b.get("seo_title") or best_title(b, bool(c))
    desc = description(b, d, c)
    auteur_ld = {"@type": "Person", "name": a}
    if a in auth_slug: auteur_ld["url"] = f"{SITE}/livres/{auth_slug[a]}.html"
    book = {"@context": "https://schema.org", "@type": "Book", "@id": p.url + "#livre", "name": t, "url": p.url,
            "author": auteur_ld, "inLanguage": b["lang"], "genre": b["category"], "image": img, "bookFormat": "https://schema.org/EBook",
            "description": trunc(b["synopsis"], 500), "publisher": {"@id": ORG_ID}, "isAccessibleForFree": b["free"],
            "offers": {"@type": "Offer", "priceCurrency": "EUR", "price": "0" if b["free"] else "2.99",
                       "availability": "https://schema.org/InStock", "url": app_link(b["id"], slug)}}
    if b["id"] in PRODUITS and not b["free"]:   # le prix affiché sur la page (2,99 €) devient lisible par Google
        book["@type"] = ["Book", "Product"]
        book["brand"] = {"@type": "Brand", "name": "Éditions Promet"}
        book["sku"] = f"promet-{b['id']}"
        book["offers"].update(itemCondition="https://schema.org/NewCondition", seller={"@id": ORG_ID})
    if d:
        book["numberOfPages"] = d["pages"]; book["timeRequired"] = iso_duree(d["lecture_min"])
    if b["audio"]:
        ab = {"@type": "Audiobook", "name": f"{t} (livre audio)", "inLanguage": b["audio_lang"], "contentUrl": b["audio_url"],
              "readBy": {"@type": "Person", "name": "Voix de synthèse Éditions Promet"}, "publisher": {"@id": ORG_ID}}
        if d.get("ecoute_reelle"): ab["duration"] = iso_duree(d["ecoute_min"])
        book["workExample"] = ab
    qa = faq_hub(b, d, subs, pct.get(b["id"]), c)
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": x}} for q, x in qa]}
    cr = [("Accueil", SITE + "/"), ("Tous les livres", SITE + "/livres/index.html"),
          (b["category"], f"{SITE}/livres/{cat_slug[b['category']]}.html"), (t, p.url)]
    h = p.head(title, desc, img, [org_ld(), book, crumbs_ld(cr), faq], "book", robots="noindex, follow" if b["id"] in SANS_INDEX else None)
    h += crumbs_html(cr, p.rel)
    lire = app_link(b["id"], slug)
    page_audio = b["audio"] and any(x[0] == "livre-audio" for x in subs)
    if page_audio:   # l'écoute intégrale est gratuite et sans compte sur la page du livre audio : c'est la meilleure preuve du site
        cta = f"{slug}/livre-audio.html"
        cta_label = "Écouter gratuitement" + (f" · {duree(d['ecoute_min'])}" if d.get("ecoute_reelle") else "")
    else:
        cta = lire
        cta_label = f"Lire {trunc(t, 26)} gratuitement" if b["free"] else f"Lire {trunc(t, 26)} · 1er livre offert"
    h += '<article class="fiche">\n'
    h += f'<img class="couv" src="{p.rel(thumb(b))}" alt="Couverture de {E(t)}, {E(a)}" width="300" height="450" fetchpriority="high">\n<div class="texte">\n'
    da = de(a)   # « d’Émile Zola », « de la comtesse de Ségur »
    nom = (f'<a href="{auth_slug[a]}.html">{E(a)}</a>' if a in auth_slug else E(a))
    qui = E(da[:-len(a)]) + nom if da.endswith(a) else (f'<a href="{auth_slug[a]}.html">{E(da)}</a>' if a in auth_slug else E(da))
    h += f'<h1>{E(t)}</h1>\n<p class="auteur">{qui}</p>\n'
    if c.get("reponse_directe"): h += f'<p class="reponse">{E(c["reponse_directe"])}</p>\n'
    else:   # le résumé court d'abord, sans le répéter plus bas
        h += f'<h2 class="quoi">De quoi parle {E(t)} ?</h2>\n<p class="reponse">{E(b["synopsis"])}</p>\n'
        if b["lang"] == "en": h += '<p class="note">Cette édition est en anglais ; le résumé est en français.</p>\n'
        if d: h += f'<p class="note"><strong>{nb(d["mots"])} mots</strong>, soit environ {d["pages"]} pages et {duree(d["lecture_min"])} de lecture' + (f' ou {duree(d["ecoute_min"])} d’écoute' if b["audio"] and d.get("ecoute_reelle") else "") + '.</p>\n'
    h += f'<p class="meta"><a class="etiq" href="{cat_slug[b["category"]]}.html">{E(b["category"])}</a>'
    if b["audio"]: h += ' <span class="etiq audio">Livre audio</span>'
    if b["free"]: h += ' <span class="etiq">Édition gratuite</span>'
    if b["lang"] == "en": h += ' <span class="etiq">Édition en anglais</span>'
    h += '</p>\n'
    h += f'<p class="cta"><a class="bt gros" href="{E(cta)}">{E(cta_label)}</a>'
    if page_audio: h += f' <a class="bt-ligne" href="{E(lire)}">' + ("Lire le texte gratuitement" if b["free"] else "Lire le texte · 1er livre offert") + '</a>'
    h += '</p>\n' + offre_html(b, p)
    h += '</div></article>\n'
    if subs:
        h += '<nav class="sous" aria-label="Fiches sur ' + E(t) + '"><h2>Fiches sur ' + E(t) + '</h2><ul>' + "".join(
            f'<li><a href="{slug}/{s}.html">{E(lab)}</a></li>' for s, lab, _ in subs) + '</ul></nav>\n'
    if b["id"] in textes:
        h += PC.textes_index_html(p, b, textes[b["id"]])
    if c.get("reponse_directe"):
        h += f'<section><h2>De quoi parle {E(t)} ?</h2>\n<p class="synopsis">{E(b["synopsis"])}</p>\n'
        if b["lang"] == "en": h += f'<p class="note">Cette édition est en anglais ; le résumé est en français.</p>\n'
        h += '</section>\n'
    h += facts(b, d, pct.get(b["id"]), c)
    ch = [x for x in PC.table_chapitres(b["id"]) if not slugify(t).startswith(slugify(x))]
    muets = sum(bool(re.fullmatch(r"\W*(chapitre|livre|partie|section)?\W*([ivxlc]+|\d+)\W*", x, re.I)) for x in ch)   # « I. », « Chapitre 3 » : rien à apprendre
    if ch and 1 < len(ch) <= 80 and muets <= len(ch) / 2 and b["id"] not in textes:
        h += f'<section><h2>Sommaire {E(de_titre(t))}</h2><ol class="sommaire">' + "".join(f"<li>{E(x)}</li>" for x in ch) + '</ol></section>\n'
    if inc:
        h += f'<section><h2>Comment commence {E(t)} ?</h2><blockquote class="incipit"><p>{E(inc)}</p></blockquote>'
        h += f'<p class="note">Premières lignes du texte, tirées de l’édition Promet. La suite se lit <a href="{E(app_link(b["id"], slug, "lecture"))}">dans PROMET</a>.</p></section>\n'
    h += comment_lire(b, lire)
    h += '<section class="faq"><h2>Questions fréquentes</h2>\n' + "".join(
        f'<details><summary>{E(q)}</summary><p>{E(x)}</p></details>\n' for q, x in qa) + '</section>\n'
    same_a = [x for x in auths[a] if x["id"] != b["id"]][:6]
    if same_a:
        h += f'<section><h2>Autres livres {E(de(a))}</h2><ul class="liste">' + "\n".join(card(p, x, data) for x in same_a) + '</ul></section>\n'
    h += f'<section><h2>Que lire après {E(t)} ?</h2><p class="note">Des livres d’autres auteurs, proches par le sujet, le genre et la longueur.</p><ul class="liste">' + "\n".join(card(p, x, data) for x in VOISINS[b["id"]]) + '</ul>\n'
    if LISTES.get(slug):
        h += f'<p class="liens listes-de"><span>Ce livre est dans nos listes :</span> ' + " ".join(f'<a href="{p.rel(u)}">{n}</a>' for u, n in LISTES[slug][:5]) + '</p>\n'
    h += f'<p class="liens"><a href="{cat_slug[b["category"]]}.html">Tous les livres « {E(b["category"])} »</a>'
    if a in auth_slug: h += f' · <a href="{auth_slug[a]}.html">Tous les livres {E(de(a))}</a>'
    h += '</p></section>\n'
    h += f'<p class="maj">Fiche rédigée par la Rédaction Éditions Promet · mise à jour le <time datetime="%%MAJISO%%">%%MAJ%%</time> · <a href="../charte-editoriale.html">notre méthode</a></p>\n'
    write_page(p.path, h + p.foot((cta_label, cta)), reg)
    for s, lab, fn in subs:
        fn(b, c, d, reg)

def sources_ligne(src):
    if not src: return ""
    return '<p class="note">Sources : ' + ", ".join(f'<a href="{E(x["url"])}" rel="noopener">{E(x["titre"])}</a>' for x in src) + ".</p>"

def listing(path, title, h1, intro, items, data, reg, extra="", desc=None, crumb=None, audio=False, apres="", robots=None):
    p = Page(path)
    cr = crumb or [("Accueil", SITE + "/"), ("Tous les livres", SITE + "/livres/index.html"), (h1, p.url)]
    if path == "livres/index.html": cr = [("Accueil", SITE + "/"), ("Tous les livres", p.url)]
    il = {"@context": "https://schema.org", "@type": "CollectionPage", "name": h1, "url": p.url, "inLanguage": "fr-FR",
          "isPartOf": {"@type": "WebSite", "name": "Éditions Promet", "url": SITE + "/"},
          "mainEntity": {"@type": "ItemList", "numberOfItems": len(items), "itemListElement": [
              {"@type": "ListItem", "position": k + 1, "url": f"{SITE}/livres/{x['slug']}.html", "name": x["title"]} for k, x in enumerate(items[:100])]}}
    h = p.head(title, desc or trunc(re.sub(r"<[^>]+>", "", intro), 155), None, [org_ld(), crumbs_ld(cr), il], robots=robots)
    h += crumbs_html(cr, p.rel)
    h += f'<h1 class="titre-liste">{E(h1)}</h1>\n<p class="chapo">{intro}</p>\n{extra}<ul class="liste">\n'
    h += "\n".join(card(p, x, data, audio) for x in items) + "\n</ul>\n" + apres
    write_page(p.path, h + p.foot(), reg)

def page_gratuits(books, data, textes, reg):
    """listes/livres-gratuits-a-lire-en-ligne.html : tout ce qui se lit ou s'écoute sans payer, et ce qui est payant. Rien que des faits vérifiables sur le site."""
    path = "listes/livres-gratuits-a-lire-en-ligne.html"
    libres = [b for b in books if b["free"]]
    al = sorted((b for b in books if b["audio"] and os.path.exists(os.path.join(OUT, b["slug"], "livre-audio.html"))), key=lambda b: durees_audio().get(b["id"], 9999))
    debuts = sorted((b for b in books if os.path.exists(os.path.join(OUT, b["slug"], "lire-en-ligne.html"))), key=lambda b: slugify(b["title"]))
    byid = {b["id"]: b for b in books}
    recueils = [(byid[i], len(items)) for i, items in textes.items() if i in byid]
    n_textes = sum(n for _, n in recueils)
    du = [durees_audio()[b["id"]] for b in al if b["id"] in durees_audio()]
    def body(p):
        r = p.rel
        h = (f'<p class="reponse">Sur PROMET, {len(libres)} livres se lisent en entier sans payer, {len(al)} livres audio s’écoutent en version intégrale sans inscription, '
             f'et {nb(n_textes)} textes courts (fables, poèmes) se lisent directement sur le site. Avec un compte gratuit s’ajoute un livre de votre choix chaque mois, à garder pour toujours.</p>\n')
        h += '<nav class="sommaire-page" aria-label="Sommaire"><ul><li><a href="#livres">Les livres gratuits en entier</a></li><li><a href="#audio">Les livres audio gratuits</a></li><li><a href="#offert">Un livre offert chaque mois</a></li><li><a href="#textes">Les textes à lire sur le site</a></li><li><a href="#debuts">Le début des classiques</a></li><li><a href="#payant">Ce qui est payant</a></li></ul></nav>\n'
        h += f'<h2 id="livres">{len(libres)} livres gratuits en entier</h2>\n<p>Ces éditions sont gratuites : un simple compte suffit pour les lire en ligne et télécharger leur PDF. Aucun ticket, aucun paiement.' + (" Deux sont en anglais." if sum(b["lang"] == "en" for b in libres) == 2 else "") + '</p>\n'
        h += '<ul class="liste">\n' + "\n".join(card(p, b, data) for b in libres) + '\n</ul>\n'
        h += f'<h2 id="audio">{len(al)} livres audio gratuits, sans inscription</h2>\n<p>Chaque livre audio s’écoute en entier dans le navigateur, sans compte' + (f" : {duree(sum(du))} d’écoute au total, de {duree(min(du))} à {duree(max(du))}" if du else "") + '. Voici les plus courts ; la liste complète est sur la page <a href="' + r("livres/livres-audio.html") + '">livres audio gratuits</a>.</p>\n'
        h += '<ul class="liste">\n' + "\n".join(card(p, b, data, True) for b in [x for x in al if x["id"] not in PS.DROITS_A_VERIFIER][:9]) + '\n</ul>\n'
        h += ('<h2 id="offert">Un livre offert chaque mois avec le compte gratuit</h2>\n'
              f'<p>Le compte gratuit donne un ticket par mois. Un ticket débloque le livre de votre choix parmi les {len(books)} du catalogue : il reste dans votre bibliothèque pour toujours, en lecture en ligne, en PDF, et en livre audio quand il existe. '
              'Le ticket du mois ne se reporte pas : il faut l’utiliser avant la fin du mois. Le compte gratuit affiche de la publicité.</p>\n'
              '<ol class="etapes"><li><strong>Créez un compte gratuit.</strong> Une adresse e-mail ou un compte Google suffit, sans carte bancaire.</li>'
              '<li><strong>Choisissez un livre.</strong> Le ticket du mois le débloque pour toujours.</li>'
              '<li><strong>Revenez le mois suivant.</strong> Un nouveau ticket vous attend : douze livres par an, sans rien payer.</li></ol>\n'
              f'<p class="cta"><a class="bt" href="{r("app.html")}?src=seo&amp;p=livres-gratuits">Choisir mon premier livre</a> <a class="lien-fort" href="{r("livres/index.html")}">Voir les {len(books)} livres</a></p>\n')
        if recueils:
            h += f'<h2 id="textes">{nb(n_textes)} textes entiers à lire sur le site</h2>\n<p>Ces textes courts sont publiés en entier sur nos pages, avec leur analyse. Aucun compte n’est demandé.</p>\n<ul>'
            for b, n in recueils: h += f'<li><a href="{r("livres/" + b["slug"] + ".html")}">{E(b["title"])}</a> {E(de(b["author"]))} : {n} textes.</li>'
            if os.path.exists(os.path.join(ROOT, "oeuvres", "cahier-de-douai-rimbaud.html")): h += f'<li><a href="{r("oeuvres/cahier-de-douai-rimbaud.html")}">Cahier de Douai</a> d’Arthur Rimbaud : les 22 poèmes.</li>'
            h += '</ul>\n'
        if debuts:
            h += f'<h2 id="debuts">Le début de {len(debuts)} classiques, sans compte</h2>\n<p>Pour ces œuvres, le début du texte se lit directement sur le site. La suite se lit dans PROMET.</p>\n<p class="liens cats">'
            h += " ".join(f'<a href="{r("livres/" + b["slug"] + "/lire-en-ligne.html")}">{E(b["title"])}</a>' for b in debuts) + '</p>\n'
        h += ('<h2 id="payant">Ce qui est payant</h2>\n'
              '<p>Tout le reste du catalogue. Un livre coûte 2,99 €, payé une fois : il est à vous pour toujours. Les formules PLUS (5 livres par mois, sans publicité) et PRO (tout le catalogue en lecture et en audio) se paient une fois, pour un mois ou un an. '
              f'Il n’y a jamais d’abonnement ni de prélèvement automatique. Le détail est sur la page <a href="{r("tarif.html")}">tarif</a>. '
              f'Les étudiants et les demandeurs d’emploi peuvent demander <a href="{r("obtenir-gratuitement.html")}">six mois de PLUS offerts</a> sur justificatif.</p>\n')
        qa = [("Faut-il un compte pour lire gratuitement ?", "Pour lire un livre en entier, oui : le compte est gratuit et ne demande pas de carte bancaire. Pour écouter un livre audio, lire une fable, un poème ou le début d’un classique sur le site, non."),
              ("Les livres gratuits sont-ils complets ?", "Oui. Les livres gratuits et le livre offert chaque mois sont des textes intégraux, avec leur PDF à télécharger."),
              ("Pourquoi tous les livres ne sont-ils pas gratuits ?", "Les textes sont dans le domaine public, mais chaque édition est mise en page, corrigée et, pour certains titres, enregistrée en livre audio. Le prix de 2,99 € finance ce travail.")]
        h += '<section class="faq"><h2>Questions fréquentes</h2>\n' + "".join(f'<details><summary>{E(q)}</summary><p>{E(x)}</p></details>\n' for q, x in qa) + '</section>\n'
        return h
    titre = PC.fit([f"Livres gratuits à lire en ligne : {len(libres)} livres, {len(al)} livres audio", "Livres gratuits à lire et à écouter en ligne"], "Livres gratuits à lire en ligne", 62)
    desc = f"{len(libres)} livres gratuits en entier, {len(al)} livres audio sans inscription, {nb(n_textes)} fables et poèmes, et un livre offert chaque mois avec le compte gratuit."
    PS.simple_page(path, titre, trunc(desc, 158), "Livres gratuits à lire et à écouter en ligne", body, reg, crumb_mid=[("Listes de lecture", SITE + "/listes/index.html")])

def maj_compteurs(books):
    """Les pages écrites à la main (catalogue, tarif, 404…) citent le nombre de livres et de livres audio : on les garde à jour
    à chaque génération, d'après le dernier compte enregistré dans seo/compteurs.json. L'accueil et l'application ne sont pas touchés."""
    f = os.path.join(ROOT, "seo", "compteurs.json")
    nouv = {"livres": len(books), "audio": sum(b["audio"] for b in books)}
    anc = json.load(open(f, encoding="utf-8")) if os.path.exists(f) else nouv
    if anc != nouv:
        for page in glob.glob(os.path.join(ROOT, "*.html")):
            nom = os.path.basename(page)
            if nom in ("app.html", "index.html") or nom in LASTMOD: continue
            src = open(page, encoding="utf-8").read()
            k = len(src) if nom == "404.html" else max(src.find("</head>"), 0)
            tete = re.sub(rf"\b{anc['audio']}(?=[ \u00a0]livres audio)", str(nouv["audio"]), src[:k])
            tete = re.sub(rf"\b{anc['livres']}(?=[ \u00a0](?:livres(?! audio)|classiques|grands livres))", str(nouv["livres"]), tete)
            if tete != src[:k]: open(page, "w", encoding="utf-8").write(tete + src[k:])
    json.dump(nouv, open(f, "w", encoding="utf-8"), indent=0)

def main():
    books = load_app()
    maj_compteurs(books)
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
    VOISINS.update(voisins(books, data)); lire_listes()
    PC.AUDIOS[:] = [b for b in books if b["audio"]]
    demandees = niveau_a()
    PRODUITS.update(demandees)
    if hasattr(PC, "LIENS"): PC.LIENS.update(auth_slug=auth_slug, cat_slug=cat_slug, voisins=VOISINS)   # liens auteur, catégorie et livres proches sur les sous-pages
    if hasattr(PC, "NB_LIVRES"): PC.NB_LIVRES = len(books)
    COMPTES.update(livres=len(books), audio=sum(b["audio"] for b in books))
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
    aut_nav = ('<h2 class="petit-titre">Par auteur</h2>\n<p class="liens cats">' + " ".join(f'<a href="{auth_slug[x]}.html">{E(x)} ({len(auths[x])})</a>' for x in sorted(auth_slug, key=lambda x: slugify(nom_court(x) + " " + x)))
               + '</p>\n<h2 class="petit-titre">Tous les livres, de A à Z</h2>\n')
    al = [b for b in books if b["audio"]]
    listing("livres/index.html", f"{len(books)} livres classiques à lire en ligne | Éditions Promet", "Tous les livres",
            f"{len(books)} livres classiques à lire en ligne sur PROMET, avec pour chacun le nombre de mots, le temps de lecture et la lisibilité. {len(al)} existent aussi en livre audio.",
            sorted(books, key=key), data, reg, cat_nav + aut_nav)
    for c, lst in cats.items():
        tot = sum(data.get(x["id"], {}).get("lecture_min", 0) for x in lst)
        short = min((x for x in lst if x["id"] in data), key=lambda x: data[x["id"]]["mots"], default=None)
        lab = CAT_TITRE.get(c, c)
        intro = f"Les {len(lst)} livres « {E(c)} » de PROMET, à lire en ligne ou en PDF."
        if short: intro += f" Le plus court, <a href=\"{short['slug']}.html\">{E(short['title'])}</a>, se lit en {duree(data[short['id']]['lecture_min'])}."
        intro += f" Lire toute la catégorie demanderait environ {duree(tot)}. <a href=\"index.html\">Toutes les catégories</a>."
        mot = "livres" if "classique" in lab.lower() else "classiques"
        listing(f"livres/{cat_slug[c]}.html", PC.fit([f"{lab} : {len(lst)} {mot} à lire en ligne | Promet", f"{lab} : {len(lst)} {mot} à lire en ligne"], f"{lab} : {len(lst)} {mot}", 62),
                f"Livres : {c}", intro, sorted(lst, key=key), data, reg,
                desc=desc_liste(f"{lab} : {len(lst)} {mot} à lire en ligne ou en PDF, dont ", [x["title"] for x in sorted(lst, key=lambda x: -(x["id"] in demandees))][:6], " Premier livre offert."))
    for a, s in auth_slug.items():
        lst = sorted(auths[a], key=lambda x: data.get(x["id"], {}).get("mots", 0))
        tot = sum(data.get(x["id"], {}).get("mots", 0) for x in lst)
        intro = f"Les {len(lst)} livres {E(de(a))} sur PROMET, du plus court au plus long"
        intro += f" : {nb(tot)} mots au total, soit environ {duree(tot / 230)} de lecture." if tot else "."
        x = PM.auteurs().get(a)
        extra = ""
        if x:
            byid_ = {y["id"]: y for y in books}
            lien_ = lambda m: f'<a href="{byid_[int(m[1])]["slug"]}.html">{E(byid_[int(m[1])]["title"])}</a>'
            extra = f'<div class="redac"><section><h2>Qui est {E(a)} ?</h2><p>{E(x["bio"])}</p></section>\n<section><h2>Par quel livre commencer ?</h2><p>{re.sub(r"{(\d+)}", lien_, E(x["commencer"]))}</p>{sources_ligne(x.get("sources"))}</section></div>\n<h2>Tous ses livres sur PROMET</h2>\n'
        rp = reperes(lst, data)
        if rp:   # les repères chiffrés viennent avant la liste des livres
            fin_ = '<h2>Tous ses livres sur PROMET</h2>\n'
            extra = (extra[:-len(fin_)] if extra.endswith(fin_) else extra) + f'<h2>{E(a)} en chiffres</h2>\n{rp}' + fin_
        cands = ([f"{a} : ses {len(lst)} livres à lire en ligne, par où commencer", f"{a} : ses livres et par où commencer"] if x
                 else [f"{a} : ses {len(lst)} livres à lire en ligne et en PDF | Promet", f"{a} : ses {len(lst)} livres à lire en ligne et en PDF", f"{a} : ses {len(lst)} livres à lire en ligne"])
        if not x and len(lst) < 3: MAIGRES.add(f"livres/{s}.html")
        listing(f"livres/{s}.html", PC.fit(cands, f"{a} : ses livres", 62),
                f"{a} : ses livres", intro, lst, data, reg, extra, robots="noindex, follow" if not x and len(lst) < 3 else None,
                desc=desc_liste(f"Les {len(lst)} livres {de(a)} à lire en ligne ou en PDF : ", [y["title"] for y in sorted(lst, key=lambda y: -(y["id"] in demandees))], " Premier livre offert."))
    du = sorted(m for i, m in durees_audio().items() if any(x["id"] == i for x in al))
    faq_a = [("Ces livres audio sont-ils vraiment gratuits ?", "Oui. Chaque livre audio de cette page s’écoute en entier dans le navigateur, sans compte et sans paiement."),
             ("Faut-il s’inscrire pour écouter ?", "Non. Un compte gratuit sert seulement, dans l’application PROMET, à reprendre l’écoute là où vous l’avez laissée et à lire le texte en même temps."),
             ("Combien de temps durent ces livres audio ?", (f"De {duree(du[0])} à {duree(du[-1])}. {sum(m < 60 for m in du)} durent moins d’une heure, {sum(60 <= m < 180 for m in du)} entre une et trois heures, {sum(m >= 180 for m in du)} plus de trois heures. " if du else "") + "La durée affichée est mesurée sur le fichier."),
             ("Qui lit ces livres audio ?", "Des voix de synthèse des Éditions Promet. Chaque enregistrement est contrôlé par transcription automatique avant publication.")]
    listing("livres/livres-audio.html", f"Livres audio gratuits : {len(al)} classiques en version intégrale", "Livres audio gratuits",
            f"{len(al)} livres audio à écouter en entier, gratuitement et sans inscription" + (f" : {duree(sum(du))} d’écoute au total" if du else "") + ". Lus par des voix de synthèse, classés du plus court au plus long, avec la durée mesurée sur le fichier.",
            sorted(al, key=lambda x: durees_audio().get(x["id"], 9999)), data, reg, audio=True,
            desc=f"{len(al)} livres audio gratuits à écouter en entier, sans inscription" + (f" : {duree(sum(du))} d’écoute, de {duree(du[0])} à {duree(du[-1])}" if du else "") + ". Des classiques lus par des voix de synthèse.",
            apres='<section class="faq"><h2>Questions fréquentes</h2>\n' + "".join(f'<details><summary>{E(q)}</summary><p>{E(r_)}</p></details>\n' for q, r_ in faq_a) + '</section>\n')
    PS.QUOI_LIRE[:] = PL.generate(books, data, reg)
    PS.generate(books, data, pct, contenus, textes, cats, auths, cat_slug, auth_slug, reg)
    PC.generate_hors_catalogue(books, data, reg)
    PM.generate(books, data, contenus, textes, reg)
    page_gratuits(books, data, textes, reg)
    hors = {f"livres/{b['slug']}.html" for b in books if b["id"] in SANS_INDEX} | MAIGRES
    PS.sitemaps_robots_llms(books, [x for x in reg if x not in hors], save_lastmod(reg))
    print(len(reg), "pages générées")

if __name__ == "__main__":
    main()
