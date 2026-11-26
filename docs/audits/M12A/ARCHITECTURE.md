# Architecture observée

```mermaid
flowchart TD
  H["Obsidian"] --> M["main.ts"]
  M --> V["Vues et modales"]
  M --> R["Repository Obsidian"]
  M --> S["Registres et boards"]
  V --> A["Cas d’usage et projections"]
  V --> I["EntityIndex"]
  A --> D["Domaine"]
  R --> D
  R --> I
  R --> N["Notes Markdown"]
  S --> C["Configuration via saveData"]
  V --> F["React DOM et React Flow"]
```

La racine compose les dépendances et fournit des callbacks. Le domaine définit identités, valeurs, relations, workspaces, géométrie et placement narratif. Les imports de src/domain et src/application ne référencent directement ni Obsidian, ni React, ni XYFlow. Plusieurs services application utilisent le *type* concret EntityIndex ou un Pick de ses lectures. C’est une dépendance de compilation vers infrastructure. Les mutations passent par des contrats de writer plus étroits.

Le repository adapte vault, fileManager, parseYaml, TFile et TFolder. Les mappers valident, normalisent ou signalent les entrées invalides. L’index est une projection mémoire jetable. Le contexte du workspace résout séparément les types et relations disponibles. Les registres possèdent la logique de configuration et le callback de persistance. Les vues ItemView/Modal gèrent montage et destruction, React DOM rend les contrôles, React Flow assure le canvas. Focus utilise aussi MarkdownRenderer et les événements de fichier.

## Événements et écritures

| Déclencheur | Chemin observé | Effet à protéger |
|---|---|---|
| Layout prêt | main.ts:339 → repository.rebuild → syncFile → upsert/removePath → markReady | Lecture des .md, projection progressive, nettoyage des boards |
| Création ou modification externe | vault.on → syncFile ; révision par chemin et contrôle du fichier courant | Écarte un résultat de lecture devenu obsolète. Une modification du corps peut produire de nouveaux tableaux et une notification même si les métadonnées sont égales. |
| Déplacement/suppression | renamePath ou removePath, prise en compte des descendants ; recherche des fichiers à relire après renommage | Identité par UUID, titre provenant du chemin |
| Mutation métier | file d’attente par entité → processFrontMatter → relecture exigée ; événement vault possible en parallèle | Les erreurs d’écriture et les lectures incertaines remontent. Deux notifications ou deux peintures à chaque mutation ne sont pas établies. |
| Modification d’un board | WorkspaceBoardStore.enqueue → persistance → publication aux listeners | Positions et groupes indépendants des relations et de l’ordre narratif |
| Mise à jour configuration | main.ts:430 recharge, fusionne, vérifie la version puis saveData | Sérialisation dans cette instance, aucune transaction distribuée entre appareils |
| Invalidation UI | FocusView:188, Brainstorm/use-board-subscriptions.ts:8, Inbox/inbox.tsx:49, Story/story-view.tsx | L’état visible peut être recalculé sans changement local. Plot projette scènes et threads au rendu. |

## Frontières à surveiller

Story est surtout concentré dans application/story*, plot*, ui/story et ui/plot. Il traverse déjà domain/entity.ts:19 (placement facultatif), workspace.ts:2 (expérience autorisée), le mapper Markdown, le repository et les callbacks de navigation dans main.ts. Le mode libre reste possible sans activation de Story. Un second environnement est le bon moment pour vérifier l’extensibilité réelle de ces points.

La logique métier de progression et de validation est généralement testable hors UI. Focus lit directement le corps de la note pour le rendu natif. Les gestionnaires de types et de workspace mêlent formulaires, appel de services et retour d’erreur. Les séparer seulement lorsqu’un changement concret le justifie. Les sections les plus sensibles sont l’initialisation de main, les files d’écriture du repository, la récupération après suppression partielle et le montage/démontage des vues. Le cast de schéma et les données unknown sont des frontières de validation à préserver. Le catch de YAML dans syncFile transforme un parse invalide en absence d’entité, important pour le P0. Aucun inventaire statique ne prouve l’absence totale de code mort ou de commentaires périmés. Le getter getInbox reste dans les tests/scénarios mais ne dessert plus la liste de production qui passe par queryInbox.

Un parcours statique des imports locaux des 105 fichiers TypeScript détecte deux couples cycliques en comptant les imports de types : board/board-group et main/settings-tab. Le retour de board vers BoardGroup et celui de settings-tab vers ThoughtCraftPlugin sont type-only. Ces deux couples ne démontrent pas une boucle d’initialisation JavaScript. [Inventaire des imports](evidence/imports.txt).
