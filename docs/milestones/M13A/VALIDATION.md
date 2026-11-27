# Validation M13A

Depuis la racine de la branche expérimentale avec les dépendances verrouillées installées.

```bash
npm run check
npm test -- tests/data-model-v2.test.ts
```

| Contrôle | Résultat |
|---|---|
| Typecheck, build, lint | Réussis. Les expériences sont vérifiées via leurs imports dans les tests. |
| Tous les tests | **524 passés sur 23 fichiers**, dont 480 de M12D et 44 cas expérimentaux. |
| V1 archivées | **39 notes** de six jeux historiques migrées et relues. Trois versions de configuration authentiques testées, v3, v7 et v8. |
| Contextes conceptuels | **12 notes** sur Game Design, Scientific Research et Project Design, avec mêmes mécanismes de propriétés et relations. Story est également couvert par les archives. |
| Conservation | Comparaisons de corps avec BOM et CRLF, UUID stockés, valeurs natives, propriétés étrangères, tags, alias, relations, séquence Story et octets de configuration. Configuration M6.6 à deux groupes inchangée. |
| Sauvegarde et reprise | Reprise simulée après conversion partielle, replay V2, refus en cas de copie d’UUID, ajout de chemin, déplacement, édition manuelle, configuration modifiée, valeur native incompatible ou sauvegarde absente. |
| Production | JS, manifeste et CSS reproduisent les empreintes du manifeste M12D. Aucun module expérimental dans la compilation du plugin. |
| Préflight Obsidian | Une tentative du lanceur M7, runtime 1.14.5 épinglé et coffre temporaire isolé. Échec avant l’ouverture du renderer dans ProcessSingleton, `socket() EPERM`. La série des quinze lancements n’a pas été répétée. |

L’expérience utilise `js-yaml` 4.3.2 déjà installé et verrouillé via la chaîne de développement, avec le schéma CORE et contrôle strict des valeurs. Les tests V2 ne requièrent pas Obsidian, Dataview ou un navigateur. L’interopérabilité native, les captures de rétroliens et le scénario réel de migration sur coffre jetable restent à valider.

Les dossiers M12D conservent les suivis Location avec Entrée et Workspace retardé. Ils restent ouverts en natif, de même que le chronométrage `m10` avec seuil de huit secondes et l’exécution d’upgrade M7/v8 dans Obsidian. Lire correctement les fixtures historiques dans le prototype est une validation distincte de l’installation et de la migration native.

[Sortie complète](raw/check.txt) · [Tentative du lanceur](raw/native-preflight.txt) · [État M12D](../../audits/M12D/REPORT.md)
