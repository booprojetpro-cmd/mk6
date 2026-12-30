# Plan SEO Éditions Promet — décembre 2026 → juin 2027

Objectif : **1 000 €/mois de revenus venus de Google et des IA en juin 2027.**
Document de référence ; l'avancement est suivi dans `seo/SEO-ETAT.md`.

## 1. Calcul à rebours

### Prix réels (relevés dans `tarif.html` et `app.html` le 20/12/2026)
| Offre | Prix | Nature |
|---|---|---|
| FREE | 0 € | 1 ticket/mois (1 livre à garder), 5 livres gratuits (id 1, 2, 8, 15, 33) |
| Livre à l'unité | 2,99 € | paiement unique |
| PLUS 1 mois | 7,99 € | 5 tickets |
| PLUS 1 an | 55,99 € (au lieu de 69,99 €) | 5 tickets/mois |
| PLUS à vie | 299 € | 5 tickets/mois |
| PRO 1 mois | 14,99 € | illimité + 10 tickets |
| PRO 1 an | 129 € | |
| PRO à vie | 549 € | illimité + 10 tickets/mois |

Tous les paiements sont **uniques** (pas d'abonnement) : chaque mois, il faut de nouveaux acheteurs.

### Panier moyen (hypothèse prudente)
Hypothèse de répartition des ventes : 40 % livre à 2,99 €, 35 % PLUS 1 mois, 10 % PLUS 1 an, 10 % PRO 1 mois, 5 % PRO 1 an
→ panier moyen ≈ 17,5 €. **On retient 12 €** pour rester prudent (paiements remboursés, frais SumUp, mix plus bas que prévu).

### Ventes nécessaires
1 000 € ÷ 12 € ≈ **84 paiements par mois**.

### Taux de conversion visite → paiement (sans données réelles)
| Trafic | Part estimée | Conversion |
|---|---|---|
| Élèves (résumés, analyses, bac) | 60 % | 0,15 % (ils cherchent du gratuit ; on vise surtout l'audio et la lecture intégrale) |
| Lecteurs (lire en ligne, livre audio, listes) | 40 % | 0,8 % |
| **Moyenne pondérée** | | **≈ 0,41 %** |

→ 84 ÷ 0,0041 ≈ **20 500 visites organiques par mois**. Avec la fourchette donnée (0,3 % à 1 %) : de 8 400 à 28 000 visites/mois.
**Cible retenue : 25 000 visites organiques/mois en juin 2027** (marge de sécurité, et juin est le pic du bac).

### Pages qui doivent ranker
Une page en top 3 sur une requête « longue traîne » (ex. « l'albatros analyse », « candide chapitre 3 résumé ») rapporte 20 à 150 visites/mois en saison ; une page « tête » (ex. « candide résumé ») 500 à 2 000.
- **≈ 30 pages « tête »** en top 5 (résumés et analyses des œuvres du bac et des grands classiques) × 300 visites = 9 000
- **≈ 400 pages de longue traîne** en top 5 (poèmes, fables, chapitres, personnages, citations, listes) × 40 visites = 16 000
- Avec un taux de réussite d'environ 1 page sur 3 sur un domaine neuf, il faut **publier environ 1 300 à 1 500 pages de qualité** d'ici fin mars 2027.

### Requêtes visées (ordre de priorité)
1. Œuvres du bac 2027 : « [œuvre] résumé », « résumé par chapitre », « personnages », « analyse », « explication linéaire », « fiche de lecture ».
2. Poèmes et fables : « [titre] analyse », « [titre] texte », « [titre] morale », « [titre] explication ».
3. Grands classiques (collège-lycée) : mêmes modificateurs.
4. Lecteurs : « [titre] lire en ligne », « livre audio gratuit [titre] », « [titre] combien de pages », listes (« livres courts », « livres stoïcisme »).

## 2. Constats de l'audit (20/12/2026)
- 989 pages dans `livres/` : bonnes bases techniques (canonical, JSON-LD Book/FAQ/Breadcrumb valides, Lighthouse mobile SEO 100, accessibilité 100, performance 85) mais **contenu mince** : ~250 mots, résumé de l'app, FAQ générique identique partout.
- Point lent : la couverture JPG (170 Ko) affichée en 300 px → LCP mobile 4,4 s. Correction : vignettes WebP.
- Les pages SEO ne chargent pas `visites.js` : leurs visiteurs ne sont pas comptés dans le tunnel de vente.
- **Hébergement** : le site publié pèse ≈ 4,2 Go (dont `ebook/` 3,0 Go, `audio/` 0,5 Go, `couverture/` 0,35 Go) pour une limite officielle de 1 Go ; les déploiements durent 6 à 8 min pour une limite de 10 min. GitHub tolère pour l'instant, mais chaque fichier ajouté rapproche du seuil. Les pages HTML ajoutées sont légères (≈ 15 Mo pour 1 500 pages), donc **pas bloquant pour le plan**, mais voir § 6.
- Lien direct vers un livre : `app.html#livre-<id>` ouvre bien la fiche du livre dans l'app (route gérée par `handleRoute`). C'est la cible de tous les boutons.
- Offre gratuite existante : compte FREE (1 livre à garder par mois), 5 livres gratuits, carte cadeau, accès gratuit étudiant/demandeur d'emploi (formulaire de contact). Aucun système d'e-mail marketing.

## 3. Architecture d'URL (définitive — ne plus changer)
GitHub Pages ne fait pas de redirections : ces URL sont figées.
| Type | URL | Exemple |
|---|---|---|
| Hub d'une œuvre (existant) | `/livres/<slug>.html` | `/livres/candide-ou-loptimisme-voltaire.html` |
| Sous-page d'une œuvre | `/livres/<slug>/<type>.html` | `/livres/candide-ou-loptimisme-voltaire/resume-par-chapitre.html` |
| Chapitre | `/livres/<slug>/chapitre-<n>.html` | `…/chapitre-3.html` |
| Personnage | `/livres/<slug>/personnage-<nom>.html` | `…/personnage-pangloss.html` |
| Texte court d'un recueil (poème, fable, conte) | `/livres/<slug-recueil>/<slug-texte>.html` | `/livres/fables-jean-de-la-fontaine/le-corbeau-et-le-renard.html` |
| Œuvre hors catalogue de l'app (bac) | `/oeuvres/<slug>.html` (+ sous-pages `/oeuvres/<slug>/…`) | `/oeuvres/le-menteur-corneille.html` |
| Auteur (existant) | `/livres/auteur-<slug>.html` | |
| Catégorie (existant) | `/livres/categorie-<slug>.html` | |
| Listes | `/listes/<slug>.html` | `/listes/livres-courts-a-lire-en-une-soiree.html` |
| Notions / mouvements | `/notions/<slug>.html` | `/notions/stoicisme.html` |
| Guides de méthode | `/methode/<slug>.html` | `/methode/explication-lineaire.html` |
| Études de données | `/etudes/<slug>.html` | `/etudes/temps-de-lecture-oeuvres-bac-2027.html` |
| Confiance | `/a-propos.html`, `/charte-editoriale.html`, `/nous-contacter.html` (existant) | |

Types de sous-pages : `resume`, `resume-par-chapitre`, `personnages`, `themes-et-analyse`, `citations`, `explication-lineaire-<passage>`, `fiche-bac`, `quiz`, `contexte-et-auteur`, `lire-en-ligne`, `livre-audio`.
Règle : une URL = une intention. Le hub vise « [titre] » / « [titre] livre », la page `resume` vise « [titre] résumé », etc. Pas deux pages sur la même requête.

## 4. Chaîne de production (scripts dans `outils/`)
1. `extraire_textes.py` — texte des PDF (PyMuPDF) → cache local hors repo.
2. `texte.py` — nettoyage (en-têtes, césures, justification) et découpage exact par chapitres/poèmes depuis la TABLE.
3. `donnees.py` — mots, pages, temps de lecture/écoute, chapitres, lisibilité Kandel-Moles, vocabulaire rare, noms les plus cités → `seo/donnees.json`.
4. `demande.py` — pages vues Wikipédia + suggestions Google → `seo/mots-cles.csv`, niveaux A/B/C.
5. Agents de rédaction : reçoivent le texte réel (chemin du fichier), écrivent `seo/contenu/<id>.json`.
6. `verifier_contenu.py` — citations mot pour mot dans le texte, noms présents, longueurs, formules creuses, quasi-doublons. Une page qui échoue n'est pas générée.
7. `seo.py` — génère hubs, sous-pages, listes, sitemaps (un par type + index), robots.txt, llms.txt.
8. `verifier_seo.py` — liens, JSON-LD, titres, orphelines.
9. `indexnow.py` — soumission Bing/Yandex après chaque vague.

## 5. Vagues
1. Œuvres du bac 2027 + poèmes (Les Fleurs du mal, Cahier de Douai) + Fables de La Fontaine.
2. Reste du niveau A.
3. Listes, études, notions, guides.
4. Niveau B. 5. Niveau C.
Chaque vague = un seul push ; contrôle HTTP 200 + rendu mobile ; évaluation qualité sur échantillon (seuil 8/10).

## 6. Décisions qui demandent ton accord (non faites)
- **Hébergement** : sortir `ebook/` et `audio/` vers Cloudflare R2 (≈ 0 € à ce volume) ramènerait le site sous 1 Go et les déploiements à ~1 min. Impose de changer les URL des PDF/mp3 dans app.html (et un sous-domaine DNS). À décider avant d'ajouter d'autres livres audio.
- **Suivi `?src=seo`** : `visites.js` compte les étapes du tunnel mais pas la source ; les règles Firestore n'autorisent que les champs `jour, mois, visites, visiteurs, app, compte, paiement`. Pour compter le trafic SEO à part, il faut ajouter un champ (ex. `seo`) dans `firestore.rules`. Les liens portent déjà le paramètre.
- **Capture d'e-mail** (fiche de lecture PDF contre e-mail) : rien n'existe ; nécessite un outil d'envoi (ex. Brevo gratuit) et une mention RGPD.
- **Ajout au catalogue** des œuvres du bac absentes de l'app (Cahier de Douai, Le Menteur, Lettres d'une Péruvienne, Poèmes saturniens) : en attendant, elles ont des pages `/oeuvres/` avec le texte intégral issu de Wikisource.
