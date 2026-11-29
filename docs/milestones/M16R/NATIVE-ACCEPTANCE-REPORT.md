# M16R — Recette native de Story V1

**Verdict au 29 novembre 2026. Location et premier Workspace confirmés en natif. M10 termine en 4 997 ms sur un budget de 8 000 ms.**

La base de test est Thoughtcraft `727e5fa9eeccf33dd43d9563e51ae44fa4327c45`. Le bundle M16 est complet, les cinq empreintes de livraison correspondent au manifeste et `npm run check` réussit avec **588 tests sur 28 fichiers**. Les dix modifications suivies et les fichiers non suivis du checkout du propriétaire ont été préservés. Les outils et documents M16R vivent dans un clone de recette isolé.

Le poste est sous Omarchy 4.5.0, Linux x86_64 et Hyprland/Wayland. Il dispose de Node 26.13.0, du lanceur `/usr/bin/obsidian` (paquet 1.14.4-2), d’Electron 43.8.3 et d’un runtime Obsidian 1.15.1 déjà en cache. Le préflight utilise ce lanceur et une copie du cache dans un profil temporaire. Le processus sort avec le code 133 dans `ProcessSingleton` avant le renderer. Dans cette session, `socket(AF_UNIX, SOCK_STREAM)` retourne `EPERM`. Le shell a un filtre seccomp et `NoNewPrivs` actif. Aucun changement aux protections d’Electron ou aux réglages du coffre personnel.

Les huit coffres de `run-oNVCBo` sont isolés des chemins Syncthing configurés. Le premier lancement natif a validé le premier Workspace et s’est arrêté avant la saisie dans Location. La reprise a ouvert le dialogue Location au clic trois fois avec des événements natifs et a validé Entrée, le bouton, Échap, la touche maintenue, la saisie multiligne, Create From et le renommage Plot. Le Workspace reste validé dans Inbox et Brainstorm après redémarrage. [Première exécution](raw/first-native-run/report.json) · [Reprise](raw/resume/report.json)

Les quatre configurations Matrix réussissent. Le pilote portable reprend exactement le journal après interruption et restaure la configuration sans changer les notes. Le test d’interopérabilité confirme zéro, l’erreur de valeur invalide, le retrait de valeur explicite et le comportement des WikiLinks. [Résultats détaillés](NATIVE-TEST-RESULTS.md)

Sur une note V1 jetable, l’ajout d’une relation dans Thoughtcraft a supprimé le commentaire, l’ancre et l’alias YAML. Le correctif valide le texte brut dans la même opération `Vault.process` qui remplace le contenu. Il bloque les réécritures dont les annotations ne peuvent être conservées. Les éditions ordinaires restent couvertes, dont une édition avec BOM, CRLF et métadonnées étrangères. Le build, TypeScript, ESLint et **591 tests sur 28 fichiers** passent. Les ZIP standard et pilote du correctif sont préparés. La vérification du correctif avec le renderer est à recueillir. [Reproduction](raw/verify/report.json) · [Non-régression](raw/check-yaml-guard.txt)

| Décision | Verdict | Preuve encore requise |
|---|---|---|
| Acceptation native de Story V1 | En cours | Quatre combinaisons Matrix et huit suites historiques sur neuf. M6 et le correctif YAML sont en revalidation. |
| Corrections Location et Workspace | Confirmés dans Obsidian 1.15.1. | Rapports prioritaires et diagnostics d’ouverture archivés. |
| Budget natif M10 | Respecté | 595 créations vérifiées en 4 997 ms. |
| Stockage portable | Partiellement validé en natif | Deux coffres portables ouverts et restauration pilote réussie. Transfert et rattachement à vérifier. |
| Notes V2 | Partiellement validées en natif | Lecture mixte, valeurs natives et WikiLinks vérifiés. Conversion pilote, intégrations et limite YAML à statuer. |
| Aptitude à fonctionner sur un coffre réel | Validation différée | Recette native et accord explicite du propriétaire pour tout changement d’activation. |
| Autorisation technique de fusion | Différée | Rapport natif complet et décisions sur les défauts ou limites découverts. |
| Autorisation technique de commencer M17 | En attente | Clôture des décisions de recette puis accord du propriétaire. |

Le seul changement du produit porte sur la protection YAML V1. Les corrections de profils, sélecteurs et compteurs sont dans les tests. L’outillage de recette conserve les deux ZIP et le budget M10 existants.

[Résultats](NATIVE-TEST-RESULTS.md) · [Préflight brut](raw/native-preflight.txt) · [Performance](PERFORMANCE.md) · [Points ouverts](OPEN-ISSUES.md)
