# Thoughtcraft — Rapport complet de recette M16R

**29 novembre 2026 · Verdict proposé pour revue.** La recette Story V1 est favorable sur Obsidian Desktop 1.15.1 sous Linux. Location, le premier Workspace et les protections d’intégrité ont des preuves natives. Le correctif YAML V1 conserve la note annotée octet pour octet. Le dernier scénario M10 passe en **4 915 ms pour 595 créations**, sous le budget de 8 000 ms. **Aucune commande supplémentaire n’est nécessaire avant d’examiner ce rapport.**

## 1. Révisions et environnement

- Révision d’entrée M16 `727e5fa9eeccf33dd43d9563e51ae44fa4327c45`. Révision produit corrigée et livrée `4ffbfa6e517da3fb5b53492cc3ed1a90f68621a9`, branche `test/m16r-native-acceptance`. Le bundle a été cloné et son historique vérifié. Les deux archives ont passé leur contrôle d’intégrité et de SHA-256.
- Omarchy 4.5.0, Linux x86-64, Hyprland/Wayland, Electron 43.8.3, Node 26.13.0. Les rapports natifs enregistrent Obsidian **1.15.1**. Le lanceur a utilisé des profils dédiés et les protections normales d’Electron.
- Le terminal Codex reçoit `EPERM` à la création du socket Unix requis par Electron. Le terminal graphique de l’utilisateur a démarré Obsidian et déclenché les suites. Les scripts ont piloté l’application, capturé les résultats et relevé les changements de fichiers. Les fixtures étaient hors des chemins Syncthing vérifiés. La vérification Git confirme que le checkout et les changements locaux de l’utilisateur ont été préservés.

## 2. Parcours et suites

| Domaine | Preuve et résultat |
|---|---|
| Location et création | Le premier essai a expiré avant de saisir du texte. Le rejeu a ouvert le dialogue trois fois au clic natif et validé la création unique via Entrée et via le bouton, le titre obligatoire, Échap, l’appui maintenu et le texte multiligne. Create From et le renommage depuis Plot passent. |
| Workspace | Deux créations visibles immédiatement dans Inbox et Brainstorm. Bascule, renommage et conservation du Workspace après redémarrage réussis. |
| Matrice native | Historique V1 seul, historique mixte V1/V2, portable V1 seul et portable mixte V1/V2 passent. Les parcours couvrent le Workspace Research, la recherche Plot, les filtres et la progression des fils. |
| Protection Brainstorm P0 | Une erreur de lecture a retiré la note de la projection courante. Ses positions, son groupe et le viewport sont identiques avant, pendant et après la récupération. Les références dormantes survivent. |
| Protection des UUID P1 | Un UUID dupliqué est signalé avec ses deux chemins. Le renommage ambigu est refusé. La suppression de la copie de test restaure la résolution de l’original. |
| Stockage portable | Activation, panne injectée après écriture du journal, reprise déterministe et restauration réussies. Aucune note du coffre de migration n’a été modifiée. L’écriture après changement externe de la configuration est bloquée. |
| Données V2 et liens | Valeur numérique zéro, diagnostic de valeur invalide, retrait de valeur explicite et annotation V2 protégée confirmés. Déplacement de cible, résolution native, divergence signalée et UUID relationnel préservé. Le coffre pilote ne contenait pas Dataview. |
| Historique natif | **9 suites sur 9 ont un passage vert** parmi M6, M6-5, M6-6, M7, M8, M9, M10, M11 Fresh et M11 Upgrade. M6 et M10 ont été rejoués sur le build corrigé. Les autres résultats sont antérieurs au correctif YAML. |
| Vérifications automatisées | **591 tests sur 28 fichiers** avec le correctif, contre 588 avant. Build, TypeScript et ESLint passent. |

Les échecs initiaux de l’outillage ont été conservés dans les preuves. Les deux scénarios partageant un même répertoire de profil ont ensuite été isolés. La recherche de scène cible désormais le titre visible. Le compteur historique mesure la méthode de persistance actuelle. M6 a également rencontré un lien interceptant le clic sur un titre de groupe. Le rejeu a cliqué sur une zone du titre qui recevait effectivement le pointeur. Un rejeu supplémentaire de Brainstorm sur une fixture portable déjà modifiée a expiré avant le clic sur Fit. Le premier passage complet des gestes dans les deux modes reste la base des chiffres de ce rapport.

## 3. Défaut reproduit et correctif YAML V1

Dans Obsidian 1.15.1, l’ajout d’une relation depuis Thoughtcraft sur une note V1 jetable a enregistré la relation et préservé le texte de la note, mais a supprimé le commentaire, l’ancre et l’alias YAML. Le cas a été reproduit à la fois via l’API d’Obsidian et via le dépôt de Thoughtcraft.

Le moteur d’édition V1 lit et valide la version brute de la note dans la transformation `Vault.process`, puis réutilise le codec de conservation. Si le codec détecte une annotation dont il ne garantit pas la conservation, la mutation est refusée. La normalisation du YAML ordinaire reste possible. Trois cas de non-régression couvrent un commentaire ou une ancre ajoutés au dernier moment, et une modification normale conservant le corps, les métadonnées étrangères, le BOM et les fins de ligne CRLF.

**Validation du ZIP standard corrigé.** La relation est refusée avec le diagnostic `Shared or recursive YAML alias.` Le commentaire, l’ancre, l’alias et le corps sont toujours présents. Une comparaison directe confirme que les deux fichiers sont identiques octet pour octet. Leur SHA-256 commun est `fc7e1d6700736de1062dd2b9f0b5dcdaa460c280140567196df1ea2103cd5250`. M10 confirme en parallèle les éditions ordinaires, les relations et la reprise sur écriture partiellement échouée.

La protection concerne les éditions réalisées par Thoughtcraft. Une autre extension ou une édition via le réécriveur natif d’Obsidian peut avoir son propre comportement. Le blocage conservateur peut rendre certaines notes annotées non éditables via Thoughtcraft tant qu’un éditeur conservant cette syntaxe n’est pas disponible.

## 4. Mesures natives

| Mesure | Résultat |
|---|---:|
| 595 créations, M10 corrigé | **4 915 ms**, soit **3 085 ms** sous le seuil de **8 000 ms** |
| 595 créations, première référence M10 | 4 997 ms |
| Recherche de titre et rendu, M10 corrigé | 47 ms |
| Filtrage par fil et rendu de la progression, M10 corrigé | 39 ms |
| Réinitialisation du filtre, M10 corrigé | 84 ms |
| Redémarrage jusqu’à Story visible, M10 corrigé | 1 295 ms |
| Reconstruction de 25 000 notes, 500 scènes et 100 fils | **2 443 ms** de médiane sur 2 443, 2 451 et 2 382 ms |
| Grand coffre, ouverture du Plot et ouverture des fils | 92 ms et 83 ms |
| Grand coffre, recherche et filtrage | 61 ms et 110 ms de médiane |
| Brainstorm, trois glissés et trois zooms par mode | 12 gestes, un événement `CLOSE_WRITE` par geste, note inchangée |

Le grand coffre et les gestes ont été mesurés sur la version initiale de la recette. Les chronos natifs incluent le travail d’Obsidian et du renderer selon le scénario. Le garde-fou d’intégrité a ensuite été vérifié sur son propre ZIP et le budget M10 a été remesuré. L’écart entre les deux mesures de création ne suffit pas à établir un gain de performance.

## 5. Tests complémentaires selon la décision

| Décision envisagée | Preuve utile ou nécessaire |
|---|---|
| Revoir ce bilan dans ChatGPT | Aucune nouvelle commande. Le lot ciblé contient déjà les preuves du correctif et de M6/M10. |
| Fusionner ou diffuser le build exact | Si le seuil de validation exige les deux ZIP corrigés, rejouer la matrice et les autres suites sur ces archives dans des fixtures neuves. Le ZIP pilote corrigé a passé l’empaquetage et le contrôle d’empreinte. |
| Activer le stockage portable sur un coffre réel | Tester dans Obsidian le transfert complet, le transfert de la seule configuration et le rattachement. |
| Activer V2 de façon générale ou publier `tc_related_notes` automatiquement | Vérifier dans Obsidian la conversion appliquée, la réouverture et la restauration, puis les interactions Properties, Bases, graphe et rétroliens. Tester Dataview séparément si cet environnement cible l’utilise. |
| Élargir au-delà de Linux et d’Obsidian 1.15.1 | Recueillir des résultats propres aux versions et plateformes visées. |

## 6. Verdict par périmètre

| Décision | Verdict proposé |
|---|---|
| Acceptation native de Story V1 | Favorable dans le périmètre testé sous Linux et Obsidian 1.15.1. |
| Location et premier Workspace | Confirmés en natif. |
| Budget M10 | Respecté après correctif. |
| Protection YAML V1 | Reproduction, correction et non-régression natives confirmées. |
| Stockage portable | Validé en pilote pour les parcours testés. Transfert et rattachement ouverts. |
| V2 | Interopérabilité testée en pilote. Activation générale toujours à décider après les essais restants. |
| Utilisation sur un coffre réel | Décision laissée au propriétaire sur le périmètre visé. |
| Fusion | Revue du commit et acceptation du propriétaire requises. |
| M17 | À décider après revue. |

## 7. Preuves et fichiers de revue

- [Rapports et résultats détaillés](NATIVE-TEST-RESULTS.md) · [Mesures](PERFORMANCE.md) · [Points ouverts](OPEN-ISSUES.md) · [Passation](HANDOFF.md)
- [Rapport YAML final](raw/final/yaml-guard.json) · [Comparaison SHA-256](raw/final/yaml-sha256.txt) · [M6 corrigé](raw/final/m6.json) · [M10 corrigé](raw/final/m10.json) · [591 tests](raw/check-yaml-guard.txt)
- [Bundle Git vérifié](https://chatgpt.com/library?file_id=libfile_54a7abf332a08191b69c87d92bd225de&account_id=personal) · [ZIP standard](https://chatgpt.com/library?file_id=libfile_e9a193121a5081918858ec25653870ed&account_id=personal) · [ZIP pilote](https://chatgpt.com/library?file_id=libfile_ba864f67e6c48191923468a302a8281a&account_id=personal) · [Manifeste d’empreintes](https://chatgpt.com/library?file_id=libfile_713b842842e88191a5fe1dbfa1d97949&account_id=personal)

Le bundle contient la révision produit testée. Le présent rapport consolide les résultats natifs recueillis ensuite.
