# État du SEO — Éditions Promet

À relire en début de session, à mettre à jour en fin de session. C'est la mémoire du projet d'une session à l'autre.
Plan, objectifs et calcul à rebours : [PLAN.md](PLAN.md). Règles des agents : [CONSIGNES-REDACTION.md](CONSIGNES-REDACTION.md).

## Objectif
1 000 €/mois venant de Google et des IA en juin 2027. Il faut environ 25 000 visites SEO par mois, soit environ 30 pages « tête » et 400 pages de longue traîne en top 5 (voir le calcul dans PLAN.md).

## Où en est-on (dernière mise à jour : 20/12/2026, fin de soirée)

| Vague | Commit | Contenu |
|---|---|---|
| 0 | 8792bd0 | 829 hubs livres enrichis avec des données mesurées sur le texte ; page bac 2027 ; 5 listes ; 4 études (Dataset CC BY) ; À propos ; charte éditoriale ; sitemaps par type ; robots.txt qui ouvre l'accès aux robots IA ; llms.txt ; vignettes WebP |
| 1a | 234da1c | On ne badine pas avec l'amour (12 fiches) ; Cahier de Douai (recueil et 22 poèmes) |
| 1b | c3a5c43 | Fiches bac : La Boétie, Fontenelle, Graffigny (hors catalogue), Le Menteur (hors catalogue), Thérèse Raquin, Pot-Bouille, Candide ; textes sources des Fables et des Fleurs du mal |
| 1c | 3df238e | 245 fables de La Fontaine ; gabarit corrigé après l'évaluation qualité (6,3/10) : fiche d'identité, sommaire, vers numérotés, fautes et doublons |
| 1d | 928450b | 127 poèmes des Fleurs du mal ; Le Cid, Dom Juan, Les Fourberies de Scapin, Phèdre ; fiches bac enrichies (grammaire, ouverture, citations attribuées) ; ressources profs/CDI + 22 lecteurs audio intégrables |
| 1e | 7dee081 | Andromaque, Le Misanthrope, Le Bourgeois gentilhomme, Le Malade imaginaire, Le Médecin malgré lui, Le Jeu de l'amour et du hasard, Cyrano de Bergerac, Le Dernier Jour d'un condamné, Boule de suif, Pierre et Jean ; numérotation théâtre corrigée (didascalies et indications de jeu non numérotées, références recalées) |

1 685 pages publiées, 417 fiches de contenu validées ; verifier_seo : 0 erreur. IndexNow : tout le site soumis le 20/12 (1 392 URL, réponse 200), puis les nouveautés (vague 1e comprise).

### À reprendre (vague 1f, interrompue le 20/12 vers 22 h par la limite d'usage)
Les 12 agents se sont arrêtés avant d'écrire leur fiche : Le Prince (20), Madame Bovary (223), Manon Lescaut (96, source OCR), Bel-Ami (446), La Peau de chagrin (241), Alice (202), Antigone (187), Roméo et Juliette (185), Le Mariage de Figaro (197), Hamlet (184), Ruy Blas (181), Le Père Goriot (225). Les dossiers sont prêts dans seo-cache/pour-agents/. À relancer, 6 agents à la fois au plus pour ne pas épuiser la limite : prompt court « Lis seo/MISSION-OEUVRE.txt et exécute-le avec __ID__=…, __TITRE__=…, __AUTEUR__=… » + note propre à l'œuvre (texte des notes : scratchpad vague1f.json, à réécrire si perdu).
Le Horla (70) : texte propre Wikisource (recueil Ollendorff 1895, mêmes 14 nouvelles que l'app) installé dans seo/sources/oeuvres/70.txt, dossier agent prêt : à lancer avec les autres.

## Chaîne de production (toujours dans cet ordre)
1. `seo-venv/bin/python outils/extraire_textes.py`, puis `texte.py` et `donnees.py` (uniquement si les PDF changent)
2. Agents de rédaction → `seo/contenu/...json` → `python3 outils/verifier_contenu.py <fichier>` doit afficher ✓ (sinon la page n'est pas publiée)
3. `seo-venv/bin/python outils/seo.py` (génère tout, y compris les sitemaps, robots.txt et llms.txt)
4. `seo-venv/bin/python outils/verifier_seo.py` doit donner 0 erreur
5. `git add` des chemins précis (jamais `ebook/Éthique-à-Nicomaque.pdf`), un commit par vague, push sur main
6. Après le déploiement (5 à 8 min) : contrôle HTTP 200 sur un échantillon, puis `python3 outils/indexnow.py --depuis <date>`

Clone de travail : `~/Desktop/Éditions Promet/mk6-seo` (sparse, sans audio/). Cache hors repo : `~/Desktop/Éditions Promet/seo-cache/`.

## Prochaines étapes
1. Vague 1f : intégrer les 12 fiches en cours (vérifier, générer, pousser), puis continuer le niveau A dans l'ordre de `seo/mots-cles.csv` (colonne niveau = A). Privilégier les œuvres de moins de 60 000 mots ; pour les romans longs (Les Misérables, Monte-Cristo…), découper la lecture par tranches de chapitres (`preparer_agent.py <id> "<titre>" a b`) et produire des notes avant la fiche (méthode Pot-Bouille).
2. Le Horla (70) : source Wikisource prête, rédiger la fiche (recueil, explications sur la nouvelle Le Horla).
3. Nouvelle évaluation qualité sur un échantillon (fable, poème Baudelaire, Le Cid, Candide résumé) : objectif ≥ 8/10.
4. Bac 2028 : Poèmes saturniens (Verlaine, Wikisource, hors catalogue).
5. Guides de méthode (explication linéaire, dissertation, commentaire) et pages notions.
6. Niveaux B puis C.

## Leçons apprises (à respecter)
- Toujours relire les numéros de vers : la page numérote comme les éditions (dédicaces, sous-titres en capitales et chiffres romains exclus ; au théâtre, les noms des personnages exclus).
- Les textes Wikisource contiennent des scories (renvois vers d'autres fables, clés de tri, numéros collés au titre) : `recueil_wikisource.py --nettoyer <recueil>`.
- Les poèmes dont le titre est le premier vers (« … ») : le vers doit rester dans le texte.
- Au théâtre, la numérotation des scènes de nos éditions diffère parfois des éditions scolaires (Scapin, la galère = II, 7 en classe ; Dom Juan, les paysannes = II, 4) : le dire dans la fiche.
- Numérotation théâtre : la règle de la page (fonction `locuteur` de pages_contenu.py) exclut noms seuls, « NOM (didascalie) : », « Nom, indication. », didascalies seules et noms de groupe. Si on change la règle, recaler les références « l. N » des fiches (script modèle : seo-cache/scratch/renumerote.py).
- Ne jamais committer pendant qu'un agent modifie une fiche : une fiche modifiée et pas encore revalidée disparaît du site à la génération. Lancer `verifier_contenu.py` sur tout avant `seo.py`.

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
- Stocker ebook/ et audio/ sur Cloudflare R2 : le site fait environ 4,2 Go pour une limite GitHub Pages de 1 Go ; cela touche au DNS.
- Ajouter un champ `seo` dans firestore.rules pour compter les visites `?src=seo`.
- Capture d'e-mails (rien n'existe aujourd'hui).
- Ajouter au catalogue les œuvres du bac qui manquent : Cahier de Douai, Le Menteur, Lettres d'une Péruvienne, Le Chevalier de la charrette, Poèmes saturniens.
- Remplacer les PDF scannés ou tronqués (liste dans `donnees-anomalies.json`) et le doublon 36/37 (La Richesse des nations).
- URL des réseaux sociaux de la marque (pour sameAs et VideoObject).

## Points de vigilance
- Lettres d'une Péruvienne : Wikisource n'a que l'édition de 1747 (38 lettres), alors que les classes utilisent celle de 1752 (41 lettres). Les pages le précisent.
- Thérèse Raquin : le PDF de l'app est un OCR de mauvaise qualité ; la source de référence est `seo/sources/oeuvres/108.txt` (Wikisource).
- Aucune redirection n'est possible sur GitHub Pages : ne jamais changer une URL publiée.
