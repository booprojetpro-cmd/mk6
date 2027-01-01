# État du SEO — Éditions Promet

À relire en début de session, à mettre à jour en fin de session. C'est la mémoire du projet d'une session à l'autre.
Plan, objectifs et calcul à rebours : [PLAN.md](PLAN.md). Règles des agents : [CONSIGNES-REDACTION.md](CONSIGNES-REDACTION.md).

## Objectif
1 000 €/mois venant de Google et des IA en juin 2027. Il faut environ 25 000 visites SEO par mois, soit environ 30 pages « tête » et 400 pages de longue traîne en top 5 (voir le calcul dans PLAN.md).

## Où en est-on (dernière mise à jour : 30/12/2026)

| Vague | Commit | Contenu |
|---|---|---|
| 0 | 8792bd0 | 829 hubs livres enrichis avec des données mesurées sur le texte ; page bac 2027 ; 5 listes ; 4 études (Dataset CC BY) ; À propos ; charte éditoriale ; sitemaps par type ; robots.txt qui ouvre l'accès aux robots IA ; llms.txt ; vignettes WebP |
| 1a | 234da1c | On ne badine pas avec l'amour (12 fiches) ; Cahier de Douai (recueil et 22 poèmes) |
| 1b | c3a5c43 | Fiches bac : La Boétie, Fontenelle, Graffigny (hors catalogue), Le Menteur (hors catalogue), Thérèse Raquin, Pot-Bouille, Candide ; textes sources des Fables et des Fleurs du mal |
| 1c | 3df238e | 245 fables de La Fontaine ; gabarit corrigé après l'évaluation qualité (6,3/10) : fiche d'identité, sommaire, vers numérotés, fautes et doublons |
| 1d | 928450b | 127 poèmes des Fleurs du mal ; Le Cid, Dom Juan, Les Fourberies de Scapin, Phèdre ; fiches bac enrichies (grammaire, ouverture, citations attribuées) ; ressources profs/CDI + 22 lecteurs audio intégrables |
| 1e | 7dee081 | Andromaque, Le Misanthrope, Le Bourgeois gentilhomme, Le Malade imaginaire, Le Médecin malgré lui, Le Jeu de l'amour et du hasard, Cyrano de Bergerac, Le Dernier Jour d'un condamné, Boule de suif, Pierre et Jean ; numérotation théâtre corrigée (didascalies et indications de jeu non numérotées, références recalées) |
| 2a | 6ca63176 | 29 pages figures de style (105 exemples), 9 guides de méthode du bac, pages livre audio enrichies, carrefours (fiches de lecture, explications linéaires, quiz), morales des fables, 3 listes, pages « lire en ligne » de niveau A ; Le Prince, Le Horla, Alice, Antigone, Roméo et Juliette, Hamlet ; vraies dates de mise à jour |
| 2b | 9aa8eca0, b9ed3b29, 97fcd596 | Ruy Blas, Le Colonel Chabert, Tartuffe, L'Avare, L'École des femmes, Le Mariage de Figaro ; citations par thème (8 thèmes) ; intros de 22 auteurs ; Bel-Ami, Le Père Goriot, Britannicus, Bérénice, Macbeth, Le Barbier de Séville ; guides points de vue, types de discours, vocabulaire du théâtre, schéma narratif |
| 2c | 2857f143 | Madame Bovary, La Peau de chagrin, Une vie, L'Art de la guerre ; « lire en ligne » de Tartuffe et d'Une vie corrigés |
| 3a | 9ed89e76 | Titres, descriptions et premières réponses de toutes les pages livres refaits ; liens « livres proches » ; 24 fiches, 22 auteurs et 4 guides vérifiés en ligne, erreurs corrigées, sources citées ; L'Art de la guerre réécrit sur la traduction Amiot de 1772 ; durées audio mesurées sur les fichiers ; espace presse |
| 3b | a8d0c349 | Cinq guides « quoi lire » (lectures cursives du bac 2027, temps de lecture avec calculateur, livres pour la seconde, classiques faciles, ordre des Zola) ; Germinal, Les Liaisons dangereuses ; 29 longueurs et 47 extraits corrigés |
| 3c | f34de1e2 | 7 fiches complètes : Le Rouge et le Noir (224), Au Bonheur des Dames (307), Frankenstein (238), Les Hauts de Hurlevent (103), Apologie de Socrate (367), Dorian Gray (239), Le Tour du monde (166) ; 5 explications linéaires (Barbier, Figaro, Britannicus) ; listes « une soirée » et « moins de 100 pages » refaites ; vrai nombre de chapitres sur les pages livre ; faux noms (« Vous ») retirés des noms les plus cités |
| Catalogue | 29/12/2026 | Livre 830 ajouté (Mein Kampf, document historique, édition en anglais avec avertissement) : 830 livres. Jamais suggéré sur les autres pages (`JAMAIS_PROPOSES` dans `outils/seo.py`) |
| 4 | 50875a42 puis envoi suivant | Titres et descriptions de toutes les pages refaits pour le clic (pages livres : « lire en ligne, PDF, résumé » ou « fiche de lecture » ; sous-pages : œuvre, auteur, double intention) ; offre exacte partout (« premier livre offert » avec le compte gratuit, 2,99 € ensuite) ; réponse à « PDF » sur chaque page livre ; boutons vers la fiche du livre dans l'application (#livre-ID, plus d'écran de connexion) ; écoute gratuite mise en avant ; liens auteur, catégorie et livres proches sur les sous-pages ; page « livres gratuits » ; page bac 2028 ; 18 présentations d'auteurs ; 27 pages racine (canonical, robots, titres), page 404 ; couvertures dans le sitemap ; favicon-192.png et nom de site « Éditions Promet » ; fiches Le Banquet (366), Discours de la méthode (363), Les Précieuses ridicules (553) |

Accueil refait le 30/12/2026 : `index.html` n'a plus de formulaire e-mail ni de fenêtre cadeau, tout mène à `app.html`. Titre, description et canonique inchangés ; tous les liens de l'ancien pied de page sont gardés dans le volet « Toutes les pages du site » ; FAQPage et ItemList réécrits pour correspondre au texte visible.

Accueil complété le 01/01/2027 : vidéo « C’est quoi PROMET ? » avant les questions (`assets/accueil/presentation-*`, chargée au clic), formulaire e-mail « Recevez nos offres » en bas de page, lien vers `desinscription.html`. Ne plus écrire de nombre de livres audio : il augmente régulièrement.

Pages secondaires refaites le 30/12/2026 (26 pages du pied de page, dont tarif, faq, a-propos, nous-contacter, devenir-auteur) : un tableau fixe en fond, des blocs qui défilent, style commun dans `assets/pages/`. Adresses et balises d'en-tête gardées. `a-propos.html` n'est plus fabriquée par `outils/pages_site.py` : la modifier à la main. `charte-editoriale.html` et les pages livres gardent leur gabarit.

Après la vague 4 : 2 252 pages générées, 54 œuvres avec fiche, 0 erreur, 0 avertissement.
Avant la vague 4 (vague 3c) : 2 213 pages générées, 2 233 URL dans les sitemaps, 51 œuvres avec fiche, 448 fichiers de contenu validés, 0 erreur, 1 avertissement (doublon Richesse des nations).

### À faire ensuite (œuvres)
Six fiches écrites le 30/12/2026 attendent leur contrôle indépendant avant publication (Lorenzaccio 182, Carmen 101, La Mare au diable 449, Les Droits de la femme 318, Micromégas 359, Le Chef-d'œuvre inconnu 418) : fichiers et carnets dans le cache, dossier `fiches-a-controler/`. Les remettre dans `seo/contenu/oeuvres/`, lancer `verifier_contenu.py`, faire relire par un agent contre le texte, puis générer. Une saison en enfer (646) reste à écrire.
Dans l'ordre : Les Misérables (222, par tranches), puis le niveau A de `seo/mots-cles.csv`. Manon Lescaut (96) : source OCR inutilisable, reprendre le texte sur Wikisource avant d'écrire.
Ne pas écrire de fiche sur un livre de la liste `SANS_CHIFFRES` (`outils/donnees.py`) avant d'avoir contrôlé son fichier.

## Chaîne de production (toujours dans cet ordre)
1. `seo-venv/bin/python outils/extraire_textes.py`, puis `texte.py` et `donnees.py` (uniquement si les PDF changent)
2. Agents de rédaction → `seo/contenu/...json` → `python3 outils/verifier_contenu.py <fichier>` doit afficher ✓ (sinon la page n'est pas publiée)
3. `seo-venv/bin/python outils/seo.py` (génère tout, y compris les sitemaps, robots.txt et llms.txt)
4. `seo-venv/bin/python outils/verifier_seo.py` doit donner 0 erreur
5. `git add` des chemins précis, un commit par vague, push sur main
6. Après le déploiement (10 à 15 min ; attendre la fin d'un déploiement avant de pousser le suivant) : contrôle HTTP 200 sur un échantillon, puis `python3 outils/indexnow.py --depuis <date>`

Clone de travail : `~/Desktop/Promet/App/mk6-seo` (sparse, sans audio/ ; faire `git pull` avant de travailler). Cache hors repo : `~/Desktop/Promet/Moteur et outils/seo-cache/`.

## Prochaines étapes
1. Finir les œuvres listées plus haut, puis le niveau A de `seo/mots-cles.csv`, en commençant par les moins de 60 000 mots.
2. Lire l'export Search Console (aucun chiffre de clics ni de positions au 29/12/2026, le site vient d'être soumis) : retravailler d'abord les pages classées entre la 5e et la 20e place.
3. Nouvelle évaluation qualité sur un échantillon (fable, poème Baudelaire, Le Cid, Candide résumé) : objectif ≥ 8/10.
4. Bac 2028 : Poèmes saturniens (Verlaine, Wikisource, hors catalogue).
5. Pages notions (registres, genres, mouvements littéraires), sur le modèle de `outils/pages_methode.py`.
6. Niveaux B puis C.

## Leçons apprises (à respecter)
- Les sous-pages et les pages livres sont regénérées par des gabarits : ne jamais écrire une promesse commerciale qui n'est pas dans l'application. Offre exacte au 30/12/2026 : compte gratuit = 1 ticket par mois (un livre au choix, gardé pour toujours, PDF compris) ; 2,99 € le livre ; 40 livres audio en écoute libre sur leur page ; 5 livres gratuits.
- Le type Product (prix lisible par Google) n'est posé que sur les pages livres de niveau A (`PRODUITS` dans `outils/seo.py`) : regarder le rapport « Extraits de produits » de la Search Console avant de l'étendre.
- Pages hors index : livre 37 et pages auteur de deux livres sans présentation (`SANS_INDEX`, `MAIGRES`). Une présentation dans `auteurs.json` les remet dans l'index.
- Les nombres de livres cités dans les pages racine écrites à la main suivent le catalogue (`maj_compteurs`, `seo/compteurs.json`).
- Page bac 2028 : liste relue sur le site de l'académie de Lille, le Bulletin officiel n° 41 du 29/10/2026 n'a pas pu être ouvert. À confronter au BO.
- Toujours relire les numéros de vers : la page numérote comme les éditions (dédicaces, sous-titres en capitales et chiffres romains exclus ; au théâtre, les noms des personnages exclus).
- Les textes Wikisource contiennent des scories (renvois vers d'autres fables, clés de tri, numéros collés au titre) : `recueil_wikisource.py --nettoyer <recueil>`.
- Les poèmes dont le titre est le premier vers (« … ») : le vers doit rester dans le texte.
- Au théâtre, la numérotation des scènes de nos éditions diffère parfois des éditions scolaires (Scapin, la galère = II, 7 en classe ; Dom Juan, les paysannes = II, 4) : le dire dans la fiche.
- Numérotation théâtre : la règle de la page (fonction `locuteur` de pages_contenu.py) exclut noms seuls, « NOM (didascalie) : », « Nom, indication. », didascalies seules et noms de groupe. Si on change la règle, recaler les références « l. N » des fiches (script modèle : seo-cache/scratch/renumerote.py).
- Ne jamais committer pendant qu'un agent modifie une fiche : une fiche modifiée et pas encore revalidée disparaît du site à la génération. Lancer `verifier_contenu.py` sur tout avant `seo.py`.

- Le contenu de `seo/contenu/methode/` (figures, guides, citations par thème, auteurs) n'est PAS contrôlé par `verifier_contenu.py` : vérifier chaque citation dans la source avant de publier.
- La date « mise à jour » ne bouge que si le contenu de la page change (`write_page` dans `outils/commun.py`). Ne pas la forcer.
- Tout nouveau dossier de pages doit être ajouté au `git add` (oubli possible : `citations/`, `methode/`).
- « Lire en ligne » : les textes qui commencent par une préface sont exclus à la main (`DEBUT_DOUTEUX` dans `outils/pages_contenu.py`).
- Dates, adaptations et œuvres citées en écho : toujours vérifiées en ligne, avec 3 à 6 sources dans `contexte.sources` (affichées en bas de page). Les fiches 2a à 2c ont été reprises le 29/12/2026.
- Mesurer ce qu'un rédacteur a vraiment lu (part du texte source affichée dans son journal) au lieu de le croire sur parole : les fiches de la vague 3 sont entre 97 et 100 %.
- « Combien de pages » : toujours le nombre de mots de `donnees.json` divisé par 250, écrit « l'équivalent de N pages de 250 mots ». Sinon la fiche et la page du livre se contredisent.
- L'unité du résumé détaillé (chapitre, scène, lettre, étape) est lue sur la forme majoritaire des titres (`unite_de`). Écrire « Étape N » quand l'œuvre n'a pas de chapitres.
- Un texte propre dans `seo/sources/oeuvres/<id>.txt` remplace l'OCR du PDF (fait pour Les Hauts de Hurlevent, 103). Relancer ensuite `donnees.py`.
- Une liste de lecture n'est utile que si elle trie et conseille : ranger par durée, genre ou niveau, jamais un simple tableau de plus.

- Demander à chaque rédacteur s'il a lu l'œuvre EN ENTIER : pour La Peau de chagrin, la première version contenait quatre erreurs sur les passages survolés, alors que le contrôle automatique était au vert (il ne vérifie que les citations).
- Relire les premières lignes de chaque page « lire en ligne » d'une nouvelle œuvre (préface, placet, chapitre II…).

## Indicateurs à suivre chaque mois
- Search Console : clics, impressions, pages indexées, 20 premières requêtes (export à demander à Oscar).
- Bing Webmaster Tools : même chose (Bing alimente ChatGPT et Copilot).
- `seo/suivi-ia.csv` : 30 questions posées à ChatGPT, Perplexity, Gemini et Claude (C = cité, M = mentionné, — = absent).
- Firestore `siteStats` : visiteurs → app → compte → paiement (la source SEO n'est pas encore distinguée, voir les décisions ouvertes).

## Calendrier éditorial
- Janvier-février : fiches bac (les élèves choisissent leur œuvre du bac).
- Mars : Printemps des poètes, mise en avant des poèmes (Rimbaud, Baudelaire, Verlaine).
- 23 avril : Journée mondiale du livre, publier une étude de données et le communiqué de presse.
- Avril-juin : révisions du bac. Les fiches bac, quiz et explications linéaires doivent être à jour avant fin mars.
- Juillet : nouveau programme du bac (BO) → nouvelles fiches. Lectures d'été (listes).
- Septembre : rentrée, ressources pour les profs et les CDI.

## Décisions en attente d'Oscar (ne pas faire sans son accord)
- Search Console : demander l'indexation de l'accueil (logo), ouvrir Bing Webmaster Tools.
- Écran d'inscription de l'application pour un visiteur venu de Google (mode création de compte, livre nommé).
- Synopsis du livre 428 dans app.html : « Cent quinze règles » alors que l'édition contient 78 maximes.
- Stocker ebook/ et audio/ sur Cloudflare R2 : le site fait 5,0 Go (mesuré le 29/12/2026) pour une limite GitHub Pages de 1 Go ; cela touche au DNS. Plan prêt, remis à Oscar.
- Ajouter un champ `seo` dans firestore.rules pour compter les visites `?src=seo`.
- Capture d'e-mails (rien n'existe aujourd'hui).
- Ajouter au catalogue les œuvres du bac qui manquent : Cahier de Douai, Le Menteur, Lettres d'une Péruvienne, Le Chevalier de la charrette, Poèmes saturniens.
- Doublon 36/37 (La Richesse des nations).
- Sept pages livres très faibles à sortir de l'index (liste remise à Oscar).
- Envoi des messages de demande de liens (textes prêts, remis à Oscar).
- URL des réseaux sociaux de la marque (pour sameAs et VideoObject).

## Points de vigilance
- L'Art de la guerre (2) : les fiches citent uniquement la traduction Amiot de 1772 (`seo/sources/oeuvres/2.txt`). Le texte de l'application est une version remaniée : ne jamais le citer.
- Carmen (101) et De la Terre à la Lune (145) : le volume contient d'autres textes ; les longueurs sont mesurées sur la seule œuvre (`FIN_OEUVRE` dans `outils/donnees.py`).
- `locuteur()` (pages_contenu.py) prend un vers comme « Narcisse, c'en est fait, … » pour un nom de personnage : contourné dans Britannicus par une espace insécable, à garder.
- Lettres d'une Péruvienne : Wikisource n'a que l'édition de 1747 (38 lettres), alors que les classes utilisent celle de 1752 (41 lettres). Les pages le précisent.
- PDF de l'application (30/12/2026) : tous les livres ont la même présentation Éditions Promet, et chaque œuvre tient en un seul fichier, sauf 110, 117 et 142. Environ 130 livres ont un nouveau texte : relancer `outils/extraire_textes.py` avant toute nouvelle mesure de longueur. Quand un livre change de pagination, app.html replace le lecteur d'après le pourcentage déjà lu.
- Aucune redirection n'est possible sur GitHub Pages : ne jamais changer une URL publiée.
