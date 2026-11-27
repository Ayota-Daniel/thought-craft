# Aperçu, application pilote et restauration

## Dans Thoughtcraft

1. Ouvrir **Preview Data Model V2 migration** depuis la palette de commandes.
2. Sélectionner **Analyze vault** pour inventorier les Markdown et lire la configuration sans écrire. Examiner le nombre de notes, les blocages et le texte original face à la proposition.
3. Pour une collision, indiquer les correspondances voulues. Par exemple, saisir `[{"scope":"schema","owner":"character","key":"role","markdownKey":"character_role"}]`. Pour une propriété locale, utiliser `scope: local` et l’UUID de la note comme `owner`. Cocher la confirmation puis refaire l’analyse.
4. Examiner le périmètre de sauvegarde affiché. L’aperçu ne contient aucun bouton d’application. Le catalogue non vérifié est signalé.

## Sur un coffre jetable généré

Exécuter les commandes depuis la racine de la branche. Fermer Obsidian sur ce coffre avant `plan`, `apply` ou `restore`. Le pilote est local, expérimental et réservé aux coffres qu’il a lui-même générés.

```bash
node scripts/m13b-pilot.mjs seed m11 --create-v2
node scripts/m13b-pilot.mjs plan fixture-ID
node scripts/m13b-pilot.mjs apply fixture-ID --confirm PLAN_SHA256
node scripts/m13b-pilot.mjs restore fixture-ID --confirm PLAN_SHA256
node scripts/m13b-pilot.mjs restore-copy fixture-ID --confirm PLAN_SHA256
```

Utiliser l’identifiant et l’empreinte imprimés. Examiner le `control/plan.json` avant confirmation. Les autres fixtures disponibles sont `m3`, `m66`, `conceptual` et `links`. Une correspondance alternative se passe avec `plan fixture-ID --choices '…'`. Pour un schéma, la définition dans la configuration de la fixture doit déjà porter la correspondance approuvée. Le catalogue de test doit déclarer le type compatible. Un chemin illisible, un conflit d’identité, une conversion incomplète ou un type non vérifié arrête toute application.

## Garanties du pilote

| Moment | Contrôle |
|---|---|
| Avant toute écriture | Recalcul de la conversion à partir des originaux et des choix. Relecture des chemins et contenus. Sauvegarde `originals.json` vérifiée. Journal `journal.json` avec empreinte du plan et de la configuration, chemin, UUID et SHA-256 avant/après de chaque note. |
| Avant chaque fichier | Vérification du plan, de la sauvegarde, du journal, de tous les chemins Markdown et des octets attendus. Refus des liens symboliques. Comparaison du fichier avant remplacement et vérification après écriture. |
| Interruption | Relancer le même `apply` avec la même empreinte. Les notes lisibles identiques au résultat du plan sont déjà traitées. Celles qui correspondent encore à leur original peuvent reprendre. Toute autre situation suspend le traitement. |
| Processus arrêté brutalement | Si le pilote signale un verrou, vérifier que son propriétaire est arrêté, puis exécuter `node scripts/m13b-pilot.mjs unlock-interrupted fixture-ID --confirm owner-stopped`. Le pilote refuse de récupérer le verrou d’un processus vivant. |
| Restauration sur place | Remplace les résultats conformes au plan par leurs originaux exacts. Les autres fichiers et la configuration doivent aussi correspondre à l’inventaire. |
| Restauration séparée | `restore-copy` reconstruit les Markdown et la configuration d’origine dans un nouveau coffre de fixtures et laisse les données actuelles intactes. Cette copie inclut les notes ordinaires du plan. |

Le verrou sérialise les commandes du pilote. Les remplacements sont effectués fichier par fichier, via un temporaire synchronisé et un renommage. Le coffre peut donc rester momentanément mixte. Le pilote n’offre pas de transaction globale ni de protection contre un autre éditeur qui écrirait exactement au même instant. Garder le coffre fermé limite ce cas. La restauration ne constitue ni une rétroconversion des modifications V2, ni une sauvegarde générale des pièces jointes ou des réglages Obsidian. Conserver à part les versions enrichies en V2.
