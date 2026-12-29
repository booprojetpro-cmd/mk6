#!/usr/bin/env python3
"""Étape 5 de la chaîne SEO : contrôle du contenu rédigé AVANT publication.
Pour chaque fichier de seo/contenu/ (oeuvres/<id>.json, textes/<recueil>/<slug>.json, hors-catalogue/<slug>.json) :
  1. chaque citation (champs citation, citations, texte des citations, extrait, procédés, et tout passage « entre guillemets »
     dans la prose) doit figurer MOT POUR MOT dans le texte source (espaces, apostrophes et guillemets normalisés ;
     « […] » autorisé pour une coupe, chaque morceau devant être présent dans l'ordre) ;
  2. chaque nom de personnage doit apparaître dans le texte source ;
  3. longueurs minimales, quiz bien formé, champs obligatoires ;
  4. aucune formule creuse ;
  5. pas de quasi-doublon avec un autre fichier (8-grammes, Jaccard > 0,25).
Les fichiers qui passent sont inscrits dans seo/contenu/valide.json (avec leur empreinte) : seuls eux sont publiés.
Usage : python3 outils/verifier_contenu.py [chemin.json ...]   (sans argument : tout le dossier)
Code de sortie 1 si un fichier demandé échoue."""
import json, os, re, sys, glob, hashlib, unicodedata
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(os.path.dirname(ROOT), "seo-cache")
CONTENU = os.path.join(ROOT, "seo", "contenu")
SOURCES = os.path.join(ROOT, "seo", "sources")

CREUX = ["il est important de noter", "il convient de noter", "en conclusion", "en somme", "force est de constater", "il va sans dire",
         "dans un monde où", "à travers cette œuvre", "véritable chef-d’œuvre", "véritable chef-d'œuvre", "plongez", "plonger dans l'univers",
         "plonger dans l’univers", "n'hésitez pas", "n’hésitez pas", "intemporel", "incontournable", "un must", "il est essentiel de",
         "joue un rôle crucial", "joue un rôle clé", "riche en émotions", "un voyage captivant", "fascinant voyage", "riche tapisserie",
         "témoigne de la richesse", "en définitive", "au fil des pages", "nul doute que", "il est intéressant de noter",
         "dans cet article", "nous allons voir", "comme nous l'avons vu", "comme nous l’avons vu", "en tant qu'ia", "en tant qu’ia"]
MIN = {"resume": 350, "resume_court": 40, "chapitre": 45, "personnage": 45, "theme": 90, "explication": 500, "texte_court": 250}

def norm(s):
    s = unicodedata.normalize("NFC", s)
    s = s.replace("\u2010", "-").replace("\u2011", "-").replace("\u00ad", "")
    s = re.sub(r"[’‘`´ʼ]", "'", s)
    s = re.sub(r"[«»“”„\"]", " ", s)
    s = re.sub(r"[—–]", "-", s)
    s = s.replace("…", "...").replace("œ", "oe").replace("Œ", "Oe").replace("æ", "ae").replace("Æ", "Ae")
    s = re.sub(r"\[\d+\]|[¹²³⁴⁵⁶⁷⁸⁹⁰]+|\(\d\)", "", s)        # appels de note
    s = re.sub(r"-\s*\n\s*", "-", s)
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s+([,.;:!?)])", r"\1", s)
    s = re.sub(r"([(])\s+", r"\1", s)
    return s.strip().lower()

def found(quote, src_n):
    parts = [p for p in re.split(r"\s*(?:\[\s*(?:…|\.\.\.)\s*\]|\(\s*(?:…|\.\.\.)\s*\))\s*", quote) if p.strip()]
    pos = 0
    for p in parts:
        p = re.sub(r"\s+/\s+", " ", p)            # « vers 1 / vers 2 » : passage sur plusieurs vers
        q = norm(p).strip(" .,;:!?-")
        if not q: continue
        i = src_n.find(q, pos)
        if i < 0: return False
        pos = i + len(q)
    return True

def words(s): return len(re.findall(r"\w+", s))

def prose_fields(o, path=""):
    """Toutes les chaînes de prose (hors champs de citation exacts), avec leur chemin."""
    if isinstance(o, str): yield path, o
    elif isinstance(o, list):
        for k, x in enumerate(o): yield from prose_fields(x, f"{path}[{k}]")
    elif isinstance(o, dict):
        for k, x in o.items(): yield from prose_fields(x, f"{path}.{k}" if path else k)

QUOTE_KEYS = {"citation", "extrait", "texte_citation"}

def exact_quotes(c):
    """Citations à vérifier : champs dédiés + passages entre « » dans toute la prose."""
    out = []
    def walk(o, path):
        if isinstance(o, dict):
            for k, x in o.items():
                p = f"{path}.{k}" if path else k
                if k in QUOTE_KEYS and isinstance(x, str) and x.strip(): out.append((p, x))
                elif k == "citations" and isinstance(x, list):
                    for j, q in enumerate(x):
                        if isinstance(q, str): out.append((f"{p}[{j}]", q))
                        elif isinstance(q, dict) and q.get("texte"): out.append((f"{p}[{j}].texte", q["texte"])); walk({kk: vv for kk, vv in q.items() if kk != "texte"}, f"{p}[{j}]")
                else: walk(x, p)
        elif isinstance(o, list):
            for j, x in enumerate(o): walk(x, f"{path}[{j}]")
    walk(c, "")
    for p, s in prose_fields({k: v for k, v in c.items() if k not in ("texte", "source", "titre", "slug", "auteur", "seo")}):
        if any(seg in QUOTE_KEYS for seg in re.split(r"[.\[\]]", p)): continue
        for m in re.finditer(r"«\s*(.+?)\s*»", s):
            q = m.group(1)
            if words(q) >= 2: out.append((p + " «»", q))
    return out

def source_for(rel, c):
    if rel.startswith("oeuvres/"):
        f = os.path.join(SOURCES, "oeuvres", f"{c['id']}.txt")      # texte de référence choisi (ex. Wikisource si le PDF est un scan OCR)
        if os.path.exists(f): return open(f, encoding="utf-8").read()
        f = os.path.join(CACHE, "oeuvres", f"{c['id']}.json")
        return json.load(open(f, encoding="utf-8"))["texte"] if os.path.exists(f) else None
    if rel.startswith("textes/"):
        r = c["recueil"]
        own = os.path.join(SOURCES, "textes", str(r), c["slug"] + ".txt")
        if not os.path.exists(own): return None
        return open(own, encoding="utf-8").read()
    if rel.startswith("hors-catalogue/"):
        f = os.path.join(SOURCES, "hors-catalogue", c["slug"] + ".txt")
        if os.path.exists(f): return open(f, encoding="utf-8").read()
        d = os.path.join(SOURCES, "textes", c["slug"])               # recueil de poèmes hors catalogue
        return "\n".join(open(x, encoding="utf-8").read() for x in sorted(glob.glob(d + "/*.txt"))) or None

def full_recueil(c):
    f = os.path.join(CACHE, "oeuvres", f"{c['recueil']}.json")
    if os.path.exists(f): return json.load(open(f, encoding="utf-8"))["texte"]
    d = os.path.join(SOURCES, "textes", str(c["recueil"]))
    return "\n".join(open(x, encoding="utf-8").read() for x in glob.glob(d + "/*.txt"))

def check(path):
    rel = os.path.relpath(path, CONTENU)
    err = []
    try: c = json.load(open(path, encoding="utf-8"))
    except Exception as e: return rel, None, [f"JSON invalide : {e}"]
    src = source_for(rel, c)
    if not src: return rel, c, ["texte source introuvable"]
    src_n = norm(src)
    alt_n = norm(full_recueil(c)) if rel.startswith("textes/") else None
    for p, q in exact_quotes(c):
        if not found(q, src_n) and not (alt_n and found(q, alt_n)):
            err.append(f"CITATION INTROUVABLE ({p}) : « {q[:90]} »")
    for k, pp in enumerate(c.get("personnages", [])):
        nom = re.sub(r"\(.*?\)", "", pp.get("nom", ""))
        toks = [t for t in re.findall(r"[A-ZÀ-ÖØ-ÞŒÆ][\w’'-]{2,}", nom) if t not in ("Le", "La", "Les", "Madame", "Monsieur", "Mademoiselle", "Docteur", "Abbé", "Frère")]
        if not toks or not any(norm(t) in src_n for t in toks): err.append(f"NOM ABSENT DU TEXTE : {pp.get('nom')}")
    all_text = re.sub(r"«[^»]*»", " ", " ".join(s for p, s in prose_fields(c) if p.split(".")[-1].split("[")[0] not in QUOTE_KEYS)).lower()  # les citations exactes ne sont pas de la prose
    for f in CREUX:
        if f in all_text: err.append(f"FORMULE CREUSE : « {f} »")
    # longueurs
    if rel.startswith(("oeuvres/", "hors-catalogue/")):
        if not c.get("reponse_directe") or words(c["reponse_directe"]) > 70: err.append("reponse_directe absente ou > 70 mots")
        if c.get("resume") and words(" ".join(c["resume"])) < MIN["resume"]: err.append(f"résumé trop court ({words(' '.join(c['resume']))} mots)")
        if c.get("resume_court") and words(c["resume_court"]) < MIN["resume_court"]: err.append("résumé court trop court")
        for ch in c.get("chapitres", []):
            if words(ch.get("resume", "") if isinstance(ch.get("resume"), str) else " ".join(ch.get("resume", []))) < MIN["chapitre"]: err.append(f"chapitre trop court : {ch.get('titre')}")
        for pp in c.get("personnages", []):
            d = pp.get("description", ""); d = " ".join(d) if isinstance(d, list) else d
            if words(d) < MIN["personnage"]: err.append(f"personnage trop court : {pp.get('nom')}")
        for th in c.get("themes", []):
            d = th.get("texte", ""); d = " ".join(d) if isinstance(d, list) else d
            if words(d) < MIN["theme"]: err.append(f"thème trop court : {th.get('titre')}")
        for x in c.get("explications", []):
            n = sum(words(m["analyse"] if isinstance(m["analyse"], str) else " ".join(m["analyse"])) for m in x.get("mouvements", []))
            if n < MIN["explication"]: err.append(f"explication trop courte : {x.get('titre')} ({n} mots)")
            if not re.fullmatch(r"[a-z0-9-]+", x.get("slug", "")): err.append(f"slug d'explication invalide : {x.get('slug')}")
        for k, q in enumerate(c.get("quiz", [])):
            if len(q.get("choix", [])) < 3 or not isinstance(q.get("bonne"), int) or not 0 <= q["bonne"] < len(q["choix"]): err.append(f"quiz {k+1} mal formé")
    if rel.startswith("textes/"):
        n = sum(words(s["texte"] if isinstance(s["texte"], str) else " ".join(s["texte"])) for s in c.get("explication", []))
        if n < MIN["texte_court"]: err.append(f"explication trop courte ({n} mots)")
        if not c.get("reponse_directe") or words(c["reponse_directe"]) > 70: err.append("reponse_directe absente ou > 70 mots")
        if not re.fullmatch(r"[a-z0-9-]+", c.get("slug", "")): err.append("slug invalide")
    return rel, c, err

def shingles(c):
    t = norm(" ".join(s for p, s in prose_fields({k: v for k, v in c.items() if k not in ("texte",)}) if "citation" not in p and "extrait" not in p))
    w = re.findall(r"\w+", t)
    return {" ".join(w[i:i + 8]) for i in range(max(0, len(w) - 7))}

def main():
    args = [os.path.abspath(a) for a in sys.argv[1:]]
    files = args or sorted(glob.glob(os.path.join(CONTENU, "**", "*.json"), recursive=True))
    files = [f for f in files if not f.endswith("valide.json") and "/methode/" not in f]
    vf = os.path.join(CONTENU, "valide.json")
    results = [check(f) for f in files]
    # quasi-doublons : comparaison avec tous les autres fichiers du dossier
    every = sorted(glob.glob(os.path.join(CONTENU, "**", "*.json"), recursive=True))
    sh = {}
    for f in every:
        if f.endswith("valide.json"): continue
        try: sh[os.path.relpath(f, CONTENU)] = shingles(json.load(open(f, encoding="utf-8")))
        except Exception: pass
    bad, maj = 0, {}
    for (rel, c, err), f in zip(results, files):
        mine = sh.get(rel, set())
        for o, s in sh.items():
            if o == rel or not mine or not s: continue
            j = len(mine & s) / max(1, min(len(mine), len(s)))
            if j > 0.25: err.append(f"QUASI-DOUBLON avec {o} ({j:.0%})")
        if err:
            bad += 1; maj[rel] = None
            print(f"✗ {rel}"); [print("   ", e) for e in err[:25]]
            if len(err) > 25: print(f"    … {len(err) - 25} autres")
        else:
            maj[rel] = hashlib.sha1(open(f, "rb").read()).hexdigest()[:16]
            print(f"✓ {rel}")
    # Mise à jour atomique de valide.json, sous verrou : plusieurs agents peuvent vérifier en même temps.
    import fcntl, tempfile
    with open(vf + ".lock", "w") as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        try: V = json.load(open(vf, encoding="utf-8")) if os.path.exists(vf) else {}
        except ValueError: V = {}
        for k, v in maj.items():
            if v is None: V.pop(k, None)
            else: V[k] = v
        V = {k: v for k, v in V.items() if os.path.exists(os.path.join(CONTENU, k))}
        fd, tmp = tempfile.mkstemp(dir=CONTENU, suffix=".tmp")
        with os.fdopen(fd, "w", encoding="utf-8") as fh: json.dump(V, fh, indent=0, sort_keys=True)
        os.replace(tmp, vf)
    print(f"{len(files) - bad}/{len(files)} fichiers valides")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
