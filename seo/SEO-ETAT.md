# État du SEO — Éditions Promet

À relire en début de session, à mettre à jour en fin de session. C'est la mémoire du projet d'une session à l'autre.
Plan, objectifs et calcul à rebours : [PLAN.md](PLAN.md). Règles des agents : [CONSIGNES-REDACTION.md](CONSIGNES-REDACTION.md).

## Objectif
1 000 €/mois venant de Google et des IA en juin 2027. Il faut environ 25 000 visites SEO par mois, soit environ 30 pages « tête » et 400 pages de longue traîne en top 5 (voir le calcul dans PLAN.md).

## Où en est-on (dernière mise à jour : 20/12/2026)

| Vague | Commit | Contenu |
|---|---|---|
| 0 | 8792bd0 | 829 hubs livres enrichis avec des données mesurées sur le texte ; page bac 2027 ; 5 listes ; 4 études (Dataset CC BY) ; À propos ; charte éditoriale ; sitemaps par type ; robots.txt qui ouvre l'accès aux robots IA ; llms.txt ; vignettes WebP |
| 1a | 234da1c | On ne badine pas avec l'amour (12 fiches) ; Cahier de Douai (recueil et 22 poèmes) |
| 1b | c3a5c43 | Fiches bac : La Boétie, Fontenelle, Graffigny (hors catalogue), Le Menteur (hors catalogue), Thérèse Raquin, Pot-Bouille, Candide ; textes sources des Fables et des Fleurs du mal |
| 1c | à faire | 245 fables de La Fontaine (agents en cours le 20/12) ; 127 poèmes des Fleurs du mal |

Environ 1 130 pages publiées ; verifier_seo : 0 erreur.

## Chaîne de production (toujours dans cet ordre)
1. `seo-venv/bin/python outils/extraire_textes.py`, puis `texte.py` et `donnees.py` (uniquement si les PDF changent)
2. Agents de rédaction → `seo/contenu/...json` → `python3 outils/verifier_contenu.py <fichier>` doit afficher ✓ (sinon la page n'est pas publiée)
3. `seo-venv/bin/python outils/seo.py` (génère tout, y compris les sitemaps, robots.txt et llms.txt)
4. `seo-venv/bin/python outils/verifier_seo.py` doit donner 0 erreur
5. `git add` des chemins précis (jamais `ebook/Éthique-à-Nicomaque.pdf`), un commit par vague, push sur main
6. Après le déploiement (5 à 8 min) : contrôle HTTP 200 sur un échantillon, puis `python3 outils/indexnow.py --depuis <date>`

Clone de travail : `~/Desktop/Éditions Promet/mk6-seo` (sparse, sans audio/). Cache hors repo : `~/Desktop/Éditions Promet/seo-cache/`.

## Prochaines étapes
1. Vague 1c : fables, puis Fleurs du mal → générer, vérifier, pousser, IndexNow.
2. Lire le rapport de l'évaluateur qualité. Si la note est inférieure à 8/10, corriger le gabarit avant de produire en masse.
3. Régénérer `seo/mots-cles.csv` (relance wiki et suggest terminées) et fixer les niveaux A/B/C.
4. Reste du niveau A : fiches complètes pour les ~100 œuvres les plus demandées du catalogue.
5. Bac 2028 : Poèmes saturniens (Verlaine, hors catalogue, Wikisource).
6. Pages notions et méthode (explication linéaire, dissertation, registres…) ; page ressources profs/CDI ; widget audio intégrable.
7. Niveaux B puis C.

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
