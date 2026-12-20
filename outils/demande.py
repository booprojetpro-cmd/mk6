#!/usr/bin/env python3
"""Phase 1 SEO : mesure de la demande réelle, sans outil payant.
  python3 outils/demande.py wiki      -> pages vues Wikipédia FR (12 derniers mois) de chaque œuvre et auteur
  python3 outils/demande.py suggest N -> suggestions Google (requêtes réelles) pour les N œuvres les plus demandées
  python3 outils/demande.py csv       -> seo/mots-cles.csv (score de priorité + niveaux A/B/C)
Tout est mis en cache dans ../seo-cache/demande/ ; les appels sont espacés."""
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request, csv, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(os.path.dirname(ROOT), "seo-cache", "demande")
UA = {"User-Agent": "EditionsPrometSEO/1.0 (https://editionspromet.fr)"}
os.makedirs(CACHE, exist_ok=True)

MODIFS = ["résumé", "résumé chapitre", "personnages", "analyse", "thèmes", "citation", "explication linéaire",
          "fiche de lecture", "pdf", "lire en ligne", "livre audio", "combien de pages", "morale", "fin"]
# Programme national d'œuvres, épreuves anticipées de français (BO n°30 du 24/07/2025 pour la session 2027 ;
# BO n°41 du 29/10/2026 pour 2027-2028, objet « poésie » renouvelé). Catalogue = id Promet si présent.
BAC = {
    "2027": [("Arthur Rimbaud", "Cahier de Douai", None), ("Francis Ponge", "La Rage de l'expression", None),
             ("Hélène Dorion", "Mes forêts", None), ("Étienne de La Boétie", "Discours de la servitude volontaire", 316),
             ("Fontenelle", "Entretiens sur la pluralité des mondes", 351), ("Françoise de Graffigny", "Lettres d'une Péruvienne", None),
             ("Chrétien de Troyes", "Le Chevalier de la charrette", None), ("Émile Zola", "Pot-Bouille", 630),
             ("Émile Zola", "Thérèse Raquin", 108), ("Simone Schwarz-Bart", "Pluie et vent sur Télumée Miracle", None),
             ("Pierre Corneille", "Le Menteur", None), ("Alfred de Musset", "On ne badine pas avec l'amour", 455),
             ("Nathalie Sarraute", "Pour un oui ou pour un non", None)],
    "2028": [("Paul Verlaine", "Poèmes saturniens", None), ("Louis Aragon", "Le Roman inachevé", None),
             ("Andrée Chedid", "Textes pour la terre aimée", None)],
}

def get(url, tries=3):
    for k in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20).read().decode("utf-8")
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(3 * (k + 1))

def cached(name, fn):
    f = os.path.join(CACHE, name)
    if os.path.exists(f): return json.load(open(f, encoding="utf-8"))
    v = fn(); json.dump(v, open(f, "w", encoding="utf-8"), ensure_ascii=False); return v

def books():
    src = open(os.path.join(ROOT, "app.html"), encoding="utf-8").read()
    i = src.index("const BOOKS = ") + len("const BOOKS = ")
    b = json.JSONDecoder().raw_decode(src[i:])[0]
    m = re.search(r"const AUDIO_BOOKS\s*=\s*\{(.*?)\};", src, re.S)
    audio = {int(k) for k in re.findall(r"^\s*(\d+)\s*:", m.group(1), re.M)}
    m = re.search(r"const ENGLISH_BOOK_IDS\s*=\s*new Set\(\[(.*?)\]\)", src, re.S)
    en = {int(x) for x in re.findall(r"\d+", m.group(1))} if m else set()
    for x in b: x["audio"] = x["id"] in audio; x["en"] = x["id"] in en
    return b

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def wiki_article(q):
    u = "https://fr.wikipedia.org/w/api.php?" + urllib.parse.urlencode(
        {"action": "query", "list": "search", "srsearch": q, "srlimit": 3, "format": "json", "srprop": "snippet"})
    for k in range(4):
        r = json.loads(get(u))
        if "query" in r: return [x["title"] for x in r["query"]["search"]]
        time.sleep(5 * (k + 1))
    return []

def views(article):
    a = urllib.parse.quote(article.replace(" ", "_"), safe="")
    u = f"https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/fr.wikipedia/all-access/user/{a}/monthly/20251201/20261130"
    try: items = json.loads(get(u))["items"]
    except Exception: return {"total": 0, "mois": {}}
    return {"total": sum(i["views"] for i in items), "mois": {i["timestamp"][:6]: i["views"] for i in items}}

def tokens(s): return set(slug(s).split("-")) - {"le", "la", "les", "de", "du", "des", "l", "d", "un", "une", "et", "ou", "a", "en", "sur"}

def pick(title, author, results):
    """Article Wikipédia de l'œuvre : mêmes mots que le titre (complet ou court), pas l'article de l'auteur."""
    for tl in dict.fromkeys([title, short_title(title)]):
        tt = tokens(tl)
        for r in results:
            rt = tokens(re.sub(r"\(.*?\)", "", r))
            if not tt or not rt or tokens(author) >= rt: continue
            if len(tt & rt) >= max(1, math.ceil(len(tt) * 0.6)) and len(rt & tt) >= math.ceil(len(rt) * 0.6) and len(rt) >= len(tt) * 0.6:
                return r
    return None

def cmd_wiki():
    bs = books(); auteurs = {}
    for k, b in enumerate(bs):
        def look():
            res = wiki_article(f'{b["title"]} {b["author"]}') + wiki_article(short_title(b["title"]) + " " + b["author"].split()[-1])
            art = pick(b["title"], b["author"], res)
            time.sleep(0.3)
            return {"article": art, "vues": views(art) if art else {"total": 0, "mois": {}}}
        cached(f"wiki-livre-{b['id']}.json", look)
        auteurs.setdefault(b["author"], 0)
        if k % 50 == 0: print(k, b["title"], flush=True)
    for a in auteurs:
        def look_a():
            res = wiki_article(a); art = res[0] if res and tokens(a) & tokens(res[0]) else None
            time.sleep(0.3)
            return {"article": art, "vues": views(art) if art else {"total": 0, "mois": {}}}
        cached(f"wiki-auteur-{slug(a)}.json", look_a)
    print("wiki ok", len(bs), "livres", len(auteurs), "auteurs")

def suggest(q):
    u = "https://suggestqueries.google.com/complete/search?" + urllib.parse.urlencode({"client": "firefox", "hl": "fr", "gl": "fr", "q": q})
    return json.loads(get(u))[1]

def short_title(t):
    t = re.split(r" — | ou l’| ou le | ou la |, ou |\(", t)[0]
    return t.replace("’", "'").strip()

def cmd_suggest(n):
    bs = books()
    vues = {b["id"]: json.load(open(os.path.join(CACHE, f"wiki-livre-{b['id']}.json")))["vues"]["total"] for b in bs}
    bac_ids = {x[2] for v in BAC.values() for x in v if x[2]}
    order = sorted(bs, key=lambda b: (b["id"] not in bac_ids, not b["audio"], -vues[b["id"]]))[:n]
    titles = [short_title(b["title"]).lower() for b in order]
    titles += [t.lower() for v in BAC.values() for _, t, i in v if not i]
    for k, t in enumerate(titles):
        for m in MODIFS:
            q = f"{t} {m}"
            f = f"sugg-{slug(q)}.json"
            if os.path.exists(os.path.join(CACHE, f)): continue
            cached(f, lambda: suggest(q)); time.sleep(1.1)
        if k % 20 == 0: print(k, t, flush=True)
    print("suggest ok", len(titles))

def cmd_csv():
    bs = books()
    bac = {x[2]: s for s, v in BAC.items() for x in v if x[2]}
    rows = []
    for b in bs:
        w = json.load(open(os.path.join(CACHE, f"wiki-livre-{b['id']}.json")))
        fa = os.path.join(CACHE, f"wiki-auteur-{slug(b['author'])}.json")
        av = json.load(open(fa))["vues"]["total"] if os.path.exists(fa) else 0
        st = short_title(b["title"]).lower()
        sugg = []
        for m in MODIFS:
            f = os.path.join(CACHE, f"sugg-{slug(st + ' ' + m)}.json")
            if os.path.exists(f): sugg += json.load(open(f))
        sugg = list(dict.fromkeys(sugg))
        demande = w["vues"]["total"] + 0.15 * av
        eleve = sum(1 for s in sugg if re.search(r"résumé|analyse|explication|fiche|personnage|thème|bac|chapitre|commentaire", s))
        intention = 1.0 + 0.6 * (b["id"] in bac) + min(eleve, 40) / 40
        chance = 0.7 if b["en"] else 1.0  # pages en français, éditions anglaises moins pertinentes
        catalogue = 1.0 + 0.3 * b["audio"]
        score = math.log10(1 + demande) * intention * chance * catalogue * (3 if b["id"] in bac else 1)
        rows.append({"id": b["id"], "titre": b["title"], "auteur": b["author"], "categorie": b["category"],
                     "wiki_article": w["article"] or "", "vues_wiki_12m": w["vues"]["total"], "vues_auteur_12m": av,
                     "bac": bac.get(b["id"], ""), "audio": int(b["audio"]), "anglais": int(b["en"]),
                     "nb_suggestions": len(sugg), "suggestions_eleve": eleve, "score": round(score, 3),
                     "requetes": " | ".join(sugg[:40])})
    rows.sort(key=lambda r: -r["score"])
    for k, r in enumerate(rows): r["niveau"] = "A" if k < 100 else "B" if k < 350 else "C"
    os.makedirs(os.path.join(ROOT, "seo"), exist_ok=True)
    with open(os.path.join(ROOT, "seo", "mots-cles.csv"), "w", encoding="utf-8", newline="") as fh:
        wr = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); wr.writeheader(); wr.writerows(rows)
    print("seo/mots-cles.csv :", len(rows), "œuvres ; A =", sum(r["niveau"] == "A" for r in rows))

if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else "csv"
    {"wiki": cmd_wiki, "csv": cmd_csv}.get(c, lambda: cmd_suggest(int(sys.argv[2]) if len(sys.argv) > 2 else 250))()
