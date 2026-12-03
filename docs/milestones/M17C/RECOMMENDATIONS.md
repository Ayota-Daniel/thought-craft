# M17C — Recommandations et avis indépendant

## 1. Avant M18 (correctif court, une seule branche)

| Priorité | Action | Coût estimé |
|---|---|---|
| P1-1 | Exporter les types natifs en `{ id, useBuiltin: true }`. Avertir si le schéma natif de la source est personnalisé. Ajouter un test d'aller-retour vers un coffre dont le dossier d'Idea diffère. | Petit : `template-export.ts` et un test |
| P1-2 | Afficher « Utilisé par : … » dans *Manage entity types*. Demander une confirmation quand un type actif dans plusieurs Workspaces est modifié. Écrire « Shared with: … » dans l'aperçu d'installation. | Petit à moyen, UI seulement |
| P2-1 | Corriger le sélecteur de `m17b-native.mjs`. Relancer `templates` cinq fois (P2-2). | Très petit |
| P2-7 | Reconstruire l'édition standard en fin de `package-m17b.mjs`. | Très petit |
| M17R | Fournir l'archive historique v8. Rejouer les suites historiques et le budget M10. Faire la recette humaine (voir [NATIVE-READINESS](NATIVE-READINESS.md)). | Propriétaire |

Les autres P2 et P3 peuvent attendre. Ils sont surtout ergonomiques et peuvent rejoindre un lot de finition.

## 2. Avis sur le produit

Ces propositions sont les miennes. Elles ne remplacent pas les décisions validées par le propriétaire.

**La vision généraliste est cohérente, et le code la respecte.**

- Le sixième template « Worldbuilding » s'installe, se projette en collections et s'exporte sans modifier une ligne de code.
- Story n'a plus de traitement à part dans le moteur : il ne reste qu'une liste blanche de capacités et la protection de ses identifiants.
- C'est la preuve la plus importante de M17B : le niveau 2 existe réellement.

**L'architecture à trois niveaux est pertinente, et M17B l'a respectée sans sur-ingénierie.**

- Il n'y a ni registre de capacités, ni système de plugins, ni langage de requêtes : `capabilities` vaut `[]` ou `["story"]`.
- C'est le bon niveau tant qu'une deuxième capacité spécialisée n'existe pas.
- Je recommande de ne pas généraliser avant d'avoir un deuxième cas réel, par exemple Roadmap.

**La simplicité du système de templates est réelle côté format, moins côté interface.**

- Le JSON se lit à la main et sa validation est stricte.
- L'interface d'installation expose en revanche des notions d'implémentation dès le premier écran : ID de type, clé Markdown, JSON brut.
- Pour un public non technique, le chemin sans conflit devrait tenir en deux étapes : nom, puis « Create ».

**Les types globaux partagés sont le principal risque de complexité future.**

- La décision 4 offre de la flexibilité, mais un type global est un couplage invisible entre projets.
- Il faut au minimum le rendre visible (P1-2).
- À plus long terme, je suggère de faire de la **variante le choix par défaut** à l'installation. La réutilisation deviendrait un choix volontaire « partager avec… ». Ce changement d'arbitrage revient au propriétaire.

**Limites actuelles acceptables.** Une collection ne porte qu'un type, aucun prédicat n'est possible, et il n'y a pas de mise à jour d'un Workspace depuis son template. Ces limites sont cohérentes avec « structuration progressive et facultative ».

**Améliorations à forte valeur pour l'utilisateur, par ordre d'impact :**

1. La portabilité réelle de *Save as template* (P1-1).
2. Un bouton « Open workspace » après la création (P2-4).
3. Un mode simple de l'assistant (P2-3).
4. La suppression d'un template local (P2-5).
5. Un aperçu lisible en langage naturel plutôt qu'en JSON.

## 3. À ne pas faire

- Pas de refonte du stockage : les garanties transactionnelles promises par M17B sont exactes et suffisantes pour un seul appareil.
- Pas de framework de capacités.
- Pas d'activation des pilotes V2 et portable.
- Pas de lien vivant entre un Workspace et son template.
