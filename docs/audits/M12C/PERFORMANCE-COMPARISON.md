# Mesure des rendus sur 595 insertions

Banc React de production sur DOM simulé (happy-dom 21.0.3 fourni par un projet local, hors dépendances de Thoughtcraft), Hôte Omarchy Linux, Ryzen 5 5600G, Node 26.13.0. Même banc pour A/B/C. À partir de trois scènes et deux fils, ajouter 497 scènes puis 98 fils dans EntityIndex. Pour chaque vue montée séparément, laisser passer un tour de boucle, appliquer une notification et vider les mises à jour React. L’Inbox utilise sa souscription et Plot est explicitement rendu. 50 lignes Inbox et 25 scènes Unplaced visibles en fin de parcours. Cinq mesures par vue et version. Les essais incluent l’échauffement. Les rangs extrêmes ci-dessous sont les observations brutes, sans p95.

| Version | Inbox, ms | Médiane | Plot, ms | Médiane |
|---|---|---:|---|---:|
| A, avant redesign | 1188, 1121, 1115, 1073, 1050 | 1115 | 599, 571, 566, 575, 561 | 571 |
| B, dernier Claude | 1422, 1565, 1425, 1282, 1323 | 1422 | 691, 617, 627, 629, 597 | 627 |
| C, corrections | 648, 558, 545, 521, 507 | 545 | 666, 623, 646, 632, 620 | 632 |

Le surcoût médian B−A est plus grand pour l’Inbox (+307 ms) que pour Plot (+56 ms) sur ce banc. Le traitement des lignes et de la sélection a été ciblé. La baisse mesurée de B à C atteint 62 % pour l’Inbox ; Plot reste proche de B. Il n’existe pas de raison mesurée ici de suspendre des feuilles ou de changer le modèle de notification. [A](raw/A-render.jsonl) · [B](raw/B-render.jsonl) · [C](raw/C-render.jsonl).

Le banc ne mesure ni le disque, ni l’assemblage des trois feuilles par Obsidian, ni la création des SVG par setIcon, ni la peinture, le layout, le heap ou les temps d’interaction natifs. Il ne permet pas d’additionner les colonnes ou de conclure sur le seuil de huit secondes. Les deux mesures natives historiques détaillées dans VALIDATION de Claude valent 7867/7866 ms pour A et 9230/8617 ms pour B. Dans cette session les lancements natifs A, B et C s’arrêtent avant la création de données. C n’a donc aucune mesure comparable à ces quatre valeurs.

**Reproduction du banc.** Depuis chaque checkout construit, créer .artifacts si nécessaire. Définir HAPPY_DOM_MODULE au chemin absolu de happy-dom/lib/index.js installé séparément. Exécuter node avec le chemin absolu du même render-benchmark.mjs (de ce dossier). Le mode --check exerce les interactions Inbox et le septième fil. La variable RENDER_TRIALS ajuste le nombre de passages. Pour établir le budget natif, rejouer m10 et m11-fresh sous 1.14.5, en alternant les trois versions sur le même poste, le Plot affiché avec les autres onglets montés ; relever chaque durée et chaque échec sans changer le seuil.
