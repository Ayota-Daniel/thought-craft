# Couverture fonctionnelle

**A** = assertion automatique rejouée pendant M12A. **N=** = assertion exécutée historiquement dans Obsidian Linux avec les trois fichiers distribués identiques au build audité. **N~** = assertion native historique avec distribution antérieure ou non établie, couverture actuelle partielle. **S** = lecture du code. **D** = défaillance reproduite. Aucun parcours ci-dessous n’est certifié par un testeur humain externe. Les [458 assertions individuelles](evidence/tests.md) et les [assertions natives, par scénario et version](evidence/native-history.md) permettent de descendre au niveau du comportement exact.

| Fonction disponible | Statut et scénario | Invariant de comparaison |
|---|---|---|
| Capture libre, Enter, nouvelle ligne, Escape, conflit de titre, contenu vide, échec des métadonnées | A capture-idea/note-path, N~ M0, N= M11 pour le parcours capture | Texte intact, UUID distinct, annulation sans écriture ; une erreur indique où retrouver le texte. |
| Inbox, recherche titre/type, filtre type/board/relations/récence, tris, pagination 25/50/100, zéro résultat | A inbox-pagination/interaction-consolidation, N~ M6.6 | Revenir à une page valide après recherche, conserver seulement la sélection visible. |
| Sélection multiple et par plage, ajout au board, corbeille et confirmation, annulation, suppression partielle | A interaction-consolidation, N~ M6.5–6.6 | Ne jamais jeter une note hors sélection ; rapporter les réussites et échecs ; préserver les liens orphelins. |
| Focus, lecture du corps, ouverture en Markdown, renommage et modification native, navigation retour | A entity-index/frontmatter-mapper ; N~ M0/M1 ; N= M11 pour Focus/Back et écriture native | Résoudre par UUID, rendre le dernier contenu de la note et libérer les abonnements à la fermeture. |
| Ajout/modification/suppression de propriétés et valeurs par schéma | A custom-properties/schema-values ; N~ M1/M3, N= M11 pour coexistence Motif/Echoes | Préserver corps, propriétés étrangères et données incompatibles ; le défaut ne doit pas écrire dans la note. |
| Relations entrantes/sortantes, ajout/retrait, navigation cible, Create From, cible absente | A entity-relations/relation-index/create-from/repository-hardening ; N~ M2 et N= M11 pour cible périmée | Direction, ID et autres liens préservés. Aucune création de cible implicite en cas de référence indisponible. |
| Types globaux, définition/édition des schémas, retrait/restauration et réutilisation | A entity-type-registry/schema-values/workspaces ; N~ M3/M4 ; N= M11 pour un type personnalisé | « Supprimer » signifie ici retirer des choix actifs. Les notes existantes conservent leur type et leurs valeurs. |
| Workspaces, création/édition/changement, activation types et vocabulaire relationnel, retraite/restauration | A workspaces ; N~ M4 ; N= M7/M11 pour activation Story | Le workspace par défaut est protégé, le contexte actif persiste, le changement de contexte ne déplace pas les notes. |
| Brainstorm vide, ajout existant/multiple, retrait d’une carte, déplacement et zoom | A boards ; N~ M5/M6 ; N= M11 pour arrangement et reprise | Placement et retrait sur board indépendants de la suppression de la note. Vérifier pan clic droit et sélection rectangle. |
| Connexions, menus contextuels, groupes, Brainstorm around, Connected idea | A brainstorm-context-groups/boards/create-from ; N~ M5–6.6 ; N= M11 pour idées connectées | Liens réels écrits dans Markdown ; groupe visuel dans configuration. Sortir du contexte restaure la vue. |
| Story facultatif, Overview, guides, collections, création et édition native | A story ; N= M7/M11 | Story désactivé au départ, cinq collections, contexte préservé au retour. Guide principal contextuel. |
| Plot, scènes/sections, Unplaced, rangs, drag et menus, ordre après relance | A plot ; N= M8/M11 | Maintenir le même ordre logique des notes après redémarrage. Les tableaux spatiaux ne portent pas l’ordre narratif. |
| Fils, liens bidirectionnels, multi-appartenance, filtre, surlignage, progression | A plot-threads ; N~ M9, N= M11 | Une scène peut servir plusieurs fils. Après échec partiel, afficher la survivante et reprendre seulement celle-ci. |
| Notes invalides, relations orphelines, cibles déplacées, écriture échouée, relecture échouée, corruption partielle | A frontmatter-mapper/repository-hardening/plot-threads ; N= M11 pour cas injectés | État incertain signalé ; même UUID et corps après déplacement externe ; erreur réelle affichée. |
| Restauration après redémarrage, config antérieure et v8, longs titres, grande histoire | A workspaces/plot ; N~ M11 upgrade M7 et v8, N= M11 fresh pour relance, 500 scènes, 100 fils et titre long | Garder valeurs inconnues, ordre et mises en page indépendants. Comparer un échantillon de corps et les clés étrangères. |
| Échec transitoire de lecture au premier scan, puis rétablissement | D sur adaptateur M12A | La note redevient indexable, mais le snapshot sauvegardé du board a perdu la carte. |
| Deux fichiers simultanément présents avec le même UUID | D sur index M12A ; écriture et suppression dans cet état non testées | Le dernier upsert masque l’autre chemin. |
| Accessibilité complète, installation et compréhension par un débutant, configurations Windows/macOS/mobile, Dataview | Non testées au niveau d’acceptation demandé | Reprendre le protocole humain existant avec version, appareil, observations et hash des assets. |

## Commandes

Les commandes npm ont été lancées dans une copie des fichiers suivis de l’arbre de travail, avec les dépendances locales installées. Les scripts natifs ont été lancés directement avec Node après build, chacun sur son coffre isolé. Le runtime épinglé provenait du profil synthétique M11 fresh. La fixture v8 provenait du coffre M10 archivé. [Codes de sortie](evidence/exit-codes.txt).

| Commande | Résultat |
|---|---|
| npm run typecheck / npm run build / npm run lint | 0 pour chacune. Le build lance aussi le typecheck. |
| npm run test | 0, 20 suites, 458 tests passés, zéro échec. Seconde exécution avec reporter JSON pour l’inventaire des assertions : 458 passés. |
| npm run measure:story | 0 ; 3 tailles, métriques en mémoire. |
| node scripts/smoke-obsidian.mjs et node scripts/smoke-m{1,2,3,4,5,6,6-5,6-6,7,8,9,10}.mjs (13 invocations) | 1 chacune avant ouverture du coffre, listen EPERM sur loopback. Aucun résultat UI frais. |
| node scripts/package-candidate.mjs ; node scripts/smoke-m11-fresh.mjs ; node scripts/smoke-m11-upgrade.mjs | 1 chacun, appel synchrone à zip remonté EPERM. Les étapes natives M11 n’ont pas démarré. L’archive écrite en copie a néanmoins exactement le hash historique aac61fe5fb0d4f3d4b9fb8a5ee3724e10db7ad97a2c0a48531c1430dac925070. |
| node docs/audits/M12A/benchmarks/scan.mjs (normal, --commands, --recovery) | 0 ; jeux temporaires générés, résultats et postconditions vérifiés ; le message d’erreur du scénario recovery est injecté volontairement. |
| npm run lint dans le dépôt avec le script d’audit | 0. |

Les sorties individuelles sont sous evidence/ (native.txt pour M0). Les historiques contiennent aussi des essais échoués, notamment une arête React Flow absente à l’attente après restart M5 ; la relance réussie ne résout pas sa cause. Les scénarios réussis sélectionnés dans native-history.md établissent des parcours observés, pas un taux de fiabilité.
