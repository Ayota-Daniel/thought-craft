# M16R — Recette native de Story V1

**Verdict au 29 novembre 2026. Obsidian 1.15.1 démarre en session graphique. Le premier Workspace est validé en natif.**

La base de test est Thoughtcraft `727e5fa9eeccf33dd43d9563e51ae44fa4327c45`. Le bundle M16 est complet, les cinq empreintes de livraison correspondent au manifeste et `npm run check` réussit avec **588 tests sur 28 fichiers**. Les dix modifications suivies et les fichiers non suivis du checkout du propriétaire ont été préservés. Les outils et documents M16R vivent dans un clone de recette isolé.

Le poste est sous Omarchy 4.5.0, Linux x86_64 et Hyprland/Wayland. Il dispose de Node 26.13.0, du lanceur `/usr/bin/obsidian` (paquet 1.14.4-2), d’Electron 43.8.3 et d’un runtime Obsidian 1.15.1 déjà en cache. Le préflight utilise ce lanceur et une copie du cache dans un profil temporaire. Le processus sort avec le code 133 dans `ProcessSingleton` avant le renderer. Dans cette session, `socket(AF_UNIX, SOCK_STREAM)` retourne `EPERM`. Le shell a un filtre seccomp et `NoNewPrivs` actif. Aucun changement aux protections d’Electron ou aux réglages du coffre personnel.

Les huit coffres de `run-oNVCBo` sont prêts, hors de tous les chemins Syncthing configurés. Le volume contient 25 000 notes, 500 scènes et 100 fils. Le coffre authentique M10/v8 a été extrait et la source historique M7 recompilée. Le premier lancement depuis le terminal graphique atteint le renderer dans les deux coffres prioritaires. Le test Workspace crée deux espaces, vérifie leur affichage dans Inbox et Brainstorm, renomme le second et retrouve ce choix après redémarrage. Le test Location attend le champ du dialogue pendant huit secondes après le clic. Le champ demeure introuvable et aucun octet Markdown ou de configuration ne change. Le scénario s’arrête avant l’envoi d’Entrée. La reprise recueille les événements du déclencheur et l’état du dialogue dans Obsidian. [Preuves brutes](raw/first-native-run/report.json) · [Passation](HANDOFF.md)

| Décision | Verdict | Preuve encore requise |
|---|---|---|
| Acceptation native de Story V1 | En cours | Démarrage acquis sur le poste. Les parcours Story des quatre combinaisons restent à recueillir. |
| Corrections Location et Workspace | Workspace confirmé. Location indéterminé. | Rejouer l’ouverture du dialogue Location, puis ses deux modes de validation. |
| Budget natif M10 | Mesure indisponible | Résultat des 595 créations en 8 000 ms au plus. |
| Stockage portable | Vérifié sur fichiers à M16, natif en attente | Activation, interruption/reprise, réouverture, restauration et transfert dans l’hôte. |
| Notes V2 | Vérifiées sur fichiers à M16, natif en attente | Édition et résolution native, interopérabilité et conversion pilote. |
| Aptitude à fonctionner sur un coffre réel | Validation différée | Recette native et accord explicite du propriétaire pour tout changement d’activation. |
| Autorisation technique de fusion | Différée | Rapport natif complet et décisions sur les défauts ou limites découverts. |
| Autorisation technique de commencer M17 | En attente | Clôture des décisions de recette puis accord du propriétaire. |

Le code produit et le registre ADR restent à M16. Le timeout Location justifie un diagnostic ciblé avant toute modification du produit. L’outillage de recette conserve les deux ZIP et le budget M10 existants.

[Résultats](NATIVE-TEST-RESULTS.md) · [Préflight brut](raw/native-preflight.txt) · [Performance](PERFORMANCE.md) · [Points ouverts](OPEN-ISSUES.md)
