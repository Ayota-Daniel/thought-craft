# Transmission M13B

Utiliser le bundle M13B et vérifier les empreintes du manifeste. Le clone doit pointer vers `feat/m13b-data-model-v2-integration`, avec M13A et M12D dans ses ancêtres. Le plugin de recette et le pilote de migration sont décrits dans [la synthèse](REPORT.md) et [la procédure](MIGRATION.md).

1. Faire la [recette native](VALIDATION.md) sur un hôte autorisé. Conserver les preuves Properties, Bases, Dataview si installé, YAML, rétroliens, graphe, migration et récupération. Confirmer aussi le comportement de Location avec Entrée, du premier Workspace et les suites M7/v8 et M10.
2. Faire valider le mode de confirmation des correspondances natives et la source de leur typage réel. Confirmer la stratégie d’écriture conservatrice face aux commentaires, aux ancres et aux formes YAML qui doivent rester intactes.
3. Présenter les différences observées entre les WikiLinks projetés et les liens éventuellement réécrits par Obsidian. Le propriétaire doit décider si `tc_related_notes` sera publié et comment demander une régénération ou réagir à une divergence manuelle.
4. Décider explicitement de la fusion et de l’activation après cette recette, puis déterminer la politique de sauvegarde quand un futur parcours pourra viser des coffres réels.
5. Conserver le [backlog visuel](../../design/VISUAL-BACKLOG.md) et les protections M12D. Les suites de performance et la portabilité de la configuration restent des travaux distincts.

Le code disque du pilote se trouve dans `experiments/m13b-pilot/`. Le plugin n’importe que le codec, la planification pure et les adaptateurs Obsidian dans `src/infrastructure/data-model-v2/`. `experiments/data-model-v2/` conserve les points d’entrée des tests et exemples M13A en réexportant cette implémentation.
