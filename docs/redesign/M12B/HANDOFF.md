# M12B — Passation à Codex pour M12C

## Références Git

| | Référence |
|---|---|
| Baseline publiée | `16a577d` (M11 : Story V1 Release Candidate) |
| Dix modifications locales préexistantes | `7f72c71` (patch appliqué une seule fois, vérifié octet par octet) |
| Rapports M12A tels que trouvés | `ff23a7a` — **référence initiale de comparaison** |
| Fin de M12B | dernier commit de `claude/project-thread-qumilg` (voir `git log ff23a7a..`) |

Branche non fusionnée, aucune release. Revenir à la baseline sans rien perdre :
`git switch -c retour-baseline ff23a7a`.

## État des dix modifications préexistantes

Préservées. Elles sont dans `7f72c71` ; `git diff 7f72c71 ff23a7a` ne contient que
les rapports M12A. Cinq de leurs fichiers ont été retouchés par M12B
(`src/styles.css`, `styles.css`, `plot-board.tsx`, `story-app.tsx`,
`story-overview.tsx`), donc le patch inverse ne s'applique plus textuellement.
Vérification du contenu, une à une :

| Modification préexistante | Dans M12B |
|---|---|
| Guide Story contextuel (Plot → guide Plot, fils → guide des fils, sinon Story), un seul bouton | conservé : `openGuide` passé à la barre commune, même titre |
| Bouton « Plot guide » retiré du Plot | toujours absent |
| Boutons « Open Plot » / « Open Brainstorm » retirés de l'Overview | toujours absents |
| Marges `.tc-story-continue > h2`, `.tc-story-material ul` | règles présentes ; la couche M12B restyle ces blocs |
| `gap: var(--size-4-3)` de l'en-tête de collection | présent |
| Padding de `.tc-story-navigation` (4px 4px 10px) | règle présente, recouverte visuellement par la couche M12B (0 0 8px) |
| README, docs M11, smokes m7/m8 | non touchés par M12B |

## Fichiers modifiés

Liste complète et classement : PROTECTED-ZONES-CHECK.md §3. Zones protégées :
aucun changement, sauf trois lignes de `src/main.ts` (justifiées §2).

## Décisions de design

DESIGN-IMPLEMENTATION.md. Les plus structurantes :

- jetons dérivés du thème Obsidian, accent du coffre (violet par défaut) ;
- une barre de vue commune ; Capture disponible dans toutes les vues ;
- tons de type fixes pour les types intégrés, dérivés de l'ID pour les autres ;
  couleurs de fils distinctes quand elles sont affichées ensemble, jamais stockées ;
- métier du Plot limité aux fils sélectionnés (6 colonnes max) ;
- géométrie des cartes Brainstorm identique au pixel près à la baseline.

## Fonctionnalités préservées

Toutes les actions existantes restent accessibles avec les mêmes noms accessibles,
sauf deux libellés renommés (« Explore around », région « Explore around »).
Capture, lots de l'Inbox, filtres, pagination, Brainstorm (groupes, relations,
zoom, contexte), Card (propriétés, relations, Create from), Story (collections,
Plot, fils, glisser-déposer, menus clavier), gestionnaires de types et de
Workspaces, guide, réglages. Les Workspaces non narratifs fonctionnent sans Story
(capture `Garden notebook` dans les données de capture ; smoke m10 « Journey A/D »).

## Fonctionnalités reportées

DEFERRED-FEATURES.md (22 entrées).

## Tests exécutés et résultats

VALIDATION.md. Résumé : typecheck, lint, build OK ; 469/469 tests unitaires ;
smokes natifs 12/16 verts. Échecs : m6 et m6-5 (préexistants, mêmes lignes qu'à la
baseline), m11-upgrade (fixture absente, préexistant), **m10 et m11-fresh (délai de
8 s dépassé sur la création en masse : régression de performance du redesign)**.

## Défauts connus

| Défaut | Statut |
|---|---|
| P0 perte de disposition Brainstorm | intact, **bloquant avant bêta** ; repro inchangée |
| P1 UUID dupliqués | intact |
| P2 performance d'index | intact |
| m6 l. 476 (précision flottante) | préexistant, instable |
| m6-5 l. 319 (filtre dépendant de la date) | préexistant |

## Régressions introduites par M12B

1. **Création en masse plus lente** (~+10 à +17 % sur 595 créations avec trois
   vues ouvertes). Interactions mesurées inchangées. Le reste vient du rendu React
   des vues masquées, qui se re-rendent à chaque changement d'index.
2. Aucune autre régression connue. Une instabilité ponctuelle (élément détaché,
   m10 l. 495) est apparue une fois dans m11-fresh et n'a pas été reproduite.

## Captures

`screenshots/before` et `screenshots/after` : 7 vues × 2 tailles × 2 thèmes,
produites par `scripts/redesign-screenshots.mjs` dans un coffre jetable.

## Scénarios à reproduire

```
# variables : OBSIDIAN_ELECTRON, OBSIDIAN_APP, THOUGHTCRAFT_TEST_RUNTIME_ASAR
npm run check
xvfb-run -a -s "-screen 0 1600x1100x24" node scripts/smoke-m10.mjs        # régression de durée
xvfb-run -a -s "-screen 0 1600x1100x24" node scripts/redesign-screenshots.mjs out/
node docs/audits/M12A/benchmarks/scan.mjs --recovery                       # P0
```

Pour mesurer la durée de création sans échouer, copier `smoke-m10.mjs` hors du
dépôt en ajoutant `{ timeout: 120000 }` à l'attente de `action()` ; ne pas modifier
le script original.

## Zones sensibles à auditer

1. `src/main.ts` (3 lignes) ;
2. `src/ui/brainstorm/entity-node.tsx` et la règle CSS `.tc-entity-node` : la
   géométrie doit rester 220×111 / 220×133 ;
3. `src/ui/plot/plot-board.tsx` : calculs du métier et des couleurs à chaque rendu ;
4. `src/ui/inbox/inbox.tsx` : groupes par date sur la page déjà triée et paginée ;
5. sélecteurs `.modal:is([class^='tc-'], [class*=' tc-'])` des jetons : vérifier
   qu'ils ne touchent aucune modale d'un autre plugin ;
6. les trois scripts de smoke adaptés (libellés uniquement).

## Décisions laissées à Daniel

- Budget de performance pour l'étape de création en masse de m10 (et correctif
  associé : vues masquées, mémoïsation, ou P2).
- « Loose scenes » à la place de « Unplaced ».
- Raccourci « À trier » comme simple préréglage de filtres existants.
- Nom « Thoughtcraft » dans le manifeste au moment de la release.
