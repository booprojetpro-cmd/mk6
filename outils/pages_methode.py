"""Pages de méthode et pages carrefours :
  methode/<guide>.html, methode/figures-de-style.html, methode/figures-de-style/<figure>.html   (seo/contenu/methode/*.json)
  fiches-de-lecture.html, explications-lineaires.html, quiz-litterature.html                    (tirées des fiches validées)
  citations/index.html, citations/<theme>.html                                                  (citations des fiches validées, classées par thème)
  listes/morales-des-fables-de-la-fontaine.html, listes/poemes-courts-a-apprendre.html          (tirées des textes validés)
Les citations des figures sont recontrôlées à chaque génération : une citation introuvable arrête tout."""
import json, os, re
from commun import *
import pages_contenu as PC
import pages_site as PS

MET = os.path.join(ROOT, "seo", "contenu", "methode")
REC = {"F": ("203", 203), "B": ("226", 226), "R": ("cahier-de-douai-rimbaud", "cahier-de-douai-rimbaud")}
MID = [("Méthode", SITE + "/methode/index.html")]

def charge(nom):
    f = os.path.join(MET, nom)
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else []

def maj(s): return s[:1].upper() + s[1:]

def auteurs():
    f = os.path.join(MET, "auteurs.json")
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}

def norm(s): return re.sub(r"\W+", " ", s.lower().replace("œ", "oe")).strip()

def liens(p, s): return re.sub(r"\[\[([^|\]]+)\|([^\]]+)\]\]", lambda m: f'<a href="{p.rel(m[1])}">{m[2]}</a>', s)

def faq_html(faq):
    h = '<section class="faq"><h2>Questions fréquentes</h2>' + "".join(f'<details><summary>{E(q["q"])}</summary><p>{E(q["r"])}</p></details>' for q in faq) + "</section>\n"
    ld_ = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q["q"], "acceptedAnswer": {"@type": "Answer", "text": q["r"]}} for q in faq]}
    return h, ld_

def cours_ld(titre, desc, url):
    return {"@context": "https://schema.org", "@type": ["Article", "LearningResource"], "headline": titre, "description": desc, "url": url, "inLanguage": "fr-FR",
            "educationalLevel": "Lycée", "author": {"@type": "Organization", "name": "Rédaction Éditions Promet", "url": SITE + "/a-propos.html"},
            "publisher": {"@id": ORG_ID}, "dateModified": "%%MAJISO%%"}

def nav_methode(p, G, courant=None):
    items = [("methode/figures-de-style.html", "Figures de style")] + [(f"methode/{g['slug']}.html", g["court"]) for g in G]
    return '<nav class="sous" aria-label="Méthode"><h2>Tous les guides de méthode</h2><ul>' + "".join(
        f'<li><a href="{p.rel(u)}"' + (' aria-current="page"' if u == courant else "") + f'>{E(t)}</a></li>' for u, t in items) + "</ul></nav>\n"

def carte_titre(b): return E(b["title"])

# Descriptions des guides ramenées à 155 caractères au plus, en phrases entières (celles de guides.json étaient coupées par Google).
DESC_GUIDES = {
    "point-de-vue-narrateur": "Point de vue interne, externe ou omniscient : définitions, tableau, exemples de Balzac et de Flaubert, et une méthode pour reconnaître la focalisation.",
    "types-de-discours": "Discours direct, indirect et indirect libre : définitions, tableau des différences, règles de transformation, exemples de La Fontaine et de Flaubert.",
    "vocabulaire-du-theatre": "Le vocabulaire du théâtre pour le bac : didascalie, aparté, tirade, monologue, stichomythie, quiproquo. Avec des exemples de Molière et de Corneille.",
    "schema-narratif": "Le schéma narratif en 5 étapes, de la situation initiale à la situation finale, avec un exemple sur Cendrillon. Et le schéma actantiel, pour comparer.",
}

def desc_figure(f):
    """Définition en phrases entières, 155 caractères au plus, suivie du nombre d’exemples quand il reste de la place."""
    d, n = re.sub(r"\s+", " ", f["definition"]).strip(), len(f["exemples"])
    fin = f" {n} exemples expliqués." if n > 1 else " Un exemple expliqué."
    if len(d) > 155:
        m = re.match(r".+?[.!?](?=\s)", d)
        if m and len(m[0]) <= 155: d = m[0]
        else:   # aucune phrase entière ne tient : on annonce le contenu de la page plutôt que de couper la définition
            sing = f["nom"][0].lower() + f["nom"][1:]
            tete = f"{f['nom']} : définition" if " et " in sing or "," in sing else f"Qu’est-ce qu’{f['article']} {sing} ? Définition"
            return f"{tete}, {n} exemples expliqués, effet produit et confusions à éviter." if n > 1 else f"{tete}, exemple expliqué, effet produit et confusions à éviter."
    if not d.endswith(("…", ".", "!", "?")): d += "."
    return d + fin if len(d) + len(fin) <= 155 and not d.endswith("…") else d

def titre_figure(f):
    nom, n = f["nom"], len(f["exemples"])
    ex = f"{n} exemples expliqués" if n > 1 else "un exemple expliqué"
    return PS.court(f"{nom} : définition et {ex}", f"{nom} : définition et {n} exemples" if n > 1 else f"{nom} : définition et exemple", f"{nom} : définition et exemples", f"{nom} : définition")

def generate(books, data, contenus, textes, reg):
    G, F = charge("guides.json"), charge("figures.json")
    byid = {b["id"]: b for b in books}
    # ---------- guides ----------
    for g in G:
        fh, fl = faq_html(g["faq"])
        def body(p, g=g, fh=fh):
            h = f'<p class="reponse">{E(g["reponse"])}</p>\n'
            corps = "".join(f'<section><h2>{E(s["titre"])}</h2>{liens(p, s["html"])}</section>\n' for s in g["sections"])
            toc = '<nav class="toc" aria-label="Sommaire"><h2>Sommaire</h2><ol>' + "".join(f'<li><a href="#s{k+1}">{E(s["titre"])}</a></li>' for k, s in enumerate(g["sections"])) + "</ol></nav>\n"
            k = iter(range(1, 99))
            corps = re.sub(r"<section>", lambda m: f'<section id="s{next(k)}">', corps)
            return h + toc + corps + fh + PC.sources_html(g.get("sources"), "Règles d’examen, dates et définitions vérifiées dans :") + nav_methode(p, G, f"methode/{g['slug']}.html")
        u = f"{SITE}/methode/{g['slug']}.html"
        gd = DESC_GUIDES.get(g["slug"], g["description"])
        PS.simple_page(f"methode/{g['slug']}.html", g["title"], gd, g["h1"], body, reg, MID, [cours_ld(g["h1"], gd, u), fl])
    # ---------- figures de style ----------
    titres = {(str(k), x["slug"]): x["titre"] for k, v in textes.items() for x in v}
    def ref(p, x):
        """(nom de la source, lien) ; contrôle la citation mot pour mot quand le texte est dans la base."""
        s, r = x["source"], x["ref"]
        if s in REC:
            rec, cle = REC[s]
            src = open(os.path.join(PC.SOURCES, "textes", rec, r + ".txt"), encoding="utf-8").read()
            if norm(x["citation"]) not in norm(src): raise SystemExit(f"figures.json : citation introuvable dans {r} : {x['citation']}")
            b = byid.get(cle); base = f"livres/{b['slug']}" if b else f"oeuvres/{cle}"
            aut = b["author"] if b else "Arthur Rimbaud"
            t = titres.get((rec, r))
            return f'{E(nom_court(aut))}, ' + (f'<a href="{p.rel(base + "/" + r + ".html")}">{E(t)}</a>' if t else E(r))
        if s == "O":
            b = byid[r]
            return f'{E(nom_court(b["author"]))}, <a href="{p.rel("livres/" + b["slug"] + ".html")}">{E(b["title"])}</a>'
        return E(r)
    def q(c): return "<br>".join(E(v) for v in c.split(" / "))
    for k, f in enumerate(F):
        nom, sing = f["nom"], f["nom"][0].lower() + f["nom"][1:]
        plur = " et " in sing or "," in sing
        t1 = titre_figure(f)
        art = "" if plur else ("L’" if slugify(sing)[0] in "aeiouy" else ("La " if f["article"] == "une" else "Le "))
        h2def = f"Définition : {sing}" if plur else f"Qu’est-ce qu’{f['article']} {sing} ?"
        desc = desc_figure(f)
        fh, fl = faq_html(f["faq"])
        dt = {"@context": "https://schema.org", "@type": "DefinedTerm", "name": nom, "description": f["definition"], "inDefinedTermSet": SITE + "/methode/figures-de-style.html"}
        def body(p, f=f, k=k, sing=sing, art=art, plur=plur, h2def=h2def, fh=fh):
            h = f'<p class="reponse">{E(f["definition"])}</p>\n<table class="faits identite"><tr><th scope="row">Famille</th><td>{E(f["categorie"])}</td></tr></table>\n'
            h += f'<section><h2>Exemples expliqués</h2>'
            for x in f["exemples"]:
                h += f'<figure class="citation"><blockquote><p>{q(x["citation"])}</p></blockquote><figcaption>{ref(p, x)}</figcaption><p>{E(x["commentaire"])}</p></figure>\n'
            h += "</section>\n"
            h += f'<section><h2>Comment ' + ("les reconnaître" if plur else ("la reconnaître" if f["article"] == "une" else "le reconnaître")) + f' ?</h2><p>{E(f["reconnaitre"])}</p></section>\n'
            h += f'<section><h2>Quel est l’effet produit ?</h2><p>{E(f["effet"])}</p></section>\n'
            h += f'<section><h2>À ne pas confondre</h2><p>{E(f["confusion"])}</p></section>\n' + fh
            av, ap = F[k - 1] if k else None, F[k + 1] if k + 1 < len(F) else None
            h += '<nav class="suite" aria-label="Figures voisines">' + (f'<a href="{av["slug"]}.html">← {E(av["nom"])}</a>' if av else "<span></span>") + (f'<a href="{ap["slug"]}.html">{E(ap["nom"])} →</a>' if ap else "") + "</nav>\n"
            h += '<nav class="sous" aria-label="Autres figures"><h2>Autres figures : ' + E(f["categorie"].lower()) + '</h2><ul>' + "".join(
                f'<li><a href="{y["slug"]}.html">{E(y["nom"])}</a></li>' for y in F if y["categorie"] == f["categorie"] and y is not f) + '<li><a href="../figures-de-style.html">Toutes les figures de style</a></li><li><a href="../explication-lineaire.html">Méthode de l’explication linéaire</a></li></ul></nav>\n'
            return h
        path = f"methode/figures-de-style/{f['slug']}.html"
        PS.simple_page(path, t1, desc, f"{nom} : définition et exemples", body, reg, MID + [("Figures de style", SITE + "/methode/figures-de-style.html")], [cours_ld(t1, desc, f"{SITE}/{path}"), dt, fl])
    if F:
        faq = [{"q": "Combien y a-t-il de figures de style ?", "r": f"On en a recensé plus d’une centaine, mais une trentaine suffit au lycée. Cette page en présente {len(F)}, les plus utiles pour le bac de français."},
               {"q": "Quelles sont les figures de style les plus courantes ?", "r": "La comparaison, la métaphore, la personnification, l’antithèse, l’hyperbole, l’anaphore et l’énumération. Commencez par celles-ci avant d’apprendre les plus rares."},
               {"q": "Comment apprendre les figures de style ?", "r": "Apprenez-les par famille et retenez un exemple pour chacune. Exercez-vous ensuite à dire l’effet produit : c’est lui qui rapporte des points, pas le nom de la figure."}]
        fh, fl = faq_html(faq)
        cats = list(dict.fromkeys(f["categorie"] for f in F))
        def body(p):
            h = (f'<p class="reponse">Une figure de style est une façon d’écrire qui s’écarte de l’expression la plus simple pour produire un effet : image, insistance, opposition, atténuation. Voici {len(F)} figures à connaître, classées par famille, avec leur définition et un exemple tiré d’un vrai texte.</p>\n')
            for c in cats:
                h += f'<section id="{slugify(c)}"><h2>{E(c)}</h2><div class="defile"><table class="faits mots"><tr><th scope="col">Figure</th><th scope="col">Définition</th><th scope="col">Exemple</th></tr>'
                for f in F:
                    if f["categorie"] != c: continue
                    x = f["exemples"][0]
                    h += f'<tr><td><a href="figures-de-style/{f["slug"]}.html"><strong>{E(f["nom"])}</strong></a></td><td>{E(f["definition"])}</td><td>« {E(x["citation"])} » ({ref(p, x)})</td></tr>'
                h += "</table></div></section>\n"
            h += ('<section><h2>Comment les utiliser dans une copie ?</h2><p>Nommer une figure ne suffit pas. Citez les mots exacts, donnez le nom du procédé, puis expliquez ce qu’il change pour le lecteur. '
                  'Si vous oubliez le nom, décrivez le procédé : une bonne interprétation sans étiquette vaut mieux qu’une étiquette sans interprétation.</p></section>\n')
            return h + fh + nav_methode(p, G, "methode/figures-de-style.html")
        d = f"{len(F)} figures de style à connaître pour le bac, classées par famille : définition, exemple tiré d’un vrai texte, effet produit. Une page détaillée par figure."
        PS.simple_page("methode/figures-de-style.html", f"Figures de style : {len(F)} définitions avec exemples expliqués", d, "Figures de style : la liste avec exemples", body, reg, MID,
                       [cours_ld("Figures de style : la liste avec exemples", d, SITE + "/methode/figures-de-style.html"), fl,
                        {"@context": "https://schema.org", "@type": "DefinedTermSet", "name": "Figures de style", "url": SITE + "/methode/figures-de-style.html", "hasDefinedTerm": [
                            {"@type": "DefinedTerm", "name": f["nom"], "description": f["definition"], "url": f"{SITE}/methode/figures-de-style/{f['slug']}.html"} for f in F]}])
        def body(p):
            h = '<p class="reponse">Les méthodes du bac de français, expliquées avec des exemples rédigés : explication linéaire, commentaire, dissertation, oral, grammaire. Et les outils d’analyse : figures de style, versification, registres, mouvements.</p>\n<div class="defile"><table class="faits mots"><tr><th scope="col">Guide</th><th scope="col">Ce que vous y trouvez</th></tr>'
            h += f'<tr><td><a href="figures-de-style.html"><strong>Figures de style</strong></a></td><td>{len(F)} figures avec définition, exemples expliqués et confusions à éviter.</td></tr>'
            h += "".join(f'<tr><td><a href="{g["slug"]}.html"><strong>{E(g["court"])}</strong></a></td><td>{E(g["description"])}</td></tr>' for g in G) + "</table></div>\n"
            h += f'<p class="liens"><a href="{p.rel("explications-lineaires.html")}">Explications linéaires rédigées</a> <a href="{p.rel("fiches-de-lecture.html")}">Fiches de lecture</a> <a href="{p.rel("quiz-litterature.html")}">Quiz de littérature</a> <a href="{p.rel("bac-francais-2027.html")}">Bac de français 2027</a>' + (f' <a href="{p.rel("bac-francais-2028.html")}">Bac de français 2028</a>' if "bac-francais-2028.html" in reg else "") + '</p>\n'
            return h
        PS.simple_page("methode/index.html", f"Méthode du bac de français : {len(G) + 1} guides avec exemples", f"{len(G) + 1} guides pour le bac de français : explication linéaire, commentaire, dissertation, oral, grammaire, figures de style. Avec des exemples rédigés.",
                       "Méthode : réussir le bac de français", body, reg)
    # ---------- carrefours ----------
    HC = []
    for f in sorted(os.listdir(os.path.join(PC.CONTENU, "hors-catalogue"))):
        b = PC.hc_book(f[:-5])
        if b: HC.append((b, json.load(open(os.path.join(PC.CONTENU, "hors-catalogue", f), encoding="utf-8")), "oeuvres"))
    O = [(byid[i], c, "livres") for i, c in contenus.items() if i in byid] + HC
    O.sort(key=lambda x: slugify(re.sub(r"^(Le|La|Les|L’|Un|Une) ?", "", x[0]["title"])))
    noms = {"resume": "résumé", "resume-par-chapitre": "détaillé", "personnages": "personnages", "themes-et-analyse": "analyse", "citations": "citations", "fiche-bac": "fiche bac", "quiz": "quiz"}
    cle = {s: k for s, _, k in PC.SUB_TYPES}
    def body(p):
        h = f'<p class="reponse">{len(O)} fiches de lecture complètes et gratuites sur des œuvres étudiées au collège et au lycée : résumé court, résumé détaillé, personnages, analyse, citations vérifiées dans le texte, fiche bac et quiz.</p>\n<div class="defile"><table class="faits"><tr><th scope="col">Œuvre</th><th scope="col">Fiches</th></tr>'
        for b, c, base in O:
            h += f'<tr><td><a href="{p.rel(f"{base}/{b["slug"]}.html")}"><strong>{E(b["title"])}</strong></a><br>{E(b["author"])}' + (f', {E(c["date"])}' if c.get("date") else "") + "</td><td>" + " · ".join(
                f'<a href="{p.rel(f"{base}/{b["slug"]}/{s}.html")}">{n}</a>' for s, n in noms.items() if c.get(cle[s])) + "</td></tr>"
        h += "</table></div>\n"
        nt = sum(len(v) for v in textes.values())
        h += f'<section><h2>Poèmes et fables expliqués</h2><p>{nb(nt)} textes courts ont aussi leur fiche, avec le texte intégral, l’explication et les procédés : <a href="{p.rel("livres/" + byid[203]["slug"] + ".html")}">Fables de La Fontaine</a>, <a href="{p.rel("livres/" + byid[226]["slug"] + ".html")}">Les Fleurs du mal</a>, <a href="{p.rel("oeuvres/cahier-de-douai-rimbaud.html")}">Cahier de Douai</a>.</p></section>\n'
        h += f'<section><h2>Faire sa propre fiche</h2><p>Notre <a href="{p.rel("methode/fiche-de-lecture.html")}">méthode de la fiche de lecture</a> donne un modèle en sept rubriques, à recopier.</p></section>\n'
        return h
    PS.simple_page("fiches-de-lecture.html", f"{len(O)} fiches de lecture gratuites : résumé, analyse, quiz", f"{len(O)} fiches de lecture gratuites : résumé, personnages, analyse, citations et quiz sur Candide, Le Cid, Phèdre, Thérèse Raquin et d’autres classiques.",
                   "Fiches de lecture gratuites", body, reg)
    EX = [(b, c, base) for b, c, base in O if c.get("explications")]
    nex = sum(len(c["explications"]) for _, c, _ in EX)
    def body(p):
        h = f'<p class="reponse">{nex} explications linéaires rédigées pour l’oral du bac de français : texte aux lignes numérotées, problématique, mouvements, question de grammaire corrigée et ouverture. Classées par œuvre.</p>\n<p class="liens"><a href="{p.rel("methode/explication-lineaire.html")}">La méthode de l’explication linéaire</a> <a href="{p.rel("methode/oral-bac-francais.html")}">Le déroulé de l’oral</a></p>\n'
        for b, c, base in EX:
            h += f'<section><h2>{E(b["title"])}</h2><p class="note">{E(b["author"])}</p><ul class="puces">' + "".join(f'<li><a href="{p.rel(f"{base}/{b["slug"]}/explication-lineaire-{x["slug"]}.html")}">{E(x["titre"])}</a></li>' for x in c["explications"]) + "</ul></section>\n"
        return h
    PS.simple_page("explications-lineaires.html", f"{nex} explications linéaires rédigées pour l’oral du bac", f"{nex} explications linéaires gratuites pour l’oral du bac : texte numéroté, mouvements, question de grammaire corrigée et ouverture. Classées par œuvre.",
                   "Explications linéaires pour le bac", body, reg)
    QZ = [(b, c, base) for b, c, base in O if c.get("quiz")]
    nq = sum(len(c["quiz"]) for _, c, _ in QZ)
    def body(p):
        h = f'<p class="reponse">{len(QZ)} quiz de littérature gratuits, soit {nq} questions avec correction immédiate. Chaque réponse est expliquée à partir du texte : idéal pour vérifier sa lecture avant un contrôle.</p>\n<div class="defile"><table class="faits"><tr><th scope="col">Quiz</th><th scope="col">Auteur</th><th scope="col">Questions</th></tr>'
        h += "".join(f'<tr><td><a href="{p.rel(f"{base}/{b["slug"]}/quiz.html")}">{E(b["title"])}</a></td><td>{E(b["author"])}</td><td>{len(c["quiz"])}</td></tr>' for b, c, base in QZ) + "</table></div>\n"
        h += "<section><h2>Un échantillon de questions</h2>"
        for b, c, base in QZ[:12]:
            x = c["quiz"][0]
            h += f'<details class="integrer"><summary>{E(b["title"])} : {E(x["q"])}</summary><p><strong>{E(x["choix"][x["bonne"]])}</strong>. {PC.inline(x["explication"])}</p></details>'
        return h + "</section>\n"
    PS.simple_page("quiz-litterature.html", PS.court(f"Quiz littérature : {nb(nq)} questions corrigées, {len(QZ)} classiques", f"Quiz littérature : {nb(nq)} questions corrigées"), f"{len(QZ)} quiz gratuits sur les classiques, soit {nb(nq)} questions corrigées et expliquées à partir du texte : Molière, Racine, Voltaire, Zola, Maupassant.",
                   "Quiz de littérature", body, reg)
    # ---------- morales des fables ----------
    fab, bf = [x for x in textes.get(203, []) if x.get("morale")], byid[203]
    ML = [("Listes de lecture", SITE + "/listes/index.html")]
    if fab:
        liv = {}
        for x in fab: liv.setdefault((re.match(r"Livre [IVXL]+", x.get("section") or "") or ["Autres textes"])[0], []).append(x)
        CEL = ["la-cigale-et-la-fourmi", "le-corbeau-et-le-renard", "le-lievre-et-la-tortue", "le-loup-et-lagneau", "le-lion-et-le-rat", "le-laboureur-et-ses-enfants", "le-chene-et-le-roseau", "la-laitiere-et-le-pot-au-lait", "les-animaux-malades-de-la-peste", "le-renard-et-les-raisins"]
        ps = {x["slug"]: x for x in fab}
        def body(p):
            u = lambda x: p.rel(f"livres/{bf['slug']}/{x['slug']}.html")
            tab = lambda l: '<div class="defile"><table class="faits"><tr><th scope="col">Fable</th><th scope="col">Morale</th></tr>' + "".join(f'<tr><td><a href="{u(x)}">{E(x["titre"])}</a></td><td>{PC.inline(x["morale"])}</td></tr>' for x in l) + "</table></div>"
            h = f'<p class="reponse">La morale d’une fable est la leçon que La Fontaine tire du récit. Elle est explicite quand elle est écrite, au début ou à la fin, et implicite quand le lecteur doit la deviner. Voici la morale de {len(fab)} fables, livre par livre, avec le lien vers le texte et son explication.</p>\n'
            h += '<nav class="toc"><ol><li><a href="#celebres">Les plus célèbres</a></li>' + "".join(f'<li><a href="#{slugify(s)}">{E(s)}</a></li>' for s in liv) + "</ol></nav>\n"
            h += f'<section id="celebres"><h2>Les morales les plus célèbres</h2>{tab([ps[s] for s in CEL if s in ps])}</section>\n'
            for s, l in liv.items(): h += f'<section id="{slugify(s)}"><h2>{E(s)}</h2>{tab(l)}</section>\n'
            return h
        PS.simple_page("listes/morales-des-fables-de-la-fontaine.html", f"{len(fab)} morales des Fables de La Fontaine, livre par livre", f"La morale de {len(fab)} fables de La Fontaine, livre par livre : Le Corbeau et le Renard, La Cigale et la Fourmi… Avec le texte et l’explication de chaque fable.",
                       "Morales des Fables de La Fontaine", body, reg, ML)
    # ---------- poèmes courts ----------
    P = []
    for k, v in textes.items():
        b, base = (byid[k], "livres") if isinstance(k, int) else (PC.hc_book(k), "oeuvres")
        if not b: continue
        for x in v:
            n = sum(1 for l in x["texte"].split("\n") if l.strip() and not re.fullmatch(r"\s*([IVXL]+\.?|[.…\s]+|\*+|.{0,12}\d{4}\.?)\s*", l))
            P.append((n, x, b, base))
    if P:
        SEL = [(t, sorted([z for z in P if (z[2]["id"] or z[2]["slug"]) == k and z[0] >= 6 and z[1].get("ordre", 0) > 0 and not re.search(r"épilogue|avertissement|préface", z[1]["titre"], re.I)], key=lambda z: z[0])[:m])
               for t, k, m in (("Les fables les plus courtes de La Fontaine", 203, 25), ("Les poèmes les plus courts de Baudelaire", 226, 25), ("Les poèmes les plus courts de Rimbaud", "cahier-de-douai-rimbaud", 12))]
        npo = sum(len(l) for _, l in SEL)
        def body(p):
            h = '<p class="reponse">Pour apprendre un poème facilement, choisissez un texte de 8 à 16 vers. Voici les poèmes et fables les plus courts de La Fontaine, Baudelaire et Rimbaud, classés par nombre de vers, avec le texte intégral et une explication pour chacun.</p>\n'
            for t, l in SEL:
                h += f'<section><h2>{E(t)}</h2><div class="defile"><table class="faits mots"><tr><th scope="col">Titre</th><th scope="col">Vers</th><th scope="col">De quoi parle le texte ?</th></tr>' + "".join(
                    f'<tr><td><a href="{p.rel(f"{base}/{b["slug"]}/{x["slug"]}.html")}">{E(x["titre"])}</a></td><td>{n}</td><td>{PC.inline(trunc(x["reponse_directe"], 170)) if "«" not in trunc(x["reponse_directe"], 170) else E(trunc(x["reponse_directe"], 170))}</td></tr>' for n, x, b, base in l) + "</table></div></section>\n"
            h += ('<section><h2>Comment apprendre un poème par cœur ?</h2><ol><li>Lisez-le trois fois à voix haute et cherchez les mots inconnus.</li><li>Apprenez deux vers, puis les deux suivants, puis les quatre ensemble.</li>'
                  '<li>Accrochez une image à chaque strophe : elle servira de repère.</li><li>Récitez le soir, puis le lendemain matin sans relire.</li><li>Copiez-le de mémoire : les trous montrent ce qu’il reste à revoir.</li></ol></section>\n')
            return h
        PS.simple_page("listes/poemes-courts-a-apprendre.html", PS.court(f"{npo} poèmes courts à apprendre par cœur, avec explication", f"{npo} poèmes courts à apprendre par cœur"),
                       f"{npo} poèmes et fables courts de La Fontaine, Baudelaire et Rimbaud, classés par nombre de vers. Texte intégral, explication et méthode pour apprendre.",
                       "Poèmes courts à apprendre par cœur", body, reg, ML)

    # ---------- citations par thème ----------
    TH = charge("citations.json")
    fiches = {(str(b["id"]) if b["id"] else b["slug"]): (b, c, base) for b, c, base in O}
    MC = [("Citations", SITE + "/citations/index.html")]
    def lignes(q_): return "<br>".join(E(v) for v in re.split(r" / |\n", q_))
    def resolues(t):
        """Sections avec les citations encore présentes dans les fiches validées (texte exact)."""
        out = []
        for sec in t["sections"]:
            l = []
            for r in sec["citations"]:
                if r["oeuvre"] not in fiches: continue
                b, c, base = fiches[r["oeuvre"]]
                q_ = next((x for x in c.get("citations", []) if x["texte"] == r["citation"]), None)
                if q_: l.append((q_, b, base))
            if l: out.append((sec["titre"], l))
        return out
    tous = [(t, resolues(t)) for t in TH]
    compte = lambda t, r: sum(len(l) for _, l in r) + len(t["fables"])
    for t, r in tous:
        n = compte(t, r)
        fh, fl = faq_html(t["faq"])
        def body(p, t=t, r=r, fh=fh):
            h = f'<p class="reponse">{E(t["reponse"])}</p>\n'
            for titre, l in r:
                h += f'<section><h2>{E(titre)}</h2>'
                for q_, b, base in l:
                    h += f'<figure class="citation"><blockquote><p>{lignes(q_["texte"])}</p></blockquote><figcaption>{E(b["author"])}, <a href="{p.rel(f"{base}/{b["slug"]}/citations.html")}">{E(b["title"])}</a>' + (f', {E(q_["chapitre"])}' if q_.get("chapitre") else "") + "</figcaption>"
                    if q_.get("contexte"): h += f'<p>{PC.inline(q_["contexte"])}</p>'
                    h += "</figure>\n"
                h += "</section>\n"
            if t["fables"]:
                h += "<section><h2>Dans les Fables de La Fontaine</h2>"
                for x in t["fables"]:
                    src = open(os.path.join(PC.SOURCES, "textes", "203", x["texte"] + ".txt"), encoding="utf-8").read()
                    if norm(x["citation"]) not in norm(src): raise SystemExit(f"citations.json : introuvable dans {x['texte']}")
                    h += f'<figure class="citation"><blockquote><p>{lignes(x["citation"])}</p></blockquote><figcaption>La Fontaine, <a href="{p.rel("livres/" + bf["slug"] + "/" + x["texte"] + ".html")}">{E(titres.get(("203", x["texte"]), x["texte"]))}</a></figcaption><p>{E(x["commentaire"])}</p></figure>\n'
                h += "</section>\n"
            h += f'<section><h2>Comment les utiliser dans un devoir ?</h2><p>{E(t["usage"])}</p></section>\n' + fh
            h += '<nav class="sous" aria-label="Autres thèmes"><h2>Citations par thème</h2><ul>' + "".join(f'<li><a href="{y["slug"]}.html"' + (' aria-current="page"' if y is t else "") + f'>{E(maj(y["nom"]))}</a></li>' for y, _ in tous) + "</ul></nav>\n"
            return h
        path = f"citations/{t['slug']}.html"
        tt = PS.court(f"Citations sur {t['nom']} : {n} phrases vérifiées et expliquées", f"Citations sur {t['nom']} : {n} phrases vérifiées", f"{n} citations sur {t['nom']}, vérifiées", f"{n} citations sur {t['nom']}")
        PS.simple_page(path, tt, t["description"], f"Citations sur {t['nom']}", body, reg, MC, [cours_ld(f"Citations sur {t['nom']}", t["description"], f"{SITE}/{path}"), fl])
    if TH:
        def body(p):
            h = '<p class="reponse">Des citations classées par thème, recopiées depuis le texte des œuvres et jamais de seconde main. Chacune est donnée avec son auteur, son passage et son sens.</p>\n<div class="defile"><table class="faits mots"><tr><th scope="col">Thème</th><th scope="col">Citations</th><th scope="col">Exemple</th></tr>'
            for t, r in tous:
                q_, b, _ = r[0][1][0]
                h += f'<tr><td><a href="{t["slug"]}.html"><strong>{E(maj(t["nom"]))}</strong></a></td><td>{compte(t, r)}</td><td>« {E(q_["texte"])} » ({E(b["author"])})</td></tr>'
            h += '</table></div>\n<section><h2>Citations par œuvre</h2><ul class="puces">' + "".join(f'<li><a href="{p.rel(f"{base}/{b["slug"]}/citations.html")}">{E(b["title"])}</a>, {E(b["author"])} ({len(c["citations"])} citations)</li>' for b, c, base in O if c.get("citations")) + "</ul></section>\n"
            return h
        noc = sum(1 for b, c, base in O if c.get("citations"))
        PS.simple_page("citations/index.html", f"Citations littéraires vérifiées : {len(tous)} thèmes, {noc} œuvres", f"Citations sur l’amour, la liberté, la mort, l’argent, le courage : {len(tous)} thèmes et {noc} œuvres. Chaque phrase est vérifiée dans le texte, puis expliquée.", "Citations littéraires", body, reg)
