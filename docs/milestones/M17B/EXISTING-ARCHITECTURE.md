# Cartographie avant M17B

Base `148052c`. Le build, le lint et 591 tests sur 28 fichiers passent avant modification.

| Élément | Réemploi et contraintes |
|---|---|
| Types et propriétés | Le registre est global et les schémas sont validés dans le domaine. Réutiliser les identités compatibles. La clé Markdown V2 a une sémantique distincte du libellé. |
| Workspaces et relations | Les types sont activés par Workspace. Les relations personnalisées appartiennent au Workspace de la source. Les relations universelles sont réservées. |
| Persistance | ConfigurationStore sérialise les écritures et vérifie les octets. Une opération portable ne peut changer les deux documents. Créer la structure en une seule écriture créative, sans sélectionner automatiquement le Workspace. |
| Story | L'overview narratif, les rangs et Plot dépendent d'identifiants réservés. La liste de cartes, le tri et la pagination sont partageables. Les vues suivent la révision du registre Workspace. |
| Notes et tableaux | Markdown reste la source des identités, propriétés et relations. Les positions et groupes appartiennent au tableau du Workspace. Les templates travaillent sur la structure des registres. |
