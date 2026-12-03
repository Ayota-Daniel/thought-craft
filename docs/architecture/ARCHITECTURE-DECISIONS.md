# Thoughtcraft — Registre évolutif des décisions d’architecture (ADR)

**Version initiale rétrospective : 27 novembre 2026 · référence M13B (`af23deb4edf3655791b490bbc2122af2d12f5af5`).**

**Dernière révision · 3 décembre 2026 · M17R.**

> Donner forme aux idées, quelles qu’elles soient, en toute liberté.

## Objet et mode d'emploi

Ce registre conserve le **pourquoi** des décisions structurantes, les alternatives et compromis, les restrictions propres à Obsidian, et les conditions de réexamen. Il ne remplace ni les spécifications du format, ni les rapports de tests, ni le backlog visuel. Il doit accompagner le projet jusqu'à une éventuelle application autonome.

Ce premier inventaire est rétrospectif : il repose sur les discussions historiques accessibles et les rapports M12A–M13B transmis. Les choix anciens dont la preuve détaillée n'est pas disponible restent à recouper dans les rapports du dépôt. Il n'est pas présenté comme exhaustif ni comme un audit indépendant du code.

**Emplacement recommandé dans le dépôt :** `docs/architecture/ARCHITECTURE-DECISIONS.md`. Si un registre existe déjà, fusionner les informations sans supprimer l'historique ni créer deux sources de vérité.

### Convention

- **Validée** : orientation explicitement retenue par le propriétaire dans les échanges.
- **Retenue techniquement** : décision rapportée comme adoptée dans le code ou comme règle du contrat, sans présumer une approbation personnelle explicite de chaque détail.
- **Proposée / ouverte** : arbitrage non définitivement validé ou dépendant de preuves.
- **Reportée** : évolution non prioritaire, à réexaminer lorsqu'un besoin concret apparaît.
- L'état d'implémentation et celui de validation sont distincts du statut de décision. « Testé » doit préciser simulation, fichiers réels, Obsidian natif ou recette humaine.
- **Autonomie** : « invariant » = principe à préserver, « adaptateur » = contrainte de l'hôte à réexaminer, « réévaluer » = compromis révisable, jamais autorisation automatique de casser des données.

### Règles de maintenance

À chaque milestone, lire ce registre, référencer les ADR concernées et enregistrer tout nouvel arbitrage durable avant clôture. Inclure contexte, décision, alternatives, bénéfices, coûts, preuve et condition de réexamen. Ne pas inscrire chaque petit changement CSS ou correction triviale. Ne pas réécrire silencieusement une décision passée : conserver son identifiant, ajouter une date et le lien vers la décision qui la remplace. Ne pas inventer une validation ni transformer un choix de l'assistant en choix du propriétaire. À chaque changement important, indiquer ce que l'indépendance d'Obsidian permettrait de simplifier et ce qui doit continuer à être garanti. En fin de milestone, relier les preuves disponibles au dépôt et noter les confirmations humaines séparément.

### Portée des choix

| Portée | Comment la lire |
|---|---|
| Invariant du produit | Vision et propriété du Markdown, identité, sûreté des écritures, séparation de la sémantique et des vues. Exemples ADR-001, ADR-003–004 et ADR-009–011. |
| Contrainte d’Obsidian | Contrats de cache, évènements de Vault, type global par clé de Properties, cycle des panneaux et comportements YAML. Exemples ADR-016, ADR-022, ADR-031 et ADR-035. |
| Compromis technique | Choix que les mesures, le contexte d’usage ou un autre hôte peuvent conduire à revoir. Exemples ADR-013–017 et ADR-027–028. |

Les approbations attribuées aux échanges non archivés restent identifiées comme provenant de la version initiale. Les commits prouvent l’implémentation, les rapports prouvent les scénarios qu’ils décrivent, et la commande du propriétaire M14 confirme les seules orientations qu’elle énonce. L’original de 40 décisions est conservé dans le commit `a9ea5f0`.

## Index


- [ADR-001 — Vision généraliste et structuration facultative](#adr-001)
- [ADR-002 — Core, spécialisations et hôtes](#adr-002)
- [ADR-003 — Markdown comme source de vérité](#adr-003)
- [ADR-004 — Identité indépendante du chemin](#adr-004)
- [ADR-005 — Types et propriétés réutilisables](#adr-005)
- [ADR-006 — Workspace comme espace logique](#adr-006)
- [ADR-007 — Relations dirigées stockées une seule fois](#adr-007)
- [ADR-008 — Create From non destructif](#adr-008)
- [ADR-009 — Brainstorm comme vue spatiale](#adr-009)
- [ADR-010 — Story facultatif par Workspace](#adr-010)
- [ADR-011 — Plot et ordre narratif indépendants de Brainstorm](#adr-011)
- [ADR-012 — Plot Threads construits sur les relations existantes](#adr-012)
- [ADR-013 — Présentation des fils : six colonnes, pas six relations](#adr-013)
- [ADR-014 — Persistance prudente, échecs partiels visibles](#adr-014)
- [ADR-015 — Index runtime et optimisation proportionnée](#adr-015)
- [ADR-016 — MetadataCache comme accélérateur, pas arbitre](#adr-016)
- [ADR-017 — Rendus et notifications : corriger les coûts mesurés](#adr-017)
- [ADR-018 — React Flow conservé, pas de double travail Canvas](#adr-018)
- [ADR-019 — Séparer données créatives, préférences et caches](#adr-019)
- [ADR-020 — Templates distincts des spécialisations programmées](#adr-020)
- [ADR-021 — Mobile Essentials et taille de surface](#adr-021)
- [ADR-022 — Thèmes Obsidian et présentation non persistante](#adr-022)
- [ADR-023 — Redesign fidèle mais reporté](#adr-023)
- [ADR-024 — P0 : conserver une disposition en cas d'incertitude](#adr-024)
- [ADR-025 — P1 : bloquer les UUID ambigus](#adr-025)
- [ADR-026 — Version de note indépendante de la configuration](#adr-026)
- [ADR-027 — Un modèle métier, deux représentations temporaires](#adr-027)
- [ADR-028 — Propriétés explicites V2 à la racine du YAML](#adr-028)
- [ADR-029 — Défauts hérités non matérialisés](#adr-029)
- [ADR-030 — Collisions et clés de propriété stables](#adr-030)
- [ADR-031 — Catalogue natif vérifié pour de nouvelles liaisons](#adr-031)
- [ADR-032 — Valeurs natives invalides visibles et corrigeables](#adr-032)
- [ADR-033 — UUID source de vérité, WikiLink projection dérivée](#adr-033)
- [ADR-034 — Divergences de projection et changements manuels](#adr-034)
- [ADR-035 — Annotations YAML : blocage conservateur](#adr-035)
- [ADR-036 — Migration explicite, inventaire et revalidation](#adr-036)
- [ADR-037 — Restauration : ne pas écraser les modifications ultérieures](#adr-037)
- [ADR-038 — Garde d'activation, niveaux de validation et budget](#adr-038)
- [ADR-039 — Code humainement maintenable et décisions proportionnées](#adr-039)
- [ADR-040 — Documentation publique, licence et décisions historiques](#adr-040)
- [ADR-041 — Configuration partagée et sauvegardes sérialisées](#adr-041)
- [ADR-042 — Conserver les interactions sûres dans les vues volumineuses](#adr-042)
- [ADR-043 — Notification unique après le scan initial](#adr-043)
- [ADR-044 — Index inverse des relations dérivé par chemin source](#adr-044)
- [ADR-045 — Calcul relationnel limité à la projection demandée](#adr-045)
- [ADR-046 — Maintenir la lecture directe pour l’inventaire des identités](#adr-046)
- [ADR-047 — Événements de fichier ciblés et révisions en vol](#adr-047)
- [ADR-048 — Projet portable unique et versionné](#adr-048)
- [ADR-049 — Écritures sérialisées et contrôle des instantanés](#adr-049)
- [ADR-050 — Migration par journal vérifié et basculement explicite](#adr-050)
- [ADR-051 — Attachement explicite et références dormantes lors du transfert](#adr-051)
- [ADR-052 — Instantané cohérent des Workspaces dans les vues React](#adr-052)
- [ADR-053 — Templates déclaratifs et facultatifs](#adr-053)
- [ADR-054 — Catalogue indépendant et installation créative confirmée](#adr-054)
- [ADR-055 — Collections comme projections du Core](#adr-055)
- [ADR-056 — Modales non affichées par l'hôte](#adr-056)
- [ADR-057 — Éditions standard et pilote vérifiables dans le binaire](#adr-057)
- [ADR-058 — Lancements Obsidian isolés pour les agents](#adr-058)


## Décisions détaillées


<a id="adr-001"></a>
### ADR-001 — Vision généraliste et structuration facultative

**Identifiant :** ADR-001  
**Statut / origine :** Validée · fondation du projet, réaffirmée M12

- **Décision :** Un moteur créatif, non un outil exclusivement narratif. Capture libre et non linéaire ; structuration progressive et optionnelle ; Story est la première spécialisation. Ne pas imposer de tri ni d'onboarding narratif.
- **Alternatives et compromis :** Se limiter aux écrivains simplifierait le positionnement, mais contredirait la vision et réduirait les usages futurs. Communiquer par cas concrets plutôt que réduire le moteur.
- **Implémentation et preuves :** Les vues génériques et Story facultatif sont rapportés comme préservés en M13B.
- **Réexamen lors de l'autonomie :** Invariant. Réexaminer la communication commerciale, pas imposer une méthode de pensée.
- **Preuves et références.** [rapport M13B](../milestones/M13B/REPORT.md) · mandat M14 §§ 1–2, confirmation du propriétaire.


<a id="adr-002"></a>
### ADR-002 — Core, spécialisations et hôtes

**Identifiant :** ADR-002  
**Statut / origine :** Validée pour la direction · séparation progressive

- **Décision :** Priorité au plugin Obsidian ; moteur TypeScript générique séparé autant que nécessaire des services Vault, FileManager, métadonnées et UI. Story est une spécialisation. Pas d'extraction prématurée d'un produit autonome.
- **Alternatives et compromis :** Une application autonome parallèle et une abstraction universelle augmenteraient la maintenance sans besoin immédiat. Préparer l'évolution sans la réaliser maintenant.
- **Implémentation et preuves :** Architecture domaine/application/infrastructure décrite dans M12A ; M13B conserve un modèle métier. Indépendance complète non démontrée.
- **Réexamen lors de l'autonomie :** Adaptateur. Lors du projet autonome, recenser imports Obsidian, contrats de fichiers, index, notifications et éditeur ; extraire seulement les contrats utiles.
- **Preuves et références.** [architecture M12A](../audits/M12A/ARCHITECTURE.md) · [composition actuelle](../../src/main.ts) · mandat M14 §§ 2 et 11.


<a id="adr-003"></a>
### ADR-003 — Markdown comme source de vérité

**Identifiant :** ADR-003  
**Statut / origine :** Retenue techniquement · M0–M13B

- **Décision :** Les notes Markdown portent contenu, identité et valeurs explicites. Le dépôt de fichiers fait foi ; les vues et index ne deviennent pas des bases concurrentes. Pas de base de données/backend imposé dans la première version.
- **Alternatives et compromis :** Un stockage propriétaire peut faciliter certaines requêtes, mais réduit la lisibilité et la portabilité. Les scans et la synchronisation sont le coût du modèle fichier.
- **Implémentation et preuves :** Notes historiques et conversion testées ; édition Obsidian V2 non vérifiée nativement.
- **Réexamen lors de l'autonomie :** Invariant pour la portabilité. Une base de données autonome peut servir d'index/cache reconstructible ; tout autre changement de source de vérité nécessite une nouvelle décision et un plan d'export.
- **Preuves et références.** [M0](../m0-validation.md) (`e5bbe5d`) · [contrat M13A](../milestones/M13A/DATA-MODEL-V2.md) · [rapport M13B](../milestones/M13B/REPORT.md).


<a id="adr-004"></a>
### ADR-004 — Identité indépendante du chemin

**Identifiant :** ADR-004  
**Statut / origine :** Retenue techniquement · M0, M12D, M13

- **Décision :** UUID stable (`bs_id` puis `tc_id`), conservé lors des déplacements, renommages et conversions ; comparaison d'identité insensible à la casse selon M13A, représentation stockée préservée. Le chemin est un localisateur, pas une identité.
- **Alternatives et compromis :** Un titre ou chemin comme identifiant serait simple mais fragile lors de renommages, collisions et déplacements. Le coût est une résolution d'identité et la détection des doublons.
- **Implémentation et preuves :** Tests historiques et tests V1/V2 ; identité réelle d'un fichier jamais lisible inconnue.
- **Réexamen lors de l'autonomie :** Invariant. L'application autonome peut choisir son générateur et index, mais doit conserver les identités importées.
- **Preuves et références.** [M0](../m0-validation.md) (`e5bbe5d`) · [rapport M12D](../audits/M12D/REPORT.md) (`297fc8e`) · [contrat M13A](../milestones/M13A/DATA-MODEL-V2.md).


<a id="adr-005"></a>
### ADR-005 — Types et propriétés réutilisables

**Identifiant :** ADR-005  
**Statut / origine :** Retenue techniquement · M1–M4

- **Décision :** Entité générique ; propriétés locales et schémas de type ; définitions séparées des valeurs ; types globaux activables par Workspace. Conserver Text, Number, Rating, Boolean, Select et leurs contraintes.
- **Alternatives et compromis :** Des classes métier par type ou par domaine dupliqueraient le moteur. La configuration générique demande validation et gestion des collisions.
- **Implémentation et preuves :** Implémentation historique rapportée ; V2 réutilise le même modèle ; fixtures hors Story en M13A.
- **Réexamen lors de l'autonomie :** Invariant. Les nouvelles catégories de propriétés ou vues doivent être justifiées par les usages.
- **Preuves et références.** [M1](../m1-validation.md) (`2517df9`), [M3](../m3-validation.md) (`85785c1`) · [contrat M13A](../milestones/M13A/DATA-MODEL-V2.md) · [schema-values.test.ts](../../tests/schema-values.test.ts).


<a id="adr-006"></a>
### ADR-006 — Workspace comme espace logique

**Identifiant :** ADR-006  
**Statut / origine :** Retenue techniquement · M4 et M12B

- **Décision :** Workspace à identifiant stable ; activation des types et expériences par espace. Ne pas redéfinir un Workspace comme un dossier du coffre. Une modification visuelle du nom ne doit pas déplacer les notes.
- **Alternatives et compromis :** Le dossier comme identité serait plus intuitif mais lie la structure créative à l'arborescence physique. La séparation permet une organisation personnelle libre.
- **Implémentation et preuves :** Fonctionnalités historiques préservées selon M12B/M13B ; retard du premier Workspace non reproduit sur banc.
- **Réexamen lors de l'autonomie :** Invariant. L'hôte autonome peut présenter des espaces ou collections indépendamment du stockage.
- **Preuves et références.** [M4](../m4-validation.md) (`999879a`) · [périmètre M12B](../redesign/M12B/PROTECTED-ZONES-CHECK.md) · [workspaces.test.ts](../../tests/workspaces.test.ts).


<a id="adr-007"></a>
### ADR-007 — Relations dirigées stockées une seule fois

**Identifiant :** ADR-007  
**Statut / origine :** Retenue techniquement · M2–M13B

- **Décision :** La source porte la relation, son ID, type, UUID cible et métadonnées ; relations entrantes dérivées. Vocabulaire générique extensible par Workspace. Ne pas maintenir deux copies métier concurrentes.
- **Alternatives et compromis :** Une relation réciproque dupliquée facilite la lecture mais crée des risques de divergence. Le coût de la recherche inverse est compensable par un index dérivé.
- **Implémentation et preuves :** Historique M2/M3 ; V2 préserve ordre, contenu, type et direction. Entrants par scan signalés dans l'audit M12A.
- **Réexamen lors de l'autonomie :** Invariant. L'autonome peut utiliser une table/index inverse sans modifier la sémantique métier.
- **Preuves et références.** [M2](../m2-validation.md) (`ca710c3`), [M4](../m4-validation.md) (`999879a`) · [contrat M13A](../milestones/M13A/DATA-MODEL-V2.md) · [entity-relations.test.ts](../../tests/entity-relations.test.ts).


<a id="adr-008"></a>
### ADR-008 — Create From non destructif

**Identifiant :** ADR-008  
**Statut / origine :** Retenue techniquement · M2 et M12B

- **Décision :** Créer une nouvelle entité depuis une idée et conserver la source ; utiliser les relations existantes pour exprimer la provenance. Ne pas transformer ou supprimer silencieusement l'idée source.
- **Alternatives et compromis :** Une conversion destructrice évite deux cartes mais perd le contexte créatif. Le nombre d'entités augmente, acceptable tant que l'utilisateur le choisit.
- **Implémentation et preuves :** Parcours historique et exigences de non-régression M12B/M12C.
- **Réexamen lors de l'autonomie :** Invariant. Les futures opérations de conversion destructrice nécessitent un choix distinct et explicite.
- **Preuves et références.** [M2](../m2-validation.md) (`ca710c3`) · [create-from.test.ts](../../tests/create-from.test.ts) · [cartographie M12B](../redesign/M12B/FUNCTIONAL-MAPPING.md).


<a id="adr-009"></a>
### ADR-009 — Brainstorm comme vue spatiale

**Identifiant :** ADR-009  
**Statut / origine :** Retenue techniquement · M5–M6

- **Décision :** Les positions, groupes et viewport décrivent une disposition visuelle ; ils ne changent pas le sens des entités ou les relations métier. Les opérations Brainstorm autour d'une idée et les groupes restent distincts des liens sémantiques.
- **Alternatives et compromis :** Fusionner disposition et données métier serait tentant, mais un déplacement visuel pourrait altérer le projet. Un stockage de disposition séparé doit rester fiable.
- **Implémentation et preuves :** Persisté en configuration à M13B ; protection P0 ajoutée M12D.
- **Réexamen lors de l'autonomie :** Invariant. L'autonome pourra changer le moteur graphique et le format des layouts sans réécrire le sens des relations.
- **Preuves et références.** [M5](../m5-validation.md) (`741cd92`), [M6](../m6-validation.md) (`62c3c99`) · [rapport M12D](../audits/M12D/REPORT.md) · [boards.test.ts](../../tests/boards.test.ts).


<a id="adr-010"></a>
### ADR-010 — Story facultatif par Workspace

**Identifiant :** ADR-010  
**Statut / origine :** Retenue techniquement à M7 · facultativité réaffirmée dans le mandat M14

- **Décision :** Activation explicite ; ne pas activer automatiquement à la migration et ne pas imposer la navigation Story aux Workspaces non narratifs.
- **Alternatives et compromis :** Intégrer Story au cœur réduirait les adaptations de vues mais enfermerait le produit dans la narration.
- **Implémentation et preuves :** M7 livré historiquement ; Workspace non narratif testé en M12B et modèle commun M13B.
- **Réexamen lors de l'autonomie :** Invariant. La future application doit laisser le choix des environnements créatifs.
- **Preuves et références.** [M7](../m7-validation.md) (`f1bf711`) · [rapport M13B](../milestones/M13B/REPORT.md) · [story.test.ts](../../tests/story.test.ts) · M14 § 2 confirme l’orientation généraliste.


<a id="adr-011"></a>
### ADR-011 — Plot et ordre narratif indépendants de Brainstorm

**Identifiant :** ADR-011  
**Statut / origine :** Retenue techniquement à M8 · invariant préservé par M12D et M13B

- **Décision :** Les scènes peuvent rester Unplaced ; sections et rangs narratifs espacés sont persistés dans l'extension `bs_story` puis `tc_story`. Déplacer une carte Brainstorm n'altère pas les rangs Plot et réciproquement.
- **Alternatives et compromis :** Une seule disposition serait plus simple mais confondrait exploration spatiale et ordre de narration. Deux vues doivent rester cohérentes sans être identiques.
- **Implémentation et preuves :** Tests historiques et vérifications de rangs/coordonnées M12D–M13B.
- **Réexamen lors de l'autonomie :** Invariant. Une future timeline ou autre vue doit distinguer ordre métier et layout.
- **Preuves et références.** [M8](../m8-validation.md) (`b9eca62`), [M10](../m10-validation.md) (`d356a31`) · [plot.test.ts](../../tests/plot.test.ts) · [rapport M12D](../audits/M12D/REPORT.md).


<a id="adr-012"></a>
### ADR-012 — Plot Threads construits sur les relations existantes

**Identifiant :** ADR-012  
**Statut / origine :** Retenue techniquement · M9

- **Décision :** Les fils sont des entités. L'appartenance scène–fil est dérivée des associations existantes ; les rapports historiques décrivent `related-to` interprété dans les deux orientations pour cette projection, sans supprimer la direction du moteur. Confirmé dans la projection et le cas d’usage de retrait.
- **Alternatives et compromis :** Créer un stockage séparé des appartenances dédoublerait la relation. La projection doit définir précisément ses règles, sans inventer des événements narratifs.
- **Implémentation et preuves :** M9 et le code actuel emploient uniquement `related-to` en lecture bidirectionnelle. Les autres types conservent leur sens.
- **Réexamen lors de l'autonomie :** Invariant pour la source de vérité ; réévaluer la règle d'association si une relation spécialisée devient nécessaire.
- **Preuves et références.** [M9](../m9-validation.md) (`b9eca62`) · [règle de membership](../../src/application/plot-threads.ts) · [plot-threads.test.ts](../../tests/plot-threads.test.ts).


<a id="adr-013"></a>
### ADR-013 — Présentation des fils : six colonnes, pas six relations

**Identifiant :** ADR-013  
**Statut / origine :** Retenue techniquement · M12B/C

- **Décision :** L’interface du Plot affiche au plus six colonnes de fils sélectionnés ; couleurs dérivées, sans données persistantes. Le filtrage et les associations au-delà du sixième restent disponibles. La représentation ne doit pas signifier progression ou abandon d'intrigue.
- **Alternatives et compromis :** Une matrice illimitée coûte de l'espace et du rendu ; le plafond est seulement visuel, pas métier.
- **Implémentation et preuves :** Septième fil testé en DOM simulé M12C ; acceptation native et ergonomique à confirmer.
- **Réexamen lors de l'autonomie :** Réévaluer selon les projets réels et lors de la finition visuelle ; l'autonome n'est pas tenu au plafond de six.
- **Preuves et références.** [passation M12B](../redesign/M12B/HANDOFF.md) (`b6230b6`) · [validation M12C](../audits/M12C/VALIDATION.md) (`69a173c`).


<a id="adr-014"></a>
### ADR-014 — Persistance prudente, échecs partiels visibles

**Identifiant :** ADR-014  
**Statut / origine :** Retenue techniquement · M9–M10

- **Décision :** Préserver le contenu, vérifier l'identité et les préconditions avant écriture ; détecter les états périmés et les échecs partiels ; permettre la reprise. Ne pas prétendre qu'une opération multi-fichiers est atomique si elle ne l'est pas.
- **Alternatives et compromis :** Une transaction implicite simplifierait l'UI mais masquerait les risques réels d'I/O. Le coût de la prudence est un parcours de récupération et des diagnostics.
- **Implémentation et preuves :** Rapport M10 : 439 tests sur 19 fichiers ; mécanismes renforcés en M12D/M13B ; concurrence native non validée.
- **Réexamen lors de l'autonomie :** Invariant. Un stockage autonome transactionnel pourrait offrir de vraies transactions et simplifier la récupération, avec preuves.
- **Preuves et références.** [M9](../m9-validation.md), [M10](../m10-validation.md) (`d356a31`) · [repository-hardening.test.ts](../../tests/repository-hardening.test.ts) · [plan de migration M13A](../milestones/M13A/MIGRATION-PLAN.md).


<a id="adr-015"></a>
### ADR-015 — Index runtime et optimisation proportionnée

**Identifiant :** ADR-015  
**Statut / origine :** Validée pour la direction · M0/M14

- **Décision :** Index dérivé reconstructible. Recherche directe ID/chemin via Maps complémentaires lorsque nécessaire, et index inverse des relations si les mesures le justifient. Ne pas introduire d'index persistant concurrent des notes.
- **Alternatives et compromis :** Scan simple adapté aux petits volumes ; coût croissant sur grands coffres. Des Maps supplémentaires nécessitent des invariants de mise à jour et de mémoire.
- **Implémentation et preuves :** M12D possède déjà deux tables de revendications d'identité par chemin/ID ; M14 confirme leurs accès directs et ajoute seulement la recherche inverse des sources. Reconstruction M12A : 5,44 s médiane sur 25 000 notes synthétiques hors UI.
- **Réexamen lors de l'autonomie :** Invariant pour les données dérivées ; réévaluer structures et coûts dans l'hôte autonome. Éviter la duplication des tables existantes.
- **Preuves et références.** [mesures M12A](../audits/M12A/PERFORMANCE-BASELINE.md) · [rapport M12D](../audits/M12D/REPORT.md) (`297fc8e`) · [ADR-043](#adr-043), [ADR-044](#adr-044) et [ADR-047](#adr-047) pour les suites concrètes.


<a id="adr-016"></a>
### ADR-016 — MetadataCache comme accélérateur, pas arbitre

**Identifiant :** ADR-016  
**Statut / origine :** Proposée · M14

- **Décision :** Évaluer MetadataCache pour réduire les lectures inutiles, avec relecture ciblée ou attente quand le cache est absent, périmé ou incomplet. Ne jamais utiliser un cache incomplet comme preuve de suppression ou d'unicité.
- **Alternatives et compromis :** Les lectures directes peuvent coûter cher ; un cache accélère l'identification mais ne garantit ni fraîcheur ni fidélité de la syntaxe YAML.
- **Implémentation et preuves :** M14 conserve les lectures directes après évaluation. Le cache reste utilisé pour résoudre les WikiLinks dérivés.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome peut contrôler son parseur et son cache, et définir un contrat de fraîcheur plus précis.
- **Preuves et références.** [architecture M12A](../audits/M12A/ARCHITECTURE.md) · [validation M13B](../milestones/M13B/VALIDATION.md) · [ADR-046](#adr-046) pour l’issue de l’évaluation M14.


<a id="adr-017"></a>
### ADR-017 — Rendus et notifications : corriger les coûts mesurés

**Identifiant :** ADR-017  
**Statut / origine :** Retenue techniquement / proposée · M12C/M14

- **Décision :** Optimiser localement les rendus et recalculs inutiles. Ne pas suspendre les vues simplement parce qu'elles n'ont pas le focus ; plusieurs panneaux peuvent être visibles. Pas de refonte globale des notifications sans profilage.
- **Alternatives et compromis :** Une architecture d'événements plus complexe ou un système de visibilité n'est pas nécessaire si une correction simple suffit.
- **Implémentation et preuves :** M12C : Inbox 1 422 → 545 ms en DOM simulé ; Plot 627 → 632 ms. Temps total natif non vérifié. M14 mesure le moteur sur un banc distinct avec fichiers générés, sans conclure sur le rendu.
- **Réexamen lors de l'autonomie :** Adaptateur pour le cycle de vie des panneaux Obsidian ; invariant pour la préservation des états et données.
- **Preuves et références.** [mesures M12C](../audits/M12C/PERFORMANCE-COMPARISON.md) (`e70bd2c`) · [ADR-043](#adr-043) et [ADR-045](#adr-045).


<a id="adr-018"></a>
### ADR-018 — React Flow conservé, pas de double travail Canvas

**Identifiant :** ADR-018  
**Statut / origine :** Validée · novembre 2026

- **Décision :** Conserver React Flow pour le Brainstorm. Ne pas remplacer le moteur graphique ni développer import/export Canvas par anticipation.
- **Alternatives et compromis :** Canvas peut améliorer certaines formes d'interopérabilité, mais maintenir deux représentations et traduire les métadonnées ajoute du travail sans demande concrète.
- **Implémentation et preuves :** React Flow conservé pendant M12B ; intégration Canvas explicitement reportée.
- **Réexamen lors de l'autonomie :** Réévaluer seulement si besoin utilisateur concret ou limitation mesurée. L'autonome peut garder React Flow sans dépendre de Canvas.
- **Preuves et références.** [M5](../m5-validation.md) (`741cd92`) · [zones protégées M12B](../redesign/M12B/PROTECTED-ZONES-CHECK.md) · M14 § 15 réaffirme la direction.


<a id="adr-019"></a>
### ADR-019 — Séparer données créatives, préférences et caches

**Identifiant :** ADR-019  
**Statut / origine :** Validée pour la direction · M15 à venir

- **Décision :** Conserver dans `data.json` les paramètres techniques pertinents ; déplacer les définitions de types, Workspaces, layouts et futurs templates vers un dossier Thoughtcraft dédié dans le coffre. Emplacement et granularité exacts à confirmer.
- **Alternatives et compromis :** Tout dans `data.json` est simple mais moins portable ; plusieurs fichiers facilitent sauvegarde et partage, augmentent les risques de conflits et la complexité de persistance.
- **Implémentation et preuves :** M13B conserve le stockage de configuration ; séparation générale non implémentée.
- **Réexamen lors de l'autonomie :** Adaptateur/réévaluer. L'autonome peut définir un répertoire de projet et son format sans suivre `.obsidian/plugins`, tout en important le stockage plugin.
- **Preuves et références.** [contrat M13A](../milestones/M13A/DATA-MODEL-V2.md) · [rapport M13B](../milestones/M13B/REPORT.md) · périmètre M14 § 15. Suites dans [ADR-048](#adr-048) et [ADR-051](#adr-051).


<a id="adr-020"></a>
### ADR-020 — Templates distincts des spécialisations programmées

**Identifiant :** ADR-020  
**Statut / origine :** Orientation conceptuelle validée par le propriétaire après M16R

- **Décision initiale :** Un template configure types, propriétés, relations, vues et workflows existants et doit idéalement être partageable sans code. Une spécialisation peut ajouter une fonctionnalité métier (ex. Plot). Construire d'autres usages après consolidation.
- **Orientation confirmée après M16R.** Le propriétaire valide trois niveaux conceptuels.
  1. **Thoughtcraft Core** réunit le moteur générique commun aux environnements créatifs.
  2. **Templates** désigne les configurations créatives réutilisables qui s'appuient sur le Core.
  3. **Specialized Capabilities** désigne les fonctionnalités propres à certains usages, comme Plot pour Story.
- **Limites et réexamen.** Les contrats techniques, formats de templates, mécanismes d'installation et interfaces restent à concevoir. Les premiers cas réels devront éprouver les frontières entre les trois niveaux avant de stabiliser ces contrats.
- **Alternatives et compromis :** Un framework universel immédiat serait prématuré ; des modules indépendants par domaine dupliqueraient le moteur. Tester les mécanismes génériques par plusieurs cas réels.
- **Implémentation et preuves :** Fixtures conceptuelles Game Design, Research, Project Design M13A ; pas de templates disponibles au-delà des capacités existantes.
- **Réexamen lors de l'autonomie :** Invariant pour la configurabilité. Réévaluer formats et extension de vues quand de vrais templates sont construits.
- **Preuves et références.** [exemples M13A](../milestones/M13A/EXAMPLES.md) (`0e7a544`) · M14 §§ 2 et 15 · mandat de synchronisation GitHub post-M16R, § 8. Les numéros de milestones futurs restent indicatifs.


<a id="adr-021"></a>
### ADR-021 — Mobile Essentials et taille de surface

**Identifiant :** ADR-021  
**Statut / origine :** Validée · M12

- **Décision :** Au départ, capture rapide, Inbox, recherche et modifications simples ; pas de reproduction intégrale Brainstorm/Plot sur téléphone. Adapter ultérieurement selon espace d'affichage et capacités réelles, pas seulement Android/iOS.
- **Alternatives et compromis :** Tout porter dès maintenant consomme du temps au détriment du cœur. Le grand écran d'un mobile ne garantit pas la disponibilité des APIs.
- **Implémentation et preuves :** Support mobile non activé ni validé à M13B.
- **Réexamen lors de l'autonomie :** Adaptateur. Réévaluer l'interface et les capacités pour l'application autonome, tablettes et grands écrans.
- **Preuves et références.** [M11](../m11-validation.md) (`16a577d`) · restriction actuelle dans [manifest.json](../../manifest.json) · M14 § 15. La portée mobile future provient du registre d’origine.


<a id="adr-022"></a>
### ADR-022 — Thèmes Obsidian et présentation non persistante

**Identifiant :** ADR-022  
**Statut / origine :** Retenue techniquement · M12B

- **Décision :** Respecter accent et police du coffre ; dériver couleurs/icônes de présentation sans ajouter de métadonnées. Scoped CSS, réduction de mouvement ; ne pas charger une police distante nécessaire au plugin.
- **Alternatives et compromis :** Imposer une identité fixe augmente la fidélité à une maquette, mais réduit l'intégration et le contrôle de l'utilisateur. L'accent autonome pourra être différent.
- **Implémentation et preuves :** Tokens et CSS implémentés selon M12B/M12C ; thèmes communautaires et recette native C non confirmés.
- **Réexamen lors de l'autonomie :** Adaptateur. Choisir les tokens/polices de l'application autonome librement, garder thèmes et accessibilité comme objectifs.
- **Preuves et références.** [intégration M12B](../redesign/M12B/DESIGN-IMPLEMENTATION.md) (`919cec2`) · [validations M12C](../audits/M12C/VALIDATION.md).


<a id="adr-023"></a>
### ADR-023 — Redesign fidèle mais reporté

**Identifiant :** ADR-023  
**Statut / origine :** Validée · recette M12B/C

- **Décision :** Suspendre le grand redesign jusqu'à l'avancement fonctionnel ; préserver les maquettes et le VISUAL-BACKLOG. À la reprise, comparer réellement chaque écran à la maquette, sans confondre tests de code et validation graphique.
- **Alternatives et compromis :** Le redesign M12B préserve le moteur mais sa fidélité visuelle n'a pas été acceptée. Ne pas multiplier les travaux cosmétiques maintenant.
- **Implémentation et preuves :** UX-001 à UX-004 documentés ; original HTML non versionné selon M12D.
- **Réexamen lors de l'autonomie :** Réévaluer à M20. L'autonome peut avoir un design différent si choisi explicitement ; l'acceptation doit rester humaine.
- **Preuves et références.** [recette humaine M12C](../audits/M12C/HUMAN-ACCEPTANCE.md) · [UX-001 à UX-004](../design/VISUAL-BACKLOG.md) (`1ce95bc`) · M14 § 15.


<a id="adr-024"></a>
### ADR-024 — P0 : conserver une disposition en cas d'incertitude

**Identifiant :** ADR-024  
**Statut / origine :** Retenue techniquement · M12D

- **Décision :** Absence d'index ≠ suppression. Conserver positions, groupes, appartenances, viewport si note illisible, ambiguë ou inconnue ; nettoyage sur preuve de suppression selon règles existantes.
- **Alternatives et compromis :** Une suppression hors session peut laisser une position dormante. Quelques données inutilisées sont préférables à une perte irréversible ; pas de garbage collector supplémentaire sans besoin.
- **Implémentation et preuves :** Repros M12D corrigées sur banc ; tests M13B V1/V2 ; natif bloqué.
- **Réexamen lors de l'autonomie :** Invariant. Un stockage autonome peut fournir des preuves de suppression plus fortes (transactions/tombstones) et rendre le nettoyage plus sûr.
- **Preuves et références.** [rapport M12D](../audits/M12D/REPORT.md) (`297fc8e`) · [validation M13B](../milestones/M13B/VALIDATION.md) · [note-identity-recovery.test.ts](../../tests/note-identity-recovery.test.ts).


<a id="adr-025"></a>
### ADR-025 — P1 : bloquer les UUID ambigus

**Identifiant :** ADR-025  
**Statut / origine :** Retenue techniquement · M12D/M13B

- **Décision :** Conserver les revendications de chaque chemin, refuser la résolution et les mutations sur ID ambigu ; exposer les chemins via Show conflicting note IDs. Pas de régénération, suppression ni rattachement silencieux. Revalider après attente I/O.
- **Alternatives et compromis :** L'utilisateur doit résoudre le conflit. Une note jamais lue peut contenir un UUID encore inconnu ; la protection porte sur les identités observables.
- **Implémentation et preuves :** Tests M12D et mixtes M13B ; natif non validé.
- **Réexamen lors de l'autonomie :** Invariant. L'autonome pourrait empêcher la duplication lors d'une opération contrôlée et offrir un résolveur explicite, mais les imports et fichiers externes restent à vérifier.
- **Preuves et références.** [rapport M12D](../audits/M12D/REPORT.md) (`297fc8e`) · [rapport M13B](../milestones/M13B/REPORT.md) (`af23deb`) · [m13b-integration.test.ts](../../tests/m13b-integration.test.ts).


<a id="adr-026"></a>
### ADR-026 — Version de note indépendante de la configuration

**Identifiant :** ADR-026  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** `tc_data_version: 2` ; préfixe `tc_` pour les clés réservées connues. Conserver les UUID, dates, types et autres identifiants ; ne pas remplacer globalement les chaînes `bs_`, préserver clés inconnues et étrangères. `configVersion` indépendant.
- **Alternatives et compromis :** Une migration générale par remplacement textuel serait simple mais destructive. Un contrat explicite permet compatibilité et diagnostics.
- **Implémentation et preuves :** Lecteur V1/V2 intégré ; création V1 par défaut, V2 réservée au pilote ; conversion réelle native non vérifiée.
- **Réexamen lors de l'autonomie :** Invariant pour le versionnement et la compatibilité ; réévaluer le contrat d'export/import autonome sans casser les notes historiques.
- **Preuves et références.** [contrat M13A](../milestones/M13A/DATA-MODEL-V2.md) (`0e7a544`) · [contrat M13B](../milestones/M13B/DATA-MODEL-V2.md) · [enveloppes](../../src/infrastructure/data-model-v2/envelope.ts).


<a id="adr-027"></a>
### ADR-027 — Un modèle métier, deux représentations temporaires

**Identifiant :** ADR-027  
**Statut / origine :** Retenue techniquement · M13B

- **Décision :** Lecteurs V1/V2 vers un seul modèle Entity ; writers préservent la version d'une note existante ; aucune conversion lors d'une édition ordinaire. Une note ordinaire n'est pas automatiquement adoptée.
- **Alternatives et compromis :** Deux moteurs séparés multiplieraient les divergences ; la compatibilité ajoute des adaptateurs et des tests.
- **Implémentation et preuves :** Coexistence testée sur coffres isolés sans écriture de notes au chargement ; activation V2 générale suspendue.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome peut sélectionner un format de création propre après validation et conserver des importateurs pour les anciennes versions.
- **Preuves et références.** [rapport M13B](../milestones/M13B/REPORT.md) (`af23deb`) · [adaptateur de lecture](../../src/infrastructure/data-model-v2/stored-note.ts) · [m13b-integration.test.ts](../../tests/m13b-integration.test.ts).


<a id="adr-028"></a>
### ADR-028 — Propriétés explicites V2 à la racine du YAML

**Identifiant :** ADR-028  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** Exposer les scalaires natifs (Text/Select texte, Number/Rating nombre, Boolean booléen). Garder définitions locales dans `tc_properties` et liaisons de schéma dans `tc_schema_keys`. Identité stable des définitions et clé persistante indépendante du libellé.
- **Alternatives et compromis :** L'imbrication V1 facilite le namespace mais limite Properties/Bases et autres outils. Le format plat impose des collisions et des contraintes de types.
- **Implémentation et preuves :** Lecture/édition V2 sur banc et pilote. Édition Properties/Bases/Dataview non validée dans Obsidian réel.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome peut gérer des types par définition plutôt que par clé globale, mais préserver import/export lisible et la distinction définition/valeur.
- **Preuves et références.** [contrat M13A](../milestones/M13A/DATA-MODEL-V2.md) · [contrat M13B](../milestones/M13B/DATA-MODEL-V2.md) · [data-model-v2.test.ts](../../tests/data-model-v2.test.ts).


<a id="adr-029"></a>
### ADR-029 — Défauts hérités non matérialisés

**Identifiant :** ADR-029  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** Ne pas écrire systématiquement les valeurs de schéma par défaut. Une valeur explicite supprimée rétablit l'héritage ; distinguer absent, zéro, false et chaîne vide.
- **Alternatives et compromis :** Les outils externes ne voient pas directement une valeur héritée absente ; matérialiser tous les défauts dupliquerait les données et empêcherait leur évolution naturelle.
- **Implémentation et preuves :** Tests M13A/B ; rendu natif à confirmer.
- **Réexamen lors de l'autonomie :** Invariant pour la distinction explicite/héritée. L'autonome peut exposer les valeurs résolues dans ses vues et exports calculés sans les rendre explicites.
- **Preuves et références.** [M3](../m3-validation.md) · [contrat M13A](../milestones/M13A/DATA-MODEL-V2.md) · [m13b-integration.test.ts](../../tests/m13b-integration.test.ts).


<a id="adr-030"></a>
### ADR-030 — Collisions et clés de propriété stables

**Identifiant :** ADR-030  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** Réutiliser une clé libre compatible ; si occupée ou type incompatible, demander un remappage explicite (ex. `character_role`). Ne pas s'approprier une clé étrangère même si sa valeur concorde. Cohérence par définition de schéma, pas de préfixage systématique.
- **Alternatives et compromis :** Plus de décisions de migration ; éviter de polluer tous les noms natifs et de perdre des propriétés. Pas de registre global supplémentaire sans nécessité ; cohérence des futures entités à vérifier.
- **Implémentation et preuves :** Tests de collisions M13A/B ; catalogue natif non disponible de façon vérifiée hors pilote.
- **Réexamen lors de l'autonomie :** Adaptateur. Dans l'autonome les types peuvent être attachés à des IDs, et les noms peuvent coïncider si la présentation est non ambiguë ; la compatibilité YAML continue d'exiger des clés non destructives.
- **Preuves et références.** [décisions M13A](../milestones/M13A/DECISIONS.md) · [writers natifs](../../src/infrastructure/data-model-v2/edit-properties.ts) · [m13b-integration.test.ts](../../tests/m13b-integration.test.ts).


<a id="adr-031"></a>
### ADR-031 — Catalogue natif vérifié pour de nouvelles liaisons

**Identifiant :** ADR-031  
**Statut / origine :** Retenue techniquement, ouverte pour l'adaptateur réel · M13B

- **Décision :** Ne pas créer automatiquement de nouvelles correspondances natives sans catalogue de types vérifié. Le pilote dispose d'un catalogue ; l'hôte Obsidian réel reste à vérifier. Éviter la dépendance silencieuse à une API privée.
- **Alternatives et compromis :** Un nom de propriété peut être associé à un type à l'échelle du coffre ; les valeurs YAML ne suffisent pas à distinguer toutes les inférences. Le blocage restreint temporairement de nouvelles opérations V2.
- **Implémentation et preuves :** Disponible seulement dans le pilote selon REPORT M13B.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome peut gérer son propre registre de types sans restriction d'Obsidian ; conserver le contrôle des collisions aux frontières d'import/export.
- **Preuves et références.** [décisions M13A](../milestones/M13A/DECISIONS.md) · [vérification du catalogue](../../src/infrastructure/data-model-v2/obsidian-keys.ts) (`af23deb`) · [validation M13B](../milestones/M13B/VALIDATION.md).


<a id="adr-032"></a>
### ADR-032 — Valeurs natives invalides visibles et corrigeables

**Identifiant :** ADR-032  
**Statut / origine :** Retenue techniquement · M13B

- **Décision :** Signaler une valeur invalide sans la corriger silencieusement. Garder l'accès au Markdown tant que l'identité est unique ; une liaison locale incomplète doit être diagnostiquée.
- **Alternatives et compromis :** Un rejet global serait plus simple mais empêcherait la correction de la note ; une coercition silencieuse détruirait l'intention de l'utilisateur.
- **Implémentation et preuves :** Validé sur banc M13B ; édition Properties native à vérifier.
- **Réexamen lors de l'autonomie :** Invariant. L'autonome peut contrôler les saisies à la source tout en restant tolérant aux fichiers importés ou externes.
- **Preuves et références.** [rapport M13B](../milestones/M13B/REPORT.md) · [projection de propriétés](../../src/infrastructure/data-model-v2/properties.ts) · [m13b-integration.test.ts](../../tests/m13b-integration.test.ts).


<a id="adr-033"></a>
### ADR-033 — UUID source de vérité, WikiLink projection dérivée

**Identifiant :** ADR-033  
**Statut / origine :** Retenue techniquement · M13A/B ; publication native ouverte

- **Décision :** `tc_relations` fait foi. Card affiche le WikiLink résolu ; `tc_related_notes` est la propriété native réservée, privilégiée comme objectif d'intégration au graphe et rétroliens. Aucune publication automatique à M13B. Pas de bloc généré dans le corps.
- **Alternatives et compromis :** La projection affichée évite les écritures dérivées mais ne fournit pas l'interopérabilité native recherchée. Une liste stockée augmente le risque de divergence et exige preuve de provenance. WikiLinks imbriqués moins adaptés aux Properties.
- **Implémentation et preuves :** M13B affiche et signale ; fixture `links` préremplie. Graphe, rétroliens et résolution native non vérifiés.
- **Réexamen lors de l'autonomie :** Adaptateur. Dans l'autonome, le graphe/rétroliens peuvent dériver directement des relations UUID, sans stocker de WikiLinks. Les liens ordinaires restent une couche distincte ; export natif peut conserver une projection.
- **Preuves et références.** [décisions M13A](../milestones/M13A/DECISIONS.md) · [projection Obsidian](../../src/infrastructure/data-model-v2/obsidian-links.ts) · [validation M13B](../milestones/M13B/VALIDATION.md) · M14 § 15.


<a id="adr-034"></a>
### ADR-034 — Divergences de projection et changements manuels

**Identifiant :** ADR-034  
**Statut / origine :** Proposée pour publication ; comportement conservateur retenu dans M13B

- **Décision :** Un WikiLink édité ou supprimé ne modifie pas la relation UUID. Une cible indisponible/ambiguë conserve la relation et la projection existante. Pas d'écrasement d'une liste sans provenance. Si publication retenue, privilégier la régénération explicitement confirmée en cas de divergence ; republication automatique limitée à une provenance vérifiable reste ouverte.
- **Alternatives et compromis :** La synchronisation bidirectionnelle serait complexe et pourrait créer/supprimer des relations involontairement. Le coût est la présence possible d'un lien périmé à signaler.
- **Implémentation et preuves :** Card signale les divergences sans écrire. Renommages automatiques Obsidian et confirmations de régénération non validés.
- **Réexamen lors de l'autonomie :** Adaptateur. Supprimer le besoin de synchroniser deux représentations si l'autonome dérive son graphe de l'UUID ; conserver contrôle lors des exports.
- **Preuves et références.** [décisions M13A](../milestones/M13A/DECISIONS.md) · [rapport M13B](../milestones/M13B/REPORT.md) · [fixture liens](../../tests/fixtures/m13b/links/Source.md). La publication reste un arbitrage ouvert.


<a id="adr-035"></a>
### ADR-035 — Annotations YAML : blocage conservateur

**Identifiant :** ADR-035  
**Statut / origine :** Retenue techniquement · M13A/B ; amélioration ouverte

- **Décision :** Préserver le corps, BOM, fins de ligne et valeurs étrangères. Si les commentaires, ancres ou constructions YAML ne peuvent être conservés de façon sûre, bloquer la conversion plutôt que les supprimer. Ne pas présumer que processFrontMatter conserve les annotations.
- **Alternatives et compromis :** Certains fichiers valides peuvent être refusés, y compris faux positifs conservateurs. La normalisation du YAML n'est pas équivalente à une préservation de syntaxe.
- **Implémentation et preuves :** M13A détecte et bloque des constructions. La recette M16R confirme que le réécriveur hôte supprimait les annotations d’une note V1 lors de l’ajout d’une relation. Le correctif valide désormais le texte brut dans la transformation atomique `Vault.process` pour les éditions V1 existantes, avec les mêmes limites conservatrices du codec.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome pourra utiliser un éditeur YAML préservant les tokens/CST ou un format interne distinct. Assouplir un blocage uniquement après preuve de conservation ; ne pas sacrifier les annotations.
- **Preuves et références.** [plan M13A](../milestones/M13A/MIGRATION-PLAN.md) · [codec](../../src/infrastructure/data-model-v2/markdown.ts) · [validation M13B](../milestones/M13B/VALIDATION.md).


<a id="adr-036"></a>
### ADR-036 — Migration explicite, inventaire et revalidation

**Identifiant :** ADR-036  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** Prévisualisation sans écriture, plan validé, sauvegarde vérifiée, journal, revalidation des chemins/identités/empreintes et de la configuration ; bloquer l'application sur inventaire incomplet, note illisible ou conflit selon le contrat. Aucune migration au démarrage ou à l'édition ordinaire.
- **Alternatives et compromis :** La prudence peut bloquer tout un lot et impose un travail explicite ; évite d'appliquer un plan devenu faux. Pas de garantie de transaction globale sur le coffre.
- **Implémentation et preuves :** Pilote isolé M13B : 8 notes converties, 0 au rejeu ; tests d'interruption et concurrence observables. Validation native restante.
- **Réexamen lors de l'autonomie :** Invariant pour les garanties. L'autonome peut utiliser des transactions ou des locks plus forts, et des lots partiels si leur sécurité est démontrée.
- **Preuves et références.** [plan M13A](../milestones/M13A/MIGRATION-PLAN.md) · [pilote M13B](../milestones/M13B/MIGRATION.md) · [m13b-integration.test.ts](../../tests/m13b-integration.test.ts).


<a id="adr-037"></a>
### ADR-037 — Restauration : ne pas écraser les modifications ultérieures

**Identifiant :** ADR-037  
**Statut / origine :** Retenue techniquement · M13B

- **Décision :** Reprise basée sur états avant/après exacts. Restauration sur place uniquement si état compatible et sauvegarde intègre ; sinon restauration dans une copie séparée. Ne pas promettre une rétroconversion universelle de données V2 modifiées.
- **Alternatives et compromis :** La restauration peut exiger une fusion humaine ; évite de perdre des créations ou modifications postérieures.
- **Implémentation et preuves :** 8 notes restaurées avec empreintes originales ; tests sur fichiers temporaires ; Obsidian natif non vérifié.
- **Réexamen lors de l'autonomie :** Invariant. Un système autonome peut proposer snapshots et transactions, mais ne doit pas écraser silencieusement les modifications.
- **Preuves et références.** [sauvegarde et restauration M13B](../milestones/M13B/MIGRATION.md) · [m13b-integration.test.ts](../../tests/m13b-integration.test.ts) (`af23deb`).


<a id="adr-038"></a>
### ADR-038 — Garde d'activation, niveaux de validation et budget

**Identifiant :** ADR-038  
**Statut / origine :** Retenue techniquement · M12C–M13B

- **Décision :** Différencier tests unitaires, DOM, fichiers réels, intégration native et recette humaine. Les ZIP M13B sont pour coffres jetables ; création V2 et application de migration réservées au pilote. Aucune fusion ni publication réalisée. Le feu vert pour activer V2, fusionner ou publier reste soumis à la recette et au propriétaire. Garder le seuil m10 de 8 s, sans masquer les régressions.
- **Alternatives et compromis :** Le blocage Electron ProcessSingleton socket() EPERM limite les preuves. Poursuivre les features sur branche isolée sans déclarer la migration prête ; un seul préflight si l'environnement n'a pas changé.
- **Implémentation et preuves :** 552 tests M13B, pilote sur disque ; préflight natif bloqué. Location Enter, premier Workspace, M7/v8, m10 et interopérabilité natifs ouverts.
- **Réexamen lors de l'autonomie :** Adaptateur pour les smokes Obsidian. Pour l'autonome définir des tests d'intégration et budgets propres, comparables et explicites.
- **Preuves et références.** [mesures M12C](../audits/M12C/PERFORMANCE-COMPARISON.md) · [validation M13B](../milestones/M13B/VALIDATION.md) · [smoke m10](../../scripts/smoke-m10.mjs) · M14 §§ 13–15.


<a id="adr-039"></a>
### ADR-039 — Code humainement maintenable et décisions proportionnées

**Identifiant :** ADR-039  
**Statut / origine :** Validée · instruction persistante

- **Décision :** Noms explicites, indentation cohérente, fonctions courtes, structure simple, commentaires utiles ; éviter code compact ou abstractions inutiles. Ne pas anticiper des problèmes dont la nature est inconnue. Optimiser sur preuves.
- **Alternatives et compromis :** Le code généré rapidement n'est pas automatiquement maintenable ; limiter les refactorings spéculatifs et garder des interfaces simples.
- **Implémentation et preuves :** Convention demandée pour les prompts et milestones ; pas de preuve exhaustive de conformité du dépôt.
- **Réexamen lors de l'autonomie :** Invariant. Le passage autonome n'est pas une excuse pour une réécriture générale.
- **Preuves et références.** [instructions du dépôt](../../AGENTS.md) · mandat M14 § 16.


<a id="adr-040"></a>
### ADR-040 — Documentation publique, licence et décisions historiques

**Identifiant :** ADR-040  
**Statut / origine :** Choix du propriétaire appliqué après M16R

- **Décision :** README public court (vision, slogan, fonctionnalités, installation), archiver le README historique. Licence MPL-2.0 retenue, à vérifier dans le dépôt avant publication. Conserver les rapports et ce registre dans le dépôt. La licence réelle et les droits des dépendances/contributions devront être vérifiés avant une exploitation autonome.
- **Alternatives et compromis :** Le README historique est utile aux développeurs mais trop long pour le public. MPL-2.0 représente un choix distinct de l'architecture et du modèle économique.
- **Historique.** Choix MPL-2.0 exprimé le 26 novembre 2026. Le commit M13B ne contient aucun fichier de licence à la racine. M14 intègre le registre et conserve le README de l'époque.
- **Implémentation et preuves.** Le commit `4d8f41b76181328971e3514843b0c990dd762335` ajoute le [texte officiel intégral](../../LICENSE), harmonise le manifeste npm et son verrou, archive [l'ancien README](../history/README-before-mpl-2.0.md) et actualise [la présentation du dépôt](../../README.md). Les [notices tierces](../../THIRD_PARTY_NOTICES.txt) sont conservées. Le relevé des dépendances et les limites figurent dans le [dossier de synchronisation](../milestones/M16R/GITHUB-SYNC.md).
- **Réexamen lors de l'autonomie :** Réévaluer les implications de distribution, dépendances et contributions avant l'application autonome, sans supposer que les droits d'auteur de tiers appartiennent au projet.
- **Preuves et références.** [M11](../m11-validation.md) et [liste de publication](../community-submission-checklist.md) · échange du 26 novembre « Quel type de licence… » (MPL-2.0) · mandat M14 § 4.

<a id="adr-041"></a>
### ADR-041 — Configuration partagée et sauvegardes sérialisées

**Statut.** Retenue techniquement, M4–M10, documentée rétrospectivement en M14.

- **Contexte et décision.** Types, Workspaces et dispositions ont des writers distincts. Les fusionner dans une file de sauvegarde commune évite qu’un instantané périmé écrase une autre section. Les services publient après succès et conservent les entrées inconnues.
- **Alternatives, limites et réexamen.** Des écritures concurrentes directes peuvent perdre des données. Des fichiers indépendants limiteraient le couplage mais nécessiteraient des garanties de reprise. Réexaminer en M15 après inventaire, conservation des champs inconnus et tests d’interruption, sans présumer d’atomicité.
- **Autonomie.** Le stockage peut changer. La séparation métier et l’ordre publication/persistance doivent rester.
- **Preuves.** [M4](../m4-validation.md) (`999879a`) · [M10](../m10-validation.md) · [tests des Workspaces](../../tests/workspaces.test.ts) · [tests des boards](../../tests/boards.test.ts). Précisé par [ADR-049](#adr-049).

<a id="adr-042"></a>
### ADR-042 — Conserver les interactions sûres dans les vues volumineuses

**Statut.** Retenue techniquement, M6.5–M6.6, documentée rétrospectivement en M14.

- **Contexte et décision.** Borner les lignes de l’Inbox par pagination. Les sélections de masse portent sur des éléments visibles et réévalués avant action. Les suppressions vont à la corbeille, avec résultat par note. Le Focus Brainstorm montre les voisins directs des racines choisies.
- **Alternatives, limites et réexamen.** Le rendu intégral et l’expansion récursive aggraveraient le coût et la lisibilité. Garder les filtres et sélections locaux. Envisager une autre présentation si des mesures natives ou de vrais usages dépassent la pagination actuelle.
- **Autonomie.** Adapter la corbeille et les panneaux à l’hôte. Préserver le périmètre des sélections, les opérations explicites et la reprise partielle.
- **Preuves.** [M6.5](../m6-5-validation.md) (`2b7633f`) · [M6.6](../m6-6-validation.md) (`2f47570`) · [tests de pagination](../../tests/inbox-pagination.test.ts).

<a id="adr-043"></a>
### ADR-043 — Notification unique après le scan initial

**Statut.** Compromis technique implémenté et testé en M14.

- **Contexte et décision.** M13B relançait un tri Inbox et les abonnés après chaque note reconnue. Mettre à jour les revendications immédiatement, publier au passage à l’état prêt et calculer l’instantané Inbox historique seulement s’il est demandé. Conserver les notifications synchrones hors scan.
- **Alternatives, limites et réexamen.** Un signal global différé après chaque édition ajouterait des états intermédiaires autour des gardes et de la purge. La publication finale retire le remplissage progressif au démarrage. Réexaminer si une mesure native montre une attente gênante malgré le gain de reconstruction.
- **Autonomie.** La décision est indépendante de l’hôte. Les panneaux restent abonnés quel que soit leur focus et doivent observer un inventaire cohérent.
- **Preuves.** [Banc avant/après](../milestones/M14/PERFORMANCE.md) · [tests M14](../../tests/m14-performance-safety.test.ts). Précise [ADR-017](#adr-017).

<a id="adr-044"></a>
### ADR-044 — Index inverse des relations dérivé par chemin source

**Statut.** Compromis technique implémenté et testé en M14.

- **Contexte et décision.** Les relations entrantes scannaient toutes les notes indexées. Associer en mémoire chaque UUID cible aux chemins susceptibles de l’atteindre. Résoudre la source par les tables existantes, vérifier son unicité à la lecture, puis sélectionner ses relations actuelles.
- **Alternatives, limites et réexamen.** Un index par seul UUID source perdrait la distinction entre fichiers concurrents. Copier chaque relation doublerait la logique des mutations. La table retenue coûte un ensemble de chemins par cible et un travail par relation modifiée. Mesurer de nouveau sur des graphes plus denses ou une cible à forte centralité.
- **Autonomie.** L’index est indépendant d’Obsidian et se reconstruit à partir des notes. La relation continue d’appartenir à la source.
- **Preuves.** [Structure et invariants](../milestones/M14/INDEX.md) · [mesures](../milestones/M14/PERFORMANCE.md) · [tests M14](../../tests/m14-performance-safety.test.ts). Précise [ADR-007](#adr-007) et [ADR-015](#adr-015).

<a id="adr-045"></a>
### ADR-045 — Calcul relationnel limité à la projection demandée

**Statut.** Compromis technique implémenté et testé en M14.

- **Contexte et décision.** Plot Threads intersectait chaque fil avec toutes les scènes. Construire les appartenances depuis les relations pertinentes, puis suivre l’ordre du Plot. La recherche Inbox ordinaire évite le graphe tant qu’aucun filtre de relations ne le requiert.
- **Alternatives, limites et réexamen.** Mettre des projections en cache durablement introduirait des invalidations Workspace, rang et identité. Les tables locales sont recréées à chaque appel. Mesurer d’abord les rendus natifs avant d’ajouter une mémorisation ou une règle liée aux panneaux visibles.
- **Autonomie.** Les fonctions restent indépendantes de l’hôte. L’ordre narratif et la disposition graphique gardent leurs données propres.
- **Preuves.** [Banc](../milestones/M14/PERFORMANCE.md) · [tests des fils](../../tests/plot-threads.test.ts) · [tests Inbox](../../tests/inbox-pagination.test.ts).

<a id="adr-046"></a>
### ADR-046 — Maintenir la lecture directe pour l’inventaire des identités

**Statut.** Contrainte d’hôte évaluée en M14. Optimisation par cache reportée.

- **Contexte et décision.** L’état de démarrage de MetadataCache, la fraîcheur de ses entrées et la syntaxe YAML brute sont déterminants pour les identités et la migration. Garder les lectures directes sur le scan et les writes. Employer le cache existant seulement pour la résolution de WikiLinks dérivés.
- **Alternatives, limites et réexamen.** `getFileCache` peut proposer un candidat, et `changed` fournit un texte au moment du traitement. Ni le cache seul ni un événement incomplet ne prouvent que la lecture est fraîche, complète ou sans conflit. Le préflight natif n’a pas pu départager ces approches. Reprendre sur hôte autorisé avec vérification de fraîcheur, fichiers illisibles, YAML invalide et renommages.
- **Autonomie.** Un moteur autonome pourrait contrôler l’identité de fichier, le parseur et le journal de changements. La preuve de suppression, les collisions et l’inventaire strict restent nécessaires.
- **Preuves.** [Évaluation M14](../milestones/M14/INDEX.md) · [préflight](../milestones/M14/raw/native-preflight.txt). Conclut l’évaluation ouverte par [ADR-016](#adr-016).

<a id="adr-047"></a>
### ADR-047 — Événements de fichier ciblés et révisions en vol

**Statut.** Compromis technique implémenté et testé en M14.

- **Contexte et décision.** Un déplacement observable d’un fichier ne demande pas de parcourir l’inventaire. Résoudre uniquement le fichier renommé, et limiter le parcours par préfixe aux événements de dossier. Conserver les révisions par chemin tant qu’une lecture est en vol et garder l’horloge des gardes d’écriture.
- **Alternatives, limites et réexamen.** Un index complet de l’arborescence du coffre dupliquerait le Vault pour accélérer un cas non mesuré. Les dossiers conservent le chemin de traitement existant. Réexaminer si des mesures montrent que les opérations sur de grands dossiers dominent.
- **Autonomie.** Adapter le signal fichier/dossier et le handle d’identité à l’hôte. Garder le contrôle des événements obsolètes et des lectures en concurrence.
- **Preuves.** [Adaptateur Obsidian](../../src/infrastructure/obsidian-entity-repository.ts) · [banc](../milestones/M14/PERFORMANCE.md) · [tests M14](../../tests/m14-performance-safety.test.ts).

<a id="adr-048"></a>
### ADR-048 — Projet portable unique et versionné

**Statut.** Direction de portabilité validée par le propriétaire dans M15. Granularité et classification retenues techniquement.

- **Contexte et décision.** Adopter `Thoughtcraft/project.json` v1 avec un UUID de projet. Types, Workspace, vocabulaire, schémas et placements sont créatifs. Le dossier de capture est nécessaire pour retrouver le comportement du projet. Le dernier Workspace ouvert et le pointeur sont locaux. Les champs racine inconnus restent dans la configuration technique et sa sauvegarde.
- **Alternatives, limites et réexamen.** Les documents par Workspace limiteraient les octets d’un changement de viewport mais multiplieraient les états partiels. Envisager la granularité seulement si les tailles mesurées ou le partage l’exigent. Le versionnement du projet demeure distinct de `configVersion`, de la version du plugin et du frontmatter.
- **Autonomie.** Un moteur autonome peut ouvrir le document directement, garder ses préférences ailleurs et conserver les UUID existants.
- **Preuves.** [Inventaire](../milestones/M15/STORAGE-INVENTORY.md) · [contrat du projet](../milestones/M15/PORTABLE-CONFIG.md). Précise [ADR-019](#adr-019).

<a id="adr-049"></a>
### ADR-049 — Écritures sérialisées et contrôle des instantanés

**Statut.** Compromis technique implémenté. Garanties natives à vérifier.

- **Contexte et décision.** Une configuration v9 identifie l’unique document créatif actif par chemin et UUID. Une intention ordinaire écrit soit les préférences soit le projet. La file partagée vérifie les fragments, utilise un remplacement comparé et relit avant publication. En cas de divergence, les writers s’arrêtent. Une version future, une ancienne copie créative concurrente ou un projet manquant ne déclenchent ni repli ni fusion.
- **Alternatives, limites et réexamen.** La double écriture rendrait ambigu le document à retenir. La surveillance vivante ou une fusion implicite ne prouveraient pas la causalité. Le contrôle observe les octets autour de chaque commit. Réexaminer après recette hôte et tests de synchronisation. Deux fichiers ne constituent pas une transaction et un retour aux mêmes octets n’est pas visible.
- **Autonomie.** Un autre hôte peut ajouter verrouillage ou journal d’opérations, tout en conservant l’unicité et la publication après confirmation.
- **Preuves.** [Persistance](../milestones/M15/PORTABLE-CONFIG.md) · [tests de concurrence](../../tests/m15-portability.test.ts). Précise [ADR-041](#adr-041).

<a id="adr-050"></a>
### ADR-050 — Migration par journal vérifié et basculement explicite

**Statut.** Compromis technique implémenté pour les fixtures. Activation réelle en attente.

- **Contexte et décision.** Préparer et confirmer un plan, conserver les octets historiques et leur digest dans un journal vérifié, créer la destination et relire avant d’inscrire le pointeur. Reprendre uniquement si les états correspondent exactement. L’archive conserve la copie portable lors de la restauration sur place. Les divergences imposent une copie séparée.
- **Alternatives, limites et réexamen.** L’activation au chargement et la sélection par date ne donnent aucune preuve de confirmation. La bascule est séquentielle. Un document invalide ou altéré bloque les écritures. Le protocole ne modifie aucune note. Les migrations de notes restent sur le protocole distinct M13B. Réexaminer avec la recette de durabilité Obsidian, de création du fichier caché et de récupération après arrêt brutal.
- **Autonomie.** Le même journal peut servir à l’import historique. Un hôte maîtrisé pourrait offrir création exclusive et restauration transactionnelle.
- **Preuves.** [Migration](../milestones/M15/MIGRATION.md) · [validation](../milestones/M15/VALIDATION.md).

<a id="adr-051"></a>
### ADR-051 — Attachement explicite et références dormantes lors du transfert

**Statut.** Compromis technique implémenté. Interopérabilité native en attente.

- **Contexte et décision.** Transférer le document portable et, pour un transfert complet, les notes. Le coffre d’arrivée choisit explicitement un chemin et crée son propre pointeur. Un déménagement local exige le même UUID et un ancien chemin absent. La configuration seule conserve ses références aux notes absentes. Le pilote exige un coffre de fixture identifié.
- **Alternatives, limites et réexamen.** Une fusion automatique de Workspaces pourrait masquer des ID contradictoires. Le dossier par défaut sert à la création et un emplacement existant peut être rattaché. Réexaminer partage, sélection et transport sur plusieurs appareils après validation native. Sans trace d’aucun des fichiers, un nouveau coffre ne se distingue pas d’un coffre dont toutes les traces ont été supprimées.
- **Autonomie.** Le dialogue et le marqueur relèvent de l’hôte de recette. Les identités, les références dormantes et l’attachement explicite restent pertinents en autonome.
- **Preuves.** [Scénarios de portabilité](../milestones/M15/PORTABILITY-TESTS.md) · [tests P0 et P1](../../tests/m15-portability.test.ts).

<a id="adr-052"></a>
### ADR-052 — Instantané cohérent des Workspaces dans les vues React

**Retenue techniquement · M16 · compromis révisable.** La configuration Workspace est partagée par plusieurs feuilles. Une notification au montage pouvait passer entre la lecture et l’abonnement passif des vues React.

- Le registre fournit une révision monotone en mémoire et annonce les changements après validation de la persistance. Les vues lisent cette révision via `useSyncExternalStore`, qui revérifie l’instantané en installant l’abonnement, puis dérivent leur affichage du registre. Les préférences et les règles de l’ADR-006 continuent de s’appliquer.
- Un délai de rafraîchissement ou une liste locale par feuille masquerait l’intervalle sans garantir la cohérence. Un nouveau store global doublerait des responsabilités du registre. La révision impose une nouvelle lecture du registre à chaque modification publiée. Elle ne permet pas de suivre un autre processus.
- [Banc M16](../milestones/M16/VALIDATION.md) et `tests/workspaces.test.ts` couvrent l’intervalle initial, deux sélecteurs et une écriture rejetée. La validation dans les feuilles Obsidian reste ouverte.
- **Autonomie — Réévaluer.** Un autre hôte React peut garder le contrat d’instantané. Une interface avec son propre ordonnanceur pourrait consommer le registre directement. Réexaminer si les Workspaces passent à un store à transactions partagées ou si une mesure montre un coût de rendu significatif.

<a id="adr-053"></a>
### ADR-053 — Templates déclaratifs et facultatifs

**Choix du propriétaire · M17A · contractuel.**

- Un Workspace vide reste accessible. Chacun peut personnaliser un Workspace, enregistrer sa structure et importer ou exporter un template sans programmer. Le JSON est déclaratif, portable et versionné. Le template n'exécute aucun code.
- Les types restent globaux. Une installation peut réutiliser des définitions compatibles ou créer des variantes indépendantes. Les conflits demandent une décision explicite. Une nouvelle version du template ne se répercute pas sur les Workspaces déjà créés.
- Les collections sont configurables et les Workspaces ainsi que l'expérience Story existants sont préservés. Les trois niveaux d'[ADR-020](#adr-020) continuent de s'appliquer.
- Un système de scripts ou un lien permanent entre Workspace et template compliquerait les garanties de partage et d'écriture. Réexaminer les extensions du format avec un usage éprouvé et un contrat séparé. Un autre hôte peut conserver les mêmes définitions. [Contrat M17B](../milestones/M17B/TEMPLATE-MODEL.md)

<a id="adr-054"></a>
### ADR-054 — Catalogue indépendant et installation créative confirmée

**Compromis technique · M17B · révisable.**

- Stocker les templates locaux dans `Thoughtcraft/templates`. Les Workspaces reçoivent une copie effective avec des champs facultatifs. Comparer schéma et destination avant réemploi. Autoriser un remappage explicite sauf pour les identités que l'expérience active interprète directement.
- La confirmation utilise une file commune aux deux registres et une écriture créative vérifiée. Reporter le choix actif à une action distincte pour conserver une seule destination d'écriture en mode portable. Deux créations séparées laisseraient des définitions orphelines en cas d'échec. Un catalogue inclus dans le projet lierait inutilement mise à jour et transfert.
- Les contrôles portent sur le plan, les octets et les références lisibles. Ils ne remplacent ni un verrou multi-appareils ni un inventaire exhaustif des valeurs V2 au moment de créer une liaison. Réexaminer après les tests natifs et les exigences réelles de collaboration. Un hôte autonome pourrait remplacer l'adaptateur de fichiers et conserver le protocole de confirmation.
- **Révision M17R (2026-12-03).** *Open Workspace* sélectionne le Workspace créé par une écriture distincte, après l'installation. Un échec de sélection ne remet pas l'installation en cause. *Remove from catalogue* place un seul fichier local à la corbeille, après confirmation et contrôle de son contenu. Les templates officiels sont protégés. L'orientation P1-1 et P1-2 a été acceptée pour la suite du développement (revue ChatGPT de la PR #1).
- **Révision M17C (2026-12-03, correctif technique, à valider par le propriétaire).** L'export d'un Workspace référence les types natifs par `useBuiltin` au lieu de les copier. Sinon, un dossier de capture différent ou une Idea personnalisée rendait le template impossible à installer, car les identités natives ne peuvent pas devenir des variantes. Coût : les personnalisations natives ne voyagent pas, et l'aperçu le dit. Les modifications d'un type actif dans plusieurs Workspaces sont annoncées et confirmées dans *Manage entity types*. [Revue M17C](../milestones/M17C/REPORT.md) · [tests](../../tests/m17c-template-fixes.test.ts)
- [Écritures](../milestones/M17B/INSTALLATION-AND-CONFLICTS.md) · [Stockage](../milestones/M17B/STORAGE.md) · [Tests](../../tests/m17b-templates.test.ts)

<a id="adr-055"></a>
### ADR-055 — Collections comme projections du Core

**Compromis technique · M17B · révisable.**

- Une collection désigne un type dans un Workspace. Son identifiant et sa position sont indépendants de ses notes. Les vues réutilisent le filtrage, le tri, la pagination, les actions Core et les abonnements existants. Story conserve ses niveaux narratifs. Une collection autonome stockant les entités dupliquerait les données.
- Le modèle initial accepte un type par collection et aucun prédicat programmable. Réexaminer si des collections réellement multi-types deviennent nécessaires. Le débit du rendu interactif demande une recette native.
- Les requêtes et définitions sont indépendantes d'Obsidian. Les commandes de navigation, menus et création passent par les adaptateurs hôte. [Collections M17B](../milestones/M17B/GENERIC-COLLECTIONS.md) · [Mesures](../milestones/M17B/PERFORMANCE.md)

<a id="adr-056"></a>
### ADR-056 — Modales non affichées par l'hôte

**Retenue techniquement · M17R · correctif.** Origine : défaut P2-2 de la revue M17C, cause établie en M17R.

- **Contexte.** Obsidian 1.15.1 n'attache pas une modale tant que sa fenêtre n'a pas le focus, et n'appelle alors jamais `onClose`. Le plugin conservait chaque modale ouverte pour éviter les doublons. La commande restait donc inactive jusqu'au rechargement du plugin. Mesure M17R : 3 échecs sur 20 scénarios natifs, tous fenêtre sans focus. L'expérience contrôlée reproduit l'absence de modale et le blocage de la commande suivante.
- **Décision.** `openModal()` vérifie après `open()` que la modale est attachée. Sinon, l'appelant oublie la modale et affiche une notification demandant de ramener Obsidian au premier plan. La règle s'applique à toutes les modales singletons de `main.ts`.
- **Alternatives.** Réessayer ou différer l'ouverture masquerait le comportement de l'hôte et pourrait afficher une modale plus tard, hors contexte. Retirer le garde anti-doublon réintroduirait des fenêtres en double.
- **Preuves.** `tests/m17r-template-acceptance.test.ts` et la phase native `modal-focus`. [Recette M17R](../milestones/M17R/NATIVE-ACCEPTANCE.md)
- **Autonomie.** Adaptateur : un hôte autonome a sa propre politique de fenêtres. L'invariant est de ne jamais laisser une commande bloquée par un état d'interface fantôme.

<a id="adr-057"></a>
### ADR-057 — Éditions standard et pilote vérifiables dans le binaire

**Retenue techniquement · M17R · correctif P2-7.**

- **Contexte.** Le packaging construisait l'édition pilote en dernier. `install:dev` pouvait ensuite copier ce binaire dans un coffre ordinaire et activer V2 et le stockage portable.
- **Décision.**
  - Un marqueur d'édition est compilé à partir des mêmes constantes que les verrous pilotes.
  - `scripts/package-editions.mjs` construit le pilote d'abord et l'édition standard en dernier, puis vérifie le marqueur dans chaque ZIP et dans le `main.js` laissé dans l'arbre.
  - `install:dev` refuse un binaire pilote sans `--allow-pilot`.
- **Alternatives.** Comparer les noms de ZIP ne prouve pas les options réellement compilées. Reconstruire systématiquement dans `install:dev` masquerait un état ambigu au lieu de le signaler.
- **Preuves.** `tests/m17r-build-separation.test.ts` rejoue la séquence packaging → installation standard et lit les options du binaire installé. La CI vérifie aussi l'édition du build standard.

<a id="adr-058"></a>
### ADR-058 — Lancements Obsidian isolés pour les agents

**Choix du propriétaire (mandat M17R) · implémenté.**

- **Contexte.** En M17C, `obsidian --version` a démarré Obsidian avec le profil personnel, puis rouvert une ancienne fixture.
- **Décision.**
  - Les agents ne lancent Obsidian que par les runners de recette.
  - `scripts/obsidian-launch-guard.mjs` refuse : un profil qui chevauche le profil personnel, un profil ou un coffre hors des dossiers de recette, un coffre sans marqueur de fixture, tout chemin situé dans un dossier Syncthing, l'absence de `--user-data-dir` et les options qui affaiblissent Electron.
  - La version du runtime se lit dans le nom de l'ASAR conservé.
  - Le protocole est documenté dans `AGENTS.md`.
- **Limites.** Le garde-fou s'appuie sur la configuration Syncthing locale. Un autre outil de synchronisation n'est pas détecté.
- **Preuves.** `tests/m17r-launch-guard.test.ts`.

## Arbitrages à suivre en priorité

| ADR | Question | Condition avant changement |
|---|---|---|
| 015–017, 043–047 | Optimisation M14 | Mesures documentées. Revoir les contraintes natives et mesurer les nouveaux volumes avant d’étendre les structures. |
| 019, 048–051 | Portabilité | Recette native du pointeur, des conflits externes et de la restauration avant activation. |
| 030–031 | Catalogue et liaisons natives | API/types Obsidian vérifiés, collision et cohérence des nouvelles notes |
| 033–034 | `tc_related_notes` | Recette Properties, graphe et rétroliens, résolution West/East, renommages, provenance et gestion des changements manuels |
| 035 | Annotations YAML | Preuve de préservation de commentaires/ancres dans l'adaptateur réellement utilisé, sinon maintenir le blocage |
| 036–038 | Activation V2 | Migration, interruption, reprise, restauration natives et acceptation humaine sur coffre isolé |
| 023 | Design | Maquettes originales conservées, comparaison réelle écran par écran ; UX-001 à UX-004 |
| 020 | Templates | Cas réels après stabilisation ; éviter une spécialisation implicite de tout le moteur |
| 053–054 | Personnalisations natives dans un template exporté | Cas concret, aperçu et résolution explicite des différences ; voir le [backlog](../BACKLOG.md#export-facultatif-des-personnalisations-des-types-natifs) |

## Modèle de nouvelle entrée

```markdown
### ADR-NNN — Titre

**Identifiant :** ADR-NNN
**Date / milestone :** YYYY-MM-DD / Mxx
**Statut :** Proposée | Validée | Retenue techniquement | Reportée | Remplacée par ADR-...
**Origine :** décision du propriétaire / recommandation / rapport de code

- **Contexte :**
- **Décision :**
- **Alternatives et compromis :**
- **Implémentation et preuves :**
- **Réexamen lors de l'autonomie :** invariant / adaptateur / réévaluer ; condition concrète
- **Sources :** chemin du rapport, commit, test, référence à la décision humaine
```

## Historique du registre

- 2026-11-27 : première reconstitution historique jusqu'à M13B ; 40 décisions.
- 2026-11-28 · M14. Vérification ciblée des rapports M0–M13B, références pour les 40 reprises, deux décisions historiques ajoutées et cinq décisions M14. Les corrections documentaires portent sur les statuts M7/M8, les appartenances Plot, le plafond visuel des fils, la licence effective et les validations natives.

- 2026-11-29 · M15. Inventaire du stockage historique et quatre ADR sur le format portable, les sauvegardes, la migration et le transfert. Les 47 entrées antérieures sont conservées.

- 2026-11-29 · M16. Ajout de l’ADR-052 après reproduction simulée d’une mise à jour Workspace manquée.

- 2026-11-29 · Après M16R. ADR-020 précise les trois niveaux validés par le propriétaire. ADR-040 référence le commit d'intégration de la licence et l'archive du README.

- 2026-11-29 · M17B. Confirmation des décisions M17A dans ADR-053 et documentation des compromis de persistance et de navigation dans ADR-054 et ADR-055.

- 2026-12-03 · M17C. Révision de l'ADR-054 : export des types natifs par référence et confirmation des modifications de types partagés.

- 2026-12-03 · M17R. ADR-056 (modales non affichées), ADR-057 (éditions vérifiables), ADR-058 (lancements isolés) et révision de l'ADR-054.
