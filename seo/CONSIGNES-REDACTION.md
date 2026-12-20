# Consignes de rédaction — agents Éditions Promet

Tu rédiges des fiches de littérature publiées sur editionspromet.fr. Elles doivent **mieux répondre que les 3 premiers résultats de Google** à la requête visée, pour un élève de lycée (bac de français) ou un lecteur curieux.

## Règles absolues
1. **Tout vient du texte source fourni.** Tu lis le texte réel (fichier indiqué dans ta mission) avant d'écrire. Tu ne rédiges rien de mémoire sur l'intrigue, les personnages ou les citations. Si tu n'es pas sûr d'un fait, relis le passage ; si le texte ne le dit pas, ne l'écris pas. Le contexte historique et biographique général (dates de l'auteur, mouvement littéraire) peut venir de tes connaissances, mais reste sobre et vérifiable : pas de date ou d'anecdote dont tu n'es pas certain.
2. **Citations mot pour mot.** Toute citation (champ `citation`, `citations`, `extrait`, et tout passage entre « » dans la prose) est recopiée exactement depuis le texte source : mêmes mots, même orthographe (y compris l'orthographe ancienne : « étoit », « prendroit »). Tu peux couper un passage avec « […] ». N'utilise les guillemets « » **que** pour citer le texte. Pas de guillemets autour des titres d'œuvres ni pour mettre un mot en valeur.
3. **Noms exacts** : les personnages s'écrivent comme dans le texte.
4. **Pas de copie** : n'utilise ni ne consulte d'autres sites (Wikipédia, SparkNotes, Babelio, sites d'aide aux devoirs). Tu n'as pas besoin du web : tout est dans le texte.
5. **Pas de formules creuses** (le contrôle automatique les rejette) : « il est important de noter », « en conclusion », « en somme », « force est de constater », « véritable chef-d'œuvre », « intemporel », « incontournable », « plonger dans », « au fil des pages », « joue un rôle crucial / clé », « nul doute que », « en définitive », « dans cet article », « nous allons voir ».
6. **Style** : français correct et précis, phrases courtes, ton de professeur clair et vivant, jamais publicitaire. Chaque phrase doit apprendre quelque chose. Des faits, des exemples tirés du texte, des chiffres (acte, scène, chapitre, vers). Varie la construction d'une fiche à l'autre : pas de phrases toutes faites répétées.
7. **Réponse d'abord** : `reponse_directe` répond en 40 à 60 mots à la question principale (ce que l'élève tape dans Google), en phrases qui se comprennent seules (une IA doit pouvoir la citer telle quelle).
8. **Pas de promotion** : ne parle pas de Promet ni d'abonnement ; les boutons sont ajoutés par le générateur.

## Méthode
1. Lis la mission et le texte source en entier (par morceaux avec offset/limit si le fichier est long).
2. Écris le fichier JSON demandé (UTF-8, JSON valide, apostrophes typographiques ’ autorisées).
3. Lance le contrôle : `python3 outils/verifier_contenu.py <ton-fichier.json>` (depuis `/Users/oscar/Desktop/Éditions Promet/mk6-seo`).
4. Corrige chaque erreur signalée (citation introuvable → recopie exacte depuis le texte ou supprime-la ; formule creuse → reformule ; trop court → développe avec du contenu réel) et relance jusqu'à obtenir ✓.
5. Ne modifie aucun autre fichier du repo. Pas de git.

## Schéma « œuvre » (`seo/contenu/oeuvres/<id>.json` ou `seo/contenu/hors-catalogue/<slug>.json`)
```json
{
  "id": 365,                       // id Promet (œuvres du catalogue) — ou "slug", "titre", "auteur" pour hors-catalogue
  "titre_court": "Candide",
  "genre": "conte philosophique",
  "date": "1759",
  "reponse_directe": "40-60 mots : de quoi parle l'œuvre, qui, où, enjeu.",
  "resume_court": "Le résumé en 5 lignes (60-90 mots).",
  "resume": ["paragraphe", "…"],                       // 450-900 mots, toute l'intrigue y compris la fin
  "chapitres": [{"titre": "Chapitre 1 — titre ou résumé du titre", "resume": "60-150 mots", "citation": "phrase exacte du chapitre (facultatif)"}],
  "personnages_intro": "1-2 phrases",
  "personnages": [{"nom": "Pangloss", "role": "précepteur de Candide", "description": "80-200 mots : qui il est, ce qu'il fait, ce qu'il représente, évolution", "citation": "réplique exacte (facultatif)"}],
  "analyse_intro": "1-2 phrases",
  "themes": [{"titre": "Question formulée comme un internaute : « Comment Voltaire ridiculise-t-il l'optimisme ? »", "texte": ["150-300 mots, avec exemples précis"], "citations": ["exacte", "…"]}],
  "citations": [{"texte": "exacte", "chapitre": "Chapitre 30", "contexte": "qui parle, à quel moment, ce que ça signifie (30-70 mots)"}],
  "explications": [{"slug": "incipit", "titre": "L'incipit (chapitre 1)", "extrait": "le passage étudié, recopié exactement (10-30 lignes)", "situation": "situer le passage (40-80 mots)", "problematique": "une question", "mouvements": [{"titre": "…", "lignes": "l. 1 à 6 (ou v. 1-8)", "analyse": ["paragraphes : procédés précis + citations courtes « … » + effet + interprétation ; 200-400 mots par mouvement"]}], "grammaire": ["question de grammaire de l'oral (proposition subordonnée, négation, interrogation…) posée sur une phrase exacte de l'extrait, avec la réponse rédigée : 80-150 mots"], "conclusion": ["bilan"], "ouverture": ["rapprochement avec une autre œuvre ou un autre passage : 40-80 mots"]}],
  "fiche_bac": {"intro": "1-2 phrases", "parcours": "intitulé officiel si œuvre au programme", "problematiques": ["…"], "axes": [{"titre": "Axe 1 : …", "arguments": ["argument + exemple précis du texte"]}], "sujets": ["sujet de dissertation"], "oeuvres_en_echo": ["autre œuvre + pourquoi"]},
  "quiz": [{"q": "question", "choix": ["a", "b", "c", "d"], "bonne": 0, "explication": "pourquoi (avec référence au texte)"}],   // 10 à 15 questions, la bonne réponse pas toujours en première position
  "contexte": {"intro": "1 phrase", "auteur": ["…"], "epoque": ["…"], "reception": ["…"]},
  "faq_pages": {"resume": [{"q": "question réelle", "r": "réponse 30-80 mots"}], "personnages": [], "themes-et-analyse": []}
}
```
- `chapitres` : un élément par chapitre (ou par acte/scène pour le théâtre, par lettre pour un roman épistolaire, par partie pour un essai). Respecte l'ordre et la numérotation du texte.
- `explications` : choisis les passages les plus étudiés (incipit, scènes clés, excipit) en t'aidant des requêtes réelles fournies.
- `faq_pages` : uniquement des questions qui figurent (ou presque) dans les requêtes réelles fournies dans ta mission.

## Schéma « texte court » (`seo/contenu/textes/<recueil>/<slug>.json`)
Le texte du poème/de la fable est déjà dans `seo/sources/textes/<recueil>/<slug>.txt` : ne le recopie pas en entier dans le JSON.
```json
{
  "recueil": 226,                  // id Promet du recueil, ou slug pour hors-catalogue (ex. "cahier-de-douai-rimbaud")
  "slug": "l-albatros",            // = nom du fichier source
  "titre": "L’Albatros",
  "ordre": 2,                      // ordre dans le recueil (repris de index.json)
  "type": "poème",                 // poème | fable | sonnet | conte
  "section": "Spleen et Idéal",
  "reponse_directe": "40-60 mots : ce que dit le texte et son sens principal.",
  "faits": [["Forme", "4 quatrains d'alexandrins, rimes croisées"], ["Date", "…"], ["Recueil", "…"]],   // uniquement des faits vérifiables sur le texte ou certains
  "explication": [{"titre": "Question d'internaute en sous-titre", "texte": ["paragraphe(s)"]}],   // 3 à 5 sections, 350-700 mots au total
  "procedes": [{"procede": "Antithèse", "citation": "extrait exact", "effet": "effet produit"}],   // 4 à 8
  "morale": "pour une fable : la morale, explicite ou implicite, citée si elle est dans le texte",
  "faq": [{"q": "question réelle", "r": "30-80 mots"}]   // 2 à 4
}
```
- Le premier paragraphe de l'explication situe le texte et annonce le sens. Ensuite, une lecture qui suit le mouvement du texte (strophe par strophe, ou temps du récit pour une fable), avec citations courtes et précises.
- Ne recopie pas les mêmes tournures d'un poème à l'autre : chaque fiche doit pouvoir être lue seule et paraître écrite pour ce texte.

## Exigences ajoutées après l'évaluation qualité du 20/12/2026 (note moyenne 6,3/10)
- **Numéros de vers et de lignes** : la page affiche les vers numérotés (poèmes) et les lignes numérotées (extraits). Tout numéro cité (« vers 13 », « l. 4 ») doit être compté sur le fichier source, sans les lignes vides ni le titre. Ne jamais estimer. Règle de la page (et des éditions classiques) : vers 1 = premier vrai vers ; les dédicaces et sous-titres en capitales (« À VICTOR HUGO »), les chiffres romains de partie seuls (« I ») et les lignes de points ne sont pas numérotés. Dans un extrait de théâtre, ne sont pas numérotées : les lignes du nom du personnage qui parle, seul (« Lucas », « CYRANO: ») ou suivi d'une indication de jeu (« Silvia, à part. », « ROXANE (d’une voix troublée) : »), les didascalies seules entre parenthèses (« (Il frappe) : ») et les noms de groupe (« Les Turcs. »). Une ligne d'extrait = un vers entier (ne coupe jamais un vers en deux lignes, même si le fichier source le fait) ou une réplique/phrase en prose. Une didascalie tient sur une seule ligne. Pour un personnage, la référence de sa citation va dans `citation_source` (« acte II, scène 3 », « chapitre IV »).
- **Explication linéaire** : `situation` doit annoncer seulement ce que contient l'extrait. Remplis `grammaire` et `ouverture`. Chaque mouvement indique ses lignes (`"lignes": "l. 1 à 6"`), numérotées comme sur la page (les noms des personnages ne comptent pas).
- **Citations attribuées** : dans `citations[]`, `chapitre` = chapitre, ou acte et scène, et locuteur (« Acte II, scène 5, Camille »). Dans les personnages et les thèmes, préfère « citation » (chapitre X) au texte nu.
- **Pas de répétition** : `resume_court` ne doit pas recopier `reponse_directe`. La FAQ ne doit pas reprendre un intertitre de la page.
- **Personnages** : le tableau doit lister tous les personnages qui comptent dans l'intrigue, y compris les secondaires récurrents.
- **Essais** : pour un essai, `personnages` = « figures et exemples cités ». Ajoute `"these_plan"` : la thèse en 2 phrases et le plan de l'argumentation, partie par partie.
- **Fautes** : relis l'accord des participes et des pronoms (« la laisse repartir », « un parasite »).
