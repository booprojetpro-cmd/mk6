"""Fonctions communes aux générateurs SEO (chargement des données, gabarit HTML, JSON-LD)."""
import json, os, re, html, unicodedata, hashlib
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(os.path.dirname(ROOT), "seo-cache")
SITE = "https://editionspromet.fr"
AUDIO_LANG = {46: "fr"}   # livres audio dont la langue n'est pas celle de l'édition écrite (46 : Franklin, lu en français)
TODAY = date.today().isoformat()
E = lambda s: html.escape(str(s), quote=True)
ORG_ID = SITE + "/#organization"   # même identifiant que sur la page d'accueil
COMPTES = {"livres": 830, "audio": 40}   # mis à jour par seo.py avant la génération
PARTAGE = SITE + "/assets/accueil/partage.jpg"   # image de partage par défaut (1200 x 630)
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]

def date_fr(iso):
    y, m, d = iso.split("-"); return f"{int(d)} {MOIS[int(m) - 1]} {y}"

def slugify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def trunc(s, n):
    s = re.sub(r"\s+", " ", s).strip()
    if len(s) <= n: return s
    return s[:n - 1].rsplit(" ", 1)[0].rstrip(" ,;:.—-") + "…"

def nb(n):
    """34885 -> '34 885' (espace fine insécable) ; 20.5 -> '20,5'."""
    if isinstance(n, float): return f"{n:.1f}".replace(".", ",")
    return f"{n:,}".replace(",", "\u202f")

def duree(minutes):
    h, m = divmod(int(round(minutes)), 60)
    if not h: return f"{m} min"
    return f"{h} h {m:02d}" if m else f"{h} h"

def iso_duree(minutes):
    h, m = divmod(int(round(minutes)), 60)
    return f"PT{h}H{m}M" if h else f"PT{m}M"

def config():
    f = os.path.join(ROOT, "seo", "config.json")
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}

def load_app():
    src = open(os.path.join(ROOT, "app.html"), encoding="utf-8").read()
    i = src.index("const BOOKS = ") + len("const BOOKS = ")
    books, _ = json.JSONDecoder().raw_decode(src[i:])
    m = re.search(r"const AUDIO_BOOKS\s*=\s*\{(.*?)\};", src, re.S)
    audio = {int(k): v for k, v in re.findall(r'^\s*(\d+)\s*:\s*"([^"]+)"', m.group(1), re.M)}
    def idset(name):
        m = re.search(r"const %s\s*=\s*new Set\(\[(.*?)\]\)" % name, src, re.S)
        return {int(x) for x in re.findall(r"\d+", m.group(1))} if m else set()
    english, free = idset("ENGLISH_BOOK_IDS"), idset("FREE_BOOK_IDS")
    used = set()
    for b in books:
        b["lang"] = "en" if b["id"] in english else "fr"
        b["audio_url"] = audio.get(b["id"])
        if b["audio_url"] and not b["audio_url"].startswith("http"): b["audio_url"] = f"{SITE}/{b['audio_url']}"
        b["audio"] = bool(b["audio_url"])
        b["free"] = b["id"] in free
        b["audio_lang"] = AUDIO_LANG.get(b["id"], b["lang"])
        s = slugify(b["title"] + " " + b["author"]) or f"livre-{b['id']}"
        if s in used: s = f"{s}-{b['id']}"
        used.add(s); b["slug"] = s
    return books

def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace("</", "<\\/") + "</script>"

def crumbs_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList",
            "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(items)]}

def crumbs_html(items, rel):
    """items : [(nom, url absolue)] ; le dernier n'est pas un lien."""
    out = []
    for k, (n, u) in enumerate(items):
        if k == len(items) - 1: out.append(f'<span aria-current="page">{E(n)}</span>')
        else: out.append(f'<a href="{rel(u)}">{E(n)}</a>')
    return '<nav class="fil" aria-label="Fil d’Ariane">' + " › ".join(out) + "</nav>\n"

def org_ld():
    c = config()
    o = {"@context": "https://schema.org", "@type": "Organization", "@id": ORG_ID, "name": "Éditions Promet",
         "alternateName": "PROMET", "url": SITE + "/",
         "logo": {"@type": "ImageObject", "url": SITE + "/assets/logo-promet.png", "width": 600, "height": 600},
         "email": "editionspromet@protonmail.com"}
    if c.get("sameAs"): o["sameAs"] = c["sameAs"]
    return o

def app_link(book_id, slug, kind="livre"):
    """Toujours la fiche du livre dans l'application (#livre-ID) : elle s'affiche sans compte.
    #lecture-ID et #audio-ID ouvraient directement l'écran de connexion (visiteur perdu)."""
    return f"{SITE}/app.html?src=seo&p={slug}#livre-{book_id}"

class Page:
    """Une page HTML du site. path = chemin relatif à la racine (ex. 'livres/x/resume.html')."""
    def __init__(self, path):
        self.path = path
        self.depth = path.count("/")
        self.url = f"{SITE}/{path}"

    def rel(self, target):
        """URL absolue du site ou chemin racine -> lien relatif depuis cette page."""
        if target.startswith(SITE): target = target[len(SITE) + 1:] if len(target) > len(SITE) else ""
        if target.startswith(("http", "mailto:")): return target
        if target == "": target = "index.html"
        return "../" * self.depth + target

    def head(self, title, desc, image=None, lds=(), og_type="website", extra="", robots=None):
        r = self.rel
        if image: img = f'<meta property="og:image" content="{E(image)}"><meta name="twitter:image" content="{E(image)}">'
        else: img = (f'<meta property="og:image" content="{PARTAGE}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
                     f'<meta name="twitter:image" content="{PARTAGE}">')
        scripts = "".join(ld(x) for x in lds)
        return f'''<!doctype html>
<html lang="fr-FR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#050505">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="robots" content="{robots or 'index, follow, max-image-preview:large, max-snippet:-1'}">
<link rel="canonical" href="{self.url}">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Éditions Promet">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{self.url}">
<meta name="twitter:card" content="summary_large_image">
{img}
<link rel="icon" type="image/png" sizes="192x192" href="{r('favicon-192.png')}">
<link rel="apple-touch-icon" sizes="180x180" href="{r('apple-touch-icon.png')}">
<link rel="preload" as="font" type="font/woff2" href="{r('assets/anton.woff2')}" crossorigin>
<link rel="stylesheet" href="{r('livres/seo.css')}">
{extra}{scripts}
<script src="{r('visites.js')}" defer></script>
</head>
<body>
<header class="haut"><div class="cadre"><a class="logo" href="{r('index.html')}" aria-label="Éditions Promet, accueil"><img src="{r('assets/promet-316.webp')}" alt="PROMET" width="158" height="53"></a>
<nav aria-label="Navigation"><a href="{r('livres/index.html')}">Tous les livres</a><a href="{r('bac-francais-2027.html')}">Bac de français</a><a href="{r('fiches-de-lecture.html')}">Fiches de lecture</a><a href="{r('livres/livres-audio.html')}">Livres audio</a><a class="bt" href="{r('app.html')}?src=seo">Ouvrir PROMET</a></nav></div></header>
<main class="cadre">
'''

    def foot(self, sticky=None, appel=True):
        r = self.rel
        bar = ""
        if sticky:
            label, href = sticky
            bar = f'<div class="barre-mobile"><a class="bt" href="{E(href)}">{E(label)}</a></div>\n'
        elif appel:   # pages sans bouton propre (listes, guides, citations, études) : un appel discret, hors de <main> pour ne pas changer la date de mise à jour
            bar = (f'<aside class="cta-bas"><div class="cadre"><p><strong>{COMPTES["livres"]} classiques à lire, {COMPTES["audio"]} livres audio à écouter.</strong> '
                   'Le compte est gratuit : un livre offert chaque mois, à vous pour toujours. Sans abonnement.</p>'
                   f'<a class="bt" href="{r("app.html")}?src=seo">Choisir mon premier livre</a></div></aside>\n')
        return f'''</main>
{bar}<footer class="pied"><div class="cadre">
<nav aria-label="Pied de page"><a href="{r('index.html')}">Accueil</a><a href="{r('livres/index.html')}">Tous les livres</a><a href="{r('bac-francais-2027.html')}">Bac de français 2027</a><a href="{r('bac-francais-2028.html')}">Bac de français 2028</a><a href="{r('fiches-de-lecture.html')}">Fiches de lecture</a><a href="{r('explications-lineaires.html')}">Explications linéaires</a><a href="{r('methode/index.html')}">Méthode</a><a href="{r('methode/figures-de-style.html')}">Figures de style</a><a href="{r('citations/index.html')}">Citations</a><a href="{r('quiz-litterature.html')}">Quiz</a><a href="{r('livres/livres-audio.html')}">Livres audio gratuits</a><a href="{r('listes/livres-gratuits-a-lire-en-ligne.html')}">Livres gratuits</a><a href="{r('listes/index.html')}">Listes de lecture</a><a href="{r('etudes/index.html')}">Études</a><a href="{r('defi-lecture-2027.html')}">Défi lecture 2027</a><a href="{r('ressources-enseignants.html')}">Profs et CDI</a><a href="{r('tarif.html')}">Tarif</a><a href="{r('a-propos.html')}">À propos</a><a href="{r('charte-editoriale.html')}">Charte éditoriale</a><a href="{r('nous-contacter.html')}">Contact</a><a href="{r('mentions-legales.html')}">Mentions légales</a></nav>
<p>Éditions Promet · textes du domaine public, éditions numériques et livres audio · © 2026 Promet.</p></div></footer>
</body>
</html>
'''

LASTMOD_F = os.path.join(ROOT, "seo", "lastmod.json")
LASTMOD = json.load(open(LASTMOD_F, encoding="utf-8")) if os.path.exists(LASTMOD_F) else {}

def write_page(path, content, registry):
    """Écrit la page ; %%MAJ%% / %%MAJISO%% = date réelle de dernière modification du contenu."""
    h = page_hash(content)
    old = LASTMOD.get(path)
    prev = ANCIENNES.get(path)   # page publiée avant cette génération : (empreinte du contenu, date affichée)
    if prev and prev[0] == h: d = prev[1]
    elif not prev and old and old[0] == h: d = old[1]
    else: d = TODAY
    LASTMOD[path] = [h, d]
    # espace insécable devant la ponctuation double dans les titres : jamais de « : » seul en début de ligne
    content = re.sub(r"<h([12])([^>]*)>(.*?)</h\1>", lambda m: f"<h{m[1]}{m[2]}>" + re.sub(r" ([:?!;»])", "\u00a0\\1", m[3]).replace("« ", "«\u00a0") + f"</h{m[1]}>", content, flags=re.S)
    content = content.replace("%%MAJISO%%", d).replace("%%MAJ%%", date_fr(d))
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as fh: fh.write(content)
    registry.append(path)

def page_hash(content):
    """Empreinte du contenu principal seul : un lien ajouté au menu ou au pied de page ne change pas la date de mise à jour."""
    m = re.search(r"<main[^>]*>(.*?)</main>", content, re.S)
    t = m.group(1) if m else content
    t = re.sub(r'<time datetime="[^"]*">[^<]*</time>', "", t)
    return hashlib.sha1(t.replace("\u00a0", " ").encode()).hexdigest()[:16]

ANCIENNES = {}
def memoriser_pages(paths):
    """À appeler avant d'effacer les pages : garde leur empreinte et la date affichée."""
    for f in paths:
        s = open(f, encoding="utf-8").read()
        m = re.search(r'<time datetime="(\d{4}-\d\d-\d\d)"', s)
        p = os.path.relpath(f, ROOT)
        d = m.group(1) if m else (LASTMOD.get(p) or [None, None])[1]
        if d: ANCIENNES[p] = (page_hash(s), d)

def save_lastmod(paths):
    keep = {p: LASTMOD[p] for p in paths if p in LASTMOD}
    json.dump(keep, open(LASTMOD_F, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    return keep

# ---------- petites règles de langue ----------
VOYELLES = "AEIOUYÉÈÊÂÎÔÛaeiouyéèêâîôûhH"
H_MUET = ("Honoré", "Henri", "Henry", "Hector", "Homère", "Horace", "Hérodote", "Hippolyte", "Hermès", "Hésiode", "Hélène", "Hégésippe")
def de(a):
    """« de Voltaire », « d’Étienne de La Boétie »."""
    if a.startswith(("Comtesse ", "Marquise ", "Baronne ")): return "de la " + a[0].lower() + a[1:]
    if a.startswith("Banque "): return "de la " + a
    if a.startswith(("Marquis ", "Comte ", "Duc ", "Baron ", "Général ", "Cardinal ")): return "du " + a[0].lower() + a[1:]
    return ("d’" if a[:1] in VOYELLES[:-2] or a.startswith(H_MUET) else "de ") + a

def de_titre(t):
    """« de Candide », « d’Antigone », « du Cid », « des Fourberies de Scapin »."""
    if t.startswith("Le "): return "du " + t[3:]
    if t.startswith("Les "): return "des " + t[4:]
    return ("d’" if t[:1] in VOYELLES[:-2] else "de ") + t

def nom_court(auteur):
    """Nom pour les titres : « Jean de La Fontaine » -> « La Fontaine », « Alfred de Musset » -> « Musset »."""
    if auteur in ("Anatole France", "Comtesse de Ségur", "Alexandre Dumas", "Alexandre Dumas fils", "Saint Augustin", "Jules César", "Marc Aurèle", "Marco Polo", "Sun Tzu", "Lao Tseu"): return auteur
    if re.search(r" (Ier|II|III|IV|V|VI)$", auteur): return auteur   # « Napoléon Ier »
    if " et " in auteur:
        g, d_ = auteur.rsplit(" et ", 1)
        if "," in g or (len(g.split()) == 1 and len(d_.split()) == 1): return auteur   # trois auteurs, « Colette et Willy »
        if len(g.split()) == 1: return nom_court(d_)                                   # « Jacob et Wilhelm Grimm » -> « Grimm »
        return nom_court(g) + " et " + nom_court(d_)                                   # « Karl Marx et Friedrich Engels » -> « Marx et Engels »
    if auteur.endswith((" aîné", " fils", " père", " jeune")): return " ".join(auteur.split()[-2:])
    m = re.search(r"\b((?:La|Le|Du|Des|De) [A-ZÉ][\w’'-]+)$", auteur)
    return m.group(1) if m else auteur.split()[-1]

def qui_est(nom):
    """Intertitre de fiche personnage, sans faute d'accord : « Qui est l’abbé Mauduit ? », « Valérie et Théophile Vabre »."""
    if ":" in nom or " et " in nom or re.match(r"(Les|Des) ", nom) or nom.endswith("s") and nom.split()[0].lower() in ("les", "des"):
        return nom
    n = re.sub(r"^(Le |La |L’|L')", lambda m: m.group(1).lower(), nom)
    return f"Qui est {n} ?"
