# Points ouverts M16R

| Priorité | Point | Reprise |
|---|---|---|
| Intégrité | Perte du commentaire, de l’ancre et de l’alias YAML reproduite lors de l’ajout d’une relation V1. | Correctif et 591 tests réussis. Vérifier dans Obsidian le refus d’édition et l’identité des octets. |
| Historique | M6 échoue à un clic intercepté par un lien sur un titre de groupe après avoir passé son contrôle d’écriture. | Rejouer un clic à un point effectivement visible du titre. Le contrôle diagnostique regarde la vraie cible du pointeur. |
| Portabilité | Activation, panne injectée, reprise et restauration sont confirmées. | Compléter le transfert complet et configuration seule dans Obsidian selon le [guide M16](../M16/NATIVE-TEST-GUIDE.md#stockage-portable). |
| Interopérabilité | V2 et WikiLinks partiellement vérifiés. Dataview absent dans le coffre pilote. | Vérifier les interfaces Properties et Bases, le graphe, les rétroliens et la conversion séparée selon le [guide M16](../M16/NATIVE-TEST-GUIDE.md#notes-v2-yaml-et-liens). |
| Livrable produit | Disponibilité réelle, fusion et démarrage de M17. | Compléter les preuves restantes et obtenir l’accord du propriétaire. |
