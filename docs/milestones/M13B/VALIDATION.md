# Validation et recette Obsidian

| Contrôle | Résultat |
|---|---|
| Build, typecheck, lint | Réussis avec `npm run check`. |
| Tests | **552 sur 24 fichiers**, dont 524 de référence et 28 cas M13B sur le dépôt du plugin, les fichiers temporaires et le pilote de récupération. |
| Coexistence | Coffres V1, V2 et mixtes, sans écriture de notes au chargement. Capture par défaut V1, création V2 sur fixture activée. Inbox, Card, Workspace, Brainstorm, Plot et relations à travers les deux formats. |
| Sécurité | Valeurs persistantes, corps Markdown, BOM et CRLF, collision externe, doublons V1/V2, notes contradictoires, gardes de mutation, restauration des cartes dormantes, groupe, viewport et suppression confirmée. |
| Interruption et restauration | Échec avant sauvegarde, interruption après un remplacement, déplacement et création externes, modification V2, sauvegarde altérée, reprise avec journal, restauration sur place ou copie. |
| Exécution du pilote | Fixture M11 sur disque, 8 notes converties, 0 écritures au rejeu, 8 notes restaurées. Empreintes du coffre identiques avant et après restauration. |
| Packaging | Audit des entrées et dépendances, ZIP standard de recette et ZIP pilote, test d’intégrité. |
| Préflight natif | Obsidian 1.14.5, lanceur M7, coffre isolé. Le renderer n’a pas démarré après `ProcessSingleton — socket() EPERM`. Les autres suites n’ont pas été relancées. |

[Sortie de npm run check](raw/check.txt) · [Exécution du pilote](raw/pilot.txt) · [Préflight natif](raw/native-preflight.txt) · [Historique M12D](../../audits/M12D/REPORT.md)

## Recette sur un hôte autorisé

1. Générer la fixture `m11`. Installer `Thoughtcraft-M13B-test.zip` sous `.obsidian/plugins/` du coffre généré, avec le dossier `thought-craft`. Autoriser le plugin uniquement dans ce coffre jetable. Faire une capture, ouvrir un Workspace et exécuter l’aperçu. Comparer les octets des notes avant et après l’aperçu.
2. Fermer Obsidian. Sur une nouvelle fixture `m11 --create-v2`, préparer le plan et l’appliquer selon [Migration](MIGRATION.md). Installer la distribution pilote dans cette fixture et rouvrir. Vérifier les relations, les sections, les rangs, le groupe et le viewport après redémarrage. Pour tester un coffre mixte, utiliser la fixture `links`, ou ajouter une nouvelle note V1 via la distribution standard dans une copie jetable du coffre converti.
3. Dans Properties, créer ou éditer des valeurs textuelles, numériques et booléennes de la fixture. Vérifier le rendu dans Card, puis l’héritage si une valeur de schéma disparaît. Tester une option Select inconnue, une note avec `0` ou `false`, et une propriété renommée depuis Obsidian. Créer une Base affichant les clés natives. Si Dataview est installé, consulter les mêmes clés. Comparer les fichiers avant/après. Refaire un essai dédié avec BOM, CRLF et commentaire YAML, via Properties et via Card, et enregistrer précisément qui modifie quels octets.
4. Générer `links` et ouvrir `Source.md`. Comparer la navigation de la propriété `tc_related_notes`, les rétroliens, le graphe et le lien affiché dans Card. Vérifier que le lien cible `West/Shared.md` malgré le titre identique dans `East`. Renommer puis déplacer la note cible, avec la mise à jour automatique des liens Obsidian activée puis sur une nouvelle copie avec cette option désactivée. Modifier manuellement la projection vers `East/Shared.md` et vérifier l’alerte et l’UUID métier inchangé. Introduire un UUID dupliqué et vérifier **Show conflicting note IDs** ainsi que l’absence de résolution arbitraire.
5. Contrôler le parcours d’interruption sur un lot jetable suffisamment grand pour interrompre le processus après un remplacement. Après l’arrêt, vérifier le journal, reprendre et contrôler les empreintes. Tester la restauration sur place sans changement ultérieur, puis la restauration en copie après modification d’une note V2.
6. Rejouer Location avec Entrée et le premier Workspace sur coffre neuf. Tester les deux vues ouvertes simultanément et le redémarrage. Conserver les résultats M12D en attendant une preuve native. Exécuter les suites prioritaires ci-dessous. Capturer les résultats en séparant la mesure native de tout test DOM.

Avec le runtime vérifié et une fixture historique M10 retenue. Ces chemins sont propres à l’hôte de recette.

```bash
export THOUGHTCRAFT_TEST_RUNTIME_ASAR=/chemin/obsidian-1.14.5.asar
export THOUGHTCRAFT_V8_FIXTURE=/chemin/coffre-m10-v8-isole
npm run test:obsidian:m7
npm run test:obsidian:m6
npm run test:obsidian:m6-5
npm run test:obsidian:m10
npm run test:obsidian:m11:fresh
npm run prepare:m11:historical
npm run test:obsidian:m11:upgrade
```

Le seuil historique de **huit secondes** du scénario natif M10 reste en vigueur. La lecture de fixtures v7/v8 en tests automatisés ne valide pas l’upgrade dans Obsidian. La réussite des tests sur disque ne valide pas l’interface, la mise à jour des liens par Obsidian ou les garanties de conservation de son éditeur YAML.
