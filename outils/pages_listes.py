"""Pages « quoi lire » : des listes courtes, avec un conseil net et nos mesures (temps, longueur des phrases, premières lignes).
  listes/lectures-cursives-bac-francais-2027.html   listes/combien-de-temps-pour-lire-un-livre.html
  listes/livres-a-lire-en-seconde.html              listes/classiques-faciles-a-lire.html
  listes/quel-zola-lire-en-premier.html
Sources ouvertes et contrôlées le 29/12/2026 ; les textes de présentation sont écrits à la main."""
import re
from commun import *
import pages_contenu as PC
import pages_site as PS

MID = [("Listes de lecture", SITE + "/listes/index.html")]
MESURE = ("Le nombre de mots est compté sur le texte intégral de notre édition. Le temps de lecture est calculé à 230 mots par minute. "
          "La lisibilité suit l’indice de Kandel-Moles, sur 100 : plus il est haut, plus les phrases et les mots sont courts. Il ne mesure ni le vocabulaire ancien, ni la difficulté des idées.")
FAITES = []   # (slug, h1, nombre) pour listes/index.html

def faq(qr):
    h = '<section class="faq"><h2>Questions fréquentes</h2>' + "".join(f"<details><summary>{E(q)}</summary><p>{E(r)}</p></details>" for q, r in qr) + "</section>\n"
    return h, {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": r}} for q, r in qr]}

def sources(liste):
    return '<section><h2>Sources</h2><ul class="puces">' + "".join(f'<li><a href="{E(u)}" rel="noopener">{E(t)}</a></li>' for t, u in liste) + "</ul></section>\n"

def tableau(entetes, lignes, cartes=True):
    """Tableau ; sur mobile, chaque ligne devient une carte (cartes=True), sinon il reste un tableau à défilement."""
    return f'<div class="defile"><table class="faits net{" cartes" if cartes else ""}"><thead><tr>' + "".join(f'<th scope="col">{E(x)}</th>' for x in entetes) + "</tr></thead><tbody>" + "".join(
        "<tr>" + "".join(f'<td data-l="{E(e)}">{c}</td>' for e, c in zip(entetes, l)) + "</tr>" for l in lignes) + "</tbody></table></div>\n"

def page(slug, title, desc, h1, corps, reg, livres, qr, lds=()):
    """corps(p) -> html ; livres : [livre] cités, dans l’ordre."""
    fh, fl = faq(qr)
    il = {"@context": "https://schema.org", "@type": "ItemList", "name": h1, "numberOfItems": len(livres), "itemListElement": [
        {"@type": "ListItem", "position": k + 1, "url": f"{SITE}/livres/{b['slug']}.html", "name": b["title"]} for k, b in enumerate(livres)]}
    PS.simple_page(f"listes/{slug}.html", title, desc, h1, lambda p: corps(p, fh), reg, MID, [il, fl] + list(lds))
    FAITES.append((slug, h1, len(livres)))

# ---------- 1. lectures cursives du bac 2027 ----------
EDU = {
    "pot": ("Éduscol, ressource sur Pot-Bouille", "https://eduscol.education.gouv.fr/sites/default/files/document/ra26lyceeg1francaisemilezolaoeuvreparcourspdf-126011.pdf"),
    "raquin": ("Éduscol, ressource sur Thérèse Raquin", "https://eduscol.education.gouv.fr/sites/default/files/document/ra26lyceet1francaisemilezolaoeuvreparcourspdf-126005.pdf"),
    "badine": ("Éduscol, ressource sur On ne badine pas avec l’amour", "https://eduscol.education.fr/document/59760/download"),
    "font": ("Éduscol, ressource sur les Entretiens de Fontenelle", "https://eduscol.education.gouv.fr/sites/default/files/document/ra26lyceegt1francaisfontenelleoeuvreparcours-128667.pdf"),
    "ment": ("Éduscol, ressource sur Le Menteur", "https://eduscol.education.fr/document/59755/download"),
    "boet": ("Éduscol, ressource sur le Discours de la servitude volontaire", "https://eduscol.education.fr/document/67575/download"),
    "rimb": ("Éduscol, ressource sur le Cahier de Douai", "https://eduscol.education.fr/document/53973/download"),
    "prog": ("Programme de français de première (Bulletin officiel), texte repris par le SNES", "https://www.snes.edu/IMG/pdf/francais_annexe-2_1egt_bo-2.pdf"),
}
# (œuvre au programme, siècle, parcours, lien, remarque, [(id, siècle, statut, lien avec le parcours)])
# statut : C = Éduscol le propose en lecture cursive ; E = cité par la ressource Éduscol ; P = proposition de Promet
CURSIVES = [
    ("Pot-Bouille, Émile Zola", "XIXe", "Dévoiler les rouages de la société", 630, "La ressource Éduscol ne propose pas de lecture cursive précise. Elle renvoie à La Comédie humaine de Balzac, à Flaubert, à Maupassant et à Huysmans : tous du même siècle que Zola.", [
        (747, "XVIIIe", "P", "Un démon soulève les toits de Madrid et montre ce que chacun cache chez soi. Zola fait la même chose avec un immeuble."),
        (228, "XVIIIe", "P", "Derrière les bonnes manières, deux libertins dirigent les réputations et les mariages."),
        (441, "XIXe", "E", "Zola appelait Pot-Bouille « mon Éducation sentimentale »."),
        (446, "XIXe", "P", "Un ambitieux monte grâce à la presse, à l’argent et aux femmes."),
        (307, "XIXe", "P", "La suite directe : Octave Mouret y dirige un grand magasin.")]),
    ("Thérèse Raquin, Émile Zola", "XIXe", "Anatomie des passions", 108, "", [
        (259, "XXe", "C", "Éduscol le cite pour prolonger l’étude des passions sans souci du scandale."),
        (228, "XVIIIe", "C", "Éduscol cite Laclos parmi les auteurs attentifs aux dérèglements des passions."),
        (96, "XVIIIe", "P", "Une passion pousse un jeune homme sage à mentir, à tricher et à tout perdre."),
        (635, "XIXe", "E", "Une servante détruite en secret par son désir. Éduscol le cite pour comparer."),
        (530, "XIXe", "E", "Une autre passion coupable, dans le Paris de l’argent facile.")]),
    ("On ne badine pas avec l’amour, Alfred de Musset", "XIXe", "Les jeux du cœur et de la parole", 455, "", [
        (458, "XVIIe", "C", "Un homme croit fabriquer une épouse docile ; elle apprend à aimer et à parler sans lui."),
        (185, "XVIe", "C", "Des mots d’amour plus forts que la haine des familles, et une fin tragique."),
        (195, "XVIIIe", "P", "Maîtres et valets échangent leurs rôles pour sonder les cœurs."),
        (554, "XVIIIe", "E", "Des paroles calculées font naître un amour vrai."),
        (818, "XIXe", "C", "Une autre comédie de Musset, où un jeune homme sincère sert de couverture à une intrigue.")]),
    ("Le Menteur, Pierre Corneille", "XVIIe", "Mensonge et comédie", "oeuvres/le-menteur-corneille.html", "Éduscol propose Horace, de Corneille : nous ne l’avons pas au catalogue.", [
        (196, "XVIIIe", "P", "Faux nom, fausses lettres, déguisements : tout le monde ment pour déjouer un tuteur."),
        (195, "XVIIIe", "P", "Le mensonge devient une épreuve : chacun se déguise pour savoir la vérité."),
        (191, "XVIIe", "E", "Un père y reproche à son fils sa conduite, comme dans Le Menteur. Éduscol rapproche les deux scènes."),
        (189, "XVIIe", "P", "Le mensonge n’est plus un jeu : l’hypocrite prend la maison.")]),
    ("Discours de la servitude volontaire, Étienne de La Boétie", "XVIe", "« Défendre » et « entretenir » la liberté", 316, "La ressource Éduscol cite des œuvres du même siècle, sans proposer de lecture cursive.", [
        (489, "XVIIIe", "P", "Rousseau cherche, lui aussi, comment des hommes libres ont accepté des maîtres."),
        (319, "XVIIIe", "P", "« L’homme est né libre, et partout il est dans les fers » : la question de La Boétie, deux siècles plus tard."),
        (20, "XVIe", "E", "Le même pouvoir, vu du côté de celui qui l’exerce."),
        (322, "XVIe", "E", "Une société imaginaire pour juger la vraie."),
        (493, "XVIe", "E", "Montaigne y parle de son ami La Boétie, dans le chapitre « De l’amitié » (livre I). Un chapitre suffit.")]),
    ("Entretiens sur la pluralité des mondes, Fontenelle", "XVIIe", "Le goût de la science", 351, "", [
        (359, "XVIIIe", "C", "Un géant venu de Sirius regarde les hommes de très haut. Moins de trois quarts d’heure de lecture."),
        (493, "XVIe", "C", "Éduscol propose un essai au choix : douter avant d’affirmer."),
        (358, "XVIIe", "C", "Un voyage dans la Lune pour se moquer des certitudes."),
        (363, "XVIIe", "C", "Une méthode pour bien raisonner. Très difficile à lire : phrases d’environ 86 mots en moyenne.")]),
    ("Lettres d’une Péruvienne, Françoise de Graffigny", "XVIIIe", "« Un nouvel univers s’est offert à mes yeux »", "oeuvres/lettres-d-une-peruvienne-graffigny.html", "Nous n’avons pas trouvé de ressource Éduscol qui propose des lectures cursives : tout ce qui suit vient de nous.", [
        (493, "XVIe", "P", "Deux chapitres suffisent : « Des Cannibales » (I) et « Des coches » (III), sur la rencontre avec l’Amérique."),
        (336, "XVIIIe", "P", "Des étrangers découvrent la France et s’en étonnent, déjà par lettres."),
        (685, "XVIIIe", "P", "Un Huron arrive en Bretagne et prend tout au pied de la lettre."),
        (551, "XVIIIe", "P", "Un Tahitien et un aumônier comparent leurs lois.")]),
    ("Le Chevalier de la charrette, Chrétien de Troyes", "XIIe", "Le roman et l’invention de l’amour", None, "Nous n’avons pas trouvé de ressource Éduscol qui propose des lectures cursives : ces deux idées viennent de nous.", [
        (94, "1900", "P", "L’autre grande légende d’amour du Moyen Âge, racontée en français moderne par Joseph Bédier."),
        (95, "XVIIe", "P", "À la cour, aimer reste un secret et un combat contre soi-même.")]),
    ("Cahier de Douai, Arthur Rimbaud", "XIXe", "Émancipations créatrices", "oeuvres/cahier-de-douai-rimbaud.html", "Pour un autre siècle, Éduscol propose La Prose du Transsibérien de Blaise Cendrars (1913) ou un recueil d’Henri Michaux : nous ne les avons pas. Voici deux compléments du même siècle.", [
        (646, "XIXe", "E", "La suite de l’aventure : Rimbaud invente une prose qui casse tout."),
        (226, "XIXe", "P", "Le recueil qui a changé la poésie avant Rimbaud.")]),
]
STATUT = {"C": "Éduscol le propose", "E": "Cité par Éduscol", "P": "Idée de Promet"}

def cursives(byid, data, reg):
    livres = list(dict.fromkeys(i for *_, l in CURSIVES for i, *_ in l))
    for *_, l in CURSIVES:
        for i, *_ in l: assert i in byid, i
    def corps(p, fh):
        h = ('<p class="reponse">En première, il faut lire au moins quatre œuvres en lecture cursive, une par objet d’étude. Le programme demande qu’au moins une lecture vienne d’un autre siècle que l’œuvre étudiée en classe. '
             'Ce tableau donne, pour chaque œuvre du bac 2027, des livres qui vont avec le parcours, leur durée et leur difficulté.</p>\n'
             '<p>Votre professeur a le dernier mot : montrez-lui votre choix avant de commencer. Les lignes marquées « autre siècle » répondent à la demande du programme.</p>\n')
        h += '<nav class="toc" aria-label="Sommaire"><h2>Votre œuvre au programme</h2><ol>' + "".join(f'<li><a href="#o{k}">{E(o)}</a></li>' for k, (o, *_) in enumerate(CURSIVES, 1)) + "</ol></nav>\n"
        for k, (o, s, parc, ref, rem, l) in enumerate(CURSIVES, 1):
            u = p.rel("livres/" + byid[ref]["slug"] + ".html") if isinstance(ref, int) else (p.rel(ref) if ref else None)
            h += f'<section id="o{k}"><h2>{E(o)}</h2><p>Parcours : {E(parc)}. Œuvre du {s} siècle.' + (f' <a href="{u}">Nos fiches sur l’œuvre</a>.' if u else "") + "</p>" + (f"<p>{E(rem)}</p>" if rem else "")
            lignes = []
            for i, si, st, li in l:
                b, d = byid[i], data.get(i)
                lignes.append([f'<strong>{PS.lien(p, b)}</strong><br>{E(b["author"])}, {si}{"" if si.isdigit() else " siècle"}' + (" (livre audio)" if b["audio"] else ""), ("<strong>oui</strong>" if si != s else "non"), E(li),
                               duree(d["lecture_min"]) if d else "non mesuré", f'{d["lisibilite"]}/100' if d else "—", STATUT[st]])
            h += tableau(["Lecture cursive", "Autre siècle ?", "Lien avec le parcours", "Lecture", "Lisibilité", "Qui le propose"], lignes) + "</section>\n"
        h += ('<section><h2>Et les autres œuvres du programme ?</h2><p>Les textes de Francis Ponge, d’Hélène Dorion, de Simone Schwarz-Bart et de Nathalie Sarraute sont protégés par le droit d’auteur, et nous ne les avons pas travaillés : '
              'nous préférons ne rien conseiller au hasard. La liste complète est sur la page <a href="' + p.rel("bac-francais-2027.html") + '">bac de français 2027</a>.</p></section>\n')
        h += fh + f'<section><h2>Comment nous avons choisi</h2><p>« Éduscol le propose » : la ressource officielle indique ce livre, ou son auteur, en lecture cursive. « Cité par Éduscol » : la ressource parle du livre, sans le proposer comme lecture cursive. « Idée de Promet » : c’est notre proposition. {MESURE}</p></section>\n'
        return h + sources([EDU[x] for x in ("prog", "pot", "raquin", "badine", "ment", "boet", "font", "rimb")])
    page("lectures-cursives-bac-francais-2027", PS.court(f"Lectures cursives bac 2027 : {len(livres)} livres classés par œuvre", f"Lectures cursives bac 2027 : {len(livres)} livres par œuvre"),
         f"Pour {len(CURSIVES)} œuvres du bac de français 2027, {len(livres)} lectures cursives avec leur durée, leur difficulté, leur siècle et le lien avec le parcours.",
         "Lectures cursives pour le bac de français 2027", corps, reg, [byid[i] for i in livres], [
        ("C’est quoi, une lecture cursive ?", "C’est un livre que vous lisez seul, en entier, à votre rythme, en plus des œuvres expliquées en classe. Il prolonge l’œuvre au programme : même thème, même genre ou même question, mais un autre regard."),
        ("Combien de lectures cursives faut-il en première ?", "Au moins quatre dans l’année, une par objet d’étude : poésie, littérature d’idées, roman et récit, théâtre. Ce nombre est fixé par le programme national. Votre professeur peut en demander davantage."),
        ("Peut-on choisir une lecture cursive pour l’oral ?", "Oui. La seconde partie de l’oral porte sur une œuvre que vous choisissez parmi celles étudiées en classe ou proposées par le professeur en lecture obligatoire. Une lecture cursive peut convenir si elle figure sur votre récapitulatif."),
        ("La lecture cursive doit-elle être d’un autre siècle ?", "Pour chaque objet d’étude, le programme demande au moins une lecture d’un autre siècle que celui de l’œuvre au programme. Avec Zola, par exemple, un roman du XVIIIe ou du XXe siècle répond à la consigne ; un roman de Maupassant vient en plus."),
        ("Quelle est la lecture cursive la plus courte de cette page ?", f"Une saison en enfer, de Rimbaud, se lit en {duree(data[646]['lecture_min'])}, et Micromégas, de Voltaire, en {duree(data[359]['lecture_min'])}. Au théâtre, Le Jeu de l’amour et du hasard demande {duree(data[195]['lecture_min'])}.")])

# ---------- 2. temps de lecture ----------
TEMPS_IDS = [222, 436, 221, 164, 442, 224, 169, 227, 307, 146, 228, 219, 522, 223, 446, 225, 239, 238, 96, 184, 197, 183, 365, 185, 193, 191, 541, 456, 178, 521]
MC_MOTS = 498750   # Le Comte de Monte-Cristo : compté sur les quatre tomes du Projet Gutenberg (17989 à 17992), notre édition est incomplète

def temps(byid, data, reg):
    ids = [i for i in TEMPS_IDS if i in data]
    lig = sorted([(data[i]["mots"], "", i) for i in ids] + [(MC_MOTS, "", 27)], key=lambda x: -x[0])
    m = lambda mots, v: duree(max(1, round(mots / v)))
    def corps(p, fh):
        h = (f'<p class="reponse">Un livre de 300 pages se lit en {m(75000, 230)} environ, à 230 mots par minute. Comptez {m(25000, 230)} pour 100 pages, {m(50000, 230)} pour 200 et {m(125000, 230)} pour 500. '
             'Ces durées supposent 250 mots par page : un livre de poche serré demande plus de temps, un livre illustré beaucoup moins.</p>\n'
             '<section><h2>Calculez votre temps de lecture</h2><form class="calcul" onsubmit="return false"><label>Nombre de pages <input id="cp" type="number" min="1" max="5000" value="300" inputmode="numeric"></label> '
             '<label>Votre vitesse <select id="cv"><option value="180">lente, 180 mots par minute</option><option value="230" selected>moyenne, 230 mots par minute</option><option value="300">rapide, 300 mots par minute</option></select></label> '
             '<label>Minutes de lecture par jour <input id="cj" type="number" min="1" max="600" value="30" inputmode="numeric"></label></form>'
             f'<p class="reponse" id="cr" aria-live="polite">300 pages : environ {m(75000, 230)}, soit 11 jours à 30 minutes par jour.</p></section>\n'
             "<script>(function(){var g=function(i){return document.getElementById(i)},f=function(){var n=+g('cp').value,v=+g('cv').value,j=+g('cj').value;if(!(n>0&&j>0))return;"
             "var t=Math.max(1,Math.round(n*250/v)),h=Math.floor(t/60),r=t%60,d=Math.ceil(t/j);g('cr').textContent=n+' page'+(n>1?'s':'')+' : environ '+(h?h+' h'+(r?' '+(r<10?'0':'')+r:''):r+' min')+', soit '+d+' jour'+(d>1?'s':'')+' à '+j+' minute'+(j>1?'s':'')+' par jour.'};"
             "['cp','cv','cj'].forEach(function(i){g(i).addEventListener('input',f)})})()</script>\n")
        h += '<section><h2>Temps de lecture selon le nombre de pages</h2>' + tableau(["Pages", "Mots", "Lent (180)", "Moyen (230)", "Rapide (300)"],
             [[f"<strong>{nb(n)}</strong>", nb(n * 250), m(n * 250, 180), m(n * 250, 230), m(n * 250, 300)] for n in (50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000)], cartes=False) + "</section>\n"
        rows = []
        for mots, _, i in lig:
            b = byid[i]; d = data.get(i)
            rows.append([f'{PS.lien(p, b)}<br>{E(b["author"])}', nb(mots), f"<strong>{m(mots, 230)}</strong>", m(mots, 180), m(mots, 300)])
        h += (f'<section><h2>Combien de temps pour lire les grands classiques ?</h2><p>Ici, pas de pages théoriques : nous avons compté les mots de chaque texte. Les durées sont données à 230, 180 et 300 mots par minute.</p>'
              + tableau(["Livre", "Mots", "À 230", "À 180", "À 300"], rows, cartes=False)
              + '<p class="note">Le Comte de Monte-Cristo est compté sur le texte complet du Projet Gutenberg. Les traductions changent un peu la longueur d’un livre étranger.</p>'
              + f'<p>Voir aussi <a href="{p.rel("etudes/les-50-classiques-les-plus-courts.html")}">les 50 classiques les plus courts</a>, <a href="{p.rel("etudes/les-30-classiques-les-plus-longs.html")}">les 30 plus longs</a> et <a href="{p.rel("etudes/temps-de-lecture-oeuvres-bac-francais-2027.html")}">le temps de lecture des œuvres du bac 2027</a>.</p></section>\n')
        h += ('<section><h2>À quelle vitesse lit-on vraiment ?</h2><p>Le chercheur Marc Brysbaert a réuni 190 études en 2019. La moyenne est de 238 mots par minute pour un adulte qui lit un texte documentaire en anglais, et de 260 pour une fiction. '
              'Les quelques études en français de son tableau vont de 187 à 266 mots par minute. Notre repère de 230 est donc raisonnable, mais ce n’est qu’un repère : on ralentit sur une phrase de Montaigne et on accélère sur un dialogue de Dumas.</p>'
              '<p>Pour connaître votre vitesse, lisez pendant dix minutes, comptez les pages lues, multipliez par 250 et divisez par dix.</p></section>\n')
        return h + fh + sources([("Marc Brysbaert, How many words do we read per minute? A review and meta-analysis of reading rate, Journal of Memory and Language, 2019", "https://www.gwern.net/doc/psychology/linguistics/2019-brysbaert.pdf"),
                                 ("Projet Gutenberg, Le Comte de Monte-Cristo, tome I", "https://www.gutenberg.org/ebooks/17989")])
    page("combien-de-temps-pour-lire-un-livre", "Combien de temps pour lire un livre ? 100, 200, 300 pages",
         f"Le temps pour lire 50 à 1 000 pages, un calculateur réglable sur votre vitesse, et la durée de {len(lig)} classiques mesurée sur leur texte complet.",
         "Combien de temps faut-il pour lire un livre ?", corps, reg, [byid[i] for _, _, i in lig], [
        ("Combien de pages lit-on en une heure ?", "Environ 55 pages de 250 mots à 230 mots par minute. Un lecteur lent en lit à peu près 43, un lecteur rapide 72. Sur un texte difficile ou un livre imprimé serré, ce nombre baisse nettement."),
        ("Combien de mots y a-t-il sur une page ?", "Nous comptons 250 mots par page, un repère courant dans l’édition. Une page de poche bien remplie peut dépasser 300 mots, une page de théâtre en contient souvent moins."),
        ("Combien de temps pour lire Le Comte de Monte-Cristo ?", f"Environ {m(MC_MOTS, 230)} à 230 mots par minute, pour près de 499 000 mots. En lisant une heure par jour, il faut un peu plus d’un mois."),
        ("Combien de temps pour lire 20 pages ?", f"À peu près {m(5000, 230)} à vitesse moyenne, et {m(5000, 180)} si vous lisez lentement. Vingt pages par jour suffisent pour finir un livre de 300 pages en quinze jours.")])

# ---------- 3. seconde ----------
LYCEES = {   # listes d’été ouvertes et relues le 29/12/2026
    "V": ("Lycée Parc de Vilgénis, Massy (2024)", "https://lyc-vilgenis-massy.ac-versailles.fr/wp-content/uploads/sites/62/2024/07/Liste-de-lectures-2nde.pdf"),
    "C": ("Lycée français Prins Henrik, Copenhague (2025)", "https://lfph.dk/wp-content/uploads/2025/06/liste-lectures-2nde-2025-2026.pdf"),
    "R": ("Collège des Bons-Raisins, Rueil-Malmaison (entrée en seconde)", "https://clg-bonsraisins-rueil.ac-versailles.fr/IMG/pdf/bibliographie_seconde_en_francais-2.pdf"),
    "A": ("Lycée Jeanne-d’Albret, Saint-Germain-en-Laye (seconde et première, 2023)", "https://lyc-albret-st-germain-laye.ac-versailles.fr/wp-content/uploads/sites/258/2023/06/Lectures-dete-2nde-et-1ere-2023-2024.pdf"),
    "S": ("Lycée Paul-Langevin, Suresnes (2024)", "https://lyc-langevin-suresnes.ac-versailles.fr/IMG/pdf/conseils_lecture_ete_2024.pdf"),
    "L": ("Association professeurs de lettres, sélection avant le lycée (2026)", "https://aplettres.org/wp-content/uploads/2026/04/Ces-29-livres-que-vos-enfants-devraient-lire-avant-dentrer-au-lycee.pdf"),
}
SECONDE = [(179, 'théâtre', 'VCAL'), (225, 'roman, récit', 'CASL'), (191, 'théâtre', 'ASL'), (185, 'étranger, antique', 'VRL'), (103, 'étranger, antique', 'VRA'), (307, 'roman, récit', 'CAS'), (178, 'théâtre', 'VA'), (456, 'théâtre', 'RL'), (177, 'théâtre', 'AL'), (193, 'théâtre', 'RL'), (189, 'théâtre', 'VA'), (183, 'théâtre', 'RS'), (305, 'roman, récit', 'RA'), (239, 'étranger, antique', 'VR'), (446, 'roman, récit', 'CA'), (111, 'roman, récit', 'CA'), (219, 'étranger, antique', 'SL'), (228, 'roman, récit', 'AS'), (169, 'roman, récit', 'VL'), (222, 'roman, récit', 'VA'), (418, 'roman, récit', 'R'), (471, 'théâtre', 'R'), (458, 'théâtre', 'V'), (188, 'théâtre', 'V'), (459, 'étranger, antique', 'V'), (190, 'théâtre', 'R'), (520, 'roman, récit', 'R'), (259, 'roman, récit', 'A'), (475, 'roman, récit', 'V'), (365, 'roman, récit', 'A'), (338, 'roman, récit', 'R'), (654, 'roman, récit', 'R'), (184, 'étranger, antique', 'V'), (96, 'roman, récit', 'A'), (438, 'roman, récit', 'A'), (209, 'roman, récit', 'A'), (447, 'roman, récit', 'A'), (241, 'roman, récit', 'A'), (336, 'roman, récit', 'V'), (530, 'roman, récit', 'A'), (531, 'roman, récit', 'A'), (223, 'roman, récit', 'A'), (522, 'étranger, antique', 'A'), (232, 'roman, récit', 'A'), (440, 'roman, récit', 'A'), (227, 'roman, récit', 'A'), (164, 'roman, récit', 'L')]
NOTE_2NDE = {222: "Une liste le donne en version abrégée ; une autre demande 300 pages au choix, sans la bataille de Waterloo.", 169: "Une des deux listes le donne en version abrégée."}

def seconde(byid, data, reg):
    L = sorted([x for x in SECONDE if x[0] in data], key=lambda x: (-len(x[2]), data[x[0]]["mots"]))
    pd = lambda i: duree(data[i]["lecture_min"])
    def corps(p, fh):
        l = lambda i: PS.lien(p, byid[i])
        h = (f'<p class="reponse">Il n’y a pas de liste nationale de livres pour la seconde : chaque professeur choisit. Nous avons donc ouvert six listes, dont cinq d’établissements scolaires. Les classiques qui y reviennent le plus sont {l(179)} ({pd(179)} de lecture) et {l(225)} ({pd(225)}), cités quatre fois. '
             f'Voici {len(L)} titres, avec leur durée et leur difficulté.</p>\n'
             '<section><h2>Par quoi commencer ?</h2><ul class="puces">'
             f'<li><strong>Vous avez une soirée</strong> : {l(456)} ({pd(456)}), une farce très facile à lire, ou {l(418)} ({pd(418)}), une nouvelle de Balzac disponible en <a href="{p.rel("livres/" + byid[418]["slug"] + "/livre-audio.html")}">livre audio gratuit</a>.</li>'
             f'<li><strong>Vous voulez un premier roman du XIXe siècle</strong> : {l(305)} ({pd(305)}), court et tendu.</li>'
             f'<li><strong>Vous aimez les histoires sombres</strong> : {l(338)} ({pd(338)}), le journal d’un homme qui va mourir.</li>'
             f'<li><strong>Vous voulez un long roman pour l’été</strong> : {l(307)} ({pd(307)}), cité par trois listes.</li></ul></section>\n')
        for g, t in (("théâtre", "Théâtre"), ("roman, récit", "Romans et récits"), ("étranger, antique", "Littérature étrangère et antique")):
            R = [x for x in L if x[1] == g]
            h += f"<section><h2>{t}</h2>" + tableau(["Livre", "Lecture", "Lisibilité", "Mots par phrase", "Cité par"], [
                [f'<strong>{l(i)}</strong><br>{E(byid[i]["author"])}' + (" (livre audio)" if byid[i]["audio"] else "") + (f'<br><span class="note">{E(NOTE_2NDE[i])}</span>' if i in NOTE_2NDE else ""),
                 pd(i), f'{data[i]["lisibilite"]}/100', nb(data[i]["mots_par_phrase"]), f'{len(c)} liste{"s" if len(c) > 1 else ""}'] for i, _, c in R]) + "</section>\n"
        h += ('<section><h2>Que dit le programme de seconde ?</h2><p>L’élève étudie quatre œuvres intégrales et deux parcours dans l’année. Il lit aussi, seul, au moins trois autres œuvres : ce sont les lectures cursives. '
              'Au théâtre, la classe étudie deux pièces de genres et de siècles différents. Le professeur peut choisir des œuvres étrangères, antiques ou contemporaines.</p>'
              '<p>Ces listes contiennent aussi des livres récents, que nous n’avons pas parce qu’ils sont protégés par le droit d’auteur. Ouvrez-les : elles sont plus variées que ce tableau.</p></section>\n')
        return h + fh + f"<section><h2>Nos mesures</h2><p>{MESURE}</p></section>\n" + sources(list(LYCEES.values()) + [
            ("Programme de français de seconde (Bulletin officiel), texte repris par le SNES", "https://www.snes.edu/IMG/pdf/francais_annexe-1_2e_bo-annote.pdf")])
    page("livres-a-lire-en-seconde", PS.court(f"{len(L)} livres à lire en seconde, avec durée et difficulté", f"{len(L)} livres à lire en seconde"),
         f"{len(L)} classiques à lire en seconde, relevés dans six listes ouvertes et citées, avec leur temps de lecture mesuré et leur difficulté.",
         "Livres à lire en seconde", corps, reg, [byid[x[0]] for x in L], [
        ("Y a-t-il des livres obligatoires en seconde ?", "Aucun titre n’est imposé au niveau national. Le programme fixe des genres et des périodes, et le professeur choisit les œuvres. En première, au contraire, les œuvres étudiées viennent d’une liste nationale."),
        ("Combien de livres lit-on en seconde ?", "Au moins sept : quatre œuvres étudiées en classe et trois lues en lecture cursive. C’est un minimum."),
        ("Que lire l’été avant la seconde ?", f"Suivez d’abord la liste de votre lycée. Si vous n’en avez pas, une pièce courte et un roman suffisent : par exemple Les Fourberies de Scapin ({pd(456)}) et Pierre et Jean ({pd(305)})."),
        ("Quelle pièce de théâtre lire en seconde ?", f"Andromaque, de Racine, est la plus citée dans les listes que nous avons ouvertes. Dom Juan, de Molière, vient juste après, avec trois listes. La première se lit en {pd(179)}, la seconde en {pd(191)}.")])

# ---------- 4. classiques faciles ----------
FACILES = [   # (id, pourquoi c’est accessible, ce qui peut gêner)
    (535, "Une histoire simple et forte : un homme déclaré mort revient réclamer son nom et sa femme.", "Un peu de vocabulaire juridique au début."),
    (253, "Un vantard de province doit partir chasser le lion. C’est drôle et rapide.", "L’Algérie y est vue avec les préjugés du XIXe siècle."),
    (259, "Un adolescent raconte un amour interdit pendant la guerre de 14. Phrases nettes, ton direct.", "Le narrateur est froid, et c’est voulu."),
    (475, "Deux amis d’enfance, un été, la fin de l’innocence. Presque tout passe par les gestes et les dialogues.", "Beaucoup de descriptions de la mer et des plantes."),
    (216, "Des scènes très courtes : on peut en lire une en cinq minutes.", "La mère est cruelle, et certaines scènes sont dures."),
    (70, "Quatorze nouvelles, dont Le Horla, le journal d’un homme qui se croit hanté.", "Les nouvelles sont inégales : commencez par la première."),
    (94, "Une légende racontée comme un conte, en chapitres brefs.", "Quelques mots anciens, gardés pour la couleur."),
    (519, "Des contes de quelques pages, dont La Chèvre de monsieur Seguin.", "Pas d’intrigue d’un bout à l’autre."),
    (305, "Une seule question fait tenir le roman : pourquoi l’héritage va-t-il à un seul des deux frères ?", "L’action est surtout dans la tête de Pierre."),
    (516, "Une enquête de Sherlock Holmes, une lande, un chien monstrueux. Les chapitres finissent sur un suspense.", "Traduction ancienne, un peu datée par endroits."),
    (463, "Les bêtises et les peurs d’un garçon au bord du Mississippi. Beaucoup de dialogues.", "Le livre reflète l’Amérique de l’esclavage."),
    (214, "La vie d’un loup vue de l’intérieur, presque sans dialogues.", "Des combats d’animaux violents."),
    (438, "Un père avare, une fille amoureuse, une maison froide. Balzac dans son format le plus simple.", "Le début décrit longuement Saumur : tenez bon vingt pages."),
    (209, "Une fête étrange au milieu des bois, et un garçon qui veut la retrouver.", "Un rythme rêveur, qui peut paraître lent."),
    (353, "Un message secret, un volcan, une descente sous la terre. Un narrateur de bonne humeur.", "Des explications scientifiques à lire en diagonale si besoin."),
    (165, "Une carte, un trésor, un cuisinier à une jambe. Le modèle des histoires de pirates.", "Du vocabulaire de marine."),
    (447, "La vie d’une femme, de la sortie du couvent à la vieillesse. L’histoire suit l’ordre du temps.", "Un livre triste."),
]

def faciles(byid, data, reg):
    L = sorted([x for x in FACILES if x[0] in data], key=lambda x: data[x[0]]["mots"])
    def corps(p, fh):
        c0 = byid[L[0][0]]
        h = (f'<p class="reponse">Pour commencer sans se décourager, prenez un livre court et actuel dans son ton : Le Colonel Chabert, de Balzac ({duree(data[535]["lecture_min"])}), Poil de Carotte, de Jules Renard ({duree(data[216]["lecture_min"])}), '
             f'ou Pierre et Jean, de Maupassant ({duree(data[305]["lecture_min"])}). Voici {len(L)} romans et récits classiques faciles à lire, du plus court au plus long, avec leurs premières lignes quand nous les avons.</p>\n')
        for i, oui, mais in L:
            b, d = byid[i], data[i]; inc = PC.incipit(i)
            h += (f'<section class="conseil"><h2>{PS.lien(p, b)}, {E(nom_court(b["author"]))}</h2>'
                  f'<p class="note"><strong>{duree(d["lecture_min"])}</strong> de lecture · {nb(d["mots_par_phrase"])} mots par phrase · lisibilité {d["lisibilite"]}/100' + (f' · <a href="{p.rel("livres/" + b["slug"] + "/livre-audio.html")}">livre audio gratuit</a>' if b["audio"] else "") + "</p>"
                  f"<p>{E(oui)} <strong>À savoir :</strong> {E(mais[0].lower() + mais[1:])}</p>" + (f'<blockquote class="incipit"><p>{E(trunc(inc, 260))}</p></blockquote>' if inc else "") + "</section>\n")
        h += fh + (f'<section><h2>Comment nous avons choisi</h2><p>Nous sommes partis de nos mesures : récits en prose, moins de 80 000 mots, 18 mots par phrase au plus, lisibilité d’au moins 77 sur 100. Puis nous avons retiré les textes que la formule juge faciles à tort, comme les poèmes en prose de Rimbaud. {MESURE}</p>'
                   f'<p>Le classement complet, du plus facile au plus difficile, est dans <a href="{p.rel("etudes/classiques-les-plus-faciles-et-difficiles-a-lire.html")}">notre étude sur la difficulté des classiques</a>.</p></section>\n')
        return h
    page("classiques-faciles-a-lire", PS.court(f"{len(L)} classiques faciles à lire, avec durée et premières lignes", f"{len(L)} classiques faciles à lire, avec leur durée"),
         f"{len(L)} romans et récits classiques faciles à lire, choisis sur des mesures : durée, longueur des phrases, lisibilité. Avec un avis franc sur chacun.",
         "Classiques faciles à lire", corps, reg, [byid[x[0]] for x in L], [
        ("Quel classique lire quand on n’aime pas lire ?", f"Un livre court, avec une question qui vous tient. Pierre et Jean pose la sienne dès les premières pages et se lit en {duree(data[305]['lecture_min'])}. Poil de Carotte se lit par petites scènes, sans obligation de tout suivre."),
        ("Quel classique français est le plus facile à lire ?", "Dans cette liste, Poil de Carotte a les phrases les plus courtes et la meilleure lisibilité. Le vocabulaire est simple et chaque scène tient en quelques pages."),
        ("Un classique court est-il forcément facile ?", "Non. Le Discours de la méthode de Descartes se lit en moins de deux heures sur le papier, mais ses phrases font environ 86 mots en moyenne. La longueur des phrases compte autant que celle du livre."),
        ("Comment se remettre à la lecture ?", "Fixez une durée plutôt qu’un nombre de pages : vingt minutes par jour suffisent pour finir un livre de trois heures en dix jours. Vous pouvez aussi alterner lecture et livre audio.")])

# ---------- 5. Zola ----------
ZOLA = [   # (ordre de lecture, titre, année, rang de parution, id, sujet)
    (1, "La Fortune des Rougon", 1871, 1, None, "Le coup d’État de 1851 en Provence et les débuts de la famille."),
    (2, "Son Excellence Eugène Rougon", 1876, 6, 681, "Un homme de pouvoir au sommet de l’Empire, entouré de solliciteurs."),
    (3, "La Curée", 1872, 2, 530, "La spéculation pendant les grands travaux de Paris."),
    (4, "L’Argent", 1891, 18, 308, "La montée et la chute d’une banque à la Bourse."),
    (5, "Le Rêve", 1888, 16, 632, "Une jeune brodeuse, une cathédrale, un amour de conte."),
    (6, "La Conquête de Plassans", 1874, 4, 639, "Un prêtre s’empare d’une maison, puis d’une ville."),
    (7, "Pot-Bouille", 1882, 10, 630, "Un immeuble bourgeois et ce qui se passe derrière les portes."),
    (8, "Au Bonheur des Dames", 1883, 11, 307, "Une vendeuse dans un grand magasin qui dévore le quartier."),
    (9, "La Faute de l’abbé Mouret", 1875, 5, 638, "Un prêtre amnésique découvre l’amour dans un parc abandonné."),
    (10, "Une page d’amour", 1878, 8, 633, "Une veuve, un médecin, une enfant jalouse."),
    (11, "Le Ventre de Paris", 1873, 3, 531, "Un évadé du bagne parmi les montagnes de nourriture des Halles."),
    (12, "La Joie de vivre", 1884, 12, None, "Une orpheline généreuse dans une famille qui la ruine."),
    (13, "L’Assommoir", 1877, 7, 440, "Une blanchisseuse courageuse, l’alcool et la chute."),
    (14, "L’Œuvre", 1886, 14, 504, "Un peintre de génie que personne ne comprend."),
    (15, "La Bête humaine", 1890, 17, 111, "Un conducteur de train hanté par l’envie de tuer."),
    (16, "Germinal", 1885, 13, 227, "Des mineurs affamés se mettent en grève."),
    (17, "Nana", 1880, 9, 232, "Une actrice sans talent met Paris à ses pieds."),
    (18, "La Terre", 1887, 15, 631, "Des paysans se déchirent pour un héritage."),
    (19, "La Débâcle", 1892, 19, 693, "La guerre de 1870 vue par deux soldats."),
    (20, "Le Docteur Pascal", 1893, 20, 640, "Un médecin étudie sa propre famille : la conclusion du cycle."),
]

def zola(byid, data, reg):
    tot = sum(data[i]["lecture_min"] for *_, i, _ in ZOLA if i in data)
    pd = lambda i: duree(data[i]["lecture_min"])
    def corps(p, fh):
        l = lambda i: PS.lien(p, byid[i])
        h = (f'<p class="reponse">Pour un premier Zola, lisez {l(108)} si vous voulez un roman court ({pd(108)}), {l(307)} si vous voulez une histoire qui finit bien ({pd(307)}), ou {l(227)} si vous voulez son roman le plus célèbre ({pd(227)}). '
             'Chacun se comprend seul : il n’est pas obligatoire de suivre l’ordre des Rougon-Macquart.</p>\n'
             '<section><h2>Trois portes d’entrée</h2><ul class="puces">'
             f'<li><strong>{l(108)}</strong> : un meurtre, deux amants, des remords. Il ne fait pas partie des Rougon-Macquart. C’est le plus court des romans de Zola que nous ayons mesurés, avec Le Rêve ({pd(632)}).</li>'
             f'<li><strong>{l(307)}</strong> : le monde des grands magasins, vu par une vendeuse. L’un des rares Zola au dénouement heureux.</li>'
             f'<li><strong>{l(227)}</strong> : la mine, la faim, la grève. Plus long et plus dur, avec de grandes scènes de foule. Voir <a href="{p.rel("livres/" + byid[227]["slug"] + "/resume.html")}">notre résumé</a>.</li></ul></section>\n'
             '<section><h2>Dans quel ordre lire les Rougon-Macquart ?</h2><p>Il y a deux ordres. L’ordre de parution suit les dates de publication, de 1871 à 1893. L’ordre de lecture suit l’histoire de la famille : son traducteur anglais, Ernest Vizetelly, dresse en 1904 la liste des romans dans l’ordre où, selon lui, il faut les lire. '
             'Si vous voulez tout lire, commencez dans les deux cas par La Fortune des Rougon et finissez par Le Docteur Pascal.</p>')
        rows = []
        for r, t, an, rp, i, suj in ZOLA:
            d = data.get(i) if i else None
            rows.append([str(r), (f"<strong>{l(i)}</strong>" if i else f"<strong>{E(t)}</strong>"), f"{an} ({rp}{'er' if rp == 1 else 'e'})", E(suj), duree(d["lecture_min"]) if d else "pas au catalogue", f'{d["lisibilite"]}/100' if d else "—"])
        h += tableau(["Ordre", "Roman", "Parution (rang)", "Sujet", "Lecture", "Lisibilité"], rows)
        h += (f'<p class="note">Les 18 romans que nous avons mesurés demandent environ {duree(tot)} de lecture. La Fortune des Rougon et La Joie de vivre ne sont pas dans notre catalogue.</p></section>\n'
              '<section><h2>Les romans qui se suivent</h2><p>Quelques livres gagnent à être lus à la suite : Pot-Bouille puis Au Bonheur des Dames, La Conquête de Plassans puis La Faute de l’abbé Mouret, La Curée puis L’Argent, La Terre puis La Débâcle. '
              'Les enfants de Gervaise, l’héroïne de L’Assommoir, sont au centre de L’Œuvre, de Germinal, de La Bête humaine et de Nana.</p></section>\n')
        return h + fh + f"<section><h2>Nos mesures</h2><p>{MESURE}</p></section>\n" + sources([
            ("Ernest Vizetelly, Émile Zola, Novelist and Reformer (1904), Projet Gutenberg : liste des romans dans l’ordre de lecture", "https://www.gutenberg.org/ebooks/57546"),
            ("Wikipédia, Les Rougon-Macquart : dates, ordre de parution, ordre de lecture, romans qui se suivent", "https://fr.wikipedia.org/wiki/Les_Rougon-Macquart")])
    ids = [108] + [i for *_, i, _ in ZOLA if i]
    page("quel-zola-lire-en-premier", f"Quel Zola lire en premier ? L’ordre des {len(ZOLA)} Rougon-Macquart",
         f"Trois romans pour commencer Zola selon votre temps, puis l’ordre de lecture et l’ordre de parution des {len(ZOLA)} Rougon-Macquart, avec durée et sujet.",
         "Quel Zola lire en premier ?", corps, reg, [byid[i] for i in ids], [
        ("Faut-il lire les Rougon-Macquart dans l’ordre ?", "Non. Chaque roman raconte une histoire complète. L’ordre aide surtout à suivre la famille d’un livre à l’autre. Si vous n’en lisez qu’un ou deux, choisissez le sujet qui vous attire."),
        ("Quel est le livre le plus court de Zola ?", f"Parmi les romans que nous avons mesurés, Le Rêve ({pd(632)}) et Thérèse Raquin ({pd(108)}). Zola a aussi écrit des nouvelles et des contes, plus courts encore."),
        ("Combien de temps faut-il pour lire tous les Rougon-Macquart ?", f"Les 18 volumes que nous avons mesurés demandent environ {duree(tot)} à 230 mots par minute. Il faut y ajouter La Fortune des Rougon et La Joie de vivre. À une heure par jour, comptez plus de six mois."),
        ("Quel Zola est le plus facile à lire ?", "D’après notre indice, La Faute de l’abbé Mouret et La Terre ont la meilleure lisibilité. Mais la formule ignore le sujet : Au Bonheur des Dames reste plus engageant pour débuter, même avec des phrases un peu plus longues.")])

def generate(books, data, reg):
    byid = {b["id"]: b for b in books}
    FAITES.clear()
    cursives(byid, data, reg)
    temps(byid, data, reg)
    seconde(byid, data, reg)
    faciles(byid, data, reg)
    zola(byid, data, reg)
    return FAITES
