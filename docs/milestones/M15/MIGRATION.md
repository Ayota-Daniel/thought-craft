# Migration explicite, reprise et retour arrière

## Préparation

Installer le ZIP standard en extrayant le dossier `thought-craft` sous `.obsidian/plugins/` d’un coffre isolé. Pour la portabilité, installer le ZIP pilote dans un coffre créé par la commande `seed`. En natif, ouvrir **Prepare or resume portable configuration migration**, examiner le plan et confirmer. Le plan indique le chemin, les catégories, les nombres d’entrées et l’empreinte du document préparé. Après une nouvelle sélection, une restauration ou l’activation, recharger le plugin ou le coffre avant de reprendre le travail.

Sur disque, exécuter depuis un clone M15 avec Obsidian fermé sur la fixture.

```bash
node scripts/m15-pilot.mjs seed m11
node scripts/m15-pilot.mjs plan fixture-ID
node scripts/m15-pilot.mjs apply fixture-ID --confirm EMPREINTE
node scripts/m15-pilot.mjs state fixture-ID
```

Le plan ne modifie aucun fichier du coffre. Le runner garde une copie dans le répertoire de contrôle de la fixture. Les choix `empty`, `config-v3`, `config-v7`, `m66` testent d’autres origines. Les commandes prennent un identifiant de fixture. Les chemins arbitraires et les liens symboliques sont refusés par le runner. Arrêter la synchronisation pendant la recette.

## Basculement et interruptions

Le journal `Thoughtcraft/m15-migration.json` conserve le texte UTF-8 original de `data.json` ou son absence, le document attendu, le pointeur attendu et une empreinte SHA-256. Le runner relit et reconstruit le plan avant de l’utiliser. Les octets de l’original, BOM et fins de ligne compris, restent stockés dans le journal. Le basculement ne touche pas au Markdown.

| Moment de l’interruption | Preuve au redémarrage | Reprise ou récupération |
|---|---|---|
| Avant sauvegarde | Seule la configuration historique existe. | Repréparer ou appliquer de nouveau si l’original correspond. |
| Après sauvegarde, avant création | Journal vérifié. `data.json` encore historique. | Le plugin bloque les writers jusqu’à reprise. Réutiliser le plan et la même empreinte. |
| Écriture du projet partielle ou invalide | Journal intact et destination différente de la proposition. | Blocage. Conserver la destination litigieuse et restaurer dans une copie. |
| Projet écrit, relecture en échec | Original intact. Projet accepté seulement si ses octets concordent à une lecture réussie. | Reprendre avec les mêmes contrôles. |
| Après relecture, avant activation | Journal, original et projet conformes. | Réessayer le basculement. |
| Pendant le basculement | Un original exact ou un pointeur attendu permet de reprendre. Un troisième état reste bloqué. | Relecture stricte ou restauration dans une copie si les fichiers divergent. |
| Après activation, avant rechargement | Pointeur attendu et document vérifié. | Rejeu sans réécriture, puis recharger. |

Utiliser le même build pilote pour reprendre ou restaurer. Le validateur reconstruit le plan avec les règles historiques de ce build. Le journal est une sauvegarde de configuration. Il ne remplace pas la sauvegarde du coffre et n’entre pas dans le transfert ordinaire du projet. Le verrou du runner sérialise les commandes de fixture. Après un arrêt brutal, vérifier que le propriétaire du verrou est arrêté, puis lancer `unlock-interrupted fixture-ID --confirm owner-stopped` avant de reprendre. Un PID actif bloque la reprise.

## Restauration

```bash
node scripts/m15-pilot.mjs restore fixture-ID --confirm EMPREINTE
node scripts/m15-pilot.mjs restore-copy fixture-ID --confirm EMPREINTE
```

La restauration sur place exige le journal vérifié, le projet conforme et la configuration technique inchangée. Elle archive d’abord le projet sous `Thoughtcraft/project-before-rollback.json`, puis remet les octets d’origine de `data.json`. Si elle est interrompue entre ces étapes, le pointeur cible une source indisponible et les writers restent bloqués jusqu’à reprise. Après succès, l’archive et le journal sont conservés. Un projet, des préférences ou des paramètres modifiés après basculement, ou une source initialement sans `data.json`, exigent une copie séparée. `restore-copy` crée une nouvelle fixture avec l’original vérifié et une copie des notes présentes au moment de la restauration. Les notes peuvent avoir évolué indépendamment de leur configuration.

Les anciennes versions ignorent `project.json`. M14 reconnaît v9 comme version future et s’arrête. Garder la version précédente désactivée pendant le changement de fichiers et la tester uniquement dans la copie restaurée ou après restauration intégrale. Une configuration restaurée peut être utilisée avec M14 après confirmation de son format historique. Les évolutions de notes V1/V2 obéissent au protocole M13B. Appliquer les migrations de notes sur leur fixture dédiée dans le format de configuration compatible. Un plan M13B ancien voit le changement d’octets après activation M15 et ne peut plus s’appliquer.

[Travail sur les notes M13B](../M13B/MIGRATION.md) · [Contrat portable](PORTABLE-CONFIG.md)
