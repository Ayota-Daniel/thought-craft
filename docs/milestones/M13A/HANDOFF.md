# Transmission vers M13B

Partir de la branche `feat/m13a-data-model-v2` livrée dans le bundle. Le manifeste identifie le commit final et le parent M12D. Conserver les gardes d’identité et de disposition de M12D comme exigences de l’intégration.

1. Faire valider les arbitrages sur la projection de liens et le traitement des modifications manuelles, puis définir l’adaptateur de lecture natif des propriétés et le périmètre des clés reconnues.
2. Ajouter un lecteur V1/V2 autour du modèle `Entity` et adapter l’indexation des revendications UUID. Tester d’abord le chargement sans écriture d’un coffre mixte. Vérifier que les writers reconnaissent les deux formats avant d’exposer l’édition.
3. Vérifier `processFrontMatter` et la conservation des annotations YAML et du corps dans la vraie version Obsidian. Obtenir et vérifier le catalogue de types du coffre. Examiner l’édition de valeurs natives, la gestion de valeurs supprimées et les liens depuis différents chemins.
4. Intégrer la prévisualisation du plan sur un coffre de test intégral. Conserver un rapport lisible des collisions, des notes illisibles, des clés réservées et des valeurs nécessitant une décision. Faire confirmer toute résolution de clé avant application.
5. Après validation humaine, ajouter la sauvegarde et le journal de reprise, la revalidation au moment d’écrire et un parcours de restauration sur copie. Tester création, modification, déplacement et duplication pendant la migration. Vérifier que les entités conservent leurs titres et références, et que chaque board garde intégralement ses groupes et positions.
6. Reprendre le contrôle du lanceur sur un hôte autorisé. Tester les propriétés dans Properties, Bases, Dataview si disponible, les liens, la recette M7/v8 et le seuil natif historique. Reporter l’activation tant que ces preuves manquent.

Les modules de référence sont dans `experiments/data-model-v2/`. `note.ts` décode et valide les versions, `properties.ts` porte les liaisons natives, `migration.ts` prépare et contrôle les plans, `relation-links.ts` produit des propositions. Les tests utilisent le snapshot complet du coffre de fixture. Aucun parcours d’écriture ou d’adoption n’a été développé. Le transfert de configuration vers le coffre demeure en M15.

[Format](DATA-MODEL-V2.md) · [Décisions](DECISIONS.md) · [Protocole de migration](MIGRATION-PLAN.md)
