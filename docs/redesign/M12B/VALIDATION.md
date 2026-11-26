# M12B — Validation

Environnement : conteneur Linux, Obsidian 1.14.5 (runtime de test épinglé par
`scripts/test-runtime.mjs`) sous Electron, écran virtuel `xvfb`, Playwright via CDP.
**Non validé** : Windows, macOS, mobile, thèmes communautaires autres que les thèmes
par défaut. La validation automatisée ne remplace pas la recette humaine de Daniel.

## 1. Contrôles statiques et tests unitaires

| Contrôle | Baseline (ff23a7a) | M12B |
|---|---|---|
| `npm run typecheck` | OK | OK |
| `npm run lint` | OK | OK |
| `npm run build` (production) | OK | OK |
| `npm test` | 458 tests, 20 fichiers | **469 tests, 21 fichiers**, tous verts |

Les 11 nouveaux tests (`tests/redesign-presentation.test.ts`) couvrent le
regroupement par date de l'Inbox, les tons et icônes de type, les couleurs
distinctes des fils et le calcul du métier du Plot. Aucun test existant n'a été
modifié ni affaibli.

## 2. Recette native Obsidian (smokes)

Mêmes scripts et mêmes variables d'environnement que pour la baseline.

| Script | Baseline | M12B (exécution finale) | Commentaire |
|---|---|---|---|
| obsidian, m1, m2, m3 | ✅ | ✅ | |
| m4 | ✅ | ✅ | échouait lors du 1er passage (texte « Workspace · … » retiré) ; texte rétabli, puis vert |
| m5 | ✅ | ✅ | |
| m6 | ❌ (ligne 476, flottant `4.999…` ≠ 5) ; 1 relance verte | ❌ ligne 476, même cause ; 1 relance verte sur 4 | instable des deux côtés, même cause. Voir §2.1 |
| m6-5 | ❌ (ligne 319, filtre « 7 derniers jours » dépendant de la date) | ❌ même ligne, même cause | préexistant |
| m6-6 | ✅ | ✅ | |
| m7, m8, m9 | ✅ | ✅ | |
| m10 | ✅ (7,9 s pour une étape limitée à 8 s) | ❌ ligne 703, délai de 8 s dépassé | **régression de performance**, voir §3 |
| package | ✅ | ✅ | |
| m11-fresh | ✅ | ❌ | exécute m10 : même cause que m10 (une exécution a aussi montré un détachement d'élément ligne 495, non reproduit ensuite) |
| m11-upgrade | ❌ (fixture `THOUGHTCRAFT_V8_FIXTURE` absente) | ❌ même cause | préexistant, non lié |

### Adaptations de scripts (documentées, non affaiblissantes)

Trois scripts suivent un libellé renommé ; l'action testée et les assertions
restent identiques :

- `smoke-m6.mjs` l. 203 et 417, `smoke-m6-5.mjs` l. 221, `smoke-m6-6.mjs` l. 569 :
  bouton « Brainstorm around » → « Explore around » ;
- `smoke-m6-5.mjs` l. 223, `smoke-m6-6.mjs` l. 571 : région « Focus mode » →
  « Explore around ».

### 2.1 m6 et la géométrie des cartes

Un premier passage du redesign échouait plus loin dans m6 (ligne 544) : un lien
traversait le titre d'un groupe à l'endroit cliqué. Cause : les cartes Brainstorm
étaient 3 px plus hautes (liseré plus épais, tuile de type), ce qui déplaçait les
poignées et donc le tracé des liens. La géométrie a été rendue **identique au pixel
près** à la baseline (cartes 220×111 et 220×133, poignées à 46,1 et 55,8 px
mesurées dans les deux versions). m6 échoue désormais au même endroit que la
baseline (précision flottante, ligne 476).

## 3. Performance (régression mesurée, non corrigée entièrement)

Étape m10 « création synthétique de 497 scènes et 98 fils » avec Story/Plot ouvert,
Inbox et Brainstorm ouverts en onglets. Mesures avec une copie du script dont seul
le délai d'attente est allongé (copie hors dépôt, script original intact) :

| Version | Mesures |
|---|---|
| Baseline | 7 867 ms, 7 866 ms |
| Redesign, premier état | 9 833 ms, 10 150 ms |
| Redesign final | 8 617 ms, 9 230 ms (puis 9 100–9 474 ms sur d'autres passages) |

Avec ce délai allongé, **tout le reste de m10 passe** sur le redesign, et les
mesures interactives de référence restent au niveau de la baseline (même script,
même machine, même méthode) :

| Mesure m10 (ms) | Baseline (2 passages) | Redesign final (2 passages) |
|---|---|---|
| syntheticFileCreationMs | 7 867 · 7 866 | 9 230 · 8 617 |
| titleSearchAndPaintMs | 60 · 78 | 61 · 60 |
| threadFilterAndProgressionPaintMs | 58 · 45 | 42 · 41 |
| filterResetPaintMs | 85 · 83 | 82 · 81 |
| restartAndStoryVisibleMs | 2 286 · 1 998 | 2 039 · 1 918 |

Analyse (trace Chromium + profil CPU sur 80 créations) :

- les poignées du Plot avec `opacity` créaient une couche de peinture par ligne
  (2 242 peintures au lieu de 231) : corrigé (couleur au lieu d'opacité) ;
- icônes SVG par ligne du Plot : retirées (poignée dessinée en CSS) ;
- `Icon` et `TypeTile` mémoïsés ; libellés de mois de l'Inbox mis en cache ;
- reste ≈ 10–15 % : rendu React plus riche des vues masquées (Inbox, Brainstorm)
  qui se re-rendent à chaque changement d'index, comportement de la baseline.
  Le corriger relève de l'orchestration UI ou de P2, hors périmètre M12B.

Le délai du test n'a pas été modifié. Décision à prendre en M12C (HANDOFF.md).

## 4. Garanties de données

- **La navigation n'écrit rien.** `scripts/redesign-screenshots.mjs` hache les
  19 notes et `data.json` d'un coffre de test jetable après indexation, visite
  Inbox, Brainstorm, Story (Overview, Plot avec deux fils sélectionnés,
  Characters) et une Card en clair et en sombre à deux tailles, puis recompare :
  **20 fichiers inchangés**, aucune erreur de page (`screenshots/after/browse-no-write.json`).
  Même résultat avec la build baseline.
- **P0 non aggravé, non masqué.** `node docs/audits/M12A/benchmarks/scan.mjs --recovery`
  donne la même sortie qu'en M12A :
  `Read recovered; original Markdown available; saved board lost its (123,456) node.`
  Les fichiers impliqués (`workspace-board-store.ts`, `main.ts:90`) ne sont pas modifiés.
- **P1** : la même repro signale toujours que deux chemins partageant un UUID se
  résolvent vers le dernier enregistré. Inchangé.
- Aucun coffre utilisateur réel n'a été utilisé : uniquement des coffres jetables
  sous `.artifacts/` (ignoré par Git).

## 5. Revue visuelle

`screenshots/before` et `screenshots/after` : mêmes données fictives (« The Last
Train », « Garden notebook »), mêmes vues, 1440×1000 et 760×900, clair et sombre,
explorateur ouvert, accent par défaut. Points vérifiés à l'œil sur les captures :
barre commune, groupes de l'Inbox, cartes Brainstorm teintées, Card, Overview,
cartes de collection, métier du Plot (deux fils de couleurs différentes, nœuds sur
les scènes liées, traits uniquement entre elles), panneau étroit.
