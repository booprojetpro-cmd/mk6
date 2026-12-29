#!/usr/bin/env python3
"""Étape 3 de la chaîne SEO : calcule nos données uniques pour chaque œuvre, depuis le texte réel.
Entrée  : ../seo-cache/oeuvres/<id>.json (texte.py)
Sortie  : seo/donnees.json (publié dans le repo, sert aux pages et aux études)
Mesures : mots, pages équivalentes (250 mots/page), temps de lecture (230 mots/min), temps d'écoute
(durée réelle des mp3 si connue, sinon estimation à 150 mots/min), nombre de chapitres, lisibilité
(Kandel-Moles pour le français, Flesch pour l'anglais), vocabulaire rare, noms propres les plus cités.
Usage : python3 outils/donnees.py"""
import json, os, re, glob, math, unicodedata
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(os.path.dirname(ROOT), "seo-cache")
MOTS_PAGE, MOTS_MIN_LECTURE, MOTS_MIN_ECOUTE = 250, 230, 150

# Durées réelles des livres audio (minutes), relevées sur les mp3 publiés (voir index.html / commits).
AUDIO_MIN = {149: 53, 535: 123, 312: 114, 487: 156, 73: 56, 811: 57, 544: 122, 809: 54, 418: 52, 469: 73, 334: 82, 5: 53, 46: 21, 822: 57, 80: 36, 646: 41, 359: 51, 341: 38, 365: 170, 616: 50, 607: 65, 316: 62, 367: 59, 310: 79, 528: 89, 606: 60, 478: 58, 292: 40}
SECTION_SEULE = {316: "Discours de la servitude volontaire", 521: "Boule de Suif"}  # 316 : + introduction, Mémoire de 1562, lettre
# Volumes dont le fichier ne permet pas une mesure fiable : aucun chiffre publié (relevé à la main le 29/12/2026).
SANS_CHIFFRES = {i: "mesure non fiable" for i in (27, 29, 34, 45, 68, 333, 619)}
# L'œuvre est suivie d'autres textes dans un fichier sans chapitres : on s'arrête à ce repère.
FIN_OEUVRE = {101: r"ARS[EÈ]NE GUILLOT\s+2", 145: r"CHAPITRE PRÉLIMINAIRE\s+QUI RESUME"}
# L'œuvre est précédée d'un texte du traducteur dans la même section : on commence à ce repère.
DEBUT_OEUVRE = {367: r"Je ne sais,? Athéniens"}
# Première section sans titre qui est bien l'œuvre (et non une préface d'éditeur) : on la compte.
DEBUT_COMPTE = {206, 243, 244, 254, 279, 303, 401, 447, 462, 507, 508, 525, 552, 572, 656, 657, 668, 671, 672, 675, 683, 685, 742, 744, 785, 807, 810, 811}
EXCLUS = re.compile(r"^(\(début\)|notes?\b|note de l|préface de l.éditeur|introduction\b|avant-propos de l|notice|"
                    r"avertissement de l.éditeur|table\b|index\b|bibliographie|appendice|glossaire|errata|"
                    r"notes? du traducteur|vie de |essai sur la vie)", re.I)
VOY = "aeiouyàâäéèêëîïôöùûüœæ"
MOT = re.compile(r"[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+)*")

def books():
    src = open(os.path.join(ROOT, "app.html"), encoding="utf-8").read()
    i = src.index("const BOOKS = ") + len("const BOOKS = ")
    b = json.JSONDecoder().raw_decode(src[i:])[0]
    m = re.search(r"const ENGLISH_BOOK_IDS\s*=\s*new Set\(\[(.*?)\]\)", src, re.S)
    en = {int(x) for x in re.findall(r"\d+", m.group(1))} if m else set()
    m = re.search(r"const AUDIO_BOOKS\s*=\s*\{(.*?)\};", src, re.S)
    audio = {int(k) for k in re.findall(r"^\s*(\d+)\s*:", m.group(1), re.M)}
    return b, en, audio

def syllabes(w):
    w = w.lower()
    n = len(re.findall(f"[{VOY}]+", w))
    if len(w) > 3 and w.endswith("e") and not w.endswith(("ée", "ie")): n -= 1   # e muet final
    if w.endswith("es") and len(w) > 4: n -= 0  # « -es » muet compté dans le groupe vocalique précédent
    return max(1, n)

def niveau_fr(L):
    for seuil, nom in ((80, "très facile"), (70, "facile"), (60, "assez facile"), (50, "standard"),
                       (40, "assez difficile"), (30, "difficile")):
        if L >= seuil: return nom
    return "très difficile"

def _cle(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z]", "", "".join(c for c in s if not unicodedata.combining(c)))

def corps(d):
    i = d.get("id")
    if i in TEXTE_PROPRE:
        parts = re.split(r"^=== (.+?) ===$", open(os.path.join(ROOT, "seo", "sources", "oeuvres", f"{i}.txt"), encoding="utf-8").read(), flags=re.M)
        return [{"titre": parts[k], "texte": parts[k + 1], "page": k} for k in range(1, len(parts), 2)]
    if i in FIN_OEUVRE:
        c = d["chapitres"][-1]; m = re.search(FIN_OEUVRE[i], c["texte"])
        if not m: raise SystemExit(f"donnees.py : repère de fin introuvable pour {i}")
        return [{**c, "texte": c["texte"][:m.start()]}]
    if i in DEBUT_OEUVRE:
        c = d["chapitres"][0]; m = re.search(DEBUT_OEUVRE[i], c["texte"])
        if not m: raise SystemExit(f"donnees.py : repère de début introuvable pour {i}")
        return [{**c, "texte": c["texte"][m.start():]}]
    ch = [c for c in d["chapitres"] if not EXCLUS.match(c["titre"].strip()) or (i in DEBUT_COMPTE and c["titre"].startswith("(début)"))]
    if not ch or sum(len(c["texte"]) for c in ch) < 0.3 * len(d["texte"]): ch = d["chapitres"]
    # Volumes qui contiennent l'œuvre + d'autres textes : on ne compte que l'œuvre (liste vérifiée à la main).
    seul = SECTION_SEULE.get(d.get("id"))
    if seul:
        x = [c for c in ch if _cle(c["titre"]).startswith(_cle(seul))]
        if x: return x
    return ch

def main():
    bs, en, audio = books()
    docs = {}
    for b in bs:
        f = os.path.join(CACHE, "oeuvres", f"{b['id']}.json")
        if os.path.exists(f): docs[b["id"]] = json.load(open(f, encoding="utf-8"))
    # fréquence documentaire des mots en minuscules (corpus Promet) pour le vocabulaire rare
    df, toks = Counter(), {}
    for i, d in docs.items():
        ch = corps(d)
        t = "\n".join(c["texte"] for c in ch)
        words = MOT.findall(t)
        toks[i] = (ch, t, words)
        df.update({w for w in words if w.islower() and len(w) > 3})
    out, anomalies = {}, {}
    for b in bs:
        i = b["id"]
        if i not in toks: continue
        ch, t, words = toks[i]
        n = len(words)
        raw = open(os.path.join(CACHE, "textes", f"{i}.txt"), encoding="utf-8").read()
        pages_pdf = raw.count("\f") + 1
        densite = len(raw.split()) / pages_pdf
        if i in SANS_CHIFFRES:
            anomalies[i] = {"titre": b["title"], "pages_pdf": pages_pdf, "mots_extraits": n, "cause": SANS_CHIFFRES[i] + " (aucun chiffre publié)"}
            continue
        if densite < 60 or n < 300:
            anomalies[i] = {"titre": b["title"], "pages_pdf": pages_pdf, "mots_extraits": len(raw.split()),
                            "cause": "PDF scanné sans texte (ou presque)" if densite < 60 else "texte trop court"}
            continue
        if pages_pdf < 25 and n < 5000 and b["category"] not in ("Poésie",):
            anomalies[i] = {"titre": b["title"], "pages_pdf": pages_pdf, "mots_extraits": n, "cause": "PDF très court : vérifier qu'il contient l'œuvre entière (aucun chiffre publié)"}
            continue
        if AUDIO_MIN.get(i) and n / AUDIO_MIN[i] > 260:
            anomalies[i] = {"titre": b["title"], "pages_pdf": pages_pdf, "mots_extraits": n, "cause": "longueur incohérente avec la durée du livre audio : le PDF contient sans doute d'autres textes (aucun chiffre publié)"}
            continue
        phrases = max(1, len(re.findall(r"[.!?…]+(?=\s|$|»)", t)))
        syl = sum(syllabes(w) for w in words)
        wps, spw = n / phrases, syl / n
        if i in en:
            L = 206.835 - 1.015 * wps - 84.6 * spw; indice = "Flesch"
        else:
            L = 207 - 1.015 * wps - 73.6 * spw; indice = "Kandel-Moles"
        L = max(0, min(100, L))
        low = Counter(w for w in words if w.islower() and len(w) > 4)
        cap = Counter(w for w in words if w[:1].isupper() and len(w) > 2)
        # vocabulaire rare : présent dans au plus 2 œuvres du corpus, employé au moins 2 fois ici
        rares = [w for w, c in low.most_common() if c >= 2 and df[w] <= 2][:15]
        # noms propres : toujours en majuscule, jamais en minuscule dans l'œuvre, hors débuts de phrase fréquents
        debut = Counter(m.group(1) for m in re.finditer(r"(?:^|[.!?…»]\s+|\n)([A-ZÀ-Ö][\w-]+)", t))
        noms = [(w, c) for w, c in cap.most_common(200)
                if w.lower() not in low and not w.isupper() and debut[w] < 0.5 * c and c >= 5][:10]
        chap = [c["titre"] for c in ch if c["page"] is not None]
        mins_audio = AUDIO_MIN.get(i)
        out[i] = {"mots": n, "pages": max(1, round(n / MOTS_PAGE)), "lecture_min": max(1, round(n / MOTS_MIN_LECTURE)),
                  "ecoute_min": mins_audio or max(1, round(n / MOTS_MIN_ECOUTE)), "ecoute_reelle": bool(mins_audio),
                  "chapitres": len(chap), "phrases": phrases, "mots_par_phrase": round(wps, 1),
                  "indice": indice, "lisibilite": round(L), "niveau": niveau_fr(L),
                  "vocabulaire_rare": rares, "noms": noms, "langue": "en" if i in en else "fr",
                  "source": "pdf-promet" if docs[i]["promet"] else "pdf-tiers"}
    os.makedirs(os.path.join(ROOT, "seo"), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, "seo", "donnees.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    json.dump(anomalies, open(os.path.join(ROOT, "seo", "donnees-anomalies.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(out), "œuvres mesurées -> seo/donnees.json ;", len(anomalies), "anomalies -> seo/donnees-anomalies.json")

if __name__ == "__main__":
    main()
