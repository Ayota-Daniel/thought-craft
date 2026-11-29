# Synchronisation GitHub et licence après M16R

La base produit de la recette native est le commit `4ffbfa6e517da3fb5b53492cc3ed1a90f68621a9`. Le commit `b6ad4dfe5b3d828aae4fc78509893b3d53a0714d` y ajoute le rapport consolidé et les preuves finales. Le [rapport natif](NATIVE-ACCEPTANCE-REPORT.md) distingue les vérifications des différents builds. Les [points ouverts](OPEN-ISSUES.md) restent les critères de la prochaine recette ciblée.

## Licence du projet

Le commit `4d8f41b76181328971e3514843b0c990dd762335` ajoute la MPL-2.0 au code original. Le fichier [LICENSE](../../../LICENSE) correspond octet pour octet au [texte brut officiel de Mozilla](https://www.mozilla.org/media/MPL/2.0/index.815ca599c9df.txt). Son SHA-256 est `fab3dd6bdab226f1c08630b1dd917e11fcb4ec5e1e020e2c16f83a0a13863e85`. Le README précise la portée de la licence et conserve le [README historique](../../history/README-before-mpl-2.0.md). Les notices SPDX figurent aux points d’entrée du code source, de la feuille de style et du build.

Les 18 packages intégrés au build de production sont couverts par les [notices tierces](../../../THIRD_PARTY_NOTICES.txt). La vérification compare les entrées de `.artifacts/production-metafile.json` aux noms, versions et licences de `package-lock.json` et aux notices reprises dans les deux assets. Les licences recensées sont MIT, ISC et BSD-3-Clause. Le module `obsidian` est externe au bundle. L'exécutable et le runtime Obsidian sont fournis par l’environnement de test.

L’historique conserve les attributions des contributions. La revue vérifie les notices et l’inventaire des dépendances distribuées. La provenance juridique des contributions historiques et des éléments de design reste à confirmer au besoin avant une distribution publique.

## Périmètre de revue

Les résultats M16R concernent Obsidian Desktop 1.15.1 sous Linux. Le stockage portable et la création de notes V2 restent expérimentaux. La publication automatique de `tc_related_notes` reste désactivé. Consulter le [guide de recette M16](../M16/NATIVE-TEST-GUIDE.md) pour préparer un coffre isolé.

L’[ADR-020](../../architecture/ARCHITECTURE-DECISIONS.md#adr-020) fixe l’orientation des trois niveaux. Les contrats techniques seront définis dans le périmètre de M17.
