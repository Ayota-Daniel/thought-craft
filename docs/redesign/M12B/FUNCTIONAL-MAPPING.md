# M12B — Correspondance maquette V2 → plugin réel

Chaque ligne relie un élément visible de la V2 à ce que fait réellement le plugin.
Catégories : **A** présentation, **B** ergonomie sur une capacité existante,
**C** nouvelle fonctionnalité (non implémentée, voir DEFERRED-FEATURES.md).

## Navigation commune

| Élément V2 | Cat. | Implémentation | Capacité réelle utilisée |
|---|---|---|---|
| Barre unique Workspace · vues · Capture | A | `ui/shared/view-bar.tsx` dans Inbox, Brainstorm et Story | `WorkspaceSwitcher`, `WorkspaceTabs`, commande de capture existante |
| Pastille de Workspace | A | `workspace-switcher.tsx` : le `<select>` natif reste le contrôle | `switchWorkspace` inchangé |
| Onglet Story seulement si activé | A | `navigation.story` absent si Story n'est pas activé | `enabledExperiences` |
| Bouton « Capture idea » partout | B | ajouté à Brainstorm et Story (`capture` dans les commandes) | `openCapture()` existant ; désactivé si Idea n'est pas activé |
| Bouton Guide | A | un seul bouton par vue, dans la barre | `ThoughtcraftGuide` existant (Brainstorm : sujet « Brainstorm ») |

## Inbox

| Élément V2 | Cat. | Implémentation | Capacité réelle |
|---|---|---|---|
| Groupes Today / Yesterday / 7 jours / mois | A | `inbox-groups.ts`, uniquement pour les tris par date ; l'ordre et la pagination ne changent pas | dates `bs_created` / `bs_updated` |
| Ligne avec tuile de type, badges | A | `inbox-row.tsx` | type, relations sortantes stockées, présence sur le board |
| Accueil (slogan + 3 étapes) | A/B | `InboxWelcome` : Capturer, Ouvrir Brainstorm, Configurer le Workspace | actions existantes, rien n'est écrit |
| Barre de sélection flottante | A | même région « Selected entity actions », collée en bas | actions de lot existantes |
| « À trier » | C | non implémenté | — |

## Capture

| Élément V2 | Cat. | Implémentation | Capacité réelle |
|---|---|---|---|
| Contexte Workspace en pastille, raccourcis `kbd` | A | `quick-capture-modal.ts` (code reformaté, comportement identique) | capture d'Idée dans le Workspace actif |
| Puces de type, `@`, Undo | C | non implémenté | — |

## Card (vue Focus)

| Élément V2 | Cat. | Implémentation | Capacité réelle |
|---|---|---|---|
| Identité : tuile + type + Workspace | A | `focus-view.tsx` | type, libellé de Workspace (texte « Workspace · … » conservé) |
| « Explore around » | A | renommage de « Brainstorm around » (libellé seulement) | même commande de contexte Brainstorm |
| Section « This card only » | A | renommage de « Local properties » ; libellé accessible « + Add property » conservé | propriétés locales existantes |
| Relations avec tuiles, compteurs | A | `relationships.tsx` | relations sortantes stockées, entrantes dérivées |
| « Appears in » | — | équivalent existant : « Incoming », dérivé des relations explicites | aucun scan du coffre |

## Brainstorm

| Élément V2 | Cat. | Implémentation | Capacité réelle |
|---|---|---|---|
| Cartes teintées par type | A | `entity-node.tsx` : liseré et tuile de type ; taille de carte inchangée (220 px) | aucun impact sur les positions |
| Actions de sélection mises en évidence | A | groupe encadré dans la barre d'outils | actions existantes |
| Libellés « Open card », « Explore around » | A | `brainstorm-toolbar.tsx`, `brainstorm-context.tsx` | mêmes handlers |
| Barre flottante sur le canevas | C (UX) | reportée (occlusion) | — |

## Story

| Élément V2 | Cat. | Implémentation | Capacité réelle |
|---|---|---|---|
| Overview : « Continue writing » mis en avant | A | `story-overview.tsx` | dernière scène modifiée (déjà calculée) |
| Tuiles de matériel avec compteurs | A | tuiles de type + compteurs réels | `storyCounts` |
| Navigation avec icônes | A | `story-navigation.tsx` ; noms accessibles inchangés | — |
| Collections en cartes | A | `story-card.tsx` | titre, type, date, relations, présence sur le board |
| Objectifs, progression, alertes | C | non implémenté | — |

## Plot

| Élément V2 | Cat. | Implémentation | Capacité réelle |
|---|---|---|---|
| Poignée, tuile de scène, pastilles de fil | A | `plot-scene-card.tsx`, `plot-section.tsx` | glisser-déposer existant |
| Métier (loom) | A/B | `plot-loom.ts` : colonnes des fils **sélectionnés** (6 max, « +N » sinon), nœud = association réelle, trait = entre deux associations, aucune erreur pour un écart | `projectPlotThreads` (relations `related-to`) |
| Couleur de fil | A | dérivée de l'identifiant (`toneForIdentifier`), jamais stockée | — |
| Légende des colonnes | A | `plot-board.tsx` | sélection de fils existante |
| « Loose scenes » | — | reporté, « Unplaced » conservé | — |

## Réglages, guide, dialogues

| Élément V2 | Cat. | Implémentation | Capacité réelle |
|---|---|---|---|
| En-tête avec nom et slogan | A | `settings-tab.ts` | — |
| Groupes Capture / Organisation | A | titres de section Obsidian | réglages existants uniquement |
| Bouton « Open guide » | B | ouvre `ThoughtcraftGuide` | guide existant |
| Vocabulaire du guide | A | « Explore around », « This card only », « Card » | — |
| Dialogues harmonisés | A | rayon, jetons et pied de formulaire communs | comportements, messages d'échec partiels et confirmations inchangés |
