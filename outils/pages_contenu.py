"""Pages rédigées : sous-pages d'œuvre, textes courts (poèmes, fables), œuvres hors catalogue.
Le contenu vient de seo/contenu/ et n'est utilisé que s'il a passé outils/verifier_contenu.py
(seo/contenu/valide.json liste les fichiers validés avec leur empreinte)."""
import json, os, re, glob, hashlib
from commun import *

CONTENU = os.path.join(ROOT, "seo", "contenu")
SOURCES = os.path.join(ROOT, "seo", "sources")

def valides():
    f = os.path.join(CONTENU, "valide.json")
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}

def empreinte(path):
    return hashlib.sha1(open(path, "rb").read()).hexdigest()[:16]

def ok(path, V):
    rel = os.path.relpath(path, CONTENU)
    return V.get(rel) == empreinte(path)

def load_contenus(books):
    V, out = valides(), {}
    for f in glob.glob(os.path.join(CONTENU, "oeuvres", "*.json")):
        if ok(f, V): c = json.load(open(f, encoding="utf-8")); out[int(c["id"])] = c
    return out

def load_textes(books):
    """{id recueil: [texte, …]} ; chaque texte = json rédigé + vers/texte source."""
    V, out = valides(), {}
    for f in sorted(glob.glob(os.path.join(CONTENU, "textes", "*", "*.json"))):
        if not ok(f, V): continue
        c = json.load(open(f, encoding="utf-8"))
        src = os.path.join(SOURCES, "textes", str(c["recueil"]), c["slug"] + ".txt")
        if not os.path.exists(src): continue
        c["texte"] = open(src, encoding="utf-8").read().strip("\n")
        r = c["recueil"]
        out.setdefault(int(r) if str(r).isdigit() else str(r), []).append(c)
    for v in out.values(): v.sort(key=lambda x: x.get("ordre", 0))
    return out

def oeuvre_cache(book_id):
    f = os.path.join(CACHE, "oeuvres", f"{book_id}.json")
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else None

EXCL = re.compile(r"^(\(début\)|\(texte\)|notes?\b|table\b|index\b)", re.I)

def table_chapitres(book_id):
    d = oeuvre_cache(book_id)
    if not d or not d["promet"]: return []
    return [re.sub(r"\s*\(?[¹²³⁴⁵⁶⁷⁸⁹⁰]+\)?", "", re.sub(r"\s+", " ", c["titre"])).strip() for c in d["chapitres"] if c["page"] is not None and not EXCL.match(c["titre"])]

PARATEXTE = re.compile(r"\W*(préface|introduction|avant-propos|notice|avertissement|avis\b|dédicace|personnages|à |a (?:mon|ma|m\.|monsieur|madame|monseigneur)|\(?a mons|au |aux |épître|préambule|vie de|de la vie et|argument|un mot|l’auteur de|note|table|biographie|étude sur|lettre à m|prologue de l|réflexions prélim|aperçu)", re.I)
# relu à la main le 29/12/2026 : préface, épigraphe, sommaire ou titre collé au texte, liste de personnages, OCR fautif
# Le texte trouvé est une préface, une dédicace ou un résumé, pas les premières lignes de l’œuvre (relu à la main) : aucun extrait.
INCIPIT_JAMAIS = {27, 29, 34, 45, 68, 165, 170, 210, 217, 252, 288, 315, 317, 332, 333, 340, 357, 372, 373, 377, 382, 393, 417, 423, 466, 479, 500, 525, 529, 541, 542, 563, 600, 620, 629, 636, 687, 689, 692, 719, 722, 734, 747, 761, 787, 791, 804, 828}
INCIPIT_NON = {27, 29, 34, 45, 68, 165, 170, 177, 180, 183, 188, 191, 194, 210, 215, 217, 220, 230, 252, 272, 277, 288, 289, 301, 305, 315, 317, 324, 327, 332, 333, 340, 345, 357, 371, 372, 373, 374, 377, 381, 382, 384, 386, 393, 394, 400, 417, 423, 425, 426, 429, 457, 466, 479, 492, 494, 500, 523, 525, 526, 529, 539, 541, 542, 548, 550, 558, 563, 572, 587, 592, 596, 600, 608, 617, 620, 625, 629, 636, 651, 653, 660, 686, 687, 689, 692, 699, 703, 719, 722, 728, 734, 747, 757, 761, 768, 776, 787, 791, 802, 804, 823, 828}

def _debut(texte, titre):
    """Premières phrases d'un chapitre, sans ses titres ; None si l'extraction n'est pas propre."""
    lines = [l.strip() for l in texte.split("\n") if l.strip()]
    mots_titre = set(re.findall(r"\w+", titre.lower()))
    k = 0
    while k < min(14, len(lines)):
        l = lines[k]; mots = re.findall(r"\w+", l.lower())
        haut = not re.search(r"[a-zà-ÿ]{2}", l)
        dans_titre = mots and all(w in mots_titre for w in mots) and len(mots) <= 12
        numero = re.fullmatch(r"\W*(chapitre|livre|partie|acte|scène|tome|§)?\W*([ivxl]+|\d+|premi[èe]re?|ier)?\W*(partie)?\W*", l, re.I)
        if haut or dans_titre or numero: k += 1
        else: break
    t = re.sub(r"\s+", " ", " ".join(lines[k:k + 40])).strip()
    t = re.sub(r"\[\d+\]|\(\d+\)|[¹²³⁴⁵⁶⁷⁸⁹⁰]+", "", t)
    t = re.sub(r"(\w)- (?=[a-zà-ÿ])", r"\1-", t)
    out = ""
    for s in re.findall(r".+?[.!?…](?:\s*»)?(?:\s|$)", t):
        n = len((out + s).split())
        if n > 90 and (out or n > 130): break
        out += s
    out = out.strip()
    if len(out.split()) < 25: return None
    if not re.match(r"[«—–-]?\s*[A-ZÀ-ÖØ-ÞŒÆ]", out): return None
    if re.search(r"\d{5,}|[|=_*#<>]|\bp\. ?\d|\.{4,}|\b[A-ZÀ-Þ]{3,}\b.*\b[A-ZÀ-Þ]{3,}\b", out): return None
    if any(1000 > int(x) or int(x) > 1999 for x in re.findall(r"\b\d{3,4}\b", out)): return None
    if out.count("«") < out.count("»"): return None
    return out

def _incipit_strict(book_id):
    """Règle d'origine (la plus prudente)."""
    d = oeuvre_cache(book_id)
    if not d or not d["promet"]: return None
    for c in d["chapitres"]:
        if EXCL.match(c["titre"]) or re.match(r"(préface|introduction|avant-propos|notice|avertissement|dédicace|personnages|à |au |épître)", c["titre"], re.I): continue
        lines = c["texte"].split("\n")
        k = 0
        while k < min(8, len(lines)) and (lines[k].isupper() or len(lines[k].split()) < 6 or not re.search(r"[a-zà-ÿ]", lines[k])): k += 1
        t = re.sub(r"\s+", " ", " ".join(lines[k:k + 30])).strip()
        t = re.sub(r"\[\d+\]|\(\d+\)|[¹²³⁴⁵⁶⁷⁸⁹⁰]+", "", t)
        sent = re.findall(r".+?[.!?…](?:\s|$)", t)
        out = ""
        for s in sent:
            if len((out + s).split()) > 90: break
            out += s
        out = out.strip()
        if len(out.split()) < 25 or re.search(r"\d{3,}", out) or not out[0].isupper(): return None
        return out
    return None

def incipit(book_id):
    """Premières phrases du texte (verbatim), si le découpage est fiable."""
    r = _incipit_strict(book_id)
    if book_id in INCIPIT_JAMAIS: return None
    if r or book_id in INCIPIT_NON: return r
    d = oeuvre_cache(book_id)
    if not d or not d["promet"]: return None
    for c in d["chapitres"]:
        if EXCL.match(c["titre"]) or PARATEXTE.match(c["titre"]) or len(c["texte"].split()) < 40: continue
        return _debut(c["texte"], c["titre"])   # on ne saute jamais un vrai chapitre : ce ne serait plus le début
    return None

# ---------- sous-pages d'une œuvre ----------
SUB_TYPES = [  # (slug, libellé, clé de contenu requise)
    ("resume", "Résumé", "resume"),
    ("resume-par-chapitre", "Résumé détaillé", "chapitres"),
    ("personnages", "Personnages", "personnages"),
    ("themes-et-analyse", "Thèmes et analyse", "themes"),
    ("citations", "Citations", "citations"),
    ("fiche-bac", "Fiche bac", "fiche_bac"),
    ("quiz", "Quiz", "quiz"),
    ("contexte-et-auteur", "Contexte et auteur", "contexte"),
]

ESSAI = {"Philosophie", "Essai", "Politique", "Économie", "Science", "Psychologie", "Histoire", "Stratégie", "Spiritualité"}
def essai(b, c):
    return c.get("genre_essai", b.get("category") in ESSAI and not re.search(r"dialogue|entretien|conte|roman|nouvelle|théâtre|tragédie|comédie", c.get("genre", ""), re.I))

def subpages(b, c):
    out = []
    for s, lab, k in SUB_TYPES:
        if s == "personnages" and essai(b, c): lab = "Figures citées"
        if c.get(k): out.append((s, lab, lambda b, c, d, reg, s=s: render_sub(b, c, d, reg, s)))
    for x in c.get("explications", []):
        out.append((f"explication-lineaire-{x['slug']}", f"Explication linéaire : {x['titre']}",
                    lambda b, c, d, reg, x=x: render_sub(b, c, d, reg, "explication-lineaire-" + x["slug"], x)))
    if c.get("lire_en_ligne", True) and lire_en_ligne_chap(b["id"]):
        out.append(("lire-en-ligne", "Lire en ligne (début)", lambda b, c, d, reg: render_sub(b, c, d, reg, "lire-en-ligne")))
    if b.get("audio"):
        out.append(("livre-audio", "Livre audio", lambda b, c, d, reg: render_sub(b, c, d, reg, "livre-audio")))
    return out

def subpages_legeres(b, lire):
    """Œuvre sans fiche rédigée : livre audio (toujours s'il existe) et début en ligne (œuvres les plus demandées)."""
    out = []
    ch = lire_en_ligne_chap(b["id"]) if lire and b["id"] not in DEBUT_DOUTEUX else None
    if ch and len(ch["texte"].split()) >= 500:
        out.append(("lire-en-ligne", "Lire en ligne (début)", lambda b, c, d, reg: render_sub(b, c, d, reg, "lire-en-ligne")))
    if b.get("audio"):
        out.append(("livre-audio", "Livre audio", lambda b, c, d, reg: render_sub(b, c, d, reg, "livre-audio")))
    return out

# le découpage de ces éditions commence par une préface, une notice ou un autre chapitre que le premier : pas de page « lire en ligne »
DEBUT_DOUTEUX = {196, 206, 336, 367, 371, 447, 449, 541, 619, 620}
DEBUT_EST_CHAPITRE_1 = {447}   # la section « (début) » de ces éditions est le chapitre I lui-même, sans préface
LEGERES = {}   # {id: sous-pages} pour les œuvres sans fiche rédigée, rempli par seo.py

def lire_en_ligne_chap(book_id):
    d = oeuvre_cache(book_id)
    if not d or not d["promet"]: return None
    if book_id in DEBUT_EST_CHAPITRE_1: return {**d["chapitres"][0], "titre": "I"}
    for c in d["chapitres"]:
        if EXCL.match(c["titre"]) or re.match(r"\W*((?:\w+ )?préface|(?:\w+ )?placet|introduction|avant-propos|notice|avertissement|dédicace|une comédie a|une comédie à propos|le roman »|à madame\b|à monseigneur|argument|vie de saint|avis\b|un mot de|quelques réflexions|lettre modérée)", c["titre"], re.I): continue
        if len(c["texte"].split()) < 150: continue
        return c
    return None

def sans_titre(ps, titre):
    """Retire les premiers paragraphes qui ne font que répéter le titre du chapitre."""
    n = lambda x: re.sub(r"\W+", " ", x.lower()).strip()
    while len(ps) > 1 and n(ps[0]) in n(titre): ps = ps[1:]
    if re.fullmatch(r"\W*[IVXL]+\W*", titre): ps = [re.sub(r"^\W*[IVXL]+\W+(?=[A-ZÀ-Ý«—])", "", ps[0], count=1)] + ps[1:]
    t = n(titre)
    if len(t) > 6 and n(ps[0]).startswith(t):   # titre collé au premier paragraphe
        m = re.match(r"\W*" + r"\W+".join(re.escape(w) for w in t.split()) + r"[\s.:—-]*", ps[0], re.I)
        if m and ps[0][m.end():m.end() + 1].isupper(): ps = [ps[0][m.end():]] + ps[1:]
    return ps

def sources_html(src, phrase="Dates, faits biographiques et adaptations vérifiés dans :"):
    """Sources consultées pour les faits extérieurs au texte (dates, biographie, adaptations)."""
    if not src: return ""
    return (f'<section><h2>Sources</h2><p>{phrase}</p><ul class="puces">'
            + "".join(f'<li><a href="{E(x["url"])}" rel="noopener">{E(x["titre"])}</a></li>' for x in src) + '</ul></section>\n')

def paras(lst):
    return "".join(f"<p>{inline(x)}</p>\n" for x in (lst if isinstance(lst, list) else [lst]))

def inline(s):
    """Échappe, puis met les citations « … » en <q> (elles ont été vérifiées mot pour mot)."""
    s = E(s)
    return re.sub(r"«\s*(.+?)\s*»", r"<q>\1</q>", s)

TITRES = {  # candidats du plus complet au plus court ; le premier qui tient en 66 caractères gagne
    "resume": ["{t} : résumé complet et résumé court", "{t} : résumé complet", "Résumé : {t}"],
    "resume-par-chapitre": ["{t} : résumé {u}", "Résumé {u} : {t}"],
    "personnages": ["{t} : liste des personnages et analyse", "{t} : les personnages", "Personnages : {t}"],
    "themes-et-analyse": ["{t} : thèmes principaux et analyse", "{t} : thèmes et analyse", "Analyse : {t}"],
    "citations": ["{t} : citations vérifiées et commentées", "{t} : citations commentées", "Citations : {t}"],
    "fiche-bac": ["{t} : fiche bac (problématiques, sujets)", "{t} : fiche de lecture bac", "Fiche bac : {t}"],
    "quiz": ["Quiz sur {t} : {n} questions pour réviser", "Quiz sur {t} ({n} questions)", "Quiz : {t}"],
    "contexte-et-auteur": ["{t} : contexte historique et auteur", "{t} : contexte et auteur", "Contexte : {t}"],
    "lire-en-ligne": ["{t} : lire le début en ligne gratuitement", "{t} : lire en ligne", "Lire {t} en ligne"],
    "livre-audio": ["{t} : livre audio gratuit en français", "{t} : livre audio gratuit", "{t} en livre audio"],
}

CRUMB = {"resume": "Résumé", "resume-par-chapitre": "Résumé détaillé", "personnages": "Personnages", "themes-et-analyse": "Thèmes et analyse",
         "citations": "Citations", "fiche-bac": "Fiche bac", "quiz": "Quiz", "contexte-et-auteur": "Contexte et auteur",
         "lire-en-ligne": "Lire en ligne", "livre-audio": "Livre audio"}

def fit(cands, fallback, n=66):
    for c in cands:
        if len(c) <= n: return c
    return fallback if len(fallback) <= 70 else trunc(fallback, 66)

def unite_de(c):
    """L'unité réelle du résumé détaillé, lue sur la forme majoritaire des titres (jamais sur un mot isolé)."""
    formes = [("chapitre par chapitre", r"\b(chapitre|article)\s+[IVXLC\d]"), ("scène par scène", r"\bscène\s+([IVXLC\d]|dernière)"),
              ("lettre par lettre", r"^lettres?\s"), ("par groupes de lettres", r"\blettres\s+\d+\s+à\s"),
              ("soir par soir", r"^\w+\s+soir\b"), ("partie par partie", r"^(partie\s+\d|parodos|exodos|stasimon|épisode|\w+\s+(épisode|stasimon))")]
    titres = [ch.get("titre", "").split("—")[0].strip() for ch in c.get("chapitres", [])]
    for unite, motif in formes:
        if titres and sum(bool(re.search(motif, t, re.I)) for t in titres) * 2 > len(titres): return unite
    return "étape par étape"
NOMS_UNITE = {"scène par scène": ("scènes", 1), "lettre par lettre": ("lettres", 1), "par groupes de lettres": ("étapes", 1), "soir par soir": ("soirs", 0),
              "partie par partie": ("parties", 1), "étape par étape": ("étapes", 1), "chapitre par chapitre": ("chapitres", 0)}
H1 = {
    "resume": "Résumé {dt}", "resume-par-chapitre": "{t} : résumé {u}", "personnages": "Les personnages {dt}",
    "themes-et-analyse": "{t} : thèmes et analyse", "citations": "Citations {dt}", "fiche-bac": "{t} : fiche bac",
    "quiz": "Quiz : {t}", "contexte-et-auteur": "{t} : contexte et auteur", "lire-en-ligne": "Lire {t} en ligne",
    "livre-audio": "{t} en livre audio",
}

AUDIOS = []   # rempli par seo.py : tous les livres qui ont un livre audio

def faq_audio(tc, d, reel, langue):
    out = [(f"Où écouter {tc} gratuitement ?", f"Sur cette page : le lecteur donne accès au livre audio complet, {langue}, sans inscription. Dans l’application PROMET, l’écoute reprend là où vous l’avez laissée.")]
    if reel: out.append((f"Combien de temps dure le livre audio {de_titre(tc)} ?", f"{duree(d['ecoute_min'])} en version intégrale."))
    out.append(("Qui lit ce livre audio ?", "Une voix de synthèse française des Éditions Promet. L’enregistrement est contrôlé par transcription automatique avant publication." if langue == "en français" else "Une voix de synthèse des Éditions Promet. L’enregistrement est contrôlé par transcription automatique avant publication."))
    return out

def render_sub(b, c, d, reg, kind, x=None, base="livres"):
    t, a, slug = b["title"], b["author"], b["slug"]
    tc = c.get("titre_court") or re.split(r" ou l’| ou le | ou la | — ", t)[0]
    p = Page(f"{base}/{slug}/{kind}.html")
    hub_url = f"{SITE}/{base}/{slug}.html"
    unite = unite_de(c)
    court = ""
    if kind.startswith("explication-lineaire-"):
        h1 = f"{x['titre'].replace(' : ', ', ')} : explication linéaire"
        h1 = h1 if h1.lower().startswith(tc.lower()) else f"{tc}, {h1[0].lower() + h1[1:] if re.match(r'(Acte|Scène|Chapitre|Lettre|Le |La |Les |L’)', h1) else h1}"
        cut = lambda s: s.split(" : ")[0].split(" — ")[0]
        court = cut(x["titre"])
        if sum(cut(y["titre"]) == court for y in c.get("explications", [])) > 1:  # libellé court ambigu
            reste = re.sub(r"\s*\(.*?\)", "", x["titre"]).split(" : ", 1)[-1].split()
            mots = []
            for w in reste:
                if len(" ".join(mots + [w])) > 28: break
                mots.append(w)
            while mots and mots[-1].lower() in ("à", "a", "au", "aux", "de", "du", "des", "d’", "un", "une", "le", "la", "les", "l’", "et", "dans", "en", "sur"):
                mots.pop()
            court = f"{court}, {' '.join(mots)}"
        court = court[0].lower() + court[1:] if (court[:4] in ("Acte", "Scèn", "Chap", "Lett") or re.match(r"(Le|La|Les|L’|Un|Une) ", court + " ") or court.startswith("L’")) else court
        if len(h1) > 95: h1 = f"{tc}, {court} : explication linéaire"
        title = fit([f"{tc}, {court} : explication linéaire", f"{tc} {court} : explication linéaire", f"{court} : explication linéaire ({tc})"], f"Explication linéaire : {court}", 70)
    else:
        h1 = H1[kind].format(t=tc, u=unite, dt=de_titre(tc))
        title = fit([v.format(t=tc, n=len(c.get("quiz", [])), u=unite) for v in TITRES[kind]], h1)
        if kind == "personnages" and essai(b, c):
            h1 = f"{tc} : les figures et exemples cités"; title = fit([f"{tc} : figures et exemples cités", h1], h1)
    seo = (c.get("seo") or {}).get(kind, {})
    title = seo.get("title", title); desc_override = seo.get("description")
    cr = [("Accueil", SITE + "/"), ("Tous les livres", SITE + "/livres/index.html") if base == "livres" else ("Bac de français", SITE + "/bac-francais-2027.html"),
          (tc, hub_url), (("Figures citées" if kind == "personnages" and essai(b, c) else CRUMB.get(kind)) or (f"Explication linéaire ({court})" if kind.startswith("explication") else h1), p.url)]
    body, lds, intro = "", [], ""
    cta_kind = "audio" if b.get("audio") else "livre"
    cta = app_link(b["id"], slug, cta_kind) if b.get("id") else (b.get("lien_app") or f"{SITE}/app.html?src=seo&p={slug}")
    cta_label = ((f"Écouter {tc} dans PROMET" if len(tc) <= 28 else "Écouter le livre audio dans PROMET") if b.get("audio")
                 else (f"Lire {tc} dans PROMET" if len(tc) <= 30 else "Lire le livre dans PROMET")) if b.get("id") else "Découvrir les classiques sur PROMET"
    if kind == "resume":
        intro = c.get("resume_court", "")
        if c.get("these_plan"): body += f'<section><h2>Thèse et plan {E(de_titre(tc))}</h2>{paras(c["these_plan"])}</section>\n'
        body += f'<section><h2>' + (f"Que dit {E(tc)} ? Le résumé complet" if essai(b, c) else f"Que raconte {E(tc)} ? Le résumé complet") + f'</h2>{paras(c["resume"])}</section>\n'
        if c.get("chapitres"): body += f'<p class="liens"><a href="resume-par-chapitre.html">Le résumé chapitre par chapitre →</a></p>\n'
    elif kind == "resume-par-chapitre":
        nch = [ch for ch in c["chapitres"] if not re.match(r"(préface|avant-propos|notice|introduction|liste des personnages|personnages|épître|dédicace|à |au )", ch["titre"], re.I)]
        if unite == "scène par scène": nch = [ch for ch in nch if not ch["titre"].lower().startswith("prologue")] or nch
        nom, fem = NOMS_UNITE[unite]; e = "e" if fem else ""
        intro = f"{tc} {unite}, en {len(nch)} {nom} résumé{e}s dans l’ordre du texte, chacun{e} avec une citation tirée de l’œuvre." + (" En bref : " + c["resume_court"] if c.get("resume_court") else "")
        body += '<nav class="toc"><ol>' + "".join(f'<li><a href="#ch{k+1}">{E(ch["titre"])}</a></li>' for k, ch in enumerate(c["chapitres"])) + '</ol></nav>\n'
        for k, ch in enumerate(c["chapitres"]):
            body += f'<section id="ch{k+1}"><h2>{E(ch["titre"])}</h2>{paras(ch["resume"])}'
            if ch.get("citation"): body += f'<blockquote><p>{E(ch["citation"])}</p></blockquote>'
            body += '</section>\n'
    elif kind == "personnages":
        intro = c.get("personnages_intro", "")
        body += '<table class="faits"><caption>Personnages principaux</caption><tr><th scope="col">Personnage</th><th scope="col">Rôle</th></tr>' + "".join(
            f'<tr><td><a href="#{slugify(pp["nom"])}">{E(pp["nom"])}</a></td><td>{E(pp["role"])}</td></tr>' for pp in c["personnages"]) + '</table>\n'
        for pp in c["personnages"]:
            body += f'<section id="{slugify(pp["nom"])}"><h2>{E(qui_est(pp["nom"]))}</h2>{paras(pp["description"])}'
            if pp.get("citation"): body += f'<figure class="citation"><blockquote><p>{E(pp["citation"])}</p></blockquote>' + (f'<figcaption>{E(pp["citation_source"])}</figcaption>' if pp.get("citation_source") else "") + '</figure>'
            body += '</section>\n'
    elif kind == "themes-et-analyse":
        intro = c.get("analyse_intro", "")
        for th in c["themes"]:
            body += f'<section><h2>{E(th["titre"])}</h2>{paras(th["texte"])}'
            for q in th.get("citations", []): body += f'<blockquote><p>{E(q)}</p></blockquote>'
            body += '</section>\n'
    elif kind == "citations":
        intro = f"{len(c['citations'])} citations {de_titre(tc)}, recopiées mot pour mot depuis le texte original et situées dans l’œuvre."
        for q in c["citations"]:
            body += f'<figure class="citation"><blockquote><p>{E(q["texte"])}</p></blockquote><figcaption>{E(q.get("chapitre", ""))}</figcaption>'
            if q.get("contexte"): body += f'<p>{inline(q["contexte"])}</p>'
            body += '</figure>\n'
    elif kind == "fiche-bac":
        fb = c["fiche_bac"]
        intro = fb.get("intro", "")
        bac = bac_de(b)   # seul l'intitulé officiel du programme (pages_site.BAC_2027) est affiché
        if bac: body += f'<p class="encadre"><strong>Bac de français 2027 :</strong> {E(bac[0])}, parcours {E(bac[1]) if "«" in bac[1] else "« " + E(bac[1].strip("“”")) + " »"}</p>\n'
        if fb.get("problematiques"): body += '<section><h2>Quelles problématiques pour le bac ?</h2><ul class="puces">' + "".join(f"<li>{inline(q)}</li>" for q in fb["problematiques"]) + '</ul></section>\n'
        for ax in fb.get("axes", []):
            body += f'<section><h2>{E(ax["titre"])}</h2><ul class="puces">' + "".join(f"<li>{inline(q)}</li>" for q in ax["arguments"]) + '</ul></section>\n'
        if fb.get("sujets"): body += '<section><h2>Sujets de dissertation possibles</h2><ol>' + "".join(f"<li>{inline(q)}</li>" for q in fb["sujets"]) + '</ol></section>\n'
        if fb.get("oeuvres_en_echo"): body += '<section><h2>Œuvres à mettre en relation</h2><ul class="puces">' + "".join(f"<li>{inline(q)}</li>" for q in fb["oeuvres_en_echo"]) + '</ul></section>\n'
    elif kind == "quiz":
        intro = f"{len(c['quiz'])} questions à choix multiple pour vérifier que vous avez bien lu {tc}. Les réponses s’affichent dès que vous cliquez."
        body += '<form class="quiz" onsubmit="return false">'
        for k, q in enumerate(c["quiz"]):
            body += f'<fieldset data-bonne="{q["bonne"]}"><legend>{k+1}. {E(q["q"])}</legend>' + "".join(
                f'<label><input type="radio" name="q{k}" value="{j}"> {E(o)}</label>' for j, o in enumerate(q["choix"])) + f'<p class="expl" hidden>{inline(q["explication"])}</p></fieldset>'
        body += '<p class="score" aria-live="polite"></p></form>\n'
        body += QUIZ_JS
        lds.append({"@context": "https://schema.org", "@type": "Quiz", "name": h1, "about": {"@type": "Book", "name": t, "author": {"@type": "Person", "name": a}},
                    "educationalLevel": "Lycée", "inLanguage": "fr-FR", "hasPart": [
                        {"@type": "Question", "name": q["q"], "eduQuestionType": "Multiple choice",
                         "acceptedAnswer": {"@type": "Answer", "text": q["choix"][q["bonne"]]}} for q in c["quiz"]]})
    elif kind == "contexte-et-auteur":
        cx = c["contexte"]
        intro = cx.get("intro", "")
        for key, lab in (("auteur", f"Qui était {a} ?"), ("epoque", f"Dans quel contexte {tc} a-t-il été écrit ?"), ("reception", f"Comment {tc} a-t-il été reçu ?")):
            if cx.get(key): body += f'<section><h2>{E(cx.get(key + "_titre", lab))}</h2>{paras(cx[key])}</section>\n'
        body += sources_html(cx.get("sources"))
    elif kind.startswith("explication-lineaire-"):
        intro = x.get("situation", "")
        theatre = re.search(r"théâtre|comédie|drame|tragédie|proverbe", c.get("genre", ""), re.I)
        noms = {slugify(pp["nom"].split(",")[0]) for pp in c.get("personnages", [])} | {slugify(pp["nom"].split()[0]) for pp in c.get("personnages", [])} | {re.sub(r"^(le|la|les|l)-", "", slugify(pp["nom"].split(",")[0])) for pp in c.get("personnages", [])}
        def locuteur(l):
            brut = l.strip(); l = brut.rstrip(".")
            if theatre and (re.fullmatch(r"\([^()]*\)\s*:?", l) or re.fullmatch(r"[A-ZÀ-ÖØ-ÞŒÆ][A-ZÀ-ÖØ-ÞŒÆ’' \-]+\s*(\([^()]*\))?\s*:", l)): return True
            if theatre and re.fullmatch(r"(Les|Le|La|Tous|Toutes) [A-ZÀ-ÖØ-ÞŒÆ]\w+( [A-ZÀ-ÖØ-ÞŒÆ]\w+)?", l): return True
            m = re.fullmatch(r"([^,]+), ([a-zàâéèêîôûç][^!?…»]*)", l)
            if theatre and m and slugify(m[1]) in noms and len(m[2].split()) <= 10 and (brut.endswith(".") or re.match(r"(\w+ant|à|seul|seule|bas|haut)\b", m[2])): return True
            return theatre and len(l.split()) <= 5 and not re.search(r"[,;:!?…»]$", l) and (l.isupper() or slugify(l) in noms or (slugify(l.split()[-1]) in noms and all(w[:1].isupper() or w in ("de","du","des","la","le","d’","l’") for w in l.split())) or l.startswith(("Le Chœur", "Le Choeur")))
        lis, n = [], 0
        for l in x["extrait"].split("\n"):
            if locuteur(l): lis.append(f'<li class="loc">{E(l)}</li>')
            else: n += 1; lis.append(f'<li value="{n}">{E(l)}</li>')
        body += '<section><h2>Le texte</h2><ol class="extrait lignes">' + "".join(lis) + '</ol></section>\n'
        if x.get("problematique"): body += f'<p class="encadre"><strong>Problématique :</strong> {inline(x["problematique"])}</p>\n'
        for k, m in enumerate(x.get("mouvements", [])):
            body += f'<section><h2>Mouvement {k+1}. {E(m["titre"])}</h2>' + (f'<p class="note">{E(m["lignes"])}</p>' if m.get("lignes") else "") + f'{paras(m["analyse"])}</section>\n'
        if x.get("grammaire"): body += f'<section><h2>Question de grammaire</h2>{paras(x["grammaire"])}</section>\n'
        if x.get("conclusion"): body += f'<section><h2>Conclusion</h2>{paras(x["conclusion"])}</section>\n'
        if x.get("ouverture"): body += f'<section><h2>Ouverture</h2>{paras(x["ouverture"])}</section>\n'
    elif kind == "lire-en-ligne":
        ch = lire_en_ligne_chap(b["id"])
        intro = f"Voici le début de {tc} {de(a)}, tel qu’il figure dans l’édition Promet. La suite se lit gratuitement avec un compte FREE ou à l’unité dans l’application."
        sys_import = __import__("texte")
        body += f'<section class="lecture"><h2>{E(re.sub(chr(10), " ", ch["titre"]))}</h2>' + "".join(f"<p>{E(pa)}</p>" for pa in sans_titre(sys_import.to_paragraphs(ch["texte"]), ch["titre"])[:80]) + '</section>\n'
        cta = app_link(b["id"], slug, "lecture"); cta_label = f"Lire la suite {de_titre(tc)}" if len(tc) <= 26 else "Lire la suite dans PROMET"
    elif kind == "livre-audio":
        reel = d.get("ecoute_reelle")
        langue = "en français" if b.get("audio_lang", b["lang"]) == "fr" else "en anglais"
        intro = f"Écoutez {tc} {de(a)} en livre audio gratuit, lu {langue} en version intégrale" + (f" ({duree(d['ecoute_min'])})" if reel else "") + ". L’écoute se lance ici, sans inscription ; l’application PROMET garde votre progression."
        body += f'<audio controls preload="none" src="{E(b["audio_url"])}" class="lecteur"></audio>\n'
        body += f'<p class="note">Lecture par voix de synthèse (chaîne Qwen3-TTS des Éditions Promet), contrôlée par transcription automatique. <a href="{p.rel("charte-editoriale.html")}">Notre méthode</a>. Enseignant ou CDI ? <a href="{p.rel("ressources-enseignants.html")}">Intégrez ce lecteur</a> dans votre ENT ou votre blog.</p>\n'
        if d or reel:
            rows = [("Durée d’écoute", duree(d["ecoute_min"]))] if reel else []
            if reel and d["ecoute_min"] >= 50: rows += [("À raison de 20 min par jour", f"{-(-d['ecoute_min'] // 20)} jours")]
            if d and b.get("audio_lang", b["lang"]) == b["lang"]: rows += [("Longueur du texte", f"{nb(d['mots'])} mots"), ("Lecture silencieuse", f"{duree(d['lecture_min'])} à 230 mots/min")]
            if rows: body += '<table class="faits"><caption>' + E(tc) + " à l’écoute</caption>" + "".join(f'<tr><th scope="row">{E(k)}</th><td>{E(v)}</td></tr>' for k, v in rows) + "</table>\n"
        body += f'<section><h2>De quoi parle {E(tc)} ?</h2><p>{E(c.get("resume_court") or b["synopsis"])}</p></section>\n'
        inc = incipit(b["id"]) if b.get("audio_lang", b["lang"]) == b["lang"] else None
        if inc: body += f'<section><h2>Les premières lignes</h2><blockquote class="incipit"><p>{E(inc)}</p></blockquote></section>\n'
        chs = [y for y in table_chapitres(b["id"]) if not slugify(t).startswith(slugify(y))]
        if chs and 2 < len(chs) <= 60: body += f'<section><h2>Sommaire</h2><ol class="sommaire">' + "".join(f"<li>{E(y)}</li>" for y in chs) + "</ol></section>\n"
        body += ('<section class="faq"><h2>Questions fréquentes</h2>' + "".join(f"<details><summary>{E(q_)}</summary><p>{E(r_)}</p></details>" for q_, r_ in faq_audio(tc, d, reel, langue)) + "</section>\n")
        lds.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q_, "acceptedAnswer": {"@type": "Answer", "text": r_}} for q_, r_ in faq_audio(tc, d, reel, langue)]})
        voisins = sorted([y for y in AUDIOS if y["id"] != b["id"]], key=lambda y: (y["author"] != a, y["category"] != b.get("category"), (y["id"] * 7919 + b["id"] * 104729) % 1009))[:8]
        if voisins: body += '<section><h2>Autres livres audio gratuits</h2><ul class="puces">' + "".join(f'<li><a href="{p.rel("livres/" + y["slug"] + "/livre-audio.html")}">{E(y["title"])}</a>, {E(y["author"])}</li>' for y in voisins) + f'</ul><p class="liens"><a href="{p.rel("livres/livres-audio.html")}">Tous les livres audio</a></p></section>\n'
        lds.append({"@context": "https://schema.org", "@type": "AudioObject", "name": f"{t} (livre audio)", "contentUrl": b["audio_url"],
                    "encodingFormat": "audio/mpeg", "inLanguage": b.get("audio_lang", b["lang"]), "publisher": {"@id": ORG_ID},
                    **({"duration": iso_duree(d["ecoute_min"])} if d.get("ecoute_reelle") else {})})
        if c.get("video"):
            v = c["video"]
            lds.append({"@context": "https://schema.org", "@type": "VideoObject", "name": v["titre"], "description": v.get("description", ""),
                        "thumbnailUrl": v["miniature"], "uploadDate": v["date"], "embedUrl": f"https://www.youtube.com/embed/{v['id']}"})
            body += f'<p><a href="https://www.youtube.com/watch?v={E(v["id"])}">Voir la vidéo sur YouTube</a></p>\n'
    # FAQ propre à la sous-page (questions réelles)
    faq = sans_doublons((c.get("faq_pages") or {}).get(kind, []), body)
    if faq:
        body += '<section class="faq"><h2>Questions fréquentes</h2>' + "".join(f'<details><summary>{E(q["q"])}</summary><p>{inline(q["r"])}</p></details>' for q in faq) + '</section>\n'
        lds.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q["q"], "acceptedAnswer": {"@type": "Answer", "text": q["r"]}} for q in faq]})
    art = {"@context": "https://schema.org", "@type": "Article", "headline": h1, "inLanguage": "fr-FR", "url": p.url,
           "author": {"@type": "Organization", "name": "Rédaction Éditions Promet", "url": SITE + "/a-propos.html"},
           "publisher": {"@id": ORG_ID}, "dateModified": "%%MAJISO%%", "mainEntityOfPage": p.url,
           "about": {"@type": "Book", "name": t, "author": {"@type": "Person", "name": a}, "url": hub_url}}
    if base == "livres": art["image"] = f"{SITE}/couverture/{b['cover']}"
    if kind in ("fiche-bac", "quiz") or kind.startswith("explication"): art["@type"] = ["Article", "LearningResource"]; art["educationalLevel"] = "Lycée"
    desc = desc_override or trunc(intro or f"{h1} : fiche de la Rédaction Éditions Promet, rédigée à partir du texte original.", 155)
    h = p.head(title, desc, f"{SITE}/couverture/{b['cover']}" if base == "livres" else None, [org_ld(), art, crumbs_ld(cr)] + lds, "article")
    h += crumbs_html(cr, p.rel)
    h += f'<article class="redac"><h1>{E(h1)}</h1>\n<p class="sign">Rédaction Éditions Promet · mise à jour le <time datetime="%%MAJISO%%">%%MAJ%%</time></p>\n'
    if intro: h += f'<p class="reponse">{inline(intro)}</p>\n'
    h += identite(b, c, kind)
    body = sommaire_auto(body, kind)
    h += f'<aside class="cta-encart"><a class="bt" href="{E(cta)}">{E(cta_label)}</a><span>Compte FREE gratuit · sans abonnement</span></aside>\n'
    h += body
    h += f'<aside class="cta-fin"><h2>Lire {E(tc)} en entier</h2><p>' + ("Le texte intégral et le livre audio sont" if b.get("audio") else "Le texte intégral est") + f' sur PROMET : lecture dans le navigateur, progression synchronisée. Le compte FREE donne un livre à garder par mois ; sinon, le livre coûte 2,99 €.</p><a class="bt gros" href="{E(cta)}">{E(cta_label)}</a></aside>\n'
    h += '</article>\n'
    subs = subpages_hc(b, c) if base == "oeuvres" else (subpages(b, c) or LEGERES.get(b["id"], [])) if c else LEGERES.get(b["id"], [])
    h += f'<nav class="sous" aria-label="Autres fiches"><h2>Toutes les fiches sur {E(tc)}</h2><ul><li><a href="../{slug}.html">{E(tc)} : la fiche du livre</a></li>' + "".join(
        f'<li><a href="{s}.html"' + (' aria-current="page"' if s == kind else "") + f'>{E(lab)}</a></li>' for s, lab, _ in subs) + '</ul></nav>\n'
    write_page(p.path, h + p.foot((cta_label, cta)), reg)

_BAC = None
def bac_de(b):
    """(objet d'étude, parcours) si l'œuvre est au programme du bac 2027."""
    global _BAC
    if _BAC is None:
        import pages_site
        _BAC = {}
        for objet, lst in pages_site.BAC_2027:
            for _, titre, parcours, ref, _n in lst:
                if isinstance(ref, int): _BAC[ref] = (objet, parcours)
                elif isinstance(ref, str): _BAC[ref.split("/")[-1][:-5]] = (objet, parcours)
    return _BAC.get(b.get("id")) or _BAC.get(b.get("slug"))

def identite(b, c, kind):
    """Fiche d'identité courte en tête de chaque sous-page."""
    rows = [("Auteur", b["author"])]
    if c.get("date"): rows.append(("Date", c["date"]))
    if c.get("genre"): rows.append(("Genre", c["genre"]))
    bac = bac_de(b)
    if bac: rows.append(("Bac de français 2027", f"{bac[0]} · parcours « {bac[1].strip('« »')} »" if "«" not in bac[1] else f"{bac[0]} · parcours {bac[1]}"))
    return '<table class="faits identite">' + "".join(f'<tr><th scope="row">{E(k)}</th><td>{E(v)}</td></tr>' for k, v in rows) + '</table>\n'

def sommaire_auto(body, kind):
    """Sommaire cliquable si la page est longue (au moins 5 intertitres et 1 500 mots) et n'en a pas déjà un."""
    if 'class="toc"' in body: return body
    h2 = re.findall(r'<section([^>]*)><h2>(.*?)</h2>', body)
    mots = len(re.sub(r"<[^>]+>", " ", body).split())
    if len(h2) < 5 or mots < 1500: return body
    items, k = [], 0
    def add_id(m):
        nonlocal k
        k += 1
        attrs, titre = m.group(1), m.group(2)
        ident = re.search(r'id="([^"]+)"', attrs)
        if ident: i = ident.group(1); new = m.group(0)
        else: i = f"s{k}"; new = f'<section id="{i}"{attrs}><h2>{titre}</h2>'
        items.append((i, titre))
        return new
    body = re.sub(r'<section([^>]*)><h2>(.*?)</h2>', add_id, body)
    toc = '<nav class="toc" aria-label="Sommaire"><h2>Sommaire</h2><ol>' + "".join(f'<li><a href="#{i}">{t}</a></li>' for i, t in items) + '</ol></nav>\n'
    return toc + body

def _mots(s):
    return {w for w in re.findall(r"\w+", s.lower()) if len(w) > 3}

def sans_doublons(faq, body):
    """Retire de la FAQ les questions qui répètent un intertitre de la page."""
    titres = [_mots(re.sub(r"<[^>]+>", "", t)) for t in re.findall(r"<h2>(.*?)</h2>", body)]
    out = []
    for q in faq:
        m = _mots(q["q"])
        if m and any(t and len(m & t) / len(m | t) >= 0.6 for t in titres): continue
        out.append(q)
    return out

QUIZ_JS = '''<script>document.querySelectorAll(".quiz fieldset").forEach(f=>f.addEventListener("change",e=>{const b=f.dataset.bonne,v=e.target.value;f.querySelectorAll("label").forEach((l,i)=>{l.classList.toggle("bon",String(i)===b);l.classList.toggle("faux",String(i)===v&&v!==b)});f.querySelector(".expl").hidden=false;f.querySelectorAll("input").forEach(i=>i.disabled=true);f.dataset.ok=v===b?1:0;const fs=[...document.querySelectorAll(".quiz fieldset")],r=fs.filter(x=>x.dataset.ok!==undefined);document.querySelector(".quiz .score").textContent=r.length+" / "+fs.length+" répondues · "+r.filter(x=>x.dataset.ok==="1").length+" bonnes réponses"}))</script>\n'''

# ---------- textes courts (poèmes, fables) ----------
def textes_index_html(p, b, items):
    h = f'<section><h2>Les {len(items)} textes de {E(b["title"])} expliqués</h2><ol class="sommaire cols">'
    h += "".join(f'<li><a href="{b["slug"]}/{x["slug"]}.html">{E(x["titre"])}</a></li>' for x in items) + '</ol></section>\n'
    return h

def render_texte(b, x, prev, nxt, items, reg, base="livres"):
    rs = b["slug"]
    p = Page(f"{base}/{rs}/{x['slug']}.html")
    hub_url = f"{SITE}/{base}/{rs}.html"
    t = x["titre"]
    kind = x.get("type", "poème")
    title = x.get("seo_title") or fit([f"{t} ({nom_court(b['author'])}) : texte et analyse", f"{t} : texte et analyse", f"{t} ({nom_court(b['author'])})"], trunc(t, 66))
    desc = trunc(x.get("reponse_directe", ""), 155)
    cr = [("Accueil", SITE + "/"), ("Tous les livres", SITE + "/livres/index.html") if base == "livres" else ("Bac de français", SITE + "/bac-francais-2027.html"),
          (b["title"], hub_url), (t, p.url)]
    cta = app_link(b["id"], rs, "audio" if b.get("audio") else "livre") if b.get("id") else f"{SITE}/app.html?src=seo&p={rs}"
    cta_label = "Lire le recueil complet dans PROMET" if b.get("id") else "Découvrir les classiques sur PROMET"
    lds = [org_ld(), crumbs_ld(cr),
           {"@context": "https://schema.org", "@type": "CreativeWork", "name": t, "author": {"@type": "Person", "name": b["author"]},
            "isPartOf": {"@type": "Book", "name": b["title"], "url": hub_url}, "inLanguage": "fr", "genre": kind, "text": x["texte"][:5000]},
           {"@context": "https://schema.org", "@type": "Article", "headline": f"{t} : texte et analyse", "inLanguage": "fr-FR", "url": p.url,
            "author": {"@type": "Organization", "name": "Rédaction Éditions Promet", "url": SITE + "/a-propos.html"},
            "publisher": {"@id": ORG_ID}, "dateModified": "%%MAJISO%%"}]
    faq_v = sans_doublons(x.get("faq", []), "".join(f"<h2>{E(s['titre'])}</h2>" for s in x.get("explication", [])) + (f"<h2>Quelle est la morale de {E(t)}</h2>" if x.get("morale") else ""))
    if faq_v:
        lds.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q["q"], "acceptedAnswer": {"@type": "Answer", "text": q["r"]}} for q in faq_v]})
    h = p.head(title, desc, None, lds, "article")
    h += crumbs_html(cr, p.rel)
    h += f'<article class="redac"><h1>{E(t)}</h1>\n<p class="sign">{E(b["author"])} · {E(b["title"])}' + (f' · {E(x["section"])}' if x.get("section") and x["section"] != b["title"] else "") + f' · fiche mise à jour le <time datetime="%%MAJISO%%">%%MAJ%%</time></p>\n'
    h += f'<p class="reponse">{inline(x["reponse_directe"])}</p>\n'
    if x.get("faits"):
        h += '<table class="faits">' + "".join(f'<tr><th scope="row">{E(k)}</th><td>{E(v)}</td></tr>' for k, v in x["faits"]) + '</table>\n'
    nv, strophes = 0, []
    for st in re.split(r"\n\s*\n", x["texte"]):
        vs = []
        for v in st.split("\n"):
            if re.fullmatch(r"\s*([IVXL]+\.?|[.…\s]+|\*+)\s*", v) or (v.upper() == v and re.search(r"[A-ZÀ-Ý]{3}", v)):
                vs.append(f'<span class="hors">{E(v)}</span>'); continue   # numéro de partie, dédicace ou sous-titre en capitales : pas un vers
            nv += 1
            vs.append(f'<span class="v" data-n="{nv}">{E(v)}</span>' if nv % 5 == 0 else E(v))
        strophes.append("<p>" + "<br>".join(vs) + "</p>")
    h += f'<section><h2>Le texte intégral de « {E(t)} »</h2><div class="poeme">' + "".join(strophes) + '</div></section>\n'
    h += f'<aside class="cta-encart"><a class="bt" href="{E(cta)}">{E(cta_label)}</a><span>Compte FREE gratuit · sans abonnement</span></aside>\n'
    morale_placee = False
    for s in x.get("explication", []):
        enc = ""
        if x.get("morale") and not morale_placee and "morale" in s["titre"].lower():
            enc = f'<p class="encadre"><strong>La morale :</strong> {inline(x["morale"])}</p>'; morale_placee = True
        h += f'<section><h2>{E(s["titre"])}</h2>{enc}{paras(s["texte"])}</section>\n'
    if x.get("procedes"):
        h += '<section><h2>Les procédés à repérer</h2><table class="faits procedes"><tr><th scope="col">Procédé</th><th scope="col">Exemple</th><th scope="col">Effet</th></tr>' + "".join(
            f'<tr><td>{E(q["procede"])}</td><td>« {E(q["citation"])} »</td><td>{inline(q["effet"])}</td></tr>' for q in x["procedes"]) + '</table></section>\n'
    if x.get("morale") and not morale_placee: h += f'<section><h2>Quelle est la morale de « {E(t)} » ?</h2><p class="encadre">{inline(x["morale"])}</p></section>\n'
    if faq_v:
        h += '<section class="faq"><h2>Questions fréquentes</h2>' + "".join(f'<details><summary>{E(q["q"])}</summary><p>{inline(q["r"])}</p></details>' for q in faq_v) + '</section>\n'
    h += '</article>\n<nav class="suite" aria-label="Textes voisins">'
    if prev: h += f'<a href="{prev["slug"]}.html">← {E(prev["titre"])}</a>'
    if nxt: h += f'<a href="{nxt["slug"]}.html">{E(nxt["titre"])} →</a>'
    h += f'</nav>\n<p class="liens"><a href="../{rs}.html">Tous les textes de {E(b["title"])}</a></p>\n'
    write_page(p.path, h + p.foot((cta_label, cta)), reg)

def hc_book(slug):
    f = os.path.join(CONTENU, "hors-catalogue", slug + ".json")
    if not os.path.exists(f) or not ok(f, valides()): return None
    c = json.load(open(f, encoding="utf-8"))
    return {"id": None, "title": c["titre"], "author": c["auteur"], "slug": slug, "cover": None, "audio": False, "lang": "fr"}

def generate_textes(books, textes, reg):
    byid = {b["id"]: b for b in books}
    for rid, items in textes.items():
        b, base = (byid.get(rid), "livres") if isinstance(rid, int) else (hc_book(rid), "oeuvres")
        if not b: continue
        for k, x in enumerate(items):
            render_texte(b, x, items[k - 1] if k else None, items[k + 1] if k + 1 < len(items) else None, items, reg, base)

# ---------- œuvres hors catalogue de l'app (programme du bac) ----------
def generate_hors_catalogue(books, data, reg):
    V = valides()
    for f in sorted(glob.glob(os.path.join(CONTENU, "hors-catalogue", "*.json"))):
        if not ok(f, V): continue
        c = json.load(open(f, encoding="utf-8"))
        b = {"id": None, "title": c["titre"], "author": c["auteur"], "slug": c["slug"], "cover": None, "audio": False, "lang": "fr"}
        p = Page(f"oeuvres/{c['slug']}.html")
        cr = [("Accueil", SITE + "/"), ("Bac de français", SITE + "/bac-francais-2027.html"), (c["titre"], p.url)]
        subs = subpages_hc(b, c)
        lds = [org_ld(), crumbs_ld(cr), {"@context": "https://schema.org", "@type": "Book", "name": c["titre"], "author": {"@type": "Person", "name": c["auteur"]},
                                         "inLanguage": "fr", "url": p.url, "datePublished": c.get("date", ""), "genre": c.get("genre", "")}]
        h = p.head(trunc(f"{c['titre']} ({c['auteur']}) : résumé, analyse, bac 2027", 65), trunc(c["reponse_directe"], 155), None, lds, "book")
        h += crumbs_html(cr, p.rel)
        h += f'<article class="redac"><h1>{E(c["titre"])}</h1><p class="auteur">de {E(c["auteur"])}</p>\n<p class="reponse">{inline(c["reponse_directe"])}</p>\n'
        if c.get("faits"): h += '<table class="faits">' + "".join(f'<tr><th scope="row">{E(k)}</th><td>{E(v)}</td></tr>' for k, v in c["faits"]) + '</table>\n'
        h += '<nav class="sous"><h2>Fiches</h2><ul>' + "".join(f'<li><a href="{c["slug"]}/{s}.html">{E(lab)}</a></li>' for s, lab, _ in subs) + '</ul></nav>\n'
        if c.get("source"): h += f'<p class="note">Texte de référence : <a href="{E(c["source"])}">{E(c.get("source_nom", "Wikisource"))}</a> (domaine public).</p>\n'
        h += f'<p class="maj">Rédaction Éditions Promet · mise à jour le <time datetime="%%MAJISO%%">%%MAJ%%</time></p></article>\n'
        tx = load_textes([]).get(c["slug"], [])
        if tx:
            h = h.replace("</article>\n", "", 1) if False else h
            h += f'<section><h2>Les {len(tx)} poèmes expliqués</h2><ol class="sommaire cols">' + "".join(f'<li><a href="{c["slug"]}/{x["slug"]}.html">{E(x["titre"])}</a></li>' for x in tx) + '</ol></section>\n'
        write_page(p.path, h + p.foot(("Découvrir les classiques sur PROMET", f"{SITE}/app.html?src=seo&p={c['slug']}")), reg)
        for s, lab, fn in subs: fn(b, c, {}, reg)

def subpages_hc(b, c):
    out = []
    for s, lab, k in SUB_TYPES:
        if c.get(k): out.append((s, lab, lambda b, c, d, reg, s=s: render_sub(b, c, d, reg, s, base="oeuvres")))
    for x in c.get("explications", []):
        out.append((f"explication-lineaire-{x['slug']}", f"Explication linéaire : {x['titre']}",
                    lambda b, c, d, reg, x=x: render_sub(b, c, d, reg, "explication-lineaire-" + x["slug"], x, base="oeuvres")))
    return out
