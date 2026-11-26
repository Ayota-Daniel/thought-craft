# Résultats indépendants

| Vérification | A (ff23a7a) | B (b6230b6) | C (e70bd2c, code) |
|---|---|---|---|
| Build de production | Réussi | Réussi également dans le clone Git | Réussi ; ZIP de test construit |
| Typecheck / ESLint | Typecheck inclus au build | Réussis | Réussis |
| Vitest | 458/458, 20 fichiers | 469/469, 21 fichiers | 471/471, 21 fichiers ; tests de présentation aussi rejoués sous America/New_York (13/13) |
| Rendu et interactions | 5 essais par vue | 5 essais par vue | 5 essais par vue ; assertions de sélection, édition externe, ouverture, retrait, six colonnes, septième fil, intégrité de l’index et portée CSS passées en DOM simulé |
| P0 et P1 | Référence M12A | Reproduits | Reproduits |
| Packaging / native | m10 bloqué | Packaging réussi à la relance ; m10 et galerie bloqués | Packaging réussi, 15 smokes natifs bloqués avant accès aux vues. Capture de galerie également bloquée. |

## Comptage des smokes

Dans la table historique M12B, **16 entrées dont le packaging** : 11 réussites (dont le packaging), 4 échecs de parcours sur la passe finale (m6, m6-5, m10, m11-fresh), 1 bloqué par la fixture (m11-upgrade). m6, en échec dans la passe finale, a aussi réussi à la relance ; cette instabilité est un attribut, pas un 17e résultat. Le détachement isolé de m11-fresh est distinct du dépassement chronométré. Le total 12/16 ne décrit pas cette passe.

En C, les mêmes **16 entrées** ont été lancées. Le packaging réussit ; les **15 suites natives** sortent avec le code 1 avant leur première assertion dans l’interface. Elles sont classées **bloquées** : zéro succès natif, zéro échec fonctionnel démontré par cette passe et aucune fréquence d’instabilité estimable. Le script de captures est une 17e invocation, hors décompte. Les fichiers de sortie portent les noms des suites. [Codes de sortie C](raw/C-native-status).

| Cas prioritaire | Résultat et dépendance |
|---|---|
| m6 | Corrigé au niveau de la comparaison numérique. Positionnement des poignées, click du titre du groupe et géométrie 220×111/133 à rejouer dans l’hôte. |
| m6-5 | Les dates de fixture sont relatives à une référence unique. Les assertions de filtres, sélection et récupération des notes restent en place. |
| m10 | Impossible de chronométrer 595 créations dans Obsidian ; les huit secondes restent la limite du script original. |
| m11-fresh | Archive construite, démarrage Electron bloqué. Ni la durée ni la course au détachement ne sont départagées. |
| m11-upgrade | Fixture authentique M10/v8 retrouvée, avec la distribution reconstruite depuis M7. Les chemins ont été fournis ; le lanceur s’arrête pendant le premier cas M7, avant le cas v8. |

Sous la première configuration du bac à sable, listen(127.0.0.1) et le processus zip renvoyaient EPERM. Après reprise, loopback et zip fonctionnent, mais Electron s’arrête à la création de sa socket Unix de singleton. C’est confirmé sur A/B/C. Les preuves brutes sont conservées dans raw/. Aucun coffre réel utilisé.

## Couverture pratique

- Le moteur testé couvre capture libre, types et valeurs incompatibles, relations, workspaces, sélections de page, ordre narratif, fils, corbeille et reprises partielles. Le DOM de l’Inbox a été actionné à travers des clics. Le filtre Plot a été activé avec sept sélections. La présence de contrôles a uniquement servi à localiser les actions.
- La projection visuelle des fils est testée avec associations réelles, absence de faux nœud, rangs et Unplaced. Le benchmark moteur measure:story inclut 500 scènes et 100 fils. La comparaison des rendus monte jusqu’à ces mêmes effectifs.
- Les fichiers browse-no-write.json de Claude attestent de 20 fichiers stables en A/B lors de sa navigation. En C, l’index synthétique a été comparé avant/après filtrage. La non-écriture des 19 notes et de data.json pendant thème, navigation, resize et réapparition n’a pas été validée dans Obsidian.
- La recette native Linux, les thèmes communautaires, la réduction d’animations en situation, Windows/macOS/mobile et l’acceptation humaine restent ouverts. Voir [le parcours manuel](HUMAN-ACCEPTANCE.md).
