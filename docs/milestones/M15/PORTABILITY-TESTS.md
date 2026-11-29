# Transfert entre coffres

| Cas | Contenu transporté | Vérification |
|---|---|---|
| A · Projet complet | Projet et notes. Aucun `data.json` technique ni journal transféré. | La sélection crée un pointeur neuf. Le test mixte conserve les octets des notes, UUID, type et propriété native, relation scène–fil et rang 2500. Les Workspaces Story et Research gardent leurs expériences et leurs types. Une capture V1 utilise le dossier portable. Une édition de schéma V2 ne change pas le corps de la note. |
| B · Configuration seule | `Thoughtcraft/project.json`. | Aucun Markdown chargé. Les positions, groupes et viewport restent persistants et les références aux notes absentes demeurent dormantes. |
| C · Déplacement et conflit | Déplacement de `project.json` dans la même fixture et candidat à UUID dupliqué. | Le pointeur manquant bloque le rechargement avant sélection. Le nouveau chemin doit revendiquer le même projet. Un deuxième fichier revendiquant le même UUID bloque la sélection. |
| D · Restauration séparée | Sauvegarde originale de configuration et copie des notes présentes. | La copie reçoit l’ancien `data.json` intégral. Les notes et le projet qui ont évolué sur la source restent en place. |

Les tests utilisent les vrais registres, le dépôt de notes avec un adaptateur de fichier, l’index M14 et les projections en mémoire. Le test d’UUID dupliqué ajoute une note V1 à un projet contenant déjà sa revendication V2. L’index écarte la carte ambiguë sans modifier le projet ou perdre ses coordonnées.

Sur le runner, une fois la fixture source activée, exécuter sous Obsidian fermé.

```bash
node scripts/m15-pilot.mjs transfer fixture-SOURCE full
node scripts/m15-pilot.mjs transfer fixture-SOURCE config-only
node scripts/m15-pilot.mjs select fixture-DEST Thoughtcraft/project.json
node scripts/m15-pilot.mjs select fixture-DEST Thoughtcraft/project.json EMPREINTE
```

Pour la recette native du transfert, installer le ZIP pilote dans la nouvelle fixture. La commande **Select or relocate a portable project** demande le chemin. Après confirmation, recharger et comparer les résultats et empreintes à la source. Le coffre M11 documenté contient huit notes. Le scénario sans notes indique explicitement zéro fichier Markdown.

[Sortie du parcours disque](raw/portability-smoke.txt) · [Tests](../../../tests/m15-portability.test.ts) · [Recette native](VALIDATION.md)
