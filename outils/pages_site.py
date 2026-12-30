"""Pages transversales : bac 2027, listes, études de données, confiance (à propos, charte),
sitemaps par type + index, robots.txt (robots des IA autorisés), llms.txt."""
import csv, json, os, re
from commun import *
import pages_contenu as PC

PIECES = {471, 605}   # pièces rangées ailleurs que dans Drame ou Comédie (Ubu roi, Les affaires sont les affaires)
RECITS = {22, 80, 418, 487, 685, 777}   # récits rangés dans une catégorie d’idées
QUOI_LIRE = []   # pages de conseil (pages_listes.py), en tête de l’index des listes

def table_livres(p, rows, cols):
    """rows : [(livre, données)] ; cols : [(entête, fonction(livre, données) -> html)]"""
    h = '<div class="defile"><table class="faits classement"><tr><th scope="col">#</th>' + "".join(f'<th scope="col">{E(c)}</th>' for c, _ in cols) + "</tr>"
    for k, (b, d) in enumerate(rows):
        h += f"<tr><td>{k+1}</td>" + "".join(f"<td>{fn(b, d)}</td>" for _, fn in cols) + "</tr>"
    return h + "</table></div>\n"

def court(*candidats, n=60):
    """Premier titre qui tient en n caractères (les nombres sont calculés : la longueur varie) ; sinon le dernier."""
    return next((c for c in candidats if len(c) <= n), candidats[-1])

def lien(p, b): return f'<a href="{p.rel("livres/" + b["slug"] + ".html")}">{E(b["title"])}</a>'

def simple_page(path, title, desc, h1, body, reg, crumb_mid=None, lds=(), sticky=None):
    p = Page(path)
    cr = [("Accueil", SITE + "/")] + (crumb_mid or []) + [(h1, p.url)]
    h = p.head(title, desc, None, [org_ld(), crumbs_ld(cr)] + list(lds))
    h += crumbs_html(cr, p.rel)
    h += f'<article class="redac"><h1>{E(h1)}</h1>\n<p class="sign">Rédaction Éditions Promet · mise à jour le <time datetime="%%MAJISO%%">%%MAJ%%</time></p>\n'
    h += body(p) + "</article>\n"
    write_page(path, h + p.foot(sticky), reg)

BAC_2027 = [
    ("Poésie du XIXe au XXIe siècle", [
        ("Arthur Rimbaud", "Cahier de Douai", "Émancipations créatrices", "oeuvres/cahier-de-douai-rimbaud.html", None),
        ("Francis Ponge", "La Rage de l’expression", "Dans l’atelier du poète", None, "protégée"),
        ("Hélène Dorion", "Mes forêts", "La poésie, la nature, l’intime", None, "protégée")]),
    ("Littérature d’idées du XVIe au XVIIIe siècle", [
        ("Étienne de La Boétie", "Discours de la servitude volontaire", "« Défendre » et « entretenir » la liberté", 316, None),
        ("Fontenelle", "Entretiens sur la pluralité des mondes", "Le goût de la science", 351, None),
        ("Françoise de Graffigny", "Lettres d’une Péruvienne", "« Un nouvel univers s’est offert à mes yeux »", "oeuvres/lettres-d-une-peruvienne-graffigny.html", None)]),
    ("Roman et récit du Moyen Âge au XXIe siècle", [
        ("Chrétien de Troyes", "Le Chevalier de la charrette", "Le roman et l’invention de l’amour (voie générale) · Héroïsme et amour (voie technologique)", None, "édition bilingue moderne"),
        ("Émile Zola", "Pot-Bouille (voie générale)", "Dévoiler les rouages de la société", 630, None),
        ("Émile Zola", "Thérèse Raquin (voie technologique)", "Anatomie des passions", 108, None),
        ("Simone Schwarz-Bart", "Pluie et vent sur Télumée Miracle", "Tisser les mémoires, habiter le monde", None, "protégée")]),
    ("Théâtre du XVIIe au XXIe siècle", [
        ("Pierre Corneille", "Le Menteur", "Mensonge et comédie", "oeuvres/le-menteur-corneille.html", None),
        ("Alfred de Musset", "On ne badine pas avec l’amour", "Les jeux du cœur et de la parole", 455, None),
        ("Nathalie Sarraute", "Pour un oui ou pour un non", "Théâtre et dispute", None, "protégée")]),
]
# Année scolaire 2027-2028 (épreuves de juin 2028) : seul l’objet d’étude « poésie » est renouvelé, les neuf autres œuvres restent.
# Liste relue le 30/12/2026 sur la page de l’académie de Lille, qui reproduit la note de service du BO n° 41 du 29 octobre 2026.
BAC_2028 = [
    ("Poésie du XIXe au XXIe siècle", [
        ("Paul Verlaine", "Poèmes saturniens", "Des chants bizarres / Nostalgiques et révoltés", None, None),
        ("Louis Aragon", "Le Roman inachevé", "Écrire l’Histoire, écrire son histoire", None, "protégée"),
        ("Andrée Chedid", "Textes pour la terre aimée et Terre regardée", "Visages de la terre, voix de la poésie", None, "protégée")]),
] + BAC_2027[1:]
BAC_2028_POESIE = [(a, t, pc) for a, t, pc, *_ in BAC_2028[0][1]]
BO_2027 = ("BO n° 30 du 24 juillet 2025", "https://www.education.gouv.fr/bo/2025/Hebdo30/MENE2518792N")
BO_2028 = ("BO n° 41 du 29 octobre 2026", "https://www.education.gouv.fr/bo/2026/Hebdo41/MENE2626341N")
LILLE_2028 = "https://pedagogie.ac-lille.fr/lettres/nouveau-programme-limitatif-des-classes-de-premiere-pour-lannee-27-28/"

def nb_oeuvres(prog):
    """Nombre d’œuvres pour un élève : la ligne propre à la voie technologique remplace une ligne de la voie générale."""
    return sum(1 for _, l in prog for a, t, *_ in l if "(voie technologique)" not in t)

def generate(books, data, pct, contenus, textes, cats, auths, cat_slug, auth_slug, reg):
    byid = {b["id"]: b for b in books}
    PC.generate_textes(books, textes, reg)
    fr = [(b, data[b["id"]]) for b in books if b["id"] in data and b["lang"] == "fr"]

    # ---- Bac de français 2027 et 2028 ----
    def au_catalogue(a, t):
        """Livre du catalogue qui porte ce titre et cet auteur, s’il existe (une œuvre ajoutée plus tard est reliée d’elle-même)."""
        st, sa = slugify(re.sub(r"\s*\(.*?\)", "", t)), slugify(nom_court(a))
        return next((b for b in books if b["lang"] == "fr" and slugify(b["title"]) == st and sa in slugify(b["author"])), None)
    def tables_bac(p, prog):
        h = ""
        for obj, lst in prog:
            h += f'<section><h2>{E(obj)}</h2><div class="defile"><table class="faits"><tr><th scope="col">Œuvre</th><th scope="col">Parcours</th><th scope="col">Longueur et temps de lecture</th><th scope="col">Sur Promet</th></tr>'
            for a, t, parcours, ref, note in lst:
                if ref is None and note != "protégée":
                    b = au_catalogue(a, t)
                    if b: ref = b["id"]
                if isinstance(ref, int) and ref in byid:
                    b, d = byid[ref], data.get(ref, {})
                    cell = f'{nb(d["mots"])} mots · {duree(d["lecture_min"])}' if d else "—"
                    sur = f'<a href="{p.rel("livres/" + b["slug"] + ".html")}">Fiche gratuite, texte dans l’application' + (" et livre audio" if b["audio"] else "") + "</a>"
                elif isinstance(ref, str):
                    cell, sur = "—", (f'<a href="{p.rel(ref)}">Fiches et texte (Wikisource)</a>' if os.path.exists(os.path.join(ROOT, ref)) else "fiches en préparation")
                else:
                    cell, sur = "—", ("œuvre encore protégée par le droit d’auteur : pas au catalogue" if note == "protégée" else "pas encore au catalogue")
                h += f"<tr><td><strong>{E(t)}</strong><br>{E(a)}</td><td>{E(parcours)}</td><td>{cell}</td><td>{sur}</td></tr>"
            h += "</table></div></section>\n"
        return h
    def methodes_bac(p, cursives):
        return ('<section><h2>Les méthodes pour l’écrit et l’oral</h2><ul class="puces">'
                f'<li><a href="{p.rel("methode/oral-bac-francais.html")}">L’oral du bac de français</a> : déroulé, barème et questions d’entretien.</li>'
                f'<li><a href="{p.rel("methode/explication-lineaire.html")}">L’explication linéaire</a>, et nos <a href="{p.rel("explications-lineaires.html")}">explications rédigées</a>.</li>'
                f'<li><a href="{p.rel("methode/commentaire-de-texte.html")}">Le commentaire de texte</a> et <a href="{p.rel("methode/dissertation-francais.html")}">la dissertation</a>.</li>'
                f'<li><a href="{p.rel("methode/question-de-grammaire.html")}">La question de grammaire</a> et <a href="{p.rel("methode/figures-de-style.html")}">les figures de style</a>.</li>'
                f'<li><a href="{p.rel("quiz-litterature.html")}">Les quiz</a> pour vérifier sa lecture.</li><li><a href="{p.rel("listes/lectures-cursives-bac-francais-2027.html")}">Les lectures cursives</a> : {cursives}</li></ul></section>\n')
    n27, n28 = nb_oeuvres(BAC_2027), nb_oeuvres(BAC_2028)
    def bac_body(p):
        h = (f'<p class="reponse">Pour l’épreuve anticipée de français de juin 2027, le programme national compte {n27} œuvres réparties en {len(BAC_2027)} objets d’étude '
             '(note de service du 4 juillet 2025, Bulletin officiel n° 30 du 24 juillet 2025). Voici chaque œuvre, son parcours, sa longueur et nos fiches.</p>\n')
        h += tables_bac(p, BAC_2027)
        h += ('<section><h2>Ce qui change pour le bac 2028</h2><p>Pour l’année 2027-2028 (épreuves de juin 2028), l’objet d’étude « poésie » est renouvelé '
              '(note de service publiée au Bulletin officiel n° 41 du 29 octobre 2026) :</p><ul class="puces">'
              + "".join(f"<li><strong>{E(t)}</strong>, {E(a)}. Parcours : {E(pc)}.</li>" for a, t, pc in BAC_2028_POESIE) + "</ul>"
              f'<p>Les {n28 - len(BAC_2028_POESIE)} autres œuvres restent au programme. La liste complète est sur la page <a href="{p.rel("bac-francais-2028.html")}">bac de français 2028</a>.</p></section>\n')
        h += methodes_bac(p, "que lire avec chaque œuvre, d’un autre siècle.")
        h += ('<section><h2>Sources</h2><p>Listes établies d’après les notes de service publiées au Bulletin officiel de l’Éducation nationale '
              f'(<a href="{BO_2027[1]}">{BO_2027[0]}</a>, <a href="{BO_2028[1]}">{BO_2028[0]}</a>). '
              'Vérifiez toujours la liste de votre classe auprès de votre professeur : la voie technologique a des limites d’extraits différentes.</p></section>\n')
        return h
    simple_page("bac-francais-2027.html", f"Bac de français 2027 : les {n27} œuvres au programme",
                f"Les {n27} œuvres du bac de français 2027 par objet d’étude, avec leurs parcours, le temps de lecture mesuré et nos fiches vérifiées sur le texte.",
                "Bac de français 2027 : les œuvres au programme", bac_body, reg)
    sortent = [(a, t) for a, t, *_ in BAC_2027[0][1]]
    def bac28_body(p):
        h = (f'<p class="reponse">Pour l’épreuve anticipée de français de juin 2028, le programme national compte {n28} œuvres réparties en {len(BAC_2028)} objets d’étude '
             '(note de service publiée au Bulletin officiel n° 41 du 29 octobre 2026). Seule la poésie change par rapport à 2027. Voici chaque œuvre, son parcours, sa longueur et nos fiches.</p>\n')
        h += tables_bac(p, BAC_2028)
        h += ('<section><h2>Ce qui change par rapport au bac 2027</h2><p>Un seul objet d’étude est renouvelé : la poésie. '
              f'Trois recueils sortent du programme : {", ".join(f"{E(t)} ({E(nom_court(a))})" for a, t in sortent)}. Trois recueils les remplacent :</p><ul class="puces">'
              + "".join(f"<li><strong>{E(t)}</strong>, {E(a)}. Parcours : {E(pc)}.</li>" for a, t, pc in BAC_2028_POESIE) + "</ul>"
              f'<p>En littérature d’idées, en roman et au théâtre, les œuvres et les parcours sont ceux de 2027 : nos fiches restent donc valables. '
              f'La liste de l’année précédente est sur la page <a href="{p.rel("bac-francais-2027.html")}">bac de français 2027</a>.</p></section>\n')
        h += ('<section><h2>En voie technologique</h2><p>La liste est la même, avec quatre différences. Le roman de Zola est Thérèse Raquin, et non Pot-Bouille. '
              'Le parcours du Chevalier de la charrette s’intitule « Héroïsme et amour ». Le Roman inachevé se limite à la partie « 3 ». '
              'Les Entretiens sur la pluralité des mondes se limitent aux trois premiers soirs.</p></section>\n')
        h += methodes_bac(p, "la liste 2027 vaut pour toutes les œuvres, sauf les trois recueils de poésie.")
        h += ('<section><h2>Sources</h2><p>Liste établie d’après la note de service publiée au Bulletin officiel de l’Éducation nationale '
              f'(<a href="{BO_2028[1]}">{BO_2028[0]}</a>), relue le 30 décembre 2026 sur la <a href="{LILLE_2028}" rel="noopener">page de l’académie de Lille</a> qui la reproduit. '
              'Vérifiez toujours la liste de votre classe auprès de votre professeur.</p></section>\n')
        return h
    simple_page("bac-francais-2028.html", f"Bac de français 2028 : les {n28} œuvres et leurs parcours",
                f"Les {n28} œuvres du bac de français 2028 par objet d’étude. La poésie change : Verlaine, Aragon, Chedid. Les {n28 - len(BAC_2028_POESIE)} autres œuvres restent, avec leurs parcours.",
                "Bac de français 2028 : les œuvres au programme", bac28_body, reg)

    # ---- Listes ----
    listes = []
    def liste(slug, title, h1, desc, intro, rows, cols, methode, groupes=None):
        """groupes : [(titre, phrase, lignes)] pour découper le tableau ; rows garde l’ordre d’affichage complet"""
        listes.append((slug, h1, len(rows)))
        def body(p):
            tab = "".join(f"<section><h2>{E(t)}</h2><p>{ph}</p>{table_livres(p, r, cols)}</section>\n" for t, ph, r in groupes) if groupes else table_livres(p, rows, cols)
            return f'<p class="reponse">{intro}</p>\n' + tab + f'<section><h2>Méthode</h2><p>{methode}</p></section>\n'
        il = {"@context": "https://schema.org", "@type": "ItemList", "name": h1, "numberOfItems": len(rows), "itemListElement": [
            {"@type": "ListItem", "position": k + 1, "url": f"{SITE}/livres/{b['slug']}.html", "name": b["title"]} for k, (b, d) in enumerate(rows)]}
        simple_page(f"listes/{slug}.html", title, desc, h1, body, reg, [("Listes de lecture", SITE + "/listes/index.html")], [il])
    M_MOTS = "Nombre de mots compté par nos scripts sur le texte intégral de chaque édition Promet (préfaces et notes d’éditeur exclues quand elles sont identifiables). Temps de lecture calculé à 230 mots par minute, vitesse moyenne d’un lecteur adulte en français."
    col_mots = ("Mots", lambda b, d: f'{nb(d["mots"])}')
    col_temps = ("Lecture", lambda b, d: duree(d["lecture_min"]))
    col_t = ("Livre", lambda b, d: lien(p_dummy, b))
    col_a = ("Auteur", lambda b, d: E(b["author"]))
    courts = sorted([x for x in fr if x[1]["lecture_min"] <= 120 and x[1]["mots"] >= 3000], key=lambda x: x[1]["mots"])
    global p_dummy
    p_dummy = Page("listes/x.html")
    # Vues Wikipédia de l’œuvre : une biographie hérite des vues de la personne, on ne la classe donc pas par notoriété.
    vues_mc = {int(r["id"]): int(r["vues_wiki_12m"] or 0) for r in csv.DictReader(open(os.path.join(ROOT, "seo", "mots-cles.csv"), encoding="utf-8"))}
    connu = lambda x: (-(0 if x[0]["id"] in (803, 713) else vues_mc.get(x[0]["id"], 0)), x[1]["mots"])
    col_tg = ("Livre", lambda b, d: f'{lien(p_dummy, b)}<br><small>{E(b["category"])}</small>')
    tranches = [("Moins de 45 minutes", 0, 45), ("De 45 minutes à 1 heure", 45, 60), ("De 1 heure à 1 h 30", 60, 90), ("De 1 h 30 à 2 heures", 90, 121)]
    gr = [(t, sorted([x for x in courts if a <= x[1]["lecture_min"] < z], key=connu)) for t, a, z in tranches]
    gr = [(t, f"{len(r)} titres, du plus connu au moins connu.", r) for t, r in gr if r]
    liste("livres-courts-a-lire-en-une-soiree", court(f"{len(courts)} livres courts à lire en une soirée, classés par durée", f"{len(courts)} livres courts à lire en une soirée"),
          "Livres courts à lire en une soirée", f"{len(courts)} classiques qui se lisent en 2 heures ou moins, rangés par durée : moins de 45 minutes, 1 heure, 1 h 30 ou 2 heures. Temps mesurés sur le texte.",
          f"Combien de temps avez-vous ce soir ? Ces {len(courts)} classiques se lisent en deux heures ou moins à vitesse moyenne. Ils sont rangés par durée, avec les titres les plus connus en tête de chaque tableau : Antigone de Sophocle demande {duree(data[187]['lecture_min'])}, Boule de suif {duree(data[521]['lecture_min'])}, La Mare au diable {duree(data[449]['lecture_min'])}.",
          [x for _, _, r in gr for x in r], [col_tg, col_a, col_temps], M_MOTS + " Dans chaque tableau, l’ordre suit le nombre de consultations de l’article Wikipédia de l’œuvre sur douze mois, relevé en décembre 2026.", gr)
    moins100 = sorted([x for x in fr if x[1]["pages"] < 100 and x[1]["mots"] >= 3000], key=lambda x: x[1]["pages"])
    THEATRE = ("Drame", "Comédie"); IDEES = ("Philosophie", "Essai", "Politique", "Économie", "Business", "Développement", "Développement personnel", "Spiritualité", "Science", "Santé", "Stratégie", "Art", "Biographie", "Cuisine", "Voyage", "Histoire", "Psychologie")
    est_piece = lambda b: (b["category"] in THEATRE and b["id"] != 805) or b["id"] in PIECES
    est_idees = lambda b: b["category"] in IDEES and b["id"] not in RECITS
    g3 = [("Romans, contes, nouvelles et poésie", "Les récits et les recueils, du plus court au plus long.", [x for x in moins100 if not est_piece(x[0]) and not est_idees(x[0])]),
          ("Pièces de théâtre", "Le compte inclut les noms des personnages et les didascalies : la lecture va donc un peu plus vite.", [x for x in moins100 if est_piece(x[0])]),
          ("Essais, philosophie et histoire", "Des textes brefs, mais souvent plus denses qu’un récit de même longueur.", [x for x in moins100 if not est_piece(x[0]) and est_idees(x[0])])]
    liste("classiques-de-moins-de-100-pages", court(f"{len(moins100)} classiques de moins de 100 pages, classés par genre", f"{len(moins100)} classiques de moins de 100 pages"),
          "Classiques de moins de 100 pages", f"{len(moins100)} classiques de moins de 100 pages (250 mots par page), classés par genre : récits, théâtre, essais. Nombre de pages et temps de lecture mesurés.",
          f"{len(moins100)} œuvres du catalogue tiennent en moins de 100 pages de 250 mots : {len(g3[0][2])} récits et recueils, {len(g3[1][2])} pièces de théâtre et {len(g3[2][2])} essais. Une édition de poche avec préface et notes peut dépasser ce nombre ; ici, seul le texte compte.",
          [x for _, _, r in g3 for x in r], [col_t, col_a, ("Pages", lambda b, d: str(d["pages"])), col_temps], M_MOTS, g3)
    stoi_ids = [5, 10, 31, 478, 479, 606, 607, 783, 498]
    stoi = [(byid[i], data[i]) for i in stoi_ids if i in byid and i in data]
    stoi.sort(key=lambda x: x[1]["mots"])
    liste("livres-sur-le-stoicisme", court(f"Livres sur le stoïcisme : {len(stoi)} textes antiques par durée", f"Stoïcisme : {len(stoi)} textes antiques par durée"),
          "Livres sur le stoïcisme (et leurs voisins antiques)", f"{len(stoi)} textes antiques pour lire les stoïciens : Sénèque, Épictète, Marc Aurèle, puis Cicéron et Lucrèce pour comparer. Longueur et temps de lecture mesurés.",
          "Les textes fondateurs du stoïcisme sont courts : la plupart se lisent en moins de deux heures. Classés du plus court au plus long, avec Cicéron et Lucrèce (épicurien) pour comparer.",
          stoi, [col_t, col_a, col_mots, col_temps, ("Audio", lambda b, d: "oui" if b["audio"] else "—")],
          M_MOTS + " Sélection : œuvres de Sénèque, Épictète et Marc Aurèle présentes au catalogue, plus Cicéron (De la vieillesse) et Lucrèce (De la nature) pour l’éclairage antique.")
    philo = sorted([x for x in fr if x[0]["category"] == "Philosophie"], key=lambda x: (-x[1]["lisibilite"]))[:20]
    liste("livres-de-philosophie-pour-debuter", court(f"Philosophie pour débuter : les {len(philo)} classiques les plus lisibles", f"Philosophie pour débuter : {len(philo)} classiques par lisibilité", n=62),
          "Livres de philosophie pour débuter", f"Par où commencer la philosophie ? Les {len(philo)} classiques les plus lisibles du catalogue, classés d’après la longueur de leurs phrases et de leurs mots.",
          "Par où commencer la philosophie ? Nous avons mesuré la lisibilité de chaque classique de philosophie du catalogue (longueur des phrases et des mots). Voici les 20 plus accessibles.",
          philo, [col_t, col_a, ("Lisibilité", lambda b, d: f'{d["lisibilite"]}/100'), ("Mots/phrase", lambda b, d: nb(d["mots_par_phrase"])), col_temps],
          "Indice de Kandel-Moles (adaptation française de l’indice de Flesch) : 207 − 1,015 × (mots par phrase) − 73,6 × (syllabes par mot). Plus il est élevé, plus le texte est facile. " + M_MOTS)
    argent = sorted([x for x in fr if x[0]["category"] in ("Business", "Économie")], key=lambda x: x[1]["mots"])[:25]
    liste("livres-pour-comprendre-l-argent-et-l-economie", f"Comprendre l’argent et l’économie : {len(argent)} classiques à lire",
          "Livres pour comprendre l’argent et l’économie", f"{len(argent)} classiques d’économie, de commerce et d’argent, du plus court au plus long. Le premier se lit en {duree(argent[0][1]['lecture_min'])}. Nombre de mots et temps de lecture mesurés.",
          "Ces classiques d’économie, de commerce et d’argent sont classés du plus court au plus long, pour commencer par ceux qui se lisent en une heure.",
          argent, [col_t, col_a, col_mots, col_temps], M_MOTS + " Sélection : catégories « Business » et « Économie » du catalogue.")
    aud1 = sorted([(b, data[b["id"]]) for b in books if b["audio"] and data.get(b["id"], {}).get("ecoute_reelle") and data[b["id"]]["ecoute_min"] <= 65], key=lambda x: x[1]["ecoute_min"])
    liste("livres-audio-courts-gratuits", court(f"{len(aud1)} livres audio gratuits et courts, de {duree(aud1[0][1]['ecoute_min'])} à {duree(aud1[-1][1]['ecoute_min'])}", f"{len(aud1)} livres audio gratuits et courts"), "Livres audio courts et gratuits",
          f"{len(aud1)} livres audio courts, de {duree(aud1[0][1]['ecoute_min'])} à {duree(aud1[-1][1]['ecoute_min'])}, à écouter en entier, gratuitement et sans inscription. Durées mesurées sur le fichier.",
          f"Ces {len(aud1)} classiques s’écoutent en une heure environ, le temps d’un trajet ou d’une promenade. Tous sont en version intégrale et en écoute libre, du plus court au plus long.",
          aud1, [("Livre audio", lambda b, d: f'<a href="{p_dummy.rel("livres/" + b["slug"] + "/livre-audio.html")}">{E(b["title"])}</a>'), col_a, ("Durée", lambda b, d: duree(d["ecoute_min"])), ("Genre", lambda b, d: E(b["category"]))],
          "Durées réelles des enregistrements des Éditions Promet. Voix de synthèse, contrôlée avant publication.")
    th = sorted([x for x in fr if x[0]["category"] in ("Comédie", "Drame") and x[0]["author"] in ("Molière", "Jean Racine", "Pierre Corneille", "Marivaux", "Beaumarchais", "Alfred de Musset", "Victor Hugo", "Edmond Rostand", "William Shakespeare", "Sophocle", "Euripide", "Aristophane") and 3000 <= x[1]["mots"]], key=lambda x: x[1]["mots"])
    if len(th) >= 10:
        liste("pieces-de-theatre-classiques", f"{len(th)} pièces de théâtre classiques classées par longueur", "Pièces de théâtre classiques à lire",
              f"{len(th)} pièces de théâtre classiques de Molière, Racine, Corneille, Marivaux ou Shakespeare, classées par longueur, avec le temps de lecture.",
              f"{len(th)} pièces de Molière, Racine, Corneille, Shakespeare et d’autres auteurs étudiés en classe, de la plus courte à la plus longue. La plus brève se lit en {duree(th[0][1]['lecture_min'])}.",
              th, [("Pièce", lambda b, d: lien(p_dummy, b)), col_a, col_mots, col_temps], M_MOTS + " Le compte inclut les noms des personnages et les didascalies.")
    vues = {int(r["id"]): int(r["vues_wiki_12m"] or 0) for r in csv.DictReader(open(os.path.join(ROOT, "seo", "mots-cles.csv"), encoding="utf-8"))} if os.path.exists(os.path.join(ROOT, "seo", "mots-cles.csv")) else {}
    pop = sorted([(b, data[b["id"]]) for b in books if vues.get(b["id"], 0) > 40000 and b["id"] in data and b["category"] in ("Roman", "Classiques", "Drame", "Aventure", "Historique", "Comédie", "Fantastique", "Policier", "Romance", "Contes", "Science-fiction", "Jeunesse", "Poésie", "Thriller", "Philosophie", "Politique")
                  and not re.match(r"(Honoré de|Victor Hugo|Vie de|Histoire de)", b["title"])], key=lambda x: -vues[x[0]["id"]])[:50]
    if len(pop) >= 30:
        liste("classiques-les-plus-recherches", f"Les {len(pop)} classiques les plus recherchés et leur durée", f"Les {len(pop)} classiques les plus recherchés",
              f"Quels classiques lire en premier ? Les {len(pop)} œuvres de notre catalogue les plus consultées sur Wikipédia en français, avec leur temps de lecture.",
              f"Pour choisir par quel classique commencer, voici les {len(pop)} œuvres de notre catalogue dont l’article Wikipédia en français a été le plus consulté en un an, avec le temps qu’il faut pour les lire.",
              pop, [col_t, col_a, ("Vues Wikipédia", lambda b, d: nb(vues[b["id"]])), col_temps],
              "Nombre de consultations de l’article Wikipédia en français de chaque œuvre sur douze mois, relevé en décembre 2026. Une adaptation au cinéma peut faire monter une œuvre. " + M_MOTS)
    def idx_listes(p):
        return '<p class="reponse">Des listes de lecture construites à partir de nos mesures sur le texte intégral : longueur, temps de lecture, lisibilité.</p><h2>Quoi lire ? Nos conseils</h2><ul class="puces">' + "".join(f'<li><a href="{s}.html">{E(h)}</a></li>' for s, h, n in QUOI_LIRE) + '</ul><h2>Classements par longueur et par sujet</h2><ul class="puces">' + "".join(
            f'<li><a href="{s}.html">{E(h)}</a> ({n} livres)</li>' for s, h, n in listes) + '<li><a href="morales-des-fables-de-la-fontaine.html">Morales des Fables de La Fontaine</a></li><li><a href="poemes-courts-a-apprendre.html">Poèmes courts à apprendre par cœur</a></li></ul>\n'
    n_listes = len(QUOI_LIRE) + len(listes) + 2   # + morales des Fables et poèmes courts (pages_methode.py)
    simple_page("listes/index.html", court(f"Quoi lire ? {n_listes} listes de classiques avec durée et niveau", f"Quoi lire ? {n_listes} listes de classiques"),
                f"{n_listes} listes pour choisir un classique : lectures cursives du bac, livres pour la seconde, classiques faciles, ordre des Zola, livres courts. Durées mesurées.", "Quoi lire ? Nos listes de lecture", idx_listes, reg)

    # ---- Études de données ----
    etudes = []
    def etude(slug, title, h1, desc, body_fn):
        etudes.append((slug, h1))
        simple_page(f"etudes/{slug}.html", title, desc, h1, body_fn, reg, [("Études", SITE + "/etudes/index.html")],
                    [{"@context": "https://schema.org", "@type": "Dataset", "name": h1, "description": desc, "creator": {"@id": ORG_ID},
                      "license": "https://creativecommons.org/licenses/by/4.0/", "url": f"{SITE}/etudes/{slug}.html", "isAccessibleForFree": True}])
    plus_courts = sorted(fr, key=lambda x: x[1]["mots"])[:50]
    plus_courts = [x for x in plus_courts if x[1]["mots"] >= 2000][:50]
    def b_courts(p):
        return (f'<p class="reponse">Le plus court des classiques de notre catalogue, {E(plus_courts[0][0]["title"])} de {E(plus_courts[0][0]["author"])}, compte {nb(plus_courts[0][1]["mots"])} mots et se lit en {duree(plus_courts[0][1]["lecture_min"])}. '
                + f'Les 50 plus courts se lisent tous en moins de {duree(plus_courts[-1][1]["lecture_min"])}.</p>\n'
                + table_livres(p, plus_courts, [("Livre", lambda b, d: lien(p, b)), ("Auteur", lambda b, d: E(b["author"])), ("Mots", lambda b, d: f'{nb(d["mots"])}'), ("Lecture", lambda b, d: duree(d["lecture_min"]))])
                + f'<section><h2>Méthode</h2><p>{M_MOTS} Corpus : {len(fr)} œuvres en français du catalogue Promet ; textes de moins de 2 000 mots exclus. Données libres de réutilisation (CC BY 4.0) avec un lien vers cette page.</p></section>\n')
    etude("les-50-classiques-les-plus-courts", f"Les {len(plus_courts)} classiques les plus courts, mesurés mot par mot",
          "Les 50 classiques les plus courts", f"Les {len(plus_courts)} classiques les plus courts du catalogue, comptés mot par mot. Le premier se lit en {duree(plus_courts[0][1]['lecture_min'])}, le dernier en {duree(plus_courts[-1][1]['lecture_min'])}.", b_courts)
    plus_longs = sorted(fr, key=lambda x: -x[1]["mots"])[:30]
    def b_longs(p):
        b0, d0 = plus_longs[0]
        return (f'<p class="reponse">{E(b0["title"])} de {E(b0["author"])} est le plus long classique du catalogue Promet : {nb(d0["mots"])} mots, soit environ {duree(d0["lecture_min"])} de lecture, ou {round(d0["lecture_min"] / 30)} séances de 30 minutes.</p>\n'
                + table_livres(p, plus_longs, [("Livre", lambda b, d: lien(p, b)), ("Auteur", lambda b, d: E(b["author"])), ("Mots", lambda b, d: f'{nb(d["mots"])}'), ("Lecture", lambda b, d: duree(d["lecture_min"])), ("Pages (équiv.)", lambda b, d: str(d["pages"]))])
                + f'<section><h2>Méthode</h2><p>{M_MOTS}</p></section>\n')
    etude("les-30-classiques-les-plus-longs", f"Les {len(plus_longs)} classiques les plus longs : combien d’heures ?",
          "Les 30 classiques les plus longs", court(f"Les {len(plus_longs)} plus longs classiques du catalogue, comptés mot par mot. Le premier, {plus_longs[0][0]['title']}, demande {duree(plus_longs[0][1]['lecture_min'])} de lecture.",
                                                    f"Les {len(plus_longs)} plus longs classiques du catalogue, comptés mot par mot, avec le temps qu’il faut pour lire chacun.", n=155), b_longs)
    bac_ids = [316, 351, 630, 108, 455]
    bac_rows = [(byid[i], data[i]) for i in bac_ids if i in data]
    def b_bac(p):
        tot = sum(d["lecture_min"] for b, d in bac_rows if b["id"] != 316) + 55
        return (f'<p class="reponse">Lire les œuvres du bac de français 2027 disponibles dans le domaine public prend environ {duree(tot)} (à 230 mots/min). '
                f'Pot-Bouille, la plus longue, demande à elle seule {duree(data[630]["lecture_min"])} ; On ne badine pas avec l’amour se lit en {duree(data[455]["lecture_min"])}.</p>\n'
                + table_livres(p, sorted(bac_rows, key=lambda x: x[1]["mots"]), [("Œuvre", lambda b, d: lien(p, b)), ("Auteur", lambda b, d: E(b["author"])), ("Mots", lambda b, d: f'{nb(d["mots"])}'), ("Lecture", lambda b, d: duree(d["lecture_min"])), ("Lisibilité", lambda b, d: f'{d["lisibilite"]}/100')])
                + '<p class="note">Discours de la servitude volontaire : le volume Promet contient aussi une introduction, le Mémoire sur l’édit de janvier 1562 et une lettre de Montaigne ; le Discours seul compte environ 12 700 mots (≈ 55 min).</p>'
                + f'<section><h2>Planning conseillé</h2><p>À raison de 30 minutes par jour, ces œuvres se lisent en {round(tot / 30)} jours. Commencées en janvier, elles sont terminées avant les vacances de printemps, ce qui laisse avril et mai pour les explications linéaires.</p></section>'
                + f'<section><h2>Méthode</h2><p>{M_MOTS} Liste officielle : <a href="{p.rel("bac-francais-2027.html")}">œuvres du bac de français 2027</a>.</p></section>\n')
    etude("temps-de-lecture-oeuvres-bac-francais-2027", "Œuvres du bac de français 2027 : temps de lecture mesuré",
          "Combien de temps pour lire les œuvres du bac 2027 ?", f"Le temps de lecture de {len(bac_rows)} œuvres du bac de français 2027, mesuré sur le texte, et un planning à 30 minutes par jour pour tout finir à temps.", b_bac)
    lisibles = sorted([x for x in fr if x[1]["mots"] > 5000 and x[0]["category"] not in ("Drame", "Comédie") and x[0]["id"] not in PIECES], key=lambda x: -x[1]["lisibilite"])
    def b_lisib(p):
        top, bas = lisibles[:20], lisibles[-20:][::-1]
        cols = [("Livre", lambda b, d: lien(p, b)), ("Auteur", lambda b, d: E(b["author"])), ("Indice", lambda b, d: str(d["lisibilite"])), ("Mots/phrase", lambda b, d: nb(d["mots_par_phrase"]))]
        return (f'<p class="reponse">Selon l’indice de Kandel-Moles calculé sur le texte intégral, le classique le plus facile à lire du catalogue est {E(top[0][0]["title"])} ({top[0][1]["lisibilite"]}/100) et le plus difficile {E(bas[0][0]["title"])} ({bas[0][1]["lisibilite"]}/100).</p>\n'
                + '<h2>Les 20 classiques les plus faciles à lire</h2>' + table_livres(p, top, cols)
                + '<h2>Les 20 classiques les plus difficiles à lire</h2>' + table_livres(p, bas, cols)
                + f'<section><h2>Méthode</h2><p>Indice de Kandel-Moles = 207 − 1,015 × (mots par phrase) − 73,6 × (syllabes par mot), borné entre 0 et 100. Syllabes estimées par groupes de voyelles avec e muet final. Corpus : {len(lisibles)} œuvres en français (traductions comprises) de plus de 5 000 mots, théâtre exclu (les répliques courtes faussent l’indice). L’indice mesure la difficulté de surface (phrases et mots longs), pas la difficulté des idées.</p></section>\n')
    etude("classiques-les-plus-faciles-et-difficiles-a-lire", "Les 20 classiques les plus faciles et les 20 plus difficiles",
          "Les classiques les plus faciles et les plus difficiles à lire", f"Lisibilité de {len(lisibles)} classiques en français, mesurée sur le texte intégral : les 20 plus faciles, les 20 plus difficiles, et la méthode de calcul.", b_lisib)
    def idx_etudes(p):
        return '<p class="reponse">Nos études s’appuient sur le texte intégral des œuvres du catalogue, mesuré par nos scripts. Les chiffres sont libres de réutilisation (CC BY 4.0) avec un lien vers la page source.</p><ul class="puces">' + "".join(
            f'<li><a href="{s}.html">{E(h)}</a></li>' for s, h in etudes) + "</ul>\n"
    simple_page("etudes/index.html", f"Classiques en chiffres : {len(etudes)} études à réutiliser librement",
                f"{len(etudes)} études sur les classiques, mesurées sur le texte intégral : longueur, temps de lecture, lisibilité, œuvres du bac. Chiffres réutilisables avec un lien.", "Études de données", idx_etudes, reg)

    # ---- Confiance ----
    def apropos(p):
        return ('<p class="reponse">Éditions Promet publie des classiques du domaine public en édition numérique et en livre audio, '
                f'à lire et écouter dans l’application PROMET. Le catalogue compte {len(books)} œuvres.</p>\n'
                '<section><h2>Qui sommes-nous ?</h2><p>Éditions Promet est un service édité par Oscar Sander, entrepreneur individuel (AERIX), installé à Auxerre (Yonne). '
                'Nous mettons en page des textes du domaine public, souvent à partir des transcriptions relues de Wikisource, réalisons les couvertures et produisons des livres audio.</p></section>\n'
                '<section><h2>Ce que nous publions sur ce site</h2><p>Pour chaque œuvre, une fiche gratuite : données mesurées sur le texte intégral (nombre de mots, temps de lecture, lisibilité), '
                'et pour les œuvres les plus étudiées, des résumés, analyses, citations vérifiées et fiches pour le bac. '
                f'Notre méthode de rédaction est détaillée dans la <a href="{p.rel("charte-editoriale.html")}">charte éditoriale</a>.</p></section>\n'
                f'<section><h2>Nous contacter</h2><p>Par e-mail : editionspromet@protonmail.com, ou via le <a href="{p.rel("nous-contacter.html")}">formulaire de contact</a>. '
                f'Informations légales : <a href="{p.rel("mentions-legales.html")}">mentions légales</a>.</p></section>\n')
    simple_page("a-propos.html", f"À propos des Éditions Promet : {len(books)} classiques numériques",
                "Qui sont les Éditions Promet : éditeur numérique de classiques du domaine public et de livres audio, basé à Auxerre.", "À propos des Éditions Promet", apropos, reg,
                lds=[{"@context": "https://schema.org", "@type": "AboutPage", "url": SITE + "/a-propos.html", "mainEntity": {"@id": ORG_ID}}])
    def charte(p):
        return ('<p class="reponse">Nos fiches sont rédigées avec l’aide d’outils d’intelligence artificielle, à partir du texte original de chaque œuvre, '
                'puis contrôlées automatiquement et relues. Aucune citation n’est publiée si elle ne figure pas mot pour mot dans le texte.</p>\n'
                '<section><h2>1. Le texte d’abord</h2><p>Chaque fiche part du texte intégral : notre édition (établie le plus souvent depuis Wikisource), ou Wikisource et le Projet Gutenberg pour les œuvres que nous n’éditons pas encore. '
                'Résumés, analyses et listes de personnages sont produits en lisant ce texte, chapitre par chapitre, jamais de mémoire.</p></section>\n'
                '<section><h2>2. Usage de l’intelligence artificielle</h2><p>Nous utilisons des modèles de langage (Claude, d’Anthropic) comme assistants de rédaction : ils reçoivent le texte réel du chapitre ou de l’œuvre et proposent un brouillon. '
                'Nous le disons clairement parce que c’est la réalité de notre production, et parce que les contrôles qui suivent sont ce qui garantit la qualité.</p></section>\n'
                '<section><h2>3. Contrôles automatiques</h2><ul class="puces"><li>Chaque citation est recherchée mot pour mot dans le texte source ; une seule citation introuvable bloque la publication de la page.</li>'
                '<li>Chaque nom de personnage doit apparaître dans le texte.</li><li>Les pages trop courtes, en double ou remplies de formules creuses sont rejetées.</li>'
                '<li>Les chiffres (mots, temps de lecture, lisibilité) sont calculés par nos scripts, avec la méthode indiquée sur chaque page.</li></ul></section>\n'
                '<section><h2>4. Relecture et corrections</h2><p>Les fiches sont relues par échantillon, en les comparant au texte et aux meilleures ressources existantes. '
                f'Vous avez repéré une erreur ? Écrivez-nous à editionspromet@protonmail.com ou via le <a href="{p.rel("nous-contacter.html")}">formulaire</a> : nous corrigeons et la date de mise à jour de la page change.</p></section>\n'
                '<section><h2>5. Sources et droits</h2><p>Les textes reproduits sont dans le domaine public. Nous ne recopions jamais le contenu d’autres sites (encyclopédies, sites d’aide aux devoirs) : ils servent seulement à vérifier. '
                'Les œuvres encore protégées par le droit d’auteur ne sont ni reproduites ni résumées à partir d’autres sources.</p></section>\n'
                '<section><h2>6. Signature</h2><p>Les fiches sont signées « Rédaction Éditions Promet ». Les livres audio sont lus par des voix de synthèse et contrôlés par transcription automatique.</p></section>\n')
    simple_page("charte-editoriale.html", "Charte éditoriale : comment nous rédigeons nos fiches",
                "Comment les fiches des Éditions Promet sont rédigées : texte original, IA assistée, citations vérifiées mot pour mot, relecture, sources.", "Charte éditoriale", charte, reg)
    ressources(books, reg)

# ---------- ressources pour les enseignants et les CDI : lecteur audio intégrable ----------
def embed_html(b):
    """Petit lecteur à intégrer en iframe (hors sitemap, noindex, canonical vers la fiche du livre)."""
    hub = f"{SITE}/livres/{b['slug']}.html"
    return f'''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(b["title"])} : livre audio (Éditions Promet)</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="{hub}">
<style>body{{margin:0;font:15px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;background:#0b0b0b;color:#f2f2f2}}.w{{display:flex;gap:12px;align-items:center;padding:12px}}
img{{width:54px;height:81px;object-fit:cover;border-radius:4px;flex:none}}.t{{flex:1;min-width:0}}b{{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
span{{color:#aaa;font-size:13px}}audio{{width:100%;margin-top:8px;height:36px}}a{{color:#f2f2f2}}.s{{font-size:12px;color:#999;margin-top:4px}}</style></head>
<body><div class="w"><img src="{SITE}/livres/img/{b["slug"]}.webp" alt="" width="54" height="81"><div class="t"><b>{E(b["title"])}</b><span>{E(b["author"])}</span>
<audio controls preload="none" src="{E(b["audio_url"])}"></audio>
<div class="s">Livre audio gratuit · <a href="{hub}?src=embed" target="_blank" rel="noopener">Éditions Promet</a></div></div></div></body></html>
'''

DROITS_A_VERIFIER = {2, 30, 41}   # texte ou traduction dont les droits ne sont pas établis : pas proposés aux enseignants
def ressources(books, reg):
    al = sorted([b for b in books if b["audio"] and b.get("audio_url")], key=lambda b: b["title"])
    os.makedirs(os.path.join(ROOT, "embed"), exist_ok=True)
    for b in al:   # tous les lecteurs déjà publiés restent en ligne
        open(os.path.join(ROOT, "embed", f"audio-{b['slug']}.html"), "w", encoding="utf-8").write(embed_html(b))
    al = [b for b in al if b["id"] not in DROITS_A_VERIFIER]
    def body(p):
        h = ('<p class="reponse">Professeurs, professeurs documentalistes et bibliothécaires : ces livres audio de classiques s’écoutent gratuitement, sans inscription, '
             f'et peuvent être intégrés dans un ENT, un blog de classe, un Padlet ou le portail du CDI. Il suffit de copier le code du lecteur ci-dessous. {len(al)} titres sont disponibles.</p>\n'
             '<section><h2>Comment intégrer un livre audio ?</h2><ol class="puces"><li>Choisissez le titre dans la liste.</li>'
             '<li>Copiez le code (une balise <code>iframe</code>) et collez-le dans votre page, en mode HTML.</li>'
             '<li>Le lecteur affiche la couverture, le titre et un bouton lecture. Il ne contient ni publicité ni cookie.</li></ol>'
             '<p>Les voix sont des voix de synthèse, et chaque œuvre a une fiche gratuite (résumé court, chiffres, et pour les œuvres du bac : analyses, citations vérifiées et quiz). Le texte intégral se lit dans l’application PROMET : un livre par mois avec le compte gratuit, 2,99 € à l’unité, ou avec un pass.</p></section>\n'
             '<section><h2>Les livres audio à intégrer</h2>\n')
        for b in al:
            code = f'<iframe src="{SITE}/embed/audio-{b["slug"]}.html" width="100%" height="110" style="border:0;max-width:560px" title="{E(b["title"])}, livre audio" loading="lazy"></iframe>'
            h += (f'<details class="integrer"><summary>{E(b["title"])} · {E(b["author"])}</summary>'
                  f'<p><a href="{p.rel("livres/" + b["slug"] + ".html")}">Fiche du livre</a></p>'
                  f'<pre><code>{E(code)}</code></pre></details>\n')
        h += '</section>\n'
        h += ('<section><h2>Autres ressources gratuites pour la classe</h2><ul class="puces">'
              f'<li><a href="{p.rel("bac-francais-2027.html")}">Les œuvres du bac de français 2027</a>, avec fiches, explications linéaires et quiz.</li>'
              f'<li><a href="{p.rel("etudes/index.html")}">Nos études de données</a> (longueur, temps de lecture, lisibilité des classiques), réutilisables sous licence CC BY 4.0.</li>'
              f'<li><a href="{p.rel("listes/index.html")}">Des listes de lecture</a> : livres courts, classiques de moins de 100 pages, philosophie pour débuter.</li>'
              f'<li><a href="{p.rel("defi-lecture-2027.html")}">Le Défi lecture 2027</a>.</li></ul>'
              f'<p>Une question, un besoin pour votre classe ? Écrivez-nous via le <a href="{p.rel("nous-contacter.html")}">formulaire de contact</a>.</p></section>\n')
        return h
    simple_page("ressources-enseignants.html", f"{len(al)} livres audio gratuits à intégrer : profs et CDI",
                f"{len(al)} livres audio de classiques à écouter gratuitement et à intégrer dans un ENT, un blog de classe ou le portail du CDI : copiez le code du lecteur.",
                "Ressources pour les enseignants et les CDI", body, reg)

# ---------- sitemaps, robots, llms ----------
GROUPES = [("livres", r"^livres/[^/]+\.html$"), ("fiches", r"^(livres|oeuvres)/[^/]+/.+\.html$"), ("oeuvres", r"^oeuvres/[^/]+\.html$"),
           ("methode", r"^(methode|citations)/"), ("listes-etudes", r"^(listes|etudes)/"), ("pages", r".*")]
# Pages écrites à la main, publiques et indexables. Jamais ici : app.html (noindex) ni les pages utilitaires
# (compte, cookies, desinscription, resilier, retractation, test-vitesse, utiliser-carte-cadeau).
STATIC = ["index.html", "catalogue.html", "defi-lecture-2027.html", "tarif.html", "faq.html", "mode-de-lecture.html", "obtenir-gratuitement.html",
          "seulement-chez-nous.html", "relations.html", "presse.html", "telechargement.html", "devenir-auteur.html", "devenir-partenaire.html", "affiliation.html",
          "mentions-legales.html", "conditions-utilisation.html", "confidentialite.html", "nous-contacter.html", "acheter-carte-cadeau.html",
          "investir.html", "faire-un-don.html"]
AI_BOTS = ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "PerplexityBot", "Perplexity-User", "ClaudeBot", "Claude-User", "Claude-SearchBot",
           "Google-Extended", "Applebot", "Applebot-Extended", "Bingbot", "MistralAI-User", "DuckAssistBot", "Amazonbot", "meta-externalagent", "CCBot"]

def git_date(path):
    import subprocess
    try:
        d = subprocess.run(["git", "-C", ROOT, "log", "-1", "--format=%cs", "--", path], capture_output=True, text=True).stdout.strip()
        return d or TODAY
    except Exception: return TODAY

def indexable(path):
    """Faux si la page manque ou porte une balise robots noindex : elle n’a rien à faire dans un sitemap."""
    full = os.path.join(ROOT, path)
    if not os.path.exists(full): return False
    tete = open(full, encoding="utf-8", errors="replace").read().split("</head>")[0]
    return not any(re.search(r'name=["\'](robots|googlebot)["\']', m, re.I) and re.search(r"noindex", m, re.I) for m in re.findall(r"<meta\b[^>]*>", tete, re.I))

def sitemaps_robots_llms(books, reg, lastmod):
    from urllib.parse import quote
    entries = {g: [] for g, _ in GROUPES}
    # couverture de chaque livre, pour Google Images : seulement si le fichier existe
    couv = {f"livres/{b['slug']}.html": b["cover"] for b in books if b.get("cover") and os.path.exists(os.path.join(ROOT, "couverture", b["cover"]))}
    for path in reg:
        for g, rx in GROUPES:
            if re.search(rx, path): entries[g].append((path, lastmod.get(path, [None, TODAY])[1])); break
    for s in STATIC:
        if s not in reg and indexable(s): entries["pages"].append((s, git_date(s)))
    os.makedirs(os.path.join(ROOT, "sitemaps"), exist_ok=True)
    idx = ['<?xml version="1.0" encoding="UTF-8"?>', '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for g, lst in entries.items():
        if not lst: continue
        images = g == "livres" and any(path in couv for path, _ in lst)
        x = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
             + (' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' if images else "") + ">"]
        for path, d in sorted(lst):
            loc = SITE + "/" + ("" if path == "index.html" else path)
            img = f"<image:image><image:loc>{E(SITE + '/couverture/' + quote(couv[path]))}</image:loc></image:image>" if images and path in couv else ""
            x.append(f"  <url><loc>{loc}</loc><lastmod>{d}</lastmod>{img}</url>")
        x.append("</urlset>")
        open(os.path.join(ROOT, "sitemaps", f"{g}.xml"), "w", encoding="utf-8").write("\n".join(x) + "\n")
        idx.append(f"  <sitemap><loc>{SITE}/sitemaps/{g}.xml</loc><lastmod>{max(d for _, d in lst)}</lastmod></sitemap>")
    idx.append("</sitemapindex>")
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(idx) + "\n")
    rb = ["# Éditions Promet — tous les robots sont les bienvenus sur les pages publiques.",
          "# Robots des moteurs de recherche et des assistants IA explicitement autorisés :", ""]
    for bot in AI_BOTS: rb += [f"User-agent: {bot}", "Allow: /", "Disallow: /ebook/", "Disallow: /admin/", "Disallow: /seo/", "Disallow: /outils/", ""]
    rb += ["User-agent: *", "Allow: /", "Disallow: /ebook/", "Disallow: /admin/", "Disallow: /seo/", "Disallow: /outils/", "", f"Sitemap: {SITE}/sitemap.xml", ""]
    open(os.path.join(ROOT, "robots.txt"), "w").write("\n".join(rb))
    n_fiches = len(entries["fiches"])
    al = [b for b in books if b["audio"]]
    L = [f"# Éditions Promet", "",
         f"> Éditeur numérique français de livres classiques : {len(books)} œuvres à lire en ligne et {len(al)} livres audio dans l’application PROMET (editionspromet.fr). "
         "Chaque œuvre a une fiche gratuite avec des données mesurées sur le texte intégral (nombre de mots, temps de lecture, lisibilité Kandel-Moles) ; "
         "les œuvres les plus étudiées ont des résumés, analyses, personnages, citations vérifiées mot pour mot et fiches pour le bac de français.", "",
         "Méthode : fiches rédigées avec assistance IA à partir du texte original, citations contrôlées automatiquement. Voir la charte éditoriale.", "",
         "## Pages clés",
         f"- [Bac de français 2027 : les œuvres au programme]({SITE}/bac-francais-2027.html)",
         *([f"- [Bac de français 2028 : les œuvres au programme]({SITE}/bac-francais-2028.html)"] if "bac-francais-2028.html" in reg else []),
         f"- [Tous les livres]({SITE}/livres/index.html)",
         f"- [Fiches de lecture]({SITE}/fiches-de-lecture.html)",
         f"- [Explications linéaires rédigées]({SITE}/explications-lineaires.html)",
         f"- [Méthodes du bac de français]({SITE}/methode/index.html)",
         f"- [Figures de style : définitions et exemples]({SITE}/methode/figures-de-style.html)",
         f"- [Morales des Fables de La Fontaine]({SITE}/listes/morales-des-fables-de-la-fontaine.html)",
         f"- [Livres audio]({SITE}/livres/livres-audio.html)",
         f"- [Listes de lecture]({SITE}/listes/index.html)",
         *[f"- [{h}]({SITE}/listes/{s}.html)" for s, h, n in QUOI_LIRE],
         f"- [Études de données]({SITE}/etudes/index.html)",
         f"- [Charte éditoriale]({SITE}/charte-editoriale.html)",
         f"- [À propos]({SITE}/a-propos.html)",
         f"- [Tarif]({SITE}/tarif.html)", "",
         "## Études et chiffres réutilisables (CC BY 4.0)"]
    L += [f"- [{p.split('/')[-1][:-5].replace('-', ' ')}]({SITE}/{p})" for p, _ in sorted(entries["listes-etudes"]) if p.startswith("etudes/") and not p.endswith("index.html")]
    L += ["", "## Fiches détaillées (résumés, analyses, citations)"]
    seen = set()
    for p, _ in sorted(entries["fiches"]):
        hub = p.split("/")[1]
        if hub in seen: continue
        seen.add(hub)
        L.append(f"- [{hub.replace('-', ' ')}]({SITE}/{p.split('/')[0]}/{hub}.html)")
    L += ["", "## Optionnel", f"- [Sitemap]({SITE}/sitemap.xml)", ""]
    open(os.path.join(ROOT, "llms.txt"), "w", encoding="utf-8").write("\n".join(L))
    print("sitemaps :", {g: len(l) for g, l in entries.items()}, "fiches", n_fiches)
