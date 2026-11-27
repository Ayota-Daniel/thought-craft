# Thoughtcraft · M12D

27 novembre 2026. **P0 et P1 corrigés sur le banc de test.** Le build de recette est installable sur un coffre jetable. La validation dans Obsidian reste bloquée avant l’ouverture de la fenêtre.

## Référence et distribution

| Repère | Référence |
|---|---|
| Départ M12D | 69a173c975ec456d73c12cb65f69657bebac2e69, retrouvé et vérifié dans le bundle M12C |
| Antériorité | b6230b6 est le dernier M12B et ff23a7a la baseline avant redesign. Les dix changements historiques et les correctifs de M12C sont des ancêtres de M12D. |
| Correctifs et tests | 297fc8e5185c493afab671c2785499083344ab8a sur fix/m12d-data-safety |
| Livraison finale | Le sommet de la branche dans Thoughtcraft-M12D.bundle contient également ce rapport, les sorties de validation et le backlog. Son SHA exact figure dans le manifeste livré avec le bundle. |
| Installation | Thoughtcraft-M12D-test.zip, contenant Thoughtcraft 0.1.0 et ses trois fichiers sous thought-craft/. Le CSS généré est identique à celui de M12C. |

Le diff initial de main a été comparé octet pour octet au patch M12A après le travail. Le dépôt principal et le coffre réel n’ont reçu aucune modification. Le bundle contient l’historique complet et se clone directement sur la branche M12D. L’envoi vers le dépôt distant nécessiterait aussi de transférer les commits M12C dont le push avait été rejeté par le contrôle automatique. La livraison reste locale.

## P0 · La disposition reste récupérable

Sur 69a173c, le scénario M12A injecte un échec pendant le scan initial. Le dépôt de notes continue, puis EntityIndex devient prêt. Le nettoyage des tableaux voit un UUID absent, retire la carte et ses appartenances de groupe et écrit la nouvelle disposition. Une relecture réussie retrouve la note, sans retrouver sa position (123,456). [Reproduction](raw/baseline-recovery.txt)

Dans M12D, le dépôt classe une lecture impossible ou un YAML illisible comme une indisponibilité. S’il a déjà lu le chemin, il garde sa revendication d’UUID. Le tableau masque la carte tant que sa projection manque. Il conserve sa position et son groupe dans les données enregistrées. Après une relecture déclenchée par le coffre ou par un nouveau scan, la carte reprend cette position. Une suppression confirmée via l’événement du coffre ou la corbeille Thoughtcraft permet de nettoyer la carte et son appartenance lorsqu’aucun autre chemin connu ne revendique l’UUID. Un rattachement lisible et univoque à un autre Workspace conserve le comportement de nettoyage antérieur.

L’index et les preuves de suppression restent en mémoire. Un UUID absent au démarrage après une suppression ou un échec de sauvegarde hors session peut laisser une position dormante. Enregistrer une suppression déduite dans ce cas recréerait le risque de perte d’une carte temporairement indisponible. Une écriture de nettoyage rejetée conserve les positions en mémoire et sur disque. L’index garde l’information pendant la session, ce qui permet de retenter l’écriture lors de la prochaine mise à jour.

L’examen a retrouvé le même risque pour les groupes uniquement dans ce chemin de nettoyage. Depuis le correctif, le retrait automatique de membres suit les suppressions de placements confirmées. Les relations sont des références dans le frontmatter et les positions de scènes sont lues depuis bs_story. Les filtres de projection les masquent ou les signalent sans les réécrire. Les tests vérifient les coordonnées voisines et les octets de la note de scène, dont son rang narratif.

## P1 · Un UUID en conflit est indisponible

Le scénario de référence montre que la dernière note indexée écrasait l’entrée précédente. M12D garde chaque chemin qui revendique un UUID, y compris quand les autres métadonnées de la note sont invalides. Les recherches par UUID, les projections et les relations omettent les candidats ambigus. Les autres entités restent accessibles. Les écritures du dépôt vérifient l’identité et retrouvent le même fichier au moment de la mutation, y compris après une attente d’I/O. Les opérations ambiguës d’ouverture, de renommage, d’édition, de mise à la corbeille et d’ajout d’un lien sont refusées.

Thoughtcraft affiche les chemins à la découverte du conflit. La palette de commandes permet de les retrouver avec **Show conflicting note IDs**. Focus connaît également la cause lorsqu’une entité affichée devient ambiguë. Le propriétaire résout le conflit dans les notes Markdown, en décidant quel chemin doit conserver l’UUID. Dès qu’une seule note lisible le revendique, elle redevient disponible. Les fichiers et les liens existants ne sont jamais réparés automatiquement.

La garde s’applique aux identités observées par le plugin. Elle bloque les opérations qui résolvent un UUID pendant le scan initial. Un fichier jamais lu dont le contenu est inaccessible peut conserver une identité inconnue jusqu’à ce qu’Obsidian permette sa lecture. Les deux tables internes servent à conserver les revendications par chemin et à tester l’unicité par ID. Le format Markdown et data.json restent inchangés.

## Retours fonctionnels

| Sujet | Résultat indépendant |
|---|---|
| **Location et Entrée** | Régression non reproduite sur le parcours simulé. Le formulaire partagé de Story contient une saisie de titre et un bouton submit. Il lance la même opération pour Location, Character et Scene, bloque une seconde soumission en attente et conserve titre, texte et message si l’écriture échoue. Le test du writer valide une seule note, ses métadonnées et sa présence dans l’index. En Obsidian réel, le smoke m7 exerce maintenant Entrée depuis le champ Title pour Location puis Plot Thread, avec assertions sur le fichier et le Focus pour Location. Le lanceur est bloqué avant le parcours. Le résultat de la recette humaine d’origine reste donc inexpliqué. Aucun correctif de production supposé pour ce cas. |
| **Workspace disponible tardivement** | Retard non reproduit avec deux vrais WorkspaceSwitcher montés dans un DOM simulé. Après persistance, WorkspaceRegistry publie la nouvelle définition à ses abonnés. Premier et deuxième Workspaces visibles dans les deux sélecteurs au rendu suivant. Mesure indicative sur ce banc de 2,37 ms et 0,74 ms entre retour de create() et observation DOM. La relecture de la configuration restitue les deux options. Le smoke de coffre vide couvre aussi la disponibilité après le retour au sélecteur et après redémarrage. La latence du disque et du renderer natif reste à vérifier. Aucun changement du registre ni polling ajouté. |

## Validations

| Contrôle | Résultat |
|---|---|
| npm run check | Typecheck, build, lint et **480 tests sur 22 fichiers**, tous réussis. |
| Tests spécifiques | 9 nouveaux scénarios dans note-identity-recovery.test.ts. Plusieurs lectures impossibles, deux Workspaces, groupe, redémarrage, déplacement, retour à la lecture, suppression et reprise après refus d’écriture. Comparaison des octets de data.json dans un dossier temporaire et des notes dans l’adaptateur. Deux à trois chemins en conflit, casse UUID, copie à chaud, suppression, correction manuelle, YAML interrompu, mutation concurrente et création partagée. Les anciennes fixtures qui utilisaient le même UUID pour deux notes indépendantes ont des IDs distincts. Le test de déplacement create→delete vérifie l’ambiguïté transitoire puis le rétablissement. |
| Parcours DOM | Functional probe avec Happy DOM 21.0.3, React de production et adaptateur limité aux API Obsidian utilisées. La soumission HTML et la réaction des sélecteurs ont été exercées. La résolution d’une touche par Obsidian et les sauvegardes réelles restent du ressort des smokes natifs. |
| npm run measure:story | Projection en mémoire réussie, dont 500 scènes et 100 fils. Aucune mesure de durée native dans cette session. |
| Packaging | Réussi. L’archive contient le JS construit, le manifeste et le CSS dont les empreintes figurent dans le manifeste de livraison. |
| Obsidian 1.14.5 sous Electron | **15 suites lancées, 15 bloquées** avant la première interaction en raison de socket() EPERM dans ProcessSingleton. m6, m6-5, m10, m11-fresh et m11-upgrade inclus. Pour upgrade, les entrées authentiques M7 et M10/v8 sont présentes. L’échec de lancement du parcours M7 empêche d’atteindre le cas v8. Le seuil de 8 s de m10 est intact. |

[Build et tests](raw/check.txt) · [Sortie du banc DOM](raw/functional-probe.txt) · [Scripts et codes de sortie natifs](raw/native-status.txt) · [Mesure en mémoire](raw/measure-story.txt)

## Installer et terminer la recette

Depuis le dossier du ZIP, créer un coffre de recette vierge. Pour reprendre des données de test existantes, copier le contenu d’un coffre de test fermé dans ce dossier avant l’extraction.

```bash
test_vault=$(mktemp -d "$HOME/thoughtcraft-m12d-recette-XXXXXX")
mkdir -p "$test_vault/.obsidian/plugins"
unzip -o Thoughtcraft-M12D-test.zip -d "$test_vault/.obsidian/plugins"
printf '%s\n' "$test_vault"
```

Ouvrir le dossier affiché et activer Thought Craft depuis Community plugins. Pour revenir à l’état initial, fermer le coffre de recette et rouvrir la copie d’origine.

- Dans Story → Locations, essayer Entrée dans Title, clic sur Create et Escape. Vérifier le fichier, le Focus, l’unicité et la conservation du brouillon si une erreur survient. Refaire avec Character et Plot Thread.
- Dans un coffre neuf, ouvrir Inbox et Brainstorm côte à côte. Créer puis fermer le gestionnaire. Ouvrir les deux sélecteurs avant et après redémarrage. Refaire avec un deuxième Workspace.
- Copier une note placée sur Brainstorm avec son bs_id. Le conflit doit être annoncé et la carte doit se masquer. Supprimer la copie via les fichiers du coffre de test. La carte d’origine doit reprendre sa place et son groupe. Comparer le YAML, les coordonnées et les autres cartes.
- Rejouer m6, m6-5, m7, m10, m11-fresh et m11-upgrade sur un hôte Electron autorisé, puis les autres smokes. Conserver le premier échec éventuel et le temps réel du scénario m10.

## Décisions

| Étape | Verdict |
|---|---|
| Poursuite fonctionnelle | **Prête sur la branche dédiée**, avec validation native à compléter. |
| Fusion sur main | **À différer.** Rejouer les parcours Obsidian prioritaires et valider les deux retours de recette d’abord. |
| Utilisation sur coffre réel | **À différer.** Recette sur copie jetable en priorité. |
| Publication publique | **Non prête.** La recette native et l’autorisation du propriétaire restent nécessaires. |

M12D a gardé les quatre retours d’interface dans le backlog. La phase visuelle et les milestones suivants sont en attente de décision. [Backlog visuel](../../design/VISUAL-BACKLOG.md)
