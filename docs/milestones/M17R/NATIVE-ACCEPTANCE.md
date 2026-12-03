# M17R — Recette native

## Build testé

| Élément | Valeur |
|---|---|
| Commit du code produit | `f15e0398ac34208d18a0fdf629b69653418ab04b` |
| `Thoughtcraft-M17R-test.zip` (édition standard) | `8624b9e984705a1f08259fced5a9cbe5d54cf4b9e4d72b24f00bc6610fa71aa6` |
| `Thoughtcraft-M17R-pilot.zip` | `997c3d6152b2c3262ece7a52b1f05e9fcafd381a67beaf8f6ffb6d41a3c1bfb1` |
| `main.js` standard | `e9fc00f6…6277`, identique dans le ZIP et dans le build des suites historiques |
| Obsidian | 1.15.1, et 1.14.5 pour M11 Fresh. Version lue dans le nom de l'ASAR conservé, sans démarrer Obsidian. |
| Hôte | Omarchy Linux, Hyprland/Wayland, Electron 43, Node 26.13.0 |

Toutes les preuves ci-dessous portent sur ce build. Les mesures exploratoires de mise au point (`.artifacts/M17R-dev`, mêmes empreintes) n'entrent pas dans les résultats.

## Sécurité des lancements

- **Garde-fou.** Chaque lancement passe par `assertIsolatedLaunch` : profil privé sous `../evidence/<run>/`, coffre de fixture marqué sous `.artifacts/m15-fixtures/`, aucun chemin Syncthing (seul `~/Documents/sync` est partagé), `--user-data-dir` présent, aucun `--no-sandbox`.
- **Suites historiques.** Elles passent par le lanceur M16R, qui impose un profil sous `.artifacts/*/profile`. Le runtime 1.14.5 a été fourni explicitement, pour éviter le balayage du dossier personnel.
- **Processus.** Seuls les processus enfants des runners ont été arrêtés.
- **Coffres personnels.** Aucun n'a été ouvert. `obsidian.json` du profil personnel n'a pas été lu dans M17R.

## Résultats

Chaque phase a été lancée sur des fixtures neuves. Rapports : [raw/native/](raw/native/) et [raw/historical/](raw/historical/).

| Phase | Couverture | Résultat |
|---|---|---|
| `templates` × 5 | Dans chacun des 4 modes : annulation sans écriture, *Advanced options* replié, les 5 templates officiels, réutilisation, **Open Workspace** (sélection, fenêtre fermée, Collections, Inbox et Brainstorm synchronisés), création par Entrée, recherche, ouverture d'une carte, aperçu périmé refusé, variante « Hypothesis — Scientific Research », confirmation partagée (focus sur Cancel, Entrée annule, puis application), sixième template importé par fichier et installé, retrait du catalogue (fichier dans `.trash/` du coffre, Workspace conservé), une seule note ajoutée et les 8 notes existantes identiques à l'octet près | **20 / 20** |
| `modal-focus` | P2-2 : modale non attachée, puis la commande suivante ouvre le gestionnaire | **réussi** |
| `portability` | Export depuis un coffre et import dans un second coffre (voir plus bas) | **2 / 2** |
| `priority` | Location, premier Workspace, création d'un Workspace vide, redémarrage | **2 / 2** |
| `matrix` | Story dans les 4 modes, avec **P0** (échec de lecture injecté : disposition Brainstorm conservée) et **P1** (UUID dupliqué : opération refusée, copie intacte), plus la migration portable | **5 / 5** |
| `yaml-guard` | Annotations YAML V1 conservées octet pour octet | **réussi** |
| `interop` | Valeurs natives V2, propriétés étrangères et liens | **réussi** |
| `volume` | 25 000 notes, et 12 gestes Brainstorm en historique mixte et portable mixte | **réussi**, un `CLOSE_WRITE` par geste, scène inchangée |
| Suites historiques | M6, M6-5, M6-6, M7, M8, M9, M10, M11 Fresh, M11 Upgrade | **9 / 9** |

Le délai jusqu'à l'état prêt va de 1,09 à 1,74 s selon les cas.

## Import et export réels entre deux coffres

**Coffre A** (historique V1) :

- installation de Game Design ;
- ajout d'une propriété `weight` à Item, d'une relation `crafted-from` et d'une propriété `mood` à Idea, le type natif ;
- création de la note « Private Sword Notes », placée sur Brainstorm en (4321, 8765) ;
- *Save as template* depuis l'interface. L'aperçu affiche « Your changes to Idea (names and properties) are not included » ;
- **Export JSON** téléchargé dans le dossier de preuves, via le réglage de téléchargement CDP de la fixture. Aucune boîte de dialogue ne s'est ouverte.

**Contenu du fichier** ([copie](raw/exported-template-portable-game.json)) :

- 3 087 octets ;
- Idea en `{ "id": "idea", "useBuiltin": true }` ;
- Item avec `weight` ;
- la relation `crafted-from` et les 5 collections.

Huit valeurs ont été recherchées et ne sont **pas** présentes : l'UUID de la note, son titre, les coordonnées, l'identifiant du Workspace, le chemin du coffre, `bs_` et `tc_id`.

**Coffre B** (historique mixte V1/V2) :

- le dossier de capture est changé en `Notes/Inbox`, donc le dossier d'Idea devient `Inbox` ;
- le fichier est importé par le champ de fichier, puis installé ;
- **Structure obtenue** : les types, les 4 relations (dont `crafted-from`) et les 5 collections sont présents, et Item a bien `weight` ;
- Idea reste dans `Inbox`, **sans** `mood` ;
- aucune note n'est modifiée.

**Limite.** Le téléchargement et l'import ont été automatisés sans passer par les vraies fenêtres de fichiers du système. Le comportement d'**Export JSON** dans un Obsidian ordinaire reste à observer par un humain (point 7 du [guide](MANUAL-ACCEPTANCE-GUIDE.md)).

## P2-2 : mesures

Mesures faites sur l'archive du correctif P1 (`834659d`), avant correction. Rapports : [raw/p2-2/](raw/p2-2/).

- 5 passages, 20 scénarios : 17 réussis et 3 échecs (passage 1 : portable V1 et portable mixte ; passage 5 : historique mixte).
- Les 3 échecs présentent la même signature : la commande retourne `true`, `templateManager` est défini, aucune `modal-container` n'apparaît, et le corps de la page n'a pas la classe `is-focused`.
- Les 17 réussites avaient `is-focused`.
- L'expérience contrôlée `run-uWyFsK` reproduit le blocage de façon déterministe.

Après correction, sur le build final : `modal-focus` est réussi, et toutes les ouvertures du gestionnaire ont abouti pendant les 20 scénarios `templates`, soit plus de dix ouvertures par scénario. Le scénario attend désormais le focus de la fenêtre et ne relance jamais en silence.

## Ce qui n'est pas couvert ici

- La recette humaine : ergonomie, thèmes, IME, vraies fenêtres de fichiers.
- Les plateformes autres que Linux et Obsidian 1.15.1.
