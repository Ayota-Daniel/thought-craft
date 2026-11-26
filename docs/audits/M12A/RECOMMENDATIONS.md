# Ordre de travail

Le redesign visuel M12B peut avancer sur fixtures jetables. Isoler le correctif du P0 et son test de reprise dans un changement distinct avant toute bêta ou utilisation de coffres réels pour le redesign. Une fois corrigé, enregistrer séparément le hash et le résultat du test. La base de comparaison visuelle doit continuer à identifier la distribution M11 avec son polish local.

| Étape | Action et raison |
|---|---|
| M12B / C | Suivre les frontières et refaire les scénarios natifs avant/après avec le même coffre, les deux thèmes et les panneaux ouverts. Accepter séparément fidélité des données, comportement clavier et résultat visuel. |
| M13 | Détecter d’abord les UUID ambigus, évaluer champs Markdown natifs et liens dérivés, sécuriser migration et reprise. |
| M14 | Mesurer le coût du scan dans Obsidian, puis tri/notification par lot et Map par chemin. Évaluer l’index inverse ensuite selon profil de Focus réel. |
| M15 | Export/import complet et restauration avec configurations créatives portables, identité stable et conflits visibles. |
| M16–17 | Finaliser Story V1, rejouer RC et migrations, validation humaine externe. Archiver le README historique avant rédaction publique ; installer la licence MPL-2.0 choisie, vérifier versions, identité, assets individuels et processus de soumission. |
| M18 | Capture, Inbox, recherche, édition légère ; évaluer clavier virtuel, tactile, espace utile et sauvegarde sur appareil réel. |
| M19–20+ | Système de templates partageables, puis développement actif d’autres environnements. Garder la priorité Obsidian. |

## Préparation des templates

| Environnement | Déjà configurable | Extension qui aurait besoin d’une justification d’usage |
|---|---|---|
| Free Thinking | Idées libres, propriétés facultatives, groupes, relations | Template de démarrage vide exportable. Aucun workflow imposé. |
| Game Design | Types Mécanique, Objet, Niveau ; valeurs numériques ; relations locales « débloque » | Arbre de dépendances ou simulateur d’équilibrage spécialisé. |
| Scientific Research | Hypothèse, expérience, source, résultat ; statut et relation « soutient » | Provenance bibliographique, séries de mesures et import spécialisé. Une propriété date structurée pourrait servir plusieurs domaines. |
| Worldbuilding & Lore | Peuple, lieu, événement, liens typés, board spatial | Chronologie ou carte, si les utilisateurs en ont besoin. |
| Project Design | Objectif, tâche, livrable, sélecteur d’état, lien de dépendance | Dates, vue Kanban ou calendrier peuvent être génériques ; un moteur de planification est une fonctionnalité distincte. |
| Story & Narrative | Types activés par workspace et relations personnalisées | Ordre des scènes, sections, Unplaced et progression des fils sont déjà programmés. Réutiliser ces règles ailleurs seulement si leur sémantique correspond. |

Pour un template sans code, valider la version du format, importer les définitions avec résolution des collisions et copier un modèle sans altérer celui d’origine. Distinguer valeurs par défaut, configuration de présentation et comportement exécutable. Le premier test probant sera de partager une configuration non narrative entre deux coffres et de pouvoir la personnaliser indépendamment.

## Mobile et publication

Le manifeste exclut le mobile. L’inventaire de src n’a relevé aucun import direct Node/Electron en production. React Flow, événements de pointeur, pan par boutons 1/2, menus, raccourcis, popovers et modales orientées clavier doivent être éprouvés sur WebView mobile. Les formulaires Capture, les requêtes d’Inbox et la lecture Markdown disposent déjà d’un moteur réutilisable. Tester notamment soumission IME, hauteur réellement disponible, gros caractères, focus et reprise après mise en arrière-plan. La largeur de feuille peut varier indépendamment du type d’appareil. Différer Brainstorm/Plot sur petit écran et l’écran externe.

Le corpus suivi comprend 21 documents sous docs et 21 scripts sous scripts avant audit. Le README de 58 607 octets mélange installation, guide et historique technique, avec de nombreux renvois aux milestones. AGENTS guide les contributeurs techniques ; aucun CONTRIBUTING racine identifié. Les liens vers .artifacts dans la documentation historique sont locaux et ignorés par Git. La galerie de cet audit rend sa sélection transportable. Le futur README public peut présenter slogan, vision généraliste, installation, premiers pas, fonctions, images, contribution et lien de soutien éventuel. La checklist M11 qui dit « licence à choisir » est dépassée par la décision MPL-2.0. La licence du dépôt et les notices de dépendances ont des rôles distincts. Le guide de soumission Obsidian demande un README, un LICENSE et un manifeste à la racine, puis une distribution GitHub accessible et une soumission initiale au répertoire. [Guide officiel](https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin)
