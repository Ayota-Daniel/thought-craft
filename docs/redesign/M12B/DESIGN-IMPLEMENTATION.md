# M12B — Mise en œuvre du design

## Principes appliqués

- **Thème Obsidian d'abord.** Tous les jetons dérivent des variables du thème
  (`--background-*`, `--text-*`, `--interactive-accent`, `--color-*-rgb`). Les
  thèmes clair, sombre et communautaires restent pris en charge.
- **Accent violet = accent du coffre.** Le violet de la maquette est l'accent par
  défaut d'Obsidian ; Thoughtcraft ne l'impose pas. Un coffre avec un autre accent
  garde le sien.
- **Sélecteurs limités à Thoughtcraft.** Les jetons sont déclarés sur les surfaces
  du plugin (`.tc-inbox-container`, `.tc-brainstorm-container`, `.tc-focus`,
  `.tc-settings`, `.tc-floating-popover`, et les modales qui portent une classe
  `tc-*` ou `thought-craft-capture`). Aucune règle ne vise l'interface d'Obsidian.
- **La couleur n'est jamais le seul repère.** Chaque tuile de type est accompagnée
  d'une icône et d'un libellé ; chaque pastille de fil d'un titre ; les nœuds du
  métier ont un titre au survol et l'appartenance est annoncée en texte masqué.
- **Mouvement réduit.** Transitions et l'apparition de la barre de sélection ne
  s'appliquent qu'avec `prefers-reduced-motion: no-preference`.
- **Pas de police externe.** Inter n'est pas chargée ; la police d'interface de
  l'utilisateur reste utilisée.
- **Pas de nouvelle bibliothèque.** Icônes via `setIcon` d'Obsidian (Lucide).

## Fichiers ajoutés

| Fichier | Rôle |
|---|---|
| `src/ui/shared/design-tokens.css` | jetons (surfaces, bordures, rayons, espacements, ombres) et tons de type/fil |
| `src/ui/shared/icon.tsx` | icône Obsidian en composant React, toujours `aria-hidden` |
| `src/ui/shared/type-presentation.ts` | ton et icône par type ; ton déterministe par identifiant (hash) |
| `src/ui/shared/type-tile.tsx` | tuile teintée portant l'icône du type |
| `src/ui/shared/view-bar.tsx` | barre commune Workspace · vues · Guide · Capture |
| `src/ui/inbox/inbox-groups.ts` | regroupement par date d'une page déjà triée |
| `src/ui/story/story-card.tsx` | carte de collection Story |
| `src/ui/plot/plot-loom.ts` | calcul pur des cellules du métier |
| `tests/redesign-presentation.test.ts` | 9 tests pour les trois modules purs ci-dessus |
| `scripts/redesign-screenshots.mjs` | captures clair/sombre et preuve « la navigation n'écrit rien » |

## Couche CSS

`src/styles.css` importe les jetons en tête puis ajoute, à la fin, une « M12B design
layer » organisée par zone : primitives, barre de vue, pastille de Workspace,
coquille de page, Inbox, Story, Card, Plot, Brainstorm, dialogues, réglages,
panneaux étroits, mouvement. Les règles mortes (anciens `.tc-board-header`,
`.tc-view-switcher`, `.tc-row-workspace`, `.tc-inbox-header-actions`) ont été
supprimées.

## Tons

| Type intégré | Ton | Icône |
|---|---|---|
| Idea | jaune | lightbulb |
| Character | rose | user-round |
| Scene | bleu | clapperboard |
| Location | vert | map-pin |
| Plot Thread | orange | waypoints |
| Story Section | violet | rows-3 |
| Project | cyan | folder |
| Type personnalisé | dérivé de l'identifiant | file-text (Brainstorm garde l'icône du registre) |

En clair, l'encre des icônes est assombrie (`color-mix` avec du noir) pour garder du
contraste sur la teinte pâle ; en sombre, elle est éclaircie.

## Responsive

Les vues utilisent des requêtes de conteneur, pas la largeur de la fenêtre, parce
qu'un panneau Obsidian peut être étroit dans une grande fenêtre :

- ≤ 720 px : les onglets de vue passent sur une ligne pleine largeur, marges réduites ;
- ≤ 480 px : Workspace et actions s'empilent, la date des lignes Inbox est masquée
  (elle reste dans la carte), les cartes Story passent sur une colonne.

Les titres longs se coupent (`overflow-wrap: anywhere`) comme avant.

## Ce qui n'a pas changé visuellement par choix

- La taille des cartes Brainstorm (220 px) : la géométrie participe aux groupes et
  au centrage, donc elle est conservée.
- Le gestionnaire de types et le gestionnaire de Workspaces : seuls les jetons,
  rayons et pieds de formulaire sont harmonisés ; leur mise en page est inchangée.
