# Baseline de performance

Omarchy, Linux 7.2.15-1 sur AMD Ryzen 5 5600G, environ 15 Gio de RAM, Node 26.13.0. Un seul processus de mesure, aucun seuil d’acceptation fixé. Trois périmètres distincts : scan du repository avec un adaptateur de fichiers, projections du moteur en mémoire, anciennes mesures natives du candidat.

## Reconstruction et recherches

Depuis la racine : `node docs/audits/M12A/benchmarks/scan.mjs`. Fichiers Markdown temporaires dans /tmp (tmpfs), corps de texte en paragraphes, UUID déterministes, une relation vers le voisin formant un anneau. Répartition régulière ; les entités sont toutes des idées Inbox, ce qui exerce le tri. Adapter JavaScript avec extraction du frontmatter limitée au format généré et js-yaml. Le repository, le mapper et EntityIndex sont ceux de production. La liste des chemins est déjà disponible, comme lors de getMarkdownFiles(). Un seul abonné compteur, aucune UI, aucun nettoyage de board dans ce chrono. Un index neuf à chaque répétition ; fichiers récemment écrits et pages mémoire chaudes. Aucun démarrage système ou disque froid.

| Notes | Part entités | Lectures | Notifications | Rebuild médian (ms) | Min–max (ms) | Entrantes (ms/appel) | Recherche Inbox (ms) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 100 % | 100 | 101 | 10.8 | 10.1–23.8 | 0.0070 | 0.100 |
| 1000 | 100 % | 1000 | 1001 | 743.4 | 734.7–760.4 | 0.0327 | 0.872 |
| 1000 | 20 % | 1000 | 201 | 38.8 | 37.1–45.5 | 0.0045 | 0.179 |
| 5000 | 20 % | 5000 | 1001 | 780.3 | 777.3–811.5 | 0.0285 | 1.008 |
| 10000 | 10 % | 10000 | 1001 | 824.1 | 806.2–842.7 | 0.0309 | 0.789 |
| 25000 | 10 % | 25000 | 2501 | 5443.8 | 5308.2–6007.8 | 0.0794 | 3.668 |

Cinq répétitions par combinaison. Chaque mesure entrante moyenne 100 appels ; recherche de « Note 1 » via queryInbox avec tri. Pas de p95 sur cinq reconstructions. Les deux densités à 1 000 notes isolent partiellement le coût des entités. Les grands ensembles à 10–20 % simulent un coffre mixte. Le scan à 25 000 notes et 100 % n’a pas été exécuté ; les temps ne doivent pas être extrapolés linéairement. [Échantillons bruts](benchmarks/scan.jsonl).

## Création, modification et manipulation

Commande complémentaire : `node docs/audits/M12A/benchmarks/scan.mjs --commands`. Le repository crée 30 notes et ajoute une propriété via un fileManager de test qui réécrit le YAML. Le board grandit de 1 à 30 cartes ; sa persistance écrit du JSON sur tmpfs. On attend la relecture de création avant modification. Le test ne simule pas les événements doublés par Obsidian. Les valeurs sont descriptives de cette séquence croissante. [Mesures brutes](benchmarks/commands.json).

| Opération | Médiane (ms) | p95 rang supérieur (ms) |
|---|---:|---:|
| Création et réconciliation | 0.294 | 5.019 |
| Ajout propriété et relecture | 0.288 | 0.545 |
| Déplacement de carte sauvegardé | 0.054 | 0.150 |
| Projection du board | 0.011 | 0.037 |

## Story et rendu

`npm run measure:story` utilise 10 échauffements et 50 mesures pour chaque projection sur 20/5, 100/40 et 500/100 scènes/fils. À 500/100, cinq sections et trois appartenances par scène, le chargement de l’index en mémoire donne 1,789 ms médian (p95 3,108), la projection du Plot 0,199 ms (0,496), les requêtes d’un rendu Plot 5,579 ms (6,476), la projection des fils 3,211 ms (3,654). Ces scènes ne reproduisent pas le coût du tri de milliers d’idées Inbox. [Sortie complète](evidence/measure-story.txt).

À titre de référence native antérieure, le rapport M11 fresh de la même distribution sous Obsidian 1.14.5 rapporte 1 504 ms entre relance et Story visible, 60 ms recherche et peinture, 56 ms filtrage/progression, 81 ms réinitialisation. Une mesure par action. Ni le démarrage isolé de onload ni l’ouverture actuelle de Focus, Inbox, Brainstorm, Story ou Plot ne disposent d’une distribution de latences dans un vrai renderer M12A. Aucun profil mémoire fiable ni FPS actuel ; la taille du processus Electron inclurait le coffre, les autres vues et le runtime. En M12C reprendre les mêmes points de début/fin, profiler aussi la taille du heap après stabilisation, distinguer réouverture chaude et premier démarrage du profil.

## Optimisations à départager

Soient E entités, R relations, I idées Inbox et k résultats entrants. Accès par UUID moyen O(1) ; par chemin O(E) avec allocation ; lecture entrante O(E+R) plus sorties ; chaque emit filtre E et trie I en O(I log I) dans le pire cas. Le rebuild cumule ces coûts à chaque insertion. removePath parcourt aussi E pour une note ordinaire. La Map chemin → UUID coûte O(E) en références et ramène un accès exact à O(1) moyen ; un préfixe de dossier reste à parcourir. Garder cohérentes les deux directions lors d’un changement d’ID ou de chemin, supprimer les anciennes entrées, tester remplacement, collisions, rename dossier, recréation et événements hors ordre. Bloquer le cas UUID ambigu avant d’optimiser.

Un index inverse coûte O(R) en références plus les buckets, rend la recherche O(k), demande de retirer les anciennes arêtes à chaque upsert et de conserver celles vers une cible momentanément absente. Comparer sorties au scan sur opérations aléatoires et reconstruction totale, y compris modification d’une cible, suppression d’une source et multi-relations. Les faibles latences unitaires sur cet anneau plaident pour traiter d’abord les invalidations et tris. Regrouper les upserts au chargement et différer la notification de fin jusqu’à un snapshot cohérent ; vérifier le nombre d’écritures de nettoyage et la lisibilité des erreurs.

Un metadataCache prêt pourrait sélectionner les notes candidates sans lire les corps. Comparer cache et lecture réelle sur le même coffre après modification manuelle, renommage, synchronisation et au premier layout. Si absent ou en retard, attendre un événement de résolution ou relire avec contrôle de révision. Une information inconnue ne doit pas déclencher la suppression d’une position. Pour une écriture, garder la validation du document courant dans processFrontMatter et la vérification explicite de la cible.
