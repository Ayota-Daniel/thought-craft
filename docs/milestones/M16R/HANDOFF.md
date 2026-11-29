# Passation M16R

Le dernier lot natif est terminé. La protection YAML V1 passe avec le ZIP standard corrigé, M6 et M10 passent sur le build corrigé, et le budget M10 est respecté. Les résultats historiques précédents et la matrice servent de référence pour le périmètre qui n’a pas été rejoué sur ce build.

Le commit produit testé et livré est `4ffbfa6` sur `test/m16r-native-acceptance`. Le bundle, le ZIP standard, le ZIP pilote et le manifeste d’empreintes sont ceux de cette révision. Les comptes rendus consolidés et les preuves finales sont postérieurs au bundle et disponibles avec le rapport.

Pour examiner la recette, commencer par le [rapport complet](NATIVE-ACCEPTANCE-REPORT.md), puis les [résultats](NATIVE-TEST-RESULTS.md), les [mesures](PERFORMANCE.md) et les [points ouverts](OPEN-ISSUES.md). Si un rejeu est décidé, préparer une fixture neuve dans le clone M16R avec `node scripts/m16-recette.mjs prepare ../candidate`. Ajouter `--volume` si le grand coffre est nécessaire. Lancer les essais natifs depuis le terminal graphique habituel et utiliser les chemins générés pour les fixtures portables.
